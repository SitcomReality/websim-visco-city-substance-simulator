import { lerp } from 'math';

/**
 * Handles all collision interactions: Particle vs Particle, Particle vs Boundary, and Particle vs Prop.
 */
export class CollisionSystem {
  static resolveStaticCollisions(p, state, dt) {
    const s = state.settings;
    const worldWidth = state.grid.size * state.grid.cellSize;
    const worldHeight = state.grid.size * state.grid.cellSize;
    const radius = s.particleSpacing * 0.45;

    // 1. World Boundary Collisions
    if (p.pos.x < radius) { p.pos.x = radius; p.vel.x *= -0.4; }
    if (p.pos.x > worldWidth - radius) { p.pos.x = worldWidth - radius; p.vel.x *= -0.4; }
    if (p.pos.y < radius) { p.pos.y = radius; p.vel.y *= -0.4; }
    if (p.pos.y > worldHeight - radius) { p.pos.y = worldHeight - radius; p.vel.y *= -0.3; }

    // 2. Wall Collisions
    const handleWall = (obj) => {
      const startX = (obj.points[0].x + obj.points[3].x) * 0.5;
      const startY = (obj.points[0].y + obj.points[3].y) * 0.5;
      const endX = (obj.points[1].x + obj.points[2].x) * 0.5;
      const endY = (obj.points[1].y + obj.points[2].y) * 0.5;
      const propThickness = state.grid.cellSize;

      const dx = endX - startX;
      const dy = endY - startY;
      const l2 = dx * dx + dy * dy;
      if (l2 < 0.1) return;

      let t = ((p.pos.x - startX) * dx + (p.pos.y - startY) * dy) / l2;
      t = Math.max(0, Math.min(1, t));

      const px = startX + t * dx;
      const py = startY + t * dy;

      const distDX = p.pos.x - px;
      const distDY = p.pos.y - py;
      const dist2 = distDX * distDX + distDY * distDY;
      const minDist = (propThickness * 0.5) + radius;

      if (dist2 < minDist * minDist) {
        const dist = Math.sqrt(dist2) || 0.0001;
        const nx = distDX / dist;
        const ny = distDY / dist;
        const penetration = minDist - dist;

        p.pos.x += nx * penetration;
        p.pos.y += ny * penetration;

        const vDotN = p.vel.x * nx + p.vel.y * ny;
        if (vDotN < 0) {
          const bounce = 0.25;
          const friction = 0.95;
          p.vel.x = (p.vel.x - nx * vDotN) * friction - nx * vDotN * bounce;
          p.vel.y = (p.vel.y - ny * vDotN) * friction - ny * vDotN * bounce;
        }
      }
    };

    // Run wall resolution twice so deep/corner penetrations are pushed out more robustly
    for (let iter = 0; iter < 2; iter++) {
      state.walls.forEach(w => handleWall(w));
    }

    // 3. Heater/Cooler Collisions (1 cell devices)
    for (const heater of state.heaters) {
      if (!heater.powered) continue;
      const d = Math.sqrt((p.pos.x - heater.pos.x)**2 + (p.pos.y - heater.pos.y)**2);
      if (d < state.grid.cellSize * 0.7) {
        p.temperature = Math.min(1, p.temperature + 0.2 * dt);
      }
    }
    
    for (const cooler of state.coolers) {
      if (!cooler.powered) continue;
      const d = Math.sqrt((p.pos.x - cooler.pos.x)**2 + (p.pos.y - cooler.pos.y)**2);
      if (d < state.grid.cellSize * 0.7) {
        p.temperature = Math.max(0, p.temperature - 0.2 * dt);
      }
    }

    // 4. Manual Generator Collisions (2x2 solid blocks)
    for (const mWheel of state.manualWheels) {
      const cellSize = state.grid.cellSize;
      const left = mWheel.pos.x - cellSize;
      const right = mWheel.pos.x + cellSize;
      const top = mWheel.pos.y - cellSize;
      const bottom = mWheel.pos.y + cellSize;

      if (p.pos.x + radius > left && p.pos.x - radius < right &&
          p.pos.y + radius > top && p.pos.y - radius < bottom) {
        
        // Resolve AABB collision
        const dxL = p.pos.x - left;
        const dxR = right - p.pos.x;
        const dyT = p.pos.y - top;
        const dyB = bottom - p.pos.y;
        
        const minX = Math.min(dxL, dxR);
        const minY = Math.min(dyT, dyB);
        
        if (minX < minY) {
          if (dxL < dxR) { p.pos.x = left - radius; p.vel.x *= -0.3; }
          else { p.pos.x = right + radius; p.vel.x *= -0.3; }
        } else {
          if (dyT < dyB) { p.pos.y = top - radius; p.vel.y *= -0.3; }
          else { p.pos.y = bottom + radius; p.vel.y *= -0.3; }
        }
      }
    }
  }

  static resolveDynamicCollisions(state, hash) {
    const s = state.settings;
    const particles = state.particles;
    const spacing = s.particleSpacing;

    particles.forEach((p1, i) => {
      const nearbyIndices = hash.getNearbyIndices(p1.pos);
      
      for (const j of nearbyIndices) {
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
          
          // Thermal sorting: Buoyancy
          const tempDiff = p1.temperature - p2.temperature;
          const sortingStrength = 0.12; 
          if (!p1.isFixed) p1.pos.y -= tempDiff * sortingStrength;
          if (!p2.isFixed) p2.pos.y += tempDiff * sortingStrength;

          const v1 = 1 - p1.viscosity * 0.4;
          const v2 = 1 - p2.viscosity * 0.4;
          const blend = 0.08 * v1 * v2;
          
          if (!p1.isFixed) { 
            p1.vel.x = lerp(p1.vel.x, p2.vel.x, blend); 
            p1.vel.y = lerp(p1.vel.y, p2.vel.y, blend); 
          }
          if (!p2.isFixed) { 
            p2.vel.x = lerp(p2.vel.x, p1.vel.x, blend); 
            p2.vel.y = lerp(p2.vel.y, p1.vel.y, blend); 
          }
          
          if (d < spacing * 0.5 && Math.random() < 0.015) {
            if (Math.random() < 0.5) p1.color = p2.color; else p2.color = p1.color;
          }
        }
      }
    });
  }
}