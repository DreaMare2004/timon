import { currentAccount, onAccountSwitch } from '../account-change';
import type { PlaybackReport } from './call-device';
import { callConsentItems, subscribeCallConsent, type CallConsentItem } from './consent';
import type { CallCommands, CallView, VoiceEngine, VoiceMicrophone, VoiceOutput } from './contract';
import type { EngineRef } from './declaration';
import { admitEngine, subscribeCallEngines } from './engines';
import { CallOpenError } from './errors';
import { openCallMicrophone, type CallMicrophone } from './microphone';
import { openCallOutput, type CallOutput } from './output';
import { beginCallQuiet } from './quiet';

/**
 * The one call this window may hold, outside React and outside any page. The
 * microphone, the sound and the consent are Timon's; the conversation belongs
 * to whoever opened the call. Nothing here knows a provider.
 */

export type CallLeaseEnd = 'hung-up' | 'replaced' | 'microphone-lost' | 'signed-out' | 'released';

/** Held by the core; the guard strip is drawn from it, not from the plugin that runs the conversation. */
export type CallLease = {
  readonly microphone: VoiceMicrophone;
  readonly output: VoiceOutput;
  /** The engine, behind the consent and the declaration checks. Stopped with the lease, whatever signal it was started with. */
  readonly engine: VoiceEngine;
  /** Aborted at the end of the call, once the microphone and the sound are cut. */
  readonly signal: AbortSignal;
  setMuted(muted: boolean): void;
  /**
   * What the bubble shows. `draftKey`: the unsent chat the call started from,
   * until it has a mission. After the end, the last view may still change:
   * it says why the call is over, until the person closes it.
   */
  publish(view: CallView, commands: CallCommands, draftKey?: string | null): void;
  onEnd(listener: (reason: CallLeaseEnd) => void): () => void;
  /** How the device played the voice: numbers and fixed words, at the first fault and at the end. */
  onPlayback(listener: (report: PlaybackReport) => void): () => void;
  release(): void;
};

export type CallHost = {
  /**
   * To call in the click: takes the sound device before its first `await`,
   * asks the consent, opens the microphone. `null`: the person said no, now or
   * before. Throws a `CallOpenError` when the call could not open.
   */
  open(request: { engine: EngineRef; parts?: readonly EngineRef[] }): Promise<CallLease | null>;
  current(): CallLease | null;
};

/** What the frame draws. A new object at every change. */
export type CallFrame = {
  readonly id: string;
  /** The microphone is held. Over: only what is left on screen. */
  readonly live: boolean;
  readonly muted: boolean;
  readonly silent: boolean;
  readonly service: string;
  readonly view: CallView | null;
  readonly commands: CallCommands | null;
  readonly missionId: string | null;
  readonly draftKey: string | null;
  levels(): { person: number; voice: number };
};

export type CallConsentAsk = {
  readonly items: readonly CallConsentItem[];
  /** `null`: closed without an answer, nothing is kept. */
  answer(decision: 'granted' | 'refused' | null): void;
};

/** What the page offers a call: without it no strip could be drawn, so no microphone opens. */
export type CallStage = { confirmReplace(): Promise<boolean> };

const LOCK = 'timon.call';
const QUIET = () => ({ person: 0, voice: 0 });

let stage: CallStage | null = null;
/** What the sphere draws a call from. */
export type CallEars = { readonly person: AnalyserNode; readonly voice: AnalyserNode };
type Held = { readonly lease: CallLease; readonly ears: CallEars; end(reason: CallLeaseEnd): void; hear(): void };
let live: Held | null = null;
let frame: CallFrame | null = null;
let ask: CallConsentAsk | null = null;
let opening: AbortController | null = null;
const listeners = new Set<() => void>();

function publish(): void {
  for (const listener of [...listeners]) listener();
}

function setFrame(next: CallFrame | null): void {
  frame = next;
  publish();
}

function safely(action: () => void): void {
  try { action(); } catch (error) { console.warn('[voice] a call listener failed', error); }
}

export const callFrame = (): CallFrame | null => frame;
export const callConsentAsk = (): CallConsentAsk | null => ask;
export const callEars = (): CallEars | null => live?.ears ?? null;
/** A microphone is held by a call in this window. */
// Read from the frame, which is what the listeners are told of: a call is announced before `live` holds it.
export const callIsLive = (): boolean => frame?.live === true;

