/**
 * GPT-Live as a voice engine (`plugins/gpt-live/src/client/engine.ts`): what the
 * service and the daemon say becomes the events of the public contract, and
 * nothing outlives the hang-up. No network, no sound.
 */
// french-ok-file: sequences seen in French voice calls, replayed as recorded
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import './i18n-test-locales';
import { packageSources } from './package-client-test-dom';
import { OPENING, REQUEST, REQUESTED, WAITING } from './voice/gpt-live-events.fixture';
import { fakeRealtime, type FakeRealtime } from './voice/call-media.fixture';
import { FakeLink, handOver, heard, spoke } from './voice/gpt-live-link.fixture';
import type { VoiceEngine, VoiceEngineEvent, VoiceStartOptions } from './voice/contract';

type Daemon = { url: string; method: string; body: unknown; keepalive?: boolean };
type EngineModule = { createEngine(api: (path: string, init?: RequestInit) => Promise<Response>, realtime: FakeRealtime): VoiceEngine };
const READY = { state: 'ready', version: '0.179.0', required: '0.179.0', enabled: true, pace: 'normal' };

const until = async (condition: () => boolean, what: string) => {
  for (let i = 0; i < 400; i += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail(`never happened: ${what}`);
};

async function setup(t: TestContext, opts: { status?: unknown; accounts?: () => Response; open?: () => Response; say?: () => Response } = {}) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('', { url: 'http://localhost/' });
  const install = (key: string, value: unknown) => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
  };
  // `Event` stays Node's: the fake link is a Node `EventTarget`.
  for (const key of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'localStorage']) install(key, key === 'window' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  install('navigator', dom.window.navigator);
  install('RTCPeerConnection', FakeLink);
  install('MediaStream', class { constructor(readonly tracks: unknown[]) {} });
  const { createEngine } = (await packageSources('gpt-live', ['client/engine', 'client/events', 'client/daemon']))['client/engine'] as unknown as EngineModule;

  const sent: Daemon[] = [];
  let answerPoll: ((response: Response) => void) | null = null;
  const realtime = fakeRealtime();
  const engine = createEngine(async (path, init = {}) => {
    sent.push({ url: path, method: init.method ?? 'GET', body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined, keepalive: init.keepalive });
    if (path === 'status') return Response.json(opts.status ?? READY);
    if (path === 'accounts') return opts.accounts?.() ?? Response.json({ accounts: [] });
    if (path.includes('/events?')) return new Promise<Response>((resolve) => { answerPoll = resolve; });
    if (path.endsWith('/trouble')) return new Response(null, { status: 204 });
    if (path.endsWith('/say')) return opts.say?.() ?? new Response(null, { status: 204 });
    return init.method === 'POST' ? opts.open?.() ?? Response.json({ sdp: 'answer' }, { status: 201 }) : new Response(null, { status: 204 });
  }, realtime);
  const events: VoiceEngineEvent[] = [];
  const attached: Array<{ stats: unknown }> = [];
  let detached = 0;
  const abort = new AbortController();
  t.after(() => abort.abort());
  const microphone = { id: 'mic' };
  const start = (context: VoiceStartOptions['context'] = null, account: string | null = null) => engine.start({
    callId: 'call/1', account, language: 'fr', brief: '', context, signal: abort.signal, onEvent: (event) => { events.push(event); },
    microphone: { stream: { getAudioTracks: () => [microphone] } as unknown as MediaStream, onPcm: () => () => {} },
    output: { attach: (_stream, stats) => { attached.push({ stats }); return () => { detached += 1; }; }, play() {}, flush() {}, drained: async () => {} },
  });
  return {
    engine, sent, events, realtime, attached, abort, start, microphone,
    link: () => FakeLink.last!,
    detached: () => detached,
    /** Last text of each turn, in the order they began. */
    turns: () => {
      const all = new Map<string, string>();
      for (const event of events) if (event.type === 'heard' || event.type === 'spoken') all.set(event.turnId, `${event.type}: ${event.text}`);
      return [...all.values()];
    },
    requests: () => events.filter((event) => event.type === 'request').map(({ requestId, text }) => [requestId, text]),
    poll: async (body: unknown, status = 200) => {
      if (!answerPoll) realtime.ring('call/1');
      await until(() => answerPoll !== null, 'a poll');
      const resolve = answerPoll!;
      answerPoll = null;
      resolve(Response.json(body, { status }));
    },
  };
}

