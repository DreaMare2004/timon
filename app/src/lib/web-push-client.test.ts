import assert from 'node:assert/strict';
import test from 'node:test';
import { waitUntil } from './test-wait';

/**
 * The switch of the `web-push` package: this device's opt-in, ahead of the
 * other notification settings, and gone with the package or its hidden zone.
 */
test('the switch leads the notification settings under the key the archive page paints, and leaves with the package', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MutationObserver'] as const) {
    install(key, key === 'self' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  let hidden: string[] = [];
  install('fetch', async (input: string) => (String(input).includes('/capabilities')
    ? Response.json({ modules: [], ui: { hidden } })
    : Response.json({ enabled: false, public_key: null })));
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { declareSlot, register, slotEntries, slotKind } = await import('./plugin-host/slots');
  const { fetchCapabilities } = await import('./capabilities');
  const { Slot } = await import('./plugin-host/render');
  const { packageClient } = await import('./package-client-test-dom');
  const client = await packageClient('web-push');

  if (slotKind('settings.notifications') === null) declareSlot('settings.notifications', 'list');
  register({ slot: 'settings.notifications', key: 'sounds', pluginId: 'other' }, () => null);
  const undo: Array<() => void> = [];
  client.apply({
    register: (o: { slot: string; key?: string; order?: number }, C: React.ComponentType) => register({ ...o, pluginId: 'web-push' }, C),
    onDispose: (off: () => void) => { undo.push(off); },
  } as never);
  const keys = () => slotEntries('settings.notifications').map((entry) => entry.key);
  assert.deepEqual(keys(), ['push', 'sounds']);

  const root = createRoot(document.getElementById('root')!);
  await React.act(async () => { root.render(React.createElement(Slot, { name: 'settings.notifications' })); });
  await waitUntil(React.act, () => (document.body.textContent ?? '').includes('Push is unavailable here'), 'a browser without push to be told so');

  hidden = ['settings.push'];
  await React.act(async () => { await fetchCapabilities(true); });
  assert.deepEqual(keys(), ['sounds'], 'hidden with its zone');
  hidden = [];
  await React.act(async () => { await fetchCapabilities(true); });
  assert.deepEqual(keys(), ['push', 'sounds']);

  await React.act(async () => { for (const off of undo) off(); });
  assert.deepEqual(keys(), ['sounds'], 'gone with the package');
  await React.act(async () => { root.unmount(); });
});
