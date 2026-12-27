import assert from 'node:assert/strict';
import test, { before, type TestContext } from 'node:test';
import {
  DEFAULT_NOTIFICATION_SOUND_PREFS,
  readNotificationSoundPrefs,
  setEventSound,
  type NotificationSoundPrefs,
  type SoundChoice,
  type SoundEvent,
} from '../../../plugins/notifications/src/notification-sounds';
import type * as Player from '../../../plugins/notifications/src/notification-sound-player';
import type * as Behavior from '../../../plugins/notifications/src/sound-behavior';
import { packagePart } from './package-client-test-dom';
import { fakeBrowserLocks } from './voice/browser-locks.fixture';
import type * as Quiet from './voice/quiet';
import { beginCallQuiet, callInProgress, CALL_QUIET_LOCK, onCallStart } from './voice/quiet';

let HIDDEN_TAB_DELAY_MS: typeof Player.HIDDEN_TAB_DELAY_MS;
let startNotificationSounds: typeof Behavior.startNotificationSounds;
let player: typeof Player;
before(async () => {
  const part = await packagePart<typeof Player & typeof Behavior>('notifications', ['notification-sound-player.ts', 'sound-behavior.ts']);
  ({ HIDDEN_TAB_DELAY_MS, startNotificationSounds } = part);
  player = part;
});
type SoundBehaviorDeps = Behavior.SoundBehaviorDeps;

/**
 * The behavior listens to the stream every tab already shares, and plays one
 * sound per event in ONE tab — preferring a visible one.
 */

type Listener = (event: MessageEvent) => void;

function fakeStream() {
  const listeners = new Map<string, Set<Listener>>();
  return {
    on(type: string, listener: Listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener);
      return () => { listeners.get(type)?.delete(listener); };
    },
    emit(type: string, body: unknown) {
      for (const listener of listeners.get(type) ?? []) listener({ data: JSON.stringify(body) } as MessageEvent);
    },
    count: () => [...listeners.values()].reduce((n, set) => n + set.size, 0),
  };
}

function sharedStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
}

type Tab = { played: Array<[SoundChoice, number]>; toasts: string[]; waits: number[]; stop: () => void };

function tab(
  stream: ReturnType<typeof fakeStream>,
  opts: { prefs?: NotificationSoundPrefs | null; canPlay?: boolean; visible?: boolean; storage?: ReturnType<typeof sharedStorage>; clock?: () => number; inCall?: () => Promise<boolean> } = {},
): Tab {
  const played: Array<[SoundChoice, number]> = [];
  const toasts: string[] = [];
  const waits: number[] = [];
  const storage = opts.storage ?? sharedStorage();
  const deps: SoundBehaviorDeps = {
    on: stream.on,
    prefs: () => (opts.prefs === undefined ? DEFAULT_NOTIFICATION_SOUND_PREFS : opts.prefs),
    canPlay: () => opts.canPlay ?? true,
    visible: () => opts.visible ?? true,
    claimEnv: () => ({ storage, locks: null, now: opts.clock ?? (() => Date.now()) }),
    inCall: opts.inCall ?? (async () => false),
    onCallStart: () => () => {},
    play: (sound, volume) => { played.push([sound, volume]); return true; },
    stop: () => {},
    toast: (title) => { toasts.push(title); },
    wait: async (ms) => { waits.push(ms); },
  };
  return { played, toasts, waits, stop: startNotificationSounds(deps) };
}

const settle = () => new Promise((resolve) => { setTimeout(resolve, 0); });
const permission = (id: string) => ({ kind: 'event', missionId: 'm1', type: 'permission_request', timestamp: 1, payload: { id, tool_name: 'ask_user' } });

test('each event plays its own sound at the global volume', async () => {
  const stream = fakeStream();
  let now = 0;
  const t = tab(stream, { clock: () => (now += 10_000) });
  stream.emit('task_done', { kind: 'task_done', taskId: 't1' });
  stream.emit('task_blocked', { kind: 'task_blocked', taskId: 't2' });
  stream.emit('event', permission('p1'));
  await settle();
  assert.deepEqual(t.played, [['chime', 60], ['fall', 60], ['rise', 60]]);
  t.stop();
});

test('a disabled event, a muted volume or unknown settings play nothing', async () => {
  const stream = fakeStream();
  const off = tab(stream, { prefs: setEventSound(DEFAULT_NOTIFICATION_SOUND_PREFS, 'taskDone', { enabled: false }) });
  const muted = tab(stream, { prefs: { ...DEFAULT_NOTIFICATION_SOUND_PREFS, volume: 0 } });
  const loading = tab(stream, { prefs: null });
  stream.emit('task_done', { kind: 'task_done', taskId: 't1' });
  await settle();
  assert.deepEqual([off.played, muted.played, loading.played], [[], [], []]);
  for (const t of [off, muted, loading]) t.stop();
});

