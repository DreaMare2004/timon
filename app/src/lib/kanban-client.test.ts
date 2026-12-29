/** The browser half of the `kanban` package: what it puts on screen, under which keys, and what is left of it without the package. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import type { ReactNode } from 'react';

const OFF = [{ id: '@timon/kanban', tier: 'opt', active: false, reason: 'not installed', missing: [] }];

async function setup(t: { after(fn: () => void): void }) {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  const screen = { modules: [] as unknown[], hidden: [] as string[], surfaces: undefined as unknown };
  const undo = Object.entries({
    window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    fetch: async () => Response.json({ edition: 'full', profile: 'local', capabilities: [], modules: screen.modules, ui: { hidden: screen.hidden, home: '/' }, kernel: true, developer: { unsignedPlugins: false }, ...(screen.surfaces ? { surfaces: screen.surfaces } : {}) }),
  }).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  const caps = await import('./capabilities');
  caps.resetCapabilitiesCacheForTests();
  t.after(() => { caps.resetCapabilitiesCacheForTests(); for (const leave of undo.reverse()) leave(); });
  const slots = await import('./plugin-host/slots');
  const { declareLayoutSlots } = await import('./plugin-host/client-plugin-host');
  const { packageClient } = await import('./package-client-test-dom');
  const { mountBundledClients } = await import('../plugins-client/mount');
  slots.resetSlotsForTests();
  declareLayoutSlots();
  const { slots: declared } = (JSON.parse(readFileSync(join(process.cwd(), '..', 'plugins', 'kanban', 'package.json'), 'utf8')) as { timon: { client: { slots: string[] } } }).timon.client;
  const mine = () => declared.flatMap((slot) => slots.slotEntries(slot).filter((e) => e.pluginId === 'kanban').map((e) => `${slot}:${e.key ?? ''}${e.fallback ? ' (default)' : ''}`));
  return { screen, slots, declared, mine, read: () => caps.fetchCapabilities(true), mount: async () => mountBundledClients(null, [await packageClient('kanban')]), mountWithout: () => mountBundledClients(null) };
}

test('the board comes and goes with its package: pages, entries, column, cards, rows and the default of its slots', async (t) => {
  const { mine, mount, mountWithout, slots } = await setup(t);
  const alone = mountWithout();
  assert.deepEqual(mine(), [], 'the app alone has no board');
  assert.equal(slots.slotEntry('page', '/kanban'), null);
  alone();
  const unmount = await mount();
  assert.deepEqual(mine().sort(), [
    'page:/kanban', 'page:/kanban/pipelines', 'nav.item:/kanban', 'nav.item:/kanban/pipelines',
    'kanban.column:todo',
    'cockpit.widget:todo', 'cockpit.widget:project-todo', 'cockpit.widget:pull-requests', 'cockpit.widget:landings', 'cockpit.widget:tasks',
    'task.form: (default)', 'kanban.card: (default)', 'todo.form: (default)', 'kanban.todo.landing: (default)', 'kanban.job.dialog: (default)',
    'forge.publish.dialog: (default)', 'forge.conflict.dialog: (default)', 'kanban.pull.dialog: (default)', 'kanban.pipeline.editor: (default)',
    'project.settings:pull-requests', 'project.settings:contributor-conflicts', 'project.settings:default-pipeline', 'project.settings:pipeline-adjustments',
    'overlay:forge-proposal',
  ].sort());
  unmount();
  assert.deepEqual(mine(), []);
});

test('its cards keep their title, their size and the place they had as a module', async (t) => {
  const { mount, slots } = await setup(t);
  const unmount = await mount();
  assert.deepEqual(
    slots.slotEntries('cockpit.widget').filter((e) => e.pluginId === 'kanban').map(({ key, widget }) => [key, widget?.title, widget?.zone, widget?.height, widget?.minHeight, widget?.formerIds]),
    [
      ['todo', 'All-projects TO DO', 'droite', 320, 160, ['plugin:@timon/kanban:todo']],
      ['project-todo', 'Project TO DO', 'droite', 300, 160, ['plugin:@timon/kanban:project-todo']],
      ['pull-requests', 'Pull requests', 'droite', 320, 160, ['plugin:@timon/kanban:pull-requests']],
      ['landings', 'Jobs', 'droite', 320, 160, ['plugin:@timon/kanban:landings']],
      ['tasks', 'Task queue', 'agents.right.widget', 400, 180, ['plugin:@timon/agents:tasks']],
    ],
  );
  unmount();
});

test('the task queue is in the cockpit of a fresh install, keeps the place it was given, and leaves with the board', async (t) => {
  const { mount, mountWithout, slots } = await setup(t);
  const { buildWidgetCatalog } = await import('@/components/widget-host/widget-catalog');
  const { defaultZoneForSlot } = await import('@/components/cockpit/cockpit-zones');
  const { mergeWorkspaceWidgets } = await import('@/components/widget-host/widget-defaults');
  const catalog = () => buildWidgetCatalog([], slots.slotEntries('cockpit.widget').map((e) => (
    { registrationId: e.id, pluginId: e.pluginId, key: e.key, slot: 'cockpit.widget', options: e.widget, official: true }
  )), defaultZoneForSlot);
  const placed = (saved: unknown) => mergeWorkspaceWidgets(saved, catalog(), '/').filter((w) => !w.removed && w.id.endsWith(':tasks')).map((w) => [w.id, w.rail]);
  const alone = mountWithout();
  assert.deepEqual(placed(null), [], 'no board, no queue');
  alone();
  const unmount = await mount();
  assert.deepEqual(placed(null), [['plugin:kanban:tasks', 'droite']]);
  assert.deepEqual(placed([{ id: 'plugin:@timon/agents:tasks', rail: 'gauche', rang: 0, hauteur: 300 }]), [['plugin:kanban:tasks', 'gauche']]);
  unmount();
  assert.deepEqual(placed(null), []);
});

test('the TO DO column hides through ui.hidden, the menu entries with their zone, the page with the grants', async (t) => {
  const { screen, mount, mine, read } = await setup(t);
  await read();
  const unmount = await mount();
  screen.hidden = ['kanban.todo'];
  await read();
  assert.ok(!mine().includes('kanban.column:todo'));
  assert.ok(mine().includes('page:/kanban'));
  screen.hidden = ['nav.kanban'];
  await read();
  assert.ok(mine().includes('kanban.column:todo'));
  assert.ok(!mine().some((e) => e.startsWith('nav.item:')));
  screen.hidden = [];
  screen.surfaces = { pages: ['/', '/chat'], widgets: [], nav: ['home', 'chat'], plugins: [], themes: [], layouts: ['ui-layout'] };
  await read();
  assert.ok(!mine().some((e) => /^(page|nav\.item|cockpit\.widget):/.test(e)), 'an account without the grant sees neither the page nor the cards');
  unmount();
});

test('a link to the board is not painted without the package, and says what it is told to instead', async (t) => {
  const { screen, read } = await setup(t);
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { BoardLink } = await import('@/components/kanban/board-link');
  const root = createRoot(document.getElementById('root')!);
  const link = (otherwise?: ReactNode) => React.createElement(BoardLink, { href: '/kanban?task=1', otherwise, children: 'Open' });
  await React.act(async () => { await read(); root.render(React.createElement('p', null, link(), link('task 1'))); });
  assert.equal(document.querySelectorAll('a[href="/kanban?task=1"]').length, 2);
  screen.modules = OFF;
  await React.act(async () => { await read(); });
  assert.equal(document.querySelectorAll('a').length, 0);
  assert.equal(document.querySelector('p')?.textContent, 'task 1');
  const { notificationHref } = await import('./notification-href');
  const step = { mission_id: null, task_id: null, anchor: 'human-step:0c1c6f5e-8a51-4a37-9d6e-1f1f3a1b2c3d' };
  assert.equal(notificationHref(step), '/kanban?human-step=0c1c6f5e-8a51-4a37-9d6e-1f1f3a1b2c3d');
  assert.equal(notificationHref(step, { board: false }), null);
  await React.act(async () => { root.unmount(); });
});

test('a proposal of the board has a renderer while the package is there, none once it has left', async (t) => {
  const { mount } = await setup(t);
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { usePackagedProposalKind } = await import('@/components/chat/packaged-proposal-kinds');
  const { waitUntil } = await import('./test-wait');
  const seen: Record<string, boolean> = {};
  const Probe = ({ kind }: { kind: string }) => { seen[kind] = usePackagedProposalKind(kind) !== undefined; return null; };
  const root = createRoot(document.getElementById('root')!);
  await React.act(async () => { root.render(['kanban-pipeline', 'kanban-step'].map((kind) => React.createElement(Probe, { key: kind, kind }))); });
  assert.deepEqual(seen, { 'kanban-pipeline': false, 'kanban-step': false });
  let unmount = () => {};
  await React.act(async () => { unmount = await mount(); });
  await waitUntil(React.act, () => seen['kanban-pipeline'] === true && seen['kanban-step'] === true, 'the two renderers');
  await React.act(async () => { unmount(); });
  assert.deepEqual(seen, { 'kanban-pipeline': false, 'kanban-step': false });
  await React.act(async () => { root.unmount(); });
});
