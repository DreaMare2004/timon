import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkInBrowser } from '../src/watch/browser-check.js';
import { runWatchTick, notificationText, ALERT_MAX_AGE_MS } from '../src/watch/runner.js';

const translate = (key, ...subs) => `${key}(${subs.join('|')})`;

function fakeChrome({ granted = true, result = { found: true, text: 'hello' }, throws = false } = {}) {
  const calls = [];
  const listeners = new Set();
  return {
    calls,
    permissions: { contains: async (q) => { calls.push(['contains', q.origins[0]]); return granted; } },
    tabs: {
      create: async (o) => { calls.push(['create', o.url, o.active]); return { id: 7 }; },
      get: async () => ({ status: 'complete' }),
      remove: async (id) => { calls.push(['remove', id]); },
      onUpdated: { addListener: (l) => listeners.add(l), removeListener: (l) => listeners.delete(l) },
    },
    scripting: { executeScript: async (o) => { calls.push(['script', o.target.tabId, o.args[0]]); if (throws) throw new Error('no'); return [{ result }]; } },
    notifications: { create: async (id, o) => { calls.push(['notify', id, o.title, o.message]); } },
    runtime: { getURL: (p) => `chrome-extension://x/${p}` },
  };
}
const watch = { id: 'w1', url: 'https://shop.example/a?b=1', target: 'element', selector: '#p', mode: 'browser', due: true, paused: false, condition: 'below', value: '100', name: 'Shoes', last_excerpt: '89 €' };

test('a background check opens an inactive tab, reads it and always closes it', async () => {
  const c = fakeChrome();
  assert.deepEqual(await checkInBrowser(watch, c, { settleMs: 0 }), { text: 'hello' });
  assert.deepEqual(c.calls.map((x) => x[0]), ['contains', 'create', 'script', 'remove']);
  assert.deepEqual(c.calls.find((x) => x[0] === 'contains'), ['contains', 'https://shop.example/*']);
  assert.equal(c.calls.find((x) => x[0] === 'create')[2], false);
});

test('a missing permission, a missing element or a failing page are named, and the tab still closes', async () => {
  assert.deepEqual(await checkInBrowser(watch, fakeChrome({ granted: false }), { settleMs: 0 }), { error: 'fetch_failed' });
  const gone = fakeChrome({ result: { found: false, text: '' } });
  assert.deepEqual(await checkInBrowser(watch, gone, { settleMs: 0 }), { error: 'element_not_found' });
  assert.ok(gone.calls.some((x) => x[0] === 'remove'));
  const broken = fakeChrome({ throws: true });
  assert.deepEqual(await checkInBrowser(watch, broken, { settleMs: 0 }), { error: 'fetch_failed' });
  assert.ok(broken.calls.some((x) => x[0] === 'remove'));
  assert.deepEqual(await checkInBrowser({ ...watch, url: 'not a url' }, fakeChrome(), { settleMs: 0 }), { error: 'fetch_failed' });
});

test('the notification says the condition in the language of the person', () => {
  assert.deepEqual(notificationText(watch, translate), ['watchNotifTitle(Shoes)', 'watchNotif_below(89 €|100)']);
});

function daemon(watches) {
  const calls = [];
  return {
    calls,
    listWatches: async () => watches,
    ackWatch: async (_c, id, seq) => { calls.push(['ack', id, seq]); },
    postWatchReading: async (_c, id, body) => { calls.push(['reading', id, body]); },
  };
}

test('a tick shows each pending alert once, acknowledges it, and reads the due browser watches', async () => {
  const now = 1_000_000;
  const api = daemon([
    { ...watch, due: false, alert: { seq: 2, pending: true, at: now - 1000 } },
    { ...watch, id: 'w2', alert: { seq: 0, pending: false, at: null } },
    { ...watch, id: 'w3', mode: 'daemon', alert: { seq: 0, pending: false, at: null } },
    { ...watch, id: 'w4', paused: true, alert: { seq: 0, pending: false, at: null } },
  ]);
  const c = fakeChrome();
  await runWatchTick({ conn: {}, api, browser: c, translate, now, check: async (w) => ({ text: `read ${w.id}` }) });
  assert.deepEqual(c.calls.filter((x) => x[0] === 'notify').map((x) => x[1]), ['timon-watch-w1-2']);
  assert.deepEqual(api.calls, [['ack', 'w1', 2], ['reading', 'w2', { text: 'read w2' }]]);
});

test('an old alert is acknowledged without a notification; an error is posted as such; the tick never throws', async () => {
  const now = 10 * ALERT_MAX_AGE_MS;
  const api = daemon([{ ...watch, alert: { seq: 1, pending: true, at: now - ALERT_MAX_AGE_MS - 1 } }]);
  const c = fakeChrome();
  await runWatchTick({ conn: {}, api, browser: c, translate, now, check: async () => ({ error: 'element_not_found' }) });
  assert.equal(c.calls.filter((x) => x[0] === 'notify').length, 0);
  assert.deepEqual(api.calls, [['ack', 'w1', 1], ['reading', 'w1', { error: 'element_not_found' }]]);
  await runWatchTick({ conn: {}, api: { listWatches: async () => { throw new Error('away'); } }, browser: c, translate });
});

test('at most two pages are opened per tick', async () => {
  const api = daemon(['a', 'b', 'c'].map((id) => ({ ...watch, id, alert: { seq: 0, pending: false, at: null } })));
  await runWatchTick({ conn: {}, api, browser: fakeChrome(), translate, check: async () => ({ text: 'x' }) });
  assert.equal(api.calls.filter((x) => x[0] === 'reading').length, 2);
});
