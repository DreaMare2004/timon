import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLocale, setLocale, t } from '@/lib/i18n';
import type { InstallJob, ProviderCli } from '@/lib/provider-clis';
import { waitUntil } from '@/lib/test-wait';
import { formatList } from '@/lib/intl';
import { startingMode } from './ai-setup';
import { aiChoices, EMPTY_INVENTORY, LEGAL_LINKS, llmOutcome, localChoice, modelName, skipOutcome, splitAtSlots } from './llm-choice';

function cli(name: string, over: Partial<ProviderCli> = {}): ProviderCli {
  return {
    name, label: name, brand: null, path: null, bundled: false, signedIn: null, installable: true,
    installCommand: `curl -fsSL https://${name}.invalid/install | bash`, installDocs: null, signInCommand: `${name} login`,
    signInThen: null, seedsMainAgent: true, version: null, latest: null, updateAvailable: false, unsupportedVersion: false, ...over,
  };
}

const openCode = cli('opencode', { label: 'OpenCode', seedsMainAgent: false, signInNeeded: false, versionBound: true });
/** What the daemon says of the four AIs shown first. */
const FEATURED = { claude: { label: 'Claude', order: 1 }, codex: { label: 'ChatGPT', order: 2 }, copilot: { label: 'GitHub Copilot', order: 3 }, agy: { label: 'Google Gemini', order: 4 } };
const connected = cli('claude', { label: 'Claude Code', path: '/bin/claude', signedIn: true, featured: FEATURED.claude });
/** The daemon's order, nothing installed. */
const NOTHING: ProviderCli[] = [
  cli('claude', { label: 'Claude Code', featured: FEATURED.claude }), cli('codex', { label: 'Codex', featured: FEATURED.codex }), cli('grok', { label: 'Grok' }),
  cli('agy', { label: 'Antigravity', featured: FEATURED.agy }), cli('copilot', { label: 'Copilot CLI', featured: FEATURED.copilot }), openCode,
  cli('hermes-acp', { label: 'Hermes', installable: false, installCommand: null, installDocs: 'https://hermes.invalid/docs' }),
];
const codexMissing = cli('codex', { label: 'Codex', featured: FEATURED.codex });
const grok = cli('grok', { label: 'Grok', path: '/bin/grok' });
const backend = (id: string, models: string[] = []) => ({
  id, label: id, defaultModel: models[0] ?? null, models: models.map((slug) => ({ slug, label: slug })),
});

test('confirmed connections first, unknown and signed-out CLIs never qualify', () => {
  const inventory = { ...EMPTY_INVENTORY, backends: [backend('claude'), backend('grok'), backend('opencode')] };
  const signedOut = { ...grok, signedIn: false };
  for (const list of [[openCode], [openCode, grok], [{ ...openCode, path: '/bin/opencode' }, signedOut]]) {
    const choices = aiChoices(list, inventory, null);
    assert.equal(choices.selected, undefined);
    assert.equal(choices.ready, undefined);
    assert.equal(choices.rows.length, list.length, 'OpenCode is a row like the others');
  }
  const state = aiChoices([cli('pi'), grok, connected, openCode], inventory, 'pi');
  assert.deepEqual(state.rows.map((c) => c.name), ['claude', 'pi', 'grok', 'opencode'], 'the featured ones, then the daemon’s order');
  assert.equal(state.selected, 'claude');
  assert.equal(aiChoices([{ ...connected, unsupportedVersion: true }], inventory, null).selected, undefined);
  assert.deepEqual(aiChoices(NOTHING, inventory, null).rows.slice(0, 4).map((c) => [c.label, c.program]),
    [['Claude', 'Claude Code'], ['ChatGPT', 'Codex'], ['GitHub Copilot', 'Copilot CLI'], ['Google Gemini', 'Antigravity']]);
  assert.deepEqual(llmOutcome(state.picks.get('claude')!, 'connected'), { llmChoice: 'plan', backend: 'claude', connection: 'ok' });
  assert.equal(llmOutcome({ backend: '/private/path', model: null }, 'connected').backend, undefined);
  assert.equal(skipOutcome(null).failureCode, 'unreachable');
  assert.equal(skipOutcome([openCode, signedOut]).failureCode, 'signed_out');
  assert.equal(skipOutcome([openCode]).failureCode, 'not_installed');
});

