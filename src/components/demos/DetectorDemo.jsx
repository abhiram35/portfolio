import { useRef, useState } from 'react';
import { clamp, svgPoint } from './util.js';

// Two pieces of the detector, playable: IoU between a prediction and the ground truth,
// and non-max suppression collapsing overlapping candidates into one box per object.
const GT = { x: 70, y: 40, w: 110, h: 90 };
const CANDIDATES = [
  { x: 72, y: 44, w: 106, h: 84, s: 0.91 },
  { x: 60, y: 34, w: 120, h: 96, s: 0.78 },
  { x: 84, y: 52, w: 98, h: 80, s: 0.66 },
  { x: 196, y: 70, w: 74, h: 62, s: 0.84 },
  { x: 204, y: 64, w: 70, h: 70, s: 0.59 },
];

const R = (b) => ({ x: b.x, y: b.y, width: b.w, height: b.h });

export function iou(a, b) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  return inter / (a.w * a.h + b.w * b.h - inter);
}

function nms(boxes, thr) {
  const sorted = boxes.map((b, i) => ({ ...b, i })).sort((a, b) => b.s - a.s);
  const keep = [];
  for (const b of sorted) if (keep.every((k) => iou(k, b) < thr)) keep.push(b);
  return new Set(keep.map((k) => k.i));
}

function IouPlay() {
  const svgRef = useRef(null);
  const drag = useRef(null);
  const [pred, setPred] = useState({ x: 120, y: 70, w: 110, h: 90 });
  // Round before comparing so the verdict always agrees with the two-decimal number shown.
  const v = Math.round(iou(pred, GT) * 100) / 100;
  const match = v >= 0.5;

  const move = (dx, dy) => setPred((p) => ({ ...p, x: clamp(p.x + dx, 0, 300 - p.w), y: clamp(p.y + dy, 0, 160 - p.h) }));
  const onDown = (e) => {
    const p = svgPoint(svgRef.current, e);
    drag.current = { ox: p.x - pred.x, oy: p.y - pred.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const p = svgPoint(svgRef.current, e);
    // Read the drag offset now, not inside the updater: React can run the updater after
    // pointerup has already cleared drag.current.
    const nx = p.x - d.ox;
    const ny = p.y - d.oy;
    setPred((b) => ({ ...b, x: clamp(nx, 0, 300 - b.w), y: clamp(ny, 0, 160 - b.h) }));
  };
  const endDrag = () => (drag.current = null);
  const onKey = (e) => {
    const step = e.shiftKey ? 10 : 3;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) { e.preventDefault(); move(...d); }
  };

  return (
    <>
      <svg ref={svgRef} viewBox="0 0 300 160" className="demo-plot" aria-label="Drag the predicted box over the ground-truth box">
        <rect {...R(GT)} className="gt" />
        <text x={GT.x + 4} y={GT.y - 5} className="plot-label ok">ground truth</text>
        <g
          tabIndex={0}
          role="slider"
          aria-label="Predicted box position. Use arrow keys to move."
          aria-valuetext={`IoU ${v.toFixed(2)}`}
          className="draggable"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onKeyDown={onKey}
        >
          <rect {...R(pred)} className={match ? 'pred pred-ok' : 'pred'} />
          <text x={pred.x + 4} y={pred.y + pred.h - 6} className="plot-label amber">prediction · drag me</text>
        </g>
      </svg>
      <div className="readout mono" aria-live="polite">
        <span>IoU = {v.toFixed(2)}</span>
        <span className={match ? 'ok' : 'bad'}>{match ? '✓ match (IoU ≥ 0.5)' : '✗ miss (IoU < 0.5)'}</span>
      </div>
    </>
  );
}

function NmsPlay() {
  const [thr, setThr] = useState(0.5);
  const [ran, setRan] = useState(false);
  const keep = nms(CANDIDATES, thr);
  return (
    <>
      <svg viewBox="0 0 300 160" className="demo-plot" role="img" aria-label={ran ? `${keep.size} boxes kept after NMS` : `${CANDIDATES.length} candidate boxes`}>
        {CANDIDATES.map((b, i) => {
          const dropped = ran && !keep.has(i);
          return (
            <g key={i} className={dropped ? 'dropped' : undefined}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} className={ran && keep.has(i) ? 'pred pred-ok' : 'pred'} />
              <text x={b.x + 3} y={b.y + 11} className="plot-label amber">{b.s.toFixed(2)}</text>
            </g>
          );
        })}
      </svg>
      <div className="readout mono" aria-live="polite">
        <span>{ran ? `${keep.size} kept · ${CANDIDATES.length - keep.size} suppressed` : `${CANDIDATES.length} candidates`}</span>
        <label className="slider">
          iou thr {thr.toFixed(2)}
          <input type="range" min="0.1" max="0.9" step="0.05" value={thr} onChange={(e) => setThr(+e.target.value)} />
        </label>
      </div>
      <div className="row">
        <button type="button" className="btn btn-solid btn-sm" onClick={() => setRan((r) => !r)}>
          {ran ? 'Show all candidates' : 'Run NMS'}
        </button>
      </div>
    </>
  );
}

export default function DetectorDemo() {
  const [tab, setTab] = useState('iou');
  return (
    <div className="demo">
      <div className="tabs" role="tablist" aria-label="Detector demo">
        {[['iou', 'IoU matching'], ['nms', 'Non-max suppression']].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className="tab" onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'iou' ? <IouPlay /> : <NmsPlay />}
      <p className="demo-note">Same IoU and NMS logic as in my PyTorch detector, re-written in JavaScript.</p>
    </div>
  );
}
