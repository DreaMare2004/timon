/**
 * The onboarding's frame, rendered: "Continue" walks the steps, "Back"
 * walks them back (a step's own sub-view first, a skipped step skipped both
 * ways), the dots and the address follow, and a reload reopens the step. With
 * the real card and guard: a stand-in that leaves the page installs nothing.
 */
import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import test from 'node:test';
import { t } from '@/lib/i18n';
import type { ComponentType } from 'react';
import type { OnboardingStepEntry } from './steps/registry';

type Dom = { window: Window & typeof globalThis };

async function withDom<T>(url: string, run: (dom: Dom, react: typeof import('react')) => Promise<T>): Promise<T> {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url, pretendToBeVisual: true });
  const globals = globalThis as Record<string, unknown>;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'MutationObserver', 'Event', 'getComputedStyle']) {
    install(key, key === 'window' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  try {
    return await run(dom as unknown as Dom, React);
  } finally {
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globals[key];
    }
  }
}

/** How many times the shell left the onboarding (`finish`, the TIMs page in the product). */
let finished = 0;

/** What the shell told the funnel, one `screen action` (and its detail) per line. */
let reports: string[] = [];

/** `open`: every step mounts; `closed`: the steps that need the service wait (the real guard's rule). */
type GateMode = 'open' | 'closed';

/** What the daemon says of the account: made, none yet, or no answer. */
type Account = 'made' | 'none' | 'down';

async function renderShell(
  url: string,
  run: (host: HTMLElement, click: (el: Element | null | undefined) => Promise<void>, dom: Dom) => Promise<void>,
  gateMode: GateMode = 'open',
  account: Account = 'made',
): Promise<void> {
  await withDom(url, async (dom, React) => {
    const savedFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      if (String(input) !== '/api/ui/auth/me') return new Response(null, { status: 404 });
      if (account === 'down') return Response.json({ error: 'down' }, { status: 503 });
      return Response.json(account === 'none' ? { user: null, needsSetup: true } : { user: { id: 'u1' }, needsSetup: false });
    }) as typeof fetch;
    const { createRoot } = await import('react-dom/client');
    const { OnboardingShell } = await import('./onboarding-shell');
    const { useOnboarding, useOnboardingBack } = await import('./onboarding-context');
    const { stepNeedsService } = await import('@/lib/setup-plan');
    const h = React.createElement;

    // The real guard calls the daemon; this one holds the same steps, or none.
    function gate({ step, children }: { step: string; children: React.ReactNode }): React.ReactElement {
      if (gateMode === 'closed' && stepNeedsService(step)) return h('p', { 'data-gate': step }, 'waiting for the service');
      return h(React.Fragment, null, children);
    }

    const plain = (id: string): ComponentType => function Plain() {
      const { next } = useOnboarding();
      return h('section', { 'data-step': id }, h('button', { 'data-next': '', onClick: next }, 'next'));
    };
    // A step with a sub-view: "Back" closes the sub-view before leaving the step.
    function WithSubView() {
      const { next } = useOnboarding();
      const [sub, setSub] = React.useState(false);
      useOnboardingBack(() => {
        if (!sub) return false;
        setSub(false);
        return true;
      });
      return h('section', { 'data-step': 'account', 'data-sub': sub ? 'open' : 'closed' },
        h('button', { 'data-open-sub': '', onClick: () => setSub(true) }, 'sub'),
        h('button', { 'data-next': '', onClick: next }, 'next'));
    }
    // "Choose your LLM" says how the person went on before leaving.
    function Llm() {
      const { next, setOutcome } = useOnboarding();
      return h('section', { 'data-step': 'llm' }, h('button', {
        'data-next': '', onClick: () => { setOutcome({ llmChoice: 'local', connection: 'unknown' }); next(); },
      }, 'next'));
    }
    const steps = [
      { id: 'splash', Component: plain('splash') },
      { id: 'account', Component: WithSubView },
      { id: 'llm', Component: Llm },
      { id: 'profile', Component: plain('profile') },
      { id: 'agent', Component: plain('agent') },
    ] as const;

    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    const click = async (el: Element | null | undefined): Promise<void> => {
      assert.ok(el, 'element to click');
      await React.act(async () => { (el as HTMLElement).click(); });
    };
    try {
      const report = (screen: string, action: string, detail?: object): void => {
        reports.push(detail ? `${screen} ${action} ${JSON.stringify(detail)}` : `${screen} ${action}`);
      };
      await React.act(async () => { root.render(h(OnboardingShell, { steps, gate, companions: [() => h('aside', { 'data-companion': '' })], report, finish: () => { finished += 1; } })); });
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
      await run(host, click, dom);
    } finally {
      await React.act(async () => { root.unmount(); });
      globalThis.fetch = savedFetch;
    }
  });
}

