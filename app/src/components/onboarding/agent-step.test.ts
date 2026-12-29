import assert from 'node:assert/strict';
import test from 'node:test';
import {
  agentConfigPath, createMainAgent, loadMainAgent, MAIN_AGENT_NAME_PATH,
} from './agent-create';

type Call = { url: string; method: string; body: unknown };
type Answer = (call: Call) => Response | undefined;

/** The daemon behind the proxy, as the step reads and writes it. `override` answers first. */
function daemon(override: Answer = () => undefined): { calls: Call[]; fetcher: (input: string, init?: RequestInit) => Promise<Response> } {
  const calls: Call[] = [];
  return {
    calls,
    fetcher: async (input, init) => {
      const call: Call = { url: input, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined };
      calls.push(call);
      const special = override(call);
      if (special) return special;
      if (call.url === '/api/ui/setup/main-agent') return Response.json({ status: 'pending', available: true, name: '_main', named: false });
      if (call.url === '/api/ui/agents/_main') return Response.json({ name: '_main', backend: 'claude', model: 'opus', skills: ['timon-task'], mcp_servers: ['sentry'], look: null });
      if (call.url === MAIN_AGENT_NAME_PATH) return Response.json({ name: String((call.body as { name: string }).name).toLowerCase() });
      if (call.method === 'PATCH') return Response.json({ ok: true });
      return Response.json({ error: 'not_found' }, { status: 404 });
    },
  };
}

test('the creation names the agent, then writes its config on the name the daemon answered', async () => {
  const d = daemon();
  const result = await createMainAgent('Nova', { look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, directives: 'Never push.' }, d.fetcher);
  assert.deepEqual(result, { ok: true, name: 'nova' });
  assert.deepEqual(d.calls.map((c) => `${c.method} ${c.url}`), ['POST /api/ui/setup/main-agent/name', 'PATCH /api/ui/agents/nova/config']);
  assert.deepEqual(d.calls[0]?.body, { name: 'Nova' });
  assert.deepEqual(d.calls[1]?.body, { look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, directives: 'Never push.' });
  assert.equal(agentConfigPath('a b'), '/api/ui/agents/a%20b/config');
});

test('a refused name writes nothing else; a refused config is told apart', async () => {
  const taken = daemon((c) => (c.url === MAIN_AGENT_NAME_PATH ? Response.json({ error: 'name_taken' }, { status: 409 }) : undefined));
  assert.deepEqual(await createMainAgent('Nova', { look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'none' }, directives: 'Never push.' }, taken.fetcher), { ok: false, error: 'name_taken', stage: 'name' });
  assert.equal(taken.calls.length, 1);
  const odd = daemon((c) => (c.url === MAIN_AGENT_NAME_PATH ? Response.json({ error: 'kaboom' }, { status: 500 }) : undefined));
  assert.equal((await createMainAgent('Nova', { look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'none' }, directives: 'Never push.' }, odd.fetcher)).ok, false);
  const badConfig = daemon((c) => (c.method === 'PATCH' ? Response.json({ error: 'look.acc: unknown value' }, { status: 400 }) : undefined));
  assert.deepEqual(await createMainAgent('Nova', { look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'none' }, directives: 'Never push.' }, badConfig.fetcher), { ok: false, error: 'configFailed', stage: 'config' });
});

test('the main agent is read as it stands; an unreachable daemon is an empty agent', async () => {
  const state = await loadMainAgent(daemon().fetcher);
  assert.deepEqual(state, { name: '_main', named: false, look: null, role: null, backend: 'claude' });
  const down = await loadMainAgent(async () => { throw new Error('offline'); });
  assert.equal(down.name, null);
});

/* ---------- The step, rendered ---------- */

type Dom = { window: Window & typeof globalThis };

async function withDom<T>(run: (dom: Dom, react: typeof import('react')) => Promise<T>): Promise<T> {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/onboarding?step=agent', pretendToBeVisual: true });
  // Reduced motion: no live mascot loop, and the step moves on without waiting for the jump.
  Object.defineProperty(dom.window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }),
  });
  const globals = globalThis as Record<string, unknown>;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Node', 'MutationObserver', 'Event', 'KeyboardEvent', 'getComputedStyle', 'XMLSerializer']) {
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

type Rendered = {
  destinations: string[];
  host: HTMLElement; calls: Call[]; nexts: () => number; react: typeof import('react'); dom: Dom;
  /** The page loaded again: a new step, the same tab's session storage. */
  reload: () => Promise<void>;
};

