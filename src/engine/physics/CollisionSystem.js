import { lerp } from 'math';

/**
 * Handles all collision interactions: Particle vs Particle, Particle vs Boundary, and Particle vs Prop.
 */
export class CollisionSystem {
  static resolveStaticCollisions(p, state, dt) {
    const s = state.settings;
    const width = state.canvas.width;
    const height = state.canvas.height;
    const wallThickness = 20;
    const particleRadius = 8.5;
    const b = 5;

    // 1. Boundary Collisions
    if (p.pos.x < wallThickness + b) { p.pos.x = wallThickness + b; p.vel.x *= -0.3; }
    if (p.pos.x > width - wallThickness - b) { p.pos.x = width - wallThickness - b; p.vel.x *= -0.3; }
    if (p.pos.y < wallThickness + b) { p.pos.y = wallThickness + b; p.vel.y *= -0.3; }
    if (p.pos.y > height - wallThickness - b) { p.pos.y = height - wallThickness - b; p.vel.y *= -0.2; }

    // 2. Prop Collisions (Walls, Heaters, Coolers)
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
             p.pos.x += edgeNorm.x * penetration * sign;
             p.pos.y += edgeNorm.y * penetration * sign;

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