// Small seeded random generator so demos look the same on every load.
export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Map a pointer event to SVG user coordinates (works with viewBox scaling).
export function svgPoint(svg, e) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
