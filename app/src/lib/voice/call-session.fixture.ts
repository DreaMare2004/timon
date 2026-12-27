/**
 * The calls of the `call` package against a browser and a daemon that are not
 * there: real lease, real consent, real sources of the package, and one engine
 * the test drives itself. Nothing is heard, nothing leaves.
 */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import '../i18n-test-locales';
import { announceAccount } from '../account-change';
import { packageSources } from '../package-client-test-dom';
import { grantClientPermissions } from '../plugin-host/plugin-permissions';
import { register, resetSlotsForTests } from '../plugin-host/slots';
import { fakeMedia, fakeRealtime, type FakeRealtime, type FakeTrack } from './call-media.fixture';
import { consentRequest } from './consent';
import type { CallView, VoiceEngine, VoiceEngineEvent, VoiceStartOptions, VoiceUtterance } from './contract';
import { registerCallControl, type CallControl, type CallControlEvent, type CallInterlocutor } from './control';
import { recordCallDeclarations } from './destination';
import { callConsentAsk, callFrame, hangUpCall, mountCallStage } from './lease';
import { voiceBubble, withJournaled, withLiveTurns, withoutTurns, type ThreadBubble } from './thread';

export type Sent = { method: string; url: string; body: Record<string, unknown>; keepalive?: boolean };
type Answer = Response | Promise<Response> | undefined;
type ThreadEvent =
  | { type: 'user' | 'agent'; id: string; text: string }
  | { type: 'voice'; id: string; speaker: 'user' | 'voice'; text: string; relay: boolean };
type Bubble = Omit<ThreadBubble, 'voice'> & { voice?: ThreadBubble['voice'] };

/** One event of a mission's history, as the chat draws it. */
function replay(thread: Bubble[], event: ThreadEvent): Bubble[] {
  if (event.type !== 'voice') return [...thread, { id: event.id, role: event.type, content: event.text }];
  if (event.relay) return thread;
  return withJournaled(thread, event.id, event.text, () => voiceBubble(event.id, event.speaker, event.text));
}

export const WHO: CallInterlocutor = {
  agent: 'tim', label: 'Tim', missionId: 'm1', draftKey: 'd1', backend: 'Claude', launch: {}, prefix: '', blocked: null,
};

/** An engine that says and hears what the test tells it to. */
export function puppet(over: Partial<VoiceEngine> = {}) {
  const state = {
    options: null as VoiceStartOptions | null,
    said: [] as VoiceUtterance[],
    hidden: [] as boolean[],
    interrupted: 0,
    stopped: 0,
    /** How `say` ends: never, unless the test says so. */
    reading: (_: VoiceUtterance): Promise<'said' | 'interrupted' | 'dropped'> => new Promise(() => {}),
  };
  const engine: VoiceEngine = {
    id: 'puppet', label: 'Acme Voice', languages: { codes: [], mode: 'auto' }, capabilities: { bargeIn: true, verbatim: true },
    availability: async () => ({ state: 'ready' }),
    async start(options) {
      state.options = options;
      return {
        say: (utterance) => { state.said.push(utterance); return state.reading(utterance); },
        interrupt() { state.interrupted += 1; },
        stop() { state.stopped += 1; },
        setHidden(hidden) { state.hidden.push(hidden); },
      };
    },
    ...over,
  };
  let turn = 0;
  let clock = 0;
  /** One whole turn, two seconds long, after a breath. */
  const whole = (type: 'heard' | 'spoken') => (text: string) => {
    const startMs = clock + 1_500;
    clock = startMs + 2_000;
    state.options!.onEvent({ type, turnId: `t${turn += 1}`, text, startMs, endMs: clock, final: true });
  };
  return {
    engine, state,
    tell: (event: VoiceEngineEvent) => state.options!.onEvent(event),
    heard: whole('heard'),
    spoke: whole('spoken'),
  };
}

/** The package is bundled once per test file: every reader of its sources asks for the same ones. */
export const callSources = () => packageSources('call', [
  'client/control', 'client/bridge', 'client/noises', 'client/hearing', 'client/accounts', 'client/news',
  'client/form-reader', 'client/form-dialogue', 'client/strings', 'client/elsewhere',
]);

