import { DEFAULT_SETTINGS, GRID_SIZE, CELL_SIZE } from './constants.js';

export const state = {
  particles: [],
  springs: [],
  triangles: [],
  walls: [],
  heaters: [],
  coolers: [],
  manualWheels: [],
  heatEffects: [],
  
  settings: { ...DEFAULT_SETTINGS },
  
  tool: 'add',
  paused: false,
  showParticles: false,
  showHeatMap: false,
  showGrid: true,
  colorIndex: 0,
  
  mouse: { x: 0, y: 0, lastX: 0, lastY: 0, pressed: false, startedOnCanvas: false },
  worldMouse: { x: 0, y: 0 }, // Mouse in world coordinates
  activeManualWheel: null,
  lastAutoClickTime: 0,
  draggedParticles: [],
  drawStart: null,
  wheels: [],
  electricity: 0,
  floatingTexts: [],
  
  gameMode: null,
  currency: 1000,
  
  // Camera system
  camera: {
    x: 0, // World position
    y: 0,
    zoom: 1.0,
    minZoom: 0.25,
    maxZoom: 2.0
  },
  
  // Grid-based world
  grid: {
    size: GRID_SIZE,
    cellSize: CELL_SIZE,
    occupied: new Map() // Map of "x,y" -> prop type
  },
  
  canvas: null,
  ctx: null,
  
  // Logic to clear
  clearSubstance() {
    this.particles = [];
    this.springs = [];
    this.triangles = [];
  },

  clearProps() {
    this.walls = [];
    this.heaters = [];
    this.coolers = [];
    this.wheels = [];
    this.manualWheels = [];
    this.electricity = 0;
    this.grid.occupied.clear();
  },

  clear() {
    this.clearSubstance();
    this.clearProps();
    this.electricity = 0;
    this.currency = 1000;
    this.floatingTexts = [];
    this.heatEffects = [];
  },

  saveLevel() {
    const data = {
      version: 2, // Grid-based version
      walls: this.walls,
      heaters: this.heaters,
      coolers: this.coolers,
      wheels: this.wheels.map(w => ({
        gridX: w.gridX,
        gridY: w.gridY
      })),
      manualWheels: this.manualWheels.map(w => ({
        gridX: w.gridX,
        gridY: w.gridY
      })),
      currency: this.currency,
      electricity: this.electricity,
      gameMode: this.gameMode
    };
    localStorage.setItem('visco_city_save_v2', JSON.stringify(data));
  },

  loadLevel() {
    const saved = localStorage.getItem('visco_city_save_v2');
    if (!saved) return false;
    try {
      const data = JSON.parse(saved);
      this.walls = data.walls || [];
      this.heaters = data.heaters || [];
      this.coolers = data.coolers || [];
      
      // Load wheels from grid positions, spawning them stationary
      const loadedWheels = data.wheels || [];
      this.wheels = loadedWheels.map(w => {
        const worldX = (w.gridX + 0.5) * CELL_SIZE;
        const worldY = (w.gridY + 0.5) * CELL_SIZE;
        return {
          gridX: w.gridX,
          gridY: w.gridY,
          pos: { x: worldX, y: worldY },
          angle: -Math.PI / 2,
          prevAngle: -Math.PI / 2,
          angularVel: 0,
          accAngle: 0
        };
      });
      
      this.currency = typeof data.currency === 'number' ? data.currency : this.currency;
      this.electricity = typeof data.electricity === 'number' ? data.electricity : this.electricity;
      this.gameMode = data.gameMode || 'creative';
      
      // Rebuild grid occupancy
      this.grid.occupied.clear();
      this.wheels.forEach(w => {
        this.grid.occupied.set(`${w.gridX},${w.gridY}`, 'wheel');
      });

      const loadedManual = data.manualWheels || [];
      this.manualWheels = loadedManual.map(w => {
        const worldX = (w.gridX + 1) * CELL_SIZE;
        const worldY = (w.gridY + 1) * CELL_SIZE;
        // Occupy 2x2 cells
        for(let ox=0; ox<2; ox++) {
          for(let oy=0; oy<2; oy++) {
            this.grid.occupied.set(`${w.gridX + ox},${w.gridY + oy}`, 'manual_wheel');
          }
        }
        return {
          gridX: w.gridX,
          gridY: w.gridY,
          pos: { x: worldX, y: worldY },
          angle: 0,
          prevAngle: 0,
          angularVel: 0,
          accAngle: 0
        };
      });
      
      return true;
    } catch (e) {
      console.error("Failed to load Visco-City save:", e);
      return false;
    }
  }
};