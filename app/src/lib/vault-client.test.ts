/**
 * The browser half of the `vault` package, from the shipped `lib/`: the page
 * at the path it had, its menu entry, the cockpit card, and what each loads
 * when it is shown.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { Capabilities } from '@/lib/capabilities';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

const caps = (hidden: string[]): Capabilities => ({
  edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false }, ui: { hidden, home: '/' }, modules: [],
});

async function browser(t: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'KeyboardEvent', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  dom.window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  install('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  install('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} });
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const answers = { hidden: [] as string[] };
  install('fetch', async (url: string) => {
    if (url === '/api/ui/capabilities') return Response.json(caps(answers.hidden));
    if (url === '/api/ui/vault/graph') return Response.json({ configured: false, nodes: [], links: [], stats: { noteCount: 0, linkCount: 0, generatedAt: 0 } });
    if (url === '/api/ui/vault/disc') return new Response('', { status: 503 });
    return Response.json({ vaults: [], defaultExclude: [] });
  });
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  for (const [name, kind] of [['page', 'keyed'], ['nav.item', 'list'], ['cockpit.widget', 'list']] as const) slots.declareSlot(name, kind);
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const unmount = mountBundledClients(null, [await packageClient('vault')]);
  t.after(unmount);

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { ThemeProvider } = await import('@/components/theme-provider');
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
  const show = async (Component: React.ComponentType) => {
    const host = dom.window.document.getElementById('root')!;
    const root = createRoot(host);
    await React.act(async () => { root.render(React.createElement(AppRouterContext.Provider, { value: router }, React.createElement(ThemeProvider, null, React.createElement(Component)))); });
    return { host, leave: () => React.act(async () => root.unmount()) };
  };
  return { dom, slots, unmount, answers, show, React, reread: () => fetchCapabilities(true) };
}

test('the page keeps its path and its place in the menu, the card its place, and each follows `ui.hidden`', async (t) => {
  const { slots, unmount, answers, reread } = await browser(t);
  const { navLabelOf } = await import('@/lib/nav-labels');
  const shown = () => [slots.slotEntry('page', '/brain') !== null, slots.slotEntries('nav.item').map((e) => `${e.key}@${e.order}`), slots.slotEntries('cockpit.widget').map((e) => e.key)];
  await reread();
  assert.deepEqual(shown(), [true, ['/brain@20'], ['vault-graph']]);
  assert.equal(navLabelOf('/brain'), 'Brain');
  const { widget } = slots.slotEntries('cockpit.widget')[0]!;
  assert.deepEqual([widget?.title, widget?.zone, widget?.height, widget?.minHeight, widget?.frame], ['Vault graph', 'droite', 420, 200, 'none']);
  assert.deepEqual(widget?.formerIds, ['plugin:@timon/vault:vault-graph']);
  answers.hidden = ['nav.brain', 'cockpit.vault-graph'];
  await reread();
  assert.deepEqual(shown(), [true, [], []], 'the page stays reachable by its address, as before');
  unmount();
  assert.deepEqual(shown(), [false, [], []]);
});

test('the page loads the disc, and says why it cannot be drawn', async (t) => {
  const { slots, show, React } = await browser(t);
  const { host, leave } = await show(slots.slotEntry('page', '/brain')!.Component);
  await waitUntil(React.act, () => !!host.textContent?.includes('disc: HTTP 503'), 'the refusal of the daemon');
  assert.match(host.textContent ?? '', /No vault yet/, 'and offers to declare a vault');
  await leave();
});

test('the card asks for a vault when none is set, and its full screen keeps the package\'s styles', async (t) => {
  const { dom, slots, show, React } = await browser(t);
  const { host, leave } = await show(slots.slotEntries('cockpit.widget')[0]!.Component);
  await waitUntil(React.act, () => !!host.textContent?.includes('Choose your vault in Settings'), 'the empty state');
  await React.act(async () => { host.querySelector<HTMLButtonElement>('[aria-label="Open full screen"]')!.click(); });
  const layer = dom.window.document.querySelector('body > [data-timon-plugin="vault"]');
  assert.ok(layer?.querySelector('.fixed.inset-0'), 'painted outside the card, inside the scope of its styles');
  await leave();
});
