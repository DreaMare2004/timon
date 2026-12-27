import assert from 'node:assert/strict';
import test from 'node:test';
import { pageEgressHosts } from '../content-security-policy';
import { refusedDeclaredHost } from '../dictation/destination';
import { grantClientPermissions, resetClientPermissionsForTests } from '../plugin-host/plugin-permissions';
import { register, resetSlotsForTests } from '../plugin-host/slots';
import { chooseAccount, chooseEngine, chosenAccount, chosenEngine } from './choice';
import { consentRequest } from './consent';
import { readVoiceEvent, readSpeechVoices, type VoiceEngine, type VoiceEngineSession, type VoiceStartOptions, type SpeechEngine } from './contract';
import { recordCallDeclarations } from './destination';
import { callEngines, withChosenEngine } from './engines';
import { callLines } from './lines';

const ref = { pluginId: 'acme', engineId: 'talk', label: 'Talk' };
const decl = { id: 'talk', runtime: 'page', egress: ['talk.example.org'] };
const plugin = { id: 'acme', state: 'active', client: {}, voice: { engines: [decl] } };
const session: VoiceEngineSession = { stop() {}, interrupt() {}, async say() { return 'said'; } };
const voice: VoiceEngine = {
  id: 'talk', label: 'Talk', languages: { mode: 'auto', codes: [] },
  capabilities: { bargeIn: false, verbatim: true },
  async availability() { return { state: 'ready' }; },
  async start() { return session; },
};
const entry = { slot: 'voice.engine', pluginId: 'acme', voice };
const options = (): VoiceStartOptions => ({
  callId: 'call', account: null, language: null, brief: '', context: { history: [], facts: { agent: 'agent' } },
  signal: new AbortController().signal, onEvent() {},
  microphone: { stream: {} as MediaStream, onPcm: () => () => {} },
  output: { attach: () => () => {}, play() {}, flush() {}, async drained() {} },
});

test.beforeEach(() => {
  resetSlotsForTests();
  resetClientPermissionsForTests();
  recordCallDeclarations([plugin]);
});

test('registration refuses missing permission, malformed metadata, duplicate ids and missing destinations', () => {
  assert.throws(() => register(entry), /voice:engine/);
  grantClientPermissions('acme', ['voice:engine']);
  assert.throws(() => register({ ...entry, voice: { ...voice, label: '' } }), /Invalid/);
  assert.throws(() => register({ ...entry, voice: { ...voice, id: 'no-declaration' } }), /Undeclared/);
  register(entry);
  assert.throws(() => register({ ...entry, key: 'other' }), /already registered/);
  assert.throws(() => register({ ...entry, slot: 'call.bubble' }), /call:bubble/);
});

test('no microphone before a choice and consent, including refusal, timeout, lost permission and replacement', async () => {
  const grant = grantClientPermissions('acme', ['voice:engine']);
  let opens = 0;
  const open = () => withChosenEngine('alice', 'voice', () => ++opens, 10);
  const remove = register(entry);
  assert.equal(await open(), null);
  chooseEngine('alice', 'voice', ref);
  assert.equal(await open(), null);
  const prompt = consentRequest('alice', 'voice', ref)!;
  prompt.decide('refused');
  assert.equal(await open(), null);
  prompt.decide('granted');
  assert.equal(chosenEngine('bob', 'voice'), null);
  assert.equal(consentRequest('bob', 'voice', ref)?.decision, 'ask');
  remove();
  const silent = register({ ...entry, voice: { ...voice, availability: () => new Promise(() => {}) } });
  assert.equal(await open(), null);
  silent();
  recordCallDeclarations([plugin, { ...plugin, id: 'another' }]);
  grantClientPermissions('another', ['voice:engine']);
  const other = register({ ...entry, pluginId: 'another' });
  assert.equal(await open(), null);
  other();
  register(entry);
  const pending = open();
  grant();
  assert.equal(await pending, null);
  assert.equal(opens, 0);
  assert.equal(callEngines('voice').length, 0);
});

