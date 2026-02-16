import { state } from 'state';
import { Economy } from '../input/Economy.js';

export class OverlayRenderer {
  static drawFloatingTexts(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = ft.life;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  }

  static drawCursor(ctx) {
    const { worldMouse: mouse, tool, settings, drawStart } = state;
    if (!tool) return;
    ctx.save();
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);
    
    if (['add', 'heat', 'cool', 'erase_substance', 'erase_props', 'grab'].includes(tool)) {
      ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.shadowBlur = 10;
      if (tool === 'add') ctx.strokeStyle = ctx.shadowColor = '#fff';
      else if (tool === 'heat') ctx.strokeStyle = ctx.shadowColor = '#ff6622';
      else if (tool === 'cool') ctx.strokeStyle = ctx.shadowColor = '#44aaff';
      else if (tool === 'erase_substance') ctx.strokeStyle = ctx.shadowColor = '#ff4444';
      else if (tool === 'erase_props') ctx.strokeStyle = ctx.shadowColor = '#ffaa44';
      else ctx.strokeStyle = ctx.shadowColor = '#ffffff';
      ctx.beginPath(); ctx.arc(mouse.x, mouse.y, settings.brushSize, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0; ctx.setLineDash([]);
    } else if (tool === 'powerline') {
      if (drawStart && state.mouse.pressed) {
        const dx = mouse.x - drawStart.x; const dy = mouse.y - drawStart.y;
        const length = Math.sqrt(dx * dx + dy * dy); const maxLength = state.grid.cellSize * 10;
        const sag = Math.min(20, length * 0.15); const midX = (drawStart.x + mouse.x) / 2; const midY = (drawStart.y + mouse.y) / 2 + sag;
        ctx.strokeStyle = length > maxLength ? '#ff4444' : '#88ff88'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(drawStart.x, drawStart.y); ctx.quadraticCurveTo(midX, midY, mouse.x, mouse.y); ctx.stroke(); ctx.setLineDash([]);
        if (state.gameMode === 'challenge') {
          const cost = Economy.getCost('powerline'); ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left';
          ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444'; ctx.fillText(`$${cost}`, mouse.x + 20, mouse.y - 20);
        }
      } else {
        ctx.strokeStyle = '#88ff88'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mouse.x - 10, mouse.y); ctx.lineTo(mouse.x + 10, mouse.y); ctx.moveTo(mouse.x, mouse.y - 10); ctx.lineTo(mouse.x, mouse.y + 10); ctx.stroke();
      }
    } else if (tool === 'wall') {
      if (drawStart && state.mouse.pressed) {
        const dx = mouse.x - drawStart.x; const dy = mouse.y - drawStart.y;
        const length = Math.sqrt(dx * dx + dy * dy); const cellSize = state.grid.cellSize; const subgrid = cellSize / 2;
        const angles = []; for (let i = -24; i <= 24; i++) angles.push(i * (Math.PI / 12));
        const rawAngle = Math.atan2(dy, dx);
        const closestAngle = angles.reduce((prev, curr) => Math.abs(curr - rawAngle) < Math.abs(prev - rawAngle) ? curr : prev);
        const angleDeg = Math.round(closestAngle * 180 / Math.PI); const isOrthogonal = angleDeg % 90 === 0;
        const snapStep = isOrthogonal ? cellSize : subgrid; const snappedLength = Math.max(snapStep, Math.round(length / snapStep) * snapStep);
        const endX = drawStart.x + Math.cos(closestAngle) * snappedLength; const endY = drawStart.y + Math.sin(closestAngle) * snappedLength;
        const thickness = cellSize; const nx = -Math.sin(closestAngle); const ny = Math.cos(closestAngle);
        const pts = [
          { x: drawStart.x + nx * thickness/2, y: drawStart.y + ny * thickness/2 }, { x: endX + nx * thickness/2, y: endY + ny * thickness/2 },
          { x: endX - nx * thickness/2, y: endY - ny * thickness/2 }, { x: drawStart.x - nx * thickness/2, y: drawStart.y - ny * thickness/2 },
        ];
        ctx.fillStyle = 'rgba(58, 58, 74, 0.4)'; ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); pts.forEach(p => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (state.gameMode === 'challenge') {
          const cost = Economy.getCost('wall', snappedLength); ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left';
          ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444'; ctx.fillText(`$${cost}`, mouse.x + 20, mouse.y - 20);
        }
      } else {
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mouse.x - 10, mouse.y); ctx.lineTo(mouse.x + 10, mouse.y); ctx.moveTo(mouse.x, mouse.y - 10); ctx.lineTo(mouse.x, mouse.y + 10); ctx.stroke();
      }
    } else if (['heater', 'cooler', 'battery_small', 'battery_large', 'wheel', 'manual_wheel'].includes(tool)) {
      const cellSize = state.grid.cellSize; const gridX = Math.floor(mouse.x / cellSize); const gridY = Math.floor(mouse.y / cellSize);
      const worldX = (gridX + 0.5) * cellSize; const worldY = (gridY + 0.5) * cellSize;
      const occupied = state.grid.occupied.has(`${gridX},${gridY}`);
      ctx.fillStyle = occupied ? 'rgba(255, 100, 100, 0.3)' : 'rgba(100, 255, 100, 0.2)';
      ctx.strokeStyle = occupied ? '#ff6666' : '#66ff66'; ctx.lineWidth = 2;
      const size = cellSize * 0.8; ctx.fillRect(worldX - size/2, worldY - size/2, size, size); ctx.strokeRect(worldX - size/2, worldY - size/2, size, size);
      if (state.gameMode === 'challenge' && !occupied) {
        const cost = Economy.getCost(tool); ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444'; ctx.fillText(`$${cost}`, worldX, worldY + size/2 + 20);
      }
    }
    ctx.restore();
  }
}