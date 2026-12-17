import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { rng } from './util.js';

// LedgerLine in miniature: transactions stream in, and a running (online) mean/variance scores
// each one as it arrives. Nothing is retrained in batches; the stats update one transaction at a time.
const WINDOW = 36;
const ALPHA = 0.06; // how fast the running stats adapt
const THRESHOLD = 3.5; // flag when |z| is above this
const WARMUP = 8;

function makeScorer() {
  let n = 0, mean = 0, varr = 0;
  return (amount) => {
    const x = Math.log(amount); // spending is skewed; score on a log scale
    const std = Math.sqrt(varr) || 1;
    const z = n < WARMUP ? 0 : (x - mean) / std;
    const flagged = n >= WARMUP && Math.abs(z) > THRESHOLD;
    // Learn from normal-looking transactions only, so a fraud spike doesn't teach the model it's normal.
    if (!flagged) {
      n++;
      const a = n < WARMUP ? 1 / n : ALPHA;
      const d = x - mean;
      mean += a * d;
      varr = (1 - a) * (varr + a * d * d);
    }
    return { z, flagged, mean: Math.exp(mean), std };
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
    // Seed a few normal transactions so the chart isn't empty.
    for (let i = 0; i < 14; i++) push(false);
  }, [push]);

  useEffect(() => {
    if (!visible || reduce) return;
    const t = setInterval(() => push(false), 900);
    return () => clearInterval(t);
  }, [visible, reduce, push]);

  const max = Math.max(1500, ...txs.map((t) => t.amount));
  const bw = 300 / WINDOW;
  const last = txs[txs.length - 1];

  return (
    <div ref={ref} className="demo">
      <svg viewBox="0 0 300 150" className="demo-plot" role="img" aria-label={`Recent transactions; ${flags} flagged as unusual`}>
        <line x1="0" x2="300" y1="140" y2="140" className="axis" />
        {txs.map((t, i) => {
          const h = Math.max(2, (t.amount / max) * 125);
          return (
            <g key={t.id}>
              <rect x={i * bw + 1} y={140 - h} width={bw - 2} height={h} rx="1.5" className={t.flagged ? 'bar-bad' : 'bar'} />
              {t.flagged && (
                <text x={Math.min(i * bw + bw / 2, 262)} y={Math.max(140 - h - 5, 10)} className="plot-label bad" textAnchor="middle">
                  ₹{Math.round(t.amount).toLocaleString('en-IN')} z={t.z.toFixed(1)}
                </text>
              )}
            </g>
          );
        })}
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
        Running mean and variance on log-amounts, updated per transaction; flags at |z| &gt; {THRESHOLD}. A simplified
        stand-in for the river model LedgerLine uses.
      </p>
    </div>
  );
}
