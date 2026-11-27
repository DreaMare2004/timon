import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haloFn, haloMoveFn } from '../src/lend/page-scripts.js';

// A page that records what the halo builds.
function fakePage({ width = 1000, height = 800 } = {}) {
  const make = (tag) => ({
    tag, attrs: {}, kids: [], style: {}, className: '', textContent: '',
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...k) { this.kids.push(...k); },
    remove() { page.removed = true; },
    attachShadow() { this.root = make('#shadow'); return this.root; },
  });
  const page = {
    removed: false,
    host: null,
    document: {
      createElement: make,
      createElementNS: (_ns, tag) => make(tag),
      createComment: () => make('#comment'),
      getElementById: () => null,
      documentElement: { append(h) { page.host = h; } },
    },
  };
  Object.assign(globalThis, { document: page.document, innerWidth: width, innerHeight: height });
  globalThis.__timonHaloAt = undefined;
  globalThis.__timonHaloMove = undefined;
  return page;
}
const find = (n, pred, out = []) => { if (pred(n)) out.push(n); for (const k of n.kids ?? []) if (typeof k === 'object') find(k, pred, out); return out; };

test('the halo has no mascot unless it is given one', () => {
  const page = fakePage();
  haloFn({ on: true, label: 'Ada uses this tab' });
  assert.equal(find(page.host.root, (n) => n.className === 'm').length, 0);
  assert.equal(globalThis.__timonHaloMove, undefined);
});

test('the mascot is built from allowed tags only, never from markup; handlers and links are dropped', () => {
  const page = fakePage();
  const mascot = ['svg', { viewBox: '0 0 100 100', onload: 'alert(1)' }, ['script', {}, 'alert(1)'], ['g', { href: 'javascript:1', id: 'ok' }, ['rect', { x: '1' }]], ['text', {}, 'hi']];
  haloFn({ on: true, label: 'x', mascot });
  const root = page.host.root;
  const svg = find(root, (n) => n.tag === 'svg')[0];
  assert.equal(svg.attrs.viewBox, '0 0 100 100');
  assert.equal(svg.attrs.onload, undefined);
  assert.equal(find(root, (n) => n.tag === 'script').length, 0);
  assert.equal(find(root, (n) => n.tag === '#comment').length, 1, 'a refused tag leaves nothing');
  const g = find(root, (n) => n.tag === 'g')[0];
  assert.equal(g.attrs.href, undefined);
  assert.equal(g.attrs.id, 'ok');
  assert.ok(find(root, (n) => n.tag === 'rect').length === 1);
  assert.deepEqual(find(root, (n) => n.tag === 'text')[0].kids, ['hi']);
});

test('it sits bottom right at first, then moves next to where the agent acts, kept inside the window', () => {
  const page = fakePage({ width: 1000, height: 800 });
  haloFn({ on: true, label: 'x', mascot: ['svg', {}] });
  const badge = find(page.host.root, (n) => n.className === 'm')[0];
  assert.equal(badge.style.left, 'calc(100vw - 64px)');
  assert.equal(badge.style.top, 'calc(100vh - 64px)');
  haloMoveFn({ x: 300, y: 200 });
  assert.equal(badge.style.left, 'min(max(314px, 4px), calc(100vw - 52px))');
  assert.equal(badge.style.top, 'min(max(214px, 4px), calc(100vh - 52px))');
  // Kept inside the window by CSS, so a resize needs no listener.
  haloMoveFn({ x: 5000, y: -50 });
  assert.match(badge.style.left, /^min\(max\(5014px, 4px\), calc\(100vw - 52px\)\)$/);
  assert.match(badge.style.top, /^min\(max\(-36px, 4px\)/);
  // Redrawn for the next action: it starts where it was.
  haloFn({ on: true, label: 'x', mascot: ['svg', {}] });
  const again = find(page.host.root, (n) => n.className === 'm')[0];
  assert.match(again.style.left, /5014px/);
});

test('taking the halo off forgets the position, and the move without a halo does nothing', () => {
  fakePage();
  haloFn({ on: true, label: 'x', mascot: ['svg', {}] });
  haloMoveFn({ x: 10, y: 10 });
  assert.ok(globalThis.__timonHaloAt);
  haloFn({ on: false, label: '' });
  assert.equal(globalThis.__timonHaloAt, undefined);
  globalThis.__timonHaloMove = undefined;
  assert.equal(haloMoveFn({ x: 1, y: 1 }), true);
});

test('the halo respects reduced motion: its stylesheet turns the bobbing and the glide off', () => {
  const page = fakePage();
  haloFn({ on: true, label: 'x', mascot: ['svg', {}] });
  const style = find(page.host.root, (n) => n.tag === 'style')[0];
  assert.match(style.textContent, /prefers-reduced-motion:reduce\)\{\.m\{transition:none\}\.b\{animation:none\}/);
});
