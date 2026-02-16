import { dist } from 'math';
import { Economy } from '../input/Economy.js';

/**
 * WheelSystem constants — tune these to adjust responsiveness, max torque,
 * damping, and power generation without digging into logic.
 */
const SPOKE_LENGTH = 100;
const SPOKE_WIDTH = 12;
const NUM_SPOKES = 4;

const PARTICLE_TORQUE_SCALE = 0.6;    // scales torque imparted by particle collisions
const TORQUE_INERTIA = 6000;         // larger -> harder to accelerate wheel
const BOUNCE_COEFF = 0.25;           // collision bounce applied when impacting spoke
const FRICTION_COEFF = 0.92;         // friction applied to particle impulse transfer
const ANGULAR_DAMPING_BASE = 0.985;  // per-frame angular damping base (closer to 1 -> less damping)

const MIN_GENERATION_SPEED = 0.001;   // effectively zero, but prevents noise accumulation

export class WheelSystem {
  static update(state, dt) {
    let needsSave = false;

    for (const wheel of state.wheels) {
      // Ensure accumulator fields exist
      wheel.accAngle = wheel.accAngle || 0;

      // Apply rotation
      wheel.angle += wheel.angularVel * dt;
      
      // Friction/Damping (exponential-ish)
      wheel.angularVel *= Math.pow(ANGULAR_DAMPING_BASE, dt * 60); // normalized per-second feel
      
      // Accumulate signed rotation (radians) and award electricity per full net rotation
      const delta = wheel.angularVel * dt;
      if (Math.abs(wheel.angularVel) > MIN_GENERATION_SPEED) {
        wheel.accAngle += delta;

        let earned = 0;
        // Handle clockwise revolutions
        while (wheel.accAngle >= Math.PI * 2) {
          earned++;
          wheel.accAngle -= Math.PI * 2;
        }
        // Handle counter-clockwise revolutions
        while (wheel.accAngle <= -Math.PI * 2) {
          earned++;
          wheel.accAngle += Math.PI * 2;
        }

        if (earned > 0) {
          state.electricity += earned;
          // Spawn a floating text per awarded unit (batch into single text if multiple)
          Economy.spawnFloatingText(wheel.pos.x, wheel.pos.y - 40, `+${earned}`, "#22d3ee");
          needsSave = true;
        }
      }
    }

    // Only persist if we actually changed the state
    if (needsSave) {
      state.saveLevel();
    }
  }

  static resolveCollisions(p, state, dt) {
    const s = state.settings;
    const pRadius = s.particleSpacing * 0.45;
    
    for (const wheel of state.wheels) {
      for (let i = 0; i < NUM_SPOKES; i++) {
        const spokeAngle = wheel.angle + (i * Math.PI * 2) / NUM_SPOKES;
        const dirX = Math.cos(spokeAngle);
        const dirY = Math.sin(spokeAngle);
        
        // Project particle onto spoke segment
        const dx = p.pos.x - wheel.pos.x;
        const dy = p.pos.y - wheel.pos.y;
        
        let t = (dx * dirX + dy * dirY) / SPOKE_LENGTH;
        t = Math.max(0, Math.min(1, t));
        
        const px = wheel.pos.x + t * dirX * SPOKE_LENGTH;
        const py = wheel.pos.y + t * dirY * SPOKE_LENGTH;
        
        const distDX = p.pos.x - px;
        const distDY = p.pos.y - py;
        const distSq = distDX * distDX + distDY * distDY;
        const minDist = (SPOKE_WIDTH * 0.5) + pRadius;
        
        if (distSq < minDist * minDist) {
          const d = Math.sqrt(distSq) || 0.001;
          const nx = distDX / d;
          const ny = distDY / d;
          const penetration = minDist - d;
          
          // Push particle out
          p.pos.x += nx * penetration;
          p.pos.y += ny * penetration;
          
          // Velocity at point of contact on wheel (tangential)
          const armX = px - wheel.pos.x;
          const armY = py - wheel.pos.y;
          const wheelVelX = -armY * wheel.angularVel;
          const wheelVelY = armX * wheel.angularVel;
          
          // Relative velocity
          const relVelX = p.vel.x - wheelVelX;
          const relVelY = p.vel.y - wheelVelY;
          const vDotN = relVelX * nx + relVelY * ny;
          
          if (vDotN < 0) {
            // Apply reduced bounce/friction to particle
            const j = -(1 + BOUNCE_COEFF) * vDotN;
            p.vel.x += nx * j * FRICTION_COEFF;
            p.vel.y += ny * j * FRICTION_COEFF;
            
            // Compute torque from impulse (scaled down)
            const torque = (armX * (ny * j) - armY * (nx * j)) * PARTICLE_TORQUE_SCALE;
            // Torque sign inversion: subtract so impulse produces correct rotation direction
            wheel.angularVel -= torque / TORQUE_INERTIA;
          }
        }
      }
    }
  }
}