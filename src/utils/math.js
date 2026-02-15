export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(p1, p2) {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

export function tempToHeatColor(temp) {
  // Clamp temperature
  temp = Math.max(0, Math.min(1, temp));
  // Map cold (0) -> blue (hue ~220), hot (1) -> red (hue ~0)
  const hue = 220 - 220 * temp;
  // Make colder colors a bit darker, hotter colors a bit brighter
  const lightness = 35 + temp * 35; // 35% -> 70%
  const saturation = 85;
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}