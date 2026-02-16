import { DEFAULT_SETTINGS, GRID_SIZE, CELL_SIZE } from './constants.js';

export const state = {
  particles: [],
  springs: [],
  triangles: [],
  walls: [],
  heaters: [],
  coolers: [],
  batteries: [],
  powerLines: [],
  manualWheels: [],
  heatEffects: [],
  
  settings: { ...DEFAULT_SETTINGS },
  
  tool: null,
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
    this.batteries = [];
    this.powerLines = [];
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
      version: 3,
      walls: this.walls,
      heaters: this.heaters.map(h => ({
        gridX: h.gridX,
        gridY: h.gridY,
        powered: h.powered
      })),
      coolers: this.coolers.map(c => ({
        gridX: c.gridX,
        gridY: c.gridY,
        powered: c.powered
      })),
      batteries: this.batteries.map(b => ({
        gridX: b.gridX,
        gridY: b.gridY,
        type: b.type,
        charge: b.charge
      })),
      powerLines: this.powerLines,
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
    localStorage.setItem('visco_city_save_v3', JSON.stringify(data));
  },

  loadLevel() {
    const saved = localStorage.getItem('visco_city_save_v3');
    if (!saved) return false;
    try {
      const data = JSON.parse(saved);
      this.walls = data.walls || [];
      
      const loadedHeaters = data.heaters || [];
      this.heaters = loadedHeaters.map(h => {
        const worldX = (h.gridX + 0.5) * CELL_SIZE;
        const worldY = (h.gridY + 0.5) * CELL_SIZE;
        this.grid.occupied.set(`${h.gridX},${h.gridY}`, 'heater');
        return {
          gridX: h.gridX,
          gridY: h.gridY,
          pos: { x: worldX, y: worldY },
          powered: h.powered || false
        };
      });
      
      const loadedCoolers = data.coolers || [];
      this.coolers = loadedCoolers.map(c => {
        const worldX = (c.gridX + 0.5) * CELL_SIZE;
        const worldY = (c.gridY + 0.5) * CELL_SIZE;
        this.grid.occupied.set(`${c.gridX},${c.gridY}`, 'cooler');
        return {
          gridX: c.gridX,
          gridY: c.gridY,
          pos: { x: worldX, y: worldY },
          powered: c.powered || false
        };
      });
      
      const loadedBatteries = data.batteries || [];
      this.batteries = loadedBatteries.map(b => {
        const worldX = (b.gridX + 0.5) * CELL_SIZE;
        const worldY = (b.gridY + 0.5) * CELL_SIZE;
        this.grid.occupied.set(`${b.gridX},${b.gridY}`, b.type);
        return {
          gridX: b.gridX,
          gridY: b.gridY,
          pos: { x: worldX, y: worldY },
          type: b.type,
          charge: b.charge || 0,
          maxCharge: b.type === 'battery_small' ? 100 : 500
        };
      });
      
      this.powerLines = data.powerLines || [];
      
      const loadedWheels = data.wheels || [];
      this.wheels = loadedWheels.map(w => {
        const worldX = (w.gridX + 0.5) * CELL_SIZE;
        const worldY = (w.gridY + 0.5) * CELL_SIZE;
        this.grid.occupied.set(`${w.gridX},${w.gridY}`, 'wheel');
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
      
      const loadedManual = data.manualWheels || [];
      this.manualWheels = loadedManual.map(w => {
        const worldX = (w.gridX + 1) * CELL_SIZE;
        const worldY = (w.gridY + 1) * CELL_SIZE;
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
      
      this.currency = typeof data.currency === 'number' ? data.currency : this.currency;
      this.electricity = typeof data.electricity === 'number' ? data.electricity : this.electricity;
      this.gameMode = data.gameMode || 'creative';
      
      return true;
    } catch (e) {
      console.error("Failed to load Visco-City save:", e);
      return false;
    }
  }
};