import assert from 'node:assert/strict';
import test from 'node:test';
import { waitUntil } from './test-wait';

/**
 * The surfaces of the `notifications` package: the bell and the archive for a
 * viewer who may open the page, its sounds beside the other settings, and
 * nothing left once the package is gone.
 */
test('the bell and the archive follow the page grant, and leave with the package', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MutationObserver'] as const) {
    install(key, key === 'self' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const everything = { all: true };
  let surfaces: unknown = everything;
  install('fetch', async (input: string) => Response.json(String(input).includes('/capabilities')
    ? { modules: [], ui: { hidden: [] }, surfaces }
    : { layout: null, notifications: [] }));
  const React = await import('react');
  install('React', React);
  const { packageClient } = await import('./package-client-test-dom');
  const { register, resetSlotsForTests, slotEntries, slotEntry } = await import('./plugin-host/slots');
  const { BUNDLED_CLIENT_PLUGINS } = await import('@/plugins-client');
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const { UI_LAYOUT_CHILD_SLOTS } = await import('./plugin-host/ui-layout');
  const { commandsProblem } = await import('./project-health');
  const centre = await packageClient('notifications');
  const { fetchCapabilities } = await import('./capabilities');
  const allow = async (next: unknown) => { surfaces = next; await React.act(async () => { await fetchCapabilities(true); }); };
  const own = (slot: string) => slotEntries(slot).filter((entry) => entry.pluginId === 'notifications');
  const settle = (present: boolean) => waitUntil(React.act, () => (own('cockpit.widget').length === 1) === present, 'the bell');

  resetSlotsForTests();
  register({ slot: 'root', pluginId: '@timon/ui-layout', children: UI_LAYOUT_CHILD_SLOTS }, () => null);
  const unmount = mountBundledClients(null, [...BUNDLED_CLIENT_PLUGINS, centre]);
  await settle(true);
  const [bell] = own('cockpit.widget');
  const { title, zone, height, minHeight, frame, bar } = bell!.widget!;
  assert.deepEqual({ title, zone, height, minHeight, frame, bar }, { title: 'Notification bell', zone: 'topbar.widget', height: 320, minHeight: 160, frame: 'none', bar: true });
  assert.equal(bell!.widget?.placedByDefault, true);
  assert.deepEqual(bell!.widget?.formerIds, ['plugin:@timon/notifications:bell', 'plugin:@timon/notifications:inbox'], 'the place a user gave it is kept');
  assert.equal(slotEntry('page', '/notifications')?.pluginId, 'notifications');
  assert.equal(commandsProblem(1)?.bulk?.href, '/notifications');

  // The bell alone is not enough: its list would lead to a page that refuses them.
  await allow({ pages: ['/'], widgets: ['bell', 'notifications:bell'], plugins: [] });
  assert.deepEqual(own('cockpit.widget'), []);
  assert.deepEqual(own('settings.notifications'), [], 'no settings page, no sounds in it');
  assert.equal(slotEntry('page', '/notifications'), null);
  await allow(everything);
  await settle(true);

  unmount();
  assert.deepEqual(own('cockpit.widget'), []);
  assert.deepEqual(own('settings.notifications'), []);
  assert.equal(slotEntry('page', '/notifications'), null);
  assert.equal(commandsProblem(1)?.bulk, undefined, 'no link to a page that is gone');
  dom.window.close();
});
