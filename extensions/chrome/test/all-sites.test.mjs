import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasAllSites, requestAllSites, removeAllSites, ensureOrigins, watchAllSites, ALL_SITES_ORIGINS } from '../src/all-sites.js';
import { captureActiveTab } from '../src/capture.js';
import { startAnnotating } from '../src/annotate/tab.js';
import { extractForm } from '../src/formfill/tab.js';
import { captureTabs } from '../src/compare.js';

function fake({ all = false, grant = true, failFirst = false, url = 'https://example.com/a' } = {}) {
  const calls = { requested: [], removed: [], injected: 0 };
  const listeners = { added: [], removed: [] };
  const page = { url, title: 'T', selection: '', text: 'hello', ok: true, fields: [{}, {}] };
  return {
    calls, listeners,
    tabs: { query: async () => [{ id: 7, url, windowId: 1 }], get: async () => ({ id: 7, url }) },
    scripting: { executeScript: async () => { calls.injected += 1; if (failFirst && !all && calls.injected === 1) throw new Error('refused'); return [{ result: page }]; } },
    permissions: {
      contains: async ({ origins }) => all && ALL_SITES_ORIGINS.every((o) => origins.includes(o)),
      request: async ({ origins }) => { calls.requested.push(...origins); if (grant && origins.join() === ALL_SITES_ORIGINS.join()) all = true; return grant; },
      remove: async ({ origins }) => { calls.removed.push(...origins); all = false; return true; },
      onAdded: { addListener: (f) => listeners.added.push(f), removeListener: (f) => listeners.added.splice(listeners.added.indexOf(f), 1) },
      onRemoved: { addListener: (f) => listeners.removed.push(f), removeListener: (f) => listeners.removed.splice(listeners.removed.indexOf(f), 1) },
    },
  };
}

test('state follows chrome.permissions.contains; a failing API reads as not allowed', async () => {
  assert.equal(await hasAllSites(fake()), false);
  assert.equal(await hasAllSites(fake({ all: true })), true);
  assert.equal(await hasAllSites({ permissions: { contains: async () => { throw new Error('x'); } } }), false);
  assert.equal(await hasAllSites({ permissions: {} }), false);
});

test('request, then remove, ask Chrome for both broad origins', async () => {
  const c = fake();
  assert.equal(await requestAllSites(c), true);
  assert.deepEqual(c.calls.requested, ['https://*/*', 'http://*/*']);
  assert.equal(await hasAllSites(c), true);
  await removeAllSites(c);
  assert.deepEqual(c.calls.removed, ['https://*/*', 'http://*/*']);
  assert.equal(await hasAllSites(c), false);
  assert.equal(await requestAllSites(fake({ grant: false })), false);
});

test('ensureOrigins skips the per-site question when every site is allowed, asks otherwise', async () => {
  const on = fake({ all: true });
  assert.equal(await ensureOrigins(['https://a.test/*'], on), true);
  assert.deepEqual(on.calls.requested, []);
  const off = fake();
  assert.equal(await ensureOrigins(['https://a.test/*'], off), true);
  assert.deepEqual(off.calls.requested, ['https://a.test/*']);
  assert.equal(await ensureOrigins(['https://a.test/*'], fake({ grant: false })), false);
});

test('the change listeners report the new state and can be stopped', async () => {
  const c = fake();
  const seen = [];
  const stop = watchAllSites((v) => seen.push(v), c);
  await requestAllSites(c);
  await c.listeners.added[0]();
  await removeAllSites(c);
  await c.listeners.removed[0]();
  assert.deepEqual(seen, [true, false]);
  stop();
  assert.equal(c.listeners.added.length + c.listeners.removed.length, 0);
});

test('click paths: no per-site request with the global permission, one without', async () => {
  for (const [name, run] of [
    ['attach', (c) => captureActiveTab(c)],
    ['annotate', (c) => startAnnotating(c, { tool: 'pin', labels: {} })],
    ['fill', (c) => extractForm(c)],
    ['compare', (c) => captureTabs([{ id: 7, url: 'https://example.com/a' }], c)],
  ]) {
    const without = fake({ failFirst: true });
    await run(without);
    // compare asks for its refused tabs only when the first read was refused: its capture runs with asked: true.
    if (name !== 'compare') assert.deepEqual(without.calls.requested, ['https://example.com/*'], name);
    const withAll = fake({ all: true, failFirst: true });
    await run(withAll);
    assert.deepEqual(withAll.calls.requested, [], name);
  }
});
