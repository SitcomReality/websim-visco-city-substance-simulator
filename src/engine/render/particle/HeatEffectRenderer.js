import { state } from 'state';
import { PARTICLE_VISUALS as V } from './VisualConstants.js';

export class HeatEffectRenderer {
  static draw(ctx) {
    for (const effect of state.heatEffects) {
      const size = state.settings.brushSize * V.HEAT_EFFECT_SIZE_MULT;
      const grad = ctx.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, size);
      
      if (effect.isHeating) {
        grad.addColorStop(0, `rgba(255, 100, 30, ${effect.intensity * V.HEAT_EFFECT_ALPHA_MULT})`);
        grad.addColorStop(1, 'rgba(255, 30, 0, 0)');
      } else {
        grad.addColorStop(0, `rgba(30, 150, 255, ${effect.intensity * V.HEAT_EFFECT_ALPHA_MULT})`);
        grad.addColorStop(1, 'rgba(10, 50, 200, 0)');
      }
      
      ctx.fillStyle = grad;
      ctx.beginPath(); 
      ctx.arc(effect.x, effect.y, size, 0, Math.PI * 2); 
      ctx.fill();
    }
  }
}