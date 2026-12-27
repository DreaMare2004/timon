/** The Projects card (package `projects`): its place on the cockpit follows the grants, and it lists the projects by name. */
import assert from 'node:assert/strict';
import test from 'node:test';

test('the card keeps its place and its grants, lists the projects, and leaves with the package', async (t) => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  let surfaces: unknown;
  let projects: unknown[] = [];
  const undo = Object.entries({
    window, document: window.document, self: window, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async (input: string | URL) => (String(input).endsWith('/api/ui/projects')
      ? Response.json({ projects })
      : Response.json({ edition: 'full', profile: 'local', capabilities: [], modules: [], ui: { hidden: [], home: '/' }, kernel: true, developer: { unsignedPlugins: false }, ...(surfaces ? { surfaces } : {}) })),
  }).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  t.after(() => { for (const leave of undo) leave(); });
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { setLocale } = await import('./i18n');
  setLocale('en');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('./capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('./plugin-host/slots');
  const { declareLayoutSlots } = await import('./plugin-host/client-plugin-host');
  const { packageClient } = await import('./package-client-test-dom');
  const { waitUntil } = await import('./test-wait');
  const { mountBundledClients } = await import('../plugins-client/mount');
  slots.resetSlotsForTests();
  declareLayoutSlots();
  const unmount = mountBundledClients(null, [await packageClient('projects')]);
  const card = () => slots.slotEntries('cockpit.widget').find((entry) => entry.pluginId === 'projects') ?? null;
  const shown = async (next?: { widgets?: string[]; plugins?: string[]; pages?: string[] }) => {
    surfaces = next && { themes: [], nav: [], widgets: [], plugins: [], pages: [], ...next };
    await fetchCapabilities(true);
    return card() !== null;
  };
  assert.equal(await shown({ pages: ['/chat'] }), false);
  assert.equal(await shown({ widgets: ['projects'] }), true);
  // What the daemon says of a role that holds `page:/projects`.
  assert.equal(await shown({ pages: ['/projects'], plugins: ['projects', '@timon/projects'] }), true);
  assert.equal(await shown(), true);
  assert.deepEqual([card()?.widget?.title, card()?.widget?.zone, card()?.widget?.height, card()?.widget?.minHeight, card()?.widget?.formerIds],
    ['Projects overview', 'gauche', 300, 150, ['plugin:@timon/projects:overview']]);

  const host = window.document.getElementById('root')!;
  const open = async () => {
    const root = createRoot(host);
    await React.act(async () => { root.render(React.createElement(card()!.Component)); });
    await waitUntil(React.act, () => host.querySelector('a') !== null, 'the card has read the projects');
    const links = Array.from(host.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')]);
    await React.act(async () => { root.unmount(); });
    return links;
  };
  assert.deepEqual(await open(), [['No projects yet. Create a project.', '/projects']]);
  projects = [{ slug: 'orchard', name: 'Orchard' }, { slug: 'tide pool' }];
  assert.deepEqual(await open(), [['Orchard', '/agents?project=orchard'], ['tide pool', '/agents?project=tide%20pool']]);

  unmount();
  assert.equal(card(), null);
});