test('a CLI that cannot tell its sign-in is chosen by the person only, never counted as ready', () => {
  const inventory = { ...EMPTY_INVENTORY, backends: [backend('claude'), backend('grok', ['grok-4'])] };
  assert.equal(aiChoices([openCode, grok], inventory, null).ready, undefined);
  const chosen = aiChoices([openCode, grok], inventory, 'grok');
  assert.deepEqual(chosen.ready, { backend: 'grok', model: 'grok-4' });
  assert.equal(chosen.picks.size, 0);
  assert.equal(llmOutcome(chosen.ready!, 'unproven').connection, 'unknown');
  // Known to be signed out: there is nothing the person could know better.
  assert.equal(aiChoices([openCode, { ...grok, signedIn: false }], inventory, 'grok').ready, undefined);
});

test('a CLI chooses the profile its own program runs, not one that shares its name', () => {
  const inventory = { ...EMPTY_INVENTORY, backends: [backend('kimi', ['api']), backend('kimi-code', ['code'])], binaries: [
    { cmd: 'claude', backends: ['claude', 'kimi'], path: '/bin/claude', pinned: false, pin: null },
    { cmd: 'kimi', backends: ['kimi-code'], path: '/bin/kimi', pinned: false, pin: null },
  ] };
  const state = aiChoices([cli('kimi', { path: '/bin/kimi', signedIn: true })], inventory, null);
  assert.deepEqual(state.ready, { backend: 'kimi-code', model: 'code' });
});

test('the starting mode is the backend’s default, and never bypass', () => {
  const withoutJudge = { supportedPermissionModes: ['plan', 'default', 'acceptEdits', 'bypassPermissions'] };
  const backends = [backend('claude'), { ...backend('antigravity'), ...withoutJudge }, { ...backend('opencode'), ...withoutJudge }];
  assert.equal(startingMode({ backend: 'claude', model: null }, backends), 'auto');
  assert.equal(startingMode({ backend: 'antigravity', model: null }, backends), 'acceptEdits');
  assert.equal(startingMode({ backend: 'opencode', model: null }, backends), 'acceptEdits');
});

test('an installed OpenCode is chosen by the person, on its own default model; a 2.x copy never', () => {
  const entry = { ...backend('opencode'), defaultModel: 'opencode/some-model', models: [
    { slug: 'opencode/some-model', label: 'Some Model (default)', presetLabel: 'Some Model' }, { slug: 'other', label: 'other' },
  ] };
  const inventory = { ...EMPTY_INVENTORY, backends: [entry] };
  const installed = { ...openCode, path: '/bin/opencode' };
  assert.equal(aiChoices([installed], inventory, undefined).ready, undefined);
  const { ready, unproven } = aiChoices([installed], inventory, 'opencode');
  assert.ok(unproven.has('opencode'));
  assert.deepEqual(ready, { backend: 'opencode', model: 'opencode/some-model' });
  assert.equal(modelName(ready, inventory.backends), 'Some Model');
  assert.equal(modelName({ backend: 'opencode', model: 'other' }, inventory.backends), 'other');
  assert.equal(modelName({ backend: 'grok', model: null }, inventory.backends), undefined);
  assert.equal(aiChoices([{ ...installed, unsupportedVersion: true }], inventory, 'opencode').ready, undefined);
});

test('Ollama requires a running server with a downloaded model and the CLI that runs the agent', () => {
  const catalog = [{ ...backend('ollama-cloud', ['cloud']), brand: 'ollama' }];
  const binary = { cmd: 'codex', backends: ['ollama-local'], path: '/bin/codex', pinned: false, pin: null };
  assert.equal(localChoice(catalog, [binary], ['model']).installed, false);
  catalog.push({ ...backend('ollama-local'), brand: 'ollama' });
  for (const models of [[], ['gpt:cloud', 'gpt:20b-cloud'], ['nomic-embed-text:latest', 'embeddinggemma:latest', 'bge-m3:latest', 'all-minilm:22m']]) {
    assert.deepEqual(localChoice(catalog, [binary], models), { installed: true });
  }
  assert.equal(localChoice(catalog, [{ ...binary, path: null }], ['qwen']).needsRunner, 'codex');
  const local = localChoice(catalog, [binary], ['qwen']);
  assert.deepEqual(local.pick, { backend: 'ollama-local', model: 'qwen' });
  assert.equal(aiChoices([], { ...EMPTY_INVENTORY, local }, null).selected, 'Ollama');
});

