/**
 * Centralized constants for particle rendering aesthetics.
 * Adjust these values to tweak the look and feel of the simulation.
 */
export const PARTICLE_VISUALS = {
  // Heat/Cool interaction effects
  HEAT_EFFECT_SIZE_MULT: 1.5,
  HEAT_EFFECT_ALPHA_MULT: 0.6,
  
  // Discrete rendering (Circles & Triangles)
  DISCRETE_TRIANGLE_ALPHA: 0.5,
  DISCRETE_SIZE_LERP_TARGET: 4, // The size particles approach when hot
  DISCRETE_TEMP_SIZE_GROWTH: 0.5, // How much the circle scales based on temp
  
  // Contiguous rendering - Springs/Connections
  CONTIGUOUS_SPRING_WIDTH_MIN: 10,
  CONTIGUOUS_SPRING_WIDTH_MAX: 22,
  CONTIGUOUS_SPRING_ALPHA_BASE: 0.45,
  
  // Contiguous rendering - Particle Glows
  GLOW_SIZE_LIQUID_BASE: 2,
  GLOW_SIZE_GAS_BASE: 12,
  GLOW_SIZE_TEMP_SCALE: 40,
  
  GLOW_ALPHA_TEMP_BASE: 0.05,
  GLOW_ALPHA_TEMP_SCALE: 0.95,
  
  GLOW_BASE_OPACITY_LIQUID: 0.25,
  GLOW_BASE_OPACITY_GAS: 0.12,
  
  GLOW_HUE_SHIFT_MAX: 20, // Max degrees of hue shift based on temp
  GLOW_GRADIENT_MID_STOP: 0.45 // Opacity multiplier for the mid-gradient stop
};