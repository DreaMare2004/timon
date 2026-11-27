// Draws a mascot as SVG nodes (never markup): the plush head with its black visor, its eyes and its tool. A port of
// the 2D drawing of app/src/components/mascot/agent-mascot.tsx, without React.
import { DEFAULT_LOOK, exprPoints, furOf, headLayout, luma, ptsPath, shade } from './geometry.js';
import { TOOLS, accessoryPlace, mortarboard } from './accessories.js';
import { isState, stateExpression } from './states.js';
import { startMotion } from './motion.js';
import { normalizeLook } from './look.js';

const NS = 'http://www.w3.org/2000/svg';
let counter = 0;

/** An SVG element from a tag, attributes and children (nodes or text). */
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) if (c !== null && c !== undefined) node.append(c);
  return node;
}
/** Builds the nodes of a tool or a cap from its data ([tag, attrs, ...children], text as a string). */
export function fromData(spec) {
  const [tag, attrs, ...rest] = spec;
  return svg(tag, tag === 'text' ? { 'font-family': 'Arial,Helvetica,sans-serif', ...attrs } : attrs, ...rest.map((c) => (Array.isArray(c) ? fromData(c) : c)));
}

const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
const f2 = (v) => v.toFixed(2);
const stop = (offset, color, opacity) => svg('stop', { offset, 'stop-color': color, ...(opacity === undefined ? {} : { 'stop-opacity': opacity }) });

/** The inner ear: the ear's outline shrunk about its centre and pushed outwards. */
const innerEar = (c, out) => `translate(${f2(c[0] + out * 1.2)} ${f2(c[1] + 0.6)}) scale(.56) translate(${f2(-c[0])} ${f2(-c[1])})`;

/**
 * One mascot. `look`: { shape, color, eyes, acc } (checked here, field by field). `state`: what it is doing
 * (states.js), still without `live` or under prefers-reduced-motion. `size`: the edge in CSS pixels; below 40 the
 * fur's frayed edge and grain are left out (a list of heads stays cheap). Returns { node, setState, dispose }.
 */
