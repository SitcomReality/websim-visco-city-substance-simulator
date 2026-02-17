import { CELL_SIZE } from '../constants.js';

export class Persistence {
  static serialize(state) {
    return {
      version: 4,
      walls: state.walls,
      heaters: state.heaters.map(h => ({ gridX: h.gridX, gridY: h.gridY, powered: h.powered, powerTimer: h.powerTimer || 0 })),
      coolers: state.coolers.map(c => ({ gridX: c.gridX, gridY: c.gridY, powered: c.powered, powerTimer: c.powerTimer || 0 })),
      batteries: state.batteries.map(b => ({ gridX: b.gridX, gridY: b.gridY, type: b.type, charge: b.charge })),
      powerLines: state.powerLines,
      wheels: state.wheels.map(w => ({ gridX: w.gridX, gridY: w.gridY })),
      manualWheels: state.manualWheels.map(w => ({ gridX: w.gridX, gridY: w.gridY })),
      currency: state.currency,
      electricity: state.electricity,
      gameMode: state.gameMode
    };
  }

  static deserialize(state, data) {
    state.clear();
    state.walls = data.walls || [];
    state.heaters = (data.heaters || []).map(h => {
      state.grid.occupied.set(`${h.gridX},${h.gridY}`, 'heater');
      return { gridX: h.gridX, gridY: h.gridY, pos: { x: (h.gridX + 0.5) * CELL_SIZE, y: (h.gridY + 0.5) * CELL_SIZE }, powered: h.powered || false, powerTimer: h.powerTimer || 0 };
    });
    state.coolers = (data.coolers || []).map(c => {
      state.grid.occupied.set(`${c.gridX},${c.gridY}`, 'cooler');
      return { gridX: c.gridX, gridY: c.gridY, pos: { x: (c.gridX + 0.5) * CELL_SIZE, y: (c.gridY + 0.5) * CELL_SIZE }, powered: c.powered || false, powerTimer: c.powerTimer || 0 };
    });
    state.batteries = (data.batteries || []).map(b => {
      state.grid.occupied.set(`${b.gridX},${b.gridY}`, b.type);
      return { gridX: b.gridX, gridY: b.gridY, pos: { x: (b.gridX + 0.5) * CELL_SIZE, y: (b.gridY + 0.5) * CELL_SIZE }, type: b.type, charge: b.charge || 0, maxCharge: b.type === 'battery_small' ? 100 : 500 };
    });
    state.powerLines = data.powerLines || [];
    state.wheels = (data.wheels || []).map(w => {
      state.grid.occupied.set(`${w.gridX},${w.gridY}`, 'wheel');
      return { gridX: w.gridX, gridY: w.gridY, pos: { x: (w.gridX + 0.5) * CELL_SIZE, y: (w.gridY + 0.5) * CELL_SIZE }, angle: -Math.PI / 2, prevAngle: -Math.PI / 2, angularVel: 0, accAngle: 0 };
    });
    state.manualWheels = (data.manualWheels || []).map(w => {
      for(let ox=0; ox<2; ox++) for(let oy=0; oy<2; oy++) state.grid.occupied.set(`${w.gridX + ox},${w.gridY + oy}`, 'manual_wheel');
      return { gridX: w.gridX, gridY: w.gridY, pos: { x: (w.gridX + 1) * CELL_SIZE, y: (w.gridY + 1) * CELL_SIZE }, angle: 0, prevAngle: 0, angularVel: 0, accAngle: 0 };
    });
    state.currency = typeof data.currency === 'number' ? data.currency : state.currency;
    state.electricity = typeof data.electricity === 'number' ? data.electricity : state.electricity;
    state.gameMode = data.gameMode || 'creative';
  }

  static save(state) {
    const data = this.serialize(state);
    localStorage.setItem('visco_city_save_v4', JSON.stringify(data));
  }

  static load(state) {
    const saved = localStorage.getItem('visco_city_save_v4');
    if (!saved) return false;
    try {
      const data = JSON.parse(saved);
      this.deserialize(state, data);
      return true;
    } catch (e) {
      console.error("Failed load:", e);
      return false;
    }
  }
}