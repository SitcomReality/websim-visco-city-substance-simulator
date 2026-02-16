import { state } from 'state';
import { dist } from 'math';
import { Economy } from './input/Economy.js';
import { ToolActions } from './input/ToolActions.js';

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

    const handleMove = (clientX, clientY) => {
      const { x, y } = getLocalCoords(clientX, clientY);
      
      state.mouse.lastX = state.mouse.x;
      state.mouse.lastY = state.mouse.y;
      state.mouse.x = x;
      state.mouse.y = y;

      if (state.mouse.pressed) {
        this.processAction();
      }
    };

    canvas.addEventListener('mousedown', (e) => {
      state.mouse.pressed = true;
      state.mouse.startedOnCanvas = true;
      handleMove(e.clientX, e.clientY);
      this.processStartAction();
    });

    window.addEventListener('mousemove', (e) => {
      if (e.target === canvas || state.mouse.pressed) {
          handleMove(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      const beganOnCanvas = !!state.mouse.startedOnCanvas;
      state.mouse.pressed = false;
      state.mouse.startedOnCanvas = false;
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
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
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
    });
  }

  processStartAction() {
    const { tool, mouse, particles, settings } = state;
    if (tool === 'grab') {
      state.draggedParticles = [];
      particles.forEach((p, idx) => {
        const d = dist(mouse, p.pos);
        if (d < settings.brushSize) {
          state.draggedParticles.push({
            index: idx,
            offsetX: p.pos.x - mouse.x,
            offsetY: p.pos.y - mouse.y
          });
        }
      });
      
      if (state.draggedParticles.length === 0) {
        let nearest = -1;
        let minDist = 50;
        particles.forEach((p, idx) => {
          const d = dist(mouse, p.pos);
          if (d < minDist) { minDist = d; nearest = idx; }
        });
        if (nearest >= 0) {
          state.draggedParticles.push({
            index: nearest,
            offsetX: particles[nearest].pos.x - mouse.x,
            offsetY: particles[nearest].pos.y - mouse.y
          });
        }
      }
    } else if (['wall', 'heater', 'cooler', 'wheel'].includes(tool)) {
      state.drawStart = { x: mouse.x, y: mouse.y };
    }
  }

  processAction() {
    const { tool, mouse } = state;
    if (tool === 'grab' && state.draggedParticles.length > 0) {
      state.draggedParticles.forEach(dp => {
        const p = state.particles[dp.index];
        if (!p) return;
        p.pos.x = mouse.x + dp.offsetX;
        p.pos.y = mouse.y + dp.offsetY;
        p.vel.x = (mouse.x - mouse.lastX) * 0.6;
        p.vel.y = (mouse.y - mouse.lastY) * 0.6;
      });
    } else if (tool === 'add') {
      ToolActions.addParticles(mouse.x, mouse.y);
    } else if (tool === 'erase_substance') {
      ToolActions.eraseSubstance(mouse.x, mouse.y);
    } else if (tool === 'erase_props') {
      ToolActions.eraseProps(mouse.x, mouse.y);
    } else if (tool === 'heat') {
      ToolActions.heatParticles(mouse.x, mouse.y, true);
    } else if (tool === 'cool') {
      ToolActions.heatParticles(mouse.x, mouse.y, false);
    }
  }

  processEndAction() {
    const { tool, mouse, drawStart } = state;
    
    if (tool === 'wheel') {
        if (!Economy.canAfford('wheel')) return;
        // Initialize wheel so the primary (special) spoke points upward
        const initialAngle = -Math.PI / 2; // rotate CCW 90°
        state.wheels.push({
            pos: { x: mouse.x, y: mouse.y },
            angle: initialAngle,
            prevAngle: initialAngle,
            angularVel: 0,
            accElectricity: 0 // Track for floating text
        });
        Economy.deductCost('wheel', 1, mouse.x, mouse.y);
        state.saveLevel();
        return;
    }

    if (['wall', 'heater', 'cooler'].includes(tool) && drawStart) {
      const dx = mouse.x - drawStart.x;
      const dy = mouse.y - drawStart.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      
      if (length > 15) {
        if (!Economy.canAfford(tool, length)) return;
        
        const thickness = 20;
        const nx = -dy / length;
        const ny = dx / length;
        
        const obj = {
          points: [
            { x: drawStart.x + nx * thickness/2, y: drawStart.y + ny * thickness/2 },
            { x: mouse.x + nx * thickness/2, y: mouse.y + ny * thickness/2 },
            { x: mouse.x - nx * thickness/2, y: mouse.y - ny * thickness/2 },
            { x: drawStart.x - nx * thickness/2, y: drawStart.y - ny * thickness/2 },
          ]
        };
        
        if (tool === 'wall') {
          state.walls.push(obj);
          Economy.deductCost('wall', length, mouse.x, mouse.y);
        } else if (tool === 'heater') {
          state.heaters.push(obj);
          Economy.deductCost('heater', length, mouse.x, mouse.y);
        } else if (tool === 'cooler') {
          state.coolers.push(obj);
          Economy.deductCost('cooler', length, mouse.x, mouse.y);
        }
        state.saveLevel();
      }
    }

    // Ensure currency and general state is saved after any interaction
    state.saveLevel();
  }
}