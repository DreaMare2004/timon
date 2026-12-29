/**
 * The main agent's welcome on the TIMs page: which chat the page shows, where
 * the conversation resumes, and the welcome rendered (jsdom) against a fake
 * daemon and a fake conversation — the first question is asked without a model,
 * the setup mission starts once, on the answer, and a reload finds it instead of
 * starting another; an answer no AI took waits and leaves by itself; its end releases the app without leaving the page
 * and keeps the conversation on screen; an unnamed agent goes back to the agent
 * step; a start refused offers to try again; skipping hands back the plain chat.
 * A later visit reopens the welcome as it ended while it is the TIM's latest
 * conversation, never one the reader skipped.
 */
import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ComponentType } from 'react';
import { chatStepEntry, POLL_MS } from '@/components/onboarding/setup-chat';
import { readResume } from './setup-entry';
import { mainAgentChatMode, fetchEndedWelcome } from './ended-welcome';
import type { WelcomeConversationProps } from './main-agent-welcome';

test('the main TIM shows its welcome while the daemon holds it, and for the rest of the visit once it was on screen', () => {
  const pending = { firstRun: false, mainAgentOnboarding: true };
  const done = { firstRun: false, mainAgentOnboarding: false };
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: pending, welcomeAgent: null }), 'welcome');
  assert.equal(mainAgentChatMode({ selected: 'ada', main: 'nova', caps: pending, welcomeAgent: null }), 'chat', 'another TIM keeps its plain chat');
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: done, welcomeAgent: null, ended: null }), 'chat', 'a later visit, the welcome not the latest: the plain chat');
  const ended = { agent: 'nova', missionId: 'm1' };
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: done, welcomeAgent: null, ended }), 'ended', 'a later visit: the welcome as it ended');
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: done, welcomeAgent: null }), 'hold', 'no flash of the plain chat while it is looked up');
  assert.equal(mainAgentChatMode({ selected: 'ada', main: 'nova', caps: done, welcomeAgent: null }), 'chat', 'another TIM never waits for it');
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: done, welcomeAgent: 'nova' }), 'welcome', 'ended in front of the reader: the same conversation stays');
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: null, welcomeAgent: null }), 'hold', 'no flash of the plain chat before the welcome');
  assert.equal(mainAgentChatMode({ selected: 'ada', main: 'nova', caps: null, welcomeAgent: null }), 'chat');
  assert.equal(mainAgentChatMode({ selected: 'nova', main: 'nova', caps: { firstRun: true, mainAgentOnboarding: true }, welcomeAgent: null }), 'chat');
});

test('the welcome resumes the open conversation, starts it for a named agent, sends an unnamed one back', () => {
  const named = { status: 'pending' as const, available: true, name: 'nova', named: true };
  assert.deepEqual(chatStepEntry(named, { agent: 'nova', missionId: 'm1' }), { kind: 'chat', agent: 'nova', missionId: 'm1' });
  assert.deepEqual(chatStepEntry(named, { agent: 'other', missionId: 'm1' }), { kind: 'startChat', agent: 'nova' });
  assert.deepEqual(chatStepEntry({ ...named, named: false }, null), { kind: 'unnamed' });
  assert.deepEqual(chatStepEntry({ ...named, status: 'complete' }, null), { kind: 'done' });
});

type Call = { url: string; method: string; body: unknown };
type Dom = { window: Window & typeof globalThis };

