import { DEFAULT_SETTINGS, GRID_SIZE, CELL_SIZE } from './constants.js';
import { Persistence } from './utils/Persistence.js';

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
  powerlineFlashes: new Map(), // Map of powerline index -> flash intensity
  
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
    Persistence.save(this);
  },

  loadLevel() {
    return Persistence.load(this);
  },

  exportLevelData() {
    return Persistence.serialize(this);
  },

  importLevelData(data) {
    Persistence.deserialize(this, data);
    this.saveLevel();
    // Force a visual update might be needed, but renderer loop handles most things.
    // Resetting camera to center if desired?
  }
  // removed function saveLevel() {}
  // removed function loadLevel() {}
};