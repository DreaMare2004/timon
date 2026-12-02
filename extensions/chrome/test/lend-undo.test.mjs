import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// The controller talks to chrome.*: a small fake of exactly what it uses.
function install(tabUrl) {
  const calls = [];
  const noop = { addListener() {}, removeListener() {} };
  globalThis.document = { visibilityState: 'visible' };
  globalThis.chrome = {
    runtime: { id: 'abc', getURL: (p) => p },
    i18n: { getMessage: (k) => k },
    debugger: { attach: async () => {}, detach: async () => {}, sendCommand: async (t, m, p) => { calls.push([m, p]); if (m === 'Runtime.evaluate') return { result: { value: p.expression.includes('readyState') ? 'complete' : { found: true } } }; if (m === 'Page.getFrameTree') return { frameTree: { frame: { id: 'f' } } }; if (m === 'Page.createIsolatedWorld') return { executionContextId: 1 }; return {}; }, onEvent: noop, onDetach: noop },
    tabs: { onRemoved: noop, onUpdated: noop, get: async () => ({ url: tabUrl.v }), goBack: async (id) => { calls.push(['goBack', id]); }, group: async () => 1, ungroup: async () => {} },
    tabGroups: { update: async () => {} },
    downloads: { onCreated: noop, pause: async () => {}, resume: async () => {}, cancel: async () => {} },
    notifications: { create: async () => {} },
    storage: { local: { get: async () => ({}), set: async () => {} } },
  };
  return calls;
}

let current = null;
// Ends the lend so the idle-detach timer of the CDP layer does not keep the process alive.
afterEach(async () => { await current?.end(); current = null; });

const make = async (tabUrl) => {
  const calls = install(tabUrl);
  const { createLendController } = await import('../src/lend/controller.js');
  const ctl = createLendController({ agent: 'a', api: { presence: async () => {}, result: async () => {} }, ui: { ask: async () => 'once', changed() {} } });
  current = ctl;
  await ctl.lend({ id: 5, url: 'https://a.test/1', title: 't' });
  return { ctl, calls };
};
// The journal is fed through the executor's own path: a command to a lent tab.
const run = (ctl, action, args = {}) => ctl.onCommand({ id: `c${Math.random()}`, tab: 5, action, args, deadline: Date.now() + 120_000 });

test('undo goes back one page when the tab is still where the navigation left it', async () => {
  const url = { v: 'https://a.test/1' };
  const { ctl, calls } = await make(url);
  const before = url.v;
  chrome.debugger.sendCommand = ((orig) => async (t, m, p) => { if (m === 'Page.navigate') url.v = p.url; return orig(t, m, p); })(chrome.debugger.sendCommand);
  await run(ctl, 'navigate', { url: 'https://a.test/2' });
  assert.equal(ctl.journal().length, 1);
  const res = await ctl.undoLast();
  assert.equal(res.ok, true);
  assert.ok(calls.some((c) => c[0] === 'goBack' && c[1] === 5));
  assert.equal(ctl.undoPlan(), null, 'a step is undone once');
  assert.equal(ctl.journal().at(-1).action, 'undo');
  assert.equal(before, 'https://a.test/1');
});

test('undo is refused, with a reason, when the person or the page moved the tab since', async () => {
  const url = { v: 'https://a.test/1' };
  const { ctl, calls } = await make(url);
  chrome.debugger.sendCommand = ((orig) => async (t, m, p) => { if (m === 'Page.navigate') url.v = p.url; return orig(t, m, p); })(chrome.debugger.sendCommand);
  await run(ctl, 'navigate', { url: 'https://a.test/2' });
  url.v = 'https://a.test/other';
  const res = await ctl.undoLast();
  assert.deepEqual([res.ok, res.reason], [false, 'moved']);
  assert.equal(calls.some((c) => c[0] === 'goBack'), false);
});

test('undo explains what cannot be undone: nothing, a key press', async () => {
  const url = { v: 'https://a.test/1' };
  const { ctl } = await make(url);
  assert.equal((await ctl.undoLast()).reason, 'nothing');
  await run(ctl, 'press', { key: 'Enter' });
  assert.equal((await ctl.undoLast()).reason, 'press');
});

test('stopAll takes every tab back and keeps the journal for the report; forget empties it', async () => {
  const url = { v: 'https://a.test/1' };
  const { ctl } = await make(url);
  await run(ctl, 'press', { key: 'Enter' });
  await ctl.stopAll();
  assert.deepEqual(ctl.ids(), []);
  assert.equal(ctl.journal().length, 1);
  ctl.forget();
  assert.equal(ctl.journal().length, 0);
});

test('a tab lent in the background is a copy that is not active; taking over pauses the agent until it resumes', async () => {
  const url = { v: 'https://a.test/1' };
  const calls = install(url);
  const updates = [];
  const results = [];
  chrome.tabs.create = async (o) => { calls.push(['create', o]); return { id: 9, url: o.url }; };
  chrome.tabs.update = async (id, o) => { updates.push([id, o]); return { id, windowId: 3 }; };
  chrome.windows = { update: async (id, o) => { updates.push(['win', id, o]); } };
  const { createLendController } = await import('../src/lend/controller.js');
  const seen = [];
  const ctl = createLendController({ agent: 'a', api: { presence: async () => {}, result: async (b) => { results.push(b); } }, ui: { ask: async () => 'once', changed() {}, activity: (c) => seen.push(c.id) } });
  current = ctl;
  const copy = await ctl.lendBackground({ id: 5, url: 'https://a.test/1', title: 't', windowId: 3, index: 2 });
  assert.equal(copy.id, 9);
  assert.deepEqual(calls.find((c) => c[0] === 'create')[1], { url: 'https://a.test/1', active: false, windowId: 3, index: 3 });
  assert.ok(ctl.ids().includes(9) && ctl.isBackground(9) && !ctl.ids().includes(5));
  await ctl.takeOver(9);
  assert.deepEqual(updates, [[9, { active: true }], ['win', 3, { focused: true }]]);
  assert.equal(ctl.isPaused(9), true);
  const before = calls.length;
  await ctl.onCommand({ id: 'p1', tab: 9, action: 'snapshot', args: {}, deadline: Date.now() + 600_000 });
  assert.equal(results[0].error, 'paused');
  assert.equal(calls.length, before, 'nothing touched the page while paused');
  assert.deepEqual(seen, ['p1']);
  ctl.resume(9);
  assert.equal(ctl.isPaused(9), false);
  await ctl.revoke(9);
  assert.equal(ctl.isBackground(9), false);
});