async function withDom<T>(run: (dom: Dom, react: typeof import('react')) => Promise<T>): Promise<T> {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/bots?agent=nova', pretendToBeVisual: true });
  const globals = globalThis as Record<string, unknown>;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('self', dom.window);
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Node', 'MutationObserver', 'Event', 'getComputedStyle', 'sessionStorage', 'localStorage']) {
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

type Answer = { question: string; options: string[]; choice?: string; text?: string };
const GIVEN: Answer = { question: 'Hello Camille! What are we writing?', options: ['A delicate email', 'A LinkedIn post', 'The minutes of a meeting'], choice: 'A LinkedIn post' };

type DaemonState = {
  /** What it holds of the first question; `GIVEN` when absent (the welcome starts at once), `null` while it waits. */
  answer?: Answer | null;
  /** The next starts never reach it. */
  unreachable?: boolean;
  named: boolean; status: 'pending' | 'complete'; tour?: boolean; chat: 'ok' | 'refused'; skip?: boolean;
  /** What a refused start says of the AI. */
  failure?: { ai: string; reason: string; cli?: string; resets_at?: number };
  /** The provider cards the daemon lists. */
  clis?: object[];
  /** The conversation's mission is dead. */
  ended?: boolean;
  /** The usage limit its AI met. */
  limit?: { ai: string; resets_at: number | null } | null;
  /** The conversation a start opens; `mission-1` when absent. */
  opens?: string;
  /** Conversations this daemon has never heard of: the instance was reset. */
  unknown?: string[];
  pendingStatus?: Promise<Response>;
};

function daemon(state: DaemonState): { calls: Call[]; fetcher: (input: string, init?: RequestInit) => Promise<Response> } {
  const calls: Call[] = [];
  const held = (): Answer | null => (state.answer === undefined ? GIVEN : state.answer);
  return {
    calls,
    fetcher: async (input, init) => {
      const call: Call = { url: input, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined };
      calls.push(call);
      if (call.url === '/api/ui/setup/main-agent' && call.method === 'GET') {
        return Response.json({ status: state.status, available: true, name: 'nova', named: state.named, tour: state.tour ?? true, team: [], first: { preset: 'write', firstName: 'Camille', answer: held() } });
      }
      if (call.url === '/api/ui/setup/main-agent' && call.method === 'POST') {
        state.status = 'complete';
        return Response.json({ status: 'complete' });
      }
      if (call.url === '/api/ui/setup/main-agent/chat') {
        if (state.unreachable) throw new TypeError('Failed to fetch');
        state.answer = (call.body as { answer?: Answer }).answer ?? held();
        if (!state.answer) return Response.json({ error: 'answer_needed' }, { status: 409 });
        return state.chat === 'ok' ? Response.json({ mission_id: state.opens ?? 'mission-1', agent: 'nova' }, { status: 201 }) : Response.json({ error: 'chat_unavailable', failure: state.failure }, { status: 503 });
      }
      if (state.clis && call.url === '/api/ui/backends/provider-clis') return Response.json({ backends: state.clis, jobs: {}, updateCheck: true });
      if (state.pendingStatus && call.url.startsWith('/api/ui/missions/')) return state.pendingStatus;
      if (state.unknown?.some((id) => call.url.startsWith(`/api/ui/missions/${id}`))) return Response.json({ error: 'mission_not_found' }, { status: 404 });
      if (state.limit && call.url.startsWith('/api/ui/missions/')) return Response.json({ status: 'running', liveness: 'interrupted', usage_limit: state.limit });
      if (call.url.startsWith('/api/ui/missions/')) return Response.json(state.ended ? { status: 'failed', liveness: 'ended' } : { status: 'running', liveness: 'alive' });
      return Response.json({ error: 'not_found' }, { status: 404 });
    },
  };
}

type Rendered = {
  host: HTMLElement; calls: Call[]; react: typeof import('react'); state: DaemonState;
  props: () => WelcomeConversationProps | null; missions: () => string[]; unnamed: () => number; released: () => number; closed: () => number;
  /** The addresses "Choose another AI" went to. */
  chosen: string[];
};

async function renderWelcome(state: DaemonState, run: (r: Rendered) => Promise<void>, opts: { mounts?: number; browserFetch?: boolean } = {}): Promise<void> {
  await withDom(async (_dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { MainAgentWelcomeView } = await import('./main-agent-welcome');
    const { chooseAnotherAi, useSetupChat } = await import('@/components/onboarding/setup-chat');
    const chosen: string[] = [];
    const fake = daemon(state);
    const savedFetch = globalThis.fetch;
    // Like a browser's: refuses to be called as the method of anything but the window.
    globalThis.fetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
      if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation');
      return fake.fetcher(String(input), init);
    } as typeof fetch;
    let latest: WelcomeConversationProps | null = null;
    const Conversation: ComponentType<WelcomeConversationProps> = (props) => {
      latest = props;
      return React.createElement('div', { 'data-fake-conversation': props.missionId });
    };
    const missions: string[] = [];
    let unnamed = 0;
    let released = 0;
    let closed = 0;
    function Harness(): ReturnType<typeof React.createElement> {
      const chat = useSetupChat({ ...(opts.browserFetch ? {} : { fetcher: fake.fetcher }), leave: () => { released += 1; } });
      return React.createElement(MainAgentWelcomeView, {
        Conversation, chat,
        onMission: (_agent: string, id: string) => { missions.push(id); },
        onClosed: () => { closed += 1; },
        onUnnamed: () => { unnamed += 1; },
        onChooseAi: () => chooseAnotherAi((href) => { chosen.push(href); }),
      });
    }
    const host = document.getElementById('root');
    assert.ok(host);
    try {
      // `mounts` > 1: the page reloaded — a new root, the same tab's session storage.
      for (let mount = 1; mount <= (opts.mounts ?? 1); mount += 1) {
        const root = createRoot(host);
        await React.act(async () => { root.render(React.createElement(Harness)); });
        await settle(React);
        if (mount < (opts.mounts ?? 1)) {
          await React.act(async () => { root.unmount(); });
          continue;
        }
        try {
          await run({
            host, calls: fake.calls, react: React, state, props: () => latest,
            chosen, missions: () => missions, unnamed: () => unnamed, released: () => released, closed: () => closed,
          });
        } finally {
          await React.act(async () => { root.unmount(); });
        }
      }
    } finally {
      globalThis.fetch = savedFetch;
    }
  });
}

