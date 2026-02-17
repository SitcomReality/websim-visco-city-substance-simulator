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

      const d = Math.sqrt((p2.pos.x - p1.pos.x)**2 + (p2.pos.y - p1.pos.y)**2);
      if (d > state.settings.particleSpacing * 1.2) {
        const avgTemp = (p1.temperature + p2.temperature) / 2;
        const color1 = COLORS[parseInt(p1.color)];
        const color2 = COLORS[parseInt(p2.color)];
        const avgColor = { 
          h: (color1.h + color2.h) / 2, 
          s: (color1.s + color2.s) / 2, 
          l: (color1.l + color2.l) / 2 
        };
        
        const stretchFactor = Math.min(1, spring.restLength / d);
        // Width scales with temperature
        const width = (V.CONTIGUOUS_SPRING_WIDTH_MIN + avgTemp * (V.CONTIGUOUS_SPRING_WIDTH_MAX - V.CONTIGUOUS_SPRING_WIDTH_MIN)) * stretchFactor;
        
        const grad = ctx.createLinearGradient(p1.pos.x, p1.pos.y, p2.pos.x, p2.pos.y);
        const connAlpha = V.CONTIGUOUS_SPRING_ALPHA_BASE * stretchFactor;
        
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
    }

    // 2. Draw particle glows & cores
    for (const p of particles) {
      const isGas = p.temperature >= state.settings.liquidToGasThreshold;
      const color = COLORS[parseInt(p.color)];

      // --- Solid Core Drawing (for sludge/frozen) ---
      // This makes cool sludge look more "solid" and less like a cloud.
      const coreFadeRange = V.CORE_FADE_END - V.CORE_FADE_START;
      const coreAlphaMult = 1 - Math.max(0, Math.min(1, (p.temperature - V.CORE_FADE_START) / coreFadeRange));
      
      if (coreAlphaMult > 0.01) {
        ctx.globalCompositeOperation = 'source-over';
        const coreAlpha = V.CORE_ALPHA_MAX * coreAlphaMult;
        if (state.showHeatMap) {
          ctx.fillStyle = tempToHeatColor(p.temperature, coreAlpha);
        } else {
          ctx.fillStyle = `hsla(${color.h}, ${color.s}%, ${Math.min(100, color.l + 10)}%, ${coreAlpha})`;
        }
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, V.CORE_SIZE_BASE, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      }

      // --- Hazy Glow Drawing ---
      // We use a power function for the temperature-alpha so it stays sharp/cold longer
      const baseSize = isGas ? V.GLOW_SIZE_GAS_BASE : V.GLOW_SIZE_LIQUID_BASE;
      const size = baseSize + Math.pow(p.temperature, 1.5) * V.GLOW_SIZE_TEMP_SCALE;
      
      const tempAlpha = V.GLOW_ALPHA_TEMP_BASE + Math.pow(p.temperature, 2) * V.GLOW_ALPHA_TEMP_SCALE;
      const baseOpacity = isGas ? V.GLOW_BASE_OPACITY_GAS : V.GLOW_BASE_OPACITY_LIQUID;
      const alpha = baseOpacity * tempAlpha;
      
      if (alpha > 0.005) {
        const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, size);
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
    }
    
    ctx.globalCompositeOperation = 'source-over';
  }
}