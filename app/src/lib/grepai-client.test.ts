/**
 * The browser half of the `grepai` package, from the shipped `lib/client.js`:
 * the code index line of a project, the problems it reports to the band and
 * the gestures it offers. The line exists only while the package runs.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

const DAY = 86_400_000;
const crashed = { restarts: 5, retry_at: null, gave_up: true, last_error: 'Error: failed to load index' };

function watcher(slug: string, state: string, patch: Record<string, unknown> = {}) {
  return {
    cwd_path: null, cwd_error: null, cwd_code: null, slug, state, cwd: `/srv/${slug}`, pid: null,
    indexed_at: null, index_age_ms: null, index_bytes: null, ...patch,
  };
}

async function browser(t: TestContext, watchers: Array<ReturnType<typeof watcher>>) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const calls: string[] = [];
  // Undone last first: React still needs the page while its tree goes.
  const undo: Array<() => unknown> = [() => dom.window.close()];
  t.after(async () => { for (const step of undo.reverse()) await step(); });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    undo.push(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`);
    if (url === '/api/ui/grepai') return Response.json({ watchers });
    if (init?.method === 'POST') return Response.json({ watcher: watcher(url.split('/')[4]!, 'running') });
    return Response.json({});
  });
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const unmount = mountBundledClients(null, [await packageClient('grepai')]);
  undo.push(unmount);

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { ProjectSignalSlot } = await import('@/components/project-signal/project-signal');
  const { readProblems } = await import('@/components/project-signal/problems');
  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  undo.push(() => React.act(async () => root.unmount()));
  const asleep = new Set(['asleep']);
  await React.act(async () => {
    root.render(watchers.map(({ slug }) => React.createElement('section', { key: slug, id: slug },
      React.createElement(ProjectSignalSlot, { project: slug, mode: 'card', asleep: asleep.has(slug) }))));
  });
  await waitUntil(React.act, () => host.querySelector('[data-project-signal-line]') !== null, 'the state of the watchers');
  return {
    calls, slots, unmount, readProblems, act: React.act,
    line: (slug: string) => {
      const at = host.querySelector(`#${slug} [data-project-signal-line]`);
      return at && { tone: at.getAttribute('data-tone'), text: at.textContent, actions: Array.from(at.querySelectorAll('button'), (b) => b.getAttribute('aria-label')) };
    },
    click: (slug: string, label: string) => React.act(async () => { host.querySelector<HTMLButtonElement>(`#${slug} button[aria-label="${label}"]`)!.click(); }),
  };
}

test('the line says how a project\'s index does, in the colour of what it asks', async (t) => {
  const { calls, slots, line, unmount, act } = await browser(t, [
    watcher('fresh', 'running', { index_age_ms: 5_000 }),
    watcher('stale', 'running', { index_age_ms: 3 * DAY }),
    watcher('stopped', 'stopped'),
    watcher('never', 'not-indexed'),
    watcher('asleep', 'stopped'),
    watcher('crashing', 'stopped', { supervision: crashed }),
    watcher('retrying', 'stopped', { supervision: { ...crashed, gave_up: false, retry_at: 1 } }),
    watcher('nofolder', 'no-cwd', { cwd: null }),
    watcher('gone', 'no-cwd', { cwd: null, cwd_path: '/srv/gone', cwd_error: 'missing', cwd_code: 'ENOENT' }),
  ]);
  assert.deepEqual(slots.slotEntries('project.signal').map((e) => `${e.pluginId}:${e.key}`), ['grepai:index']);
  assert.equal(calls.filter((c) => c === 'GET /api/ui/grepai').length, 1, 'one read for every project');

  const stop = 'Stop the grepai watcher';
  const restart = 'Restart the grepai watcher';
  const rebuild = 'Rebuild the grepai index';
  assert.equal(line('fresh')?.tone, 'ok');
  assert.match(line('fresh')?.text ?? '', /^up to date · 5/);
  assert.deepEqual(line('fresh')?.actions, [stop]);
  assert.equal(line('stale')?.tone, 'attention');
  assert.match(line('stale')?.text ?? '', /^stale — frozen for 3/);
  assert.deepEqual(line('stopped'), { tone: 'broken', text: 'watcher stopped', actions: [restart] }, 'an older daemon sends no supervision');
  assert.deepEqual(line('never'), { tone: 'attention', text: 'never indexed', actions: ['Index the project (grepai index)'] });
  assert.equal(line('asleep')?.tone, 'neutral', 'asleep, an index left cold is expected');
  assert.deepEqual(line('crashing'), { tone: 'broken', text: 'watcher keeps crashing, automatic restart paused', actions: [restart, rebuild] });
  assert.deepEqual(line('retrying'), { tone: 'broken', text: 'watcher stopped', actions: [restart] });
  assert.equal(line('nofolder'), null, 'no folder, and no error to name about it');
  assert.deepEqual(line('gone'), { tone: 'attention', text: 'folder not found · /srv/gone', actions: [] });

  await act(async () => { unmount(); });
  assert.deepEqual(slots.slotEntries('project.signal'), [], 'the line leaves with the package');
});

test('what the index asks reaches the band, quiet on a project asleep', async (t) => {
  const { calls, readProblems, act, click, line } = await browser(t, [
    watcher('fresh', 'running'), watcher('stopped', 'stopped'), watcher('never', 'not-indexed'), watcher('asleep', 'stopped'),
    watcher('crashing', 'stopped', { supervision: crashed }),
  ]);
  assert.deepEqual(readProblems('fresh'), []);
  assert.deepEqual(readProblems('asleep'), []);
  const [stopped] = readProblems('stopped');
  assert.deepEqual([stopped?.key, stopped?.tone, stopped?.order, stopped?.action?.label], ['grepai:watcher-stopped', 'broken', 50, 'Restart the grepai watcher']);
  const [never] = readProblems('never');
  assert.deepEqual([never?.key, never?.tone, never?.order], ['grepai:never-indexed', 'attention', 60]);

  // A watcher the daemon gave up on usually fails on a damaged index: rebuilt on its own project, restarted by the band.
  const [crashing] = readProblems('crashing');
  assert.equal(crashing?.action?.label, 'Rebuild the grepai index');
  await act(async () => { await crashing?.bulk?.run?.(); });
  assert.ok(calls.includes('POST /api/ui/grepai/crashing/start'));

  await act(async () => { await stopped?.bulk?.run?.(); });
  assert.ok(calls.includes('POST /api/ui/grepai/stopped/start'));
  assert.deepEqual(readProblems('stopped'), [], 'the new state is shown at once');
  await click('never', 'Index the project (grepai index)');
  assert.ok(calls.includes('POST /api/ui/grepai/never/init'));
  assert.equal(line('never')?.tone, 'ok');
});