const settle = (react: typeof import('react'), ms = 30): Promise<void> => react.act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const starts = (calls: readonly Call[]): number => calls.filter((c) => c.method === 'POST' && c.url === '/api/ui/setup/main-agent/chat').length;

test('the welcome starts once on the named agent, from the answer, and its end keeps the conversation on the page', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ host, calls, react, props, missions, released, state }) => {
    assert.equal(starts(calls), 1, 'one setup mission');
    const conversation = props();
    assert.ok(conversation);
    assert.equal(conversation.agent, 'nova');
    assert.equal(conversation.missionId, 'mission-1');
    assert.deepEqual(missions(), ['mission-1'], 'the page learns which conversation to keep');
    assert.ok(host.querySelector('[data-fake-conversation="mission-1"]'));
    assert.ok(host.querySelector('[data-first-answer]')?.textContent?.includes(GIVEN.question), 'the answer, until the thread shows it');
    assert.ok(host.querySelector('[data-first-working]'), 'and the agent at work');
    assert.equal(host.querySelector('[data-welcome-escape]')?.getAttribute('data-welcome-escape'), 'quiet');
    assert.ok(host.textContent?.includes('Skip the welcome'));

    await react.act(async () => { conversation.onThreadShown(); });
    assert.ok(!host.querySelector('[data-first-question]') && !host.querySelector('[role="status"]'), 'the conversation takes the place');

    // `setup_finish {tour: true}`: the tour is armed, the app released, the conversation stays.
    state.status = 'complete';
    state.tour = true;
    await settle(react, 2700);
    const { autoTourArmed, disarmAutoTour } = await import('@/lib/guided-tour');
    assert.equal(autoTourArmed(), true, 'the tour starts beside the conversation');
    disarmAutoTour();
    await settle(react, 2600);
    assert.equal(released(), 1, 'the capabilities are read afresh: the gate lets go');
    assert.ok(host.querySelector('[data-fake-conversation="mission-1"]'), 'the TIM is still there to talk to');
    assert.ok(!host.querySelector('[data-welcome-escape]'), 'nothing left to skip');
    assert.equal(starts(calls), 1);
  });
});

test('a reload finds the conversation already open instead of starting another', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ calls, props }) => {
    assert.equal(starts(calls), 1, 'started on the first visit only');
    assert.equal(props()?.missionId, 'mission-1');
  }, { mounts: 2 });
});

test('a tab left open across a reset leaves the conversation the daemon lost, and starts the new one', async () => {
  const state: DaemonState = { named: true, status: 'pending', chat: 'ok' };
  await renderWelcome(state, async ({ host, react, calls, props }) => {
    assert.equal(props()?.missionId, 'mission-1');
    state.unknown = ['mission-1'];
    state.opens = 'mission-2';
    await settle(react, 2700);
    assert.equal(props()?.missionId, 'mission-2', 'the new instance\'s own welcome');
    assert.equal(starts(calls), 2);
    assert.ok(!host.querySelector('[data-welcome-escape] [role="alert"]'), 'nothing stopped, nothing to restart');
  });
});

test('a late second 404 for the lost welcome leaves the new conversation resumable', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let answer!: (response: Response) => void;
  const pendingStatus = new Promise<Response>((resolve) => { answer = resolve; });
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', pendingStatus }, async ({ react, calls, state, props }) => {
    assert.equal(readResume()?.missionId, 'mission-1');
    // The next poll discovers the reset before the first read returns.
    delete state.pendingStatus;
    state.unknown = ['mission-1'];
    state.opens = 'mission-2';
    await react.act(async () => { t.mock.timers.tick(POLL_MS); });
    assert.equal(calls.filter((call) => call.url.startsWith('/api/ui/missions/mission-1?')).length, 2);
    assert.equal(props()?.missionId, 'mission-2');
    assert.equal(readResume()?.missionId, 'mission-2');
    await react.act(async () => { answer(new Response(null, { status: 404 })); });
    assert.deepEqual(readResume(), { agent: 'nova', missionId: 'mission-2' });
    assert.equal(starts(calls), 2);
  });
});

test('a tab left open across a reset goes back to the agent step when the new instance has no agent yet', async () => {
  const state: DaemonState = { named: true, status: 'pending', chat: 'ok' };
  await renderWelcome(state, async ({ react, calls, unnamed }) => {
    state.unknown = ['mission-1'];
    state.named = false;
    await settle(react, 2700);
    assert.equal(unnamed(), 1);
    assert.equal(starts(calls), 1);
  });
});

