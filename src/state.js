import { DEFAULT_SETTINGS } from './constants.js';

export const state = {
  particles: [],
  springs: [],
  triangles: [],
  walls: [],
  heaters: [],
  coolers: [],
  heatEffects: [],
  
  settings: { ...DEFAULT_SETTINGS },
  
  tool: 'add',
  paused: false,
  showParticles: false,
  showHeatMap: false,
  colorIndex: 0,
  
  mouse: { x: 0, y: 0, lastX: 0, lastY: 0, pressed: false, startedOnCanvas: false },
  draggedParticles: [], // Array of { index, offsetX, offsetY }
  drawStart: null, // For drawing walls/heaters/coolers
  wheels: [],
  electricity: 0,
  floatingTexts: [],
  
  gameMode: null, // 'creative' or 'challenge'
  currency: 1000, // Starting currency for challenge mode
  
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
    this.electricity = 0;
  },

  clear() {
    this.clearSubstance();
    this.clearProps();
  }
};