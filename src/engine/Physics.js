import { state } from 'state';
import { COLORS } from 'constants';
import { dist, lerp } from 'math';

export class PhysicsEngine {
  update() {
    if (state.paused) return;

    const s = state.settings;
    const particles = state.particles;
    const wallThickness = 20;
    const width = state.canvas.width;
    const height = state.canvas.height;

    // 1. Spatial Hash & Neighborhood Analysis
    const spacing = s.particleSpacing;
    const cellSize = spacing * 2.2;
    const grid = new Map();
    
    // Build spatial hash for the entire update
    particles.forEach((p, i) => {
      const cx = Math.floor(p.pos.x / cellSize);
      const cy = Math.floor(p.pos.y / cellSize);
      const key = `${cx},${cy}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    });

    // 2. Local Heat Exchange & Insulation Logic
    // Particles share temperature with neighbors and insulate the core of clumps
    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      const cx = Math.floor(p1.pos.x / cellSize);
      const cy = Math.floor(p1.pos.y / cellSize);
      
      let sumTemp = 0;
      let neighbors = 0;
      let sumRelY = 0;

      // Find neighbors to calculate local density and average temperature
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const cell = grid.get(`${cx + dx},${cy + dy}`);
          if (!cell) continue;
          for (const j of cell) {
            if (i === j) continue;
            const p2 = particles[j];
            const dSq = (p1.pos.x - p2.pos.x)**2 + (p1.pos.y - p2.pos.y)**2;
            if (dSq < cellSize * cellSize) {
              sumTemp += p2.temperature;
              neighbors++;
              sumRelY += (p2.pos.y - p1.pos.y);
            }
          }
        }
      }

      // Phase Check
      const isGas = p1.temperature >= s.liquidToGasThreshold;

      // Heat Sharing: Blend towards local average temperature
      if (neighbors > 0) {
        const avgLocalTemp = sumTemp / neighbors;
        // Gas conducts heat poorly (isolating particles), preventing "collapse waves" from edges.
        // Solids/Liquids conduct well, equalizing clumps.
        const heatExchangeRate = isGas ? 0.001 : 0.08; 
        p1.temperature = lerp(p1.temperature, avgLocalTemp, heatExchangeRate);
      }

      // Insulation & Phase Dynamics
      let effectiveReturnSpeed;
      
      if (isGas) {
        // GAS DYNAMICS:
        // Instead of density-based cooling (which kills edges), use stochastic "rain" logic.
        // 1. Base cooling is extremely slow (clouds linger).
        // 2. Random chance to precipitate (drop temp) regardless of position.
        
        // Base preservation (clouds stay hot)
        effectiveReturnSpeed = s.tempReturnSpeed * 0.05;

        // Random Precipitation Event (Rain)
        // Higher chance if further from ambient, but uniform across the cloud volume.
        // This creates scattered drizzle instead of edge-in collapse.
        const rainChance = 0.0015; 
        if (p1.temperature > s.ambientTemperature && Math.random() < rainChance) {
          // Sudden temperature drop - forms a droplet
          p1.temperature -= 0.12; 
        }
      } else {
        // SOLID/LIQUID DYNAMICS:
        // Use density-based insulation (outside cools/warms first)
        const insulationPower = 1.8;
        const insulationFactor = 1 + (neighbors * insulationPower);
        effectiveReturnSpeed = s.tempReturnSpeed / insulationFactor;
      }

      // Apply Cooling/Heating towards Ambient
      if (p1.temperature > s.ambientTemperature) {
        p1.temperature = Math.max(s.ambientTemperature, p1.temperature - effectiveReturnSpeed);
      } else if (p1.temperature < s.ambientTemperature) {
        p1.temperature = Math.min(s.ambientTemperature, p1.temperature + effectiveReturnSpeed);
      }

      p1.viscosity = 1 - p1.temperature * 0.75;
      p1.localDensity = neighbors; // Store for other physics if needed
    }

    // 3. Dynamic Spring Management (Temperature-based bonding & snapping)
    // Remove springs where particles are too hot OR stretched too far
    state.springs = state.springs.filter(spring => {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) return false;
      
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      // Springs only exist in frozen/sludge phases
      if (avgTemp >= s.softToLiquidThreshold) return false;
      
      // Snap springs that are overstretched (dough/gum tearing)
      const d = dist(p1.pos, p2.pos);
      const maxDist = spring.restLength * s.springStretchLimit;
      if (d > maxDist) return false;
      
      return true;
    });

    // Create springs between cold particles that are close
    // Only check occasionally for performance and limit bond density
    if (Math.random() < 0.08) { // Reduced from 0.2 to be less aggressive
      for (let i = 0; i < particles.length; i += 3) { // More aggressive stepping
        const p1 = particles[i];
        if (p1.temperature > s.solidToSoftThreshold) continue;
        
        // Only bond if particle is relatively stable (not moving too fast)
        const p1Speed = Math.sqrt(p1.vel.x**2 + p1.vel.y**2);
        if (p1Speed > s.maxVelocity * 0.3) continue;
        
        // Count existing springs for p1 to prevent over-stiffening
        let bondCount = 0;
        for(const sp of state.springs) if(sp.p1 === i || sp.p2 === i) bondCount++;
        if (bondCount > 4) continue; // Reduced from 6 to 4

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          if (p2.temperature > s.solidToSoftThreshold) continue;
          
          // Only bond if second particle is also stable
          const p2Speed = Math.sqrt(p2.vel.x**2 + p2.vel.y**2);
          if (p2Speed > s.maxVelocity * 0.3) continue;
          
          const d = dist(p1.pos, p2.pos);
          // Prevent too-close bonds and ensure reasonable spacing
          if (d < s.particleSpacing * 1.3 && d > s.particleSpacing * 0.6) {
            const exists = state.springs.some(sp => (sp.p1 === i && sp.p2 === j) || (sp.p1 === j && sp.p2 === i));
            if (!exists) {
              // Use actual distance as rest length (not a minimum) to prevent stress
              const rest = d * 1.02; // Small safety margin
              state.springs.push({ p1: i, p2: j, restLength: rest, stiffness: s.springStiffness });
              if (++bondCount > 4) break;
            }
          }
        }
      }
    }

    // 4. Apply External Forces (Gravity & Brownian motion)
    for (const p of particles) {
      if (p.isFixed) continue;
      
      if (p.temperature >= s.liquidToGasThreshold) {
        // Gas phase: rises. Hotter gas is lighter and rises faster.
        const gasTempRange = 1.0 - s.liquidToGasThreshold;
        const normalizedGasTemp = (p.temperature - s.liquidToGasThreshold) / gasTempRange;
        const buoyancyFactor = 0.5 + normalizedGasTemp * 1.5;
        p.force.y -= s.gravity * p.mass * buoyancyFactor;
      } else {
        // Solid, Sludge, and Liquid: fall at the same speed (consistent gravity).
        // We use p.mass directly so acceleration (force/mass) is always exactly s.gravity.
        p.force.y += s.gravity * p.mass;
      }
      
      const smoothing = p.temperature * 0.3;
      p.vel.x += (Math.random() - 0.5) * smoothing;
      p.vel.y += (Math.random() - 0.5) * smoothing;
    }

    // 5. Spring constraints (Stability & Damping)
    for (const spring of state.springs) {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) continue;

      const dx = p2.pos.x - p1.pos.x;
      const dy = p2.pos.y - p1.pos.y;
      const d = Math.sqrt(dx * dx + dy * dy) + 0.001; // Epsilon for stability

      const maxStretch = spring.restLength * s.springStretchLimit;
      const effectiveRestLength = Math.max(spring.restLength * 0.5, Math.min(spring.restLength, maxStretch));
      const diff = (d - effectiveRestLength) / d;
      
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      const stiffness = (spring.stiffness || s.springStiffness) * (1 - avgTemp * 0.7);
      
      // Hooke's Law: Force proportional to displacement
      let fx = dx * diff * stiffness;
      let fy = dy * diff * stiffness;

      // Internal Spring Damping: Damp relative velocity to prevent high-frequency jitter
      const rvx = p2.vel.x - p1.vel.x;
      const rvy = p2.vel.y - p1.vel.y;
      const dampFactor = stiffness * 0.6; 
      fx += rvx * dampFactor;
      fy += rvy * dampFactor;

      // Clamp force per-spring to prevent explosions
      const maxF = 15;
      const fMagSq = fx * fx + fy * fy;
      if (fMagSq > maxF * maxF) {
        const fMag = Math.sqrt(fMagSq);
        fx = (fx / fMag) * maxF;
        fy = (fy / fMag) * maxF;
      }

      if (!p1.isFixed) { p1.force.x += fx; p1.force.y += fy; }
      if (!p2.isFixed) { p2.force.x -= fx; p2.force.y -= fy; }
    }

    // 6. Integration
    for (const p of particles) {
      if (p.isFixed) continue;
      p.vel.x += p.force.x / p.mass;
      p.vel.y += p.force.y / p.mass;
      
      // Uniform damping for all phases to ensure consistent terminal velocity for a given gravity.
      // Thermal buoyancy handles sorting in pools, not acceleration discrepancy.
      p.vel.x *= s.damping;
      p.vel.y *= s.damping;
      
      const speed = Math.sqrt(p.vel.x**2 + p.vel.y**2);
      if (speed > s.maxVelocity) {
        p.vel.x = (p.vel.x / speed) * s.maxVelocity;
        p.vel.y = (p.vel.y / speed) * s.maxVelocity;
      }
      
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      p.force = { x: 0, y: 0 };
    }

    // 7. Collision with Walls, Heaters, Coolers
    for (const p of particles) {
      if (p.isFixed) continue;
      const buffer = 5;
      if (p.pos.x < wallThickness + buffer) { p.pos.x = wallThickness + buffer; p.vel.x *= -0.4; }
      if (p.pos.x > width - wallThickness - buffer) { p.pos.x = width - wallThickness - buffer; p.vel.x *= -0.4; }
      if (p.pos.y < wallThickness + buffer) { p.pos.y = wallThickness + buffer; p.vel.y *= -0.4; }
      if (p.pos.y > height - wallThickness - buffer) { p.pos.y = height - wallThickness - buffer; p.vel.y *= -0.25; }

      // Helper function for edge collision
      const handleEdgeCollision = (obj, isHeater, isCooler) => {
        for (let i = 0; i < obj.points.length; i++) {
          const p1 = obj.points[i];
          const p2 = obj.points[(i + 1) % obj.points.length];
          const edge = { x: p2.x - p1.x, y: p2.y - p1.y };
          const edgeLen = Math.sqrt(edge.x**2 + edge.y**2);
          const edgeNorm = { x: -edge.y / edgeLen, y: edge.x / edgeLen };
          const toP = { x: p.pos.x - p1.x, y: p.pos.y - p1.y };
          const dot = toP.x * edgeNorm.x + toP.y * edgeNorm.y;
          
          const checkDist = 25;
          if (Math.abs(dot) < checkDist) {
            const along = (toP.x * edge.x + toP.y * edge.y) / (edgeLen * edgeLen);
            if (along >= 0 && along <= 1) {
              // Apply heating/cooling for heaters/coolers
              if (isHeater && Math.abs(dot) < 15) {
                p.temperature = Math.min(1, p.temperature + 0.015);
              } else if (isCooler && Math.abs(dot) < 15) {
                p.temperature = Math.max(0, p.temperature - 0.015);
              }
              
              // Solid collision (push particle away)
              if (Math.abs(dot) < 12) {
                p.pos.x -= edgeNorm.x * (12 - Math.abs(dot)) * Math.sign(dot);
                p.pos.y -= edgeNorm.y * (12 - Math.abs(dot)) * Math.sign(dot);
                const vel = Math.sqrt(p.vel.x**2 + p.vel.y**2);
                const velDotNorm = p.vel.x * edgeNorm.x + p.vel.y * edgeNorm.y;
                if (velDotNorm * Math.sign(dot) < 0) {
                  p.vel.x -= 1.4 * velDotNorm * edgeNorm.x;
                  p.vel.y -= 1.4 * velDotNorm * edgeNorm.y;
                  p.vel.x *= 0.6;
                  p.vel.y *= 0.6;
                }
              }
            }
          }
        }
      };

      // Custom walls (solid only)
      for (const wall of state.walls) {
        handleEdgeCollision(wall, false, false);
      }
      
      // Heaters (solid + heat)
      for (const heater of state.heaters) {
        handleEdgeCollision(heater, true, false);
      }
      
      // Coolers (solid + cool)
      for (const cooler of state.coolers) {
        handleEdgeCollision(cooler, false, true);
      }
    }

    // 8. Particle-Particle Collisions & Color Mixing (Reuse previously built Spatial Hash)
    // Check collisions only within same/adjacent cells
    particles.forEach((p1, i) => {
      const cx = Math.floor(p1.pos.x / cellSize);
      const cy = Math.floor(p1.pos.y / cellSize);
      
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = `${cx + dx},${cy + dy}`;
          const cell = grid.get(key);
          if (!cell) continue;
          
          for (const j of cell) {
            if (j <= i) continue;
            const p2 = particles[j];
            const dx = p2.pos.x - p1.pos.x;
            const dy = p2.pos.y - p1.pos.y;
            const dSq = dx * dx + dy * dy;
            
            if (dSq < spacing * spacing && dSq > 0) {
              const d = Math.sqrt(dSq);
              const overlap = spacing - d;
              const nx = dx / d;
              const ny = dy / d;
              const avgTemp = (p1.temperature + p2.temperature) / 2;
              const push = overlap * s.collisionPushFactor * (0.5 + avgTemp * 0.5);
              
              if (!p1.isFixed) { p1.pos.x -= nx * push; p1.pos.y -= ny * push; }
              if (!p2.isFixed) { p2.pos.x += nx * push; p2.pos.y += ny * push; }
              
              // Thermal sorting: Hotter particles drift up, colder drift down when touching.
              // This creates "buoyancy" within a pool or gas cloud.
              const tempDiff = p1.temperature - p2.temperature;
              const sortingStrength = 0.12; 
              if (!p1.isFixed) p1.pos.y -= tempDiff * sortingStrength;
              if (!p2.isFixed) p2.pos.y += tempDiff * sortingStrength;

              const v1 = 1 - p1.viscosity * 0.4;
              const v2 = 1 - p2.viscosity * 0.4;
              const blend = 0.08 * v1 * v2;
              
              if (!p1.isFixed) { p1.vel.x = lerp(p1.vel.x, p2.vel.x, blend); p1.vel.y = lerp(p1.vel.y, p2.vel.y, blend); }
              if (!p2.isFixed) { p2.vel.x = lerp(p2.vel.x, p1.vel.x, blend); p2.vel.y = lerp(p2.vel.y, p1.vel.y, blend); }
              
              // Subtle color mixing
              if (d < spacing * 0.5 && Math.random() < 0.015) {
                if (Math.random() < 0.5) p1.color = p2.color; else p2.color = p1.color;
              }
            }
          }
        }
      }
    });

    // 9. Generate Triangles (Soft Body Mesh)
    state.triangles = [];
    if (state.showParticles) {
      // Only show triangles for frozen/sludge phases
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].temperature >= s.softToLiquidThreshold) continue;
        for (let j = i + 1; j < particles.length; j++) {
          if (particles[j].temperature >= s.softToLiquidThreshold) continue;
          if (dist(particles[i].pos, particles[j].pos) > 26) continue;
          for (let k = j + 1; k < particles.length; k++) {
            if (particles[k].temperature >= s.softToLiquidThreshold) continue;
            if (dist(particles[j].pos, particles[k].pos) > 26 || dist(particles[k].pos, particles[i].pos) > 26) continue;
            
            const c1 = COLORS[parseInt(particles[i].color)];
            const c2 = COLORS[parseInt(particles[j].color)];
            const c3 = COLORS[parseInt(particles[k].color)];
            state.triangles.push({
              p1: i, p2: j, p3: k,
              color: `hsl(${(c1.h+c2.h+c3.h)/3}, ${(c1.s+c2.s+c3.s)/3}%, ${(c1.l+c2.l+c3.l)/3}%)`
            });
          }
        }
      }
    }

    // 10. Decay heat effects
    state.heatEffects = state.heatEffects.filter(e => {
      e.intensity *= 0.92;
      return e.intensity > 0.02;
    });
  }
}