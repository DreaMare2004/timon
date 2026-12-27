import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { register, resetSlotsForTests, slotEntries, slotEntry } from './plugin-host/slots';
import { UI_LAYOUT_CHILD_SLOTS } from './plugin-host/ui-layout';
import { registerProductLayout } from './plugin-host/slot-root';
import { mountBundledClients } from '@/plugins-client/mount';
import { UI_LAYOUT_MODULE } from '@/plugins-client/ui-layout';
import { buildWidgetCatalog, type WidgetSlotEntry } from '../components/widget-host/widget-catalog';
import { mergeLayout, orphanPlacements, widgetsOfZone, type WidgetLayout } from '../components/widget-host/widget-layout';
import { defaultZoneForSlot } from '../components/cockpit/cockpit-zones';
import { mergeWorkspaceWidgets } from '../components/widget-host/widget-defaults';
import { NAV_SECONDARY_ORDER } from '@/plugins-client/nav';
import {
  isNavSurfaceAllowed,
  isPageSurfaceAllowed,
  isWidgetSurfaceAllowed,
  type Capabilities,
} from './capabilities';

const Empty = () => React.createElement('div');

function mountLayout(): void {
  resetSlotsForTests();
  register({ slot: 'root', pluginId: '@timon/ui-layout', children: UI_LAYOUT_CHILD_SLOTS }, Empty);
}

function capabilities(overrides: Partial<Capabilities> = {}): Capabilities {
  return {
    edition: 'expert',
    profile: 'host',
    capabilities: [],
    modules: [],
    ui: { hidden: [], home: '/' },
    kernel: true,
    developer: { unsignedPlugins: false },
    ...overrides,
  };
}

test('the main nav entries come from the modules, ranked, not from a hard list', () => {
  mountLayout();
  mountBundledClients(null);
  const entries = slotEntries('nav.item');
  // Named, not counted: an entry whose module became a package comes with that package.
  for (const href of ['/', '/agents', '/multichat', '/activity', '/plugins']) {
    assert.ok(entries.some((e) => e.key === href), `no entry for ${href}`);
  }
  // One entry for plugins, connectors and skills.
  assert.deepEqual(entries.map((e) => e.key).filter((k) => ['/plugins', '/capabilities', '/mcp', '/skills'].includes(String(k))), ['/plugins']);
  // One entry for agents and projects: the grid is a view of `/agents`.
  assert.ok(entries.some((e) => e.key === '/agents'));
  assert.ok(!entries.some((e) => e.key === '/projects'));
  assert.deepEqual(
    [...entries].map((e) => e.order),
    [...entries].map((e) => e.order).sort((a, b) => a - b),
    'a nav rail is painted in its declared order',
  );
  assert.equal(entries[0]?.pluginId, '@timon/ui-layout', 'the cockpit stays the first entry');
});

test('a module switched off takes its nav entry away', () => {
  mountLayout();
  mountBundledClients(capabilities({
    modules: [{ id: '@timon/missions', tier: 'std', active: false, reason: null, missing: [] }],
  }));
  assert.equal(slotEntries('nav.item').some((e) => e.pluginId === '@timon/missions'), false);
  assert.equal(slotEntries('nav.item').some((e) => e.key === '/agents'), true);
});

test('a zone hidden by config takes the entry away without touching the module', () => {
  mountLayout();
  mountBundledClients(capabilities({ ui: { hidden: ['nav.multichat'], home: '/' } }));
  assert.equal(slotEntries('nav.item').some((e) => e.key === '/multichat'), false);
});

test('unmounting the halves empties the rail', () => {
  mountLayout();
  const dispose = mountBundledClients(null);
  assert.ok(slotEntries('nav.item').length > 0);
  dispose();
  assert.equal(slotEntries('nav.item').length, 0);
});

test('the divider is an entry too, sitting between the two groups', () => {
  mountLayout();
  mountBundledClients(null);
  const orders = slotEntries('nav.item').map((e) => e.order);
  const divider = orders.indexOf(NAV_SECONDARY_ORDER - 1);
  assert.notEqual(divider, -1, 'the rule is a nav entry, not chrome painted by the rail');
  assert.ok(orders.slice(0, divider).every((o) => o < NAV_SECONDARY_ORDER));
  assert.ok(orders.slice(divider + 1).every((o) => o >= NAV_SECONDARY_ORDER));
});

test('a third-party nav entry lands after every product entry', () => {
  mountLayout();
  mountBundledClients(null);
  register({ slot: 'nav.item', pluginId: 'example-hello' }, Empty);
  const entries = slotEntries('nav.item');
  assert.equal(entries[entries.length - 1]?.pluginId, 'example-hello');
});