test('ready, off, not signed in, too old or unknown: the person is told what to do', async (t) => {
  const page = await setup(t);
  assert.deepEqual(await page.engine.availability(), { state: 'ready' });
  for (const [status, reason] of [
    [{ ...READY, enabled: false }, /turned off/],
    [{ ...READY, state: 'signed_out' }, /not signed in/],
    [{ ...READY, state: 'cli_missing' }, /not installed/],
    [{ ...READY, state: 'cli_outdated', version: '0.1.0' }, /0\.1\.0.*0\.179\.0/],
  ] as const) {
    const other = await setup(t, { status });
    const said = await other.engine.availability();
    assert.equal(said.state, 'needs-setup');
    assert.match(said.reason ?? '', reason);
  }
});

test('a session opens on the call it is given, with the history handled and what is known of the agent', async (t) => {
  const page = await setup(t);
  await page.start({ history: [{ role: 'user', text: 'Rename the project' }], facts: { agent: 'Tim', backend: 'Claude' } });
  const { url, body } = page.sent[0]!;
  assert.equal(url, 'calls/call%2F1');
  const { sdp, instructions, history } = body as { sdp: string; instructions: string; history: Array<{ role: string }> };
  assert.equal(sdp, 'offer');
  assert.match(instructions, /interface language is fr\.\nFacts about this mission:\n- Agent: Tim\n- Backend: Claude\n/);
  assert.match(instructions, /stay silent until the user speaks/);
  assert.doesNotMatch(instructions, /Model:/);
  // The voice is not left believing it owes the last message an answer.
  assert.deepEqual(history.map((message) => message.role), ['user', 'assistant']);
  assert.deepEqual(page.link().added, [page.microphone], 'the microphone is the one it was given');
  assert.equal(typeof page.attached[0]?.stats, 'function');
});

test('the accounts are named as in Timon, the computer\'s own in the person\'s language, and a call goes on the one it is given', async (t) => {
  const page = await setup(t, { accounts: () => Response.json({ accounts: [
    { id: 'codex', label: null, usable: false, reopensAt: 1_900_000_000_000 }, { id: 'codex@b', label: 'Spare', usable: true, reopensAt: null },
  ] }) });
  assert.deepEqual(await page.engine.accounts!(), [
    // No address outside the settings: `detail` stays empty here.
    { id: 'codex', label: 'Codex on this computer', detail: undefined, usable: false, reopensAt: 1_900_000_000_000 },
    { id: 'codex@b', label: 'Spare', detail: undefined, usable: true },
  ]);
  await page.start(null, 'codex@b');
  const { account } = page.sent.find((call) => call.method === 'POST')!.body as { account?: string };
  assert.equal(account, 'codex@b');
  const usual = await setup(t);
  await usual.start();
  assert.ok(!('account' in (usual.sent[0]!.body as object)));
  await assert.rejects((await setup(t, { accounts: () => new Response(null, { status: 500 }) })).engine.accounts!());
});

test('a refused account says so and leaves the call to the next attempt: no hang-up follows', async (t) => {
  const refusals = [
    ['gpt_live_codex_usage_limit', 'codex@b', 'quota'], ['gpt_live_codex_account_unavailable', 'codex@b', 'account'],
    ['gpt_live_codex_signed_out', 'codex@b', 'account'], ['gpt_live_codex_signed_out', null, 'needs-setup'],
  ] as const;
  for (const [code, account, expected] of refusals) {
    const page = await setup(t, { open: () => Response.json({ error: 'x', code }, { status: 409 }) });
    await assert.rejects(page.start(null, account));
    assert.deepEqual(page.events, [{ type: 'error', code: expected, message: code, fatal: true }]);
    assert.equal(page.link().closed, true);
    assert.ok(!page.sent.some((call) => call.method === 'DELETE'), code);
  }
  // An answer that was lost: the daemon may hold a session.
  const lost = await setup(t, { open: () => new Response(null, { status: 502 }) });
  await assert.rejects(lost.start());
  assert.ok(lost.sent.some((call) => call.method === 'DELETE'));
});

