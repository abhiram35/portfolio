import { useRef, useState } from 'react';
import { rng, svgPoint } from './util.js';

// Least-squares line through points you place. Toy data shaped like rainfall vs yield.
const W = 300, H = 160, PAD = 18;

function seedPoints() {
  const r = rng(9);
  return Array.from({ length: 10 }, (_, i) => {
    const x = 0.08 + (i / 9) * 0.84;
    return { x, y: Math.min(0.95, Math.max(0.05, 0.18 + 0.6 * x + (r() - 0.5) * 0.22)) };
  });
}

function fit(pts) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const p of pts) { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; }
  if (sxx === 0) return null;
  const a = sxy / sxx, b = my - a * mx;
  const ssRes = pts.reduce((s, p) => s + (p.y - (a * p.x + b)) ** 2, 0);
  return { a, b, r2: syy ? 1 - ssRes / syy : 1 };
}

const sx = (x) => PAD + x * (W - PAD * 2);
const sy = (y) => H - PAD - y * (H - PAD * 2);

export default function RegressionDemo() {
  const svgRef = useRef(null);
  const [pts, setPts] = useState(seedPoints);
  const m = fit(pts);

  const add = (e) => {
    const p = svgPoint(svgRef.current, e);
    const x = (p.x - PAD) / (W - PAD * 2), y = (H - PAD - p.y) / (H - PAD * 2);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setPts((ps) => [...ps, { x, y }]);
  };
  const addRandom = () => setPts((ps) => [...ps, { x: Math.random(), y: Math.random() }]);

  return (
    <div className="demo">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="demo-plot clickable" onClick={add} aria-label="Scatter plot with a fitted line. Click to add a point.">
        <line x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} className="axis" />
        <line x1={PAD} x2={PAD} y1={PAD} y2={H - PAD} className="axis" />
        <text x={W - PAD} y={H - 5} className="plot-label" textAnchor="end">rainfall →</text>
        <text x={PAD + 4} y={PAD - 6} className="plot-label">yield ↑</text>
        {m && <line x1={sx(0)} y1={sy(m.b)} x2={sx(1)} y2={sy(m.a + m.b)} className="fit" />}
        {pts.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="3.6" className={i >= 10 ? 'pt pt-new' : 'pt'} />
        ))}
      </svg>
      <div className="readout mono" aria-live="polite">
        {m ? (
          <>
            <span>ŷ = {m.a.toFixed(2)}x + {m.b.toFixed(2)}</span>
            <span>R² = {m.r2.toFixed(2)}</span>
            <span>n = {pts.length}</span>
          </>
        ) : (
          <span>add at least 2 points</span>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn btn-sm" onClick={addRandom}>Add random point</button>
        <button type="button" className="btn btn-sm" onClick={() => setPts(seedPoints())}>Reset</button>
      </div>
      <p className="demo-note">Click the plot to add a point and the line refits with ordinary least squares. Toy data.</p>
    </div>
  );
}
