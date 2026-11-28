// DOM helpers shared by every view. Nothing here writes markup: nodes and text only.

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

import { releaseMascots, runLeaveHooks } from './state.js';

const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** A short rise and fade for what has just appeared; nothing under prefers-reduced-motion. */
export function settle(node, { distance = 6, duration = 220, delay = 0 } = {}) {
  if (calm() || typeof node?.animate !== 'function') return;
  node.animate([{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration, delay, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
}

/** Replaces the whole panel with these nodes (the live mascots of the old view stop); the new view eases in. */
export function show(...nodes) {
  runLeaveHooks();
  releaseMascots();
  document.getElementById('app').replaceChildren(...nodes);
  const island = nodes.find((n) => n?.classList?.contains('island'));
  if (island) settle(island, { distance: 8 });
}
