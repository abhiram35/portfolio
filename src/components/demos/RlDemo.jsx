import { useEffect, useMemo, useRef, useState } from 'react';
import { rng } from './util.js';

// Tabular Q-learning on synthetic prices. State = direction of the last two moves + whether
// we're holding; action = be flat or be long. Trains on fresh random series, evaluated on a fixed one.
const LEN = 70, FEE = 0.05, GAMMA = 0.9, LR = 0.1;
const MOVES = ['↓↓', '↓↑', '↑↓', '↑↑'];

function series(seed) {
  const r = rng(seed);
  const phase = r() * 6.28;
  const p = [100];
  for (let t = 1; t < LEN; t++) {
    const drift = 0.55 * Math.sin(t / 6 + phase);
    const noise = (r() + r() + r() - 1.5) * 0.9;
    p.push(Math.max(20, p[t - 1] + drift + noise));
  }
  return p;
}

// Index into MOVES (earlier move first, then latest), times 2, plus position.
const stateOf = (p, t, pos) => ((p[t] > p[t - 1] ? 1 : 0) + (p[t - 1] > p[t - 2] ? 2 : 0)) * 2 + pos;

function run(Q, p, eps, r, learn) {
  let pos = 0, total = 0;
  const longAt = [];
  for (let t = 2; t < LEN - 1; t++) {
    const s = stateOf(p, t, pos);
    const a = r() < eps ? (r() < 0.5 ? 0 : 1) : Q[s][1] > Q[s][0] ? 1 : 0;
    const reward = a * (p[t + 1] - p[t]) - FEE * Math.abs(a - pos);
    if (learn) {
      const s2 = stateOf(p, t + 1, a);
      Q[s][a] += LR * (reward + GAMMA * Math.max(...Q[s2]) - Q[s][a]);
    }
    if (a) longAt.push(t);
    pos = a;
    total += reward;
  }
  return { total, longAt };
}

const freshQ = () => Array.from({ length: 8 }, () => [0, 0]);
const TEST = series(2026);

export default function RlDemo() {
  const Q = useRef(freshQ());
  const r = useRef(rng(7));
  const [episodes, setEpisodes] = useState(0);
  const [curve, setCurve] = useState([]);
  const [target, setTarget] = useState(0);

  // Train one episode per frame until we reach the target, so the learning curve visibly grows.
  useEffect(() => {
    if (episodes >= target) return;
    const id = requestAnimationFrame(() => {
      const eps = Math.max(0.05, 1 - episodes / 60);
      run(Q.current, series(1000 + episodes), eps, r.current, true);
      const test = run(Q.current, TEST, 0, r.current, false);
      setCurve((c) => [...c, test.total]);
      setEpisodes((e) => e + 1);
    });
    return () => cancelAnimationFrame(id);
  }, [episodes, target]);

  const evalRun = useMemo(() => run(Q.current, TEST, 0, rng(1), false), [episodes]);
  const hold = TEST[LEN - 1] - TEST[2];
  const pct = (v) => `${v >= 0 ? '+' : ''}${((v / TEST[2]) * 100).toFixed(1)}%`;
  const training = episodes < target;

  const min = Math.min(...TEST), max = Math.max(...TEST);
  const px = (t) => 6 + (t / (LEN - 1)) * 288;
  const py = (v) => 96 - ((v - min) / (max - min || 1)) * 84;
  const path = TEST.map((v, t) => `${t ? 'L' : 'M'}${px(t).toFixed(1)},${py(v).toFixed(1)}`).join('');
  const cMin = Math.min(0, ...curve), cMax = Math.max(1, ...curve);
  const cPath = curve.map((v, i) => `${i ? 'L' : 'M'}${(6 + (i / Math.max(1, curve.length - 1)) * 288).toFixed(1)},${(150 - ((v - cMin) / (cMax - cMin)) * 32).toFixed(1)}`).join('');

  const reset = () => { Q.current = freshQ(); r.current = rng(7); setEpisodes(0); setTarget(0); setCurve([]); };

  return (
    <div className="demo">
      <svg viewBox="0 0 300 160" className="demo-plot" role="img" aria-label={`Test prices with the agent's long positions after ${episodes} training episodes`}>
        {evalRun.longAt.map((t) => (
          <rect key={t} x={px(t)} y="6" width={288 / (LEN - 1) + 0.5} height="94" className="long-zone" />
        ))}
        <path d={path} className="price" />
        <text x="6" y="112" className="plot-label">shaded = agent holding</text>
        <line x1="6" x2="294" y1="150" y2="150" className="axis" />
        {curve.length > 1 && <path d={cPath} className="curve" />}
        <text x="294" y="112" className="plot-label amber" textAnchor="end">learning curve</text>
      </svg>
      <div className="readout mono" aria-live="polite">
        <span>episodes {episodes}</span>
        <span className={evalRun.total >= hold ? 'ok' : undefined}>agent {pct(evalRun.total)}</span>
        <span>buy &amp; hold {pct(hold)}</span>
      </div>
      <table className="policy mono">
        <caption>learned policy</caption>
        <thead>
          <tr>
            <th scope="col">last 2 moves</th>
            <th scope="col">when flat</th>
            <th scope="col">when holding</th>
          </tr>
        </thead>
        <tbody>
          {MOVES.map((m, i) => (
            <tr key={m}>
              <th scope="row">{m}</th>
              {[0, 1].map((pos) => {
                const q = Q.current[i * 2 + pos];
                const a = q[1] > q[0] ? 'long' : q[1] < q[0] ? 'flat' : '–';
                return <td key={pos} className={a === 'long' ? 'ok' : undefined}>{a}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <button type="button" className="btn btn-solid btn-sm" disabled={training} onClick={() => setTarget(episodes + 40)}>
          {training ? 'Training…' : episodes ? 'Train 40 more' : 'Train 40 episodes'}
        </button>
        <button type="button" className="btn btn-sm" onClick={reset}>Reset agent</button>
      </div>
      <p className="demo-note">
        Toy tabular Q-learning on synthetic prices, trained right here in your browser. The hackathon agent used
        Stable-Baselines3 with RSI, MACD and volume.
      </p>
    </div>
  );
}
