import { lerp } from 'math';

/**
 * Handles heat transfer, phase changes, and ambient temperature normalization.
 */
export class ThermalSystem {
  static update(state, hash) {
    const s = state.settings;
    const particles = state.particles;
    const cellSize = hash.cellSize;

    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      const nearbyIndices = hash.getNearbyIndices(p1.pos);
      
      let sumTemp = 0;
      let neighbors = 0;

      for (const j of nearbyIndices) {
        if (i === j) continue;
        const p2 = particles[j];
        const dSq = (p1.pos.x - p2.pos.x)**2 + (p1.pos.y - p2.pos.y)**2;
        if (dSq < cellSize * cellSize) {
          sumTemp += p2.temperature;
          neighbors++;
        }
      }

      // Phase Check
      const isGas = p1.temperature >= s.liquidToGasThreshold;

      // Heat Sharing
      if (neighbors > 0) {
        const avgLocalTemp = sumTemp / neighbors;
        const heatExchangeRate = isGas ? 0.001 : 0.08; 
        p1.temperature = lerp(p1.temperature, avgLocalTemp, heatExchangeRate);
      }

      // Insulation & Phase Dynamics
      let effectiveReturnSpeed;
      if (isGas) {
        effectiveReturnSpeed = s.tempReturnSpeed * 0.05;
        const rainChance = 0.0015; 
        if (p1.temperature > s.ambientTemperature && Math.random() < rainChance) {
          p1.temperature -= 0.12; 
        }
      } else {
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
  }
}