test('a reload after a reset forgets the conversation this tab kept', async () => {
  await withDom(async () => {
    const { RESUME_KEY } = await import('@/components/onboarding/setup-entry');
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({ agent: 'nova', missionId: 'old' }));
    const fake = daemon({ named: true, status: 'pending', chat: 'ok', unknown: ['old'] });
    const React = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { useSetupChat } = await import('@/components/onboarding/setup-chat');
    const { readResume } = await import('@/components/onboarding/setup-entry');
    const seen: string[] = [];
    function Harness(): null {
      const { stage } = useSetupChat({ fetcher: fake.fetcher });
      if (stage.kind === 'chat') seen.push(stage.missionId);
      return null;
    }
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    await React.act(async () => { root.render(React.createElement(Harness)); });
    await settle(React);
    assert.ok(seen.length > 0 && seen.every((id) => id === 'mission-1'), 'the lost conversation never shows');
    assert.equal(readResume()?.missionId, 'mission-1');
    await React.act(async () => { root.unmount(); });
  });
});

test('the welcome reaches the daemon through the browser\'s own fetch', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ calls, props }) => {
    assert.equal(starts(calls), 1);
    assert.equal(props()?.missionId, 'mission-1');
  }, { browserFetch: true });
});

test('an agent not named yet goes back to the agent step, without starting a conversation', async () => {
  await renderWelcome({ named: false, status: 'pending', chat: 'ok' }, async ({ calls, unnamed }) => {
    assert.equal(unnamed(), 1);
    assert.equal(starts(calls), 0);
  });
});

test('a start refused offers to try again, and trying again opens the conversation', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'refused' }, async ({ host, react, props, state }) => {
    assert.ok(host.querySelector('[data-chat-unavailable]'));
    assert.equal(props(), null);
    state.chat = 'ok';
    const retry = Array.from(host.querySelectorAll('button')).find((b) => b.textContent === 'Try again');
    assert.ok(retry);
    await react.act(async () => { retry.click(); });
    await settle(react);
    assert.equal(props()?.missionId, 'mission-1');
  });
});

const click = (react: typeof import('react'), el: Element | null | undefined): Promise<void> => {
  assert.ok(el);
  return react.act(async () => { (el as HTMLElement).click(); });
};
const type = (react: typeof import('react'), field: HTMLTextAreaElement | null, text: string): Promise<void> => react.act(async () => {
  assert.ok(field);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field) as object, 'value')!.set!.call(field, text);
  field.dispatchEvent(new window.Event('input', { bubbles: true }));
});
const choice = (host: HTMLElement, label: string): Element | undefined =>
  Array.from(host.querySelectorAll('[data-ask-form] label')).find((el) => el.textContent?.includes(label))?.querySelector('input') ?? undefined;
const composer = (host: HTMLElement): HTMLTextAreaElement | null => host.querySelector('[data-setup-composer] textarea');
const posts = (calls: readonly Call[]) => calls.filter((c) => c.method === 'POST' && c.url === '/api/ui/setup/main-agent/chat').map((c) => c.body as { answer?: Answer; retry?: boolean; restart?: boolean });

test('the first question is on screen without a start; the choice starts the agent and shows at once', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', answer: null }, async ({ host, calls, react, props, state }) => {
    assert.equal(host.querySelector('[data-first-question]')?.getAttribute('data-first-question'), 'asked');
    assert.ok(host.querySelector('[data-ask-form]')?.textContent?.includes('Hello Camille! What are we writing?'));
    assert.equal(host.querySelectorAll('[data-ask-form] input[type="radio"]').length, 3);
    assert.equal(starts(calls), 0, 'no model runs');
    assert.equal(buttonNamed(host, 'Cancel'), undefined, 'nothing to cancel');
    assert.ok(composer(host) && !composer(host)!.disabled, 'the message box is ready');
    assert.ok(buttonNamed(host, 'Skip the welcome'));

    await click(react, choice(host, 'A LinkedIn post'));
    await click(react, host.querySelector('[data-ask-action="submit"]'));
    await settle(react);
    assert.deepEqual(posts(calls).map((p) => p.answer), [GIVEN]);
    assert.ok(host.querySelector('[data-first-answer]')?.textContent?.includes('A LinkedIn post'));
    assert.ok(host.querySelector('[data-first-working]'));
    assert.equal(props()?.missionId, 'mission-1');
    assert.deepEqual(state.answer, GIVEN);
  });
});

test('words typed in the message box answer it, and what follows waits in the conversation\'s own box', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', answer: null }, async ({ host, calls, react }) => {
    const { draftKey, loadDraft } = await import('@/lib/composer-draft');
    await type(react, composer(host), 'A birthday speech');
    await click(react, host.querySelector('[data-setup-composer] button[aria-label="Send"]'));
    assert.equal(composer(host)?.value, '');
    await settle(react);
    const { choice: _none, ...question } = GIVEN;
    assert.deepEqual(posts(calls).map((p) => p.answer), [{ ...question, text: 'A birthday speech' }]);
    await type(react, composer(host), 'and short');
    assert.equal(loadDraft(draftKey('nova', 'mission-1')), 'and short');
  });
});