test('two tabs receive the message; only one plays it', async () => {
  const stream = fakeStream();
  const storage = sharedStorage();
  const a = tab(stream, { storage });
  const b = tab(stream, { storage });
  stream.emit('event', permission('p2'));
  await settle();
  assert.equal(a.played.length + b.played.length, 1);
  a.stop(); b.stop();
});

test('a hidden tab leaves the sound to a visible one, and still plays when alone', async () => {
  const stream = fakeStream();
  const storage = sharedStorage();
  const hidden = tab(stream, { storage, visible: false });
  const visible = tab(stream, { storage, visible: true });
  stream.emit('task_done', { kind: 'task_done', taskId: 't3' });
  await settle();
  assert.deepEqual(hidden.waits, [HIDDEN_TAB_DELAY_MS]);
  assert.equal(visible.played.length, 1);
  assert.equal(hidden.played.length, 0);
  visible.stop(); hidden.stop();

  const solo = fakeStream();
  const lone = tab(solo, { visible: false });
  solo.emit('task_done', { kind: 'task_done', taskId: 't4' });
  await settle();
  assert.equal(lone.played.length, 1);
  lone.stop();
});

test('a tab nobody has clicked yet never takes the sound from one that can play', async () => {
  const stream = fakeStream();
  const storage = sharedStorage();
  const locked = tab(stream, { storage, canPlay: false });
  const unlocked = tab(stream, { storage, visible: false });
  stream.emit('task_done', { kind: 'task_done', taskId: 't5' });
  await settle();
  assert.equal(locked.played.length, 0);
  assert.equal(unlocked.played.length, 1);
  locked.stop(); unlocked.stop();
});

test('stopping the behavior unsubscribes from the stream', () => {
  const stream = fakeStream();
  const t = tab(stream);
  assert.equal(stream.count(), 5);
  t.stop();
  assert.equal(stream.count(), 0);
});

test('the event travels with the sound, so an imported file is the event\'s own', async () => {
  const stream = fakeStream();
  const prefs = readNotificationSoundPrefs({ events: { taskDone: { sound: 'custom' } } });
  const seen: Array<[SoundChoice, SoundEvent]> = [];
  const deps: SoundBehaviorDeps = {
    on: stream.on,
    prefs: () => prefs,
    canPlay: () => true,
    visible: () => true,
    claimEnv: () => ({ storage: sharedStorage(), locks: null, now: () => Date.now() }),
    inCall: async () => false,
    onCallStart: () => () => {},
    play: (sound, _volume, event) => { seen.push([sound, event]); return true; },
    stop: () => {},
    toast: () => {},
    wait: async () => {},
  };
  const stop = startNotificationSounds(deps);
  stream.emit('task_done', { kind: 'task_done', taskId: 't-custom' });
  await settle();
  stop();
  assert.deepEqual(seen, [['custom', 'taskDone']]);
});

const started = (taskId: string, title = 'Ship it') => ({ kind: 'task_started', taskId, title });
const startOn = (toast: boolean) => ({
  ...setEventSound(DEFAULT_NOTIFICATION_SOUND_PREFS, 'taskStarted', { enabled: true }),
  taskStartedToast: toast,
});

test('a task start is silent and shows nothing by default', async () => {
  const stream = fakeStream();
  const t = tab(stream);
  stream.emit('task_started', started('s0'));
  await settle();
  assert.deepEqual([t.played, t.toasts], [[], []]);
  t.stop();
});

test('a task start, switched on, plays its sound and shows its toast once across tabs', async () => {
  const stream = fakeStream();
  const storage = sharedStorage();
  let now = 0;
  const clock = () => (now += 10_000);
  const a = tab(stream, { storage, prefs: startOn(true), clock });
  const b = tab(stream, { storage, prefs: startOn(true), clock });
  stream.emit('task_started', started('s1'));
  await settle();
  assert.deepEqual([...a.played, ...b.played], [['pop', 60]]);
  assert.deepEqual([...a.toasts, ...b.toasts], ['Ship it'], 'the toast does not take the sound\'s claim, nor the reverse');
  a.stop(); b.stop();
});

test('the toast of a task start shows with the volume at zero, the sound off, or audio still locked', async () => {
  const stream = fakeStream();
  const muted = tab(stream, { prefs: { ...startOn(true), volume: 0 } });
  const soundOff = tab(stream, { prefs: { ...DEFAULT_NOTIFICATION_SOUND_PREFS, taskStartedToast: true } });
  const locked = tab(stream, { prefs: startOn(true), canPlay: false });
  stream.emit('task_started', started('s2', 'Quiet'));
  await settle();
  for (const t of [muted, soundOff, locked]) {
    assert.deepEqual(t.played, []);
    assert.deepEqual(t.toasts, ['Quiet']);
    t.stop();
  }
});

