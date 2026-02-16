export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(p1, p2) {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

/**
 * Snaps a value to the nearest step.
 */
export function snap(val, step) {
  return Math.round(val / step) * step;
}

/**
 * tempToHeatColor(temp, alpha = 1)
 * Returns an "rgba(r,g,b,a)" string mapping temp in [0..1] to a blue->red gradient.
 * Clamps temperature and supports alpha for use in gradients.
 */
export function tempToHeatColor(temp, alpha = 1) {
  // Clamp temp to [0,1]
  const t = Math.max(0, Math.min(1, temp));

  // Define cold (blue) and hot (red) in RGB
  const cold = { r: 40, g: 120, b: 255 };   // vivid blue
  const hot  = { r: 255, g: 50,  b: 30  };   // warm red

  // Interpolate RGB linearly
  const r = Math.round(cold.r + (hot.r - cold.r) * t);
  const g = Math.round(cold.g + (hot.g - cold.g) * t);
  const b = Math.round(cold.b + (hot.b - cold.b) * t);

  // Slightly adjust lightness for mid temps so it reads clearly
  const easedAlpha = Math.max(0, Math.min(1, alpha));

  return `rgba(${r}, ${g}, ${b}, ${easedAlpha})`;
}