import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSampler, nextGap, FAST_GAP_MS, SLOW_GAP_MS, MAX_FAILURES, MAX_FRAME_CHARS, IDLE_STOP_MS, MAX_SESSION_MS, CAPTURE_TIMEOUT_MS } from '../src/lend/live.js';

// A fake clock: timers fire in order when the clock advances.
function harness(over = {}) {
  const clock = { t: 1_000_000 };
  let timers = [];
  let seq = 0;
  const frames = [];
  const stops = [];
  const state = { live: true, visible: true, captures: 0, next: () => `f${state.captures}` };
  const sampler = createSampler({
    capture: async () => { state.captures += 1; return state.next(); },
    isLive: () => state.live,
    canCapture: () => state.visible,
    onFrame: (d) => frames.push(d),
    onStop: (r) => stops.push(r),
    now: () => clock.t,
    setTimer: (fn, ms) => { const h = { id: ++seq, fn, at: clock.t + ms }; timers.push(h); return h; },
    clearTimer: (h) => { timers = timers.filter((x) => x !== h); },
    ...over,
  });
  async function advance(ms) {
    const end = clock.t + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const due = timers[0];
      if (!due || due.at > end) break;
      timers.shift();
      clock.t = Math.max(clock.t, due.at);
      due.fn();
      await new Promise((r) => setImmediate(r));
    }
    clock.t = end;
  }
  return { sampler, state, frames, stops, advance, clock, timers: () => timers };
}

test('the gap grows when the page is still and is capped', () => {
  assert.equal(nextGap(0), FAST_GAP_MS);
  assert.ok(nextGap(2) > nextGap(1));
  assert.equal(nextGap(50), SLOW_GAP_MS);
});

test('a moving page is sampled at most about twice a second', async () => {
  const h = harness();
  h.sampler.start();
  await h.advance(10_000);
  assert.ok(h.state.captures <= 21, `${h.state.captures} captures in 10 s`);
  assert.ok(h.frames.length >= 15);
});

test('identical frames are not shown again and the rate drops', async () => {
  const h = harness();
  h.state.next = () => 'same';
  h.sampler.start();
  await h.advance(30_000);
  assert.equal(h.frames.length, 1);
  assert.ok(h.state.captures < 14, `${h.state.captures}`);
});

test('an action wakes the rate up again', async () => {
  const h = harness();
  h.state.next = () => 'same';
  h.sampler.start();
  await h.advance(20_000);
  const before = h.state.captures;
  h.state.next = () => 'changed';
  h.sampler.poke();
  await h.advance(FAST_GAP_MS + 50);
  assert.ok(h.state.captures > before);
  assert.equal(h.frames.at(-1), 'changed');
});

test('nothing is captured while the panel is hidden', async () => {
  const h = harness();
  h.state.visible = false;
  h.sampler.start();
  await h.advance(20_000);
  assert.equal(h.state.captures, 0);
  h.state.visible = true;
  await h.advance(SLOW_GAP_MS + 100);
  assert.ok(h.state.captures > 0);
});

test('it stops when the tab is no longer lent, and captures nothing after', async () => {
  const h = harness();
  h.sampler.start();
  await h.advance(1_000);
  h.state.live = false;
  const n = h.state.captures;
  await h.advance(5_000);
  assert.deepEqual(h.stops, ['ended']);
  assert.equal(h.state.captures, n);
  assert.equal(h.sampler.isRunning(), false);
});

test('repeated failures stop it; a good frame resets the count', async () => {
  const h = harness();
  let bad = true;
  h.state.next = () => (bad ? null : `g${h.state.captures}`);
  h.sampler.start();
  await h.advance(60_000);
  assert.deepEqual(h.stops, ['failed']);
  assert.equal(h.state.captures, MAX_FAILURES);

  const h2 = harness();
  let n = 0;
  h2.state.next = () => (++n % 3 === 0 ? `ok${n}` : null);
  h2.sampler.start();
  await h2.advance(60_000);
  assert.deepEqual(h2.stops, []);
});

test('a frame that is too big is dropped, and a capture that never answers is given up', async () => {
  const big = harness();
  big.state.next = () => 'x'.repeat(MAX_FRAME_CHARS + 1);
  big.sampler.start();
  await big.advance(30_000);
  assert.equal(big.frames.length, 0);
  assert.deepEqual(big.stops, ['failed']);

  const hung = harness({ capture: () => new Promise(() => {}) });
  hung.sampler.start();
  await hung.advance(CAPTURE_TIMEOUT_MS * (MAX_FAILURES + 2) + 20_000);
  assert.deepEqual(hung.stops, ['failed']);
});

test('no action for two minutes pauses it, and the next action wakes it', async () => {
  const h = harness();
  h.sampler.start();
  await h.advance(IDLE_STOP_MS + 5_000);
  assert.deepEqual(h.stops, ['idle']);
  const n = h.state.captures;
  await h.advance(10_000);
  assert.equal(h.state.captures, n);
  h.sampler.poke();
  assert.equal(h.sampler.isRunning(), true);
  await h.advance(1_000);
  assert.ok(h.state.captures > n);
});

test('one session is capped, and a stop by the person is not woken by an action', async () => {
  const h = harness();
  h.sampler.start();
  for (let i = 0; i < 25 && h.sampler.isRunning(); i += 1) { h.sampler.poke(); await h.advance(60_000); }
  assert.deepEqual(h.stops, ['limit']);
  assert.ok(MAX_SESSION_MS >= 60_000);
  h.sampler.poke();
  assert.equal(h.sampler.isRunning(), false);

  const g = harness();
  g.sampler.start();
  g.sampler.stop();
  g.sampler.poke();
  assert.equal(g.sampler.isRunning(), false);
});

test('captures never overlap', async () => {
  let running = 0;
  let peak = 0;
  const h = harness({ capture: async () => { running += 1; peak = Math.max(peak, running); await new Promise((r) => setImmediate(r)); running -= 1; return `f${Math.random()}`; } });
  h.sampler.start();
  for (let i = 0; i < 20; i += 1) { h.sampler.poke(); await h.advance(100); }
  assert.equal(peak, 1);
});
