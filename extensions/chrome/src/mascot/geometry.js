// The mascot's geometry, pure: skull layouts, fur colours and the eye glyphs. A port of
// app/src/components/mascot/mascot-geometry.ts without the mascot packs (an unknown part reads as the default).
// Every glyph is a closed outline resampled to the same number of points, so any expression morphs into any other.
import { SKULLS } from './skulls.js';

export const DEFAULT_LOOK = Object.freeze({ shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'none' });

// The 3D visor's eye layout: eyes 0.30 visor heights either side of the middle, the eye line 0.02 above it.
const EYE_X = 0.3;
const EYE_Y = 0.02;
const GLYPH_TO_EYE = 13.6;

function screenGeometry(v) {
  const cx = v.x + v.w / 2;
  return { k: (v.h * EYE_X) / GLYPH_TO_EYE, c1: cx - v.h * EYE_X, c2: cx + v.h * EYE_X, cm: cx, cy: v.y + v.h / 2 - v.h * EYE_Y };
}

export function headLayout(shape) {
  const S = Object.prototype.hasOwnProperty.call(SKULLS, shape) ? SKULLS[shape] : SKULLS.squircle;
  return { ...S, geo: screenGeometry(S.visor) };
}

/* ---------- Colours ---------- */
const channels = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
/** Lightens toward white (amt > 0) or darkens toward black (amt < 0). */
export const shade = (hex, amt) => toHex(channels(hex).map((v) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
export const luma = (hex) => { const [r, g, b] = channels(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** The fur a look paints: its colour exactly, else the default pelt. */
export const furOf = (color) => (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : DEFAULT_LOOK.color);

/* ---------- Eye glyphs ---------- */
export const EYE_POINTS = 72;
const f2 = (v) => v.toFixed(2);

function rrect(w, h, radius) {
  const pts = [];
  const x0 = -w / 2; const y0 = -h / 2; const x1 = w / 2; const y1 = h / 2;
  const r = Math.min(radius, w / 2, h / 2);
  const corner = (cx, cy, a0) => {
    for (let i = 0; i <= 10; i += 1) {
      const a = a0 + (i / 10) * Math.PI / 2;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  corner(x1 - r, y0 + r, -Math.PI / 2);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, Math.PI / 2);
  corner(x0 + r, y0 + r, Math.PI);
  return pts;
}
const ellipse = (rx, ry = rx) => Array.from({ length: 48 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 48) * Math.PI * 2;
  return [rx * Math.cos(a), ry * Math.sin(a)];
});
/** A thick stroke along a centreline, with round caps, as one closed outline. */
function stroke(line, hw) {
  const n = line.length;
  const left = [];
  const right = [];
  const dir = (i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0]; const dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  };
  for (let i = 0; i < n; i += 1) {
    const [dx, dy] = dir(i);
    const p = line[i];
    left.push([p[0] - dy * hw, p[1] + dx * hw]);
    right.push([p[0] + dy * hw, p[1] - dx * hw]);
  }
  const cap = (p, [dx, dy]) => {
    const out = [];
    const a0 = Math.atan2(dx, -dy);
    for (let i = 1; i < 10; i += 1) {
      const a = a0 - (i / 10) * Math.PI;
      out.push([p[0] + hw * Math.cos(a), p[1] + hw * Math.sin(a)]);
    }
    return out;
  };
  const end = dir(n - 1);
  const start = dir(0);
  return [...left, ...cap(line[n - 1], end), ...right.reverse(), ...cap(line[0], [-start[0], -start[1]])];
}
const seg = (a, b, k = 12) => Array.from({ length: k }, (_, i) => [a[0] + (b[0] - a[0]) * i / (k - 1), a[1] + (b[1] - a[1]) * i / (k - 1)]);
const quad = (a, c, b, k = 24) => Array.from({ length: k }, (_, i) => {
  const t = i / (k - 1); const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
});
const chevron = (flip) => stroke([...seg([3 * flip, -5.6], [-2.6 * flip, 0]), ...seg([-2.6 * flip, 0], [3 * flip, 5.6]).slice(1)], 1.55);

const GLYPHS = {
  pill: () => rrect(5.4, 12.4, 2.7),
  big: () => rrect(9.4, 13.4, 4.4),
  happy: () => stroke(quad([-5.4, 2.4], [0, -5.2], [5.4, 2.4]), 1.6),
  sad: () => stroke(quad([-5.4, -1.6], [0, 5.6], [5.4, -1.6]), 1.6),
  sleepy: () => rrect(10.4, 3, 1.5),
  round: () => ellipse(4.7),
  dot: () => ellipse(2.5),
  none: () => ellipse(0.01),
  heart: () => Array.from({ length: 60 }, (_, i) => {
    const t = (i / 60) * Math.PI * 2;
    return [0.4 * 16 * Math.sin(t) ** 3, -0.4 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 0.6];
  }),
  star: () => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? 2.9 : 7;
    return [r * Math.cos(a), r * Math.sin(a) + 0.6];
  }),
  cross: () => {
    const w = 1.6; const l = 5.4; const c = Math.SQRT1_2;
    const pts = [[-w, -l], [w, -l], [w, -w], [l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w]];
    return pts.map(([x, y]) => [c * (x - y), c * (x + y)]);
  },
  lt: () => chevron(1),
  gt: () => chevron(-1),
  slash: () => stroke(seg([2.6, -6.2], [-2.6, 6.2], 16), 1.5),
  squint: () => rrect(7.4, 5.2, 2.6),
  angryL: () => rrect(5.4, 12.4, 2.7).map(([x, y]) => [x, y + (y < 0 ? x * 0.55 : 0)]),
  angryR: () => rrect(5.4, 12.4, 2.7).map(([x, y]) => [x, y - (y < 0 ? x * 0.55 : 0)]),
};

// What each slot shows (left eye, right eye, a middle glyph) and where, in screen units.
const EXPR = {
  pill: { L: 'pill', R: 'pill' },
  happy: { L: 'happy', R: 'happy' },
  wink: { L: 'pill', R: 'happy' },
  big: { L: 'big', R: 'big' },
  sleepy: { L: 'sleepy', R: 'sleepy' },
  sad: { L: 'sad', R: 'sad' },
  angry: { L: 'angryL', R: 'angryR' },
  surprised: { L: 'round', R: 'round' },
  heart: { L: 'heart', R: 'heart' },
  star: { L: 'star', R: 'star' },
  x: { L: 'cross', R: 'cross' },
  dots: { L: 'dot', R: 'dot', M: 'dot', lx: -8, rx: 8 },
  code: { L: 'lt', R: 'gt', M: 'slash', lx: -9, rx: 9 },
  squint: { L: 'squint', R: 'squint' },
  quizzical: { L: 'round', R: 'sleepy' },
  skeptic: { L: 'sleepy', R: 'pill' },
};
export const isExpression = (v) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(EXPR, v);

/** Resamples a closed outline to n points evenly spaced, counter-clockwise, starting at the top. */
export function resample(poly, n = EYE_POINTS) {
  let area = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const P = area < 0 ? poly.slice().reverse() : poly;
  const len = [0];
  for (let i = 1; i <= P.length; i += 1) {
    const a = P[i - 1]; const b = P[i % P.length];
    len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = len[len.length - 1];
  const out = [];
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    const d = (i / n) * total;
    while (len[j + 1] < d) j += 1;
    const a = P[j]; const b = P[(j + 1) % P.length];
    const t = (d - len[j]) / ((len[j + 1] - len[j]) || 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const cx = out.reduce((s, p) => s + p[0], 0) / n;
  const cy = out.reduce((s, p) => s + p[1], 0) / n;
  // Every outline starts at its topmost direction: two glyphs pair their points the same way round, a morph never twists.
  let best = 0; let bd = Infinity;
  out.forEach(([x, y], i) => {
    const d = Math.abs(Math.atan2(y - cy, x - cx) + Math.PI / 2);
    if (d < bd) { bd = d; best = i; }
  });
  return [...out.slice(best), ...out.slice(0, best)];
}

const glyphCache = new Map();
function glyphPoints(name) {
  let pts = glyphCache.get(name);
  if (!pts) { pts = resample(GLYPHS[name]()); glyphCache.set(name, pts); }
  return pts;
}

/** Absolute points of the three slots of an expression on a given screen; an unknown name shows the plain pill. */
export function exprPoints(name, geo) {
  const place = (pts, x) => pts.map(([px, py]) => [x + px * geo.k, geo.cy + py * geo.k]);
  const e = EXPR[isExpression(name) ? name : 'pill'];
  const lx = e.lx !== undefined ? geo.cm + e.lx * geo.k : geo.c1;
  const rx = e.rx !== undefined ? geo.cm + e.rx * geo.k : geo.c2;
  return { L: place(glyphPoints(e.L), lx), R: place(glyphPoints(e.R), rx), M: place(glyphPoints(e.M ?? 'none'), geo.cm) };
}

export const ptsPath = (pts) => `M${pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join('L')}Z`;

/** Linear blend of two outlines of the same length. */
export const lerpPoints = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
