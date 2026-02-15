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
    const spacing = s.particleSpacing;

    // Physics sub-stepping for stability
    const subSteps = 2;
    const dt = 1.0 / subSteps;

    // Build spatial hash once per frame to save performance
    const cellSize = spacing * 2.2;
    const grid = new Map();
    particles.forEach((p, i) => {
      const cx = Math.floor(p.pos.x / cellSize);
      const cy = Math.floor(p.pos.y / cellSize);
      const key = `${cx},${cy}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    });

    // 1. Pre-computation (Thermal & Neighbors) - Done once per frame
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
      p1.localDensity = neighbors;
    }

    // 2. Dynamic Spring Management (Temperature-based bonding & snapping)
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

    // 3. Integration & Constraint Solving with Sub-stepping
    const damping = Math.pow(s.damping, dt);
    const particleRadius = 8.5; // Collision radius for particles vs walls

    for (let step = 0; step < subSteps; step++) {
      // 3a. Forces & Spring Constraints
      for (const p of particles) {
        if (p.isFixed) continue;
        
        if (p.temperature >= s.liquidToGasThreshold) {
          const buoyancyFactor = 0.5 + ((p.temperature - s.liquidToGasThreshold) / (1 - s.liquidToGasThreshold)) * 1.5;
          p.force.y -= s.gravity * p.mass * buoyancyFactor;
        } else {
          p.force.y += s.gravity * p.mass;
        }
        
        const smoothing = p.temperature * 0.3;
        p.vel.x += (Math.random() - 0.5) * smoothing * dt;
        p.vel.y += (Math.random() - 0.5) * smoothing * dt;
      }

      for (const spring of state.springs) {
        const p1 = particles[spring.p1];
        const p2 = particles[spring.p2];
        if (!p1 || !p2) continue;

        const dx = p2.pos.x - p1.pos.x;
        const dy = p2.pos.y - p1.pos.y;
        const dSq = dx * dx + dy * dy + 0.001;
        const d = Math.sqrt(dSq);
        const diff = (d - spring.restLength) / d;
        const avgTemp = (p1.temperature + p2.temperature) / 2;
        const stiffness = (spring.stiffness || s.springStiffness) * (1 - avgTemp * 0.7);
        
        const fx = dx * diff * stiffness;
        const fy = dy * diff * stiffness;

        if (!p1.isFixed) { p1.force.x += fx * dt; p1.force.y += fy * dt; }
        if (!p2.isFixed) { p2.force.x -= fx * dt; p2.force.y -= fy * dt; }
      }

      // 3b. Velocity Integration & Wall Collisions
      for (const p of particles) {
        if (!p.isFixed) {
          p.vel.x += (p.force.x / p.mass);
          p.vel.y += (p.force.y / p.mass);
          p.vel.x *= damping;
          p.vel.y *= damping;
          
          const speed = Math.sqrt(p.vel.x**2 + p.vel.y**2);
          if (speed > s.maxVelocity) {
            p.vel.x = (p.vel.x / speed) * s.maxVelocity;
            p.vel.y = (p.vel.y / speed) * s.maxVelocity;
          }
          
          p.pos.x += p.vel.x * dt;
          p.pos.y += p.vel.y * dt;
        }
        p.force = { x: 0, y: 0 };

        // Boundary Collisions
        const b = 5;
        if (p.pos.x < wallThickness + b) { p.pos.x = wallThickness + b; p.vel.x *= -0.3; }
        if (p.pos.x > width - wallThickness - b) { p.pos.x = width - wallThickness - b; p.vel.x *= -0.3; }
        if (p.pos.y < wallThickness + b) { p.pos.y = wallThickness + b; p.vel.y *= -0.3; }
        if (p.pos.y > height - wallThickness - b) { p.pos.y = height - wallThickness - b; p.vel.y *= -0.2; }

        // Object Collisions (Wall/Heater/Cooler)
        const handleEdgeCollision = (obj, isHeater, isCooler) => {
          for (let i = 0; i < obj.points.length; i++) {
            const p1 = obj.points[i];
            const p2 = obj.points[(i + 1) % obj.points.length];
            const edge = { x: p2.x - p1.x, y: p2.y - p1.y };
            const edgeLenSq = edge.x**2 + edge.y**2;
            if (edgeLenSq < 1) continue;
            
            const edgeLen = Math.sqrt(edgeLenSq);
            const edgeNorm = { x: -edge.y / edgeLen, y: edge.x / edgeLen };
            const toP = { x: p.pos.x - p1.x, y: p.pos.y - p1.y };
            
            const dot = toP.x * edgeNorm.x + toP.y * edgeNorm.y;
            const along = (toP.x * edge.x + toP.y * edge.y) / edgeLenSq;
            
            if (along >= 0 && along <= 1 && Math.abs(dot) < particleRadius * 1.5) {
               const penetration = particleRadius - Math.abs(dot);
               if (penetration > 0) {
                 const sign = Math.sign(dot);
                 // Reposition
                 p.pos.x += edgeNorm.x * penetration * sign;
                 p.pos.y += edgeNorm.y * penetration * sign;

                 // Reflect Velocity
                 const vDotN = p.vel.x * edgeNorm.x + p.vel.y * edgeNorm.y;
                 if (vDotN * sign < 0) {
                    const bounce = 0.15;
                    const friction = 0.96;
                    const vnX = edgeNorm.x * vDotN;
                    const vnY = edgeNorm.y * vDotN;
                    const vtX = p.vel.x - vnX;
                    const vtY = p.vel.y - vnY;
                    p.vel.x = vtX * friction - vnX * bounce;
                    p.vel.y = vtY * friction - vnY * bounce;
                 }

                 // Heat Exchange
                 if (isHeater) p.temperature = Math.min(1, p.temperature + 0.02 * dt);
                 else if (isCooler) p.temperature = Math.max(0, p.temperature - 0.02 * dt);
               }
            }
          }
        };

        state.walls.forEach(w => handleEdgeCollision(w, false, false));
        state.heaters.forEach(h => handleEdgeCollision(h, true, false));
        state.coolers.forEach(c => handleEdgeCollision(c, false, true));
      }
    }

    // 4. Particle-Particle Collisions (Run once at full precision using the hash)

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

    // 5. Generate Triangles (Soft Body Mesh)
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

    // 6. Decay heat effects
    state.heatEffects = state.heatEffects.filter(e => {
      e.intensity *= 0.92;
      return e.intensity > 0.02;
    });
  }
}