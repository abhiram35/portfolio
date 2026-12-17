import { useEffect, useRef } from 'react';
import { createEngine } from '../fx/engine.js';

const CELLS = 40;

// Fixed background: the particle canvas, film grain, vignette and the game HUD.
export default function FxLayer({ shape, level, onCast }) {
  const canvasRef = useRef(null);
  const barRef = useRef(null);
  const xpRef = useRef(null);
  const xplRef = useRef(null);
  const engineRef = useRef(null);
  const castRef = useRef(onCast);
  castRef.current = onCast;

  useEffect(() => {
    const engine = createEngine(canvasRef.current, {
      hud: { cells: [...barRef.current.children], xp: xpRef.current, xpl: xplRef.current },
      onCast: (lvl) => castRef.current?.(lvl),
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  useEffect(() => {
    engineRef.current?.setShape(shape, level);
  }, [shape, level]);

  return (
    <>
      <canvas ref={canvasRef} className="fx" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="hud" aria-hidden="true">
        <div className="hud-lv">
          <small>LV</small>
          <b>{level}</b>
        </div>
        <div className="hud-bar" ref={barRef}>
          {Array.from({ length: CELLS }, (_, i) => (
            <i key={i} className={i >= CELLS - 3 ? 'red' : undefined} />
          ))}
        </div>
        <div className="hud-xp">
          <b ref={xpRef}>1,400</b>
          <small ref={xplRef}>xp/s · scroll to level up</small>
        </div>
      </div>
    </>
  );
}
