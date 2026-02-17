import { dist } from 'math';
import { Economy } from '../input/Economy.js';
import { HEATER_ELECTRICITY_COST, COOLER_ELECTRICITY_COST, HEATER_POWER_DURATION_MS, COOLER_POWER_DURATION_MS } from 'constants';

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

const MANUAL_INERTIA = 10000;
const MANUAL_CLICK_IMPULSE = 100;
const MANUAL_SPEED_CAP = 0.1;
const MANUAL_DAMPING = 0.99993;

export class WheelSystem {
  static update(state, dt) {
    let needsSave = false;

    // Decay power timers on all consumers based on frame time (~16.6ms at 60fps)
    const frameMs = 16.6 * dt;
    state.heaters.forEach(h => {
      h.powerTimer = Math.max(0, h.powerTimer - frameMs);
      h.powered = h.powerTimer > 0;
    });
    state.coolers.forEach(c => {
      c.powerTimer = Math.max(0, c.powerTimer - frameMs);
      c.powered = c.powerTimer > 0;
    });

    // Update power network pull logic
    this.updatePowerNetwork(state);

    // Regular Power Wheels
    for (const wheel of state.wheels) {
      if (wheel.accAngle === undefined) wheel.accAngle = 0;
      if (wheel.prevAngle === undefined) wheel.prevAngle = wheel.angle || 0;

      wheel.angle += wheel.angularVel * dt;
      wheel.angularVel *= Math.pow(ANGULAR_DAMPING_BASE, dt * 60);
      
      let delta = wheel.angle - wheel.prevAngle;
      const TWO_PI = Math.PI * 2;
      if (delta > Math.PI) delta -= TWO_PI;
      else if (delta < -Math.PI) delta += TWO_PI;

      wheel.prevAngle = wheel.angle;
      wheel.accAngle += delta;

      let earned = 0;
      while (wheel.accAngle >= TWO_PI) { earned++; wheel.accAngle -= TWO_PI; }
      while (wheel.accAngle <= -TWO_PI) { earned++; wheel.accAngle += TWO_PI; }

      if (earned > 0) {
        this.distributePower(state, wheel, earned, "#22d3ee");
        needsSave = true;
      }
    }

    // Manual Crank Generators
    const now = Date.now();
    for (const mWheel of state.manualWheels) {
      if (state.activeManualWheel === mWheel && (now - state.lastAutoClickTime) >= 500) {
        this.addManualImpulse(mWheel);
        state.lastAutoClickTime = now;
      }

      if (mWheel.pulse > 0) mWheel.pulse -= 0.08 * dt;
      if (mWheel.pulse < 0) mWheel.pulse = 0;

      mWheel.angle += mWheel.angularVel * dt;
      mWheel.angularVel *= Math.pow(MANUAL_DAMPING, dt * 60);
      
      let delta = mWheel.angle - mWheel.prevAngle;
      const TWO_PI = Math.PI * 2;
      if (delta > Math.PI) delta -= TWO_PI;
      else if (delta < -Math.PI) delta += TWO_PI;
      mWheel.prevAngle = mWheel.angle;
      
      if (mWheel.accAngle === undefined) mWheel.accAngle = 0;
      mWheel.accAngle += delta;

      let earned = 0;
      while (mWheel.accAngle >= TWO_PI) { earned++; mWheel.accAngle -= TWO_PI; }
      while (mWheel.accAngle <= -TWO_PI) { earned++; mWheel.accAngle += TWO_PI; }

      if (earned > 0) {
        this.distributePower(state, mWheel, earned, "#fbbf24");
        needsSave = true;
      }
    }

    // Only persist if we actually changed the state
    if (needsSave) {
      state.saveLevel();
    }
  }

  static updatePowerNetwork(state) {
    // Decay powerline flashes
    state.powerlineFlashes.forEach((intensity, idx) => {
      const newIntensity = intensity * 0.85;
      if (newIntensity < 0.05) state.powerlineFlashes.delete(idx);
      else state.powerlineFlashes.set(idx, newIntensity);
    });

    // Heater/Cooler "Pull" Logic: If empty, try to get energy from connected batteries or global grid
    [...state.heaters, ...state.coolers].forEach(device => {
      if (device.powerTimer <= 0) {
        const lines = state.powerLines.map((l, idx) => ({l, idx})).filter(item => 
          this.isNear(item.l.from, device.pos) || this.isNear(item.l.to, device.pos)
        );

        for (const item of lines) {
          const otherEnd = this.isNear(item.l.from, device.pos) ? item.l.to : item.l.from;
          
          // Try to pull from connected battery
          const battery = state.batteries.find(b => this.isNear(b.pos, otherEnd));
          if (battery && battery.charge >= 1) {
            battery.charge -= 1;
            device.powerTimer = HEATER_POWER_DURATION_MS;
            device.powered = true;
            state.powerlineFlashes.set(item.idx, 1.0);
            return;
          }

          // Fallback: Pull from global pool through any connected line
          if (state.electricity >= 1) {
            state.electricity -= 1;
            device.powerTimer = HEATER_POWER_DURATION_MS;
            device.powered = true;
            state.powerlineFlashes.set(item.idx, 1.0);
            return;
          }
        }
      }
    });
  }

  static distributePower(state, source, amount, textColor) {
    Economy.spawnFloatingText(source.pos.x, source.pos.y - 40, `+${amount}⚡`, textColor);
    
    for (let i = 0; i < amount; i++) {
      let handled = false;
      const lines = state.powerLines.map((l, idx) => ({l, idx})).filter(item => 
        this.isNear(item.l.from, source.pos) || this.isNear(item.l.to, source.pos)
      );

      // 1. Prioritize empty heaters/coolers
      for (const item of lines) {
        const otherEnd = this.isNear(item.l.from, source.pos) ? item.l.to : item.l.from;
        const consumer = state.heaters.find(h => this.isNear(h.pos, otherEnd)) || 
                         state.coolers.find(c => this.isNear(c.pos, otherEnd));
        if (consumer && consumer.powerTimer <= 200) { // Slight overlap for smooth operation
          consumer.powerTimer = HEATER_POWER_DURATION_MS;
          consumer.powered = true;
          state.powerlineFlashes.set(item.idx, 1.0);
          handled = true;
          break;
        }
      }
      if (handled) continue;

      // 2. Secondary: Charge connected batteries
      for (const item of lines) {
        const otherEnd = this.isNear(item.l.from, source.pos) ? item.l.to : item.l.from;
        const battery = state.batteries.find(b => this.isNear(b.pos, otherEnd));
        if (battery && battery.charge < battery.maxCharge) {
          battery.charge++;
          state.powerlineFlashes.set(item.idx, 1.0);
          handled = true;
          break;
        }
      }

      // 3. Fallback: Add to global bank
      if (!handled) {
        state.electricity++;
      }
    }
  }

  static isNear(p1, p2) {
    return dist(p1, p2) < 30;
  }



  static addManualImpulse(wheel) {
    wheel.angularVel = Math.min(MANUAL_SPEED_CAP, wheel.angularVel + (MANUAL_CLICK_IMPULSE / MANUAL_INERTIA));
    wheel.pulse = 1.0;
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