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
      this.centerCamera();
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
      
      // Center camera on grid (with delay to ensure dimensions are set)
      setTimeout(() => this.centerCamera(), 0);
    };
    
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    
    resize();
    
    // Ensure camera is centered immediately
    this.centerCamera();
  }

  centerCamera() {
    if (!state.canvas || state.canvas.width < 10) return;
    const worldWidth = state.grid.size * state.grid.cellSize;
    const worldHeight = state.grid.size * state.grid.cellSize;
    
    // CamPos = WorldCenter - (ScreenCenter / Zoom)
    state.camera.x = (worldWidth / 2) - (state.canvas.width / (2 * state.camera.zoom));
    state.camera.y = (worldHeight / 2) - (state.canvas.height / (2 * state.camera.zoom));
  }



  loop() {
    this.physics.update();
    this.renderer.draw();
    requestAnimationFrame(() => this.loop());
  }
}

// Start the app
new App();