test('the same start received twice plays and shows once', async () => {
  const stream = fakeStream();
  let now = 0;
  const t = tab(stream, { prefs: startOn(true), clock: () => (now += 10_000) });
  stream.emit('task_started', started('s3'));
  stream.emit('task_started', started('s3'));
  await settle();
  assert.equal(t.played.length, 1);
  assert.equal(t.toasts.length, 1);
  t.stop();
});

/** This tab in a browser where another one may hold a call. */
function browserOf(t: TestContext) {
  const browser = fakeBrowserLocks();
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { locks: browser.open().locks }, configurable: true });
  t.after(() => { if (saved) Object.defineProperty(globalThis, 'navigator', saved); });
  return {
    callElsewhere() {
      const other = browser.open();
      let hangUp = () => {};
      void other.locks.request(CALL_QUIET_LOCK, { mode: 'shared' }, () => new Promise<void>((resolve) => { hangUp = resolve; }));
      return { hangUp: () => hangUp(), crash: other.crash };
    },
  };
}

for (const [how, place] of [['hung up', 'here'], ['hung up', 'elsewhere'], ['lost with its tab', 'elsewhere']] as const) {
  test(`a call held ${place}, then ${how}: no sound during it, no burst after it, and the sounds are back`, async (t) => {
    const { callElsewhere } = browserOf(t);
    const stream = fakeStream();
    const storage = sharedStorage();
    let now = 0;
    const opts = { prefs: startOn(true), storage, clock: () => (now += 10_000), inCall: callInProgress };
    const tabs = [tab(stream, opts), tab(stream, { ...opts, visible: false })];
    t.after(() => { for (const each of tabs) each.stop(); });
    const played = () => tabs.flatMap((each) => each.played).length;

    let end: () => void;
    if (place === 'here') end = beginCallQuiet();
    else {
      const call = callElsewhere();
      end = how === 'hung up' ? call.hangUp : call.crash;
    }
    stream.emit('task_started', started('c1', 'Still shown'));
    stream.emit('task_done', { kind: 'task_done', taskId: 'c1' });
    stream.emit('task_blocked', { kind: 'task_blocked', taskId: 'c2' });
    stream.emit('event', permission('c3'));
    await settle();
    assert.equal(played(), 0);
    assert.deepEqual(tabs.flatMap((each) => each.toasts), ['Still shown'], 'only the sound is held');

    end();
    await settle();
    assert.equal(played(), 0, 'nothing is kept for the end of the call');
    stream.emit('task_done', { kind: 'task_done', taskId: 'c4' });
    await settle();
    assert.equal(played(), 1);
  });
}

test('a call that begins while a hidden tab waits its turn keeps it silent', async (t) => {
  const stream = fakeStream();
  let calls = 0;
  const hidden = tab(stream, { visible: false, inCall: async () => (calls += 1) > 1 });
  t.after(hidden.stop);
  stream.emit('task_done', { kind: 'task_done', taskId: 'w1' });
  await settle();
  assert.equal(calls, 2);
  assert.deepEqual(hidden.played, []);
});

type Source = { onended: (() => void) | null; stopped: boolean; connected: boolean };

/** The real player over a fake audio device: this tab plays, and its preview button works. */
async function audibleTab(t: TestContext) {
  const sources: Source[] = [];
  class FakeAudioContext {
    state = 'running';
    sampleRate = 8000;
    destination = {};
    createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
    createGain = () => ({ gain: { value: 0 }, connect: (next: unknown) => next });
    // The longest file a person may import.
    decodeAudioData = async () => ({ duration: player.CUSTOM_MAX_SECONDS });
    createBufferSource = () => {
      const source: Source = { onended: null, stopped: false, connected: false };
      sources.push(source);
      return Object.assign(source, {
        buffer: null,
        connect: (next: unknown) => { source.connected = true; return next; },
        disconnect: () => { source.connected = false; },
        start: () => {},
        stop: () => { source.stopped = true; },
      });
    };
  }
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { value: { AudioContext: FakeAudioContext }, configurable: true });
  player.resetNotificationSoundPlayerForTest();
  t.after(() => {
    player.resetNotificationSoundPlayerForTest();
    if (saved) Object.defineProperty(globalThis, 'window', saved);
    else delete (globalThis as { window?: unknown }).window;
  });
  assert.equal((await player.loadCustomSound('taskDone', new ArrayBuffer(8))).ok, true);

  const stream = fakeStream();
  const storage = sharedStorage();
  let now = 0;
  const stop = startNotificationSounds({
    on: stream.on,
    prefs: () => readNotificationSoundPrefs({ events: { taskDone: { sound: 'custom' } } }),
    canPlay: player.audioUnlocked,
    visible: () => true,
    claimEnv: () => ({ storage, locks: null, now: () => (now += 10_000) }),
    inCall: callInProgress,
    onCallStart,
    play: player.playSound,
    stop: player.stopNotificationSounds,
    toast: () => {},
    wait: async () => {},
  });
  t.after(stop);
  const ring = async (taskId: string): Promise<Source> => {
    stream.emit('task_done', { kind: 'task_done', taskId });
    await settle();
    return sources.at(-1)!;
  };
  const preview = (): Source => {
    player.previewSound('bell', 60);
    return sources.at(-1)!;
  };
  return { ring, preview, stop };
}

