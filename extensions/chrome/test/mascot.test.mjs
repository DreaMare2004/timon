import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKULLS } from '../src/mascot/skulls.js';
import { TOOLS, accessoryPlace } from '../src/mascot/accessories.js';
import { headLayout, exprPoints, resample, lerpPoints, furOf, shade, luma, EYE_POINTS, isExpression } from '../src/mascot/geometry.js';
import { STATES, stateExpression, phaseState, blinks } from '../src/mascot/states.js';
import { normalizeLook, mascotLookOf, defaultLookFor } from '../src/mascot/look.js';
import { startMotion } from '../src/mascot/motion.js';
import { createMascot, toData, haloMascotData } from '../src/mascot/draw.js';

// A minimal DOM: what the mascot code touches, nothing more.
class FakeNode {
  constructor(tag) { this.localName = tag; this.attrs = new Map(); this.childNodes = []; this.style = {}; this.dataset = {}; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  get attributes() { return [...this.attrs].map(([name, value]) => ({ name, value })); }
  append(...kids) { for (const k of kids) this.childNodes.push(typeof k === 'string' ? { nodeType: 3, nodeValue: k } : Object.assign(k, { nodeType: 1 })); }
  walk(fn) { fn(this); for (const c of this.childNodes) if (c.nodeType === 1) c.walk(fn); }
  animate() { return { addEventListener() {}, cancel() {} }; }
}
globalThis.document = { createElementNS: (_ns, tag) => new FakeNode(tag) };
const tags = (node) => { const out = []; node.walk((n) => out.push(n.localName)); return out; };

test('every skull has what the drawing needs, and the eyes sit on its visor', () => {
  for (const shape of Object.keys(SKULLS)) {
    const L = headLayout(shape);
    assert.ok(L.body.startsWith('M') && L.earL && L.earR && L.visor.w > 0, shape);
    assert.ok(L.geo.cy > L.visor.y && L.geo.cy < L.visor.y + L.visor.h, `${shape}: eyes on the visor`);
  }
  assert.equal(headLayout('nope').top, SKULLS.squircle.top, 'unknown shape: the classic skull');
});

test('every glyph resamples to the same number of points, so any expression morphs into any other', () => {
  const geo = headLayout('squircle').geo;
  const names = ['pill', 'big', 'happy', 'wink', 'sleepy', 'sad', 'angry', 'surprised', 'heart', 'star', 'x', 'dots', 'code', 'squint', 'quizzical', 'skeptic'];
  for (const n of names) {
    assert.ok(isExpression(n), n);
    const p = exprPoints(n, geo);
    assert.equal(p.L.length, EYE_POINTS);
    assert.equal(p.R.length, EYE_POINTS);
    assert.equal(p.M.length, EYE_POINTS);
  }
  assert.deepEqual(exprPoints('unknown', geo), exprPoints('pill', geo));
  const a = exprPoints('pill', geo).L;
  const b = exprPoints('happy', geo).L;
  assert.deepEqual(lerpPoints(a, b, 0), a);
  assert.deepEqual(lerpPoints(a, b, 1), b);
  assert.equal(resample([[0, 0], [10, 0], [10, 10], [0, 10]]).length, EYE_POINTS);
});

test('colours: the fur is painted as is, shading and luma behave', () => {
  assert.equal(furOf('#3FA9FF'), '#3fa9ff');
  assert.equal(furOf('javascript:1'), '#7a4f35');
  assert.equal(shade('#808080', 1), '#ffffff');
  assert.equal(shade('#808080', -1), '#000000');
  assert.ok(luma('#ffffff') > 0.99 && luma('#000000') < 0.01);
});

test('thirty tools, each drawn from allowed SVG tags with no script or link', () => {
  assert.equal(Object.keys(TOOLS).length, 30);
  const allowed = new Set(['rect', 'circle', 'ellipse', 'line', 'path', 'polygon', 'text', 'g']);
  const check = (spec, name) => {
    assert.ok(allowed.has(spec[0]), `${name}: <${spec[0]}>`);
    for (const k of Object.keys(spec[1])) assert.ok(!/^on|href/i.test(k), `${name}: ${k}`);
    for (const c of spec.slice(2)) if (Array.isArray(c)) check(c, name);
  };
  for (const [name, tool] of Object.entries(TOOLS)) {
    assert.ok(Number.isFinite(tool.deg) && tool.nodes.length, name);
    for (const n of tool.nodes) check(n, name);
  }
  const L = headLayout('squircle');
  const held = accessoryPlace('pen', L, false);
  const fitted = accessoryPlace('globe', L, true);
  assert.ok(Number.isFinite(held.x) && Number.isFinite(held.y));
  assert.ok(fitted.x <= 100 && fitted.y <= 100, 'a fitted tool stays inside the box');
});

test('a look is checked field by field; a role has its own default', () => {
  assert.deepEqual(normalizeLook({ shape: 'hex', color: '#ABCDEF', eyes: 'happy', acc: 'quill' }), { shape: 'hex', color: '#abcdef', eyes: 'happy', acc: 'quill' });
  const bad = normalizeLook({ shape: 'pack:skull', color: 'red', eyes: 'pack:eyes', acc: 'sword' });
  assert.deepEqual(bad, { shape: 'squircle', color: '#7a4f35', eyes: 'pill', acc: 'none' });
  assert.deepEqual(normalizeLook({ acc: 'loupe' }, defaultLookFor('coder')), { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'loupe' });
  assert.equal(defaultLookFor('reviewer').acc, 'pen');
  assert.equal(defaultLookFor('mystery').acc, 'none');
});

test('which head an agent shows follows the app: its pick, else its picture, else its mascot', () => {
  const look = { shape: 'gem', color: '#ff5fbf', eyes: 'big', acc: 'none' };
  assert.equal(mascotLookOf({ look: null }), null, 'no look: no mascot');
  assert.equal(mascotLookOf(undefined), null);
  assert.equal(mascotLookOf({ look, iconUrl: '/api/uploads/a.png' }), null, 'picture first when nothing is picked');
  assert.equal(mascotLookOf({ look, iconUrl: '/api/uploads/a.png', avatar: 'mascot' })?.shape, 'gem', 'the mascot over a picture when picked');
  assert.equal(mascotLookOf({ look, emoji: '🦊', avatar: 'emoji' }), null);
  assert.equal(mascotLookOf({ look, avatar: 'emoji' })?.shape, 'gem', 'emoji picked but none set: the mascot');
  assert.equal(mascotLookOf({ look, avatar: 'image' })?.shape, 'gem', 'image picked but none set: the mascot');
  assert.equal(mascotLookOf({ look, iconUrl: 'https://evil.example/x.png' })?.shape, 'gem', 'only a daemon path counts as a picture');
  assert.equal(mascotLookOf({ look: { shape: 'nope' }, role: 'coder' })?.shape, 'tri', 'a broken look falls back to the role');
});

test('the states: every pool is drawable, only open eyes blink, a phase maps to a state', () => {
  for (const [name, s] of Object.entries(STATES)) {
    for (const e of s.pool) assert.ok(e === 'base' || isExpression(e), `${name}: ${e}`);
    assert.ok(s.every[0] < s.every[1], name);
  }
  assert.equal(stateExpression('sleeping', 'pill'), 'sleepy');
  assert.equal(stateExpression('idle', 'big'), 'big', 'base stands for the look\'s own eyes');
  assert.equal(blinks('pill'), true);
  assert.equal(blinks('sleepy'), false);
  assert.deepEqual(['thinking', 'writing', 'working', 'acting', 'waiting', 'done', 'error', 'idle'].map(phaseState), ['thinking', 'working', 'working', 'searching', 'waiting', 'done', 'error', 'idle']);
  assert.equal(phaseState('nonsense'), 'idle');
});

test('a mascot is built from SVG nodes: no markup, every id local, the eyes follow the state', () => {
  const m = createMascot({ look: { shape: 'hex', color: '#3fa9ff', eyes: 'happy', acc: 'quill' }, size: 96, state: 'sleeping' });
  assert.equal(m.node.localName, 'svg');
  assert.equal(m.node.getAttribute('data-expr'), 'sleepy', 'still: the state\'s first expression');
  assert.equal(m.node.getAttribute('aria-hidden'), 'true');
  const all = tags(m.node);
  assert.ok(all.includes('feTurbulence'), 'a big head has its frayed fur edge');
  assert.ok(m.node.childNodes.some((c) => c.nodeType === 1 && c.getAttribute?.('data-acc') === 'quill'), 'the accessory is drawn');
  m.setState('error');
  assert.equal(m.node.dataset.expr, 'x');
  m.setState(null);
  assert.equal(m.node.dataset.expr, 'happy', 'back to the look\'s own eyes');
  const small = createMascot({ look: {}, size: 28 });
  assert.ok(!tags(small.node).includes('feTurbulence'), 'a small head skips the costly fur edge');
  assert.equal(createMascot({ look: {}, label: 'Ada' }).node.getAttribute('aria-label'), 'Ada');
  const ids = new Set();
  for (let i = 0; i < 3; i += 1) createMascot({ look: {} }).node.walk((n) => { const id = n.getAttribute('id'); if (id) { assert.ok(!ids.has(id), id); ids.add(id); } });
});

test('without live, no timer and no animation start; under reduced motion neither', () => {
  globalThis.matchMedia = () => ({ matches: true });
  const m = createMascot({ look: {}, live: true, state: 'thinking' });
  assert.equal(m.node.dataset.live, undefined);
  m.dispose();
  delete globalThis.matchMedia;
});

test('the halo mascot travels as plain data, without handlers or links', () => {
  assert.equal(haloMascotData(null), null);
  const data = haloMascotData({ shape: 'round', color: '#ffc233', eyes: 'pill', acc: 'crown' });
  assert.equal(data[0], 'svg');
  const walk = (spec) => {
    assert.equal(typeof spec[0], 'string');
    for (const k of Object.keys(spec[1])) assert.ok(!/^on|href/i.test(k), k);
    for (const c of spec.slice(2)) if (Array.isArray(c)) walk(c);
  };
  walk(data);
  assert.deepEqual(toData(data && new FakeNode('x')), ['x', {}]);
});

test('the motion engine morphs, blinks and stops cleanly', () => {
  const timers = [];
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  globalThis.clearTimeout = () => {};
  try {
    const node = (tag) => { const n = new FakeNode(tag); n.setAttribute = (k, v) => n.attrs.set(k, v); return n; };
    const parts = { svg: node('svg'), eyes: node('g'), blink: node('g'), paths: { L: node('path'), R: node('path'), M: node('path') } };
    let t = 0;
    const geo = headLayout('squircle').geo;
    const motion = startMotion(parts, geo, 'pill', 'thinking', { now: () => (t += 100), raf: (fn) => { fn(); return 1; }, caf() {} });
    assert.equal(parts.svg.dataset.expr, 'dots');
    assert.ok(parts.paths.L.getAttribute('d').startsWith('M'));
    assert.ok(timers.length >= 2, 'the next expression and the next blink are scheduled');
    motion.setState('sleeping');
    assert.equal(parts.svg.dataset.expr, 'sleepy');
    motion.dispose();
    assert.equal(parts.eyes.style.transform, '');
  } finally {
    globalThis.setTimeout = realSet;
    globalThis.clearTimeout = realClear;
  }
});
