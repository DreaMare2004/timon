/**
 * The main agent's welcome, with and without the TIMs page: the gate leads to
 * that page when its package mounted it, to the app's own welcome screen when
 * the package is removed, switched off, not granted or did not load, and holds
 * nobody who cannot open the setup.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

type Surfaces = { pages: string[] };
type Case = { bots?: 'on' | 'off' | 'removed'; mounted?: boolean; surfaces?: Surfaces; pathname?: string };

test('the welcome leads to the TIMs page, or to the screen of the app when that page is absent', async (t) => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  let caps: unknown;
  const undo = Object.entries({
    window: dom.window, self: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, Event: dom.window.Event, IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async (url: string) => (String(url).includes('capabilities') ? Response.json(caps) : Response.json({ plugins: [] })),
  }).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  t.after(() => { for (const leave of undo.reverse()) leave(); });

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { PathnameContext } = await import('next/dist/shared/lib/hooks-client-context.shared-runtime');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  const loader = await import('@/lib/plugin-host/loader');
  const slots = await import('@/lib/plugin-host/slots');
  const { FirstRunGate } = await import('./first-run-gate');

  async function sentTo({ bots = 'on', mounted = bots === 'on', surfaces, pathname = '/' }: Case): Promise<string | null> {
    resetCapabilitiesCacheForTests();
    loader.resetClientPluginsForTests();
    slots.resetSlotsForTests();
    slots.declareSlot('page', 'keyed');
    if (mounted) slots.register({ slot: 'page', pluginId: 'bots', key: '/bots' }, () => null);
    caps = {
      edition: 'full', profile: 'local', capabilities: [], kernel: true, ui: { hidden: [], home: '/' }, developer: { unsignedPlugins: false },
      // What the daemon says of a module that became a package, in each state.
      modules: [{ id: '@timon/bots', tier: 'std', active: bots === 'on', reason: bots === 'on' ? null : bots === 'off' ? 'disabled' : 'not installed', missing: [] }],
      firstRun: false, teamOnboarding: true, mainAgentOnboarding: true,
      ...(surfaces ? { surfaces: { themes: [], nav: [], widgets: [], plugins: [], ...surfaces } } : {}),
    };
    let target: string | null = null;
    const router = { replace: (href: string) => { target = href; } };
    const root = createRoot(dom.window.document.createElement('div'));
    await React.act(async () => {
      await loader.syncClientPlugins();
      await fetchCapabilities(true);
      root.render(React.createElement(AppRouterContext.Provider, { value: router as never },
        React.createElement(PathnameContext.Provider, { value: pathname }, React.createElement(FirstRunGate))));
    });
    await React.act(async () => { root.unmount(); });
    return target;
  }

  assert.equal(await sentTo({}), '/bots');
  assert.equal(await sentTo({ pathname: '/bots' }), null, 'the welcome speaks there');
  for (const bots of ['off', 'removed'] as const) {
    assert.equal(await sentTo({ bots }), '/setup/agent', bots);
    assert.equal(await sentTo({ bots, pathname: '/bots' }), '/setup/agent', `${bots}: an old address`);
    assert.equal(await sentTo({ bots, pathname: '/setup/agent' }), null, `${bots}: the welcome speaks there`);
  }
  assert.equal(await sentTo({ mounted: false }), '/setup/agent', 'on, but its page did not load');
  assert.equal(await sentTo({ mounted: false, pathname: '/bots' }), '/setup/agent', 'nobody stays on the unknown route');

  // Without the right to the setup, nobody is held anywhere: neither page would let them out.
  for (const bots of ['on', 'removed'] as const) {
    for (const pages of [[], ['/chat'], ['/bots']]) {
      assert.equal(await sentTo({ bots, surfaces: { pages }, pathname: '/chat' }), null, `${bots}, ${pages.join()}`);
    }
  }
  assert.equal(await sentTo({ surfaces: { pages: ['/setup', '/bots'] } }), '/bots');
  assert.equal(await sentTo({ surfaces: { pages: ['/setup'] } }), '/setup/agent', 'the setup, not the TIMs page');
});
