import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { rng } from './util.js';

// LedgerLine in miniature: transactions stream in, and a running (online) mean/variance scores
// each one as it arrives. Nothing is retrained in batches; the stats update one transaction at a time.
const WINDOW = 36;
const ALPHA = 0.06; // how fast the running stats adapt
const THRESHOLD = 3.5; // flag when |z| is above this
const WARMUP = 8;
// Log-scale y axis: spending is skewed, so ₹300 and ₹8,000 both stay readable.
const LMIN = Math.log(20), LMAX = Math.log(12000);
const X0 = 26; // left margin for the ₹ tick labels
const Y0 = 140, YH = 128;
const yOf = (v) => Y0 - Math.min(1, Math.max(0, (Math.log(v) - LMIN) / (LMAX - LMIN))) * YH;
const TICKS = [[100, '₹100'], [1000, '₹1k'], [10000, '₹10k']];

function makeScorer() {
  let n = 0, mean = 0, varr = 0;
  return (amount) => {
    const x = Math.log(amount); // spending is skewed; score on a log scale
    const std = Math.sqrt(varr) || 1;
    const z = n < WARMUP ? 0 : (x - mean) / std;
    const flagged = n >= WARMUP && Math.abs(z) > THRESHOLD;
    // The amount above which this transaction would have been flagged (the model's current boundary).
    const upper = n >= WARMUP ? Math.exp(mean + THRESHOLD * std) : null;
    // Learn from normal-looking transactions only, so a fraud spike doesn't teach the model it's normal.
    if (!flagged) {
      n++;
      const a = n < WARMUP ? 1 / n : ALPHA;
      const d = x - mean;
      mean += a * d;
      varr = (1 - a) * (varr + a * d * d);
    }
    return { z, flagged, upper, mean: Math.exp(mean), std };
  };
}

export default function LedgerDemo() {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const visible = useInView(ref, { amount: 0.3 });
  const rand = useRef(rng(42));
  const score = useRef(makeScorer());
  const [txs, setTxs] = useState([]);
  const [stats, setStats] = useState({ mean: 0, z: 0 });
  const [flags, setFlags] = useState(0);

  const push = useCallback((spike) => {
    const r = rand.current;
    const amount = spike ? 4000 + r() * 6000 : Math.exp(5.7 + (r() + r() + r() - 1.5) * 0.45);
    const s = score.current(amount);
    setTxs((t) => [...t.slice(-(WINDOW - 1)), { amount, ...s, id: Math.random() }]);
    setStats({ mean: s.mean, z: s.z });
    if (s.flagged) setFlags((f) => f + 1);
  }, []);

  useEffect(() => {
    // Fill the window with normal transactions so the chart starts full.
    for (let i = 0; i < WINDOW; i++) push(false);
  }, [push]);

  useEffect(() => {
    if (!visible || reduce) return;
    const t = setInterval(() => push(false), 900);
    return () => clearInterval(t);
  }, [visible, reduce, push]);

  const bw = (300 - X0) / WINDOW;
  const last = txs[txs.length - 1];
  const bound = txs.map((t, i) => (t.upper ? `${X0 + i * bw},${yOf(t.upper).toFixed(1)} ${X0 + (i + 1) * bw},${yOf(t.upper).toFixed(1)}` : '')).join(' ').trim();
  const firstBound = txs.findIndex((t) => t.upper);

  return (
    <div ref={ref} className="demo">
      <svg viewBox="0 0 300 150" className="demo-plot" role="img" aria-label={`Recent transactions; ${flags} flagged as unusual`}>
        {TICKS.map(([v, label]) => (
          <g key={v}>
            <line x1={X0} x2="300" y1={yOf(v)} y2={yOf(v)} className="grid" />
            <text x="0" y={yOf(v) + 3} className="plot-label">{label}</text>
          </g>
        ))}
        <line x1={X0} x2="300" y1={Y0} y2={Y0} className="axis" />
        {txs.map((t, i) => {
          const top = yOf(t.amount);
          return (
            <g key={t.id}>
              <rect x={X0 + i * bw + 1} y={top} width={bw - 2} height={Math.max(2, Y0 - top)} rx="1.5" className={t.flagged ? 'bar-bad' : 'bar'} />
              {t.flagged && (
                <text x={Math.min(X0 + i * bw + bw / 2, 262)} y={Math.max(top - 5, 10)} className="plot-label bad" textAnchor="middle">
                  ₹{Math.round(t.amount).toLocaleString('en-IN')} z={t.z.toFixed(1)}
                </text>
              )}
            </g>
          );
        })}
        {bound && <polyline points={bound} className="flag-line" />}
        {firstBound >= 0 && (
          <text x={X0 + firstBound * bw + 2} y={yOf(txs[firstBound].upper) - 4} className="plot-label bad">flag line</text>
        )}
      </svg>
      <div className="readout mono" aria-live="polite">
        <span>avg ₹{Math.round(stats.mean).toLocaleString('en-IN')}</span>
        <span>last z = {stats.z.toFixed(2)}</span>
        <span className={last?.flagged ? 'bad' : 'ok'}>{last?.flagged ? '⚑ last one flagged' : '✓ last one normal'}</span>
        <span className={flags ? 'bad' : undefined}>{flags} flagged so far</span>
      </div>
      <div className="row">
        <button type="button" className="btn btn-solid btn-sm" onClick={() => push(true)}>
          Inject unusual transaction
        </button>
        <button type="button" className="btn btn-sm" onClick={() => push(false)}>
          Next transaction
        </button>
      </div>
      <p className="demo-note">
        Running mean and variance on log-amounts, updated per transaction. The dashed line is the model's live
        boundary (|z| = {THRESHOLD}); bars above it get flagged. A simplified stand-in for the river model LedgerLine uses.
      </p>
    </div>
  );
}
