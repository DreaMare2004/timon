/**
 * The card of an agent's routine in a conversation, painted by the triggers
 * package as it ships: what runs, when and with which agent, every extra a run
 * would get, then Turn on / Not now. Turn on only claims the card (the daemon
 * switches the routine on, or refuses): the browser writes nothing itself.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { toast } from 'sonner';
import type { LayoutProposalView } from '@/lib/layout-proposals';
import { packageSurfaces } from './package-client-test-dom';
import { waitUntil } from './test-wait';

/** What `shownRoutine` stores on the daemon side (`plugins/routines/src/activation-card.ts`). */
const ROUTINE = {
  routineId: 'r1', name: 'Morning watch', agent: 'tim', prompt: 'Summarise the news about solar panels.', taskType: 'chore',
  cron: '0 8 * * *', timeZone: null, project: null, strictAgent: false, skills: [], mcpServers: [], tools: [],
};

const card = (payload: Record<string, unknown> = {}): LayoutProposalView => ({
  id: 'p1', kind: 'routine-activation', missionId: 'm1', agent: 'tim', payload: { ...ROUTINE, ...payload }, note: null,
  project: null, missionTitle: 'Watch', taskId: null, status: 'pending', createdAt: 1, resolvedAt: null,
} as LayoutProposalView);

type Call = { method: string; url: string; body?: unknown };

/** `resolve`: the daemon's answer to a click, when not a plain success. */
async function mount(ctx: TestContext, view: LayoutProposalView, resolve?: () => Response, thread = [view]) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/chat', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'MouseEvent']) {
    install(key, key === 'window' ? dom.window : Reflect.get(dom.window, key));
  }
  const calls: Call[] = [];
  install('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    calls.push({ method, url, ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}) });
    if (url.includes('/resolve')) {
      if (resolve) return resolve();
      const { decision } = JSON.parse(String(init!.body)) as { decision: 'applied' | 'dismissed' };
      return Response.json({ ok: true, proposal: { ...view, status: decision, resolvedAt: 2 } });
    }
    if (url.startsWith('/api/ui/layout/proposals')) return Response.json({ proposals: [] });
    // No capabilities, no agent labels: the product's own defaults.
    return new Response(null, { status: 503 });
  });
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { LayoutProposalCard } = await import('@/components/chat/layout-proposal-card');
  const { dispose } = await packageSurfaces('triggers');
  const root = createRoot(document.getElementById('root')!);
  ctx.after(async () => {
    await React.act(async () => root.unmount());
    dispose();
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  await React.act(async () => {
    root.render(React.createElement(LayoutProposalCard, { proposal: view, thread, time: '12:00', owner: 'user-1' }));
  });
  await waitUntil(React.act, () => document.querySelector('[data-routine-proposal]') !== null, 'the routine to be painted');
  return {
    text: () => document.body.textContent ?? '',
    buttons: () => Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-decision]'))
      .map((b) => [b.dataset.decision, (b.textContent ?? '').trim()]),
    click: async (decision: string, done: () => boolean, what: string) => {
      await React.act(async () => { document.querySelector<HTMLButtonElement>(`button[data-decision="${decision}"]`)!.click(); });
      await waitUntil(React.act, done, what);
    },
    writes: () => calls.filter((c) => c.method !== 'GET'),
  };
}

const BUTTONS = [['applied', 'Turn on'], ['dismissed', 'Not now']];

test('the card says what runs, when and with which agent; Turn on claims it and writes nothing else', async (t) => {
  const w = await mount(t, card());
  assert.match(w.text(), /Turn this routine on\?/);
  assert.match(w.text(), /Morning watch/);
  assert.match(w.text(), /every day at 0?8:00/i);
  assert.match(w.text(), /Done by tim/i);
  assert.match(w.text(), /Summarise the news about solar panels\./);
  assert.equal(document.querySelectorAll('[data-routine-proposal] li').length, 0, 'an ordinary routine has no extra line');
  assert.deepEqual(w.buttons(), BUTTONS);

  await w.click('applied', () => w.buttons().length === 0, 'the click to be recorded');
  assert.deepEqual(w.writes(), [{
    method: 'POST', url: '/api/ui/layout/proposals/p1/resolve', body: { decision: 'applied', origin: 'ui_card_apply' },
  }]);
});

