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

/** Replaces the whole panel with these nodes (the live mascots of the old view stop). */
export function show(...nodes) {
  runLeaveHooks();
  releaseMascots();
  document.getElementById('app').replaceChildren(...nodes);
}