test('a reload keeps the question while it waits, and never sends an answer again', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', answer: null }, async ({ host, calls }) => {
    assert.equal(host.querySelectorAll('[data-ask-form]').length, 1);
    assert.equal(starts(calls), 0);
  }, { mounts: 2 });
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ host, calls, props }) => {
    assert.equal(starts(calls), 1, 'the first visit\'s');
    assert.equal(props()?.missionId, 'mission-1');
    assert.ok(!host.querySelector('[data-first-question]'), 'the conversation shows its own thread');
  }, { mounts: 2 });
});

test('a question answered in another tab gives way to the same conversation', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', answer: null }, async ({ host, calls, react, props, state }) => {
    state.answer = GIVEN;
    await settle(react, 2700);
    assert.equal(props()?.missionId, 'mission-1');
    assert.deepEqual(posts(calls).map((p) => p.answer), [undefined], 'joined, not answered twice');
    assert.ok(!host.querySelector('[data-ask-form] input:not([disabled])'));
  });
});

test('a daemon out of reach loses no answer: kept by the tab, through a reload, and sent when it is back', async () => {
  const state: DaemonState = { named: true, status: 'pending', chat: 'ok', answer: null };
  await renderWelcome(state, async ({ host, calls, react, props }) => {
    state.unreachable = true;
    await click(react, choice(host, 'A LinkedIn post'));
    await click(react, host.querySelector('[data-ask-action="submit"]'));
    await settle(react);
    assert.ok(host.querySelector('[data-answer-kept]'));
    const { readSending } = await import('./first-answer');
    assert.deepEqual(readSending(), GIVEN);
    state.unreachable = false;
    await click(react, buttonNamed(host, 'Try again'));
    await settle(react);
    assert.deepEqual(posts(calls).map((p) => p.answer), [GIVEN, GIVEN]);
    assert.equal(props()?.missionId, 'mission-1');
    assert.equal(readSending(), null, 'the daemon has it');
  });
});

test('no AI ready: the answer is kept, and leaves by itself once the AI is signed in', async () => {
  const card = (signedIn: boolean) => ({
    name: 'codex', label: 'Codex', brand: null, path: '/bin/codex', bundled: false, signedIn, installable: true, installCommand: null, installDocs: null,
    signInCommand: 'codex login', signInThen: null, seedsMainAgent: true, version: null, latest: null, updateAvailable: false, unsupportedVersion: false,
  });
  const state: DaemonState = {
    named: true, status: 'pending', chat: 'refused', answer: null, clis: [card(false)], failure: { ai: 'Codex', reason: 'signed_out', cli: 'codex' },
  };
  await renderWelcome(state, async ({ host, calls, react, props }) => {
    await click(react, choice(host, 'A LinkedIn post'));
    await click(react, host.querySelector('[data-ask-action="submit"]'));
    await settle(react);
    assert.equal(host.querySelector('[data-answer-kept]')?.textContent, 'Your answer is kept. It will be sent as soon as an AI is ready.');
    await settle(react, 2700);
    assert.equal(starts(calls), 1, 'nothing is tried while it is not');
    state.clis = [card(true)];
    state.chat = 'ok';
    await settle(react, 2700);
    assert.equal(props()?.missionId, 'mission-1');
    assert.equal(starts(calls), 2);
    assert.deepEqual(state.answer, GIVEN);
  });
});

test('a conversation that died starts over on a click, from the same answer', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', ended: true }, async ({ host, calls, react, state, props }) => {
    state.opens = 'mission-2';
    state.ended = false;
    await click(react, buttonNamed(host, 'Restart the conversation'));
    await settle(react);
    assert.deepEqual(posts(calls).map((p) => p.restart), [undefined, true]);
    assert.equal(props()?.missionId, 'mission-2');
  });
});

const buttonNamed = (host: HTMLElement, name: string): HTMLButtonElement | undefined =>
  Array.from(host.querySelectorAll('button')).find((b) => b.textContent === name);

test('an AI that did not answer is named with the reason: try it again, or choose another one, never switched without a click', async () => {
  const state: DaemonState = { named: true, status: 'pending', chat: 'refused', failure: { ai: 'Ollama', reason: 'unreachable' } };
  await renderWelcome(state, async ({ host, react, calls, chosen, props }) => {
    assert.equal(host.querySelector('[role="alert"]')?.textContent, 'Ollama did not answer: its service is not responding right now.');
    assert.equal(calls.some((c) => c.url === '/api/ui/backends/provider-clis'), false, 'nothing to install: no tool cards');
    const retry = buttonNamed(host, 'Try again');
    assert.ok(retry);
    await react.act(async () => { retry.click(); });
    await settle(react);
    assert.equal(starts(calls), 2, 'the same start again');
    assert.ok(host.querySelector('[data-chat-unavailable="unreachable"]'));
    assert.deepEqual(calls.filter((c) => c.method !== 'GET' && c.url !== '/api/ui/setup/main-agent/chat'), [], 'the agent is left as it is');

    const choose = buttonNamed(host, 'Choose another AI');
    assert.ok(choose);
    await react.act(async () => { choose.click(); });
    assert.deepEqual(chosen, ['/onboarding?step=llm&from=welcome']);
    assert.equal(starts(calls), 2);
    assert.equal(props(), null);
  });
});

