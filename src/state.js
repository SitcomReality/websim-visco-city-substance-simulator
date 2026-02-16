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
    this.electricity = 0;
    this.currency = 1000;
    this.floatingTexts = [];
    this.heatEffects = [];
  },

  saveLevel() {
    const data = {
      walls: this.walls,
      heaters: this.heaters,
      coolers: this.coolers,
      wheels: this.wheels,
      currency: this.currency,
      electricity: this.electricity,
      gameMode: this.gameMode
    };
    localStorage.setItem('visco_city_save_v1', JSON.stringify(data));
  },

  loadLevel() {
    const saved = localStorage.getItem('visco_city_save_v1');
    if (!saved) return false;
    try {
      const data = JSON.parse(saved);
      this.walls = data.walls || [];
      this.heaters = data.heaters || [];
      this.coolers = data.coolers || [];
      // Ensure loaded wheels have the primary spoke oriented upward by applying a -90° offset.
      const loadedWheels = data.wheels || [];
      this.wheels = loadedWheels.map(w => {
        const savedAngle = typeof w.angle === 'number' ? w.angle : 0;
        const savedPrev = typeof w.prevAngle === 'number' ? w.prevAngle : savedAngle;
        const offset = -Math.PI / 2;
        return {
          ...w,
          angle: savedAngle + offset,
          prevAngle: savedPrev + offset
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