test('an engine lists its accounts or none, within a deadline, and is told the one to run on', async (t) => {
  grantClientPermissions('acme', ['voice:engine']);
  const listed = [{ id: 'one', label: 'One', usable: false, reopensAt: 1_900_000_000_000 }, { id: 'two', label: 'Two', usable: true }];
  assert.throws(() => register({ ...entry, voice: { ...voice, accounts: listed as never } }), /Invalid/);
  let answer: () => Promise<unknown> = async () => listed;
  const started: (string | null)[] = [];
  let remove = register(entry);
  const accounts = async () => callEngines('voice')[0]!.accounts();
  assert.equal(await accounts(), null, 'an engine that declares nothing');
  remove();
  remove = register({ ...entry, voice: { ...voice,
    accounts: () => answer() as ReturnType<NonNullable<VoiceEngine['accounts']>>,
    async start(input) { started.push(input.account); return session; } } });
  assert.deepEqual(await accounts(), listed);
  chooseEngine('nina', 'voice', ref);
  consentRequest('nina', 'voice', ref)!.decide('granted');
  const admitted = await withChosenEngine('nina', 'voice', e => e);
  assert.deepEqual(await admitted!.accounts!(), listed);
  await admitted!.start({ ...options(), account: 'two' });
  assert.deepEqual(started, ['two']);
  const [one] = listed;
  for (const bad of [null, [null], [{ ...one, id: '' }], [one, one], [{ ...one, label: 'x'.repeat(81) }], [{ ...one, usable: 'yes' }],
    [{ ...one, reopensAt: 'soon' }], Array.from({ length: 51 }, (_, i) => ({ ...one, id: String(i) }))]) {
    answer = async () => bad;
    assert.equal(await accounts(), null);
  }
  await assert.rejects(admitted!.accounts!());
  answer = async () => { throw new Error('offline'); };
  assert.equal(await accounts(), null);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  answer = () => new Promise(() => {});
  const late = accounts();
  await Promise.resolve();
  t.mock.timers.tick(60_000);
  assert.equal(await late, null);
  remove();
});

test('the account is kept per person and per engine, and does not ask for consent again', () => {
  grantClientPermissions('acme', ['voice:engine']);
  register(entry);
  chooseEngine('omar', 'voice', ref);
  consentRequest('omar', 'voice', ref)!.decide('granted');
  chooseAccount('omar', ref, { id: 'two', label: 'Two' });
  assert.deepEqual(chosenAccount('omar', ref), { id: 'two', label: 'Two' });
  assert.equal(chosenAccount('pia', ref), null);
  assert.equal(chosenAccount('omar', { ...ref, engineId: 'other' }), null);
  assert.equal(chosenAccount('omar', { pluginId: 'other', engineId: ref.engineId }), null);
  assert.equal(chosenEngine('omar', 'voice')?.engineId, 'talk');
  assert.equal(consentRequest('omar', 'voice', ref)?.decision, 'granted');
  chooseAccount('omar', ref, null);
  assert.equal(chosenAccount('omar', ref), null);
});

test('consent binds the shown service, hosts, history, person and active machine', t => {
  const prompt = consentRequest('carol', 'voice', ref)!;
  prompt.decide('granted');
  for (const change of [{ webrtc: 'Service' }, { context: 'history' }, { egress: 'daemon' }]) {
    recordCallDeclarations([{ ...plugin, voice: { engines: [{ ...decl, ...change }] } }]);
    assert.equal(consentRequest('carol', 'voice', ref)?.decision, 'ask');
    assert.equal(prompt.decide('granted'), false);
  }
  recordCallDeclarations([plugin]);
  chooseEngine('carol', 'voice', ref);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'document', previous); else Reflect.deleteProperty(globalThis, 'document'); });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { documentElement: { getAttribute: () => 'remote' } } });
  assert.equal(prompt.decide('granted'), false);
  assert.equal(consentRequest('carol', 'voice', ref)?.decision, 'ask');
  assert.equal(chosenEngine('carol', 'voice'), null);
});

