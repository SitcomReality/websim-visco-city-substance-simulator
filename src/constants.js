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
  { id: 'add', icon: '✚', label: 'Add substance' },
  { id: 'erase_substance', icon: '🧹', label: 'Erase Substance' },
  { id: 'erase_props', icon: '🗑️', label: 'Erase Props' },
  { id: 'heat', icon: '🔥', label: 'Heat' },
  { id: 'cool', icon: '❄', label: 'Cool' },
  { id: 'grab', icon: '✋', label: 'Grab' },
  { id: 'wall', icon: '▢', label: 'Wall' },
  { id: 'heater', icon: '♨️', label: 'Heater' },
  { id: 'cooler', icon: '🧊', label: 'Cooler' },
];