// ── The cockpit tiles, mounted the way the browser mounts them ──────────────

/** The host catalogue, computed on the registrations actually mounted. */
function tileCatalog() {
  const entries: WidgetSlotEntry[] = slotEntries('cockpit.widget').map((e) => ({
    registrationId: e.id,
    pluginId: e.pluginId,
    key: e.key,
    slot: 'cockpit.widget',
    options: e.widget,
  }));
  return buildWidgetCatalog([], entries, defaultZoneForSlot);
}

test('the cockpit cards keep their placement id, title, rail and heights', () => {
  // What these values protect: an extracted tile that lost its key
  // would change its placement id, hence its place, on the first reload — and
  // nothing at build time would say so.
  mountLayout();
  mountBundledClients(null);
  assert.deepEqual(
    tileCatalog().map((e) => [e.id, e.title, e.defaultZone, e.defaultHeight, e.minHeight]),
    [
      ['plugin:@timon/ui-layout:clock', 'Clock', 'gauche', 140, 110],
      // "Your widget here", placed by the fresh-install arrangements only.
      ['plugin:@timon/ui-layout:add-widget', 'Your widget here', 'gauche', 160, 120],
      ['plugin:@timon/ui-layout:add-widget-2', 'Your widget here', 'gauche', 160, 120],
      // The top bar's agent tabs and the former "Agents list" card, one
      // widget: first placed in the middle of the top bar (TODO #479).
      ['plugin:@timon/agents:working', 'Working agents', 'topbar.center.widget', 300, 120],
      ['plugin:@timon/agents:notifications', 'Notification center', 'agents.left.widget', 520, 200],
      ['plugin:@timon/agents:injections', 'Agent injections', 'droite', 420, 200],
      ['plugin:@timon/missions:recent', 'Recent missions', 'gauche', 300, 150],
      // Its default surface is the chat rail: the card only talks about an
      // open conversation. It stays movable everywhere else.
      ['plugin:@timon/missions:delegations', 'Delegated missions', 'chat.left.widget', 220, 120],
      // The open mission's outbound connections (TODO #590): a chat-rail card,
      // waiting in the palette; the alert opens its island content instead.
      ['plugin:@timon/missions:egress', 'Mission network', 'chat.right.widget', 320, 160],
      // What the open mission received at launch and did with secrets since.
      ['plugin:@timon/missions:secrets', 'Mission secrets', 'chat.right.widget', 280, 140],
      // No Dreams tile: the module holds back its surfaces for the beta
      // as long as its `ui` option is not true (see the dedicated test below).
      // The bell: one widget, first placed on the top bar's line; a button in
      // a sidebar, a card of the dropdown's list in a wide zone.
    ],
  );
});

// TODO #479: the agent strip was on screen on every view before it became a
// widget. A view stored before it, whatever it did with the former "Agents
// list" card, finds it in the middle of the top bar — never at that card's
// place (a hidden chat tab, on the view that showed the regression).
test('the Working agents widget is placed by default and inherits nothing from the list card', () => {
  mountLayout();
  mountBundledClients(null);
  const entries = tileCatalog();
  const working = entries.find((e) => e.id === 'plugin:@timon/agents:working');
  assert.equal(working?.placedByDefault, true);
  assert.equal(working?.bar, true);
  assert.equal(working?.formerIds, undefined);
  const team = 'plugin:@timon/agents:team';
  const views: unknown[][] = [
    [{ id: team, rail: 'chat.right.widget#muvis5up', rang: 1, hauteur: 300 }],
    [{ id: team, rail: 'centre', rang: 0, hauteur: 300 }],
    [{ id: team, rail: 'centre', rang: 0, hauteur: 300, removed: true }],
    [],
  ];
  for (const stored of views) {
    const placed: WidgetLayout | undefined = mergeWorkspaceWidgets(stored, entries, '/chat').find((w) => w.id === working?.id);
    assert.equal(placed?.rail, 'topbar.center.widget', JSON.stringify(stored));
    assert.equal(placed?.removed, undefined);
  }
});

test('a tile hidden by config, or whose module is off, never registers', () => {
  // Same filter as the former native table: the card leaves the rails AND the
  // palette, without its persisted placement being erased (it becomes orphaned).
  mountLayout();
  mountBundledClients(capabilities({ ui: { hidden: ['agents.notifications'], home: '/' } }));
  assert.equal(slotEntries('cockpit.widget').some((e) => e.key === 'notifications'), false);
  assert.equal(slotEntries('cockpit.widget').some((e) => e.pluginId === '@timon/missions'), true);

  mountLayout();
  mountBundledClients(capabilities({
    modules: [{ id: '@timon/missions', tier: 'std', active: false, reason: null, missing: [] }],
  }));
  // Turning a module off takes its tile away, and only it.
  assert.deepEqual(slotEntries('cockpit.widget').filter((e) => e.pluginId === '@timon/missions'), []);
  assert.equal(slotEntries('cockpit.widget').some((e) => e.pluginId === '@timon/agents'), true);
});

