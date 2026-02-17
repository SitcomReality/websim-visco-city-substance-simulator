export const GRID_SIZE = 32; // 32x32 cells
export const CELL_SIZE = 40; // pixels per cell

export const COLORS = [
  { h: 340, s: 85, l: 55 },  // Pink
  { h: 25, s: 90, l: 55 },   // Orange
  { h: 45, s: 95, l: 60 },   // Gold
  { h: 160, s: 70, l: 50 },  // Teal
  { h: 260, s: 75, l: 60 },  // Purple
  { h: 200, s: 80, l: 55 },  // Blue
];

export const DEFAULT_SETTINGS = {
  ambientTemperature: 0.1,
  tempReturnSpeed: 0.0012,
  heatingRate: 0.025,
  coolingRate: 0.004,
  solidToSoftThreshold: 0.3,
  softToLiquidThreshold: 0.55,
  liquidToGasThreshold: 0.75,
  gravity: 0.25,
  damping: 0.985,
  maxVelocity: 15,
  springStiffness: 0.25,
  springStretchLimit: 1.5,
  particleSpacing: 14,
  particleMass: 1,
  particleBaseSize: 6,
  collisionPushFactor: 0.25,
  brushSize: 30,
  brushTemperature: 0.4,
};

export const TOOLS = [
  { id: 'add', icon: '/icons/plus_green.png', label: 'Add substance' },
  { id: 'erase_substance', icon: '/icons/minus_red.png', label: 'Erase Substance' },
  { id: 'erase_props', icon: '/icons/trash.png', label: 'Erase Props' },
  { id: 'heat', icon: '/icons/fire_red_orange.png', label: 'Heat' },
  { id: 'cool', icon: '/icons/crystal_blue.png', label: 'Cool' },
  { id: 'grab', icon: '/icons/cursor_gold.png', label: 'Grab' },
  { id: 'wall', icon: '/icons/diamond_green.png', label: 'Wall' },
  { id: 'wheel', icon: '/icons/settings_cog.png', label: 'Power Wheel' },
  { id: 'manual_wheel', icon: '/icons/bicep_red.png', label: 'Crank Generator' },
  { id: 'heater', icon: '/icons/coil_red.png', label: 'Heater' },
  { id: 'cooler', icon: '/icons/coil_blue.png', label: 'Cooler' },
  { id: 'battery_small', icon: '/icons/lightning_green.png', label: 'Small Battery' },
  { id: 'battery_large', icon: '/icons/lightning_blue.png', label: 'Large Battery' },
  { id: 'powerline', icon: '/icons/doublearrow_advance_silver.png', label: 'Powerline' },
];

export const COSTS = {
  particle: 5,
  wallPerUnit: 2,
  wheel: 300,
  manual_wheel: 150,
  heater: 50,
  cooler: 50,
  battery_small: 100,
  battery_large: 400,
  powerline: 10,
};

// Power consumption constants
export const HEATER_POWER_DURATION_MS = 1000;
export const COOLER_POWER_DURATION_MS = 1000;
export const HEATER_ELECTRICITY_COST = 1;
export const COOLER_ELECTRICITY_COST = 1;