export function createMascot({ look, size = 96, live = false, state = null, fit = false, shadow = true, label = null } = {}) {
  const l = normalizeLook(look, DEFAULT_LOOK);
  const id = `tm${(counter += 1)}`;
  const L = headLayout(l.shape);
  const s = L.visor;
  const fur = furOf(l.color);
  const light = luma(fur) > 0.6;
  const earInner = shade(fur, light ? -0.38 : -0.5);
  const current = isState(state) ? state : null;
  const shownEyes = current ? stateExpression(current, l.eyes) : l.eyes;
  const pts = exprPoints(shownEyes, L.geo);
  const rich = size >= 40;
  const seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 0) % 97;

  const defs = svg('defs', {},
    svg('radialGradient', { id: `${id}g`, cx: '38%', cy: '26%', r: '82%' }, stop(0, shade(fur, 0.26)), stop(0.5, fur), stop(1, shade(fur, -0.34))),
    svg('radialGradient', { id: `${id}r`, cx: '50%', cy: '40%', r: '70%' }, stop(0, shade(fur, 0.08)), stop(1, shade(fur, -0.4))),
    svg('linearGradient', { id: `${id}b`, x1: 0, y1: 0, x2: 0, y2: 1 }, stop(0.62, '#000', 0), stop(1, '#000', 0.24)),
    svg('linearGradient', { id: `${id}s`, x1: 0, y1: 0, x2: 0, y2: 1 }, stop(0, '#202024'), stop(0.45, '#09090a'), stop(1, '#030303')),
    svg('linearGradient', { id: `${id}h`, x1: 0, y1: 0, x2: 0, y2: 1 }, stop(0, '#fff', 0.34), stop(1, '#fff', 0)),
    svg('filter', { id: `${id}e`, filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100 },
      svg('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 1.3, result: 'b' }),
      svg('feFlood', { 'flood-color': '#ff9438', 'flood-opacity': 0.95 }),
      svg('feComposite', { in2: 'b', operator: 'in', result: 'glow' }),
      svg('feMerge', {}, svg('feMergeNode', { in: 'glow' }), svg('feMergeNode', { in: 'glow' }), svg('feMergeNode', { in: 'SourceGraphic' }))),
    svg('filter', { id: `${id}a`, filterUnits: 'userSpaceOnUse', x: -10, y: -10, width: 130, height: 130 },
      svg('feDropShadow', { dx: 0, dy: 1, stdDeviation: 0.7, 'flood-color': '#000', 'flood-opacity': 0.38 })),
    svg('clipPath', { id: `${id}c` }, svg('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: s.r })),
  );
  if (rich) {
    defs.append(
      // Fur grain: a small tile of short strands, dark and light, repeated over the body.
      svg('pattern', { id: `${id}p`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${(seed % 7) * 9 - 27})` },
        svg('path', { d: 'M.6 1.2q.9 1 .5 2.6M3.4 .4q.8 1.1.3 2.5M2 3.6q.9 1 .4 2.2M4.9 3q.8 1.1.3 2.4', fill: 'none', stroke: '#000', 'stroke-opacity': light ? 0.13 : 0.2, 'stroke-width': 0.55, 'stroke-linecap': 'round' }),
        svg('path', { d: 'M1.7 .3q.8 1 .4 2.3M4.3 2.1q.8 1 .4 2.2M.9 4.2q.7.9.3 1.7', fill: 'none', stroke: '#fff', 'stroke-opacity': light ? 0.22 : 0.13, 'stroke-width': 0.5, 'stroke-linecap': 'round' })),
      // The fur's edge: the outline frayed by one noise, so the plush has no hard contour.
      svg('filter', { id: `${id}f`, x: '-10%', y: '-10%', width: '120%', height: '120%' },
        svg('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.9, numOctaves: 1, seed }),
        svg('feDisplacementMap', { in: 'SourceGraphic', scale: 2.6, xChannelSelector: 'R', yChannelSelector: 'G' })));
  }

  const body = [
    svg('path', { d: L.earL, fill: `url(#${id}r)` }),
    svg('path', { d: L.earR, fill: `url(#${id}r)` }),
    svg('path', { d: L.earL, fill: earInner, opacity: 0.75, transform: innerEar(L.ears.L, -1) }),
    svg('path', { d: L.earR, fill: earInner, opacity: 0.75, transform: innerEar(L.ears.R, 1) }),
    svg('path', { d: L.body, fill: `url(#${id}g)` }),
    ...(rich ? [svg('path', { d: L.body, fill: `url(#${id}p)` })] : []),
    svg('path', { d: L.body, fill: `url(#${id}b)` }),
  ];
  const eyesPaths = { L: svg('path', { d: ptsPath(pts.L) }), R: svg('path', { d: ptsPath(pts.R) }), M: svg('path', { d: ptsPath(pts.M) }) };
  const blink = svg('g', { class: 'mascot-blink', fill: '#fff1df', filter: `url(#${id}e)` }, eyesPaths.L, eyesPaths.R, eyesPaths.M);
  const eyes = svg('g', { class: 'mascot-eyes' }, blink);

  const parts = [defs];
  if (shadow) parts.push(svg('ellipse', { cx: 50, cy: L.bottom + 2, rx: L.bottomWidth * 0.46, ry: 3, fill: '#000', opacity: 0.3 }));
  parts.push(svg('g', rich ? { filter: `url(#${id}f)` } : {}, ...body));
  parts.push(
    // The fur sinks a little around the visor, then the visor itself.
    svg('rect', { x: s.x - 1.6, y: s.y - 1.6, width: s.w + 3.2, height: s.h + 3.2, rx: s.r + 1.6, fill: shade(fur, -0.45), opacity: 0.45 }),
    svg('rect', { x: s.x - 0.7, y: s.y - 0.7, width: s.w + 1.4, height: s.h + 1.4, rx: s.r + 0.7, fill: '#18181b' }),
    svg('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: s.r, fill: `url(#${id}s)` }),
    svg('g', { 'clip-path': `url(#${id}c)` }, eyes,
      svg('ellipse', { cx: s.x + s.w * 0.4, cy: s.y + s.h * 0.17, rx: s.w * 0.36, ry: s.h * 0.15, fill: `url(#${id}h)` }),
      svg('circle', { cx: s.x + s.w * 0.83, cy: s.y + s.h * 0.26, r: s.h * 0.05, fill: '#fff', opacity: 0.55 })));
  const tool = l.acc === 'none' ? null : TOOLS[l.acc];
  if (tool) {
    const at = accessoryPlace(l.acc, L, fit);
    const art = svg('g', { filter: `url(#${id}a)`, 'data-acc': l.acc },
      ...(l.acc === 'teacher' ? mortarboard(L.top).map(fromData) : []),
      svg('g', { transform: `translate(${f2(at.x)} ${f2(at.y)}) rotate(${tool.deg}) scale(${f2(at.s)})` }, ...tool.nodes.map(fromData)));
    parts.push(art);
  }

  const node = svg('svg', {
    class: 'mascot', viewBox: '0 0 100 100', width: size, height: size, 'data-shape': l.shape, 'data-acc': l.acc, 'data-expr': shownEyes,
    ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }),
  }, ...parts);

  let motion = null;
  const animated = live && !prefersReducedMotion();
  if (animated) {
    // The eyes are drawn first, then the engine takes them over once the node is in the page.
    motion = startMotion({ svg: node, eyes, blink, paths: eyesPaths }, L.geo, l.eyes, current ?? 'idle');
    node.dataset.live = '';
  }
  let last = current;
  return {
    node,
    setState(next) {
      const s2 = isState(next) ? next : null;
      if (s2 === last) return;
      last = s2;
      if (motion) return motion.setState(s2 ?? 'idle');
      // Still: the state's first expression.
      const p = exprPoints(s2 ? stateExpression(s2, l.eyes) : l.eyes, L.geo);
      eyesPaths.L.setAttribute('d', ptsPath(p.L));
      eyesPaths.R.setAttribute('d', ptsPath(p.R));
      eyesPaths.M.setAttribute('d', ptsPath(p.M));
      node.dataset.expr = s2 ? stateExpression(s2, l.eyes) : l.eyes;
    },
    dispose() { motion?.dispose(); motion = null; },
  };
}

/**
 * A mascot node as plain data ([tag, attributes, ...children], text as a string): what travels to the lent page,
 * which rebuilds it node by node (lend/page-scripts.js haloFn). No markup crosses.
 */
export function toData(node) {
  const attrs = {};
  for (const a of node.attributes) attrs[a.name] = a.value;
  return [node.localName, attrs, ...[...node.childNodes].map((c) => (c.nodeType === 3 ? c.nodeValue : toData(c)))];
}

/** The small mascot the lent tab's halo shows for an agent, as data; null when the agent shows no mascot. */
export function haloMascotData(look) {
  if (!look) return null;
  const m = createMascot({ look, size: 44, state: 'working', shadow: false, fit: true });
  return toData(m.node);
}
