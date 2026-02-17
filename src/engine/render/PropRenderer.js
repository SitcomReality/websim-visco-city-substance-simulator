import { state } from 'state';

export class PropRenderer {
  static draw(ctx) {
    this.drawWalls(ctx);
    this.drawPowerlines(ctx);
    this.drawBatteries(ctx);
    this.drawHeaters(ctx);
    this.drawCoolers(ctx);
    this.drawWheels(ctx);
    this.drawManualWheels(ctx);
  }

  static drawWalls(ctx) {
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
  }

  static drawPowerlines(ctx) {
    state.powerLines.forEach((line, idx) => {
      const dx = line.to.x - line.from.x;
      const dy = line.to.y - line.from.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const sag = Math.min(20, length * 0.15);
      const midX = (line.from.x + line.to.x) / 2;
      const midY = (line.from.y + line.to.y) / 2 + sag;
      
      const flash = state.powerlineFlashes.get(idx) || 0;
      
      if (flash > 0) {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 15 * flash;
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.4 + flash * 0.6})`;
        ctx.lineWidth = 2 + flash * 2;
      } else {
        ctx.strokeStyle = '#666677';
        ctx.lineWidth = 2;
      }
      
      ctx.beginPath();
      ctx.moveTo(line.from.x, line.from.y);
      ctx.quadraticCurveTo(midX, midY, line.to.x, line.to.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = flash > 0 ? '#22d3ee' : '#888899';
      ctx.beginPath();
      ctx.arc(line.from.x, line.from.y, 3, 0, Math.PI * 2);
      ctx.arc(line.to.x, line.to.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  static drawBatteries(ctx) {
    for (const battery of state.batteries) {
      const size = state.grid.cellSize * 0.8;
      const { pos, charge, maxCharge, type } = battery;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = type === 'battery_small' ? '#2a3a2a' : '#2a2a4a';
      ctx.strokeStyle = type === 'battery_small' ? '#4a6a4a' : '#4a4a8a';
      ctx.lineWidth = 2;
      ctx.fillRect(-size/2, -size/2, size, size);
      ctx.strokeRect(-size/2, -size/2, size, size);
      const chargePercent = charge / maxCharge;
      const barHeight = size * 0.6;
      const barY = -barHeight / 2;
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(-size/2 + 4, barY, size - 8, barHeight);
      ctx.fillStyle = chargePercent > 0.5 ? '#4ade80' : chargePercent > 0.2 ? '#fbbf24' : '#ef4444';
      ctx.fillRect(-size/2 + 4, barY + barHeight * (1 - chargePercent), size - 8, barHeight * chargePercent);
      ctx.fillStyle = '#888899';
      ctx.fillRect(-4, -size/2 - 4, 8, 4);
      ctx.restore();
    }
  }

  static drawHeaters(ctx) {
    for (const heater of state.heaters) {
      const size = state.grid.cellSize * 0.7;
      const { pos, powered } = heater;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (powered) { ctx.shadowColor = '#ff6600'; ctx.shadowBlur = 20; }
      ctx.fillStyle = powered ? '#551100' : '#331100';
      ctx.strokeStyle = powered ? '#ff8833' : '#884422';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, size/2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = powered ? '#ffaa66' : '#664422';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, i * 5, 8, 0, Math.PI * 2); ctx.stroke(); }
      ctx.shadowBlur = 0; ctx.restore();
    }
  }

  static drawCoolers(ctx) {
    for (const cooler of state.coolers) {
      const size = state.grid.cellSize * 0.7;
      const { pos, powered } = cooler;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (powered) { ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 20; }
      ctx.fillStyle = powered ? '#001155' : '#001133';
      ctx.strokeStyle = powered ? '#3399ff' : '#224488';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, size/2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = powered ? '#66ccff' : '#224466';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle) * size * 0.35, Math.sin(angle) * size * 0.35); ctx.stroke();
      }
      ctx.shadowBlur = 0; ctx.restore();
    }
  }

  static drawWheels(ctx) {
    for (const wheel of state.wheels) {
      const { pos, angle } = wheel;
      const spokeLength = 100;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -40); ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(pos.x, pos.y); ctx.rotate(angle);
      ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const isSpecial = (i === 0);
        ctx.strokeStyle = isSpecial ? '#22d3ee' : '#444455';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(spokeLength, 0); ctx.stroke();
        ctx.fillStyle = isSpecial ? '#67e8f9' : '#666688';
        ctx.beginPath(); ctx.arc(spokeLength, 0, isSpecial ? 6 : 4, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
      grad.addColorStop(0, '#8888aa'); grad.addColorStop(1, '#222233');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  }

  static drawManualWheels(ctx) {
    for (const mWheel of state.manualWheels) {
      const { pos, angle, pulse = 0 } = mWheel;
      const cellSize = state.grid.cellSize;
      const size = cellSize * 2;
      ctx.save();
      ctx.translate(pos.x - cellSize, pos.y - cellSize);
      ctx.fillStyle = pulse > 0 ? `rgba(${23 + pulse * 40}, ${23 + pulse * 30}, ${30 + pulse * 20}, 1)` : '#17171e';
      ctx.fillRect(0, 0, size, size);
      if (pulse > 0) { ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 10 * pulse; }
      ctx.strokeStyle = pulse > 0 ? '#fbbf24' : '#333344';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, size - 4, size - 4);
      ctx.fillStyle = '#222233'; const r = 4;
      ctx.beginPath(); ctx.arc(8, 8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(size-8, 8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, size-8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(size-8, size-8, r, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0; ctx.restore();
      ctx.save();
      ctx.translate(pos.x, pos.y); ctx.rotate(angle);
      const wheelRadius = cellSize * 0.75;
      ctx.strokeStyle = '#555566'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wheelRadius, 0); ctx.stroke(); ctx.rotate(Math.PI / 3); }
      ctx.fillStyle = '#9999aa'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}