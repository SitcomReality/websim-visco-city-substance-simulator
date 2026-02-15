import { state } from 'state';
import { dist } from 'math';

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
      // Only track if over canvas or dragging
      if (e.target === canvas || state.mouse.pressed) {
          handleMove(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      // Only finalize actions if the interaction began on the canvas.
      const beganOnCanvas = !!state.mouse.startedOnCanvas;
      state.mouse.pressed = false;
      state.mouse.startedOnCanvas = false;
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
    });

    // Touch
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
      // Only prevent default if interacting with canvas
      if (e.cancelable && (e.target === canvas || state.mouse.pressed)) e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
      // Only finalize actions if the interaction began on the canvas.
      const beganOnCanvas = !!state.mouse.startedOnCanvas;
      state.mouse.pressed = false;
      state.mouse.startedOnCanvas = false;
      if (beganOnCanvas) this.processEndAction();
      state.draggedParticles = [];
      state.drawStart = null;
    });
  }

  processEndAction() {
    const { tool, mouse, drawStart } = state;
    
    if (tool === 'wheel') {
        if (!this.canAfford('wheel')) return;
        state.wheels.push({
            pos: { x: mouse.x, y: mouse.y },
            angle: 0,
            angularVel: 0
        });
        this.deductCost('wheel');
        return;
    }

    if (['wall', 'heater', 'cooler'].includes(tool) && drawStart) {
      const dx = mouse.x - drawStart.x;
      const dy = mouse.y - drawStart.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      
      // Only create if drag was meaningful
      if (length > 15) {
        // Check cost for walls
        if (tool === 'wall' && !this.canAfford('wall', length)) return;
        if ((tool === 'heater' || tool === 'cooler') && !this.canAfford(tool)) return;
        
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
          this.deductCost('wall', length);
        } else if (tool === 'heater') {
          state.heaters.push(obj);
          this.deductCost('heater');
        } else if (tool === 'cooler') {
          state.coolers.push(obj);
          this.deductCost('cooler');
        }
      }
    }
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
      
      // Fallback: grab nearest if nothing in brush range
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
    const { tool, mouse, settings } = state;
    if (tool === 'grab' && state.draggedParticles.length > 0) {
      state.draggedParticles.forEach(dp => {
        const p = state.particles[dp.index];
        if (!p) return;
        p.pos.x = mouse.x + dp.offsetX;
        p.pos.y = mouse.y + dp.offsetY;
        // Apply mouse delta as velocity to give it "throw" feel
        p.vel.x = (mouse.x - mouse.lastX) * 0.6;
        p.vel.y = (mouse.y - mouse.lastY) * 0.6;
      });
    } else if (tool === 'add') {
      this.addParticles(mouse.x, mouse.y);
    } else if (tool === 'erase_substance') {
      this.eraseSubstance(mouse.x, mouse.y);
    } else if (tool === 'erase_props') {
      this.eraseProps(mouse.x, mouse.y);
    } else if (tool === 'heat') {
      this.heatParticles(mouse.x, mouse.y, true);
    } else if (tool === 'cool') {
      this.heatParticles(mouse.x, mouse.y, false);
    }
  }

  canAfford(type, length = 1) {
    if (state.gameMode !== 'challenge') return true;
    
    const { COSTS } = await import('constants');
    let cost = 0;
    
    if (type === 'wall') {
      cost = Math.floor(length * COSTS.wallPerUnit);
    } else if (type === 'particle') {
      cost = COSTS.particle;
    } else {
      cost = COSTS[type] || 0;
    }
    
    return state.currency >= cost;
  }

  deductCost(type, length = 1) {
    if (state.gameMode !== 'challenge') return;
    
    import('constants').then(({ COSTS }) => {
      let cost = 0;
      
      if (type === 'wall') {
        cost = Math.floor(length * COSTS.wallPerUnit);
      } else if (type === 'particle') {
        cost = COSTS.particle;
      } else {
        cost = COSTS[type] || 0;
      }
      
      state.currency -= cost;
    });
  }

  addParticles(mx, my) {
    if (!this.canAfford('particle')) return;
    
    const s = state.settings;
    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * s.brushSize * 0.7;
      const x = mx + Math.cos(angle) * r;
      const y = my + Math.sin(angle) * r;
      
      const p = {
        pos: { x, y },
        vel: { x: (Math.random()-0.5)*1.5, y: (Math.random()-0.5)*1.5 },
        force: { x: 0, y: 0 },
        mass: s.particleMass,
        temperature: s.brushTemperature,
        color: state.colorIndex.toString(),
        viscosity: 0.5,
        isFixed: false
      };
      state.particles.push(p);

      // Simple auto-spring link for new particles (only if cold)
      const newIdx = state.particles.length - 1;
      if (p.temperature < s.solidToSoftThreshold) {
        state.particles.forEach((other, oIdx) => {
          if (newIdx === oIdx) return;
          if (other.temperature < s.solidToSoftThreshold) {
            const d = dist(p.pos, other.pos);
            // Ensure restLength isn't too small to avoid singularities
            if (d < s.particleSpacing * 1.5) {
                state.springs.push({ 
                    p1: newIdx, 
                    p2: oIdx, 
                    restLength: Math.max(d, s.particleSpacing * 0.9) 
                });
            }
          }
        });
      }
    }
    
    this.deductCost('particle');
  }

  eraseSubstance(mx, my) {
    const brush = state.settings.brushSize;
    const initialCount = state.particles.length;
    
    // Erase particles
    state.particles = state.particles.filter(p => dist(p.pos, {x: mx, y: my}) > brush);
    
    // If we removed something, rebuild springs (heavy but necessary for consistency)
    if (state.particles.length !== initialCount) {
      state.springs = [];
      const spacing = state.settings.particleSpacing;
      state.particles.forEach((p1, i) => {
        let bonds = 0;
        state.particles.forEach((p2, j) => {
          if (i >= j || bonds > 4) return;
          const d = dist(p1.pos, p2.pos);
          if (d < spacing * 1.4) {
            state.springs.push({ p1: i, p2: j, restLength: Math.max(d, spacing * 0.9) });
            bonds++;
          }
        });
      });
    }
  }

  eraseProps(mx, my) {
    const brush = state.settings.brushSize;
    const eraseFromArray = (arr) => {
      return arr.filter(obj => {
        // Check if any point of the object is within brush
        return !obj.points.some(pt => dist(pt, {x: mx, y: my}) < brush);
      });
    };
    
    state.walls = eraseFromArray(state.walls);
    state.heaters = eraseFromArray(state.heaters);
    state.coolers = eraseFromArray(state.coolers);
    
    // Erase wheels
    state.wheels = state.wheels.filter(w => dist(w.pos, {x: mx, y: my}) > brush);
  }

  heatParticles(mx, my, isHeating) {
    const brush = state.settings.brushSize;
    const rate = isHeating ? state.settings.heatingRate * 2 : -state.settings.coolingRate * 4;
    state.particles.forEach(p => {
      const d = dist(p.pos, {x: mx, y: my});
      if (d < brush) {
        const factor = (1 - d / brush);
        p.temperature = Math.max(0, Math.min(1, p.temperature + rate * factor));
      }
    });
    state.heatEffects.push({ x: mx, y: my, intensity: 1, isHeating });
  }

  addWall(x, y) {
    const size = 80;
    state.walls.push({
      points: [
        { x: x - size/2, y: y - size/2 },
        { x: x + size/2, y: y - size/2 },
        { x: x + size/2, y: y + size/2 },
        { x: x - size/2, y: y + size/2 },
      ],
      color: '#333'
    });
  }
}