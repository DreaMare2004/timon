/** The browser half of the Chrome extension's package: its pane in Settings and the home's card come and go with it. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { waitUntil } from './test-wait';

test('the pane and the home card come with the package, at the place the module gave them', async (t) => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const answers: Record<string, unknown> = {
    '/api/ui/capabilities': { edition: 'full', profile: 'local', capabilities: [], modules: [], ui: { hidden: [], home: '/' }, kernel: true, developer: { unsignedPlugins: false } },
    '/api/ui/chrome-extension/profiles': {
      profiles: [{ id: 'p1', browser: 'Chrome', name: 'Work', email: '', state: 'not_installed', adding: false, failed: null, autonomy: null }],
      install: { store: true, url: 'x' }, everywhere: { available: true, placed: false, browsers: [] },
    },
    '/api/ui/chrome-extension/tokens': { tokens: [{ id: 't1', name: 'Laptop', extension_id: 'a'.repeat(32), created_at: 1, last_seen_at: 1_700_000_000_000, revoked_at: null }] },
    '/api/ui/chrome-extension/autonomy': { enabled: false, consented_at: null },
    '/api/ui/chrome-extension/pair-requests': { requests: [] },
  };
  const undo = Object.entries({
    window, self: window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node,
    MutationObserver: window.MutationObserver, getComputedStyle: window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async (url: string) => Response.json(answers[url] ?? {}),
  }).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  t.after(() => { for (const leave of undo) leave(); });
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('./capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('./plugin-host/slots');
  const { declareLayoutSlots } = await import('./plugin-host/client-plugin-host');
  const { packageClient } = await import('./package-client-test-dom');
  const { mountBundledClients } = await import('../plugins-client/mount');
  slots.resetSlotsForTests();
  declareLayoutSlots();
  const card = () => slots.slotEntries('cockpit.widget').find((entry) => entry.key === 'connect') ?? null;
  const pane = () => slots.slotEntries('settings.section').find((entry) => entry.pluginId === 'chrome-extension') ?? null;

  const withoutIt = mountBundledClients(null);
  assert.deepEqual([card(), pane()], [null, null], 'the app alone offers neither');
  withoutIt();

  const unmount = mountBundledClients(null, [await packageClient('chrome-extension')]);
  await fetchCapabilities(true);
  const { widget } = card()!;
  assert.deepEqual([widget?.title, widget?.zone, widget?.height, widget?.minHeight, widget?.formerIds], ['Connect Chrome', 'gauche', 220, 150, ['plugin:@timon/chrome-extension:connect']]);

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const host = window.document.getElementById('root')!;
  const root = createRoot(host);
  await React.act(async () => { root.render(React.createElement(pane()!.Component)); });
  await waitUntil(React.act, () => /Laptop/.test(host.textContent ?? '') && /Work/.test(host.textContent ?? ''), 'the profiles and the tokens');
  assert.match(host.textContent ?? '', /Work \(Chrome\)/);
  assert.match(host.textContent ?? '', /Add to this profile/);
  assert.match(host.textContent ?? '', /Let my agents browse on their own/);
  await React.act(async () => root.unmount());

  unmount();
  assert.deepEqual([card(), pane()], [null, null]);
});
