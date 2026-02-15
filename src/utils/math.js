export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(p1, p2) {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

export function tempToHeatColor(temp) {
  if (temp < 0.1) return `hsl(220, 80%, ${40 + temp * 200}%)`;
  if (temp < 0.25) return `hsl(190, 70%, ${45 + temp * 100}%)`;
  if (temp < 0.5) return `hsl(150, 60%, ${45 + temp * 60}%)`;
  if (temp < 0.7) return `hsl(60, 80%, ${50 + temp * 30}%)`;
  if (temp < 0.9) return `hsl(30, 90%, ${55 + temp * 15}%)`;
  return `hsl(0, 80%, ${60 + temp * 20}%)`;
}