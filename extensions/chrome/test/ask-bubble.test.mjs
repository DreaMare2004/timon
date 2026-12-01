// The bubble's permission story: registered per site on request, served only to those sites, nothing else trusted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bubbleOrigin, enableSite, disableSite, BUBBLE_SCRIPTS } from '../src/ask/sites.js';
import { loadBubbleSites, loadBubbleSettings, saveBubbleSettings, loadPending, savePending, PENDING_KEY } from '../src/ask/store.js';
import { parseAsk, registerBubbleBridge } from '../src/ask/bridge.js';

function fakeChrome({ grant = true, tabs = [] } = {}) {
  const local = {};
  const session = {};
  const calls = { registered: [], unregistered: [], removedPerms: [], requested: [], injected: [], opened: [] };
  const area = (bag) => ({
    get: async (key) => (typeof key === 'string' ? (key in bag ? { [key]: bag[key] } : {}) : { ...bag }),
    set: async (o) => { Object.assign(bag, o); },
    remove: async (k) => { delete bag[k]; },
  });
  const listeners = { message: [], connect: [] };
  return {
    calls, local, session, listeners,
    runtime: { id: 'self', onMessage: { addListener: (f) => listeners.message.push(f) }, onConnect: { addListener: (f) => listeners.connect.push(f) } },
    storage: { local: area(local), session: area(session) },
    permissions: { request: async (r) => { calls.requested.push(r); return grant; }, remove: async (r) => { calls.removedPerms.push(r); return true; } },
    scripting: {
      registerContentScripts: async (s) => { calls.registered.push(...s); },
      updateContentScripts: async (s) => { calls.registered.push(...s); },
      unregisterContentScripts: async (f) => { calls.unregistered.push(f); },
      executeScript: async (o) => { calls.injected.push(o); },
    },
    tabs: { query: async () => tabs },
    sidePanel: { open: async (o) => { calls.opened.push(o); } },
    i18n: { getMessage: (k) => `<${k}>` },
  };
}

test('only http(s) sites can have the bubble', () => {
  assert.equal(bubbleOrigin('https://example.com/a?b=1'), 'https://example.com');
  // A match pattern has no port: the site is scheme + host.
  assert.equal(bubbleOrigin('http://localhost:5173/app'), 'http://localhost');
  for (const url of ['chrome://settings', 'file:///etc/hosts', 'about:blank', 'https://chromewebstore.google.com/detail/x', undefined]) assert.equal(bubbleOrigin(url), null, String(url));
});

test('turning the bubble on asks Chrome for that one site, registers the script for it alone and injects it in the open tabs', async () => {
  const c = fakeChrome({ tabs: [{ id: 7 }] });
  assert.deepEqual(await enableSite('https://example.com', c), { ok: true });
  assert.deepEqual(c.calls.requested, [{ origins: ['https://example.com/*'] }]);
  assert.equal(c.calls.registered.length, 1);
  assert.deepEqual(c.calls.registered[0].matches, ['https://example.com/*']);
  assert.deepEqual(c.calls.registered[0].js, BUBBLE_SCRIPTS);
  assert.equal(c.calls.registered[0].allFrames, false);
  assert.deepEqual(c.calls.injected, [{ target: { tabId: 7 }, files: BUBBLE_SCRIPTS }]);
  assert.deepEqual(await loadBubbleSites(c), ['https://example.com']);
});

test('a refused permission, or a page that cannot have the bubble, registers nothing', async () => {
  const c = fakeChrome({ grant: false });
  assert.deepEqual(await enableSite('https://example.com', c), { ok: false, reason: 'denied' });
  assert.deepEqual(await enableSite('chrome://settings', c), { ok: false, reason: 'forbidden' });
  assert.equal(c.calls.registered.length, 0);
  assert.deepEqual(await loadBubbleSites(c), []);
});

test('turning it off unregisters the script, gives the permission back and forgets the site', async () => {
  const c = fakeChrome();
  await enableSite('https://example.com', c);
  await disableSite('https://example.com', c);
  assert.deepEqual(c.calls.unregistered, [{ ids: ['timon-bubble:https://example.com'] }]);
  assert.deepEqual(c.calls.removedPerms, [{ origins: ['https://example.com/*'] }]);
  assert.deepEqual(await loadBubbleSites(c), []);
});

