import { state } from 'state';
import { dist } from 'math';
import { Economy } from './input/Economy.js';
import { ToolActions } from './input/ToolActions.js';
import { WheelSystem } from './physics/WheelSystem.js';

/**
 * Manages raw user input (Mouse/Touch) and delegates actions to Economy and ToolActions.
 */
export class InputHandler {
  constructor() {
    this.setupListeners();
  }

  setupListeners() {
    const canvas = state.canvas;
    
    const getLocalCoords = (clientX, clientY) => {
      const rect = state.canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    };

    const screenToWorld = (screenX, screenY) => {
      return {
        x: screenX / state.camera.zoom + state.camera.x,
        y: screenY / state.camera.zoom + state.camera.y
      };
    };

    const handleMove = (clientX, clientY) => {
      const { x, y } = getLocalCoords(clientX, clientY);
      
      state.mouse.lastX = state.mouse.x;
      state.mouse.lastY = state.mouse.y;
      state.mouse.x = x;
      state.mouse.y = y;
      
      // Update world coordinates
      const world = screenToWorld(x, y);
      state.worldMouse.lastX = state.worldMouse.x;
      state.worldMouse.lastY = state.worldMouse.y;
      state.worldMouse.x = world.x;
      state.worldMouse.y = world.y;

      if (state.mouse.pressed) {
        this.processAction();
      }
    };
    
    // Zoom controls
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomAmount = -Math.sign(e.deltaY) * 0.1;
      const oldZoom = state.camera.zoom;
      const newZoom = Math.max(state.camera.minZoom, Math.min(state.camera.maxZoom, oldZoom + zoomAmount));
      
      if (oldZoom !== newZoom) {
        // To keep the world point under the mouse at the same screen position:
        // cam_new = cam_old + screenPos * (1/zoom_old - 1/zoom_new)
        state.camera.x += state.mouse.x * (1 / oldZoom - 1 / newZoom);
        state.camera.y += state.mouse.y * (1 / oldZoom - 1 / newZoom);
        state.camera.zoom = newZoom;
        
        // Force world mouse update immediately
        const world = screenToWorld(state.mouse.x, state.mouse.y);
        state.worldMouse.x = world.x;
        state.worldMouse.y = world.y;
      }
    }, { passive: false });
    
    // Pan with middle mouse or two-finger drag
    let isPanning = false;
    let panStart = { x: 0, y: 0 };
    
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 1) { // Middle mouse
        isPanning = true;
        panStart = { x: e.clientX, y: e.clientY };
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    });
    
    window.addEventListener('mousemove', (e) => {
      if (isPanning) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        state.camera.x -= dx / state.camera.zoom;
        state.camera.y -= dy / state.camera.zoom;
        panStart = { x: e.clientX, y: e.clientY };
        
        // If we pan, world mouse under the same screen position changes
        const world = screenToWorld(state.mouse.x, state.mouse.y);
        state.worldMouse.x = world.x;
        state.worldMouse.y = world.y;
      }
    });
    
    window.addEventListener('mouseup', (e) => {
      if (e.button === 1) {
        isPanning = false;
        return;
      }
      if (e.button !== 0) return;
      
      const beganOnCanvas = !!state.mouse.startedOnCanvas;
      state.mouse.pressed = false;
      state.mouse.startedOnCanvas = false;
      state.activeManualWheel = null;
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (isPanning || e.button !== 0) return; // Only left click for tools
      state.mouse.pressed = true;
      state.mouse.startedOnCanvas = true;
      handleMove(e.clientX, e.clientY);
      this.processStartAction();
    });

    window.addEventListener('mousemove', (e) => {
      if (e.target === canvas || state.mouse.pressed || isPanning) {
          handleMove(e.clientX, e.clientY);
      }
    });

    canvas.addEventListener('touchstart', (e) => {
      state.mouse.pressed = true;
      state.mouse.startedOnCanvas = true;
      const t = e.touches[0];
      handleMove(t.clientX, t.clientY);
      this.processStartAction();
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      handleMove(t.clientX, t.clientY);
      if (e.cancelable && (e.target === canvas || state.mouse.pressed)) e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
      const beganOnCanvas = !!state.mouse.startedOnCanvas;
      state.mouse.pressed = false;
      state.mouse.startedOnCanvas = false;
      state.activeManualWheel = null;
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
    });
  }

  processStartAction() {
    const { tool, worldMouse, particles, settings } = state;

    const cellSize = state.grid.cellSize;
    for (const mWheel of state.manualWheels) {
      if (worldMouse.x >= mWheel.pos.x - cellSize && 
          worldMouse.x <= mWheel.pos.x + cellSize &&
          worldMouse.y >= mWheel.pos.y - cellSize &&
          worldMouse.y <= mWheel.pos.y + cellSize) {
        
        state.activeManualWheel = mWheel;
        state.lastAutoClickTime = Date.now();
        WheelSystem.addManualImpulse(mWheel);
      }
    }

    if (!tool) return;

    if (tool === 'grab') {
      state.draggedParticles = [];
      particles.forEach((p, idx) => {
        const d = dist(worldMouse, p.pos);
        if (d < settings.brushSize) {
          state.draggedParticles.push({
            index: idx,
            offsetX: p.pos.x - worldMouse.x,
            offsetY: p.pos.y - worldMouse.y
          });
        }
      });
      
      if (state.draggedParticles.length === 0) {
        let nearest = -1;
        let minDist = 50;
        particles.forEach((p, idx) => {
          const d = dist(worldMouse, p.pos);
          if (d < minDist) { minDist = d; nearest = idx; }
        });
        if (nearest >= 0) {
          state.draggedParticles.push({
            index: nearest,
            offsetX: particles[nearest].pos.x - worldMouse.x,
            offsetY: particles[nearest].pos.y - worldMouse.y
          });
        }
      }
    } else if (tool === 'wall') {
      const subgrid = cellSize / 2;
      state.drawStart = { 
        x: Math.round(worldMouse.x / subgrid) * subgrid,
        y: Math.round(worldMouse.y / subgrid) * subgrid
      };
    } else if (['wheel', 'manual_wheel', 'heater', 'cooler', 'battery_small', 'battery_large'].includes(tool)) {
      state.drawStart = { x: worldMouse.x, y: worldMouse.y };
    } else if (tool === 'powerline') {
      state.drawStart = { x: worldMouse.x, y: worldMouse.y };
    }
  }

  processAction() {
    const { tool, worldMouse } = state;
    if (tool === 'grab' && state.draggedParticles.length > 0) {
      state.draggedParticles.forEach(dp => {
        const p = state.particles[dp.index];
        if (!p) return;
        p.pos.x = worldMouse.x + dp.offsetX;
        p.pos.y = worldMouse.y + dp.offsetY;
        const dx = worldMouse.x - state.worldMouse.lastX || 0;
        const dy = worldMouse.y - state.worldMouse.lastY || 0;
        p.vel.x = dx * 0.6;
        p.vel.y = dy * 0.6;
      });
    } else if (tool === 'add') {
      ToolActions.addParticles(worldMouse.x, worldMouse.y);
    } else if (tool === 'erase_substance') {
      ToolActions.eraseSubstance(worldMouse.x, worldMouse.y);
    } else if (tool === 'erase_props') {
      ToolActions.eraseProps(worldMouse.x, worldMouse.y);
    } else if (tool === 'heat') {
      ToolActions.heatParticles(worldMouse.x, worldMouse.y, true);
    } else if (tool === 'cool') {
      ToolActions.heatParticles(worldMouse.x, worldMouse.y, false);
    }
    
    state.worldMouse.lastX = worldMouse.x;
    state.worldMouse.lastY = worldMouse.y;
  }

  processEndAction() {
    const { tool, worldMouse, drawStart } = state;
    if (!tool) return;
    
    const cellSize = state.grid.cellSize;
    
    if (tool === 'wheel') {
        if (!Economy.canAfford('wheel')) return;
        
        const gridX = Math.floor(worldMouse.x / cellSize);
        const gridY = Math.floor(worldMouse.y / cellSize);
        
        const key = `${gridX},${gridY}`;
        if (state.grid.occupied.has(key)) return;
        
        const worldX = (gridX + 0.5) * cellSize;
        const worldY = (gridY + 0.5) * cellSize;
        
        state.wheels.push({
            gridX,
            gridY,
            pos: { x: worldX, y: worldY },
            angle: -Math.PI / 2,
            prevAngle: -Math.PI / 2,
            angularVel: 0,
            accAngle: 0
        });
        
        state.grid.occupied.set(key, 'wheel');
        Economy.deductCost('wheel', 1, worldX, worldY);
        state.saveLevel();
        return;
    }

    if (tool === 'manual_wheel') {
        if (!Economy.canAfford('manual_wheel')) return;
        
        const gridX = Math.floor(worldMouse.x / cellSize);
        const gridY = Math.floor(worldMouse.y / cellSize);
        
        for(let ox=0; ox<2; ox++) {
          for(let oy=0; oy<2; oy++) {
            if (state.grid.occupied.has(`${gridX+ox},${gridY+oy}`)) return;
          }
        }
        
        const worldX = (gridX + 1) * cellSize;
        const worldY = (gridY + 1) * cellSize;
        
        state.manualWheels.push({
            gridX,
            gridY,
            pos: { x: worldX, y: worldY },
            angle: 0,
            prevAngle: 0,
            angularVel: 0,
            accAngle: 0,
            pulse: 0
        });
        
        for(let ox=0; ox<2; ox++) {
          for(let oy=0; oy<2; oy++) {
            state.grid.occupied.set(`${gridX+ox},${gridY+oy}`, 'manual_wheel');
          }
        }
        
        Economy.deductCost('manual_wheel', 1, worldX, worldY);
        state.saveLevel();
        return;
    }

    if (tool === 'heater' || tool === 'cooler') {
        if (!Economy.canAfford(tool)) return;
        
        const gridX = Math.floor(worldMouse.x / cellSize);
        const gridY = Math.floor(worldMouse.y / cellSize);
        const key = `${gridX},${gridY}`;
        if (state.grid.occupied.has(key)) return;
        
        const worldX = (gridX + 0.5) * cellSize;
        const worldY = (gridY + 0.5) * cellSize;
        
        const device = {
            gridX,
            gridY,
            pos: { x: worldX, y: worldY },
            powered: false,
            powerTimer: 0
        };
        
        if (tool === 'heater') state.heaters.push(device);
        else state.coolers.push(device);
        
        state.grid.occupied.set(key, tool);
        Economy.deductCost(tool, 1, worldX, worldY);
        state.saveLevel();
        return;
    }

    if (tool === 'battery_small' || tool === 'battery_large') {
        if (!Economy.canAfford(tool)) return;
        
        const gridX = Math.floor(worldMouse.x / cellSize);
        const gridY = Math.floor(worldMouse.y / cellSize);
        const key = `${gridX},${gridY}`;
        if (state.grid.occupied.has(key)) return;
        
        const worldX = (gridX + 0.5) * cellSize;
        const worldY = (gridY + 0.5) * cellSize;
        
        state.batteries.push({
            gridX,
            gridY,
            pos: { x: worldX, y: worldY },
            type: tool,
            charge: 0,
            maxCharge: tool === 'battery_small' ? 100 : 500
        });
        
        state.grid.occupied.set(key, tool);
        Economy.deductCost(tool, 1, worldX, worldY);
        state.saveLevel();
        return;
    }

    if (tool === 'powerline' && drawStart) {
        const dx = worldMouse.x - drawStart.x;
        const dy = worldMouse.y - drawStart.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const maxLength = cellSize * 10;
        
        if (length > 10 && length <= maxLength) {
            if (!Economy.canAfford('powerline')) return;
            
            // Validate both endpoints are on electrical devices
            const findDevice = (pos) => {
              const threshold = cellSize * 0.6;
              return state.batteries.find(d => dist(d.pos, pos) < threshold) ||
                     state.wheels.find(d => dist(d.pos, pos) < threshold) ||
                     state.manualWheels.find(d => dist(d.pos, pos) < threshold) ||
                     state.heaters.find(d => dist(d.pos, pos) < threshold) ||
                     state.coolers.find(d => dist(d.pos, pos) < threshold);
            };
            
            const startDevice = findDevice(drawStart);
            const endDevice = findDevice(worldMouse);
            
            if (!startDevice || !endDevice) {
              Economy.spawnFloatingText(worldMouse.x, worldMouse.y - 30, 'Need device at both ends', '#ef4444');
              return;
            }
            
            state.powerLines.push({
                from: { x: drawStart.x, y: drawStart.y },
                to: { x: worldMouse.x, y: worldMouse.y }
            });
            
            Economy.deductCost('powerline', 1, worldMouse.x, worldMouse.y);
            state.saveLevel();
        }
        return;
    }

    if (tool === 'wall' && drawStart) {
      const dx = worldMouse.x - drawStart.x;
      const dy = worldMouse.y - drawStart.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const subgrid = cellSize / 2;
      
      const angles = [];
      for (let i = -24; i <= 24; i++) angles.push(i * (Math.PI / 12));
      
      const rawAngle = Math.atan2(dy, dx);
      const closestAngle = angles.reduce((prev, curr) => 
        Math.abs(curr - rawAngle) < Math.abs(prev - rawAngle) ? curr : prev
      );

      const angleDeg = Math.round(closestAngle * 180 / Math.PI);
      const isOrthogonal = Math.abs(angleDeg % 90) < 1;
      const snapStep = isOrthogonal ? cellSize : subgrid;
      const snappedLength = Math.round(length / snapStep) * snapStep;

      if (snappedLength >= snapStep) {
        if (!Economy.canAfford('wall', snappedLength)) return;
        
        const endX = drawStart.x + Math.cos(closestAngle) * snappedLength;
        const endY = drawStart.y + Math.sin(closestAngle) * snappedLength;
        
        const thickness = cellSize;
        const nx = -Math.sin(closestAngle);
        const ny = Math.cos(closestAngle);
        
        const obj = {
          points: [
            { x: drawStart.x + nx * thickness/2, y: drawStart.y + ny * thickness/2 },
            { x: endX + nx * thickness/2, y: endY + ny * thickness/2 },
            { x: endX - nx * thickness/2, y: endY - ny * thickness/2 },
            { x: drawStart.x - nx * thickness/2, y: drawStart.y - ny * thickness/2 },
          ],
          angle: closestAngle,
          length: snappedLength
        };
        
        state.walls.push(obj);
        Economy.deductCost('wall', snappedLength, endX, endY);
        state.saveLevel();
      }
    }

    state.saveLevel();
  }
}