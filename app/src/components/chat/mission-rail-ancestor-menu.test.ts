/**
 * A group head older than the page reaches the Missions widget through
 * `?ancestors=1`, not through `missions`. Its right-click menu must open like
 * any row's, and every gesture must act on it: archiving or deleting it takes
 * the head away and leaves its children on screen.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waitUntil } from '../../lib/test-wait';

import type { MissionSummary } from './chat-types';

function install(key: string, value: unknown) {
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
}

type Call = { method: string; url: string };
const calls: Call[] = [];
const ME = { id: 'u-me', email: 'me@example.com', name: 'Me', is_superadmin: false, avatar_url: null };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

async function setupDom() {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  for (const key of [
    'window', 'self', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'NodeFilter',
    'DocumentFragment', 'MutationObserver', 'CustomEvent', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'getComputedStyle',
    'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'sessionStorage',
  ] as const) install(key, key === 'self' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  install('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, url });
    // Grouped by orchestrator, every group unfolded: the children are rows.
    if (url.includes('missions.rail')) {
      return json({ layout: { v: 1, showAvatar: true, mineOnly: false, groupByOrchestrator: true, expandSubagents: true }, updatedAt: 1 });
    }
    if (url.startsWith('/api/ui/auth/me')) return json({ user: ME });
    // The archive explanation was already dismissed: Archive goes straight through.
    if (url.startsWith('/api/ui/prefs/dismissed-notices')) {
      return json(method === 'GET' ? { dismissed: ['@timon/missions:mission-archive-explainer'] } : { ok: true });
    }
    if (/^\/api\/ui\/missions\/[^/?]+\/(archive|unarchive|pin|unpin|purge)$/.test(url)) return json({ ok: true });
    return json({}, 404);
  });
  return dom;
}
let domReady: ReturnType<typeof setupDom> | null = null;

function mission(id: string, title: string, extra: Partial<MissionSummary> = {}): MissionSummary {
  return {
    id, mission: title, title, status: 'completed', running: false, started_at: 1, ended_at: 2,
    owner: { id: ME.id, name: ME.name, avatar_url: null }, ...extra,
  };
}

const HEAD = mission('orch', 'Clean the merged branches', { origin: 'user' });
const CHILDREN = [
  mission('c-1', 'First child task', { origin: 'task', parent_mission_id: 'orch' }),
  mission('c-2', 'Second child task', { origin: 'task', parent_mission_id: 'orch' }),
];

async function mount() {
  const dom = await (domReady ??= setupDom());
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { MissionRail } = await import('./mission-rail');

  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  await React.act(async () => {
    root.render(React.createElement(MissionRail, {
      agentId: 'demo.main',
      missions: CHILDREN,
      ancestors: [HEAD],
      currentMissionId: null,
      onPick: () => {},
      onNew: () => {},
      archiveScope: { project: 'demo' },
      onMissionsChanged: () => {},
    }));
  });
  const until = (condition: () => boolean, what: string) => waitUntil(React.act, condition, what);
  const row = (id: string) => host.querySelector<HTMLElement>(`[data-mission-row="${id}"]`);
  const items = () => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  const item = (label: string) => items().find((b) => b.textContent?.trim() === label);
  const rightClick = async (id: string) => {
    await until(() => !!row(id), `the row "${id}"`);
    await React.act(async () => {
      row(id)!.dispatchEvent(new dom.window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
    });
    await until(() => items().length > 0, `the menu of "${id}" to open`);
  };
  const click = async (node: HTMLElement) => { await React.act(async () => { node.click(); }); };
  const dialog = () => document.querySelector<HTMLElement>('[data-mission-removal-dialog]');
  const unmount = async () => { await React.act(async () => { root.unmount(); }); host.remove(); };
  return { until, row, items, item, rightClick, click, dialog, unmount };
}

test('a head read from the ancestors opens its menu on a right click, with every gesture', async () => {
  calls.length = 0;
  const ui = await mount();
  try {
    await ui.until(() => calls.some((c) => c.url.startsWith('/api/ui/auth/me')), 'the account to be read');
    await ui.until(() => !!ui.row('orch') && !!ui.row('c-1'), 'the head and its children');
    await ui.rightClick('orch');
    for (const label of ['Rename', 'Fork', 'Copy ID', 'Pin', 'Archive', 'Delete']) {
      await ui.until(() => !!ui.items().find((b) => b.textContent?.includes(label)), `"${label}" in the head's menu`);
    }

    await ui.click(ui.items().find((b) => b.textContent?.includes('Rename'))!);
    await ui.until(() => !!ui.row('orch')?.querySelector('input'), 'the head to turn into a name field');
  } finally {
    await ui.unmount();
  }
});

test('pinning a head read from the ancestors pins it, and its menu then offers Unpin', async () => {
  calls.length = 0;
  const ui = await mount();
  try {
    await ui.rightClick('orch');
    await ui.click(ui.item('Pin')!);
    await ui.until(() => calls.some((c) => c.method === 'POST' && c.url === '/api/ui/missions/orch/pin'), 'the pin request');
    await ui.rightClick('orch');
    await ui.until(() => !!ui.item('Unpin'), 'Unpin in the pinned head\'s menu');
  } finally {
    await ui.unmount();
  }
});

test('archiving a head read from the ancestors takes it away and keeps its children', async () => {
  calls.length = 0;
  const ui = await mount();
  try {
    await ui.rightClick('orch');
    await ui.click(ui.item('Archive')!);
    await ui.until(() => !ui.row('orch'), 'the head to leave the list');
    assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/ui/missions/orch/archive'));
    assert.ok(ui.row('c-1') && ui.row('c-2'), 'the children stay on screen');
  } finally {
    await ui.unmount();
  }
});

test('deleting a head read from the ancestors takes it away and keeps its children', async () => {
  calls.length = 0;
  const ui = await mount();
  try {
    await ui.rightClick('orch');
    // Delete needs the account, read once per page by the first mount.
    await ui.until(() => !!ui.item('Delete'), 'a Delete entry in the head\'s menu');
    await ui.click(ui.item('Delete')!);
    await ui.until(() => !!ui.dialog(), 'the warning');
    await ui.click(ui.dialog()!.querySelector<HTMLButtonElement>('[data-mission-removal-choice="delete"]')!);
    await ui.until(() => !ui.row('orch'), 'the head to leave the list');
    assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/ui/missions/orch/purge'));
    assert.ok(ui.row('c-1') && ui.row('c-2'), 'the children stay on screen');
  } finally {
    await ui.unmount();
  }
});
