import type { CircleRing } from './canvas-arrangements';

/** The view's pan and zoom, as d3-zoom gives it: a canvas point (x, y) is drawn at (x·k + tx, y·k + ty). */
export type RingView = { x: number; y: number; k: number };

/** Frames are drawn at most this often: the halo drifts, it does not need 60 frames a second. */
const FRAME_MS = 1000 / 30;
/** Points of each band's closed curve. */
const POINTS = 160;
/** Device pixels per CSS pixel, at most: a diffuse glow gains nothing from more. */
const MAX_DPR = 2;
/** The backing store's size, at most: past it the pixel ratio drops, so a huge screen costs what a large one does. */
const MAX_PIXELS = 3840 * 2160;
/** How long the halo takes to appear or to fade away. */
const FADE_MS = 420;
/** The theme's colour is read again this often: a theme switched while the halo shows is followed within a second. */
const COLOUR_MS = 1000;
/** Widest blur, in device pixels: zoomed far in, a wider one would cost much and show nothing more. */
const MAX_BLUR = 48;

const BOKEH = 70;
const PUFFS = 260;
/** Stops of the conic gradient the bands are painted with. */
const STOPS = 36;

/** One wave of the halo's radius. A whole harmonic closes the curve on itself; speed and phase are drawn once. */
export type Wave = { harmonic: number; amplitude: number; speed: number; phase: number };

/**
 * The four bands laid on the core's curve, widest first: their offset from it
 * and their width, in shares of the radius, and their opacity on a dark page.
 */
export const BANDS: ReadonlyArray<{ offset: number; width: number; alpha: number }> = [
  { offset: 0, width: 0.11, alpha: 0.1 },
  { offset: 0.02, width: 0.05, alpha: 0.22 },
  { offset: -0.015, width: 0.018, alpha: 0.55 },
  { offset: 0.004, width: 0.006, alpha: 0.9 },
];
/** On a light page, where the glow is not added to the dark but laid over the light, it is fainter. */
const LIGHT_DIM = 0.7;

const between = (min: number, max: number, random = Math.random) => min + random() * (max - min);
const sign = (random = Math.random) => (random() < 0.5 ? -1 : 1);

/** The core's slow swell: four waves of whole harmonics, about 1.8 % of the radius in all. */
export function ringWaves(random: () => number = Math.random): Wave[] {
  const spec: Array<[number, number, number]> = [[2, 0.34, 0.12], [3, 0.26, 0.18], [5, 0.18, 0.26], [7, 0.1, 0.4]];
  const total = spec.reduce((sum, [, weight]) => sum + weight, 0);
  return spec.map(([harmonic, weight, speed]) => ({
    harmonic,
    amplitude: (0.018 * weight) / total,
    speed: sign(random) * speed * between(0.8, 1.25, random),
    phase: between(0, 2 * Math.PI, random),
  }));
}

/** The core's radius at an angle, in the unit `r` is given in. */
export function coreRadius(r: number, waves: readonly Wave[], angle: number, t: number): number {
  let out = 1;
  for (const w of waves) out += w.amplitude * Math.sin(w.harmonic * angle + w.speed * t + w.phase);
  return r * out;
}

/** The light along the ring, between 0.35 and 1: three bright zones sliding round it. */
export function glowPulse(angle: number, t: number): number {
  const s = (Math.sin(3 * angle - 0.8 * t) + 1) / 2;
  return 0.35 + 0.65 * s * s;
}

/** A puff's opacity over its life: it fades in, then out, and is gone outside it. */
export function puffEnvelope(age: number, life: number): number {
  if (age <= 0 || age >= life) return 0;
  return Math.sin((Math.PI * age) / life);
}

/** The pixel ratio of a backing store for a box of w × h CSS pixels: the screen's, at most 2, and less on a huge box. */
export function backingRatio(w: number, h: number, dpr: number): number {
  const ratio = Math.min(MAX_DPR, Math.max(1, dpr || 1));
  const area = Math.max(1, w * h);
  return Math.min(ratio, Math.sqrt(MAX_PIXELS / area));
}

