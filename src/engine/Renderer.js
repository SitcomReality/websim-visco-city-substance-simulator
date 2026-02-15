import { state } from 'state';
import { COLORS } from 'constants';
import { lerp, tempToHeatColor, dist } from 'math';

export class Renderer {
  constructor() {
    this.canvas = state.canvas;
    this.ctx = state.ctx;
  }

  draw() {
    const { ctx, canvas } = state;
    if (!ctx) return;

    // Clear background
    const bgGrad = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 0, canvas.width/2, canvas.height/2, canvas.width*0.7);
    bgGrad.addColorStop(0, '#12121a');
    bgGrad.addColorStop(1, '#08080c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Walls
    for (const wall of state.walls) {
      ctx.shadowColor = '#4a4a6a';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#1a1a28';
      ctx.beginPath();
      ctx.moveTo(wall.points[0].x, wall.points[0].y);
      for(let i=1; i<wall.points.length; i++) ctx.lineTo(wall.points[i].x, wall.points[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#3a3a4a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Heat brush effects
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

    if (state.showParticles) {
      this.drawDiscrete();
    } else {
      this.drawContiguous();
    }

    this.drawCursor();
  }

  drawDiscrete() {
    const { ctx } = state;
    // Triangles
    for (const tri of state.triangles) {
      const p1 = state.particles[tri.p1];
      const p2 = state.particles[tri.p2];
      const p3 = state.particles[tri.p3];
      if (!p1 || !p2 || !p3) continue;
      ctx.fillStyle = tri.color;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(p1.pos.x, p1.pos.y);
      ctx.lineTo(p2.pos.x, p2.pos.y);
      ctx.lineTo(p3.pos.x, p3.pos.y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Particles
    for (const p of state.particles) {
      const size = lerp(state.settings.particleBaseSize, 4, p.temperature);
      const color = COLORS[parseInt(p.color)];
      if (state.showHeatMap) {
        ctx.fillStyle = tempToHeatColor(p.temperature + 0.2);
      } else {
        ctx.fillStyle = `hsl(${color.h}, ${color.s}%, ${Math.min(100, color.l + 25 + p.temperature * 20)}%)`;
      }
      ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size * (1 + p.temperature * 0.5), 0, Math.PI*2); ctx.fill();
    }
  }

  drawContiguous() {
    const { ctx } = state;
    ctx.globalCompositeOperation = 'lighter';

    // Draw bridge connections to ensure visual contiguity
    ctx.lineCap = 'round';
    for (const spring of state.springs) {
      const p1 = state.particles[spring.p1];
      const p2 = state.particles[spring.p2];
      if (!p1 || !p2) continue;

      const d = dist(p1.pos, p2.pos);
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      const color = COLORS[parseInt(p1.color)];
      
      // Bridge thickness thins as it stretches
      const baseSize = 24 + avgTemp * 8;
      const thickness = baseSize * Math.max(0.1, 1 - (d / (spring.restLength * state.settings.springSnapLimit)));
      const alpha = 0.5 * (1 - avgTemp * 0.4);

      ctx.lineWidth = thickness;
      if (state.showHeatMap) {
        ctx.strokeStyle = `hsla(${avgTemp * 50}, 100%, ${55 + avgTemp * 15}%, ${alpha})`;
      } else {
        ctx.strokeStyle = `hsla(${color.h + avgTemp * 30}, ${color.s}%, ${color.l + 10}%, ${alpha})`;
      }

      ctx.beginPath();
      ctx.moveTo(p1.pos.x, p1.pos.y);
      ctx.lineTo(p2.pos.x, p2.pos.y);
      ctx.stroke();
    }

    // Draw main particle glows
    for (const p of state.particles) {
      const size = 28 + p.temperature * 12;
      const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, size);
      const color = COLORS[parseInt(p.color)];
      if (state.showHeatMap) {
        grad.addColorStop(0, `hsla(${p.temperature * 50}, 100%, ${55 + p.temperature * 15}%, 0.85)`);
        grad.addColorStop(1, 'transparent');
      } else {
        grad.addColorStop(0, `hsla(${color.h + p.temperature*30}, ${color.s}%, ${color.l + 10}%, 0.85)`);
        grad.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawCursor() {
    const { ctx, mouse, tool, settings } = state;
    if (['add', 'heat', 'cool', 'erase', 'grab'].includes(tool)) {
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      if (tool === 'add') ctx.strokeStyle = ctx.shadowColor = '#fff';
      else if (tool === 'heat') ctx.strokeStyle = ctx.shadowColor = '#ff6622';
      else if (tool === 'cool') ctx.strokeStyle = ctx.shadowColor = '#44aaff';
      else if (tool === 'erase') ctx.strokeStyle = ctx.shadowColor = '#ff4444';
      else ctx.strokeStyle = ctx.shadowColor = '#ffffff';

      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, settings.brushSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
    }
  }
}