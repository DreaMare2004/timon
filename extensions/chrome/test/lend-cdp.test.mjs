import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCdp, IDLE_DETACH_MS } from '../src/lend/cdp.js';

function fake() {
  const calls = [];
  const timers = [];
  const api = {
    attach: async (t) => { calls.push(['attach', t.tabId]); },
    detach: async (t) => { calls.push(['detach', t.tabId]); },
    sendCommand: async (t, method, params) => {
      calls.push([method, params]);
      if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'f1' } } };
      if (method === 'Page.createIsolatedWorld') return { executionContextId: 7 };
      if (method === 'Page.captureScreenshot') return { data: 'AAAA' };
      if (method === 'Runtime.evaluate') return { result: { value: params.expression.includes('__timon_halo') ? true : { ok: 1 } } };
      return {};
    },
  };
  const cdp = createCdp({
    api, tabs: {}, now: () => 0, sleep: async () => {},
    setTimer: (fn, ms) => { const h = { fn, ms, live: true }; timers.push(h); return h; }, clearTimer: (h) => { if (h) h.live = false; },
  });
  return { cdp, calls, timers };
}

test('attached on demand, evaluated in an isolated world, detached after 30 s without a command', async () => {
  const f = fake();
  assert.equal(f.calls.length, 0, 'nothing is attached until a command arrives');
  await f.cdp.act(3, 'snapshot', {}, { label: 'x' });
  assert.deepEqual(f.calls.filter((c) => c[0] === 'attach'), [['attach', 3]]);
  const world = f.calls.find((c) => c[0] === 'Page.createIsolatedWorld');
  assert.equal(world[1].worldName, 'timon');
  assert.ok(f.calls.some((c) => c[0] === 'Runtime.evaluate' && c[1].contextId === 7));
  const idle = f.timers.filter((t) => t.live && t.ms === IDLE_DETACH_MS);
  assert.equal(idle.length, 1);
  idle[0].fn();
  await Promise.resolve();
  assert.ok(f.calls.some((c) => c[0] === 'detach' && c[1] === 3));
  assert.equal(f.cdp.isAttached(3), false);
});

test('the halo is hidden while the screenshot is taken, and back after', async () => {
  const f = fake();
  const out = await f.cdp.act(3, 'screenshot', {}, { label: 'x' });
  assert.deepEqual(out, { mime: 'image/jpeg', image_base64: 'AAAA' });
  const visible = f.calls.filter((c) => c[0] === 'Runtime.evaluate' && c[1].expression.includes('visibility'));
  const order = f.calls.map((c) => (c[0] === 'Page.captureScreenshot' ? 'shot' : c[0] === 'Runtime.evaluate' && c[1].expression.includes('"visible":false') ? 'hide' : c[0] === 'Runtime.evaluate' && c[1].expression.includes('"visible":true') ? 'show' : null)).filter(Boolean);
  assert.equal(visible.length, 2);
  assert.deepEqual(order, ['hide', 'shot', 'show']);
});

test('the page-side scripts never read a form value and run no code of the agent', async () => {
  const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/lend/page-scripts.js', import.meta.url), 'utf8'));
  assert.doesNotMatch(src, /\.value\b/);
  assert.doesNotMatch(src, /\beval\(|new Function|innerHTML/);
  const cdp = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/lend/cdp.js', import.meta.url), 'utf8'));
  assert.doesNotMatch(cdp, /args\.(code|script|expression)/);
});

test('an unknown key or action is refused', async () => {
  const f = fake();
  await assert.rejects(f.cdp.act(3, 'press', { key: 'F13' }, { label: 'x' }), (e) => e.code === 'key_not_allowed');
  await assert.rejects(f.cdp.act(3, 'evaluate', {}, { label: 'x' }), (e) => e.code === 'action_not_allowed');
});

test('only the field scripts touch a value, and they refuse sensitive fields before reading', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/lend/field-scripts.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\beval\(|new Function|innerHTML/);
  const read = src.slice(src.indexOf('export function fieldValueFn'), src.indexOf('export function restoreFieldFn'));
  assert.ok(read.indexOf('password|pass|pwd|cc-') > -1 && read.indexOf('password|pass|pwd|cc-') < read.indexOf('el.value'), 'the guard comes first');
  // The agent can only reach them through `readField`, which the executor calls for a `type` only.
  const exec = fs.readFileSync(new URL('../src/lend/executor.js', import.meta.url), 'utf8');
  assert.match(exec, /action === 'type' && !reason && deps\.journal/);
});

test('the field value is read and put back by key, in the isolated world; a vanished field is reported', async () => {
  const f = fake();
  const res = await f.cdp.readField(3, 'e1');
  assert.equal(res.found, false, 'the fake page answers nothing readable');
  const back = await f.cdp.restoreField(3, 'u1', 'old');
  assert.ok(back);
  assert.ok(f.calls.filter((c) => c[0] === 'Runtime.evaluate').every((c) => c[1].contextId === 7));
});
