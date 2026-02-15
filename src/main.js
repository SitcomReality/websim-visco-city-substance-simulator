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
    this.ui = new UIManager();
    
    this.loop();
  }

  initCanvas() {
    state.canvas = document.getElementById('simulation-canvas');
    state.ctx = state.canvas.getContext('2d');
    
    const resize = () => {
      state.canvas.width = window.innerWidth;
      state.canvas.height = window.innerHeight;
      this.initWalls();
    };
    
    window.addEventListener('resize', resize);
    resize();
  }

  initWalls() {
    const wallThickness = 20;
    const w = state.canvas.width;
    const h = state.canvas.height;
    // Main boundary wall
    state.walls = [
      { 
        points: [
          { x: wallThickness, y: wallThickness }, 
          { x: w - wallThickness, y: wallThickness }, 
          { x: w - wallThickness, y: h - wallThickness }, 
          { x: wallThickness, y: h - wallThickness }
        ], 
        color: '#333' 
      }
    ];
  }

  loop() {
    this.physics.update();
    this.renderer.draw();
    requestAnimationFrame(() => this.loop());
  }
}

// Start the app
new App();