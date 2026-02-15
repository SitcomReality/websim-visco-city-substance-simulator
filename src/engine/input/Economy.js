import { state } from 'state';
import { COSTS } from 'constants';

/**
 * Handles currency checks and deductions for the challenge game mode.
 */
export class Economy {
  static canAfford(type, length = 1) {
    if (state.gameMode !== 'challenge') return true;
    
    let cost = 0;
    if (type === 'wall') {
      cost = Math.floor(length * COSTS.wallPerUnit);
    } else if (type === 'particle') {
      cost = COSTS.particle;
    } else {
      cost = COSTS[type] || 0;
    }
    
    return state.currency >= cost;
  }

  static deductCost(type, length = 1, x, y) {
    if (state.gameMode !== 'challenge') return;
    
    let cost = 0;
    if (type === 'wall') {
      cost = Math.floor(length * COSTS.wallPerUnit);
    } else if (type === 'particle') {
      cost = COSTS.particle;
    } else {
      cost = COSTS[type] || 0;
    }
    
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