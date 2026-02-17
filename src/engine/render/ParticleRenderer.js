import { state } from 'state';
import { COLORS } from 'constants';
import { lerp, tempToHeatColor } from 'math';

export class ParticleRenderer {
  static draw(ctx) {
    this.drawHeatEffects(ctx);
    if (state.showParticles) {
      this.drawDiscrete(ctx);
    } else {
      this.drawContiguous(ctx);
    }
  }

  static drawHeatEffects(ctx) {
    for (const effect of state.heatEffects) {
      const size = state.settings.brushSize * 1.5;
      const grad = ctx.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, size);
      if (effect.isHeating) {
        grad.addColorStop(0, `rgba(255, 100, 30, ${effect.intensity * 0.6})`);
        grad.addColorStop(1, 'rgba(255, 30, 0, 0)');
      } else {
        grad.addColorStop(0, `rgba(30, 150, 255, ${effect.intensity * 0.6})`);
        grad.addColorStop(1, 'rgba(10, 50, 200, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(effect.x, effect.y, size, 0, Math.PI*2); ctx.fill();
    }
  }

  static drawDiscrete(ctx) {
    for (const tri of state.triangles) {
      const p1 = state.particles[tri.p1];
      const p2 = state.particles[tri.p2];
      const p3 = state.particles[tri.p3];
      if (!p1 || !p2 || !p3) continue;
      ctx.fillStyle = tri.color;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(p1.pos.x, p1.pos.y); ctx.lineTo(p2.pos.x, p2.pos.y); ctx.lineTo(p3.pos.x, p3.pos.y); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const p of state.particles) {
      const size = lerp(state.settings.particleBaseSize, 4, p.temperature);
      const color = COLORS[parseInt(p.color)];
      if (state.showHeatMap) { ctx.fillStyle = tempToHeatColor(p.temperature + 0.2, 1); }
      else { ctx.fillStyle = `hsl(${color.h}, ${color.s}%, ${Math.min(100, color.l + 25 + p.temperature * 20)}%)`; }
      ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size * (1 + p.temperature * 0.5), 0, Math.PI*2); ctx.fill();
    }
  }

  static drawContiguous(ctx) {
    const { particles } = state;
    ctx.globalCompositeOperation = 'lighter';
    for (const spring of state.springs) {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) continue;
      const d = Math.sqrt((p2.pos.x - p1.pos.x)**2 + (p2.pos.y - p1.pos.y)**2);
      if (d > state.settings.particleSpacing * 1.2) {
        const avgTemp = (p1.temperature + p2.temperature) / 2;
        const color1 = COLORS[parseInt(p1.color)];
        const color2 = COLORS[parseInt(p2.color)];
        const avgColor = { h: (color1.h + color2.h) / 2, s: (color1.s + color2.s) / 2, l: (color1.l + color2.l) / 2 };
        const stretchFactor = Math.min(1, spring.restLength / d);
        // Scale connection width based on temperature: frozen is much thinner
        const width = (4 + avgTemp * 22) * stretchFactor;
        const grad = ctx.createLinearGradient(p1.pos.x, p1.pos.y, p2.pos.x, p2.pos.y);
        const connAlpha = 0.22 * stretchFactor;
        if (state.showHeatMap) {
          const heatColor = tempToHeatColor(avgTemp, connAlpha);
          grad.addColorStop(0, heatColor); grad.addColorStop(0.5, heatColor); grad.addColorStop(1, heatColor);
        } else {
          const hslStr = `hsla(${avgColor.h}, ${avgColor.s}%, ${avgColor.l}%, ${connAlpha})`;
          grad.addColorStop(0, hslStr); grad.addColorStop(0.5, `hsla(${avgColor.h}, ${avgColor.s}%, ${avgColor.l + 2}%, ${connAlpha * 1.2})`); grad.addColorStop(1, hslStr);
        }
        ctx.strokeStyle = grad; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p1.pos.x, p1.pos.y); ctx.lineTo(p2.pos.x, p2.pos.y); ctx.stroke();
      }
    }
    for (const p of state.particles) {
      const isGas = p.temperature >= state.settings.liquidToGasThreshold;
      // Glow width scales significantly with temperature: frozen is thin, hot is thick
      const size = (isGas ? 15 : 8) + p.temperature * 35;
      const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, size);
      const color = COLORS[parseInt(p.color)];
      // Strength also scales: frozen is fainter
      const tempAlpha = 0.4 + p.temperature * 0.6;
      const baseAlpha = (isGas ? 0.12 : 0.3) * tempAlpha;
      const hueShift = p.temperature * 20;
      if (state.showHeatMap) { grad.addColorStop(0, tempToHeatColor(p.temperature, baseAlpha)); grad.addColorStop(0.5, tempToHeatColor(p.temperature, baseAlpha * 0.4)); grad.addColorStop(1, 'transparent'); }
      else {
        const coreHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${baseAlpha})`;
        const midHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${baseAlpha * 0.45})`;
        grad.addColorStop(0, coreHsl); grad.addColorStop(0.4, midHsl); grad.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}