test('Not now settles the card without turning anything on', async (t) => {
  const w = await mount(t, card());
  await w.click('dismissed', () => w.buttons().length === 0, 'the refusal to be recorded');
  assert.deepEqual(w.writes().map((c) => (c.body as { decision: string }).decision), ['dismissed']);
});

test('what a run gets beyond the ordinary is on the card before the click', async (t) => {
  const w = await mount(t, card({
    timeZone: 'Pacific/Kiritimati', project: 'garden', taskType: 'research', strictAgent: true,
    tools: ['Bash'], skills: ['deploy'], mcpServers: ['mailbox'],
  }));
  assert.match(w.text(), /Pacific\/Kiritimati/, 'the hours are the daemon\'s, not this browser\'s');
  const lines = Array.from(document.querySelectorAll('[data-routine-proposal] li')).map((li) => li.textContent);
  assert.equal(lines.length, 6);
  for (const value of ['garden', 'research', 'Bash', 'deploy', 'mailbox']) {
    assert.ok(lines.some((line) => line?.includes(value)), `${value} is shown`);
  }
});

test('a routine changed since the card (409) says so, and nothing is shown as on', async (t) => {
  const w = await mount(t, card(), () => Response.json({ error: 'stale', problems: [{ code: 'routine_changed', message: 'changed' }] }, { status: 409 }));
  const toasts = t.mock.method(toast, 'error', () => '');
  await w.click('applied', () => toasts.mock.callCount() > 0, 'the refusal');
  assert.match(String(toasts.mock.calls[0]!.arguments[0]), /out of date: the routine changed or was deleted/);
  assert.match(w.text(), /out of date/);
  assert.deepEqual(w.buttons(), []);
});

test('a later card for the same routine replaces the buttons before a click', async (t) => {
  const first = card();
  const next = { ...card({ cron: '0 7 * * *' }), id: 'p2' };
  const w = await mount(t, first, undefined, [first, next]);
  assert.match(w.text(), /out of date/);
  assert.deepEqual(w.buttons(), []);
  assert.deepEqual(w.writes(), []);
});

test('the replacement card stays actionable alongside a different routine', async (t) => {
  const next = { ...card({ cron: '0 7 * * *' }), id: 'p2' };
  const other = { ...card({ routineId: 'r2' }), id: 'p3', createdAt: 3 };
  const w = await mount(t, next, undefined, [card(), next, other]);
  assert.deepEqual(w.buttons(), BUTTONS);
});

test('a policy refusal explains why this agent cannot run the routine and allows dismissal', async (t) => {
  const w = await mount(t, card(), () => Response.json({ error: 'forbidden', problems: [{ code: 'policy_refused', message: 'task refused' }] }, { status: 403 }));
  const toasts = t.mock.method(toast, 'error', () => '');
  await w.click('applied', () => toasts.mock.callCount() > 0, 'the refusal');
  assert.match(String(toasts.mock.calls[0]!.arguments[0]), /This agent can’t run the routine/);
  assert.deepEqual(w.buttons(), BUTTONS);
});

test('an account without the right (403) reads which one is missing', async (t) => {
  const w = await mount(t, card(), () => Response.json({ error: 'forbidden', problems: [{ code: 'forbidden', message: 'routines:manage' }] }, { status: 403 }));
  const toasts = t.mock.method(toast, 'error', () => '');
  await w.click('applied', () => toasts.mock.callCount() > 0, 'the refusal');
  assert.match(String(toasts.mock.calls[0]!.arguments[0]), /not allowed to turn a routine on \(missing permission: routines:manage\)/);
  assert.deepEqual(w.buttons(), BUTTONS);
});

test('every language words the whole card', () => {
  const dir = join(process.cwd(), 'src', 'locales');
  const keysOf = (tag: string) => Object.keys((JSON.parse(readFileSync(join(dir, tag, 'core.json'), 'utf8')) as { routineProposal?: object }).routineProposal ?? {});
  const english = keysOf('en');
  assert.ok(english.length > 0);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('.')) assert.deepEqual(keysOf(entry.name), english, entry.name);
  }
});