test('lists are joined the way the language joins them', () => {
  assert.equal(formatList(['Claude Code', 'Codex', 'Grok Build'], 'or', 'en'), 'Claude Code, Codex, or Grok Build');
  assert.equal(formatList(['Claude Code', 'Codex', 'Grok Build'], 'or', 'fr'), 'Claude Code, Codex ou Grok Build');
  assert.equal(formatList(['Claude Code', 'Codex'], 'and', 'fr'), 'Claude Code et Codex');
  assert.equal(formatList(['Codex'], 'and', 'en'), 'Codex');
});

test('the legal sentence is cut around its two links, in every language', () => {
  const before = getLocale();
  try {
    for (const tag of ['en', 'fr']) {
      setLocale(tag);
      const parts = splitAtSlots((vars) => t('onboarding.account.legal', vars), ['terms', 'privacy']);
      assert.deepEqual(parts.filter((p) => p.kind === 'slot').map((p) => (p.kind === 'slot' ? p.name : '')), ['terms', 'privacy'], tag);
      assert.ok(parts.every((p) => p.kind === 'slot' || !p.text.includes('\u0000')), tag);
    }
  } finally {
    setLocale(before);
  }
  assert.match(LEGAL_LINKS.terms, /^https:\/\//);
  assert.match(LEGAL_LINKS.privacy, /^https:\/\//);
});

test('an AI that just failed is never preselected, connected or not', () => {
  const codex = cli('codex', { label: 'Codex', path: '/bin/codex', signedIn: true });
  const inventory = { ...EMPTY_INVENTORY, backends: [backend('claude'), backend('codex'), backend('grok'), backend('opencode')] };
  const after = (failed: string | null) => ({ chosen: null, reopened: true, failed });
  const only = aiChoices([codex, openCode], inventory, undefined, after('codex'));
  assert.equal(only.failed, 'codex');
  assert.equal(only.selected, undefined);
  assert.equal(aiChoices([codex, openCode], inventory, 'codex', after('codex')).selected, 'codex', 'a click still chooses it');
  assert.equal(aiChoices([codex, connected, openCode], inventory, undefined, after('codex')).selected, 'claude');
  assert.equal(aiChoices([{ ...codex, signedIn: false }, openCode], inventory, undefined, after('codex')).failed, 'codex', 'its sign-in expired');
  assert.equal(aiChoices([openCode], inventory, undefined, after('opencode')).failed, 'opencode');
  const local = { installed: true };
  const ollama = { ...inventory, local, backends: [{ ...backend('ollama-local'), brand: 'ollama' }] };
  assert.equal(aiChoices([openCode], ollama, undefined, after('ollama-local')).failed, 'Ollama', 'its server stopped');
});

type Server = { list: ProviderCli[]; requests: number;
  noOllama?: boolean;
  job?: InstallJob;
  /** What the version check answers. */
  checked?: ProviderCli[];
  /** The signed-in account; none (nothing is remembered) unless a test says so. */
  user?: string;
  /** The AI the main agent runs on. */
  agentBackend?: string;
  patch?: unknown; refuseSave?: boolean;
};

async function mountStep(server: Server, run: (ui: {
  click: (el: Element | null | undefined) => Promise<void>;
  until: (condition: () => boolean, what: string) => Promise<void>;
  $: (selector: string) => Element | null;
  text: () => string;
  steps: string[];
}) => Promise<void>, address = '?step=llm'): Promise<void> {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: `http://localhost/onboarding${address}`, pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'MutationObserver', 'Event', 'CustomEvent', 'DocumentFragment'] as const) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('getComputedStyle', dom.window.getComputedStyle.bind(dom.window));
  install('sessionStorage', dom.window.sessionStorage);
  // The header's mascots are live: their shared frame runs on the window's clock.
  install('requestAnimationFrame', dom.window.requestAnimationFrame.bind(dom.window));
  install('cancelAnimationFrame', dom.window.cancelAnimationFrame.bind(dom.window));
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (input: string, init?: RequestInit) => {
    const url = String(input);
    if (url === '/api/ui/plugins') return Response.json({ plugins: [] });
    if (url === '/api/ui/backends/provider-clis') {
      server.requests += 1;
      return Response.json({ backends: server.list, jobs: {}, updateCheck: true });
    }
    if (/\/provider-clis\/[^/]+\/install$/.test(url)) {
      if (init?.method === 'POST') server.job = { name: url.split('/').at(-2)!, command: 'install', state: 'running', startedAt: 1, finishedAt: null, lines: [], dropped: 0, result: null };
      return Response.json({ job: server.job });
    }
    if (url === '/api/ui/backends/provider-clis/check') return Response.json({ backends: server.checked ?? server.list, jobs: {}, updateCheck: true });
    if (url === '/api/ui/backends/catalog') return Response.json({ backends: [
      backend('claude', ['sonnet']), backend('grok'), backend('codex', ['chat']),
      { ...backend('opencode', ['opencode/some-model']), supportedPermissionModes: ['plan', 'default', 'acceptEdits', 'bypassPermissions'] },
      ...(server.noOllama ? [] : [{ ...backend('ollama-local'), brand: 'ollama' }]),
    ] });
    if (url === '/api/ui/backends/binaries') return Response.json({ binaries: [] });
    if (url === '/api/ui/backends/custom/test') return Response.json({ outcome: 'ok', models: [] });
    if (url === '/api/ui/auth/me' && server.user) return Response.json({ user: { id: server.user }, needsSetup: false });
    if (url === '/api/ui/agents/seed' && server.agentBackend) return Response.json({ name: 'seed', backend: server.agentBackend });
    if (url === '/api/ui/setup/main-agent') return Response.json({ name: 'seed', status: 'pending' });
    if (url === '/api/ui/agents/seed/config' && init?.method === 'PATCH') {
      server.patch = JSON.parse(String(init.body));
      return Response.json({}, { status: server.refuseSave ? 409 : 200 });
    }
    return new Response(null, { status: 404 });
  });
  const React = await import('react');
  install('React', React);
  const before = getLocale();
  setLocale('en');
  const { createRoot } = await import('react-dom/client');
  const { OnboardingShell } = await import('./onboarding-shell');
  const { useOnboarding } = await import('./onboarding-context');
  const { LlmStep } = await import('./steps/llm');
  const h = React.createElement;
  const steps: string[] = [];
  const plain = (id: string) => function Plain() {
    const { step } = useOnboarding();
    React.useEffect(() => { steps.push(step); }, [step]);
    return h('section', { 'data-step': id });
  };
  const host = document.getElementById('root')!;
  const root = createRoot(host);
  try {
    await React.act(async () => {
      root.render(h(OnboardingShell, {
        steps: [
          { id: 'splash', Component: plain('splash') },
          { id: 'llm', Component: LlmStep },
          { id: 'profile', Component: plain('profile') },
          { id: 'agent', Component: plain('agent') },
        ],
        // Exercise the AI choices independently of service installation at the agent step.
        gate: ({ children }) => h(React.Fragment, null, children),
        companions: [],
      }));
    });
    await run({
      click: async (el) => {
        assert.ok(el, 'element to click');
        await React.act(async () => { (el as HTMLElement).click(); });
      },
      until: (condition, what) => waitUntil(React.act, condition, what),
      $: (selector) => host.querySelector(selector),
      text: () => host.textContent ?? '',
      steps,
    });
  } finally {
    await React.act(async () => { root.unmount(); });
    setLocale(before);
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
}

