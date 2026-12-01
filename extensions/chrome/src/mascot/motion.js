// The mascot's life, sober: the eyes change expression at the state's cadence (morphing point by point), blink,
// glance somewhere, and the body hops or wiggles when the state says so. Web Animations and timers only; the caller
// never starts it under prefers-reduced-motion. A small port of app/src/components/mascot/mascot-motion.ts.
import { exprPoints, lerpPoints, ptsPath } from './geometry.js';
import { STATES, blinks, stateExpression } from './states.js';

const MORPH_MS = 240;
const between = ([lo, hi]) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * `parts`: { svg, eyes, blink, paths: { L, R, M } }. Returns { setState, setBase, dispose }.
 * `random` is injectable for tests.
 */
export function startMotion(parts, geo, base, initial, { random = Math.random, now = () => performance.now(), raf = requestAnimationFrame, caf = cancelAnimationFrame } = {}) {
  let state = initial ?? 'idle';
  let baseEyes = base;
  let current = exprPoints(stateExpression(state, baseEyes), geo);
  let shown = stateExpression(state, baseEyes);
  let frame = 0;
  let exprTimer = 0;
  let blinkTimer = 0;
  let hopTimer = 0;
  let glanceSide = 1;
  let live = true;
  const animations = new Set();
  parts.blink.style.transformOrigin = `50px ${geo.cy}px`;

  const paint = (pts) => {
    parts.paths.L.setAttribute('d', ptsPath(pts.L));
    parts.paths.R.setAttribute('d', ptsPath(pts.R));
    parts.paths.M.setAttribute('d', ptsPath(pts.M));
  };
  const morphTo = (name) => {
    const target = exprPoints(name, geo);
    const from = current;
    shown = name;
    parts.svg.dataset.expr = name;
    caf(frame);
    const t0 = now();
    const step = () => {
      const k = Math.min(1, (now() - t0) / MORPH_MS);
      const e = k * k * (3 - 2 * k);
      current = { L: lerpPoints(from.L, target.L, e), R: lerpPoints(from.R, target.R, e), M: lerpPoints(from.M, target.M, e) };
      paint(current);
      if (k < 1 && live) frame = raf(step);
    };
    step();
  };
  const play = (el, keyframes, options) => {
    const a = el.animate(keyframes, options);
    animations.add(a);
    a.addEventListener('finish', () => animations.delete(a));
    return a;
  };
  const gaze = () => {
    const spec = STATES[state].gaze;
    let x = 0;
    let y = 0;
    if (spec === 'glance') { glanceSide = -glanceSide; x = glanceSide * 2.2; y = -0.4; }
    else if (spec === 'scan') { glanceSide = -glanceSide; x = glanceSide * 3; }
    else { [x, y] = spec; }
    parts.eyes.style.transform = `translate(${x}px, ${y}px)`;
  };
  const nextExpression = () => {
    const spec = STATES[state];
    exprTimer = setTimeout(() => {
      const pool = spec.pool.map((p) => (p === 'base' ? baseEyes : p));
      morphTo(pick(pool));
      gaze();
      nextExpression();
    }, between(spec.every) * (0.6 + random() * 0.8));
  };
  const nextBlink = () => {
    clearTimeout(blinkTimer);
    const spec = STATES[state].blink;
    if (!spec) return;
    blinkTimer = setTimeout(() => {
      if (blinks(shown)) play(parts.blink, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }], { duration: 150 });
      nextBlink();
    }, between(spec));
  };
  const body = () => {
    clearTimeout(hopTimer);
    const spec = STATES[state];
    if (spec.enter === 'jump') play(parts.svg, [{ transform: 'translateY(0)' }, { transform: 'translateY(-14%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-out' });
    if (spec.enter === 'wiggle') play(parts.svg, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 480 });
    if (spec.bounce) {
      const hop = () => {
        play(parts.svg, [{ transform: 'translateY(0)' }, { transform: 'translateY(-8%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' });
        hopTimer = setTimeout(hop, 1600);
      };
      hopTimer = setTimeout(hop, 800);
    }
  };
  const apply = () => {
    clearTimeout(exprTimer);
    morphTo(stateExpression(state, baseEyes));
    gaze();
    nextExpression();
    nextBlink();
    body();
  };
  apply();

  return {
    setState(next) {
      const s = next ?? 'idle';
      if (s === state) return;
      state = s;
      apply();
    },
    setBase(next) {
      baseEyes = next;
    },
    dispose() {
      live = false;
      caf(frame);
      clearTimeout(exprTimer);
      clearTimeout(blinkTimer);
      clearTimeout(hopTimer);
      for (const a of animations) a.cancel();
      animations.clear();
      parts.eyes.style.transform = '';
    },
  };
}