test('every tile registers with a key: without one, a card loses its place on reload', () => {
  mountLayout();
  mountBundledClients(null);
  for (const entry of slotEntries('cockpit.widget')) {
    assert.ok(entry.key, `${entry.pluginId} registers a widget without a key`);
  }
});

function employeeCaps(): Capabilities {
  return capabilities({
    surfaces: {
      pages: ['/', '/chat'],
      widgets: [],
      nav: ['home', 'chat'],
      plugins: [],
      themes: [],
      layouts: ['ui-layout'],
    },
  });
}

/** Restricted viewer (M.4 / T.5): `surfaces` lists what this account may see. */
function restrictedLayoutCaps(
  layouts: string[],
  extra: { pages?: string[]; nav?: string[] } = {},
): Capabilities {
  return capabilities({
    surfaces: {
      pages: extra.pages ?? [],
      widgets: [],
      nav: extra.nav ?? [],
      plugins: [],
      themes: [],
      layouts,
    },
  });
}

test('a viewer without the layout surface gets no product chrome', () => {
  mountLayout();
  mountBundledClients(restrictedLayoutCaps([]));
  assert.equal(
    slotEntries('nav.item').some((e) => e.pluginId === UI_LAYOUT_MODULE),
    false,
    'without layout:ui-layout the chrome home entry is not mounted',
  );
});

test('the product chrome comes back once its surface is granted', () => {
  mountLayout();
  mountBundledClients(restrictedLayoutCaps(['ui-layout']));
  assert.equal(
    slotEntries('nav.item').some((e) => e.pluginId === UI_LAYOUT_MODULE),
    true,
    'layout:ui-layout mounts the chrome',
  );

  mountLayout();
  mountBundledClients({ ...restrictedLayoutCaps([]), surfaces: { all: true } });
  assert.equal(
    slotEntries('nav.item').some((e) => e.pluginId === UI_LAYOUT_MODULE),
    true,
    'an unrestricted viewer keeps the chrome',
  );

  mountLayout();
  mountBundledClients(null);
  assert.equal(
    slotEntries('nav.item').some((e) => e.pluginId === UI_LAYOUT_MODULE),
    true,
    'first run (caps null) keeps the chrome',
  );
});

test('SlotRoot leaves root empty when the layout surface is denied', () => {
  // Do not pre-register root: mountLayout() occupies it as @timon/ui-layout
  // and the assertion would not observe SlotRoot (T.5b false negative).
  resetSlotsForTests();
  registerProductLayout(restrictedLayoutCaps([]));
  assert.equal(
    slotEntries('root').some((e) => e.pluginId === UI_LAYOUT_MODULE),
    false,
    'without layout:ui-layout AppFrame must not occupy root',
  );
});

test('SlotRoot occupies root once the layout surface is granted', () => {
  resetSlotsForTests();
  registerProductLayout(restrictedLayoutCaps(['ui-layout']));
  assert.equal(slotEntries('root')[0]?.pluginId, UI_LAYOUT_MODULE);
  assert.equal(slotEntries('root')[0]?.fallback, true, 'a chosen layout can still claim root');

  resetSlotsForTests();
  registerProductLayout({ ...restrictedLayoutCaps([]), surfaces: { all: true } });
  assert.equal(
    slotEntries('root')[0]?.pluginId,
    UI_LAYOUT_MODULE,
    'an unrestricted viewer keeps AppFrame',
  );

  resetSlotsForTests();
  registerProductLayout(null);
  assert.equal(
    slotEntries('root')[0]?.pluginId,
    UI_LAYOUT_MODULE,
    'first run (caps null) keeps AppFrame',
  );
});

test('denying the layout surface does not filter other bundled halves', () => {
  mountLayout();
  mountBundledClients(restrictedLayoutCaps([], { pages: ['/multichat'], nav: ['multichat'] }));
  assert.equal(slotEntries('nav.item').some((e) => e.pluginId === UI_LAYOUT_MODULE), false);
  assert.equal(
    slotEntries('nav.item').some((e) => e.pluginId === '@timon/missions'),
    true,
    'missions is not a layout: the layout curtain must not skip it',
  );
});

