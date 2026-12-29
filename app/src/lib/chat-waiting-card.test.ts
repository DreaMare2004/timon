/**
 * The card the agent waits on, above the composer of the real chat: one live
 * copy, reachable wherever the thread is scrolled, foldable, and never in the
 * way of what the person types or reads. A message sent meanwhile goes through.
 */
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { forgetAllChatMissions } from './chat-mission-cache';
import { enqueue, saveQueue } from './queued-turns';
import { changeQuestionForm, questionForm, resetQuestionFormsForTest, settleQuestionForm } from './question-forms';

afterEach(() => { forgetAllChatMissions(); resetQuestionFormsForTest(); });

let seq = 0;
const ev = (type: string, payload: Record<string, unknown>) => {
  seq += 1;
  return { id: seq, type, timestamp: seq * 10, payload: { type, ...payload } };
};
const says = (text: string) => ev('user', { message: { content: text } });
const QUESTIONS = [
  { question: 'Which road?', header: 'Road', options: [{ label: 'Left' }, { label: 'Right' }] },
  { question: 'Which name?' },
];
const asks = (id: string, questions: unknown = QUESTIONS) => ev('permission_request', { id, tool_name: 'ask_user', input: { questions }, tool_use_id: `tu-${id}` });
const thread = (...events: ReturnType<typeof ev>[]) => ({
  agent_name: 'sable', running: true, turn_active: true, has_more: false, oldest_event_id: 1, events,
});

class FakeStream {
  static last: FakeStream | null = null;
  readyState = 1;
  onerror: (() => void) | null = null;
  private readonly listeners = new Map<string, Array<(e: { data: string }) => void>>();
  constructor(readonly url: string) { if (url.includes('/missions/m1/stream')) FakeStream.last = this; }
  addEventListener(kind: string, listener: (e: { data: string }) => void) {
    this.listeners.set(kind, [...(this.listeners.get(kind) ?? []), listener]);
  }
  removeEventListener() {}
  close() { this.readyState = 2; }
  emit(kind: string, body: unknown) {
    for (const listener of this.listeners.get(kind) ?? []) listener({ data: JSON.stringify(body) });
  }
}

async function chatDom(tail: ReturnType<typeof thread>, stored: Record<string, string> = {}, props: { setup?: boolean; chromeComplet?: boolean } = {}) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/chat?mission=m1', pretendToBeVisual: true });
  const scrolledTo: Element[] = [];
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView(this: HTMLElement) { scrolledTo.push(this); };
  for (const [key, value] of Object.entries(stored)) dom.window.localStorage.setItem(key, value);
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of [
    'window', 'self', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Element',
    'Node', 'NodeFilter', 'DocumentFragment', 'DOMParser', 'MutationObserver', 'CustomEvent', 'Event',
    'localStorage', 'sessionStorage', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame',
  ] as const) install(key, dom.window[key]);
  install('CSS', { escape: (value: string) => value });
  install('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  FakeStream.last = null;
  install('EventSource', FakeStream);
  const observed = new Map<Element, () => void>();
  install('ResizeObserver', class {
    constructor(private readonly changed: () => void) {}
    observe(el: Element) {
      const before = observed.get(el);
      observed.set(el, () => { before?.(); (this.changed as (entries: unknown[]) => void)([]); });
    }
    unobserve() {}
    disconnect() {}
  });
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const posts: Array<{ url: string; body: Record<string, unknown> }> = [];
  install('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      posts.push({ url, body: typeof init.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : {} });
      return Response.json({ ok: true });
    }
    if (url.startsWith('/api/ui/missions?')) return Response.json({ missions: [{ id: 'm1', agent: 'sable', started_at: 1, last_event_at: 2, running: true }] });
    if (url.startsWith('/api/ui/missions/m1?')) return Response.json(tail);
    return Response.json({ modules: [], ui: { hidden: [] }, agents: [], missions: [], items: [] });
  });
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { SearchParamsContext, PathnameContext } = await import('next/dist/shared/lib/hooks-client-context.shared-runtime');
  const { WidgetHost } = await import('../components/widget-host/widget-host');
  const { ChatClient } = await import('../app/chat/chat-client');
  const Chat = ChatClient as React.FunctionComponent<{ forcedMission?: string; compact?: boolean; setup?: boolean; chromeComplet?: boolean }>;
  const { getLocale, setLocale } = await import('./i18n');
  const locale = getLocale();
  setLocale('en');
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
  const act = (fn: () => void | Promise<void>) => React.act(async () => { await fn(); });
  const settle = async () => {
    for (let i = 0; i < 8; i++) await act(() => new Promise<void>((resolve) => { setTimeout(resolve, 0); }));
  };
  const open = async () => {
    const root = createRoot(document.getElementById('root')!);
    await act(() => root.render(
      React.createElement(AppRouterContext.Provider, { value: router as never },
        React.createElement(PathnameContext.Provider, { value: '/chat' },
          React.createElement(SearchParamsContext.Provider, { value: new URLSearchParams('mission=m1') as never },
            React.createElement(WidgetHost, null, React.createElement(Chat, { forcedMission: 'm1', compact: true, ...props }))))),
    ));
    await settle();
    return root;
  };
  let root = await open();
  const dock = () => document.querySelector<HTMLElement>('[data-waiting-dock]');
  const composer = () => Array.from(document.querySelectorAll('textarea')).find((field) => !field.closest('[data-waiting-dock]'))!;
  const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => act(() => {
    const proto = el instanceof dom.window.HTMLTextAreaElement ? dom.window.HTMLTextAreaElement.prototype : dom.window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
    el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
  return {
    act, settle, posts, dock, composer, type, observed, scrolledTo,
    fold: () => dock()!.querySelector<HTMLButtonElement>('button[aria-expanded]')!,
    option: (label: string) => Array.from(dock()!.querySelectorAll('label')).find((l) => l.textContent?.includes(label))!.querySelector('input')!,
    action: () => dock()!.querySelector<HTMLButtonElement>('[data-ask-action]')!,
    async click(el: HTMLElement) { await act(() => el.click()); await settle(); },
    async live(event: ReturnType<typeof ev>) { await act(() => FakeStream.last!.emit('event', event)); await settle(); },
    async send(text: string) {
      await type(composer(), text);
      await act(() => { composer().dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); });
      await settle();
    },
    async reopen() {
      await act(() => root.unmount());
      root = await open();
    },
    async close() {
      await act(() => root.unmount());
      setLocale(locale);
      dom.window.close();
      for (const [key, descriptor] of saved) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete (globalThis as Record<string, unknown>)[key];
      }
    },
  };
}
type Chat = Awaited<ReturnType<typeof chatDom>>;
async function withChat(tail: ReturnType<typeof thread>, run: (chat: Chat) => Promise<void>, stored?: Record<string, string>, props?: { setup?: boolean; chromeComplet?: boolean }) {
  const chat = await chatDom(tail, stored, props);
  try { await run(chat); } finally { await chat.close(); }
}

