import { state } from 'state';
import { PhysicsEngine } from 'physics';
import { Renderer } from 'renderer';
import { InputHandler } from 'input';
import { UIManager } from 'ui';

class App {
  constructor() {
    this.initCanvas();
    this.physics = new PhysicsEngine();
    this.renderer = new Renderer();
    this.input = new InputHandler();
    this.ui = new UIManager(() => {
      this.updateBoundaryWalls();
    });
    
    this.loop();
  }

  initCanvas() {
    state.canvas = document.getElementById('simulation-canvas');
    state.ctx = state.canvas.getContext('2d');
    
    const container = document.getElementById('canvas-container');

    const resize = () => {
      const rect = container.getBoundingClientRect();
      state.canvas.width = rect.width;
      state.canvas.height = rect.height;
      
      // Update walls if simulation hasn't started or just to keep boundaries correct
      // Note: In a persistent world, resizing might clip particles. 
      // For now we just reset the boundary walls but keep particles.
      this.updateBoundaryWalls();
    };
    
    // ResizeObserver is better for container-based resizing
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    
    // Initial size
    resize();
  }

  updateBoundaryWalls() {
    const wallThickness = 20;
    const w = state.canvas.width;
    const h = state.canvas.height;
    
    // Create or update boundary wall (index 0 usually, but let's be safe and store reference or ID if we were complex)
    // For this simple app, we can assume the first wall in the array IS the boundary if we clear and init.
    // However, user might have drawn walls. Let's filter out the "boundary" wall if we can identify it, 
    // or just assume we don't want to break user walls. 
    // Easier approach: The boundary is not in the user array, handled separately? 
    // No, Physics.js iterates state.walls. 
    // Let's just REPLACE the first wall if it looks like a boundary, or clear walls if empty.
    
    const boundary = { 
        points: [
          { x: wallThickness, y: wallThickness }, 
          { x: w - wallThickness, y: wallThickness }, 
          { x: w - wallThickness, y: h - wallThickness }, 
          { x: wallThickness, y: h - wallThickness }
        ], 
        color: '#333',
        isBoundary: true
      };

    if (state.walls.length > 0 && state.walls[0].isBoundary) {
        state.walls[0] = boundary;
    } else {
        state.walls.unshift(boundary);
    }
  }

  loop() {
    this.physics.update();
    this.renderer.draw();
    requestAnimationFrame(() => this.loop());
  }
}

// Start the app
new App();