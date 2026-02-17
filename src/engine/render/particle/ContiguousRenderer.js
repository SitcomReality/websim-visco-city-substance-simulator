import { state } from 'state';
import { COLORS } from 'constants';
import { tempToHeatColor } from 'math';
import { PARTICLE_VISUALS as V } from './VisualConstants.js';

export class ContiguousRenderer {
  static draw(ctx) {
    const { particles } = state;
    ctx.globalCompositeOperation = 'lighter';

    // 1. Draw connecting springs (Substance body)
    for (const spring of state.springs) {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) continue;

      const dx = p2.pos.x - p1.pos.x;
      const dy = p2.pos.y - p1.pos.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      const color1 = COLORS[parseInt(p1.color)];
      const color2 = COLORS[parseInt(p2.color)];
      const avgColor = { 
        h: (color1.h + color2.h) / 2, 
        s: (color1.s + color2.s) / 2, 
        l: (color1.l + color2.l) / 2 
      };
      
      const stretchFactor = Math.min(1.2, spring.restLength / (d + 0.1));
      // Width scales with temperature
      const width = (V.CONTIGUOUS_SPRING_WIDTH_MIN + avgTemp * (V.CONTIGUOUS_SPRING_WIDTH_MAX - V.CONTIGUOUS_SPRING_WIDTH_MIN)) * Math.min(1, stretchFactor);
      
      const grad = ctx.createLinearGradient(p1.pos.x, p1.pos.y, p2.pos.x, p2.pos.y);
      const connAlpha = V.CONTIGUOUS_SPRING_ALPHA_BASE * Math.min(1, stretchFactor);
      
      if (state.showHeatMap) {
        const heatColor = tempToHeatColor(avgTemp, connAlpha);
        grad.addColorStop(0, heatColor); grad.addColorStop(0.5, heatColor); grad.addColorStop(1, heatColor);
      } else {
        const hslStr = `hsla(${avgColor.h}, ${avgColor.s}%, ${avgColor.l}%, ${connAlpha})`;
        grad.addColorStop(0, hslStr); 
        grad.addColorStop(0.5, `hsla(${avgColor.h}, ${avgColor.s}%, ${avgColor.l + 2}%, ${connAlpha * 1.2})`); 
        grad.addColorStop(1, hslStr);
      }
      
      ctx.strokeStyle = grad; 
      ctx.lineWidth = width; 
      ctx.lineCap = 'round'; 
      ctx.beginPath(); 
      ctx.moveTo(p1.pos.x, p1.pos.y); 
      ctx.lineTo(p2.pos.x, p2.pos.y); 
      ctx.stroke();
    }

    // 2. Draw particle glows
    for (const p of particles) {
      const isGas = p.temperature >= state.settings.liquidToGasThreshold;
      const baseSize = isGas ? V.GLOW_SIZE_GAS_BASE : V.GLOW_SIZE_LIQUID_BASE;
      
      // Use squared temperature for non-linear bloom (stays sharper for longer)
      const tempSq = p.temperature * p.temperature;
      const size = baseSize + tempSq * V.GLOW_SIZE_TEMP_SCALE;
      
      const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, size);
      const color = COLORS[parseInt(p.color)];
      
      const tempAlpha = V.GLOW_ALPHA_TEMP_BASE + tempSq * V.GLOW_ALPHA_TEMP_SCALE;
      const baseOpacity = isGas ? V.GLOW_BASE_OPACITY_GAS : V.GLOW_BASE_OPACITY_LIQUID;
      const alpha = baseOpacity * tempAlpha;
      const hueShift = p.temperature * V.GLOW_HUE_SHIFT_MAX;

      if (state.showHeatMap) { 
        grad.addColorStop(0, tempToHeatColor(p.temperature, alpha)); 
        grad.addColorStop(0.5, tempToHeatColor(p.temperature, alpha * V.GLOW_GRADIENT_MID_STOP)); 
        grad.addColorStop(1, 'transparent'); 
      } else {
        const coreHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${alpha})`;
        const midHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${alpha * V.GLOW_GRADIENT_MID_STOP})`;
        grad.addColorStop(0, coreHsl); 
        grad.addColorStop(0.4, midHsl); 
        grad.addColorStop(1, 'transparent');
      }
      
      ctx.fillStyle = grad; 
      ctx.beginPath(); 
      ctx.arc(p.pos.x, p.pos.y, size, 0, Math.PI * 2); 
      ctx.fill();
    }
    
    ctx.globalCompositeOperation = 'source-over';
  }
}