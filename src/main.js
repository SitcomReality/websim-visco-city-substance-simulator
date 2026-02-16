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
      
      // Center camera on grid
      this.centerCamera();
    };
    
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    
    resize();
  }

  centerCamera() {
    const worldWidth = state.grid.size * state.grid.cellSize;
    const worldHeight = state.grid.size * state.grid.cellSize;
    
    state.camera.x = worldWidth / 2 - state.canvas.width / (2 * state.camera.zoom);
    state.camera.y = worldHeight / 2 - state.canvas.height / (2 * state.camera.zoom);
  }

  // Ensure the level has explicit boundary walls recorded (keeps grid occupancy consistent).
  // This method is safe to call even if boundaries are already present.
  updateBoundaryWalls() {
    const w = state.grid.size * state.grid.cellSize;
    const h = state.grid.size * state.grid.cellSize;
    const thickness = state.grid.cellSize;

    // Create rectangle around the world edges as walls (as four quads).
    const top = {
      points: [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: thickness },
        { x: 0, y: thickness }
      ],
      angle: 0,
      length: w
    };
    const bottom = {
      points: [
        { x: 0, y: h - thickness },
        { x: w, y: h - thickness },
        { x: w, y: h },
        { x: 0, y: h }
      ],
      angle: 0,
      length: w
    };
    const left = {
      points: [
        { x: 0, y: 0 },
        { x: thickness, y: 0 },
        { x: thickness, y: h },
        { x: 0, y: h }
      ],
      angle: Math.PI / 2,
      length: h
    };
    const right = {
      points: [
        { x: w - thickness, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: w - thickness, y: h }
      ],
      angle: Math.PI / 2,
      length: h
    };

    // Replace any existing auto-generated boundary walls by filtering walls that match full-edge length,
    // then append canonical boundary walls.
    state.walls = state.walls.filter(wall => wall.length && wall.length < Math.max(w, h) - 1);
    state.walls.push(top, bottom, left, right);

    // Rebuild grid occupancy for props so future placement respects boundaries.
    state.grid.occupied.clear();
    for (const wheel of state.wheels) {
      state.grid.occupied.set(`${wheel.gridX},${wheel.gridY}`, 'wheel');
    }

    // Persist that the level has boundaries (no change to particles/props beyond walls)
    state.saveLevel();
  }

  loop() {
    this.physics.update();
    this.renderer.draw();
    requestAnimationFrame(() => this.loop());
  }
}

// Start the app
new App();