async function renderStep(run: (r: Rendered) => Promise<void>, override?: Answer): Promise<void> {
  await withDom(async (dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { OnboardingProvider } = await import('./onboarding-context');
    const { AgentStep } = await import('./steps/agent');
    const fake = daemon(override);
    const savedFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => fake.fetcher(String(input), init)) as typeof fetch;
    let nexts = 0;
    const destinations: string[] = [];
    const nav = {
      step: 'agent' as const, direction: 1 as const,
      next: () => { nexts += 1; }, back: () => undefined, goTo: (id: string) => { destinations.push(id); },
      setLanguage: async (tag: string) => tag, setBackHandler: () => undefined, skip: () => undefined, setOutcome: () => undefined,
    };
    const host = document.getElementById('root');
    assert.ok(host);
    let root = createRoot(host);
    const mount = async (): Promise<void> => {
      await React.act(async () => { root.render(React.createElement(OnboardingProvider, { value: nav }, React.createElement(AgentStep))); });
      await settle(React);
    };
    const reload = async (): Promise<void> => {
      await React.act(async () => { root.unmount(); });
      root = createRoot(host);
      await mount();
    };
    try {
      await mount();
      await run({ host, calls: fake.calls, destinations, nexts: () => nexts, react: React, dom, reload });
    } finally {
      await React.act(async () => { root.unmount(); });
      globalThis.fetch = savedFetch;
    }
  });
}

const settle = (react: typeof import('react'), ms = 20): Promise<void> => react.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const q = <T extends Element = HTMLElement>(host: HTMLElement, selector: string): T => {
  const el = host.querySelector<T>(selector) ?? document.querySelector<T>(selector);
  assert.ok(el, `${selector} is on screen`);
  return el;
};
const click = async (r: Rendered, selector: string): Promise<void> => {
  await r.react.act(async () => { q<HTMLElement>(r.host, selector).click(); });
  await settle(r.react);
};
const patchOf = (calls: readonly Call[]): Record<string, unknown> | undefined => calls.find((c) => c.method === 'PATCH')?.body as Record<string, unknown> | undefined;

test('one screen opens on custom and keeps its drawn name across all five jobs', async () => {
  await renderStep(async (r) => {
    const input = q<HTMLInputElement>(r.host, '[data-agent-name]');
    const name = input.value;
    assert.ok(name);
    assert.equal(q(r.host, '[data-preset][aria-pressed=true]').dataset.preset, 'custom');
    assert.equal(q<HTMLButtonElement>(r.host, '[data-create]').disabled, false);
    assert.equal(r.host.querySelectorAll('[data-preset]').length, 5);
    assert.equal(r.host.querySelectorAll('button[data-shape]').length, 7);
    assert.equal(r.host.querySelectorAll('button[data-color]').length, 8);
    assert.equal(r.host.querySelectorAll('[data-surprise]').length, 1);
    assert.ok(!r.host.querySelector('[data-view], [data-recommended], [data-customise], [data-model], code'));
    assert.doesNotMatch(r.host.textContent ?? '', /opus|permission|profile/i);
    assert.ok(!r.calls.some((c) => /profile|catalog|skills|mcp/.test(c.url)));
    for (const [preset, acc] of Object.entries({ assist: 'clipboard', code: 'coffee', watch: 'telescope', write: 'quill', custom: 'none' })) {
      await click(r, `[data-preset="${preset}"]`);
      assert.equal(input.value, name);
      assert.equal(q(r.host, '[data-mascot]').dataset.acc, acc);
    }
    await click(r, '[data-create]');
    assert.match(String(patchOf(r.calls)?.directives), /^Onboarding preset: custom\n/);
    assert.equal(r.nexts(), 1);
  });
});

test('surprise draws both, then the typed name and chosen look survive a new job and reach the daemon', async () => {
  await renderStep(async (r) => {
    const input = q<HTMLInputElement>(r.host, '[data-agent-name]');
    const name = input.value;
    const shape = q(r.host, 'button[data-shape][aria-pressed=true]').dataset.shape;
    await click(r, '[data-surprise]');
    assert.notEqual(input.value, name);
    assert.notEqual(q(r.host, 'button[data-shape][aria-pressed=true]').dataset.shape, shape);
    await r.react.act(async () => {
      Object.getOwnPropertyDescriptor(r.dom.window.HTMLInputElement.prototype, 'value')?.set?.call(input, 'Nova');
      input.dispatchEvent(new r.dom.window.Event('input', { bubbles: true }));
    });
    await click(r, 'button[data-shape="gem"]');
    await click(r, '[data-color="#3fa9ff"]');
    await click(r, '[data-preset="code"]');
    assert.equal(input.value, 'Nova');
    assert.equal(q(r.host, '[data-create]').textContent, 'Bring Nova to life');
    await click(r, '[data-create]');
    assert.deepEqual(r.calls.find((c) => c.url === MAIN_AGENT_NAME_PATH)?.body, { name: 'Nova' });
    assert.deepEqual(patchOf(r.calls)?.look, { shape: 'gem', color: '#3fa9ff', eyes: 'code', acc: 'coffee' });
    assert.match(String(patchOf(r.calls)?.directives), /^Onboarding preset: code\n/);
    assert.equal(r.nexts(), 1);
  });
});

