import { useMemo, useState } from 'react';
import { rng } from './util.js';

// Cost-optimised fraud routing, as in my Razorpay Buildathon project: every return gets a
// risk score, and anything at or above the threshold goes to the LLM verifier instead of
// being auto-approved. The threshold is picked to minimise expected money lost, not accuracy.
const COST_MISSED = 48; // fraudulent return auto-approved: the item is lost (avg ≈ $48)
const COST_FALSE_ALARM = 8; // legit return escalated: review time + customer friction
const COST_REVIEW = 0.5; // every escalation costs a verifier call
const N = 200;
const W = 300, H = 176, PAD = 12, LEFT = 44; // LEFT leaves room for the row labels
const STRIP = { legit: 34, fraud: 60 };
const CURVE = { top: 92, bottom: 160 };

function makeReturns() {
  const r = rng(5);
  return Array.from({ length: N }, (_, i) => {
    const fraud = i % 10 === 0; // 10% fraud, like the project's data
    // Legit returns mostly score low, fraud mostly high, with some overlap so the threshold matters.
    const s = fraud ? 1 - r() ** 0.45 * 0.95 : r() ** 7 * 0.5;
    return { s: Math.min(0.99, Math.max(0.01, s)), fraud, jitter: (r() - 0.5) * 14 };
  });
}

function evaluate(rows, t) {
  let tp = 0, fp = 0, fn = 0;
  for (const x of rows) {
    const flagged = x.s >= t;
    if (flagged && x.fraud) tp++;
    else if (flagged) fp++;
    else if (x.fraud) fn++;
  }
  const cost = fn * COST_MISSED + fp * COST_FALSE_ALARM + (tp + fp) * COST_REVIEW;
  return { tp, fp, fn, cost, recall: tp / (tp + fn || 1), precision: tp + fp ? tp / (tp + fp) : 1 };
}

const sx = (t) => LEFT + t * (W - LEFT - PAD);

export default function FraudDemo() {
  const rows = useMemo(makeReturns, []);
  const curve = useMemo(() => Array.from({ length: 101 }, (_, i) => evaluate(rows, i / 100).cost), [rows]);
  const best = curve.indexOf(Math.min(...curve)) / 100;
  const baseline = evaluate(rows, 1.01).cost; // approve everything
  const maxCost = Math.max(...curve);
  const cy = (c) => CURVE.bottom - (c / maxCost) * (CURVE.bottom - CURVE.top);

  const [t, setT] = useState(0.5);
  const m = evaluate(rows, t);
  const saved = 1 - m.cost / baseline;
  const path = curve.map((c, i) => `${i ? 'L' : 'M'}${sx(i / 100).toFixed(1)},${cy(c).toFixed(1)}`).join(' ');

  return (
    <div className="demo">
      <svg viewBox={`0 0 ${W} ${H}`} className="demo-plot" role="img"
        aria-label={`Risk scores for ${N} returns with a threshold at ${t.toFixed(2)}, and expected loss for every threshold`}>
        <rect x={sx(t)} y={20} width={W - PAD - sx(t)} height={52} className="flag-zone" />
        <text x={LEFT} y={12} className="plot-label">auto-approve</text>
        <text x={W - PAD} y={12} className="plot-label amber" textAnchor="end">→ LLM verifier</text>
        <text x={PAD} y={STRIP.legit + 3} className="plot-label ok">legit</text>
        <text x={PAD} y={STRIP.fraud + 3} className="plot-label bad">fraud</text>
        {rows.map((x, i) => (
          <circle key={i} cx={sx(x.s)} cy={(x.fraud ? STRIP.fraud : STRIP.legit) + x.jitter * 0.6} r="2.3"
            className={x.fraud ? (x.s >= t ? 'dot-fraud' : 'dot-fraud dot-missed') : 'dot-legit'} />
        ))}

        <line x1={LEFT} x2={W - PAD} y1={CURVE.bottom} y2={CURVE.bottom} className="axis" />
        <text x={PAD} y={(CURVE.top + CURVE.bottom) / 2} className="plot-label amber">loss</text>
        <path d={path} className="cost-curve" />
        <circle cx={sx(best)} cy={cy(evaluate(rows, best).cost)} r="3.2" className="pt" />
        <text x={sx(best) + 5} y={cy(evaluate(rows, best).cost) - 5} className="plot-label ok">cheapest</text>
        <text x={W - PAD} y={CURVE.top - 4} className="plot-label" textAnchor="end">threshold →</text>
        <text x={LEFT} y={H - 3} className="plot-label">0</text>
        <text x={W - PAD} y={H - 3} className="plot-label" textAnchor="end">1</text>

        <line x1={sx(t)} x2={sx(t)} y1={20} y2={CURVE.bottom} className="thr-line" />
      </svg>

      <div className="readout mono" aria-live="polite">
        <span>recall {(m.recall * 100).toFixed(0)}%</span>
        <span>precision {(m.precision * 100).toFixed(0)}%</span>
        <span className={m.fn ? 'bad' : 'ok'}>{m.fn} fraud missed</span>
        <span>loss ${m.cost.toFixed(0)} <span className={saved > 0 ? 'ok' : 'bad'}>({saved >= 0 ? '−' : '+'}{Math.abs(saved * 100).toFixed(0)}% vs approve-all)</span></span>
      </div>
      <div className="row">
        <label className="slider mono">
          threshold {t.toFixed(2)}
          <input type="range" min="0" max="1" step="0.01" value={t} onChange={(e) => setT(+e.target.value)} />
        </label>
        <button type="button" className="btn btn-solid btn-sm" onClick={() => setT(best)}>Find cheapest threshold</button>
      </div>
      <p className="demo-note">
        A missed fraud costs ~${COST_MISSED}, a false alarm ${COST_FALSE_ALARM}, each verifier call ${COST_REVIEW.toFixed(2)}, so the
        cheapest threshold sits low. Toy scores here; on the real held-out data my Random Forest's best threshold was 0.08, cutting
        expected loss by 87.6%.
      </p>
    </div>
  );
}
