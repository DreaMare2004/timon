import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BANDS, backingRatio, circleRingLayer, coreRadius, glowPulse, puffEnvelope, rgbOf, ringOnScreen, ringWaves,
} from './canvas-circle-ring';

/** A seeded draw, so the waves are the same at every run. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('the core swells by about 1.8 % of the radius and closes on itself', () => {
  const waves = ringWaves(seeded(7));
  assert.deepEqual(waves.map((w) => w.harmonic), [2, 3, 5, 7]);
  const total = waves.reduce((sum, w) => sum + w.amplitude, 0);
  assert.ok(Math.abs(total - 0.018) < 1e-9);
  for (const t of [0, 3.2, 41]) {
    assert.ok(Math.abs(coreRadius(300, waves, 0, t) - coreRadius(300, waves, 2 * Math.PI, t)) < 1e-9);
    for (let a = 0; a < 2 * Math.PI; a += 0.1) {
      const r = coreRadius(300, waves, a, t);
      assert.ok(r >= 300 * (1 - 0.018) - 1e-9 && r <= 300 * (1 + 0.018) + 1e-9);
    }
  }
  // Slow: no wave goes round faster than half a radian a second.
  assert.ok(waves.every((w) => Math.abs(w.speed) <= 0.5));
});

test('the light along the ring has three bright zones that slide with time', () => {
  const samples = Array.from({ length: 360 }, (_, i) => glowPulse((2 * Math.PI * i) / 360, 0));
  assert.ok(Math.min(...samples) >= 0.35 - 1e-9);
  assert.ok(Math.max(...samples) <= 1 + 1e-9);
  const peaks = samples.filter((v, i) => v > samples[(i + 359) % 360]! && v >= samples[(i + 1) % 360]!);
  assert.equal(peaks.length, 3);
  assert.notEqual(glowPulse(1, 0), glowPulse(1, 2));
});

test('the bands go from a wide faint glow to a thin bright core', () => {
  for (let i = 1; i < BANDS.length; i++) {
    assert.ok(BANDS[i]!.width < BANDS[i - 1]!.width);
    assert.ok(BANDS[i]!.alpha > BANDS[i - 1]!.alpha);
  }
});

test('a puff fades in and out over its life and is gone outside it', () => {
  assert.equal(puffEnvelope(0, 6), 0);
  assert.equal(puffEnvelope(-1, 6), 0);
  assert.equal(puffEnvelope(6, 6), 0);
  assert.ok(Math.abs(puffEnvelope(3, 6) - 1) < 1e-9);
  assert.ok(puffEnvelope(1, 6) < puffEnvelope(2, 6));
});

test('the backing store stays at a pixel ratio of 2 at most, and smaller on a huge box', () => {
  assert.equal(backingRatio(1200, 800, 1), 1);
  assert.equal(backingRatio(1200, 800, 3), 2);
  assert.equal(backingRatio(1200, 800, 0), 1);
  const big = backingRatio(5120, 2880, 2);
  assert.ok(big < 2 && 5120 * 2880 * big * big <= 3840 * 2160 + 1);
});

test('the ring is placed on screen with the view the SVG shows', () => {
  assert.deepEqual(ringOnScreen({ x: 10, y: -20, r: 100 }, { x: 50, y: 60, k: 2 }, 1.5), { x: 105, y: 30, r: 300 });
});

test('a computed colour gives its channels, anything else nothing', () => {
  assert.deepEqual(rgbOf('rgb(232, 121, 87)'), [232, 121, 87]);
  assert.deepEqual(rgbOf('rgba(1, 2, 3, 0.5)'), [1, 2, 3]);
  assert.equal(rgbOf(''), null);
  assert.equal(rgbOf('hsl(var(--primary))'), null);
});

test('the layer reports the ring asked for, stops at once without a context and lets go of the page', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<canvas></canvas>', { url: 'http://localhost/agents', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('window', dom.window);
  install('document', dom.window.document);
  install('getComputedStyle', dom.window.getComputedStyle.bind(dom.window));
  const frames: number[] = [];
  let next = 0;
  install('requestAnimationFrame', () => { frames.push(++next); return next; });
  install('cancelAnimationFrame', (id: number) => { frames.splice(frames.indexOf(id), 1); });
  try {
    const canvas = dom.window.document.querySelector('canvas')!;
    // jsdom has no 2D context: the layer must not throw, and paints nothing.
    canvas.getContext = (() => null) as typeof canvas.getContext;
    const removed: string[] = [];
    const remove = dom.window.document.removeEventListener.bind(dom.window.document);
    dom.window.document.removeEventListener = ((type: string, ...rest: [EventListener]) => {
      removed.push(type);
      remove(type, ...rest);
    }) as typeof dom.window.document.removeEventListener;

    const layer = circleRingLayer(canvas, { view: () => ({ x: 0, y: 0, k: 1 }) });
    assert.equal(layer.shown, null);
    layer.draw({ x: 0, y: 0, r: 200 });
    assert.deepEqual(layer.shown, { x: 0, y: 0, r: 200 });
    assert.equal(frames.length, 1, 'a shown ring asks for frames');
    layer.draw({ x: 0, y: 0, r: 0 });
    assert.equal(layer.shown, null, 'a ring of no size is no ring');
    layer.moved();
    layer.dispose();
    assert.equal(frames.length, 0, 'disposed, it asks for no frame');
    assert.ok(removed.includes('visibilitychange'));
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
});