test('a refused first turn shows the reopening time and a click asks for another call', async () => {
  const failure = { ai: 'OpenCode', reason: 'limit', resets_at: Date.now() + 600_000 };
  await renderWelcome({ named: true, status: 'pending', chat: 'refused', failure }, async ({ host, calls, react }) => {
    assert.match(host.querySelector('[role="alert"]')!.textContent!, /available again: .*\d\d:\d\d/);
    await react.act(async () => { buttonNamed(host, 'Try again')!.click(); });
    await settle(react);
    const posts = calls.filter((c) => c.url === '/api/ui/setup/main-agent/chat');
    assert.deepEqual(posts.map((c) => (c.body as { retry?: boolean }).retry), [undefined, true]);
    assert.ok(host.querySelector('[data-chat-unavailable="limit"]'));
  });
});

test('an AI to sign in to keeps the tool cards; a reason this app does not know is said as unknown', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'refused', failure: { ai: 'Codex', reason: 'signed_out' } }, async ({ host, calls }) => {
    assert.equal(host.querySelector('[role="alert"]')?.textContent, 'Codex did not answer: it is not signed in.');
    assert.ok(calls.some((c) => c.url === '/api/ui/backends/provider-clis'));
  });
  await renderWelcome({ named: true, status: 'pending', chat: 'refused', failure: { ai: 'Codex', reason: 'from_a_newer_daemon' } }, async ({ host }) => {
    assert.equal(host.querySelector('[role="alert"]')?.textContent, 'Codex did not answer, and Timon could not tell why.');
  });
});

test('a refused welcome on OpenCode 2 explains the missing rules without recommending an update', async () => {
  const clis = [{ name: 'opencode', path: 'opencode', version: '2.6.7', unsupportedVersion: true, signInNeeded: false }];
  const failure = { ai: 'OpenCode', reason: 'unknown', cli: 'opencode' };
  await renderWelcome({ named: true, status: 'pending', chat: 'refused', clis, failure }, async ({ host }) => {
    const text = host.querySelector('[role="alert"]')?.textContent ?? '';
    assert.match(text, /rules.*Nothing was sent.*OpenCode 1\.x/);
    assert.doesNotMatch(text, /update|could not tell/i);
  });
});

test('the repair shows the card of the AI that failed, alone, and every card when it has none', async () => {
  const card = (name: string) => ({
    name, label: name, brand: null, path: `/bin/${name}`, bundled: false, signedIn: false, installable: true, installCommand: null, installDocs: null,
    signInCommand: `${name} login`, signInThen: null, seedsMainAgent: true, version: null, latest: null, updateAvailable: false, unsupportedVersion: false,
  });
  const clis = [card('claude'), card('codex')];
  for (const [cli, expected] of [['codex', ['codex']], ['gone', ['claude', 'codex']]] as const) {
    await renderWelcome({ named: true, status: 'pending', chat: 'refused', clis, failure: { ai: 'Codex', reason: 'signed_out', cli } }, async ({ host }) => {
      assert.deepEqual(Array.from(host.querySelectorAll('section[aria-label]')).map((el) => el.getAttribute('aria-label')), expected);
      assert.equal(Array.from(host.querySelectorAll('button')).filter((b) => b.textContent === 'Try again').length, 1, 'one way to try again');
    });
  }
});

test('a conversation that died offers another AI too, and is not resumed on the way back', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok', ended: true }, async ({ host, react, chosen }) => {
    const { readResume } = await import('@/components/onboarding/setup-entry');
    assert.equal(readResume()?.missionId, 'mission-1');
    const choose = buttonNamed(host, 'Choose another AI');
    assert.ok(choose);
    await react.act(async () => { choose.click(); });
    assert.equal(chosen.length, 1);
    assert.equal(readResume(), null);
  });
});

