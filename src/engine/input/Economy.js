import { state } from 'state';
import { COSTS } from 'constants';

/**
 * Handles currency checks and deductions for the challenge game mode.
 */
export class Economy {
  static getCost(type, length = 1) {
    if (state.gameMode !== 'challenge') return 0;
    if (type === 'wall') return Math.floor(length * (COSTS.wallPerUnit || 0));
    if (type === 'heater') return Math.floor(length * (COSTS.heaterPerUnit || 0));
    if (type === 'cooler') return Math.floor(length * (COSTS.coolerPerUnit || 0));
    if (type === 'particle') return COSTS.particle;
    return COSTS[type] || 0;
  }

  static canAfford(type, length = 1) {
    if (state.gameMode !== 'challenge') return true;
    const cost = this.getCost(type, length);
    return state.currency >= cost;
  }

  static deductCost(type, length = 1, x, y) {
    if (state.gameMode !== 'challenge') return;
    const cost = this.getCost(type, length);
    state.currency -= cost;

    if (x !== undefined && y !== undefined && cost > 0) {
      this.spawnFloatingText(x, y, `-${cost}`, '#ef4444');
    }
  }

  static spawnFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      velY: -1.5
    });
  }
}