const shownRows = (): (string | null)[] =>
  Array.from(document.querySelectorAll('[data-provider-row]')).map((row) => row.getAttribute('data-provider-row'));
const backButton = (): Element | null =>
  Array.from(document.querySelectorAll('button')).find((b) => b.textContent === t('onboarding.back')) ?? null;

test('a new user without any AI sees what to install, no free offer, and can go on', async () => {
  const server: Server = { list: NOTHING, noOllama: true, requests: 0 };
  await mountStep(server, async (ui) => {
    await ui.until(() => !!ui.$('[data-anyway]'), 'a way on');
    assert.deepEqual(shownRows(), ['claude', 'codex', 'copilot', 'agy']);
    assert.match(ui.$('[data-provider-row="codex"]')!.textContent!, /ChatGPT/);
    assert.equal(ui.$('[data-provider-row="codex"] [data-provider-program]')?.textContent, 'Codex');
    assert.ok(!ui.$('[data-ollama]'));
    await ui.click(ui.$('[data-more]'));
    assert.deepEqual(shownRows(), ['claude', 'codex', 'copilot', 'agy', 'grok', 'opencode', 'hermes-acp']);
    assert.ok(ui.$('[data-ollama]'));
    // A vendor's page opened from the list: the row waits for the person, folded list or not.
    await ui.click(ui.$('section[aria-label="Hermes"] a'));
    await ui.click(ui.$('[data-more]'));
    assert.deepEqual(shownRows(), ['claude', 'codex', 'copilot', 'agy', 'hermes-acp']);
    assert.match(ui.$('section[aria-label="Hermes"]')!.textContent!, /page that just opened/);
    assert.doesNotMatch(ui.text(), /free|DeepSeek/i);
    assert.match(ui.text(), /won’t answer/);
    await ui.click(ui.$('[data-anyway]'));
    await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step');
    assert.equal(server.patch, undefined);
  });
});