/** The ring in device pixels, for the view and the pixel ratio given. */
export function ringOnScreen(ring: CircleRing, view: RingView, dpr: number): CircleRing {
  return { x: (ring.x * view.k + view.x) * dpr, y: (ring.y * view.k + view.y) * dpr, r: ring.r * view.k * dpr };
}

type Rgb = readonly [number, number, number];
const FALLBACK: Rgb = [232, 121, 87];

/** The channels of a computed colour (`rgb(…)`, `rgba(…)`), or null for anything else. */
export function rgbOf(colour: string): Rgb | null {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(colour);
  if (!m) return null;
  const rgb = [Number(m[1]), Number(m[2]), Number(m[3])] as const;
  return rgb.every(Number.isFinite) ? rgb : null;
}

const mix = (c: Rgb, white: number): Rgb => {
  const lift = (v: number) => Math.round(v + (255 - v) * white);
  return [lift(c[0]), lift(c[1]), lift(c[2])];
};
const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

type Bokeh = { angle: number; drift: number; offset: number; size: number; twinkle: number; phase: number };
type Puff = { angle: number; drift: number; tube: number; phi: number; roll: number; size: number; born: number; life: number };

function bokehOf(): Bokeh {
  return {
    angle: between(0, 2 * Math.PI),
    drift: sign() * between(0.01, 0.045),
    // Two draws averaged: most grains stay near the core, a few stray to the edge of ±9 %.
    offset: (Math.random() + Math.random() - 1) * 0.09,
    size: between(0.005, 0.02),
    twinkle: between(0.5, 1.8),
    phase: between(0, 2 * Math.PI),
  };
}

/** One rolls the same way as the others, so the smoke turns round the tube as one. */
function puffOf(t: number, roll: number, age: number): Puff {
  const life = between(4, 9);
  return {
    angle: between(0, 2 * Math.PI),
    drift: sign() * between(0.005, 0.025),
    tube: between(0.03, 0.075),
    phi: between(0, 2 * Math.PI),
    roll: roll * between(0.25, 0.6),
    size: between(0.025, 0.05),
    born: t - age * life,
    life,
  };
}