const shown = (host: HTMLElement): string | null => host.querySelector('[data-step]')?.getAttribute('data-step') ?? null;
const dots = (host: HTMLElement): string[] => Array.from(host.querySelectorAll('[data-dot]')).map((el) => el.getAttribute('data-dot') ?? '');
const backButton = (host: HTMLElement): HTMLButtonElement | undefined =>
  Array.from(host.querySelectorAll('button')).find((b) => !b.hasAttribute('data-next') && !b.hasAttribute('data-open-sub') && !b.hasAttribute('data-mascot-style'));
const styleToggle = (host: HTMLElement): Element | null => host.querySelector('[data-mascot-style-toggle]');

test('"Continue" walks the steps; the dots and the address follow', async () => {
  await renderShell('http://localhost/onboarding', async (host, click, dom) => {
    assert.equal(shown(host), 'splash');
    assert.deepEqual(dots(host), [], 'no dots on the welcome');
    assert.equal(backButton(host), undefined, 'nothing to go back to');
    assert.ok(styleToggle(host), 'the 3D / 2D switch sits by the light/dark one on the welcome');
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), 'account');
    assert.equal(styleToggle(host), null, 'only on the welcome: the mascot step has its own');
    assert.deepEqual(dots(host), ['current', 'todo', 'todo', 'todo']);
    assert.equal(dom.window.location.search, '?step=account');
    await click(host.querySelector('[data-next]'));
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), 'profile');
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), 'agent');
    assert.deepEqual(dots(host), ['done', 'done', 'done', 'current']);
    finished = 0;
    await click(host.querySelector('[data-next]'));
    assert.equal(finished, 1, 'creating the agent leaves for the TIMs page');
  });
});

test('old URLs resume without showing the splash', async () => {
  for (const id of ['chat', 'discover']) {
    finished = 0;
    await renderShell('http://localhost/onboarding?step=' + id, async (host) => {
      assert.equal(finished, 1);
      assert.equal(shown(host), null);
    });
  }
  await renderShell('http://localhost/onboarding?step=background', async (host) => {
    assert.equal(shown(host), 'account');
  });
  await renderShell('http://localhost/onboarding?step=profile', async (host) => {
    assert.equal(shown(host), 'profile');
  });
});

test('with no account, every address past the account opens the account; with one, or no answer, each keeps its step', async () => {
  const table: Record<string, { none: string; made: string | null }> = {
    '': { none: 'splash', made: 'splash' },
    '?step=nope': { none: 'splash', made: 'splash' },
    '?step=account': { none: 'account', made: 'account' },
    '?step=background': { none: 'account', made: 'account' },
    '?step=llm': { none: 'account', made: 'llm' },
    '?step=llm&from=welcome': { none: 'account', made: 'llm' },
    '?step=agent': { none: 'account', made: 'agent' },
    '?step=profile': { none: 'account', made: 'profile' },
    // `null`: the onboarding is left for the welcome.
    '?step=discover': { none: 'account', made: null },
    '?step=chat': { none: 'account', made: null },
  };
  for (const [search, expected] of Object.entries(table)) {
    for (const account of ['none', 'made', 'down'] as const) {
      finished = 0;
      const step = account === 'none' ? expected.none : expected.made;
      await renderShell(`http://localhost/onboarding${search}`, async (host, _click, dom) => {
        assert.equal(shown(host), step, `${search} · ${account}`);
        assert.equal(finished, step === null ? 1 : 0, `${search} · ${account}`);
        if (account !== 'none' || step !== 'account') return;
        if (search !== '?step=background') assert.equal(dom.window.location.search, '?step=account', 'a reload opens the same');
        assert.deepEqual(dots(host), ['current', 'todo', 'todo', 'todo'], 'the whole flow is ahead, even from the welcome\'s address');
      }, 'open', account);
    }
  }
});

