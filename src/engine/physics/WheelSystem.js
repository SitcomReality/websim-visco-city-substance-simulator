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

    // Decay power timers on all consumers
    const deltaMs = dt * 1000;
    state.heaters.forEach(h => {
      if (h.powerTimer > 0) {
        h.powerTimer = Math.max(0, h.powerTimer - deltaMs);
        h.powered = h.powerTimer > 0;
      }
    });
    state.coolers.forEach(c => {
      if (c.powerTimer > 0) {
        c.powerTimer = Math.max(0, c.powerTimer - deltaMs);
        c.powered = c.powerTimer > 0;
      }
    });

    // Update power network
    this.updatePowerNetwork(state);

    // Regular Power Wheels
    for (const wheel of state.wheels) {
      // Ensure accumulator fields exist
      if (wheel.accAngle === undefined) wheel.accAngle = 0;
      if (wheel.prevAngle === undefined) wheel.prevAngle = wheel.angle || 0;

      // Apply rotation
      wheel.angle += wheel.angularVel * dt;
      
      // Friction/Damping
      wheel.angularVel *= Math.pow(ANGULAR_DAMPING_BASE, dt * 60);
      
      // Track actual rotation of the hub (which also moves the primary spoke)
      let delta = wheel.angle - wheel.prevAngle;

      // Normalize delta to [-PI, PI] to handle wraparound cleanly
      const TWO_PI = Math.PI * 2;
      if (delta > Math.PI) delta -= TWO_PI;
      else if (delta < -Math.PI) delta += TWO_PI;

      wheel.prevAngle = wheel.angle;
      wheel.accAngle += delta;

      let earned = 0;
      // Track full revolutions in either direction
      while (wheel.accAngle >= TWO_PI) {
        earned++;
        wheel.accAngle -= TWO_PI;
      }
      while (wheel.accAngle <= -TWO_PI) {
        earned++;
        wheel.accAngle += TWO_PI;
      }

      if (earned > 0) {
        state.electricity += earned;
        Economy.spawnFloatingText(wheel.pos.x, wheel.pos.y - 60, `+${earned}⚡`, "#22d3ee");
        needsSave = true;
      }
    }

    // Manual Crank Generators
    const now = Date.now();
    for (const mWheel of state.manualWheels) {
      // Auto-click logic
      if (state.activeManualWheel === mWheel && (now - state.lastAutoClickTime) >= 500) {
        this.addManualImpulse(mWheel);
        state.lastAutoClickTime = now;
      }

      // Visual pulse decay — scale per-update without the extra *60 so clicks produce a visible pulse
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
        state.electricity += earned;
        Economy.spawnFloatingText(mWheel.pos.x, mWheel.pos.y - 40, `+${earned}⚡`, "#fbbf24");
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
      if (newIntensity < 0.05) {
        state.powerlineFlashes.delete(idx);
      } else {
        state.powerlineFlashes.set(idx, newIntensity);
      }
    });

    // Process each powerline
    state.powerLines.forEach((line, lineIdx) => {
      // Find connected devices
      const battery = this.findDeviceAt(state.batteries, line.from) || this.findDeviceAt(state.batteries, line.to);
      const wheel = this.findDeviceAt(state.wheels, line.from) || this.findDeviceAt(state.wheels, line.to);
      const manualWheel = this.findDeviceAt(state.manualWheels, line.from) || this.findDeviceAt(state.manualWheels, line.to);
      const heater = this.findDeviceAt(state.heaters, line.from) || this.findDeviceAt(state.heaters, line.to);
      const cooler = this.findDeviceAt(state.coolers, line.from) || this.findDeviceAt(state.coolers, line.to);

      // Producers: wheels, manualWheels, batteries (when charged)
      const hasProducer = wheel || manualWheel || (battery && battery.charge >= 1);
      
      // Consumers: heaters, coolers, batteries (when not full)
      const consumer = heater || cooler || (battery && battery.charge < battery.maxCharge);

      if (!hasProducer || !consumer) return;

      let powerTransferred = false;

      // Try to power heater
      if (heater && heater.powerTimer <= 0) {
        if (battery && battery.charge >= HEATER_ELECTRICITY_COST) {
          battery.charge -= HEATER_ELECTRICITY_COST;
          heater.powerTimer = HEATER_POWER_DURATION_MS;
          heater.powered = true;
          powerTransferred = true;
        } else if ((wheel || manualWheel) && state.electricity >= HEATER_ELECTRICITY_COST) {
          state.electricity -= HEATER_ELECTRICITY_COST;
          heater.powerTimer = HEATER_POWER_DURATION_MS;
          heater.powered = true;
          powerTransferred = true;
        }
      }

      // Try to power cooler
      if (cooler && cooler.powerTimer <= 0) {
        if (battery && battery.charge >= COOLER_ELECTRICITY_COST) {
          battery.charge -= COOLER_ELECTRICITY_COST;
          cooler.powerTimer = COOLER_POWER_DURATION_MS;
          cooler.powered = true;
          powerTransferred = true;
        } else if ((wheel || manualWheel) && state.electricity >= COOLER_ELECTRICITY_COST) {
          state.electricity -= COOLER_ELECTRICITY_COST;
          cooler.powerTimer = COOLER_POWER_DURATION_MS;
          cooler.powered = true;
          powerTransferred = true;
        }
      }

      // Charge battery from generators (still continuous for smooth charging)
      if (battery && battery.charge < battery.maxCharge) {
        if (wheel && Math.abs(wheel.angularVel) > 0.01) {
          const chargeRate = Math.abs(wheel.angularVel) * 0.5;
          battery.charge = Math.min(battery.maxCharge, battery.charge + chargeRate);
          powerTransferred = true;
        }
        if (manualWheel && Math.abs(manualWheel.angularVel) > 0.01) {
          const chargeRate = Math.abs(manualWheel.angularVel) * 0.5;
          battery.charge = Math.min(battery.maxCharge, battery.charge + chargeRate);
          powerTransferred = true;
        }
      }

      // Light up powerline when power flows
      if (powerTransferred) {
        state.powerlineFlashes.set(lineIdx, 1.0);
      }
    });
  }

  static findDeviceAt(devices, pos) {
    const threshold = 30;
    return devices.find(d => {
      const dx = d.pos.x - pos.x;
      const dy = d.pos.y - pos.y;
      return Math.sqrt(dx * dx + dy * dy) < threshold;
    });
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