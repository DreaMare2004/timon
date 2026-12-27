import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { AGENTS_VIEW_SLOT, agentsViewHref, agentsViews, resolveAgentsView } from './agents-views';
import { setLocale } from './i18n';
import './i18n-test-locales';
import { declareLayoutSlots } from './plugin-host/client-plugin-host';
import { resetSlotsForTests, slotEntries } from './plugin-host/slots';
import { AGENTS_ACTION_MENU_SLOT } from './agents-actions';
import { packageClient } from './package-client-test-dom';
import { BUNDLED_CLIENT_PLUGINS } from '../plugins-client/index';
import { mountBundledClients } from '../plugins-client/mount';
import { fetchCapabilities, isPageRouteAllowed, isPageSurfaceAllowed, resetCapabilitiesCacheForTests, type Capabilities } from './capabilities';

/** The styles of a package go in the page's head. */
let leaveDom: () => void;
before(async () => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('', { url: 'http://localhost/' });
  const former = ['window', 'document'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: window.document });
  leaveDom = () => { for (const [key, was] of former) { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); } };
});
after(() => { leaveDom(); });

const nativeFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch')!;
after(() => { Object.defineProperty(globalThis, 'fetch', nativeFetch); });

/** A restricted account: `surfaces` lists what it may see, as `/api/capabilities` answers it. */
function restricted(pages: string[], plugins: string[] = []): Capabilities {
  return {
    edition: 'expert',
    profile: 'host',
    capabilities: [],
    modules: [],
    ui: { hidden: [], home: '/' },
    kernel: true,
    developer: { unsignedPlugins: false },
    surfaces: { pages, widgets: [], nav: [], plugins, themes: [], layouts: ['ui-layout'] },
  };
}

/**
 * The page with the package installed, as the capabilities `caps` leave it. The
 * package follows them by subscription: they are read before it is mounted.
 */
async function mount(caps: Capabilities | null, installed = true) {
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: async () => Response.json(caps ?? { ...restricted([]), surfaces: { all: true } }) });
  resetCapabilitiesCacheForTests();
  await fetchCapabilities(true);
  resetSlotsForTests();
  declareLayoutSlots();
  setLocale('en');
  const dispose = mountBundledClients(caps, [...BUNDLED_CLIENT_PLUGINS, ...(installed ? [await packageClient('agents-projects')] : [])]);
  const views = agentsViews(slotEntries(AGENTS_VIEW_SLOT));
  const nav = slotEntries('nav.item').map((entry) => [entry.key, entry.pluginId]);
  return { dispose, views, nav };
}

test('a role granted the former /projects page opens /agents on the Projects view alone', async () => {
  const caps = restricted(['/', '/projects']);
  assert.equal(isPageSurfaceAllowed(caps, '/agents'), false);
  assert.equal(isPageRouteAllowed(caps, '/agents'), true, 'the route opens for the view it holds');

  const { dispose, views, nav } = await mount(caps);
  assert.deepEqual(views.map((view) => view.key), ['projects'], 'no canvas');
  // The bare address is that view: nothing else to open on.
  assert.equal(resolveAgentsView(views, null)?.key, 'projects');
  assert.equal(agentsViewHref(views, 'projects'), '/agents');
  // It keeps the menu entry it had, and gets no Agents entry.
  assert.ok(nav.some(([key, plugin]) => key === '/projects' && plugin === 'agents-projects'));
  assert.ok(!nav.some(([key]) => key === '/agents'));
  // The "+" menu comes with the canvas: nobody holds it here.
  assert.equal(slotEntries(AGENTS_ACTION_MENU_SLOT).length, 0);
  dispose();
});

test('the catalogue route of the view (`page:/agents?view=projects`) opens it the same way', async () => {
  const caps = restricted(['/', '/agents?view=projects'], ['agents-projects']);
  assert.equal(isPageRouteAllowed(caps, '/agents'), true);
  const { dispose, views, nav } = await mount(caps);
  assert.deepEqual(views.map((view) => view.key), ['projects']);
  assert.ok(nav.some(([key]) => key === '/projects'));
  dispose();
});

test('a role without any of the three grants is refused the route and sees no view', async () => {
  const caps = restricted(['/', '/chat', '/projectsX', '/agentsX']);
  assert.equal(isPageRouteAllowed(caps, '/agents'), false);
  // A former page opens only the route it moved to, never another one.
  assert.equal(isPageRouteAllowed(restricted(['/projects']), '/kanban'), false);
  const { dispose, views, nav } = await mount(caps);
  assert.deepEqual(views, []);
  assert.ok(!nav.some(([key]) => key === '/projects' || key === '/agents'));
  dispose();
});

test('a role granted /agents keeps the whole page and one Agents entry, never a second Projects one', async () => {
  const caps = restricted(['/', '/agents', '/projects'], ['@timon/agents']);
  const { dispose, views, nav } = await mount(caps);
  assert.deepEqual(views.map((view) => view.key), ['canvas', 'projects']);
  assert.ok(nav.some(([key]) => key === '/agents'));
  assert.ok(!nav.some(([key]) => key === '/projects'));
  assert.equal(slotEntries(AGENTS_ACTION_MENU_SLOT).length, 1);
  dispose();
});

test('an unrestricted account is unchanged: every view, the Agents entry alone', async () => {
  assert.equal(isPageRouteAllowed(null, '/agents'), true);
  const { dispose, views, nav } = await mount(null);
  assert.deepEqual(views.map((view) => view.key), ['canvas', 'projects']);
  assert.ok(!nav.some(([key]) => key === '/projects'));
  dispose();
});

test('without the package the Agents page opens on the canvas, whatever view the address asks for', async () => {
  const { dispose, views, nav } = await mount(null, false);
  assert.deepEqual(views.map((view) => view.key), ['canvas']);
  // `/projects` and `/agents-grid` redirect to this address.
  assert.equal(resolveAgentsView(views, 'projects')?.key, 'canvas');
  assert.ok(nav.some(([key]) => key === '/agents'));
  dispose();
});

test('a role granted the Projects view alone gets nothing in exchange while the package is away', async () => {
  for (const page of ['/projects', '/agents?view=projects']) {
    const { dispose, views, nav } = await mount(restricted(['/', page]), false);
    assert.deepEqual(views, [], `${page} does not widen to the canvas`);
    assert.ok(!nav.some(([key]) => key === '/projects' || key === '/agents'), 'no entry leads to an empty page');
    dispose();
  }
});