test('a usage limit in mid-welcome: the same AI goes on in the same conversation, another one is only a click away', async () => {
  const state: DaemonState = { named: true, status: 'pending', chat: 'ok', limit: { ai: 'Claude Code', resets_at: null } };
  await renderWelcome(state, async ({ host, react, calls, chosen, props }) => {
    const alert = () => host.querySelector('[data-welcome-escape] [role="alert"] p')?.textContent;
    assert.equal(alert(), 'Claude Code has reached its usage limit.', 'a reload says it too');
    assert.equal(starts(calls), 1);
    assert.equal(buttonNamed(host, 'Restart the conversation'), undefined);
    assert.ok(buttonNamed(host, 'Skip the welcome'));

    // Still dry: said again, in the same conversation.
    const retry = async () => {
      const button = buttonNamed(host, 'Try again');
      assert.ok(button);
      await react.act(async () => { button.click(); });
      await settle(react);
    };
    await retry();
    const posts = () => calls.filter((c) => c.method === 'POST');
    assert.deepEqual(posts().map((c) => (c.body as { retry?: boolean }).retry), [undefined, true]);
    assert.ok(posts().every((c) => c.url === '/api/ui/setup/main-agent/chat'), 'the agent is left as it is');
    assert.equal(alert(), 'Claude Code has reached its usage limit.');

    // The quota back: the notice still in the thread raises nothing.
    state.limit = null;
    await retry();
    const conversation = props();
    assert.equal(conversation?.missionId, 'mission-1');
    await react.act(async () => { conversation?.onAgentSpoke(); conversation?.onSetupTrouble('interrupted'); });
    assert.equal(host.querySelector('[data-welcome-escape]')?.getAttribute('data-welcome-escape'), 'quiet');
    assert.deepEqual(chosen, []);
  }, { mounts: 2 });

  await renderWelcome({ ...state, limit: { ai: 'Claude Code', resets_at: null } }, async ({ host, react, calls, chosen }) => {
    const { readResume } = await import('@/components/onboarding/setup-entry');
    const choose = buttonNamed(host, 'Choose another AI');
    assert.ok(choose);
    await react.act(async () => { choose.click(); });
    assert.deepEqual(chosen, ['/onboarding?step=llm&from=welcome']);
    assert.equal(readResume(), null, 'the daemon decides which conversation to come back to');
    assert.equal(starts(calls), 1, 'nothing starts before an AI is picked');
  });
});

test('another interruption is told as before', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ host, react, props }) => {
    await react.act(async () => { props()?.onSetupTrouble('interrupted'); });
    assert.match(host.querySelector('[data-welcome-escape] [role="alert"]')?.textContent ?? '', /The conversation was interrupted/);
    assert.equal(buttonNamed(host, 'Choose another AI'), undefined);
    assert.equal(buttonNamed(host, 'Try again'), undefined);
  });
});

test('skipping the welcome answers the step and hands the page back to the plain chat', async () => {
  await renderWelcome({ named: true, status: 'pending', chat: 'ok' }, async ({ host, calls, react, closed, released }) => {
    const skip = Array.from(host.querySelectorAll('button')).find((b) => b.textContent === 'Skip the welcome');
    assert.ok(skip);
    await react.act(async () => { skip.click(); });
    await settle(react);
    assert.ok(calls.some((c) => c.method === 'POST' && c.url === '/api/ui/setup/main-agent'));
    assert.equal(released(), 1);
    assert.equal(closed(), 1);
    const { welcomeSkipped } = await import('@/components/onboarding/setup-entry');
    assert.equal(welcomeSkipped('mission-1'), true, 'a later visit does not reopen it');
  });
});

test('the welcome waits until it is on screen: a hidden island tab or a background window spends no mission', async () => {
  await withDom(async (dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { useShownOnce } = await import('./main-agent-welcome');
    let notify: ((entries: Array<{ isIntersecting: boolean }>) => void) | null = null;
    class FakeObserver {
      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) { notify = callback; }
      observe(): void {}
      disconnect(): void { notify = null; }
    }
    let visibility: DocumentVisibilityState = 'hidden';
    Object.defineProperty(dom.window.document, 'visibilityState', { configurable: true, get: () => visibility });
    const savedObserver = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver');
    Object.defineProperty(globalThis, 'IntersectionObserver', { value: FakeObserver, configurable: true, writable: true });
    const seen: boolean[] = [];
    function Probe(): ReturnType<typeof React.createElement> {
      const box = React.useRef<HTMLDivElement>(null);
      seen.push(useShownOnce(box));
      return React.createElement('div', { ref: box });
    }
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    try {
      await React.act(async () => { root.render(React.createElement(Probe)); });
      assert.equal(seen.at(-1), false, 'mounted, not shown yet');
      await React.act(async () => { notify?.([{ isIntersecting: true }]); });
      assert.equal(seen.at(-1), false, 'laid out, but the window is in the background');
      visibility = 'visible';
      await React.act(async () => { document.dispatchEvent(new dom.window.Event('visibilitychange')); });
      assert.equal(seen.at(-1), true, 'on screen');
      assert.equal(notify, null, 'latched: nothing left to watch');
    } finally {
      await React.act(async () => { root.unmount(); });
      if (savedObserver) Object.defineProperty(globalThis, 'IntersectionObserver', savedObserver);
      else delete (globalThis as Record<string, unknown>).IntersectionObserver;
    }
  });
});

