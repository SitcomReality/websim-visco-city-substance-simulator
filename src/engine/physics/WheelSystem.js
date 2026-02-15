import { dist } from 'math';

export class WheelSystem {
  static update(state, dt) {
    const s = state.settings;
    for (const wheel of state.wheels) {
      // Apply rotation
      wheel.angle += wheel.angularVel * dt;
      
      // Friction/Damping
      wheel.angularVel *= Math.pow(0.98, dt);
      
      // Generation logic
      const speed = Math.abs(wheel.angularVel);
      if (speed > 0.01) {
        state.electricity += speed * 0.1 * dt;
      }
    }
  }

  static resolveCollisions(p, state, dt) {
    const s = state.settings;
    const pRadius = s.particleSpacing * 0.45;
    
    for (const wheel of state.wheels) {
      const spokeLength = 100;
      const spokeWidth = 12;
      const numSpokes = 4;
      
      for (let i = 0; i < numSpokes; i++) {
        const spokeAngle = wheel.angle + (i * Math.PI * 2) / numSpokes;
        const dirX = Math.cos(spokeAngle);
        const dirY = Math.sin(spokeAngle);
        
        // Project particle onto spoke segment
        const dx = p.pos.x - wheel.pos.x;
        const dy = p.pos.y - wheel.pos.y;
        
        let t = (dx * dirX + dy * dirY) / spokeLength;
        t = Math.max(0, Math.min(1, t));
        
        const px = wheel.pos.x + t * dirX * spokeLength;
        const py = wheel.pos.y + t * dirY * spokeLength;
        
        const distDX = p.pos.x - px;
        const distDY = p.pos.y - py;
        const distSq = distDX * distDX + distDY * distDY;
        const minDist = (spokeWidth * 0.5) + pRadius;
        
        if (distSq < minDist * minDist) {
          const d = Math.sqrt(distSq) || 0.001;
          const nx = distDX / d;
          const ny = distDY / d;
          const penetration = minDist - d;
          
          // Push particle out
          p.pos.x += nx * penetration;
          p.pos.y += ny * penetration;
          
          // Velocity at point of contact on wheel
          const armX = px - wheel.pos.x;
          const armY = py - wheel.pos.y;
          const wheelVelX = -armY * wheel.angularVel;
          const wheelVelY = armX * wheel.angularVel;
          
          // Relative velocity
          const relVelX = p.vel.x - wheelVelX;
          const relVelY = p.vel.y - wheelVelY;
          const vDotN = relVelX * nx + relVelY * ny;
          
          if (vDotN < 0) {
            const bounce = 0.3;
            const friction = 0.9;
            
            // Impulse magnitude
            const j = -(1 + bounce) * vDotN;
            
            // Apply to particle
            p.vel.x += nx * j * friction;
            p.vel.y += ny * j * friction;
            
            // Apply torque to wheel
            // Torque = r x F. Since we treat particles as having unit mass 
            // and the wheel as having a fixed inertia...
            const torque = (armX * (ny * j)) - (armY * (nx * j));
            const inertia = 2000; // Arbitrary moment of inertia
            wheel.angularVel += torque / inertia;
          }
        }
      }
    }
  }
}