export function subscribeCall(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The frame host is on the page. When it goes the call goes: no open microphone without its strip. */
export function mountCallStage(next: CallStage): () => void {
  stage = next;
  return () => {
    if (stage !== next) return;
    stage = null;
    opening?.abort();
    live?.end('released');
    setFrame(null);
  };
}

/** The person's own gesture, on the strip or in the bubble: hangs up, or closes what a call left. */
export function hangUpCall(): void {
  if (live) live.end('hung-up');
  else setFrame(null);
}

function askConsent(items: readonly CallConsentItem[], signal: AbortSignal): Promise<'granted' | 'refused' | null> {
  return new Promise((resolve) => {
    const cancel = () => settle(null);
    const settle = (decision: 'granted' | 'refused' | null) => {
      if (ask !== mine) return;
      ask = null;
      signal.removeEventListener('abort', cancel);
      publish();
      resolve(decision);
    };
    const mine: CallConsentAsk = { items, answer: settle };
    ask = mine;
    signal.addEventListener('abort', cancel, { once: true });
    publish();
  });
}

/** One call per browser: another window that takes it over ends the one here. */
async function takeBrowser(askReplace: () => Promise<boolean>, onTaken: () => void): Promise<(() => void) | null> {
  const locks = navigator.locks as LockManager | undefined;
  if (!locks) return () => {};
  const hold = (options: LockOptions) => new Promise<(() => void) | null>((resolve, reject) => {
    let taken = false;
    locks.request(LOCK, options, (lock) => {
      if (!lock) { resolve(null); return undefined; }
      taken = true;
      return new Promise<void>((release) => { resolve(release); });
    }).catch((error: unknown) => { if (taken) onTaken(); else reject(error as Error); });
  });
  const free = await hold({ ifAvailable: true });
  if (free) return free;
  return await askReplace() ? hold({ steal: true }) : null;
}

/** An engine that also stops with the lease, when it was started with another signal, and starts on a whole microphone. */
function boundTo(lease: AbortSignal, engine: VoiceEngine, microphone: CallMicrophone, output: CallOutput): VoiceEngine {
  return {
    ...engine,
    async start(options) {
      const controller = new AbortController();
      const abort = () => { controller.abort(); };
      const release = () => { lease.removeEventListener('abort', abort); options.signal.removeEventListener('abort', abort); };
      if (lease.aborted || options.signal.aborted) throw new Error('Call ended');
      microphone.renew();
      lease.addEventListener('abort', abort, { once: true });
      options.signal.addEventListener('abort', abort, { once: true });
      try {
        return await engine.start({
          ...options,
          signal: controller.signal,
          onEvent(event) {
            if (event.type === 'spoken') output.spoke();
            options.onEvent(event);
          },
        });
      } catch (error) {
        release();
        throw error;
      }
    },
  };
}

function hold(parts: {
  engine: VoiceEngine; service: string; microphone: CallMicrophone; output: CallOutput; freeBrowser(): void;
  playback: Set<(report: PlaybackReport) => void>;
}): Held {
  const { microphone, output } = parts;
  const controller = new AbortController();
  const endListeners = new Set<(reason: CallLeaseEnd) => void>();
  const cleanups: Array<() => void> = [];
  const id = crypto.randomUUID();
  let over: CallLeaseEnd | null = null;

  const end = (reason: CallLeaseEnd) => {
    if (over) return;
    over = reason;
    // First what the person asked for, before any code that is not ours: an
    // engine that blocks on the signal must not keep the microphone open.
    safely(microphone.stop);
    safely(output.close);
    if (live?.lease === lease) live = null;
    controller.abort();
    safely(parts.freeBrowser);
    for (const cleanup of cleanups.splice(0)) safely(cleanup);
    if (frame?.id === id) {
      // The person ended it, or it is no longer theirs: nothing to explain.
      const explained = (reason === 'released' || reason === 'microphone-lost') && frame.view !== null;
      setFrame(explained ? { ...frame, live: false, silent: false, levels: QUIET, view: { ...frame.view!, phase: 'ended' } } : null);
    }
    for (const listener of [...endListeners]) safely(() => listener(reason));
    endListeners.clear();
  };

  const wrapped = (commands: CallCommands): CallCommands => ({
    // Never through the plugin: it may be what no longer answers.
    hangUp: hangUpCall,
    setMuted: (muted) => { lease.setMuted(muted); safely(() => commands.setMuted(muted)); },
    interrupt: () => { if (!over) output.face.flush(); safely(() => commands.interrupt()); },
    restart: () => safely(() => commands.restart()),
    openConversation: () => safely(() => commands.openConversation()),
  });

  const lease: CallLease = Object.freeze({
    microphone: microphone.face,
    output: output.face,
    engine: boundTo(controller.signal, parts.engine, microphone, output),
    signal: controller.signal,
    setMuted(muted: boolean) {
      if (over) return;
      microphone.setMuted(muted);
      if (frame?.id === id && frame.muted !== muted) setFrame({ ...frame, muted });
    },
    publish(view: CallView, commands: CallCommands, draftKey: string | null = null) {
      if (frame?.id !== id) return;
      // Read here, so that a view with a hole fails in the plugin that made it, never in the frame that draws the strip.
      const { missionId } = view.interlocutor;
      setFrame({ ...frame, view: { ...view, phase: over ? 'ended' : view.phase }, commands: wrapped(commands), missionId, draftKey });
    },
    onEnd(listener: (reason: CallLeaseEnd) => void) {
      // Ended while the caller was being handed the lease: it is told all the same.
      if (over) { const reason = over; queueMicrotask(() => safely(() => listener(reason))); return () => {}; }
      endListeners.add(listener);
      return () => { endListeners.delete(listener); };
    },
    onPlayback(listener: (report: PlaybackReport) => void) {
      parts.playback.add(listener);
      return () => { parts.playback.delete(listener); };
    },
    release() { end('released'); },
  });

  setFrame({
    id, live: true, muted: false, silent: false, service: parts.service, view: null, commands: null, missionId: null, draftKey: null,
    levels: () => ({ person: microphone.level(), voice: output.level() }),
  });
  const leave = () => end('released');
  const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
  window.addEventListener('pagehide', leave);
  window.addEventListener('beforeunload', warn);
  cleanups.push(
    () => window.removeEventListener('pagehide', leave),
    () => window.removeEventListener('beforeunload', warn),
    onAccountSwitch(() => end('signed-out')),
  );
  return { lease, end, hear: output.hear, ears: { person: microphone.ear, voice: output.ear } };
}

async function open({ engine, parts = [] }: { engine: EngineRef; parts?: readonly EngineRef[] }): Promise<CallLease | null> {
  const here = stage;
  if (!here) throw new CallOpenError('unavailable', 'no call frame on this page');
  if (opening) throw new CallOpenError('busy', 'another call is opening');
  const user = currentAccount();
  if (!user) throw new CallOpenError('unavailable', 'nobody is signed in');
  const attempt = new AbortController();
  opening = attempt;
  const offAccount = onAccountSwitch(() => attempt.abort());
  const gone = () => attempt.signal.aborted;
  let sound: CallOutput | null = null;
  let microphone: CallMicrophone | null = null;
  let freeBrowser: (() => void) | null = null;
  let endQuiet: (() => void) | null = null;
  let held: Held | null = null;
  try {
    if (live) {
      // The click that says yes is the gesture the sound needs.
      if (!await here.confirmReplace() || gone()) return null;
      live?.end('replaced');
    }
    let hangUp = () => { attempt.abort(); };
    const playback = new Set<(report: PlaybackReport) => void>();
    const output = sound = openCallOutput({
      onSilent: (silent) => { if (held && frame && live === held) setFrame({ ...frame, silent }); },
      hangUp: () => hangUp(),
      onReport: (report) => { for (const listener of [...playback]) safely(() => listener(report)); },
    });

    const items = callConsentItems(user, engine, parts);
    if (!items) throw new CallOpenError('unavailable', 'the engine is gone, or says nowhere what it does with the voice');
    if (items.some((item) => item.decision() === 'refused')) return null;
    const pending = items.filter((item) => item.decision() === 'ask');
    if (pending.length > 0) {
      const decision = await askConsent(pending, attempt.signal);
      if (decision === null) return null;
      const kept = pending.map((item) => item.decide(decision));
      if (decision === 'refused') return null;
      if (kept.includes(false)) throw new CallOpenError('unavailable', 'the engine changed while it was being allowed');
    }
    // Not before the answer: a card left open would keep Timon silent.
    const quiet = endQuiet = beginCallQuiet();
    const admitted = await admitEngine(user, 'voice', engine);
    if (gone() || admitted === 'refused') return null;
    if (typeof admitted === 'string') throw new CallOpenError(admitted, 'the engine is not ready');
    const allowed = () => admitted.valid() && items.every((item) => item.decision() === 'granted');

    freeBrowser = await takeBrowser(here.confirmReplace, () => { if (held) held.end('replaced'); else attempt.abort(); });
    if (!freeBrowser || gone()) return null;
    if (!allowed()) return null;
    const mic = microphone = await openCallMicrophone(output.context, () => { if (held) held.end('microphone-lost'); else attempt.abort(); });
    // Said or taken back while the system was asking for the microphone.
    if (gone() || !allowed()) return null;

    const service = [...new Set(items.map((item) => item.service))].join(' + ');
    const call = held = live = hold({ engine: admitted.engine, service, microphone: mic, output, freeBrowser, playback });
    hangUp = () => call.end('hung-up');
    output.listening(mic.track);
    const check = () => { if (!allowed()) call.end('released'); };
    const offs = [subscribeCallEngines(check), subscribeCallConsent(check)];
    call.lease.onEnd(() => { quiet(); for (const off of offs) off(); });
    return call.lease;
  } finally {
    opening = null;
    offAccount();
    if (!held) {
      endQuiet?.();
      microphone?.stop();
      sound?.close();
      freeBrowser?.();
    }
  }
}

/** Plays the voice again, from the person's gesture. */
export function hearCall(): void {
  live?.hear();
}

export const callHost: CallHost = Object.freeze({ open, current: () => live?.lease ?? null });