/** The same module, as another tab of this browser loads it. */
const quietOfAnotherTab = (): typeof Quiet => {
  const file = require.resolve('./voice/quiet');
  const mine = require.cache[file];
  delete require.cache[file];
  try {
    return require(file) as typeof Quiet;
  } finally {
    require.cache[file] = mine;
  }
};

const until = async (reached: () => boolean): Promise<void> => {
  for (let i = 0; i < 200 && !reached(); i += 1) await new Promise((resolve) => { setTimeout(resolve, 5); });
};

for (const place of ['this tab', 'another tab'] as const) {
  test(`a long sound already playing is cut when a call begins to connect in ${place}, a preview is not`, async (t) => {
    browserOf(t);
    const begin = place === 'this tab' ? beginCallQuiet : quietOfAnotherTab().beginCallQuiet;
    assert.equal(begin === beginCallQuiet, place === 'this tab', 'another tab has a state of its own');
    const { ring, preview } = await audibleTab(t);
    const before = preview();
    const long = await ring('long');
    assert.notEqual(long, before);
    assert.deepEqual([long.stopped, long.connected], [false, true]);

    const end = begin();
    t.after(end);
    await until(() => long.stopped);
    assert.deepEqual([long.stopped, long.connected], [true, false]);
    const during = preview();
    await settle();
    assert.deepEqual([before.stopped, during.stopped], [false, false], 'the person asked for these');

    end();
    await settle();
    const next = await ring('next');
    assert.notEqual(next, during, 'the sounds are back');
    assert.equal(next.stopped, false);
  });
}

test('a sound that starts just as a call begins is cut, and so is one whose plugin stops', async (t) => {
  const stream = fakeStream();
  let asked = 0;
  const log: string[] = [];
  const stop = startNotificationSounds({
    on: stream.on,
    prefs: () => DEFAULT_NOTIFICATION_SOUND_PREFS,
    canPlay: () => true,
    visible: () => true,
    claimEnv: () => ({ storage: sharedStorage(), locks: null, now: () => 0 }),
    // No call before the sound, one right after it.
    inCall: async () => (asked += 1) > 2,
    onCallStart: () => () => { log.push('left'); },
    play: () => { log.push('play'); return true; },
    stop: () => { log.push('stop'); },
    toast: () => {},
    wait: async () => {},
  });
  t.after(stop);
  stream.emit('task_done', { kind: 'task_done', taskId: 'race' });
  await settle();
  assert.deepEqual(log, ['play', 'stop']);
  stop();
  assert.deepEqual(log, ['play', 'stop', 'left', 'stop']);
});

test('a call start reaches every listener of the browser once, and none that left', async (t) => {
  browserOf(t);
  const other = quietOfAnotherTab();
  const heard = { here: 0, there: 0, left: 0 };
  // One by one: a channel left open by a failure would keep this file from ending.
  t.after(onCallStart(() => { throw new Error('a plugin of its own'); }));
  t.after(onCallStart(() => { heard.here += 1; }));
  t.after(other.onCallStart(() => { heard.there += 1; }));
  onCallStart(() => { heard.left += 1; })();
  t.mock.method(console, 'error', () => {});
  const end = beginCallQuiet();
  t.after(end);
  await until(() => heard.there > 0);
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  assert.deepEqual(heard, { here: 1, there: 1, left: 0 });
});

test('a browser without locks, or whose locks fail, keeps its sounds', async (t) => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => { if (saved) Object.defineProperty(globalThis, 'navigator', saved); });
  for (const locks of [undefined, { request: () => Promise.reject(new Error('refused')), query: () => Promise.reject(new Error('refused')) }]) {
    Object.defineProperty(globalThis, 'navigator', { value: { locks }, configurable: true });
    assert.equal(await callInProgress(), false);
    const end = beginCallQuiet();
    assert.equal(await callInProgress(), true, 'the tab of the call still knows');
    end();
    end();
    assert.equal(await callInProgress(), false);
  }
});