test('a recorded exchange: turns, one request whoever announces it, and no turn for words that came late', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  const page = await setup(t);
  await page.start();
  for (const event of [...OPENING, ...REQUESTED]) page.link().receive(event);
  assert.equal(page.events[0]?.type, 'connected');
  assert.deepEqual(page.turns(), ['spoken:  Salut ! Comment puis-je t\'aider ?', 'heard: Bonjour, est-ce que tu peux lister les fichiers du projet']);
  assert.deepEqual(page.requests(), [['item_z', REQUEST]]);
  const last = page.events.filter((event) => event.type === 'heard').at(-1)!;
  assert.deepEqual([last.final, last.startMs, last.endMs], [true, 3000, 6000]);
  // The daemon's word for the same delegation, past the time it is held.
  await page.poll({ events: [{ seq: 1, type: 'delegation', id: 'item_z', request: REQUEST }], ended: null });
  for (const event of WAITING) page.link().receive(event);
  await new Promise((resolve) => setTimeout(resolve, 1_700));
  assert.equal(page.requests().length, 1);
  assert.equal(page.turns().length, 3);
  assert.equal(page.turns()[2], 'spoken:  D\'accord, je regarde…');
  assert.equal(info.mock.callCount(), 0);
  assert.deepEqual(page.link().sent, [], 'the daemon holds the call: nothing goes on the data channel');
});

test('a delegation only the daemon announces still becomes a request, and one without words asks the host for them', async (t) => {
  const page = await setup(t);
  await page.start();
  page.link().receive(heard(0, 500, 'Lance les tests'));
  await page.poll({ events: [{ seq: 1, type: 'delegation', id: 'item_1', request: 'Lance les tests' }], ended: null });
  await until(() => page.requests().length === 1, 'the request');
  page.link().receive(handOver(600, 'Lance les tests', 'item_1'));
  assert.deepEqual(page.requests(), [['item_1', 'Lance les tests']]);
  page.link().receive(heard(5_000, 5_500, ' Et le lint'));
  page.link().receive(handOver(5_600, '', 'item_2'));
  assert.deepEqual(page.requests()[1], ['item_2', null]);
  const reads = () => page.sent.filter((call) => call.url.includes('/events'));
  assert.equal(reads().length, 1, 'nothing is asked while the daemon has nothing to say');
  page.realtime.ring('call/1');
  await until(() => reads().length === 2, 'a read');
  assert.match(reads().at(-1)!.url, /after=1$/);
});

test('a silence starts another turn, words that follow on do not, and a sniff takes no floor', async (t) => {
  const page = await setup(t);
  await page.start();
  for (const event of [spoke(0, 500, 'One'), spoke(600, 900, ' two'), spoke(3_000, 3_500, ' three'), heard(3_100, 3_200, '[sniff]')]) page.link().receive(event);
  assert.deepEqual(page.turns(), ['spoken: One two', 'spoken:  three', 'heard: [sniff]']);
  assert.ok(page.events.some((event) => event.type === 'spoken' && event.final && event.text === 'One two'));
});

test('what the voice is given is said when it paused after it, dropped when the daemon refuses it or the call ends', async (t) => {
  const page = await setup(t);
  const session = await page.start();
  let done = '';
  void session.say({ id: 'r', text: 'x'.repeat(5_000), kind: 'notice' }).then((how) => { done = how; });
  await until(() => page.sent.some((call) => call.url.endsWith('/say')), 'the words');
  const { body } = page.sent.find((call) => call.url.endsWith('/say'))!;
  assert.deepEqual([(body as { text: string }).text.length, (body as { kind: string }).kind], [4_000, 'notice']);
  page.link().receive(spoke(0, 900, 'Two files.'));
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.equal(done, '', 'still being read');
  await until(() => done !== '', 'the end of the reading');
  assert.equal(done, 'said');
  const pending = session.say({ id: 's', text: 'more', kind: 'answer' });
  session.stop();
  assert.equal(await pending, 'dropped');
  assert.equal(await session.say({ id: 't', text: 'more', kind: 'answer' }), 'dropped');

  const refused = await setup(t, { say: () => new Response(null, { status: 404 }) });
  assert.equal(await (await refused.start()).say({ id: 'r', text: 'hello', kind: 'answer' }), 'dropped');
});

