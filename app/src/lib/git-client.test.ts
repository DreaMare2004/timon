/**
 * The browser half of the `git` package, from the shipped `lib/client.js`: the
 * three cards of a chat, their place and the one the installation can hide, and
 * the git line of a project with the problem it reports.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { Capabilities } from '@/lib/capabilities';
import type { GitDashboard, GitRemote } from '@/lib/git-store';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

const dashboard: GitDashboard = {
  ok: true, repo: '/srv/acme', base: 'main', currentBranch: 'main', staged: [], unstaged: ['README.md'], untracked: [],
  branches: ['main', 'feat/login'].map((name) => ({ name, current: name === 'main', merged: false, ahead: 0, behind: 0, lastCommitTs: 0, lastCommitSubject: '', worktree: false })),
};
const remote: GitRemote = {
  slug: 'acme', state: 'ahead', cwd: '/srv/acme', branch: 'main', remote_name: 'origin', remote_count: 1,
  remote: 'git@github.com:acme/acme.git', remote_web: null, upstream: 'origin/main', compare_ref: null,
  branch_published: true, ahead: 3, behind: 0, dirty: 1, has_commits: true, last_commit_at: null, fetched_at: null,
  gh_available: true, gh_account: null, default_repo_name: null, branches: [],
};

function caps(hidden: string[] = []): Capabilities {
  return {
    edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false },
    ui: { hidden, home: '/' }, modules: [],
  };
}

async function browser(t: TestContext, answers: { hidden?: string[] }) {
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
    if (url === '/api/ui/auth/me') return Response.json({ user: null, can: { 'projects:manage': true } });
    if (url === '/api/ui/git/repos?slug=acme') return Response.json({ repos: [{ path: '', name: 'acme' }] });
    if (url === '/api/ui/git?slug=acme') return Response.json(dashboard);
    if (url === '/api/ui/git-remote/acme') return Response.json({ git: remote });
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
  const client = await packageClient('git');
  const unmount = mountBundledClients(null, [client]);
  t.after(unmount);
  return { dom, calls, slots, unmount, rereadCapabilities: () => fetchCapabilities(true), answers };
}

test('the line says where a project stands, and its commits to push reach the band', async (t) => {
  const { dom, slots } = await browser(t, {});
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { ProjectSignalSlot } = await import('@/components/project-signal/project-signal');
  const { readProblems } = await import('@/components/project-signal/problems');
  assert.deepEqual(slots.slotEntries('project.signal').map((e) => `${e.pluginId}:${e.key}`), ['git:git']);
  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  await React.act(async () => { root.render(React.createElement(ProjectSignalSlot, { project: 'acme', mode: 'card' })); });
  await waitUntil(React.act, () => !!host.textContent?.includes('main · ↑3 · 1 uncommitted'), 'the state of the repository');
  assert.deepEqual(readProblems('acme').map((p) => [p.key, p.tone, p.count, p.order]), [['git:push', 'attention', 3, 20]]);
  await React.act(async () => root.unmount());
});

test('the cards keep the places they had as a module, and only Publish follows `ui.hidden`', async (t) => {
  const { slots, unmount, rereadCapabilities, answers } = await browser(t, {});
  const cards = () => slots.slotEntries('chat.right.widget').filter((e) => e.pluginId === 'git');
  await rereadCapabilities();
  assert.deepEqual(cards().map((e) => [e.key, e.widget?.title]).sort(), [['branches', 'Branches'], ['graph', 'Graph'], ['publish', 'Publish']]);
  for (const card of cards()) {
    assert.deepEqual(card.widget?.formerIds?.slice(0, 2), [`plugin:@timon/git:${card.key}`, 'plugin:@timon/git:repository']);
  }
  answers.hidden = ['chat.panel.git-remote'];
  await rereadCapabilities();
  assert.deepEqual(cards().map((e) => e.key).sort(), ['branches', 'graph'], 'hidden by the configuration');
  unmount();
  assert.equal(cards().length, 0);
});

test('Branches shows the working tree and the branches of the chat\'s project', async (t) => {
  const { dom, slots } = await browser(t, {});
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { ChatRailProvider } = await import('@/components/chat/chat-rails');
  const { markConversationShown } = await import('@/lib/load-priority');
  markConversationShown();
  const Branches = slots.slotEntries('chat.right.widget').find((e) => e.pluginId === 'git' && e.key === 'branches')!.Component;
  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  await React.act(async () => {
    root.render(React.createElement(ChatRailProvider, { value: { agentId: 'acme.coder', slug: 'acme' } as never, info: null, children: React.createElement(Branches) }));
  });
  await waitUntil(React.act, () => !!host.textContent?.includes('feat/login'), 'the branches');
  assert.match(host.textContent ?? '', /README\.md/);
  await React.act(async () => root.unmount());
});