test('a late start is stopped and never delivers an event after the deadline', async () => {
  grantClientPermissions('acme', ['voice:engine']);
  let finish!: (value: VoiceEngineSession) => void;
  let received!: VoiceStartOptions;
  register({ ...entry, voice: { ...voice, start(input) {
    received = input;
    return new Promise(resolve => { finish = resolve; });
  } } });
  chooseEngine('late', 'voice', ref);
  consentRequest('late', 'voice', ref)!.decide('granted');
  let events = 0;
  const start = { ...options(), onEvent() { events++; } };
  await assert.rejects(withChosenEngine('late', 'voice', e => e.start(start), 10), /timed out/);
  assert.equal(received.signal.aborted, true);
  assert.equal(received.context, null);
  let stopped = false;
  finish({ ...session, stop() { stopped = true; } });
  await Promise.resolve();
  received.onEvent({ type: 'connected' });
  assert.equal(stopped, true);
  assert.equal(events, 0);
});

test('only well-formed events and results survive a live session', async () => {
  for (const event of [null, { type: 'heard', text: 'hi' }, { type: 'request', requestId: '', text: null },
    { type: 'error', code: 'fake', fatal: true, message: '' }, { type: 'voice-speaking', active: 1 },
    { type: 'spoken', turnId: 'id', text: 'hi', final: true, startMs: NaN }, { type: 'ended', reason: 'unknown' }]) {
    assert.equal(readVoiceEvent(event), null);
  }
  grantClientPermissions('acme', ['voice:engine']);
  let received!: VoiceStartOptions;
  register({ ...entry, voice: { ...voice, async start(input) {
    received = input;
    return { ...session, say: async () => 'bad' as 'said' };
  } } });
  chooseEngine('dana', 'voice', ref);
  consentRequest('dana', 'voice', ref)!.decide('granted');
  const events: unknown[] = [];
  const live = await withChosenEngine('dana', 'voice', e => e.start({ ...options(), onEvent: e => events.push(e) }));
  assert.ok(live);
  received.onEvent({ type: 'request', requestId: 'id', text: null });
  await assert.rejects(live.say({ kind: 'answer', id: 'id', text: 'yes' }));
  live.stop();
  received.onEvent({ type: 'connected' });
  assert.deepEqual(events, [{ type: 'request', requestId: 'id', text: null }]);
});

test('speech has independent consent, checked voices and a checked session', async () => {
  const speech: SpeechEngine = {
    id: 'talk', label: 'Speech', languages: voice.languages, availability: voice.availability,
    async voices() { return [{ id: 'en', label: 'Test', language: 'en-US' }]; },
    async start() { return { stop() {}, interrupt() {}, async speak() { return 'done'; } }; },
  };
  assert.equal(readSpeechVoices([{ id: 'bad' }]), null);
  recordCallDeclarations([{ ...plugin, speech: plugin.voice }]);
  const registration = { pluginId: 'acme', slot: 'speech.engine', speech };
  assert.throws(() => register(registration), /speech:engine/);
  grantClientPermissions('acme', ['speech:engine']);
  register(registration);
  chooseEngine('sam', 'speech', ref);
  consentRequest('sam', 'voice', ref)!.decide('granted');
  assert.equal(await withChosenEngine('sam', 'speech', () => true), null);
  consentRequest('sam', 'speech', ref)!.decide('granted');
  const engine = await withChosenEngine('sam', 'speech', e => e);
  assert.ok(engine);
  assert.deepEqual(await engine.voices(), await speech.voices());
  const { callId, output, signal } = options();
  const live = await engine.start({ callId, output, signal, voice: null, language: null, onError() {} });
  assert.equal(await live.speak('Hello'), 'done');
  live.stop();
});