test('text fields are off until the person turns them on', async () => {
  const c = fakeChrome();
  assert.deepEqual(await loadBubbleSettings(c), { inputs: false });
  await saveBubbleSettings({ inputs: true }, c);
  assert.deepEqual(await loadBubbleSettings(c), { inputs: true });
  await saveBubbleSettings({ inputs: 'yes' }, c);
  assert.deepEqual(await loadBubbleSettings(c), { inputs: false }, 'only a real true counts');
});

test('a request waiting for the panel goes stale after ten minutes', async () => {
  const c = fakeChrome();
  const at = Date.now();
  await savePending({ kind: 'selection', text: 'x', at }, c);
  assert.equal((await loadPending(c, at + 60_000)).text, 'x');
  assert.equal(await loadPending(c, at + 11 * 60_000), null);
  assert.ok(PENDING_KEY);
});

test('what a bubble may send is checked field by field', () => {
  const ok = { agent: 'ada', action: 'explain', free: '', text: 'some text', url: 'https://e.com', title: 'T' };
  assert.deepEqual(parseAsk(ok), ok);
  for (const bad of [null, 'x', { ...ok, agent: '' }, { ...ok, agent: 'a'.repeat(129) }, { ...ok, action: 'delete' }, { ...ok, text: '  ' }, { ...ok, text: 'x'.repeat(20_001) }, { ...ok, free: 3 }, { ...ok, agent: 7 }]) {
    assert.equal(parseAsk(bad), null, JSON.stringify(bad)?.slice(0, 40));
  }
});

async function send(c, message, sender) {
  return new Promise((resolve) => {
    const handled = c.listeners.message.some((f) => f(message, sender, resolve) === true);
    if (!handled) resolve('unhandled');
  });
}

test('the bridge answers only a tab of a site the bubble is on for', async () => {
  const c = fakeChrome();
  registerBubbleBridge(c);
  await enableSite('https://example.com', c);
  const good = { id: 'self', url: 'https://example.com/page', tab: { id: 3 } };
  assert.deepEqual(await send(c, { type: 'bubble-config' }, good), { enabled: true, inputs: false, appearance: { mode: 'timon' } });
  // Another site, another extension, no tab (an extension page), a page with the right host on another scheme.
  assert.deepEqual(await send(c, { type: 'bubble-config' }, { ...good, url: 'https://evil.example/' }), { enabled: false });
  assert.deepEqual(await send(c, { type: 'bubble-config' }, { ...good, id: 'other' }), { enabled: false });
  assert.deepEqual(await send(c, { type: 'bubble-config' }, { id: 'self', url: good.url }), { enabled: false });
  assert.deepEqual(await send(c, { type: 'bubble-config' }, { ...good, url: 'http://example.com/' }), { enabled: false });
  // The agents list is the daemon's, behind the token: an untrusted sender gets nothing, a trusted one without a pairing too.
  assert.deepEqual(await send(c, { type: 'bubble-agents' }, { ...good, url: 'https://evil.example/' }), { enabled: false });
  // Messages of other kinds are not the bridge's.
  assert.equal(await send(c, { type: 'get-connection' }, good), 'unhandled');
});

test('opening a conversation in the panel needs a pairing and a real mission id, and leaves a request for the panel', async () => {
  const c = fakeChrome();
  globalThis.chrome = c; // config.js reads the pairing from the global
  try {
    registerBubbleBridge(c);
    await enableSite('https://example.com', c);
    const sender = { id: 'self', url: 'https://example.com/', tab: { id: 3 } };
    const mission = '00000000-0000-4000-8000-000000000000';
    // Not paired: refused before anything is touched.
    assert.deepEqual(await send(c, { type: 'bubble-open', agent: 'ada', mission }, sender), { ok: false, reason: 'unauthorized' });
    assert.equal(c.calls.opened.length, 0);
    c.local['timon.connection'] = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
    assert.deepEqual(await send(c, { type: 'bubble-open', agent: 'ada', mission: '../../etc' }, sender), { ok: false });
    assert.equal(c.calls.opened.length, 0);
    assert.deepEqual(await send(c, { type: 'bubble-open', agent: 'ada', mission }, sender), { ok: true });
    assert.deepEqual(c.calls.opened, [{ tabId: 3 }]);
    assert.deepEqual({ ...c.session[PENDING_KEY], at: 0 }, { kind: 'open', agent: 'ada', mission, at: 0 });
  } finally {
    delete globalThis.chrome;
  }
});
