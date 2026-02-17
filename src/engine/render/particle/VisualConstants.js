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
  CONTIGUOUS_SPRING_WIDTH_MIN: 4,
  CONTIGUOUS_SPRING_WIDTH_MAX: 15,
  CONTIGUOUS_SPRING_ALPHA_BASE: 0.35,
  
  // Contiguous rendering - Particle Glows
  GLOW_SIZE_LIQUID_BASE: 5,
  GLOW_SIZE_GAS_BASE: 12,
  GLOW_SIZE_TEMP_SCALE: 20,
  
  GLOW_ALPHA_TEMP_BASE: 0.6,
  GLOW_ALPHA_TEMP_SCALE: 0.3,
  
  GLOW_BASE_OPACITY_LIQUID: 0.5,
  GLOW_BASE_OPACITY_GAS: 0.15,
  
  GLOW_HUE_SHIFT_MAX: 15, // Max degrees of hue shift based on temp
  GLOW_GRADIENT_MID_STOP: 0.5, // Opacity multiplier for the mid-gradient stop
  GLOW_CORE_STOP_POS: 0.35 // Position of the gradient core stop
};