test('a reload keeps the job, the name and the look being chosen, until the agent is made or the instance is another one', async () => {
  let account = 'u1';
  await renderStep(async (r) => {
    const chosen = (): Record<string, string | undefined> => ({
      name: q<HTMLInputElement>(r.host, '[data-agent-name]').value,
      preset: q(r.host, '[data-preset][aria-pressed=true]').dataset.preset,
      shape: q(r.host, 'button[data-shape][aria-pressed=true]').dataset.shape,
      color: q(r.host, 'button[data-color][aria-pressed=true]').dataset.color,
    });
    const drawn = chosen().name;
    await r.reload();
    assert.equal(chosen().name, drawn, 'a drawn name nobody changed is kept too');
    await r.react.act(async () => {
      const input = q<HTMLInputElement>(r.host, '[data-agent-name]');
      Object.getOwnPropertyDescriptor(r.dom.window.HTMLInputElement.prototype, 'value')?.set?.call(input, 'Zelda');
      input.dispatchEvent(new r.dom.window.Event('input', { bubbles: true }));
    });
    await click(r, '[data-preset="write"]');
    await click(r, 'button[data-shape="gem"]');
    await click(r, 'button[data-color="#3fa9ff"]');
    const mine = { name: 'Zelda', preset: 'write', shape: 'gem', color: '#3fa9ff' };
    assert.deepEqual(chosen(), mine);
    await r.reload();
    assert.deepEqual(chosen(), mine);

    account = 'u2';
    await r.reload();
    assert.notEqual(chosen().name, 'Zelda', 'an instance reset under the tab starts afresh');
    assert.equal(chosen().preset, 'custom');

    await click(r, '[data-create]');
    assert.equal(r.nexts(), 1);
    assert.equal(r.dom.window.sessionStorage.length, 0, 'the agent is made: nothing left to remember');
  }, (c) => (c.url === '/api/ui/auth/me' ? Response.json({ user: { id: account }, needsSetup: false }) : undefined));
});

test('styling the code mascot keeps only the chosen part when switching jobs', async () => {
  for (const [selector, expected] of [
    ['button[data-shape="gem"]', { shape: 'gem', color: '#ffc233' }],
    ['button[data-color="#3fa9ff"]', { shape: 'hex', color: '#3fa9ff' }],
  ] as const) {
    await renderStep(async (r) => {
      await click(r, '[data-preset="code"]');
      await click(r, selector);
      await click(r, '[data-preset="watch"]');
      await click(r, '[data-create]');
      assert.deepEqual(patchOf(r.calls)?.look, { ...expected, eyes: 'pill', acc: 'telescope' });
    });
  }
});

test('a 401 while naming or configuring the agent leads to sign-in without completing creation', async () => {
  for (const method of ['POST', 'PATCH']) {
    await renderStep(async (r) => {
      await click(r, '[data-create]');
      assert.deepEqual(r.destinations, ['signin']);
      assert.ok(!r.host.querySelector('[data-create-hint]'));
      assert.equal(r.nexts(), 0);
      if (method === 'POST') assert.equal(patchOf(r.calls), undefined);
    }, (call) => call.method === method ? new Response(null, { status: 401 }) : undefined);
  }
});

test('a refused name is said on the step, which stays', async () => {
  await renderStep(async (r) => {
    await click(r, '[data-create]');
    await settle(r.react, 40);
    assert.ok(q(r.host, '[data-create-hint][role="alert"]').textContent);
    assert.equal(patchOf(r.calls), undefined, 'nothing else written');
    assert.equal(r.nexts(), 0);
    assert.equal(q<HTMLButtonElement>(r.host, '[data-create]').disabled, false, 'it can be tried again');
  }, (c) => (c.url === MAIN_AGENT_NAME_PATH ? Response.json({ error: 'name_taken' }, { status: 409 }) : undefined));
});

test('the mascot slot gets the saved appearance and follows the selected job', async () => {
  const React = await import('react');
  const { register, resetSlotsForTests, AGENT_MASCOT_SLOT } = await import('@/lib/plugin-host/slots');
  const { useAgentMascot } = await import('@/components/mascot/agent-mascot-context');
  resetSlotsForTests();
  function Replacement() {
    const mascot = useAgentMascot();
    return React.createElement('span', { 'data-preview': mascot?.label, 'data-tool': mascot?.look.acc });
  }
  const dispose = register({ slot: AGENT_MASCOT_SLOT, pluginId: 'acme-mascot' }, Replacement);
  const look = { shape: 'bean', color: '#123456', eyes: 'wink', acc: 'none' };
  try {
    await renderStep(async (r) => {
      await click(r, '[data-preset="watch"]');
      assert.equal(q(r.host, '[data-preview="Ziggy"]').dataset.tool, 'telescope');
      await click(r, '[data-create]');
      assert.deepEqual(patchOf(r.calls)?.look, { ...look, acc: 'telescope' });
    }, ({ url }) => {
      if (url === '/api/ui/setup/main-agent') return Response.json({ name: 'Ziggy', named: true });
      if (url === '/api/ui/agents/Ziggy') return Response.json({ look });
    });
  } finally {
    dispose();
    resetSlotsForTests();
  }
});