/** `make`: an engine whose code needs the browser installed first. */
export async function callRig(t: TestContext, make: VoiceEngine | (() => Promise<VoiceEngine>), opts: {
  /** The daemon's answers that are not the ordinary ones. */
  answer?: (sent: Sent) => Answer;
  history?: unknown[];
  egress?: Record<string, unknown>;
} = {}) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('', { url: 'http://localhost/' });
  resetSlotsForTests();
  const cleanups: Array<() => void> = [];
  // First in line: the end of a call still needs the browser installed below.
  t.after(() => { for (const cleanup of cleanups.reverse()) cleanup(); announceAccount(null); resetSlotsForTests(); recordCallDeclarations([]); });
  const { media, navigatorOf } = fakeMedia(t);
  let visibility = 'visible';
  Object.defineProperty(dom.window.document, 'visibilityState', { configurable: true, get: () => visibility });
  // `Event` stays Node's: the fake tracks and links are Node event targets. The page's window refuses
  // such an event, so it hears and sends through a Node target too.
  const win = dom.window;
  const bus = new EventTarget();
  for (const key of ['addEventListener', 'removeEventListener', 'dispatchEvent'] as const) {
    Object.defineProperty(win, key, { configurable: true, writable: true, value: bus[key].bind(bus) });
  }
  media.install('window', win);
  for (const key of ['document', 'HTMLElement', 'Element', 'Node', 'DOMParser']) {
    media.install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  media.install('navigator', navigatorOf(dom.window.navigator));
  media.install('MediaStream', class { constructor(readonly tracks: unknown[]) {} getAudioTracks() { return this.tracks; } getTracks() { return this.tracks; } });
  const frames = new Map<number, () => void>();
  let frameId = 0;
  media.install('requestAnimationFrame', (paint: () => void) => { frames.set(frameId += 1, paint); return frameId; });
  media.install('cancelAnimationFrame', (id: number) => { frames.delete(id); });

  const engine = typeof make === 'function' ? await make() : make;

  // ── The daemon ──
  const sent: Sent[] = [];
  const polls: Array<(response: Response) => void> = [];
  const events: ThreadEvent[] = [];
  let thread: Bubble[] = [];
  const record = (event: ThreadEvent) => { events.push(event); thread = replay(thread, event); };
  let calls = 0;
  let missions = 0;
  const daemon = (one: Sent): Answer => {
    const { method, url, body } = one;
    if (url === '/api/ui/call/status') return Response.json({ engine: { pluginId: 'acme', engineId: engine.id } });
    if (url === '/api/ui/call') return Response.json({ callId: `call-${calls += 1}` }, { status: 201 });
    if (/^\/api\/ui\/call\/[^/]+\/events/.test(url)) return new Promise((resolve) => { polls.push(resolve); });
    if (url.startsWith('/api/ui/call/')) return new Response(null, { status: 204 });
    if (url === '/api/ui/missions') return Response.json({ mission_id: `new-${missions += 1}` }, { status: 201 });
    if (url.endsWith('/voice-transcript')) {
      record({ type: 'voice', id: body.clientId as string, speaker: body.role as 'user' | 'voice', text: body.text as string, relay: body.relay === true });
      return Response.json({}, { status: 201 });
    }
    if (method === 'GET' && url.startsWith('/api/ui/missions/')) return Response.json({ events: opts.history ?? [] });
    return Response.json({ ok: true });
  };
  media.install('fetch', async (url: string, init: RequestInit = {}) => {
    const one: Sent = {
      method: init.method ?? 'GET', url, body: typeof init.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : {},
      ...(init.keepalive ? { keepalive: true } : {}),
    };
    sent.push(one);
    const response = await (opts.answer?.(one) ?? daemon(one))!;
    // The message comes back to the thread by the stream, once the mission holds it.
    if (response.ok && one.method === 'POST' && (url === '/api/ui/missions' || url.endsWith('/send'))) {
      record({ type: 'user', id: `u${events.length}`, text: String(one.body.input).trim() });
    }
    return response;
  });

  // ── The page ──
  recordCallDeclarations([{ id: 'acme', label: 'Acme Calls', state: 'active', client: {},
    voice: { engines: [{ id: engine.id, runtime: 'page', egress: 'daemon', context: 'history', ...opts.egress }] } }]);
  cleanups.push(grantClientPermissions('acme', ['voice:engine']));
  register({ slot: 'voice.engine', pluginId: 'acme', key: engine.id, voice: engine });
  let agrees = true;
  cleanups.push(mountCallStage({ confirmReplace: async () => agrees }));
  announceAccount('rom');
  consentRequest('rom', 'voice', { pluginId: 'acme', engineId: engine.id })!.decide('granted');
  const kit = await import('../plugin-host/system-kit');
  const toasts: string[] = [];
  const toast = t.mock.method(kit.toast, 'error', (message: unknown) => { toasts.push(String(message)); return 0; });
  const infos: string[] = [];
  t.mock.method(kit.toast, 'info', (message: unknown) => { infos.push(String(message)); return 0; });
  const { createCallControl } = (await callSources())['client/control'] as unknown as {
    createCallControl(realtime: FakeRealtime): { control: CallControl; choiceChanged(): void; dispose(): void };
  };
  const realtime = fakeRealtime();
  const { control, choiceChanged, dispose } = createCallControl(realtime);
  const leave = registerCallControl(control);
  cleanups.push(() => { hangUpCall(); leave(); dispose(); });

  const told: CallControlEvent[] = [];
  let paints = 0;
  control.subscribe(() => {
    const before = thread;
    thread = withLiveTurns(thread, control.turns(), (text) => text, (bubble): Bubble => bubble);
    if (thread !== before) paints += 1;
  });
  control.onEvent((event) => {
    told.push(event);
    if (event.type === 'delegated') thread = withoutTurns(thread, event.ids);
  });
  const until = async (condition: () => boolean, what: string) => {
    for (let i = 0; i < 600; i += 1) {
      if (condition()) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.fail(`never happened: ${what}`);
  };
  await until(() => control.view().engine !== null, 'the button');
  const paint = () => { const due = [...frames.values()]; frames.clear(); for (const run of due) run(); };
  const shownAs = (bubbles: Bubble[]) => bubbles.map((bubble) => `${bubble.voice ?? (bubble.role === 'user' ? 'message' : 'agent')}: ${bubble.content}`);
  return {
    control, choiceChanged, dispose, media, sent, told, toasts, infos, toast, until, paint, win, kit,
    consent: () => consentRequest('rom', 'voice', { pluginId: 'acme', engineId: engine.id })!,
    ask: callConsentAsk,
    agree: (answer: boolean) => { agrees = answer; },
    live: async (who: CallInterlocutor = WHO) => {
      control.start(who);
      await until(() => control.view().call?.state === 'live', 'the call');
    },
    view: (): CallView | null => callFrame()?.view ?? null,
    frame: callFrame,
    track: () => media.streams.at(-1)!.tracks[0] as FakeTrack,
    realtime,
    /** The reads of the call the daemon has not answered: each holds a connection of the browser. */
    reading: () => polls.length,
    /** What the daemon has to say: the call is told, and comes for it. */
    poll: async (body: unknown, status = 200) => {
      if (polls.length === 0) realtime.ring(`call-${calls}`);
      await until(() => polls.length > 0, 'a poll');
      polls.shift()!(Response.json(body, { status }));
      await new Promise((resolve) => setTimeout(resolve, 5));
    },
    posted: (end: string) => sent.filter((one) => one.method === 'POST' && one.url.endsWith(end)).map((one) => one.body),
    screen: () => shownAs(thread),
    reloaded: () => shownAs(events.reduce(replay, [] as Bubble[])),
    agentWrites: (text: string) => record({ type: 'agent', id: `a${events.length}`, text }),
    paintsOf: async (run: () => unknown) => { const before = paints; await run(); return paints - before; },
    /** Each word on screen before the next one. */
    step: (...runs: Array<() => void>) => { for (const run of runs) { run(); paint(); } },
    hide: (hidden: boolean) => {
      visibility = hidden ? 'hidden' : 'visible';
      dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
    },
    wait: (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); }),
  };
}
