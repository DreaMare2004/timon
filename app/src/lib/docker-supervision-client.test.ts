/**
 * The browser half of the `docker-supervision` package, from the shipped
 * `lib/client.js`: the containers line of a project, the problems it reports
 * and the band's grouped start, and the chat card, which `ui.hidden` takes away.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { Capabilities } from '@/lib/capabilities';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

function stack(slug: string, states: string[]) {
  const up = states.filter((s) => s === 'running').length;
  return {
    slug, cwd: `/srv/${slug}`, project: slug, url: up ? `https://${slug}.localhost` : null,
    state: states.length === 0 ? 'none' : up === states.length ? 'running' : up === 0 ? 'stopped' : 'partial',
    containers: states.map((state, i) => ({ id: String(i), name: `c${i}`, service: null, state, health: null, started_at: null, url: null, ports: [] })),
  };
}

function caps(hidden: string[] = []): Capabilities {
  return {
    edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false },
    ui: { hidden, home: '/' }, modules: [],
  };
}

async function browser(t: TestContext, answers: { hidden?: string[]; services?: unknown[] }) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const calls: string[] = [];
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`);
    if (url === '/api/ui/capabilities') return Response.json(caps(answers.hidden));
    if (url === '/api/ui/docker') return Response.json({ services: answers.services ?? [] });
    if (url.endsWith('/start')) return Response.json({ docker: stack(url.split('/')[4]!, ['running', 'running']) });
    return Response.json({});
  });
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  await import('@/components/chat/chat-rails');
  if (!slots.slotKind('chat.right.widget')) slots.declareSlot('chat.right.widget', 'list');
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const client = await packageClient('docker-supervision');
  const unmount = mountBundledClients(null, [client]);
  t.after(unmount);
  return { dom, calls, slots, unmount, rereadCapabilities: () => fetchCapabilities(true), answers };
}

test('the line says how a project\'s stack does, and what it asks reaches the band', async (t) => {
  const { dom, calls, slots } = await browser(t, { services: [stack('acme', ['running', 'exited', 'exited']), stack('globex', ['running']), stack('empty', [])] });
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { ProjectSignalSlot } = await import('@/components/project-signal/project-signal');
  const { readProblems } = await import('@/components/project-signal/problems');
  assert.deepEqual(slots.slotEntries('project.signal').map((e) => `${e.pluginId}:${e.key}`), ['docker-supervision:containers']);

  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  await React.act(async () => {
    root.render(['acme', 'globex', 'empty'].map((project) => React.createElement('section', { key: project, id: project }, React.createElement(ProjectSignalSlot, { project, mode: 'card' }))));
  });
  await waitUntil(React.act, () => !!host.textContent?.includes('1/3 running'), 'the state of the stacks');
  assert.equal(calls.filter((c) => c === 'GET /api/ui/docker').length, 1, 'one read for every project');
  assert.match(host.querySelector('#globex')!.textContent ?? '', /globex\.localhost · running/);
  assert.equal(host.querySelector('#empty [data-project-signals]')!.childNodes.length, 0, 'nothing at all without a stack, so the list hides itself');

  assert.deepEqual(readProblems('globex'), []);
  const [down] = readProblems('acme');
  assert.deepEqual([down?.key, down?.tone, down?.count, down?.order], ['docker-supervision:stopped', 'attention', 2, 10]);
  assert.equal(down?.bulk?.label(3), 'Start all (3)');
  await React.act(async () => { await down?.bulk?.run?.(); });
  assert.ok(calls.includes('POST /api/ui/docker/acme/start'));
  assert.deepEqual(readProblems('acme'), [], 'the new state is shown at once');
  await React.act(async () => root.unmount());
});

test('the chat card keeps the place it had as a module, and follows `ui.hidden`', async (t) => {
  const { slots, unmount, rereadCapabilities, answers } = await browser(t, {});
  const cards = () => slots.slotEntries('chat.right.widget').filter((e) => e.pluginId === 'docker-supervision');
  await rereadCapabilities();
  assert.equal(cards().length, 1);
  assert.equal(cards()[0]!.widget?.title, 'Docker containers');
  assert.deepEqual(cards()[0]!.widget?.formerIds, ['plugin:@timon/docker-supervision:docker']);
  answers.hidden = ['chat.panel.docker'];
  await rereadCapabilities();
  assert.equal(cards().length, 0, 'hidden by the configuration');
  answers.hidden = [];
  await rereadCapabilities();
  assert.equal(cards().length, 1);
  unmount();
  assert.equal(cards().length, 0);
});