/** Live sessions of both kinds, started under a 10 ms deadline. The engine speaks until `settle`. */
async function speakingSessions(user: string, signal: AbortSignal) {
  let settle!: { resolve: (value: string) => void; reject: (error: Error) => void };
  const talking = <T>() => new Promise<T>((resolve, reject) => { settle = { resolve: resolve as (value: string) => void, reject }; });
  let stops = 0;
  const stop = () => { stops++; settle.reject(new Error('stopped')); };
  recordCallDeclarations([{ ...plugin, speech: plugin.voice }]);
  grantClientPermissions('acme', ['voice:engine', 'speech:engine']);
  register({ ...entry, voice: { ...voice, async start() { return { stop, interrupt() {}, say: () => talking() }; } } });
  register({ pluginId: 'acme', slot: 'speech.engine', speech: {
    id: 'talk', label: 'Speech', languages: voice.languages, availability: voice.availability,
    async voices() { return []; },
    async start() { return { stop, interrupt() {}, speak: () => talking() }; },
  } satisfies SpeechEngine });
  for (const kind of ['voice', 'speech'] as const) {
    chooseEngine(user, kind, ref);
    consentRequest(user, kind, ref)!.decide('granted');
  }
  const { callId, output } = options();
  const call = await withChosenEngine(user, 'voice', e => e.start({ ...options(), signal }), 10);
  const speech = await withChosenEngine(user, 'speech',
    e => e.start({ callId, output, signal, voice: null, language: null, onError() {} }), 10);
  assert.ok(call && speech);
  return {
    say: () => call.say({ kind: 'answer', id: 'id', text: 'A long answer' }), speak: () => speech.speak('A long answer'),
    settle: (value: string) => settle.resolve(value), crash: () => settle.reject(new Error('crashed')), stops: () => stops,
  };
}

test('speech outlasts the start deadline, and still fails on a crash or an unknown result', async () => {
  const live = await speakingSessions('erin', new AbortController().signal);
  for (const [speak, result] of [[live.say, 'said'], [live.speak, 'done']] as const) {
    let settled = false;
    const pending = speak().finally(() => { settled = true; });
    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal(settled, false);
    live.settle(result);
    assert.equal(await pending, result);
    const crashed = speak();
    live.crash();
    await assert.rejects(crashed, /crashed/);
    const unknown = speak();
    live.settle('bad');
    await assert.rejects(unknown, /Invalid speech result/);
  }
  assert.equal(live.stops(), 0);
});

test('the end of the call cuts pending speech, even when the engine rejects it or stays silent', async () => {
  for (const [user, method, result] of [['fay', 'say', 'dropped'], ['gus', 'speak', 'interrupted']] as const) {
    resetSlotsForTests();
    const call = new AbortController();
    const live = await speakingSessions(user, call.signal);
    const silent = live[method]();
    const rejected = live[method]();
    call.abort();
    assert.equal(await silent, result);
    assert.equal(await rejected, result);
    assert.equal(await live[method](), result);
    assert.equal(live.stops(), 2);
  }
});

test('nothing follows `ended`, not even an event sent while the call hears of it', async () => {
  grantClientPermissions('acme', ['voice:engine']);
  let received!: VoiceStartOptions;
  register({ ...entry, voice: { ...voice, async start(input) { received = input; return session; } } });
  chooseEngine('hal', 'voice', ref);
  consentRequest('hal', 'voice', ref)!.decide('granted');
  const events: string[] = [];
  const onEvent: VoiceStartOptions['onEvent'] = event => {
    events.push(event.type);
    if (event.type === 'ended') received.onEvent({ type: 'reconnecting' });
  };
  const live = await withChosenEngine('hal', 'voice', e => e.start({ ...options(), onEvent }));
  received.onEvent({ type: 'ended', reason: 'unknown' as 'idle' });
  received.onEvent({ type: 'connected' });
  received.onEvent({ type: 'ended', reason: 'service' });
  received.onEvent({ type: 'heard', turnId: 'late', text: 'late', final: true });
  received.onEvent({ type: 'ended', reason: 'idle' });
  assert.deepEqual(events, ['connected', 'ended']);
  live?.stop();
});

test('CSP and install disclosures follow active page declarations only', () => {
  const both = { ...plugin, speech: { engines: [{ ...decl, egress: ['speech.example.org'] }] } };
  assert.deepEqual(pageEgressHosts([both]), ['speech.example.org', 'talk.example.org']);
  assert.deepEqual(pageEgressHosts([{ ...both, state: 'stopped' }]), []);
  assert.deepEqual(pageEgressHosts([{ ...plugin, voice: { engines: [{ ...decl, runtime: 'daemon' }] } }]), []);
  assert.deepEqual(pageEgressHosts([{ ...plugin, voice: { engines: [{ ...decl, egress: ['https://invalid'] }] } }]), []);
  assert.equal(refusedDeclaredHost('connect-src', 'wss://talk.example.org')?.pluginId, 'acme');
  assert.match(callLines(both).join(' '), /speech.example.org/);
});