/** A soft round sprite of a colour, drawn once and stamped many times. */
function spriteOf(core: Rgb, edge: Rgb, stops: ReadonlyArray<[number, number]>): HTMLCanvasElement | null {
  const size = 64;
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  const ctx = el.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([at, alpha], i) => g.addColorStop(at, rgba(i === 0 ? core : edge, alpha)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return el;
}

export type CircleRingOptions = {
  /** The view's transform as the SVG shows it now. */
  view: () => RingView;
  /** True while a finger pans or pinches: the halo keeps still meanwhile, the view still moves it. */
  paused?: () => boolean;
};

/**
 * The ring the Circle arrangement lays its groups on: a diffuse halo of
 * light in the theme's primary colour, painted on a `<canvas>` under the
 * graph's SVG and moved with it by the view's transform.
 *
 * Four blurred bands follow a core that swells slowly, painted with a conic
 * gradient whose three bright zones slide round the ring; grains of light
 * drift along it and twinkle, and a thin smoke rolls round the tube under
 * them, brighter in front, which gives it its depth. On a dark page the
 * light adds up; on a light one it is laid over, fainter.
 *
 * At most 30 frames a second, and only while a ring shows and the tab is
 * visible; a still image for those who ask the system for less motion. The
 * cost depends on the screen, never on the number of agents.
 */
export function circleRingLayer(canvas: HTMLCanvasElement, options: CircleRingOptions) {
  const waves = ringWaves();
  const rollWay = sign();
  const started = performance.now() / 1000;
  const bokeh = Array.from({ length: BOKEH }, bokehOf);
  const puffs = Array.from({ length: PUFFS }, () => puffOf(started, rollWay, Math.random()));
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;

  /** The ring asked for; null once it is taken away, while it may still be fading. */
  let shown: CircleRing | null = null;
  /** The ring painted: the one asked for, or the last one while it fades away. */
  let painted: CircleRing | null = null;
  let fade = { from: 0, to: 0, at: 0 };
  let frame = 0;
  let last = 0;
  let ctx: CanvasRenderingContext2D | null | undefined;
  let size = { w: 0, h: 0, ratio: 1, stale: true };
  let colour: { rgb: Rgb; dark: boolean; at: number } | null = null;
  let sprites: { bokeh: HTMLCanvasElement | null; back: HTMLCanvasElement | null; front: HTMLCanvasElement | null } | null = null;

  const still = () => motion?.matches ?? false;
  const paused = () => options.paused?.() ?? false;

  function context() {
    if (ctx === undefined) ctx = canvas.getContext('2d');
    return ctx;
  }

  function level(now: number): number {
    if (still()) return fade.to;
    const k = Math.min(1, Math.max(0, (now - fade.at) / FADE_MS));
    return fade.from + (fade.to - fade.from) * k;
  }

  function fadeTo(to: number, now: number) {
    if (fade.to === to) return;
    fade = { from: level(now), to, at: now };
  }

  function resize(c: CanvasRenderingContext2D) {
    if (!size.stale) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const ratio = backingRatio(w, h, window.devicePixelRatio);
    const bw = Math.max(1, Math.round(w * ratio));
    const bh = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    size = { w: bw, h: bh, ratio: bw / Math.max(1, w), stale: false };
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  function theme(now: number) {
    if (colour && now - colour.at < COLOUR_MS) return colour;
    const rgb = rgbOf(getComputedStyle(canvas).color) ?? FALLBACK;
    const dark = document.documentElement.classList.contains('dark');
    const changed = !colour || colour.dark !== dark || colour.rgb.some((v, i) => v !== rgb[i]);
    colour = { rgb, dark, at: now };
    if (changed || !sprites) {
      // Lifted towards white on a dark page only: on a light one, white light would vanish into the page.
      const front = dark ? mix(rgb, 0.45) : rgb;
      sprites = {
        bokeh: spriteOf(dark ? mix(rgb, 0.6) : rgb, rgb, [[0, 1], [0.3, 0.6], [1, 0]]),
        back: spriteOf(rgb, rgb, [[0, 0.7], [0.5, 0.28], [1, 0]]),
        front: spriteOf(front, front, [[0, 0.8], [0.5, 0.32], [1, 0]]),
      };
    }
    return colour;
  }

  function paint(now: number) {
    const c = context();
    if (!c) return;
    resize(c);
    c.clearRect(0, 0, size.w, size.h);
    const opacity = level(now);
    if (!painted || opacity <= 0) {
      if (fade.to === 0) painted = null;
      return;
    }
    const { x: cx, y: cy, r } = ringOnScreen(painted, options.view(), size.ratio);
    const reach = r * 1.25;
    if (r < 2 || cx + reach < 0 || cy + reach < 0 || cx - reach > size.w || cy - reach > size.h) return;
    const { rgb, dark } = theme(now);
    const t = still() ? started : now / 1000;
    const dim = (dark ? 1 : LIGHT_DIM) * opacity;
    c.save();
    c.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    paintSmoke(c, cx, cy, r, t, dim);
    paintBands(c, cx, cy, r, t, rgb, dim);
    paintBokeh(c, cx, cy, r, t, dim);
    c.restore();
  }

  const onScreen = (x: number, y: number, half: number) => x + half >= 0 && y + half >= 0 && x - half <= size.w && y - half <= size.h;

  function paintSmoke(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, dim: number) {
    const back = sprites?.back;
    const front = sprites?.front;
    if (!back || !front) return;
    for (let i = 0; i < puffs.length; i++) {
      let p = puffs[i]!;
      if (t - p.born >= p.life) {
        // Reborn a little in its life already: puffs that all died during a pause do not come back as one.
        p = puffOf(t, rollWay, Math.random() * 0.3);
        puffs[i] = p;
      }
      const age = t - p.born;
      const envelope = puffEnvelope(age, p.life);
      if (envelope <= 0) continue;
      const angle = p.angle + p.drift * age;
      const phi = p.phi + p.roll * age;
      const depth = Math.sin(phi);
      const tube = p.tube * r;
      const radius = coreRadius(r, waves, angle, t) + tube * Math.cos(phi);
      // Seen a little from above: the near side of the tube dips and swells, the far side rises and shrinks.
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius + tube * depth * 0.35;
      const half = Math.max(2, p.size * r * (1 + 0.25 * depth));
      if (!onScreen(x, y, half)) continue;
      c.globalAlpha = dim * envelope * (depth > 0 ? 0.11 + 0.07 * depth : 0.07 + 0.04 * depth);
      c.drawImage(depth > 0 ? front : back, x - half, y - half, half * 2, half * 2);
    }
  }

  function paintBands(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, rgb: Rgb, dim: number) {
    const gradient = c.createConicGradient(0.12 * t, cx, cy);
    for (let i = 0; i <= STOPS; i++) {
      const at = i / STOPS;
      gradient.addColorStop(at, rgba(rgb, glowPulse(2 * Math.PI * at, t)));
    }
    const core = new Float64Array(POINTS);
    for (let i = 0; i < POINTS; i++) core[i] = coreRadius(r, waves, (2 * Math.PI * i) / POINTS, t);
    const blurs = typeof c.filter === 'string';
    c.strokeStyle = gradient;
    c.lineJoin = 'round';
    BANDS.forEach((band, b) => {
      const width = Math.max(0.8, band.width * r);
      c.beginPath();
      for (let i = 0; i < POINTS; i++) {
        const a = (2 * Math.PI * i) / POINTS;
        // Each band ripples finely on its own, so the four never move as one line.
        const ripple = r * (0.004 * Math.sin(3 * a + 0.6 * t + b * 1.7) + 0.0025 * Math.sin(7 * a - 0.9 * t + b * 2.9));
        const radius = core[i]! + band.offset * r + ripple;
        const x = cx + Math.cos(a) * radius;
        const y = cy + Math.sin(a) * radius;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      if (blurs) {
        const blur = Math.min(MAX_BLUR, width * 0.5);
        c.filter = blur >= 0.5 ? `blur(${blur.toFixed(1)}px)` : 'none';
      }
      c.lineWidth = width;
      c.globalAlpha = band.alpha * dim;
      c.stroke();
    });
    if (blurs) c.filter = 'none';
  }

  function paintBokeh(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, dim: number) {
    const sprite = sprites?.bokeh;
    if (!sprite) return;
    for (const g of bokeh) {
      const angle = g.angle + g.drift * t;
      const radius = coreRadius(r, waves, angle, t) + g.offset * r;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const half = Math.max(1.5, g.size * r);
      if (!onScreen(x, y, half)) continue;
      const twinkle = 0.3 + 0.7 * ((Math.sin(g.twinkle * t + g.phase) + 1) / 2);
      c.globalAlpha = dim * 0.6 * twinkle;
      c.drawImage(sprite, x - half, y - half, half * 2, half * 2);
    }
  }

  const running = () => !!painted && !still() && !document.hidden;

  function tick(now: number) {
    frame = 0;
    if (!running()) return;
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME_MS || paused()) return;
    last = now;
    paint(now);
  }

  function run() {
    if (frame || !running()) return;
    frame = requestAnimationFrame(tick);
  }

  function halt() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  // A hidden tab or a request for less motion stops the frames; coming back starts them again.
  const onVisibility = () => (document.hidden ? halt() : run());
  const onMotion = () => {
    if (still()) halt();
    paint(performance.now());
    run();
  };
  document.addEventListener('visibilitychange', onVisibility);
  motion?.addEventListener?.('change', onMotion);
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    size.stale = true;
    if (painted) paint(performance.now());
  });
  resizeObserver?.observe(canvas);

  function draw(ring: CircleRing | null) {
    const now = performance.now();
    shown = ring && ring.r > 0 ? ring : null;
    if (shown) {
      painted = shown;
      fadeTo(1, now);
    } else {
      fadeTo(0, now);
    }
    if (!resizeObserver) size.stale = true;
    // Drawn at once: a growing ring follows its gliding nodes frame by frame.
    paint(now);
    if (painted) run();
    else halt();
  }

  return {
    draw,
    /** The ring asked for, where a growing one starts from; null once it is taken away, even while it fades. */
    get shown() { return shown; },
    /** The view moved: the halo is painted again at once, so it never lags behind the graph. */
    moved() {
      if (painted) paint(performance.now());
    },
    dispose() {
      halt();
      document.removeEventListener('visibilitychange', onVisibility);
      motion?.removeEventListener?.('change', onMotion);
      resizeObserver?.disconnect();
    },
  };
}