test('one list selects the connected AI, folds missing tools and keeps Ollama without a model unselected', async () => {
  const server: Server = { list: [grok, connected, codexMissing, cli('pi'), openCode], requests: 0 };
  await mountStep(server, async (ui) => {
    await ui.until(() => !!ui.$('[data-continue]'), 'ready');
    assert.match(ui.$('h1')!.textContent!, /AI/);
    assert.equal(ui.$('[data-provider-row]')?.getAttribute('data-provider-row'), 'claude');
    assert.ok(ui.$('[data-provider-row="claude"] [aria-pressed=true]'));
    assert.equal(ui.$('[data-ollama] a'), null);
    assert.match(ui.$('[data-ollama]')!.textContent!, /Installed/);
    assert.deepEqual(shownRows(), ['claude', 'codex', 'grok'], 'the featured ones, then what this machine has');
    await ui.click(ui.$('[data-more]'));
    assert.ok(ui.$('[data-provider-row="pi"]'));
    await ui.click(ui.$('[data-continue]'));
    await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step');
    assert.deepEqual(server.patch, { backend: 'claude', model: 'sonnet', permission_mode: 'auto' });
  });
});

test('a sign-in with unknown status is not ready: its row signs in, and the person can go on', async () => {
  await mountStep({ list: [openCode, grok], requests: 0 }, async (ui) => {
    await ui.until(() => !!ui.$('[data-anyway]'), 'a way on');
    assert.match(ui.$('[data-provider-row="grok"]')!.textContent!, /Sign in/);
    assert.equal(ui.$('[data-continue]'), null);
    await ui.click(backButton());
    await ui.until(() => !!ui.$('[data-step="splash"]'), 'welcome');
  });
});

test('the person can say an AI that cannot tell is signed in, and take it back', async () => {
  const server: Server = { list: [openCode, grok], requests: 0 };
  await mountStep(server, async (ui) => {
    await ui.until(() => !!ui.$('[data-unproven="grok"]'), 'the row’s second way');
    await ui.click(ui.$('[data-unproven="grok"]'));
    assert.ok(ui.$('[data-continue]'));
    await ui.click(ui.$('[data-provider-row="grok"] [aria-pressed=true]'));
    assert.match(ui.$('[data-provider-row="grok"]')!.textContent!, /Sign in/);
    assert.ok(ui.$('[data-anyway]'));
    await ui.click(ui.$('[data-unproven="grok"]'));
    await ui.click(ui.$('[data-continue]'));
    await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step');
    assert.deepEqual(server.patch, { backend: 'grok', model: null, permission_mode: 'auto' });
  });
});

test('an AI installed from the list keeps its place, and OpenCode asks for no sign-in', async () => {
  const server: Server = { list: NOTHING, requests: 0 };
  await mountStep(server, async (ui) => {
    await ui.until(() => !!ui.$('[data-more]'), 'the list');
    await ui.click(ui.$('[data-more]'));
    const row = () => ui.$('section[aria-label="OpenCode"]');
    assert.equal(row()?.querySelector('button')?.textContent, 'Install');
    await ui.click(row()?.querySelector('button'));
    assert.match(row()!.textContent!, /Installing: this can take a few minutes/, 'said before the daemon answers');
    const before = shownRows();
    server.list = NOTHING.map((entry) => entry.name === 'opencode' ? { ...entry, path: '/bin/opencode', version: '1.19.6' } : entry);
    server.job = { ...server.job!, state: 'succeeded', finishedAt: 2, result: { ok: true, command: null, reason: null } };
    await ui.until(() => /OpenCode is installed/.test(row()?.textContent ?? ''), 'what happened');
    assert.deepEqual(shownRows(), before, 'no row moved');
    assert.doesNotMatch(row()!.textContent!, /Sign in|signed in|copied/);
    await ui.until(() => row()?.querySelector('button')?.textContent === 'Select', 'the one gesture left');
    await ui.click(row()?.querySelector('button'));
    assert.match(ui.$('[data-model]')!.textContent!, /will use opencode\/some-model/);
    assert.ok(ui.$('[data-continue]'));
  });
});

