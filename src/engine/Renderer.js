import { state } from 'state';
import { COLORS } from 'constants';
import { lerp, tempToHeatColor, dist } from 'math';
import { Economy } from './input/Economy.js';

export class Renderer {
  constructor() {
    this.canvas = state.canvas;
    this.ctx = state.ctx;
  }

  draw() {
    const { ctx, canvas } = state;
    if (!ctx) return;

    // Clear background
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Apply camera transform
    ctx.save();
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);
    
    // Draw grid if enabled
    if (state.showGrid) {
      this.drawGrid();
    }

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
    
    // Powerlines (draw before other props)
    for (const line of state.powerLines) {
      const dx = line.to.x - line.from.x;
      const dy = line.to.y - line.from.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const sag = Math.min(20, length * 0.15);
      
      const midX = (line.from.x + line.to.x) / 2;
      const midY = (line.from.y + line.to.y) / 2 + sag;
      
      ctx.strokeStyle = '#666677';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(line.from.x, line.from.y);
      ctx.quadraticCurveTo(midX, midY, line.to.x, line.to.y);
      ctx.stroke();
      
      // Connection points
      ctx.fillStyle = '#888899';
      ctx.beginPath();
      ctx.arc(line.from.x, line.from.y, 3, 0, Math.PI * 2);
      ctx.arc(line.to.x, line.to.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Batteries
    for (const battery of state.batteries) {
      const size = state.grid.cellSize * 0.8;
      const { pos, charge, maxCharge, type } = battery;
      
      ctx.save();
      ctx.translate(pos.x, pos.y);
      
      // Battery body
      ctx.fillStyle = type === 'battery_small' ? '#2a3a2a' : '#2a2a4a';
      ctx.strokeStyle = type === 'battery_small' ? '#4a6a4a' : '#4a4a8a';
      ctx.lineWidth = 2;
      ctx.fillRect(-size/2, -size/2, size, size);
      ctx.strokeRect(-size/2, -size/2, size, size);
      
      // Charge indicator
      const chargePercent = charge / maxCharge;
      const barHeight = size * 0.6;
      const barY = -barHeight / 2;
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(-size/2 + 4, barY, size - 8, barHeight);
      ctx.fillStyle = chargePercent > 0.5 ? '#4ade80' : chargePercent > 0.2 ? '#fbbf24' : '#ef4444';
      ctx.fillRect(-size/2 + 4, barY + barHeight * (1 - chargePercent), size - 8, barHeight * chargePercent);
      
      // Terminal nub
      ctx.fillStyle = '#888899';
      ctx.fillRect(-4, -size/2 - 4, 8, 4);
      
      ctx.restore();
    }
    
    // Heaters (1-cell devices)
    for (const heater of state.heaters) {
      const size = state.grid.cellSize * 0.7;
      const { pos, powered } = heater;
      
      ctx.save();
      ctx.translate(pos.x, pos.y);
      
      if (powered) {
        ctx.shadowColor = '#ff6600';
        ctx.shadowBlur = 20;
      }
      
      ctx.fillStyle = powered ? '#551100' : '#331100';
      ctx.strokeStyle = powered ? '#ff8833' : '#884422';
      ctx.lineWidth = 3;
      
      // Device body
      ctx.beginPath();
      ctx.arc(0, 0, size/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Heating coil pattern
      ctx.strokeStyle = powered ? '#ffaa66' : '#664422';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(0, i * 5, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    
    // Coolers (1-cell devices)
    for (const cooler of state.coolers) {
      const size = state.grid.cellSize * 0.7;
      const { pos, powered } = cooler;
      
      ctx.save();
      ctx.translate(pos.x, pos.y);
      
      if (powered) {
        ctx.shadowColor = '#00ccff';
        ctx.shadowBlur = 20;
      }
      
      ctx.fillStyle = powered ? '#001155' : '#001133';
      ctx.strokeStyle = powered ? '#3399ff' : '#224488';
      ctx.lineWidth = 3;
      
      // Device body
      ctx.beginPath();
      ctx.arc(0, 0, size/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Cooling pattern
      ctx.strokeStyle = powered ? '#66ccff' : '#224466';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * size * 0.35, Math.sin(angle) * size * 0.35);
        ctx.stroke();
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    
    // Power Wheels
    for (const wheel of state.wheels) {
      const { pos, angle } = wheel;
      const spokeLength = 100;
      
      // 1. Draw Fixed Reference Marker (The Vertical Line)
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.strokeStyle = '#ef4444'; // Bright red reference marker
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, -40); // Jutting out from center
      ctx.stroke();
      ctx.restore();

      // 2. Draw Rotating Spokes and Hub
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(angle);
      
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      
      for (let i = 0; i < 4; i++) {
        const isSpecial = (i === 0);
        ctx.strokeStyle = isSpecial ? '#22d3ee' : '#444455';
        
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(spokeLength, 0);
        ctx.stroke();
        
        // Spoke tip highlight
        ctx.fillStyle = isSpecial ? '#67e8f9' : '#666688';
        ctx.beginPath();
        ctx.arc(spokeLength, 0, isSpecial ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.rotate(Math.PI / 2);
      }
      
      // Center Axis / Hub
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
      grad.addColorStop(0, '#8888aa');
      grad.addColorStop(1, '#222233');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      ctx.restore();
    }

    // Manual Crank Generators
    for (const mWheel of state.manualWheels) {
      const { pos, angle, pulse = 0 } = mWheel;
      const cellSize = state.grid.cellSize;
      const size = cellSize * 2;
      
      // Draw outer square container
      ctx.save();
      ctx.translate(pos.x - cellSize, pos.y - cellSize);
      
      ctx.fillStyle = pulse > 0 ? `rgba(${23 + pulse * 40}, ${23 + pulse * 30}, ${30 + pulse * 20}, 1)` : '#17171e';
      ctx.fillRect(0, 0, size, size);

      if (pulse > 0) {
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10 * pulse;
      }

      ctx.strokeStyle = pulse > 0 ? '#fbbf24' : '#333344';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, size - 4, size - 4);
      
      // Technical details / rivets in corners
      ctx.fillStyle = '#222233';
      const r = 4;
      ctx.beginPath(); ctx.arc(8, 8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(size-8, 8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, size-8, r, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(size-8, size-8, r, 0, Math.PI*2); ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.restore();

      // Draw rotating spoked wheel
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(angle);
      
      const wheelRadius = cellSize * 0.75;
      
      // Rim
      ctx.strokeStyle = '#555566';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Spokes
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(wheelRadius, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      
      // Center nut
      ctx.fillStyle = '#9999aa';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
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

    // Draw elements that live in world-space but aren't affected by the camera scale/translation directly 
    // (though these actually SHOULD be in world-space transform)
    this.drawFloatingTexts();

    // Restore camera transform
    ctx.restore();
    
    // Draw UI elements in screen space
    this.drawCursor();
  }

  drawGrid() {
    const { ctx } = state;
    const cellSize = state.grid.cellSize;
    const gridSize = state.grid.size;
    
    // Main grid lines (visible at all zooms)
    ctx.strokeStyle = 'rgba(100, 100, 120, 0.32)';
    ctx.lineWidth = 1 / state.camera.zoom;
    
    // Vertical main lines
    for (let i = 0; i <= gridSize; i++) {
      const x = i * cellSize;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, gridSize * cellSize);
      ctx.stroke();
    }
    
    // Horizontal main lines
    for (let i = 0; i <= gridSize; i++) {
      const y = i * cellSize;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(gridSize * cellSize, y);
      ctx.stroke();
    }

    // Subgrid: half-cell lines, subtle styling, hidden when zoomed out too far.
    // Hide subgrid when camera is "over 50% zoomed out" => when zoom < 0.5
    if (state.camera.zoom >= 0.5) {
      const sub = cellSize / 2;
      // Use a much lighter color and thinner width so subgrid reads behind main grid.
      ctx.strokeStyle = 'rgba(120, 120, 140, 0.12)';
      ctx.lineWidth = 0.6 / state.camera.zoom;

      // Vertical subgrid lines (skip those that coincide with main grid to avoid overdrawing)
      for (let i = 0; i <= gridSize * 2; i++) {
        // Skip every other (main grid positions)
        if (i % 2 === 0) continue;
        const x = i * sub;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, gridSize * cellSize);
        ctx.stroke();
      }

      // Horizontal subgrid lines
      for (let i = 0; i <= gridSize * 2; i++) {
        if (i % 2 === 0) continue;
        const y = i * sub;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(gridSize * cellSize, y);
        ctx.stroke();
      }
    }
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
        ctx.fillStyle = tempToHeatColor(p.temperature + 0.2, 1);
      } else {
        ctx.fillStyle = `hsl(${color.h}, ${color.s}%, ${Math.min(100, color.l + 25 + p.temperature * 20)}%)`;
      }
      ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size * (1 + p.temperature * 0.5), 0, Math.PI*2); ctx.fill();
    }
  }

  drawContiguous() {
    const { ctx, particles } = state;
    ctx.globalCompositeOperation = 'lighter';
    
    // Draw connections between spring-linked particles first (gooey stretch)
    for (const spring of state.springs) {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) continue;
      
      const d = Math.sqrt((p2.pos.x - p1.pos.x)**2 + (p2.pos.y - p1.pos.y)**2);
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      
      // Only draw visible connections for stretched springs
      if (d > state.settings.particleSpacing * 1.2) {
        const color1 = COLORS[parseInt(p1.color)];
        const color2 = COLORS[parseInt(p2.color)];
        const avgColor = {
          h: (color1.h + color2.h) / 2,
          s: (color1.s + color2.s) / 2,
          l: (color1.l + color2.l) / 2
        };
        
        // Width decreases with stretch and temperature
        const stretchFactor = Math.min(1, spring.restLength / d);
        const width = (18 + avgTemp * 8) * stretchFactor;
        
        // Draw stretchy connection
        const grad = ctx.createLinearGradient(p1.pos.x, p1.pos.y, p2.pos.x, p2.pos.y);
        const connAlpha = 0.22 * stretchFactor;
        if (state.showHeatMap) {
          const heatColor = tempToHeatColor(avgTemp, connAlpha);
          grad.addColorStop(0, heatColor);
          grad.addColorStop(0.5, heatColor);
          grad.addColorStop(1, heatColor);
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
    
    // Draw particle blobs on top
    for (const p of state.particles) {
      const isGas = p.temperature >= state.settings.liquidToGasThreshold;
      const size = isGas ? 40 + p.temperature * 10 : 32 + p.temperature * 8;
      const grad = ctx.createRadialGradient(p.pos.x, p.pos.y, 0, p.pos.x, p.pos.y, size);
      const color = COLORS[parseInt(p.color)];
      
      // Significantly lower alpha for additive blending to prevent "glare" washouts
      const baseAlpha = isGas ? 0.12 : 0.3;
      const hueShift = p.temperature * 20;
      
      if (state.showHeatMap) {
        grad.addColorStop(0, tempToHeatColor(p.temperature, baseAlpha));
        grad.addColorStop(0.5, tempToHeatColor(p.temperature, baseAlpha * 0.4));
        grad.addColorStop(1, 'transparent');
      } else {
        // Multi-stop gradient helps maintain core color saturation
        const coreHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${baseAlpha})`;
        const midHsl = `hsla(${color.h + hueShift}, ${color.s}%, ${color.l}%, ${baseAlpha * 0.45})`;
        grad.addColorStop(0, coreHsl);
        grad.addColorStop(0.4, midHsl);
        grad.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, size, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawFloatingTexts() {
    const { ctx, floatingTexts } = state;
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    
    for (const ft of floatingTexts) {
      ctx.globalAlpha = ft.life;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  }

  drawCursor() {
    const { ctx, worldMouse, tool, settings, drawStart } = state;
    const mouse = worldMouse;
    
    if (!tool) return;
    
    // Apply camera transform for world-space cursor
    ctx.save();
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);
    
    if (['add', 'heat', 'cool', 'erase_substance', 'erase_props', 'grab'].includes(tool)) {
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      if (tool === 'add') ctx.strokeStyle = ctx.shadowColor = '#fff';
      else if (tool === 'heat') ctx.strokeStyle = ctx.shadowColor = '#ff6622';
      else if (tool === 'cool') ctx.strokeStyle = ctx.shadowColor = '#44aaff';
      else if (tool === 'erase_substance') ctx.strokeStyle = ctx.shadowColor = '#ff4444';
      else if (tool === 'erase_props') ctx.strokeStyle = ctx.shadowColor = '#ffaa44';
      else ctx.strokeStyle = ctx.shadowColor = '#ffffff';

      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, settings.brushSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
    } else if (tool === 'powerline') {
      if (drawStart && state.mouse.pressed) {
        const dx = mouse.x - drawStart.x;
        const dy = mouse.y - drawStart.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const maxLength = state.grid.cellSize * 10;
        
        const sag = Math.min(20, length * 0.15);
        const midX = (drawStart.x + mouse.x) / 2;
        const midY = (drawStart.y + mouse.y) / 2 + sag;
        
        ctx.strokeStyle = length > maxLength ? '#ff4444' : '#88ff88';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(drawStart.x, drawStart.y);
        ctx.quadraticCurveTo(midX, midY, mouse.x, mouse.y);
        ctx.stroke();
        ctx.setLineDash([]);
        
        if (state.gameMode === 'challenge') {
          const cost = Economy.getCost('powerline');
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444';
          ctx.fillText(`$${cost}`, mouse.x + 20, mouse.y - 20);
        }
      } else {
        ctx.strokeStyle = '#88ff88';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mouse.x - 10, mouse.y);
        ctx.lineTo(mouse.x + 10, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 10);
        ctx.lineTo(mouse.x, mouse.y + 10);
        ctx.stroke();
      }
    } else if (tool === 'wall') {
      if (drawStart && state.mouse.pressed) {
        const dx = mouse.x - drawStart.x;
        const dy = mouse.y - drawStart.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const cellSize = state.grid.cellSize;
        const subgrid = cellSize / 2;

        const angles = [];
        for (let i = -24; i <= 24; i++) angles.push(i * (Math.PI / 12));
        
        const rawAngle = Math.atan2(dy, dx);
        const closestAngle = angles.reduce((prev, curr) => 
          Math.abs(curr - rawAngle) < Math.abs(prev - rawAngle) ? curr : prev
        );

        const angleDeg = Math.round(closestAngle * 180 / Math.PI);
        const isOrthogonal = angleDeg % 90 === 0;
        const snapStep = isOrthogonal ? cellSize : subgrid;
        const snappedLength = Math.max(snapStep, Math.round(length / snapStep) * snapStep);

        const endX = drawStart.x + Math.cos(closestAngle) * snappedLength;
        const endY = drawStart.y + Math.sin(closestAngle) * snappedLength;

        const thickness = cellSize;
        const nx = -Math.sin(closestAngle);
        const ny = Math.cos(closestAngle);

        const pts = [
          { x: drawStart.x + nx * thickness/2, y: drawStart.y + ny * thickness/2 },
          { x: endX + nx * thickness/2, y: endY + ny * thickness/2 },
          { x: endX - nx * thickness/2, y: endY - ny * thickness/2 },
          { x: drawStart.x - nx * thickness/2, y: drawStart.y - ny * thickness/2 },
        ];

        ctx.fillStyle = 'rgba(58, 58, 74, 0.4)';
        ctx.strokeStyle = '#3a3a4a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        pts.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (state.gameMode === 'challenge') {
          const cost = Economy.getCost('wall', snappedLength);
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444';
          ctx.fillText(`$${cost}`, mouse.x + 20, mouse.y - 20);
        }
      } else {
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mouse.x - 10, mouse.y);
        ctx.lineTo(mouse.x + 10, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 10);
        ctx.lineTo(mouse.x, mouse.y + 10);
        ctx.stroke();
      }
    } else if (['heater', 'cooler', 'battery_small', 'battery_large', 'wheel', 'manual_wheel'].includes(tool)) {
      // Grid placement preview
      const cellSize = state.grid.cellSize;
      const gridX = Math.floor(mouse.x / cellSize);
      const gridY = Math.floor(mouse.y / cellSize);
      const worldX = (gridX + 0.5) * cellSize;
      const worldY = (gridY + 0.5) * cellSize;
      
      const occupied = state.grid.occupied.has(`${gridX},${gridY}`);
      ctx.fillStyle = occupied ? 'rgba(255, 100, 100, 0.3)' : 'rgba(100, 255, 100, 0.2)';
      ctx.strokeStyle = occupied ? '#ff6666' : '#66ff66';
      ctx.lineWidth = 2;
      
      const size = cellSize * 0.8;
      ctx.fillRect(worldX - size/2, worldY - size/2, size, size);
      ctx.strokeRect(worldX - size/2, worldY - size/2, size, size);
      
      if (state.gameMode === 'challenge' && !occupied) {
        const cost = Economy.getCost(tool);
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = state.currency >= cost ? '#fbbf24' : '#ef4444';
        ctx.fillText(`$${cost}`, worldX, worldY + size/2 + 20);
      }
    }
    
    ctx.restore();
  }
}