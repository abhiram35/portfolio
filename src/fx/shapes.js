// Particle target shapes. Each line-art shape is a list of segments in a unit square (y down);
// build() samples N points along them by length. Colour kinds: 0 white, 1 cyan, 2 dim, 3 pink.
// The avatar is a true-colour dot grid (see avatar.json), with kinds offset by 4 into its palette.
import avatar from './avatar.json';

export const BASE_COLORS = ['#EAFBF8', '#5EEAD4', 'rgba(167,175,201,.45)', '#F472B6'];
export const PALETTE = [...BASE_COLORS, ...avatar.pal];

export function makeRng(seed = 7) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const P = Math.PI;
const L = (x1, y1, x2, y2, t = 0, w = 1) => ({ len: Math.hypot(x2 - x1, y2 - y1) * w, at: (u) => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u], t });
const A = (cx, cy, rx, ry, t = 0, w = 1, a0 = 0, a1 = P * 2) => ({
  len: (Math.abs(a1 - a0) * (rx + ry)) / 2 * w,
  at: (u) => { const a = a0 + (a1 - a0) * u; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; },
  t,
});
const R = (x, y, w, h, t = 0, wt = 1) => [L(x, y, x + w, y, t, wt), L(x + w, y, x + w, y + h, t, wt), L(x + w, y + h, x, y + h, t, wt), L(x, y + h, x, y, t, wt)];
const F = (x, y, w, h, t = 0, wt = 1) => { const o = []; for (let yy = y; yy <= y + h; yy += 0.008) o.push(L(x, yy, x + w, yy, t, wt)); return o; };
const Fe = (cx, cy, rx, ry, t) => { const o = []; for (let k = 0.25; k <= 1; k += 0.25) o.push(A(cx, cy, rx * k, ry * k, t, 1.4)); return o; };

function shuffle(p, k, rnd) {
  // Shuffled order makes morphs swirl instead of sliding in lanes.
  for (let i = k.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i * 2], p[j * 2]] = [p[j * 2], p[i * 2]];
    [p[i * 2 + 1], p[j * 2 + 1]] = [p[j * 2 + 1], p[i * 2 + 1]];
    [k[i], k[j]] = [k[j], k[i]];
  }
}

function build(segs, N, rnd) {
  segs = segs.flat(9);
  const tot = segs.reduce((s, g) => s + g.len, 0);
  const dust = Math.floor(N * 0.1), n = N - dust;
  const p = new Float32Array(N * 2), k = new Uint16Array(N);
  let si = 0, acc = 0;
  for (let i = 0; i < n; i++) {
    const d = ((i + rnd()) / n) * tot;
    while (si < segs.length - 1 && acc + segs[si].len < d) { acc += segs[si].len; si++; }
    const g = segs[si], u = g.len ? Math.min(1, (d - acc) / g.len) : rnd();
    const [x, y] = g.at(u);
    p[i * 2] = x + (rnd() - 0.5) * 0.006; p[i * 2 + 1] = y + (rnd() - 0.5) * 0.006; k[i] = g.t;
  }
  for (let i = n; i < N; i++) { p[i * 2] = -0.15 + rnd() * 1.3; p[i * 2 + 1] = -0.1 + rnd() * 1.2; k[i] = 2; }
  shuffle(p, k, rnd);
  return { p, k };
}

// The GitHub avatar as a G x G grid of coloured dots.
function avatarShape(G, rnd) {
  const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const s = G === 72 ? avatar.g72 : avatar.g112, N = G * G;
  const p = new Float32Array(N * 2), k = new Uint16Array(N);
  for (let c = 0; c < N; c++) {
    p[c * 2] = ((c % G) + 0.5 + (rnd() - 0.5) * 0.02) / G;
    p[c * 2 + 1] = (Math.floor(c / G) + 0.5 + (rnd() - 0.5) * 0.02) / G;
    k[c] = 4 + AL.indexOf(s[c * 2]) * 64 + AL.indexOf(s[c * 2 + 1]);
  }
  shuffle(p, k, rnd);
  return { p, k, grid: G };
}

// LedgerLine: a spending line with one flagged spike.
const spark = [0.62, 0.6, 0.64, 0.58, 0.61, 0.57, 0.6, 0.22, 0.55, 0.53, 0.5, 0.49];
const ledger = [
  L(0.08, 0.08, 0.08, 0.82, 2), L(0.08, 0.82, 0.95, 0.82, 2), [0.3, 0.45, 0.6].map((y) => L(0.08, 0.82 - y * 1.05, 0.95, 0.82 - y * 1.05, 2, 0.35)),
  spark.slice(0, -1).map((v, i) => L(0.1 + i * 0.075, v, 0.1 + (i + 1) * 0.075, spark[i + 1], i === 6 || i === 7 ? 3 : 1, 1.8)),
  spark.map((v, i) => A(0.1 + i * 0.075, v, 0.009, 0.009, i === 7 ? 3 : 0, 1.2)),
  A(0.625, 0.22, 0.065, 0.065, 3, 1.6), L(0.67, 0.17, 0.76, 0.09, 3), F(0.76, 0.07, 0.13, 0.035, 3, 0.8),
  [0.88, 0.91, 0.94].map((y, i) => L(0.1, y, 0.1 + [0.5, 0.36, 0.44][i], y, 2, 0.9)),
];