test('one live copy, outside the thread that scrolls; the thread says it was asked', async () => {
  await withChat(thread(says('go'), asks('f1')), async (chat) => {
    const scroller = document.querySelector('[data-chat-thread]')!;
    assert.equal(document.querySelectorAll('[data-ask-form]').length, 1);
    assert.ok(!scroller.querySelector('[data-ask-form]'), 'scrolling the thread cannot take it away');
    assert.ok(chat.dock()!.querySelector('[data-ask-form]'));
    assert.match(scroller.querySelector('[data-asked-id="f1"]')!.textContent ?? '', /asked you a question/);
    assert.ok(chat.dock()!.compareDocumentPosition(chat.composer()) & 4, 'above the composer');
    assert.match(chat.dock()!.querySelector('[data-waiting-left]')!.textContent ?? '', /2 questions left/);

    await chat.click(chat.option('Right'));
    assert.match(chat.dock()!.querySelector('[data-waiting-left]')!.textContent ?? '', /1 question left/);
    await chat.click(chat.action());
    await chat.type(chat.dock()!.querySelector<HTMLInputElement>('input[type="text"]')!, 'Indigo');
    await chat.click(chat.action());
    assert.deepEqual(chat.posts.at(-1), {
      url: '/api/ui/permissions/f1/resolve',
      body: { behavior: 'allow', origin: 'ui_form_submit', updatedInput: { answers: { 'Which road?': 'Right', 'Which name?': 'Indigo' } } },
    });
    await chat.live(ev('permission_resolved', {
      id: 'f1', behavior: 'allow', decision: { behavior: 'allow', updatedInput: { answers: { 'Which road?': 'Right', 'Which name?': 'Indigo' } } },
    }));
    assert.equal(chat.dock(), null);
    assert.ok(scroller.querySelector('[data-perm-id="f1"] [data-ask-form]'), 'read in the thread from now on');
    assert.ok(!scroller.querySelector('[data-asked-id]'));
  });
});

/** The stack from top to bottom, each card with whether it is folded. */
const stack = () => Array.from(document.querySelectorAll<HTMLElement>('[data-composer-stack] [data-waiting-card]'))
  .map((card) => `${card.dataset.waitingCard}:${card.dataset.waitingDock}`);
const header = (id: string) => document.querySelector<HTMLButtonElement>(`[data-waiting-card="${id}"] button[aria-expanded]`)!;

