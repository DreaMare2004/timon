/**
 * The one call of a window: nothing is captured before the consent, what is
 * muted is silent, and the end cuts the microphone and the sound whatever the
 * engine does.
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { announceAccount } from '../account-change';
import { decideEngineConsent, engineConsent } from '../dictation/consent';
import { recordDictationDeclarations } from '../dictation/destination';
import { grantClientPermissions } from '../plugin-host/plugin-permissions';
import { declareSlot, register, resetSlotsForTests } from '../plugin-host/slots';
import { fakeBrowserLocks } from './browser-locks.fixture';
import { fakeMedia, FakeStream, type FakeTrack } from './call-media.fixture';
import { consentRequest } from './consent';
import type { CallCommands, CallView, VoiceEngine, VoiceStartOptions } from './contract';
import { recordCallDeclarations } from './destination';
import { callConsentAsk, callEars, callFrame, callHost, callIsLive, hangUpCall, mountCallStage, subscribeCall, type CallLease } from './lease';
import { callInProgress, CALL_QUIET_LOCK } from './quiet';

const ref = { pluginId: 'acme', engineId: 'acme-voice' };
const commands: CallCommands = { hangUp() {}, setMuted() {}, interrupt() {}, restart() {}, openConversation() {} };
const view: CallView = {
  phase: 'live', activity: 'listening', muted: false, startedAt: 0, interlocutor: { agent: 'a', label: 'A', missionId: null },
  engine: { id: 'acme-voice', label: 'Acme', account: null }, turns: [], pendingRequests: 0, problem: null,
};
const options = (lease: CallLease, signal = new AbortController().signal): VoiceStartOptions => ({
  callId: 'c', account: null, language: null, microphone: lease.microphone, output: lease.output, brief: '', context: null, signal, onEvent() {},
});
const flush = () => new Promise((r) => setTimeout(r, 0));

function setup(t: TestContext, engine: Partial<VoiceEngine> = {}, replace = true) {
  resetSlotsForTests();
  let unmount = () => {};
  let revoke = () => {};
  // First in line: the hooks run in order, and the end of a call still needs the browser below.
  t.after(() => { unmount(); revoke(); announceAccount(null); resetSlotsForTests(); recordCallDeclarations([]); recordDictationDeclarations([]); });
  const { media, navigatorOf } = fakeMedia(t);
  const store = new Map<string, string>();
  const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
  const win = Object.assign(new EventTarget(), { localStorage });
  media.install('window', win);
  media.install('localStorage', localStorage);
  media.install('document', Object.assign(new EventTarget(), { visibilityState: 'visible', documentElement: { getAttribute: () => null } }));
  media.install('navigator', navigatorOf({}));
  recordCallDeclarations([{ id: 'acme', label: 'Acme Calls', state: 'active', client: {}, voice: { engines: [{ id: 'acme-voice', runtime: 'daemon', egress: 'daemon', webrtc: 'Acme Cloud', context: 'history' }] } }]);
  revoke = grantClientPermissions('acme', ['voice:engine']);
  register({ slot: 'voice.engine', pluginId: 'acme', voice: {
    id: 'acme-voice', label: 'Acme', languages: { codes: [], mode: 'auto' }, capabilities: { bargeIn: true, verbatim: true },
    availability: async () => ({ state: 'ready' }),
    start: async () => ({ say: async () => 'said', interrupt() {}, stop() {} }),
    ...engine,
  } });
  announceAccount('rom');
  unmount = mountCallStage({ confirmReplace: async () => replace });
  return { media, win, store, revoke, unmount, track: () => media.streams.at(-1)!.tracks[0] as FakeTrack };
}

async function openAllowed(): Promise<CallLease> {
  const opening = callHost.open({ engine: ref });
  callConsentAsk()?.answer('granted');
  const lease = await opening;
  assert.ok(lease);
  return lease;
}

test('no microphone before the answer; closing the card keeps nothing, a no is kept and never asked again', async (t) => {
  const { media } = setup(t);
  const first = callHost.open({ engine: ref });
  // Still in the click: the sound device is taken, the microphone is not.
  assert.equal(media.contexts.length, 1);
  await flush();
  const ask = callConsentAsk();
  assert.deepEqual(ask?.items.map(({ engine, plugin, service, data, webrtc }) => ({ engine, plugin, service, data, webrtc })),
    [{ engine: 'Acme', plugin: 'Acme Calls', service: 'Acme Cloud', data: 'history', webrtc: 'Acme Cloud' }]);
  assert.equal(media.streams.length, 0);
  ask!.answer(null);
  assert.equal(await first, null);
  assert.equal(media.contexts[0]!.state, 'closed');
  assert.equal(consentRequest('rom', 'voice', ref)?.decision, 'ask');

  const second = callHost.open({ engine: ref });
  callConsentAsk()!.answer('refused');
  assert.equal(await second, null);
  assert.equal(await callHost.open({ engine: ref }), null);
  assert.equal(callConsentAsk(), null);
  assert.equal(media.streams.length, 0);
  assert.equal(callFrame(), null);
});

test('whoever is told of a call reads it as live at once: the dictation gives the microphone up then', async (t) => {
  setup(t);
  const read: boolean[] = [];
  t.after(subscribeCall(() => { if (callFrame()) read.push(callIsLive()); }));
  await openAllowed();
  assert.deepEqual(read, [true]);
  hangUpCall();
  assert.equal(callIsLive(), false);
});

test('muted is silence in the stream and in the blocks, and an engine cannot open it again', async (t) => {
  const { media, track } = setup(t);
  const lease = await openAllowed();
  const heard: number[] = [];
  lease.microphone.onPcm(() => { throw new Error('engine'); });
  const off = lease.microphone.onPcm((pcm) => { heard.push(Math.max(...pcm)); });
  await flush();
  const block = () => new Float32Array(1_600).fill(0.5);
  media.speak(block());
  lease.setMuted(true);
  assert.equal(callFrame()?.muted, true);
  lease.microphone.stream.getAudioTracks()[0]!.enabled = true;
  assert.equal(track().audible, false);
  media.speak(block());
  assert.equal(callFrame()?.levels().person, 0);
  lease.setMuted(false);
  assert.equal(track().audible, true);
  assert.ok(callFrame()!.levels().person > 0);
  off();
  media.speak(block());
  assert.deepEqual(heard, [0.5, 0]);
});

test('an engine that stops, silences or takes out the track leaves the call its microphone, and hanging up still ends it', async (t) => {
  const { track } = setup(t);
  const lease = await openAllowed();
  const { stream } = lease.microphone;
  const mine = stream.getAudioTracks()[0]!;
  await lease.engine.start(options(lease));
  // What an engine does on its way out.
  mine.enabled = false;
  mine.stop();
  stream.removeTrack(mine);
  assert.equal(track().readyState, 'live');
  assert.equal(callIsLive(), true);
  // The next one, on the same call, hears the person.
  await lease.engine.start(options(lease));
  assert.deepEqual(stream.getAudioTracks(), [mine]);
  assert.equal(track().audible, true);
  // Whole again, but never against the mute.
  mine.enabled = false;
  lease.setMuted(true);
  await lease.engine.start(options(lease));
  assert.equal(track().audible, false);
  lease.setMuted(false);
  assert.equal(track().audible, true);

  stream.removeTrack(mine);
  hangUpCall();
  assert.equal(track().readyState, 'ended');
});

test('hanging up cuts the microphone and the sound whatever the engine and the plugin do', async (t) => {
  const seen: string[] = [];
  let release = () => {};
  const { media, track } = setup(t, {
    start: ({ signal }) => {
      signal.addEventListener('abort', () => { seen.push(`${track().readyState} ${media.contexts[0]!.state}`); });
      // Never answers by itself, then fails once the call is long over.
      return new Promise((_, reject) => { release = () => reject(new Error('late')); });
    },
  });
  t.mock.method(console, 'warn', () => {});
  const lease = await openAllowed();
  const reasons: string[] = [];
  lease.onEnd(() => { throw new Error('plugin'); });
  lease.onEnd((reason) => { reasons.push(reason); });
  lease.publish(view, { ...commands, hangUp() { throw new Error('plugin'); } });
  const started = lease.engine.start(options(lease)).catch(() => 'stopped');
  await flush();
  lease.output.play(new Float32Array(1_600), 16_000);
  const drained = lease.output.drained();
  callFrame()!.commands!.hangUp();
  assert.equal(track().readyState, 'ended');
  assert.equal(media.sources[0]!.stopped, true);
  assert.equal(media.contexts[0]!.state, 'closed');
  assert.ok(media.cancelledVoices > 0);
  assert.equal(lease.signal.aborted, true);
  assert.deepEqual(reasons, ['hung-up']);
  assert.equal(callFrame(), null);
  assert.equal(callIsLive(), false);
  await drained;
  release();
  assert.equal(await started, 'stopped');
  assert.deepEqual(seen, ['ended closed']);
  await assert.rejects(lease.engine.start(options(lease)));
  // Too late to be told of the end by the event: told all the same.
  const late: string[] = [];
  lease.onEnd((reason) => { late.push(reason); });
  await flush();
  assert.deepEqual(late, ['hung-up']);
});

test('the voice is queued, dropped at once by an interruption, and cut without the plugin', async (t) => {
  const { media } = setup(t);
  const lease = await openAllowed();
  lease.publish(view, { ...commands, interrupt() { throw new Error('plugin'); } });
  t.mock.method(console, 'warn', () => {});
  lease.output.play(new Float32Array(16_000), 16_000);
  lease.output.play(new Float32Array(16_000), 16_000);
  assert.equal(media.sources[1]!.startedAt! - media.sources[0]!.startedAt!, 1);
  let done = false;
  void lease.output.drained().then(() => { done = true; });
  media.sources[0]!.finish();
  await flush();
  assert.equal(done, false);
  callFrame()!.commands!.interrupt();
  await flush();
  assert.equal(media.sources[1]!.stopped, true);
  assert.equal(done, true);
  assert.equal(callIsLive(), true);
});

test('how the voice played is told from what the engine knows of its link, and only then', async (t) => {
  let say = (_text: string) => {};
  const { media } = setup(t, { start: async (opts) => {
    say = (text) => opts.onEvent({ type: 'spoken', turnId: 'v', text, final: false });
    return { say: async () => 'said', interrupt() {}, stop() {} };
  } });
  const reports: Array<{ when: string; spoke: boolean; attached: boolean; paused: boolean }> = [];
  const cut: unknown[] = [];
  const heard: string[] = [];
  const run = async (attach: (lease: CallLease) => void) => {
    const lease = await openAllowed();
    lease.onPlayback((report) => {
      reports.push(report);
      cut.push(media.elements.at(-1)?.paused);
    });
    await lease.engine.start({ ...options(lease), onEvent: (event) => { heard.push(event.type); } });
    assert.ok(callEars()?.person && callEars()?.voice);
    attach(lease);
    say('hello');
    lease.release();
    assert.equal(callEars(), null);
    hangUpCall();
  };
  const remote = () => new FakeStream() as unknown as MediaStream;
  await run((lease) => { lease.output.attach(remote(), async () => new Map() as unknown as RTCStatsReport); });
  assert.deepEqual(
    reports.map(({ when, spoke, attached, paused }) => ({ when, spoke, attached, paused })),
    [{ when: 'end', spoke: true, attached: true, paused: false }],
    'measured while it still played: hanging up is not a player that stopped',
  );
  assert.deepEqual(cut, [true], 'the voice is cut before anybody is told');
  await run((lease) => { lease.output.attach(remote()); });
  assert.equal(reports.length, 1, 'a link that says nothing of itself is not called silent');
  await run((lease) => { lease.output.play(new Float32Array(160), 16_000); });
  assert.equal(reports.length, 1, 'blocks of sound do not go through the player: no fault to find there');
  assert.deepEqual(heard, ['spoken', 'spoken', 'spoken']);
});

test('a call ends with its microphone, its account, its consent, its plugin or the page, and says which', async (t) => {
  const { win, track, unmount } = setup(t);
  const over = async (act: () => void) => {
    const lease = await openAllowed();
    lease.publish(view, commands);
    let reason = '';
    lease.onEnd((why) => { reason = why; });
    const held = track();
    act();
    assert.equal(held.readyState, 'ended');
    return reason;
  };
  assert.equal(await over(() => track().unplug()), 'microphone-lost');
  // What is left on screen says why, until the person closes it.
  assert.equal(callFrame()?.live, false);
  assert.equal(callFrame()?.view?.phase, 'ended');
  hangUpCall();
  assert.equal(callFrame(), null);
  assert.equal(await over(() => { win.dispatchEvent(new Event('pagehide')); }), 'released');
  assert.equal(await over(() => { consentRequest('rom', 'voice', ref)!.decide(null); }), 'released');
  assert.equal(await over(() => announceAccount('ana')), 'signed-out');
  assert.equal(callFrame(), null);
  announceAccount('rom');
  assert.equal(await over(() => recordCallDeclarations([])), 'released');
  recordCallDeclarations([{ id: 'acme', state: 'active', client: {}, voice: { engines: [{ id: 'acme-voice', runtime: 'page', egress: 'none' }] } }]);
  assert.equal(await over(unmount), 'released');
  await assert.rejects(callHost.open({ engine: ref }), { code: 'unavailable' });
});

test('a consent taken back while the system asks for the microphone leaves nothing open', async (t) => {
  const { media } = setup(t);
  let give = (_: FakeStream) => {};
  media.ask = () => new Promise((resolve) => { give = resolve; });
  const opening = callHost.open({ engine: ref });
  callConsentAsk()!.answer('granted');
  await flush();
  await assert.rejects(callHost.open({ engine: ref }), { code: 'busy' });
  consentRequest('rom', 'voice', ref)!.decide('refused');
  give(new FakeStream());
  assert.equal(await opening, null);
  assert.equal(media.streams[0]!.tracks[0]!.readyState, 'ended');
});

test('a refused or missing microphone is an error with its code, not a refusal of the person', async (t) => {
  const { media } = setup(t);
  media.ask = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
  const opening = callHost.open({ engine: ref });
  callConsentAsk()!.answer('granted');
  await assert.rejects(opening, { code: 'denied' });
  media.ask = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotFoundError' }));
  await assert.rejects(callHost.open({ engine: ref }), { code: 'unavailable' });
  assert.ok(media.contexts.every((context) => context.state === 'closed'));
});

test('a second call asks before it takes the place of the first', async (t) => {
  let yes = false;
  const { media } = setup(t);
  mountCallStage({ confirmReplace: async () => yes });
  const first = await openAllowed();
  let reason = '';
  first.onEnd((why) => { reason = why; });
  assert.equal(await callHost.open({ engine: ref }), null);
  assert.equal(callHost.current(), first);
  yes = true;
  const second = await callHost.open({ engine: ref });
  assert.equal(reason, 'replaced');
  assert.equal(callHost.current(), second);
  assert.deepEqual(media.streams.map((stream) => stream.tracks[0]!.readyState), ['ended', 'live']);
});

test('one call per browser: another window asks, then takes it over', async (t) => {
  const { media, track } = setup(t);
  // One holder; `steal` rejects the request of the one before, as a browser does.
  let evict: (() => void) | null = () => {};
  const asked: LockOptions[] = [];
  media.locks = { request: (name: string, options: LockOptions, run: (lock: unknown) => unknown) => {
    if (name === CALL_QUIET_LOCK) return Promise.resolve(run({}));
    asked.push(options);
    if (evict && !options.steal) return Promise.resolve(run(null));
    evict?.();
    return new Promise((resolve, reject) => {
      evict = () => reject(new Error('stolen'));
      void Promise.resolve(run({})).then((value) => { evict = null; resolve(value); });
    });
  } } as unknown as LockManager;
  const lease = await openAllowed();
  assert.deepEqual(asked, [{ ifAvailable: true }, { steal: true }]);
  let reason = '';
  lease.onEnd((why) => { reason = why; });
  evict!();
  await flush();
  assert.equal(reason, 'replaced');
  assert.equal(track().readyState, 'ended');
});

test('the whole browser keeps quiet from the yes to the end of the call, however it ends', async (t) => {
  let ready: (state: { state: 'ready' } | { state: 'needs-setup' }) => void = () => {};
  const { media, track } = setup(t, { availability: () => new Promise((resolve) => { ready = resolve; }) });
  const browser = fakeBrowserLocks();
  const mine = browser.open();
  const { locks: elsewhere } = browser.open();
  media.locks = mine.locks;
  // What another tab reads, then this one.
  const quiet = async () => {
    const { held } = await elsewhere.query();
    const there = held!.some((lock) => lock.name === CALL_QUIET_LOCK);
    assert.equal(await callInProgress(), there);
    return there;
  };
  const connecting = async () => {
    const opening = callHost.open({ engine: ref });
    callConsentAsk()?.answer('granted');
    await flush();
    assert.equal(await quiet(), true, 'while the call is connecting');
    return opening;
  };
  const connected = async () => {
    const opening = connecting();
    await flush();
    await flush();
    ready({ state: 'ready' });
    const lease = await opening;
    assert.ok(lease);
    return lease;
  };

  const asked = callHost.open({ engine: ref });
  await flush();
  assert.equal(await quiet(), false, 'a card left open is not a call yet');
  callConsentAsk()!.answer(null);
  await asked;

  const lease = await connected();
  assert.equal(await quiet(), true);
  lease.setMuted(true);
  assert.equal(await quiet(), true, 'a muted microphone is still a call');
  hangUpCall();
  await flush();
  assert.equal(await quiet(), false);

  await connected();
  track().unplug();
  await flush();
  assert.equal(await quiet(), false, 'the microphone was lost');

  const unready = connecting().catch((error: { code?: string }) => error.code);
  await flush();
  await flush();
  ready({ state: 'needs-setup' });
  assert.equal(await unready, 'needs-setup');
  await flush();
  assert.equal(await quiet(), false, 'the engine was not ready');

  media.ask = () => Promise.reject(new Error('refused'));
  await assert.rejects(connected());
  await flush();
  assert.equal(await quiet(), false, 'no microphone');

  media.ask = () => Promise.resolve(new FakeStream());
  await connected();
  mine.crash();
  assert.equal((await elsewhere.query()).held!.length, 0, 'the tab of the call is gone, and its silence with it');
});

test('a call made of parts asks for all of them at once, and its no does not stop dictation', async (t) => {
  setup(t);
  const revoke = grantClientPermissions('ears', ['dictation:engine']);
  t.after(revoke);
  recordDictationDeclarations([{ id: 'ears', label: 'Ears', dictation: { engines: [{ id: 'ears-cloud', runtime: 'page', egress: ['api.ears.com'] }] } }]);
  try { declareSlot('dictation.engine', 'keyed'); } catch { /* declared at boot */ }
  register({ slot: 'dictation.engine', pluginId: 'ears', dictation: {
    id: 'ears-cloud', label: 'Ears Cloud', languages: { codes: [], mode: 'auto' }, interim: 'live', availability: async () => ({ state: 'ready' }),
    start: async () => ({ feed() {}, stop: async () => {}, abort() {} }),
  } as never });
  const parts = [{ pluginId: 'ears', engineId: 'ears-cloud' }];
  const refused = callHost.open({ engine: ref, parts });
  assert.deepEqual(callConsentAsk()!.items.map((item) => item.service), ['Acme Cloud', 'api.ears.com']);
  callConsentAsk()!.answer('refused');
  assert.equal(await refused, null);
  assert.equal(engineConsent('ears', 'ears-cloud'), 'ask');

  consentRequest('rom', 'voice', ref)!.decide(null);
  decideEngineConsent('ears', 'ears-cloud', 'granted');
  const opening = callHost.open({ engine: ref, parts });
  assert.deepEqual(callConsentAsk()!.items.map((item) => item.engine), ['Acme'], 'the dictation consent already given stands');
  callConsentAsk()!.answer('granted');
  assert.ok(await opening);
  assert.equal(callFrame()?.service, 'Acme Cloud + api.ears.com');
  assert.equal(await callHost.open({ engine: ref, parts: [{ pluginId: 'ears', engineId: 'gone' }] }).catch((e: { code?: string }) => e.code), 'unavailable');
});
