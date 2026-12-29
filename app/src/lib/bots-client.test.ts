/** The TIMs page (package `bots`): its page, its entry in the menu and its card, each following the grants of the person. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

test('the page, its menu entry and the rail come and go with the package and the grants', async (t) => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('', { url: 'http://localhost/' });
  let surfaces: unknown;
  let hidden: string[] = [];
  const undo = Object.entries({
    window, document: window.document,
    fetch: async () => Response.json({ edition: 'full', profile: 'local', capabilities: [], modules: [], ui: { hidden, home: '/' }, kernel: true, developer: { unsignedPlugins: false }, ...(surfaces ? { surfaces } : {}) }),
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
  const inList = (slot: string, key: string) => slots.slotEntries(slot).find((entry) => entry.key === key) ?? null;
  const read = () => [slots.slotEntry('page', '/bots')?.pluginId ?? null, inList('nav.item', '/bots')?.pluginId ?? null, inList('cockpit.widget', 'rail')?.pluginId ?? null];
  const withoutIt = mountBundledClients(null);
  assert.deepEqual(read(), [null, null, null], 'the app alone has no such page: the address answers as unknown');
  withoutIt();
  const unmount = mountBundledClients(null, [await packageClient('bots')]);
  const shown = async (next?: Record<string, string[]>) => {
    surfaces = next && { themes: [], nav: [], pages: [], widgets: [], plugins: [], ...next };
    await fetchCapabilities(true);
    return read();
  };
  assert.deepEqual(await shown(), ['bots', 'bots', 'bots']);
  const { page } = slots.slotEntry('page', '/bots')!;
  assert.deepEqual(page, { focusRing: false, bareRoute: true }, 'painted as a page, not as a set of panes');
  const { widget } = inList('cockpit.widget', 'rail')!;
  assert.deepEqual([widget?.title, widget?.height, widget?.minHeight, widget?.bareIslandOn, widget?.formerIds], ['TIMs', 420, 200, ['/bots'], ['plugin:@timon/bots:rail']]);
  assert.deepEqual(await shown({ pages: ['/chat'] }), [null, null, null]);
  assert.deepEqual(await shown({ pages: ['/bots'] }), ['bots', 'bots', null]);
  hidden = ['nav.bots'];
  assert.deepEqual(await shown(), ['bots', null, 'bots'], '`ui.hidden` drops the entry alone');
  unmount();
  assert.deepEqual(read(), [null, null, null]);
});

test('who a TIM may talk to is not said above the very first conversation', () => {
  assert.match(
    readFileSync(join(process.cwd(), '..', 'plugins', 'bots', 'src', 'bots-page.tsx'), 'utf8'),
    /chatMode !== 'welcome' && chatMode !== 'hold' && \(\s*<CloisonnementStrip/,
  );
});

test('the menu of the rail is not modal: a plugin entry may open a dialog from it', () => {
  // A modal menu handing the pointer lock over to a dialog left the page unclickable.
  assert.match(readFileSync(join(process.cwd(), '..', 'plugins', 'bots', 'src', 'bots-rail.tsx'), 'utf8'), /<DropdownMenu modal=\{false\}/);
});
