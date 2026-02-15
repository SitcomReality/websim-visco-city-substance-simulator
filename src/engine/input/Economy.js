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

  static deductCost(type, length = 1) {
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
  }
}