test('OpenCode already there says the model it will run, and is saved like any other', async () => {
  const server: Server = { list: [{ ...openCode, path: '/bin/opencode', version: '1.19.6' }], requests: 0, refuseSave: true };
  await mountStep(server, async (ui) => {
    await ui.until(() => !!ui.$('[data-provider-row="opencode"] [aria-pressed=false]'), 'nothing to sign in to: it is chosen at once');
    assert.ok(!ui.$('[data-model]'));
    await ui.click(ui.$('[data-provider-row="opencode"] [aria-pressed=false]'));
    assert.match(ui.$('[data-model]')!.textContent!, /will use opencode\/some-model/);
    await ui.click(ui.$('[data-continue]'));
    await ui.until(() => !!ui.$('[role=alert]'), 'a refused write');
    assert.match(ui.text(), /save your choice/);
    assert.equal(ui.$('[data-step="profile"]'), null, 'it never advances silently');
    server.refuseSave = false;
    await ui.click(ui.$('[data-continue]'));
    await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step');
    assert.deepEqual(server.patch, { backend: 'opencode', model: 'opencode/some-model', permission_mode: 'acceptEdits' });
  });
});

test('OpenCode 2 is never offered, even when its version is known late', async () => {
  const late = { ...openCode, path: '/bin/opencode' };
  const server: Server = { list: [late], checked: [{ ...late, version: '2.6.7', unsupportedVersion: true }], requests: 0 };
  await mountStep(server, async (ui) => {
    await ui.until(() => /2\.6\.7/.test(ui.text()), 'the version it cannot run');
    assert.ok(!ui.$('[data-provider-row="opencode"] [aria-pressed]'));
    assert.ok(ui.$('[data-anyway]'));
  });
});

const codexRow = cli('codex', { label: 'Codex', path: '/bin/codex', signedIn: true });

test('reopened after a failure, the AI that failed is not selected and says so', async () => {
  const from = '?step=llm&from=welcome';
  await mountStep({ list: [codexRow, openCode], requests: 0, agentBackend: 'codex' }, async (ui) => {
    await ui.until(() => !!ui.$('[data-anyway]'), 'a way on');
    assert.equal(ui.$('[aria-pressed=true]'), null);
    assert.equal(ui.$('[data-just-failed="codex"]')?.textContent, 'Codex just failed.');
    assert.equal(ui.$('[data-continue]'), null);
    await ui.click(ui.$('[data-provider-row="codex"] [aria-pressed=false]'));
    assert.ok(ui.$('[data-continue]'), 'it can still be tried again');
  }, from);
  await mountStep({ list: [codexRow, connected, openCode], requests: 0, agentBackend: 'codex' }, async (ui) => {
    await ui.until(() => !!ui.$('[data-continue]'), 'another AI is ready');
    assert.ok(ui.$('[data-provider-row="claude"] [aria-pressed=true]'));
  }, from);
});

test('Back from the next step shows the AI picked before, OpenCode included, for that account only', async () => {
  const back = async (server: Server, pickIt: string, then: (ui: { $: (selector: string) => Element | null }) => void): Promise<void> => {
    await mountStep(server, async (ui) => {
      await ui.until(() => !!ui.$(pickIt), pickIt);
      await ui.click(ui.$(pickIt));
      if (!ui.$('[data-step="profile"]') && ui.$('[data-continue]')) await ui.click(ui.$('[data-continue]'));
      await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step');
      await ui.click(backButton());
      await ui.until(() => !!ui.$('[data-continue]'), 'the earlier choice');
      then(ui);
      // The instance was reset: another account, nothing chosen.
      if (server.user !== 'u1') return;
      await ui.click(ui.$('[data-continue]'));
      await ui.until(() => !!ui.$('[data-step="profile"]'), 'the next step again');
      server.user = 'u2';
      await ui.click(backButton());
      await ui.until(() => !!ui.$('[data-anyway], [data-continue]'), 'a first visit');
      assert.equal(ui.$('[data-provider-row="opencode"] [aria-pressed=true]'), null);
    });
  };
  await back({ list: [{ ...openCode, path: '/bin/opencode', version: '1.19.6' }], requests: 0, user: 'u1' }, '[data-provider-row="opencode"] [aria-pressed=false]', (ui) => {
    assert.ok(ui.$('[data-provider-row="opencode"] [aria-pressed=true]'), 'a choice made before is kept');
  });
  await back({ list: [connected, codexRow, openCode], requests: 0, user: 'u1' }, '[data-provider-row="codex"] [aria-pressed=false]', (ui) => {
    assert.ok(ui.$('[data-provider-row="codex"] [aria-pressed=true]'), 'not the first connected one');
  });
});
