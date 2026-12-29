/** The org chart (package `company`): its page and its view of the Agents page, each following the grants of the person. */
import assert from 'node:assert/strict';
import test from 'node:test';

test('the chart is a page and a view of the Agents page, each to who may open that page', async (t) => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('', { url: 'http://localhost/' });
  let surfaces: unknown;
  const undo = Object.entries({
    window, document: window.document,
    fetch: async () => Response.json({ edition: 'full', profile: 'local', capabilities: [], modules: [], ui: { hidden: [], home: '/' }, kernel: true, developer: { unsignedPlugins: false }, ...(surfaces ? { surfaces } : {}) }),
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
  const unmount = mountBundledClients(null, [await packageClient('company')]);
  const shown = async (next?: { pages: string[] }) => {
    surfaces = next && { themes: [], nav: [], widgets: [], plugins: [], ...next };
    await fetchCapabilities(true);
    return [slots.slotEntry('page', '/company')?.pluginId ?? null, slots.slotEntry('agents.view', 'company')?.pluginId ?? null];
  };
  assert.deepEqual(await shown(), ['company', 'company']);
  assert.deepEqual(await shown({ pages: ['/chat'] }), [null, null]);
  assert.deepEqual(await shown({ pages: ['/agents'] }), [null, 'company']);
  assert.deepEqual(await shown({ pages: ['/company'] }), ['company', null]);
  await shown();
  unmount();
  assert.deepEqual([slots.slotEntry('page', '/company'), slots.slotEntry('agents.view', 'company')], [null, null]);
});