test('a widget grant opens the card, not a nav entry to a forbidden page (TODO #645)', () => {
  const surfaces = { pages: ['/', '/chat'], nav: ['home', 'chat'], themes: [], layouts: ['ui-layout'] };
  const withCard = capabilities({ surfaces: { ...surfaces, widgets: ['missions'], plugins: ['@timon/missions'] } });
  assert.equal(isWidgetSurfaceAllowed(withCard, '@timon/missions', 'recent'), true);
  assert.equal(isPageSurfaceAllowed(withCard, '/multichat'), false);
  assert.equal(isNavSurfaceAllowed(withCard, '/multichat', '@timon/missions'), false);
  // `plugin:<id>` alone, the package's whole switch, keeps its entry.
  const wholePackage = capabilities({ surfaces: { ...surfaces, widgets: [], plugins: ['@timon/missions'] } });
  assert.equal(isNavSurfaceAllowed(wholePackage, '/multichat', '@timon/missions'), true);
});

test('an employee without the surface grant does not see the parallel chats, the secrets, settings, or the cards of the agents', () => {
  const caps = employeeCaps();
  assert.equal(isPageSurfaceAllowed(caps, '/'), true);
  assert.equal(isPageSurfaceAllowed(caps, '/chat'), true);
  assert.equal(isPageSurfaceAllowed(caps, '/secrets'), false);
  assert.equal(isPageSurfaceAllowed(caps, '/settings'), false);
  assert.equal(isNavSurfaceAllowed(caps, '/multichat', '@timon/missions'), false);
  assert.equal(isNavSurfaceAllowed(caps, '/', '@timon/ui-layout'), true);
  assert.equal(isWidgetSurfaceAllowed(caps, '@timon/agents', 'injections'), false);

  mountLayout();
  mountBundledClients(caps);
  assert.equal(slotEntries('nav.item').some((e) => e.pluginId === '@timon/missions'), false);
  assert.equal(slotEntries('nav.item').some((e) => e.pluginId === '@timon/ui-layout'), true);
  assert.equal(slotEntry('page', '/secrets'), null);
  assert.equal(slotEntries('cockpit.widget').some((e) => e.pluginId === '@timon/agents'), false);
});

test('superadmin-shaped capabilities (`surfaces.all`) keep every product surface', () => {
  const caps = capabilities({ surfaces: { all: true } });
  assert.equal(isPageSurfaceAllowed(caps, '/secrets'), true);
  assert.equal(isPageSurfaceAllowed(caps, '/settings'), true);
  mountLayout();
  mountBundledClients(caps);
  assert.equal(slotEntry('page', '/secrets')?.pluginId, '@timon/secrets-vault');
  assert.equal(slotEntries('nav.item').some((e) => e.pluginId === '@timon/missions'), true);
});


// ── Module pages, no longer static Next routes ──────────────────────────────

test('extracted product pages occupy the `page` slot at their own route, and only while on', () => {
  mountLayout();
  mountBundledClients(null);
  assert.equal(slotEntry('page', '/secrets')?.pluginId, '@timon/secrets-vault');

  mountLayout();
  mountBundledClients(capabilities({
    modules: [{ id: '@timon/secrets-vault', tier: 'std', active: false, reason: null, missing: [] }],
  }));
  assert.equal(slotEntry('page', '/secrets'), null, 'off: nothing claims the key, the catch-all shows "unknown route"');
});

test('the retired mail placement is ignored without a gap or a transfer to the third-party widget', () => {
  mountLayout();
  mountBundledClients(null);
  const retired = { id: 'plugin:@timon/old-mail:mails', rail: 'gauche', rang: 1, hauteur: 160 };
  const saved = [
    { id: 'plugin:@timon/ui-layout:clock', rail: 'gauche', rang: 0, hauteur: 140 },
    retired,
    { id: 'plugin:@timon/agents:injections', rail: 'gauche', rang: 2, hauteur: 300 },
  ];
  const catalog = tileCatalog();
  const layout = mergeLayout(saved, catalog);
  assert.equal(layout.some((entry) => entry.id === retired.id), false);
  assert.deepEqual(orphanPlacements(saved, catalog), [retired]);
  const rail = widgetsOfZone(layout, 'gauche');
  assert.deepEqual(rail.map((entry) => entry.rang), rail.map((_, index) => index));
  assert.equal(catalog.some((entry) => entry.pluginId === 'old-mail'), false);

  register({ slot: 'cockpit.widget', pluginId: 'old-mail', key: 'old-mail' }, Empty);
  const installed = mergeLayout(saved, tileCatalog());
  const widget = installed.find((entry) => entry.id === 'plugin:old-mail:old-mail');
  assert.ok(widget);
  assert.notEqual(widget.hauteur, retired.hauteur, 'the new widget uses its own defaults');
});
