import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { contact, facts, hero, site } from '../data/site.js';

// Boxes over my GitHub avatar, in % of the image. Placed by hand, drawn like detector output.
const DETECTIONS = [
  { label: 'person', score: 0.98, x: 41.3, y: 27.2, w: 58.7, h: 72.8, tone: 'amber' },
  { label: 'headphones', score: 0.94, x: 67.8, y: 30, w: 11.5, h: 25.2, tone: 'mint' },
  { label: 'monitor', score: 0.93, x: 19.1, y: 43, w: 29.1, h: 26.5, tone: 'mint' },
  { label: 'monitor', score: 0.88, x: 0.4, y: 48.3, w: 22.6, h: 30.4, tone: 'mint' },
  { label: 'screen', score: 0.81, x: 53.3, y: 50, w: 13.3, h: 20, tone: 'mint' },
  { label: 'keyboard', score: 0.86, x: 8.7, y: 76.5, w: 33, h: 10, tone: 'mint' },
];

function DetectedAvatar() {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0); // bump to replay
  const [shown, setShown] = useState(reduce ? DETECTIONS.length : 0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reduce) { setShown(DETECTIONS.length); return; }
    setShown(0);
    const timers = DETECTIONS.map((_, i) => setTimeout(() => setShown(i + 1), 900 + i * 260));
    return () => timers.forEach(clearTimeout);
  }, [run, reduce]);

  const done = shown === DETECTIONS.length;

  return (
    <figure className="scan">
      <div className="scan-frame">
        {failed ? (
          <div className="scan-fallback">{site.initials}</div>
        ) : (
          <img
            src={`${import.meta.env.BASE_URL}${site.avatar}`}
            alt="My GitHub avatar: an anime-style developer in headphones at a desk of monitors, at night"
            width="460"
            height="460"
            onError={() => setFailed(true)}
          />
        )}
        {!reduce && !done && <span key={run} className="scan-line" aria-hidden="true" />}
        <div className="scan-boxes" aria-hidden="true">
          {DETECTIONS.slice(0, shown).map((d, i) => (
            <motion.div
              key={`${run}-${i}`}
              className={`box box-${d.tone}`}
              style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%`, height: `${d.h}%` }}
              initial={reduce ? false : { opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
            >
              <span>
                {d.label} {d.score.toFixed(2)}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
      <figcaption className="scan-bar">
        <span className="mono">
          {done ? `${DETECTIONS.length} objects · NMS iou=0.5` : 'running detector…'}
        </span>
        <button type="button" className="chip" onClick={() => setRun((r) => r + 1)} disabled={!done}>
          ↻ re-run
        </button>
      </figcaption>
      <p className="scan-note">Boxes placed by hand, drawn the way my detector draws its output.</p>
    </figure>
  );
}

export default function Hero() {
  const [lead, emphasis] = hero.headline;
  return (
    <section id="top" aria-label="Introduction" className="hero wrap">
      <div className="hero-copy">
        <p className="status">
          <span className="dot" aria-hidden="true" />
          {hero.available}
        </p>
        <h1 className="hero-title">
          {lead} <em>{emphasis}</em>
        </h1>
        <p className="hero-intro">{hero.intro}</p>
        <div className="row">
          <a href="#lab" className="btn btn-solid">
            Try the demos <ArrowDown size={16} aria-hidden="true" />
          </a>
          <a href={`mailto:${contact.email}`} className="btn">
            {contact.email}
          </a>
        </div>
        <dl className="facts">
          {facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <DetectedAvatar />
    </section>
  );
}