test('Back from a resumed agent goes to the question, the AI and then the language choice', async () => {
  await renderShell('http://localhost/onboarding?step=agent', async (host, click) => {
    assert.equal(shown(host), 'agent');
    await click(backButton(host));
    assert.equal(shown(host), 'profile');
    await click(backButton(host));
    assert.equal(shown(host), 'llm');
    await click(backButton(host));
    assert.equal(shown(host), 'splash');
  });
});

test('the AI step reopened by the welcome is alone: both ways out return to the welcome, never to the agent step', async () => {
  for (const way of ['next', 'back'] as const) {
    finished = 0;
    await renderShell('http://localhost/onboarding?step=llm&from=welcome', async (host, click, dom) => {
      assert.equal(shown(host), 'llm');
      assert.deepEqual(dots(host), [], 'no agent step to announce');
      assert.ok(!host.querySelector('[data-companion]'), 'nothing left to install');
      await click(way === 'next' ? host.querySelector('[data-next]') : backButton(host));
      assert.equal(finished, 1, way);
      assert.equal(shown(host), 'llm', 'the agent card is not opened again');
      assert.equal(dom.window.location.search, '?step=llm&from=welcome', 'a reload reopens the same');
    });
  }
});

test('Back closes a sub-view before leaving the account', async () => {
  await renderShell('http://localhost/onboarding?step=account', async (host, click) => {
    await click(host.querySelector('[data-open-sub]'));
    assert.equal(host.querySelector('[data-step]')?.getAttribute('data-sub'), 'open');
    await click(backButton(host));
    assert.equal(shown(host), 'account');
    assert.equal(host.querySelector('[data-step]')?.getAttribute('data-sub'), 'closed');
    await click(backButton(host));
    assert.equal(shown(host), 'splash');
  });
});

test('the guard keeps the agent step closed while the service is not ready; the other steps pass', async () => {
  await renderShell('http://localhost/onboarding?step=llm', async (host, click) => {
    assert.equal(shown(host), 'llm', 'the AI step needs no service');
    assert.ok(host.querySelector('[data-companion]'), 'the preparation goes on beside the first pass');
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), 'profile', 'nor does the question');
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), null, 'the agent step is not mounted');
    assert.equal(host.querySelector('[data-gate]')?.getAttribute('data-gate'), 'agent');
    assert.deepEqual(dots(host), ['done', 'done', 'done', 'current'], 'the frame stays: dots and "Back"');
    await click(backButton(host));
    assert.equal(shown(host), 'profile', '"Back" still leaves a closed step');
  }, 'closed');
});

/**
 * The real "Preparing Timon" card and guard against a fake daemon: what the
 * page asked, in order — `/api/ui/onboarding` actions, the configuration
 * write, and the moment the stand-in left (`left:<hash>`).
 */
async function renderPrepared(
  url: string,
  steps: readonly OnboardingStepEntry[],
  session?: 'anonymous' | 'signed-in',
): Promise<string[]> {
  return withDom(url, async (dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { OnboardingShell } = await import('./onboarding-shell');
    const { PreparationCard } = await import('./preparation-card');
    const { ServiceGate } = await import('./service-gate');
    const events: string[] = [];
    let configured = false;
    let installed = false;
    const json = (body: unknown, status = 200): Response =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const path = String(input);
      if (path === '/api/ui/auth/me') return json({ user: session === 'anonymous' ? null : { id: 'u1' }, needsSetup: false });
      if (session) return json({}, 401);
      if (path === '/api/ui/capabilities') return json({ firstRun: !configured });
      if (path === '/api/ui/doctor') {
        return json({ platform: 'linux', supervisor: 'systemd-user', linux: null, binaries: [], blockers: [], desktop: false });
      }
      if (path === '/api/ui/native-browser/capabilities') return json({ available: false });
      if (path === '/api/ui/setup/resume') return json({ present: false });
      if (path === '/api/ui/setup') {
        events.push('write-config');
        configured = true;
        return json({ ok: true });
      }
      if (path === '/api/ui/onboarding') {
        const { action } = JSON.parse(String(init?.body)) as { action: string };
        events.push(action);
        if (action === 'install-service') installed = true;
        return json({ ok: installed, installed });
      }
      return json({}, 404);
    };
    const onHash = (): void => { events.push(`left:${dom.window.location.hash}`); };
    dom.window.addEventListener('hashchange', onHash);
    const saved = globalThis.fetch;
    globalThis.fetch = fakeFetch as typeof fetch;
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    try {
      await React.act(async () => {
        root.render(React.createElement(OnboardingShell, { steps, companions: [PreparationCard], gate: ServiceGate }));
      });
      for (let i = 0; i < 8; i += 1) {
        await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
      }
      if (session === 'anonymous') {
        assert.ok(host.querySelector('[data-onboarding-signin] input[type="password"]'));
        assert.ok(host.textContent?.includes(t('loginPage.sessionExpired')));
        assert.equal(dom.window.location.search, '?step=signin&from=agent');
      } else if (session === 'signed-in') {
        assert.equal(dom.window.location.search, '?step=agent');
        assert.ok(host.textContent?.includes(t('onboarding.preparation.gate.waitTitle')));
      }
      return events;
    } finally {
      await React.act(async () => { root.unmount(); });
      globalThis.fetch = saved;
    }
  });
}