// Detector: bounding boxes with labels and a crosshair.
const detect = [
  R(0.06, 0.14, 0.4, 0.62, 0, 1.3), F(0.06, 0.1, 0.18, 0.035, 1), R(0.5, 0.32, 0.38, 0.44, 0, 1.3), F(0.5, 0.28, 0.16, 0.035, 3), R(0.28, 0.06, 0.3, 0.36, 2, 0.9),
  [[0.06, 0.14], [0.46, 0.14], [0.06, 0.76], [0.46, 0.76]].map(([x, y]) => [L(x - 0.03, y, x + 0.03, y, 1, 2), L(x, y - 0.03, x, y + 0.03, 1, 2)]),
  A(0.69, 0.54, 0.05, 0.05, 1, 1.2), L(0.69, 0.47, 0.69, 0.61, 1), L(0.62, 0.54, 0.76, 0.54, 1),
  L(0.06, 0.88, 0.88, 0.88, 2, 0.6), F(0.06, 0.9, 0.55, 0.012, 1, 0.6),
];

// Side quests: a regression fit (crop yield) beside a similarity graph (recommendations).
const scatter = [[0.1, 0.7], [0.14, 0.64], [0.17, 0.68], [0.2, 0.58], [0.24, 0.6], [0.27, 0.52], [0.3, 0.55], [0.33, 0.46], [0.36, 0.5], [0.4, 0.42], [0.43, 0.38], [0.46, 0.41]];
const recs = [[0.72, 0.3, 3], [0.6, 0.48, 1], [0.84, 0.48, 1], [0.66, 0.68, 0], [0.8, 0.7, 0], [0.92, 0.3, 0]];
const side = [
  L(0.06, 0.1, 0.06, 0.8, 2), L(0.06, 0.8, 0.5, 0.8, 2),
  scatter.map(([x, y]) => [A(x, y, 0.012, 0.012, 0, 1.6), Fe(x, y, 0.008, 0.008, 0)]),
  L(0.08, 0.72, 0.49, 0.36, 3, 1.8),
  recs.slice(1).map(([x, y]) => L(recs[0][0], recs[0][1], x, y, 2, 0.8)), L(0.6, 0.48, 0.66, 0.68, 2, 0.6), L(0.84, 0.48, 0.8, 0.7, 2, 0.6),
  recs.map(([x, y, t]) => R(x - 0.04, y - 0.055, 0.08, 0.11, t, 1.3)),
  L(0.06, 0.9, 0.94, 0.9, 2, 0.5),
];

// Boss raids: candlesticks with a breakout arrow.
const candles = [[0.62, 0.7, 0.56, 0.76], [0.58, 0.64, 0.52, 0.7], [0.6, 0.68, 0.55, 0.72], [0.5, 0.6, 0.44, 0.66], [0.46, 0.54, 0.4, 0.6], [0.48, 0.56, 0.42, 0.6], [0.36, 0.46, 0.3, 0.5], [0.3, 0.4, 0.24, 0.44], [0.22, 0.32, 0.16, 0.36]];
const raid = [
  L(0.06, 0.86, 0.95, 0.86, 2),
  candles.map(([o, c, hi, lo], i) => {
    const x = 0.1 + i * 0.095, up = i % 3 !== 1;
    return [R(x - 0.025, Math.min(o, c), 0.05, Math.abs(c - o), up ? 1 : 3, 1.2), L(x, hi, x, Math.min(o, c), 0), L(x, Math.max(o, c), x, lo, 0)];
  }),
  L(0.08, 0.72, 0.9, 0.16, 3, 1.8), L(0.9, 0.16, 0.82, 0.16, 3, 1.8), L(0.9, 0.16, 0.88, 0.24, 3, 1.8),
  F(0.08, 0.06, 0.2, 0.03, 1, 0.8),
];

// Skill tree: unlocked nodes in white/cyan, the ones still unlocking in pink.
const nodes = [[0.5, 0.12, 0], [0.25, 0.34, 0], [0.5, 0.34, 0], [0.75, 0.34, 0], [0.15, 0.6, 0], [0.35, 0.6, 0], [0.62, 0.6, 0], [0.85, 0.6, 3], [0.5, 0.86, 3]];
const edges = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [6, 8], [5, 8]];
const tree = [
  edges.map(([a, b]) => L(nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1], nodes[b][2] === 3 ? 3 : 2, 0.8)),
  nodes.map(([x, y, t]) => [A(x, y, 0.05, 0.05, t ? 3 : 1, 1.6), t ? [] : Fe(x, y, 0.03, 0.03, 0)]),
];

// Party: a portal ring around an envelope.
const portal = [
  A(0.5, 0.48, 0.38, 0.38, 1, 1.3), A(0.5, 0.48, 0.3, 0.3, 3, 0.9), A(0.5, 0.48, 0.44, 0.44, 2, 0.6),
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * P * 2, x = 0.5 + Math.cos(a) * 0.38, y = 0.48 + Math.sin(a) * 0.38;
    return [L(x - 0.025, y, x, y - 0.025, 0, 2), L(x, y - 0.025, x + 0.025, y, 0, 2), L(x + 0.025, y, x, y + 0.025, 0, 2), L(x, y + 0.025, x - 0.025, y, 0, 2)];
  }),
  R(0.37, 0.39, 0.26, 0.18, 0, 1.4), L(0.37, 0.39, 0.5, 0.49, 0, 1.2), L(0.63, 0.39, 0.5, 0.49, 0, 1.2),
];

const LINE_SHAPES = { ledger, detect, side, raid, tree, portal };

// Returns { N, grid, shapes: { avatar, ledger, ... } } with every shape holding exactly N points.
export function buildShapes(small) {
  const rnd = makeRng(7);
  const grid = small ? 72 : 112, N = grid * grid;
  const shapes = { avatar: avatarShape(grid, rnd) };
  for (const [name, segs] of Object.entries(LINE_SHAPES)) shapes[name] = build(segs, N, rnd);
  return { N, grid, shapes };
}
