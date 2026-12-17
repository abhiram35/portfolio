// Canvas particle engine: springs particles toward the current shape, pushes them away from
// the cursor, and lets the visitor charge a "spell" (press and hold, or hold H) that bursts on release.
// It writes the HUD (level, XP bar, XP number) directly so React never re-renders per frame.
import { PALETTE, buildShapes, makeRng } from './shapes.js';

const CARD_W = 480;
const INTERACTIVE = 'a,button,input,textarea,select,label,nav,.card';

export function createEngine(canvas, { hud, onCast }) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const { N, grid, shapes } = buildShapes(innerWidth < 700);
  const rnd = makeRng(11);

  const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), ph = new Float32Array(N), kd = new Uint16Array(N);
  const ord = new Uint16Array(N), bk = new Uint32Array(PALETTE.length + 1);
  for (let i = 0; i < N; i++) { x[i] = rnd() * innerWidth; y[i] = rnd() * innerHeight; ph[i] = rnd() * 6.283; }

  let W = 0, H = 0, dpr = 1, box = { cx: 0, cy: 0, s: 1 };
  let shape = 'avatar', level = 0, raf = 0, running = false;
  let mx = -1e4, my = -1e4, hold = false, charge = 0, hx = 0, hy = 0, downX = 0, downY = 0, touchHold = false;
  let lastY = scrollY, vel = 0, dsz = 1.7;
  const t0 = performance.now();

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    if (W > 900) {
      // Centre the figure in the space left of the card column.
      const pad = Math.max(W * 0.05, 16), free = W - pad * 2 - CARD_W - 40;
      box = { cx: pad + free / 2, cy: H * 0.5, s: Math.min(free, H * 0.74) };
    } else {
      box = { cx: W / 2, cy: H * 0.27, s: Math.min(W * 0.86, H * 0.38) };
    }
    retarget();
    if (!running) draw();
  }

  function retarget() {
    const sh = shapes[shape];
    for (let j = 0; j < N; j++) {
      tx[j] = box.cx + (sh.p[j * 2] - 0.5) * box.s;
      ty[j] = box.cy + (sh.p[j * 2 + 1] - 0.5) * box.s;
      kd[j] = sh.k[j];
    }
    // Bucket particles by colour once per morph so each frame sets fillStyle once per colour.
    bk.fill(0);
    for (let j = 0; j < N; j++) bk[kd[j] + 1]++;
    for (let c = 1; c < bk.length; c++) bk[c] += bk[c - 1];
    const fill = bk.slice();
    for (let j = 0; j < N; j++) ord[fill[kd[j]]++] = j;
    if (reduce.matches) { x.set(tx); y.set(ty); }
  }

  function draw() {
    const fine = W > 900 ? 1.7 : 1.5;
    const want = shape === 'avatar' && !hold ? Math.max(fine, (box.s / grid) * 0.94) : fine;
    dsz = reduce.matches ? want : dsz + (want - dsz) * 0.06;
    const sz = dsz, o = -sz / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let c = 0; c < PALETTE.length; c++) {
      if (bk[c] === bk[c + 1]) continue;
      ctx.fillStyle = PALETTE[c];
      for (let q = bk[c]; q < bk[c + 1]; q++) { const i = ord[q]; ctx.fillRect(x[i] + o, y[i] + o, sz, sz); }
    }
  }

  function frame(now) {
    const t = (now - t0) / 1000, rm = reduce.matches;
    const dy = scrollY - lastY; lastY = scrollY; vel += (Math.abs(dy) - vel) * 0.12;
    if (hold) charge = Math.min(1, charge + 0.012);

    if (hud.cells) {
      const lit = Math.min(hud.cells.length, Math.round(5 + vel * 1.6 + charge * 35));
      hud.cells.forEach((c, i) => c.classList.toggle('on', i < lit));
      hud.xp.textContent = Math.round(1400 + vel * 95 + charge * 6000).toLocaleString('en-US');
      hud.xpl.textContent = hold ? 'charging · release to cast' : 'xp/s · scroll to level up';
    }

    if (!rm) {
      const k = 0.045, damp = 0.86, R2 = 110 * 110, ring = 40 + (1 - charge) * 160;
      const wob = shape === 'avatar' ? 0.004 : 0.06; // keep the avatar sharp; let line art breathe
      for (let i = 0; i < N; i++) {
        let gx = tx[i], gy = ty[i];
        if (hold) {
          const a = ph[i] + t * (2 + charge * 3), r = ring * (0.55 + 0.45 * ((i % 7) / 7));
          gx += (hx + Math.cos(a) * r - gx) * charge; gy += (hy + Math.sin(a) * r - gy) * charge;
        }
        let ax = (gx - x[i]) * k + Math.sin(t * 1.1 + ph[i]) * wob;
        let ay = (gy - y[i]) * k + Math.cos(t * 0.9 + ph[i]) * wob;
        const ddx = x[i] - mx, ddy = y[i] - my, d2 = ddx * ddx + ddy * ddy;
        if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d2 / R2) * 2.4; ax += (ddx / d) * f; ay += (ddy / d) * f; }
        vx[i] = (vx[i] + ax) * damp; vy[i] = (vy[i] + ay) * damp; x[i] += vx[i]; y[i] += vy[i];
      }
    }
    draw();
    if (!rm) raf = requestAnimationFrame(frame);
    else running = false;
  }

  function start() {
    if (running) return;
    running = true;
    raf = requestAnimationFrame(frame);
  }

  // ---- input ----
  const startHold = (px, py) => { if (reduce.matches) return; hold = true; hx = px; hy = py; };
  const cancelHold = () => { hold = false; touchHold = false; charge = 0; };
  const release = () => {
    if (!hold) return;
    hold = false; touchHold = false;
    for (let i = 0; i < N; i++) {
      const dx = x[i] - hx, dy = y[i] - hy, d = Math.hypot(dx, dy) || 1, f = (8 + rnd() * 22) * charge;
      vx[i] += (dx / d) * f; vy[i] += (dy / d) * f;
    }
    if (charge > 0.6) onCast?.(level);
    charge = 0;
  };
  const onMove = (e) => {
    if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; }
    // A finger that moves is scrolling, not casting.
    if (touchHold && Math.hypot(e.clientX - downX, e.clientY - downY) > 10) cancelHold();
  };
  const onLeave = () => { mx = my = -1e4; };
  const onDown = (e) => {
    if (e.button > 0 || e.target.closest?.(INTERACTIVE)) return;
    downX = e.clientX; downY = e.clientY; touchHold = e.pointerType !== 'mouse';
    startHold(e.clientX, e.clientY);
  };
  const onKeyDown = (e) => {
    if (e.target.closest?.('input,textarea,select') || e.repeat) return;
    if (e.key === 'h' || e.key === 'H') startHold(box.cx, box.cy);
  };
  const onKeyUp = (e) => { if (e.key === 'h' || e.key === 'H') release(); };
  const onScroll = () => { if (reduce.matches) draw(); };
  const onReduce = () => { retarget(); if (reduce.matches) draw(); else start(); };

  addEventListener('resize', layout);
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  addEventListener('pointerdown', onDown);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', cancelHold);
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('scroll', onScroll, { passive: true });
  reduce.addEventListener('change', onReduce);

  layout();
  if (reduce.matches) draw(); else start();

  return {
    setShape(name, lvl) {
      if (!shapes[name] || (name === shape && lvl === level)) return;
      shape = name; level = lvl;
      retarget();
      if (reduce.matches) draw();
    },
    destroy() {
      cancelAnimationFrame(raf); running = false;
      removeEventListener('resize', layout);
      removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', release);
      removeEventListener('pointercancel', cancelHold);
      removeEventListener('keydown', onKeyDown);
      removeEventListener('keyup', onKeyUp);
      removeEventListener('scroll', onScroll);
      reduce.removeEventListener('change', onReduce);
    },
  };
}