// A hash stands for the screen a stand-in opens: jsdom loads no document.
async function standIns(): Promise<OnboardingStepEntry[]> {
  const { legacyStep } = await import('./steps/legacy-step');
  return [
    { id: 'account', Component: legacyStep('#login'), leavesPage: true },
    { id: 'agent', Component: legacyStep('#setup-agent'), leavesPage: true },
  ];
}

test('a stand-in that opens another screen starts no background install', async () => {
  const events = await renderPrepared('http://localhost/onboarding?step=account', await standIns());
  assert.deepEqual(events, ['left:#login'], 'nothing asked of the daemon from a page about to unload');
});

test('a service 401 on the agent step opens sign-in only when the session is gone', async () => {
  const { ONBOARDING_STEPS } = await import('./steps/registry');
  for (const session of ['anonymous', 'signed-in'] as const) {
    await renderPrepared('http://localhost/onboarding?step=agent', ONBOARDING_STEPS, session);
  }
});

// Last: the page's store is shared by the module, and this one finishes preparation.
test('a stand-in agent step leaves only once the service is installed and the configuration written', async () => {
  const events = await renderPrepared('http://localhost/onboarding?step=agent', await standIns());
  const install = events.indexOf('install-service');
  const write = events.indexOf('write-config');
  const left = events.indexOf('left:#setup-agent');
  assert.ok(install >= 0 && write > install && left > write, events.join(' → '));
});

test('the funnel hears each screen once per display, and how it was left', async () => {
  reports = [];
  await renderShell('http://localhost/onboarding', async (host, click) => {
    assert.deepEqual(reports, ['splash viewed']);
    await click(host.querySelector('[data-next]'));
    // A sub-view's own "Back" stays on the screen: nothing to report.
    await click(host.querySelector('[data-open-sub]'));
    await click(backButton(host));
    await click(backButton(host));
    assert.equal(shown(host), 'splash');
    await click(host.querySelector('[data-next]'));
    await click(host.querySelector('[data-next]'));
    await click(host.querySelector('[data-next]'));
    await click(host.querySelector('[data-next]'));
    assert.equal(shown(host), 'agent');
    await click(host.querySelector('[data-next]'));
  });
  assert.deepEqual(reports, [
    'splash viewed', 'splash completed',
    'account viewed', 'account back',
    'splash viewed', 'splash completed',
    'account viewed', 'account completed',
    'llm viewed', 'llm completed {"llmChoice":"local","connection":"unknown"}',
    'profile viewed', 'profile completed',
    'agent viewed', 'agent completed',
  ]);
});

test('a failing reporter never holds the onboarding', async () => {
  await withDom('http://localhost/onboarding', async (_dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { OnboardingShell } = await import('./onboarding-shell');
    const { useOnboarding } = await import('./onboarding-context');
    const h = React.createElement;
    const Plain = (id: string) => function Plain() {
      const { next } = useOnboarding();
      return h('section', { 'data-step': id }, h('button', { 'data-next': '', onClick: next }, 'next'));
    };
    const steps = [{ id: 'splash', Component: Plain('splash') }, { id: 'account', Component: Plain('account') }] as const;
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    const report = (): void => { throw new Error('analytics down'); };
    const pass = ({ children }: { children: React.ReactNode }) => h(React.Fragment, null, children);
    try {
      await React.act(async () => { root.render(h(OnboardingShell, { steps, gate: pass, companions: [], report })); });
      await React.act(async () => { (host.querySelector('[data-next]') as HTMLElement).click(); });
      assert.equal(shown(host), 'account');
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  });
});
