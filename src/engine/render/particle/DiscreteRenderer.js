import { state } from 'state';
import { COLORS } from 'constants';
import { lerp, tempToHeatColor } from 'math';
import { PARTICLE_VISUALS as V } from './VisualConstants.js';

export class DiscreteRenderer {
  static draw(ctx) {
    // 1. Draw structural triangles
    for (const tri of state.triangles) {
      const p1 = state.particles[tri.p1];
      const p2 = state.particles[tri.p2];
      const p3 = state.particles[tri.p3];
      if (!p1 || !p2 || !p3) continue;
      
      ctx.fillStyle = tri.color;
      ctx.globalAlpha = V.DISCRETE_TRIANGLE_ALPHA;
      ctx.beginPath(); 
      ctx.moveTo(p1.pos.x, p1.pos.y); 
      ctx.lineTo(p2.pos.x, p2.pos.y); 
      ctx.lineTo(p3.pos.x, p3.pos.y); 
      ctx.closePath(); 
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 2. Draw individual particles
    for (const p of state.particles) {
      const baseSize = state.settings.particleBaseSize;
      const size = lerp(baseSize, V.DISCRETE_SIZE_LERP_TARGET, p.temperature);
      const color = COLORS[parseInt(p.color)];
      
      if (state.showHeatMap) { 
        ctx.fillStyle = tempToHeatColor(p.temperature + 0.2, 1); 
      } else { 
        const brightnessBonus = 25 + p.temperature * 20;
        ctx.fillStyle = `hsl(${color.h}, ${color.s}%, ${Math.min(100, color.l + brightnessBonus)}%)`; 
      }
      
      ctx.beginPath(); 
      ctx.arc(p.pos.x, p.pos.y, size * (1 + p.temperature * V.DISCRETE_TEMP_SIZE_GROWTH), 0, Math.PI * 2); 
      ctx.fill();
    }
  }
}