test('without IntersectionObserver there is nothing to wait for', async () => {
  await withDom(async (_dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { useShownOnce } = await import('./main-agent-welcome');
    assert.equal(typeof (globalThis as Record<string, unknown>).IntersectionObserver, 'undefined');
    let shown = false;
    function Probe(): ReturnType<typeof React.createElement> {
      const box = React.useRef<HTMLDivElement>(null);
      shown = useShownOnce(box);
      return React.createElement('div', { ref: box });
    }
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    try {
      await React.act(async () => { root.render(React.createElement(Probe)); });
      assert.equal(shown, true);
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  });
});

type Row = { id: string; agent_name: string; source_channel: string | null; started_at: number; last_event_at: number | null };
const row = (id: string, source: string | null, at: number, agent = 'nova'): Row => ({ id, agent_name: agent, source_channel: source, started_at: at, last_event_at: at });

function missionList(rows: Row[] | 'down'): { urls: string[]; fetcher: (input: string) => Promise<Response> } {
  const urls: string[] = [];
  return {
    urls,
    fetcher: async (input) => {
      urls.push(input);
      return rows === 'down' ? Response.json({ error: 'down' }, { status: 503 }) : Response.json({ missions: rows });
    },
  };
}

test('a later visit reopens the welcome while it is the TIM\'s latest conversation, never one walked out of', async () => {
  await withDom(async () => {
    const latest = missionList([row('plain-old', null, 10), row('welcome', 'setup', 20)]);
    assert.deepEqual(await fetchEndedWelcome('nova', latest.fetcher), { agent: 'nova', missionId: 'welcome' });
    assert.deepEqual(latest.urls, ['/api/ui/missions?agent=nova&limit=20']);
    // Talked to since, even in an older conversation: the plain chat opens that one.
    const since = missionList([row('welcome', 'setup', 20), { ...row('plain-old', null, 10), last_event_at: 30 }]);
    assert.equal(await fetchEndedWelcome('nova', since.fetcher), null);
    assert.equal(await fetchEndedWelcome('nova', missionList([]).fetcher), null);
    assert.equal(await fetchEndedWelcome('nova', missionList('down').fetcher), null, 'any doubt: the plain chat');
    const { markWelcomeSkipped } = await import('@/components/onboarding/setup-entry');
    markWelcomeSkipped('welcome');
    assert.equal(await fetchEndedWelcome('nova', missionList([row('welcome', 'setup', 20)]).fetcher), null, 'skipped: the plain chat');
  });
});

test('the reopened welcome is the same conversation, with nothing above it left to skip', async () => {
  await withDom(async (_dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { EndedWelcomeView } = await import('./main-agent-welcome');
    let seen: WelcomeConversationProps | null = null;
    const Conversation: ComponentType<WelcomeConversationProps> = (props) => {
      seen = props;
      return React.createElement('div', { 'data-fake-conversation': props.missionId });
    };
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    try {
      await React.act(async () => { root.render(React.createElement(EndedWelcomeView, { Conversation, welcome: { agent: 'nova', missionId: 'welcome' } })); });
      assert.ok(host.querySelector('[data-bots-welcome="ended"] [data-fake-conversation="welcome"]'));
      assert.equal((seen as WelcomeConversationProps | null)?.agent, 'nova');
      assert.ok(!host.querySelector('[data-welcome-escape]'), 'no way out to offer');
      assert.ok(!host.querySelector('[role="status"]'), 'no loader: its words are already there');
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  });
});

test('the ended welcome is looked up afresh at each visit of the main TIM', async () => {
  await withDom(async (_dom, React) => {
    const { createRoot } = await import('react-dom/client');
    const { useEndedWelcome } = await import('./ended-welcome');
    const list = missionList([row('welcome', 'setup', 20)]);
    const seen: Array<unknown> = [];
    let visit: (agent: string | null) => void = () => {};
    function Probe(): null {
      const [agent, setAgent] = React.useState<string | null>('nova');
      visit = setAgent;
      seen.push(useEndedWelcome(agent, list.fetcher));
      return null;
    }
    const host = document.getElementById('root');
    assert.ok(host);
    const root = createRoot(host);
    try {
      await React.act(async () => { root.render(React.createElement(Probe)); });
      await settle(React);
      assert.equal(seen[0], undefined, 'looked up first: the page holds');
      assert.deepEqual(seen.at(-1), { agent: 'nova', missionId: 'welcome' });
      await React.act(async () => { visit(null); });
      assert.equal(seen.at(-1), null);
      const before = seen.length;
      await React.act(async () => { visit('nova'); });
      assert.equal(seen[before], undefined, 'back on the main TIM: never the previous answer');
      await settle(React);
      assert.equal(list.urls.length, 2);
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  });
});