test('in the first conversation the card has the message box\'s width and slips under it', async () => {
  const { SETUP_COMPOSER_COLUMN } = await import('../components/chat/composer-stack');
  const column = (el: Element | null | undefined) => SETUP_COMPOSER_COLUMN.split(' ').every((name) => el?.classList.contains(name));
  await withChat(thread(says('hello'), asks('q1')), async (chat) => {
    const composer = document.querySelector('[data-setup-composer]');
    assert.ok(column(composer), 'the message box');
    assert.ok(column(chat.dock()!.closest('.composer-stack')!.parentElement), 'the stack');
    assert.equal(chat.dock()!.closest('[data-composer-stack]')!.getAttribute('data-composer-stack'), 'docked');
    // 'docked' runs the last card 1rem below the message box's top: painted under it, or it covers the field.
    const stackEl = chat.dock()!.closest('[data-composer-stack]')!;
    assert.ok(stackEl.compareDocumentPosition(composer!) & Node.DOCUMENT_POSITION_FOLLOWING, 'the message box comes after');
    for (const name of ['relative', 'z-10', 'bg-card']) assert.ok(composer!.classList.contains(name), name);
  }, undefined, { setup: true, chromeComplet: true });
  await withChat(thread(says('hello'), asks('q1')), async (chat) => {
    assert.equal(chat.dock()!.closest('[data-composer-stack]')!.getAttribute('data-composer-stack'), 'docked');
  }, undefined, { chromeComplet: true });
});

test('every card that waits is in the stack, oldest on top, and folds on its own', async () => {
  const permission = ev('permission_request', { id: 'p1', tool_name: 'Bash', input: { command: 'git push' }, tool_use_id: 'tu-p1', shell_command: 'git push', choices: ['allow', 'paste', 'deny'] });
  const command = ev('command_request', { id: 'c1', missionId: 'm1', agent: 'sable', command: 'make install', note: null, project: null, choices: ['allow', 'paste', 'deny'], status: 'pending', createdAt: 1 });
  await withChat(thread(says('go'), asks('s1'), permission, command, asks('s2')), async (chat) => {
    assert.deepEqual(stack(), ['s1:open', 'p1:folded', 'c1:folded', 's2:folded'], 'only the oldest is open');
    assert.match(header('p1').textContent ?? '', /git push/);
    assert.match(header('c1').textContent ?? '', /make install/);
    assert.match(header('s2').textContent ?? '', /Which road\?/);
    assert.equal(document.querySelectorAll('[data-chat-thread] [data-asked-id]').length, 4, 'the thread only says they were asked');

    await chat.click(document.querySelector<HTMLElement>('[data-asked-id="c1"]')!);
    assert.deepEqual(stack(), ['s1:open', 'p1:folded', 'c1:open', 's2:folded'], 'the line of a card opens that card');
    await chat.click(header('s1'));
    assert.deepEqual(stack(), ['s1:folded', 'p1:folded', 'c1:open', 's2:folded']);
    await chat.reopen();
    assert.deepEqual(stack(), ['s1:folded', 'p1:folded', 'c1:open', 's2:folded'], 'the chat left and opened again');

    await chat.live(ev('permission_resolved', { id: 's1', behavior: 'deny' }));
    assert.deepEqual(stack(), ['p1:open', 'c1:open', 's2:folded'], 'the next one takes its place at the top');
    assert.ok(document.querySelector('[data-chat-thread] [data-perm-id="s1"]'), 'a settled card is back in the thread');
    await chat.live(ev('permission_resolved', { id: 'p1', behavior: 'deny' }));
    await chat.live(ev('permission_resolved', { id: 's2', behavior: 'deny' }));
    assert.deepEqual(stack(), ['c1:open']);
  });
});

test('a card whose delay ran out overnight still waits in the stack, until the person writes again', async () => {
  const expired = ev('permission_expired', { id: 'n1', late_answerable: true });
  await withChat(thread(says('go'), asks('n1'), expired), async () => {
    assert.deepEqual(stack(), ['n1:open']);
  });
  forgetAllChatMissions();
  await withChat(thread(says('go'), asks('n1'), expired, says('never mind')), async () => {
    assert.deepEqual(stack(), []);
    assert.ok(document.querySelector('[data-chat-thread] [data-perm-id="n1"]'), 'still answerable in its place');
  });
});

test('folded is one line that keeps the form, for the whole turn, and decides nothing', async () => {
  await withChat(thread(says('go'), asks('f1')), async (chat) => {
    await chat.click(chat.option('Left'));
    await chat.click(chat.fold());
    assert.equal(chat.dock()!.dataset.waitingDock, 'folded');
    assert.equal(chat.dock()!.querySelector<HTMLElement>('[data-waiting-body]')!.hidden, true);
    assert.match(chat.fold().textContent ?? '', /Which road\?.*1 question left/);
    assert.equal(chat.posts.filter((post) => post.url.includes('/resolve')).length, 0);

    await chat.live(ev('assistant', { message: { content: [{ type: 'text', text: 'Meanwhile.' }] } }));
    assert.equal(chat.dock()!.dataset.waitingDock, 'folded');
    await chat.reopen();
    assert.equal(chat.dock()!.dataset.waitingDock, 'folded', 'the chat left and opened again');

    await chat.click(document.querySelector<HTMLElement>('[data-asked-id="f1"]')!);
    assert.equal(chat.dock()!.dataset.waitingDock, 'open', 'its line in the thread brings it back');
    assert.equal(chat.option('Left').checked, true);
  });
});