test('interrupted, the voice is silent until the person speaks or it pauses', async (t) => {
  const page = await setup(t);
  const session = await page.start();
  const reading = session.say({ id: 'r', text: 'long', kind: 'answer' });
  page.link().receive(spoke(0, 900, 'Two'));
  session.interrupt();
  assert.equal(await reading, 'interrupted');
  assert.equal(page.link().remote.enabled, false);
  page.link().receive(spoke(900, 1_800, ' files'));
  assert.equal(page.link().remote.enabled, false, 'it goes on, unheard');
  page.link().receive(heard(2_000, 2_200, 'Stop'));
  assert.equal(page.link().remote.enabled, true);
});

test('hanging up closes everything at once, sends no event and tells the daemon even from a page that goes', async (t) => {
  const page = await setup(t);
  await page.start();
  const before = page.events.length;
  page.abort.abort();
  assert.equal(page.link().closed, true);
  assert.equal(page.detached(), 1);
  page.link().receive(spoke(0, 100, 'late'));
  page.link().channel.dispatchEvent(new Event('close'));
  await new Promise((resolve) => setTimeout(resolve, 3_600));
  assert.equal(page.events.length, before);
  const last = page.sent.at(-1)!;
  assert.deepEqual([last.method, last.url, last.keepalive], ['DELETE', 'calls/call%2F1', true]);
});

test('a session that ends by itself says why, once, and leaves nothing running', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const limit = { error: 'x', code: 'gpt_live_codex_max_duration' };
  const cases: Array<[unknown, VoiceEngineEvent[]]> = [
    [{ error: limit }, [{ type: 'ended', reason: 'limit' }]],
    [{ error: null }, [{ type: 'ended', reason: 'service' }]],
    // The engine is fine: no error, or the person would read that it is broken.
    [{ error: { error: 'x', code: 'gpt_live_codex_closed' } }, [{ type: 'ended', reason: 'service' }]],
    [{ error: { error: 'x', code: 'gpt_live_codex_usage_limit' } }, [
      { type: 'error', code: 'quota', message: 'gpt_live_codex_usage_limit', fatal: true }, { type: 'ended', reason: 'error' }]],
    [{ error: { error: 'x', code: 'gpt_live_codex_stopped' } }, [
      { type: 'error', code: 'crashed', message: 'gpt_live_codex_stopped', fatal: true }, { type: 'ended', reason: 'error' }]],
  ];
  for (const [ended, expected] of cases) {
    const page = await setup(t);
    await page.start();
    await page.poll({ events: [], ended });
    await until(() => page.link().closed, 'the end');
    assert.deepEqual(page.events, expected);
    assert.ok(!page.sent.some((call) => call.method === 'DELETE'), 'the daemon ended it itself');
  }
  // Closed on the channel first: the daemon gets the time to say why.
  const page = await setup(t);
  await page.start();
  page.link().channel.dispatchEvent(new Event('close'));
  assert.match(JSON.stringify(page.sent.find((call) => call.url.endsWith('/trouble'))?.body), /its channel closed/, 'the daemon has it for its log');
  await page.poll({ events: [], ended: { error: limit } });
  await until(() => page.link().closed, 'the end');
  assert.deepEqual(page.events, [{ type: 'ended', reason: 'limit' }]);
  // Gone while the page slept.
  const asleep = await setup(t);
  const session = await asleep.start();
  session.setHidden?.(true);
  asleep.link().connectionState = 'failed';
  assert.equal(asleep.events.length, 0);
  session.setHidden?.(false);
  assert.deepEqual(asleep.events.map((event) => event.type), ['error', 'ended']);
});

test('a session that does not open says why, and one hung up while it opens is closed on the daemon', async (t) => {
  const page = await setup(t, { open: () => Response.json({ error: 'x', code: 'gpt_live_codex_cli_missing' }, { status: 409 }) });
  await assert.rejects(page.start());
  assert.deepEqual(page.events, [{ type: 'error', code: 'needs-setup', message: 'gpt_live_codex_cli_missing', fatal: true }]);
  assert.equal(page.link().closed, true);

  const slow = await setup(t, { open: () => { slow.abort.abort(); return Response.json({ sdp: 'answer' }, { status: 201 }); } });
  await assert.rejects(slow.start());
  assert.deepEqual(slow.events, []);
  assert.equal(slow.sent.at(-1)!.method, 'DELETE');
});
