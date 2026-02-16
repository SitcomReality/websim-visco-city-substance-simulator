import { state } from 'state';
import { dist } from 'math';
import { Economy } from './Economy.js';

/**
 * Encapsulates the core logic for each interactive tool.
 */
export class ToolActions {
  static addParticles(mx, my) {
    if (!Economy.canAfford('particle')) return;
    
    const s = state.settings;
    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * s.brushSize * 0.7;
      const x = mx + Math.cos(angle) * r;
      const y = my + Math.sin(angle) * r;
      
      const p = {
        pos: { x, y },
        vel: { x: (Math.random()-0.5)*1.5, y: (Math.random()-0.5)*1.5 },
        force: { x: 0, y: 0 },
        mass: s.particleMass,
        temperature: s.brushTemperature,
        color: state.colorIndex.toString(),
        viscosity: 0.5,
        isFixed: false
      };
      state.particles.push(p);

      // Simple auto-spring link for new particles (only if cold)
      const newIdx = state.particles.length - 1;
      if (p.temperature < s.solidToSoftThreshold) {
        state.particles.forEach((other, oIdx) => {
          if (newIdx === oIdx) return;
          if (other.temperature < s.solidToSoftThreshold) {
            const d = dist(p.pos, other.pos);
            if (d < s.particleSpacing * 1.5) {
                state.springs.push({ 
                    p1: newIdx, 
                    p2: oIdx, 
                    restLength: Math.max(d, s.particleSpacing * 0.9) 
                });
            }
          }
        });
      }
    }
    
    Economy.deductCost('particle', 1, mx, my);
  }

  static eraseSubstance(mx, my) {
    const brush = state.settings.brushSize;
    const initialCount = state.particles.length;
    
    state.particles = state.particles.filter(p => dist(p.pos, {x: mx, y: my}) > brush);
    
    if (state.particles.length !== initialCount) {
      state.springs = [];
      const spacing = state.settings.particleSpacing;
      state.particles.forEach((p1, i) => {
        let bonds = 0;
        state.particles.forEach((p2, j) => {
          if (i >= j || bonds > 4) return;
          const d = dist(p1.pos, p2.pos);
          if (d < spacing * 1.4) {
            state.springs.push({ p1: i, p2: j, restLength: Math.max(d, spacing * 0.9) });
            bonds++;
          }
        });
      });
    }
  }

  static eraseProps(mx, my) {
    const brush = state.settings.brushSize;
    const eraseFromArray = (arr) => {
      return arr.filter(obj => {
        return !obj.points.some(pt => dist(pt, {x: mx, y: my}) < brush);
      });
    };
    
    const wCount = state.walls.length;
    const hCount = state.heaters.length;
    const cCount = state.coolers.length;
    const bCount = state.batteries.length;
    const plCount = state.powerLines.length;
    const whCount = state.wheels.length;
    const mwhCount = state.manualWheels.length;

    state.walls = eraseFromArray(state.walls);
    state.heaters = state.heaters.filter(h => dist(h.pos, {x: mx, y: my}) > brush);
    state.coolers = state.coolers.filter(c => dist(c.pos, {x: mx, y: my}) > brush);
    state.batteries = state.batteries.filter(b => dist(b.pos, {x: mx, y: my}) > brush);
    state.powerLines = state.powerLines.filter(pl => {
      return dist(pl.from, {x: mx, y: my}) > brush && dist(pl.to, {x: mx, y: my}) > brush;
    });
    state.wheels = state.wheels.filter(w => dist(w.pos, {x: mx, y: my}) > brush);
    state.manualWheels = state.manualWheels.filter(w => dist(w.pos, {x: mx, y: my}) > brush);

    if (wCount !== state.walls.length || hCount !== state.heaters.length || 
        cCount !== state.coolers.length || bCount !== state.batteries.length ||
        plCount !== state.powerLines.length || whCount !== state.wheels.length ||
        mwhCount !== state.manualWheels.length) {
      
      // Rebuild grid occupancy
      state.grid.occupied.clear();
      state.heaters.forEach(h => state.grid.occupied.set(`${h.gridX},${h.gridY}`, 'heater'));
      state.coolers.forEach(c => state.grid.occupied.set(`${c.gridX},${c.gridY}`, 'cooler'));
      state.batteries.forEach(b => state.grid.occupied.set(`${b.gridX},${b.gridY}`, b.type));
      state.wheels.forEach(w => state.grid.occupied.set(`${w.gridX},${w.gridY}`, 'wheel'));
      state.manualWheels.forEach(w => {
        for(let ox=0; ox<2; ox++) {
          for(let oy=0; oy<2; oy++) {
            state.grid.occupied.set(`${w.gridX+ox},${w.gridY+oy}`, 'manual_wheel');
          }
        }
      });
      
      state.saveLevel();
    }
  }

  static heatParticles(mx, my, isHeating) {
    const brush = state.settings.brushSize;
    const rate = isHeating ? state.settings.heatingRate * 2 : -state.settings.coolingRate * 4;
    state.particles.forEach(p => {
      const d = dist(p.pos, {x: mx, y: my});
      if (d < brush) {
        const factor = (1 - d / brush);
        p.temperature = Math.max(0, Math.min(1, p.temperature + rate * factor));
      }
    });
    state.heatEffects.push({ x: mx, y: my, intensity: 1, isHeating });
  }
}