test('a form that opens takes neither the focus nor the reading position', async () => {
  await withChat(thread(says('go')), async (chat) => {
    const scroller = document.querySelector<HTMLElement>('[data-chat-thread]')!;
    let height = 600;
    Object.defineProperty(scroller, 'scrollHeight', { get: () => 4000, configurable: true });
    Object.defineProperty(scroller, 'clientHeight', { get: () => height, configurable: true });
    const resized = () => chat.act(() => chat.observed.get(scroller)?.());
    await chat.act(() => chat.composer().focus());
    await chat.type(chat.composer(), 'half a sen');

    // Someone reading higher up stays there.
    scroller.scrollTop = 1000;
    await chat.act(() => { scroller.dispatchEvent(new window.Event('scroll')); });
    await chat.live(asks('f1', [{ question: 'Which name?' }]));
    height = 300;
    await resized();
    assert.ok(chat.dock());
    assert.equal(scroller.scrollTop, 1000);
    assert.equal(document.activeElement, chat.composer(), 'an open question has a field, which waits to be clicked');
    assert.equal(chat.composer().value, 'half a sen');

    // Someone at the end stays at the end, when it leaves too.
    scroller.scrollTop = 3700;
    await chat.act(() => { scroller.dispatchEvent(new window.Event('scroll')); });
    height = 250;
    await resized();
    assert.equal(scroller.scrollTop, 4000, 'pinned to the bottom (jsdom does not clamp)');
    assert.deepEqual(chat.scrolledTo, []);
  });
});

test('a message sent while a form waits goes through at once, and the form reads as set aside', async () => {
  await withChat(thread(says('go'), asks('f1')), async (chat) => {
    await chat.send('Forget it, look at the logs.');
    assert.deepEqual(chat.posts.filter((post) => /\/(send|steer)$/.test(post.url)).map((post) => [post.url, post.body.input]),
      [['/api/ui/missions/m1/send', 'Forget it, look at the logs.\n']]);
    assert.doesNotMatch(document.body.textContent ?? '', /queued/i);
    await chat.live(ev('permission_resolved', { id: 'f1', behavior: 'deny', origin: 'user_message' }));
    assert.equal(chat.dock(), null);
    const card = document.querySelector('[data-perm-id="f1"]')!;
    assert.match(card.textContent ?? '', /Which road\?/, 'still readable');
    assert.match(card.textContent ?? '', /set aside: you sent a message instead/);
    assert.ok(!card.querySelector('[data-ask-action]'));
    // A hand that was on its way: the form no longer takes anything.
    assert.equal(changeQuestionForm('f1', () => ({ tab: 1 })), false);
    assert.deepEqual(await settleQuestionForm('f1', 'submit'), { status: 'busy' });
  });
});

test('messages queued before the form go first, in order', async () => {
  const stored: Record<string, string> = {};
  saveQueue({ setItem: (key, value) => { stored[key] = value; }, removeItem() {} }, 'm1', enqueue([], { txt: 'one', imgs: [], files: [] }));
  await withChat(thread(says('go')), async (chat) => {
    assert.match(document.body.textContent ?? '', /one/);
    assert.deepEqual(chat.posts.filter((post) => /\/(send|steer)$/.test(post.url)), [], 'the agent works: it waits');
    await chat.live(asks('f1'));
    await chat.send('two');
    assert.deepEqual(chat.posts.filter((post) => /\/(send|steer)$/.test(post.url)).map((post) => [post.url, post.body.input]),
      [['/api/ui/missions/m1/send', 'one\n'], ['/api/ui/missions/m1/send', 'two\n']]);
  }, stored);
});

test('two hands on one form send it once', async () => {
  await withChat(thread(says('go'), asks('f1', [QUESTIONS[0]])), async (chat) => {
    // A call ticks the form, the person sees it, then both send it.
    await chat.act(() => { changeQuestionForm('f1', () => ({ picks: { 'Which road?': 'Left' } })); });
    assert.equal(chat.option('Left').checked, true);
    await chat.act(async () => {
      const spoken = settleQuestionForm('f1', 'submit');
      chat.action().click();
      await spoken;
    });
    await chat.settle();
    assert.equal(chat.posts.filter((post) => post.url.endsWith('/resolve')).length, 1);
    assert.equal(questionForm('f1')!.status, 'closed');
  });
});
