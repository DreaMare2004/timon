import { AVAILABILITY_DEADLINE_MS, readAvailability, registeredEngines } from '../audio/engines';
import { machineKey } from '../machines/machine-storage';
import { subscribeClientPermissions } from '../plugin-host/plugin-permissions';
import { subscribeSlots } from '../plugin-host/slots';
import { chosenEngine } from './choice';
import { consentRequest } from './consent';
import { callDestination, fingerprint, subscribeCallDeclarations } from './destination';
import type { EngineKind, EngineRef } from './declaration';
import { readSpeechVoices, readVoiceAccounts, readVoiceError, readVoiceEvent, type SpeechEngine, type SpeechSession,
  type VoiceAccount, type VoiceEngine,type VoiceEngineSession } from './contract';

/** For an engine to start or list its voices, never for what it says. */
const START_MS = 20_000;

function registrations<K extends EngineKind>(kind: K) {
  return registeredEngines(kind)
    .map(entry => ({ ...entry, engineId: entry.engine.id }))
    .filter(entry => callDestination(kind, entry));
}

/** `null`: the engine declares no accounts, or gave no list in time. The call then starts as if there was nothing to choose. */
async function readAccounts(engine: VoiceEngine | SpeechEngine, forSettings = false): Promise<VoiceAccount[] | null> {
  if (!('accounts' in engine) || !engine.accounts) return null;
  try {
    const list = engine.accounts(forSettings ? { forSettings } : undefined);
    return readVoiceAccounts(await bounded(list, new AbortController().signal, AVAILABILITY_DEADLINE_MS), forSettings);
  } catch { return null; }
}

/** The selector can probe readiness and list the accounts but cannot start an engine. */
export function callEngines(kind: EngineKind) {
  return registrations(kind).map(({ engine, ...entry }) => ({
    ...entry, label: engine.label, languages: engine.languages,
    availability: () => readAvailability(engine),
    accountProvider: 'accountProvider' in engine ? engine.accountProvider : undefined,
    accounts: (options?: { forSettings: boolean }) => readAccounts(engine, options?.forSettings),
  }));
}

export function subscribeCallEngines(listener: () => void) {
  const cleanups = [subscribeSlots(listener), subscribeClientPermissions(listener), subscribeCallDeclarations(listener)];
  return () => cleanups.forEach(dispose => dispose());
}

function selected<K extends EngineKind>(userId: string, kind: K) {
  const choice = chosenEngine(userId, kind);
  return choice && registrations(kind).find(entry => entry.pluginId === choice.pluginId && entry.engineId === choice.engineId);
}

function safely(action: () => void) {
  try { void Promise.resolve(action()).catch(() => {}); } catch { /* Cleanup must continue. */ }
}

async function bounded<T>(result: Promise<T>, signal: AbortSignal, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort = () => {};
  try {
    const deadline = new Promise<never>((_, reject) => {
      abort = () => reject(new Error('Engine stopped or timed out'));
      timer = setTimeout(abort, ms);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    });
    return await Promise.race([result, deadline]);
  } finally {
    signal.removeEventListener('abort', abort);
    clearTimeout(timer);
  }
}

/** Speech lasts as long as its text: no deadline, only the end of the call cuts the wait. */
async function spoken<T>(speak: () => Promise<T>, signal: AbortSignal, cut: T): Promise<T> {
  if (signal.aborted) return cut;
  let abort = () => {};
  const over = new Promise<T>(resolve => { abort = () => resolve(cut); });
  signal.addEventListener('abort', abort, { once: true });
  try {
    return await Promise.race([speak(), over]);
  } catch (error) {
    // An engine may reject what it was saying when the call ends.
    if (signal.aborted) return cut;
    throw error;
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

/** A start can finish after cancellation. Stop even that session, and drop its events. */
async function startSession<T extends VoiceEngineSession | SpeechSession>(
  parent: AbortSignal, ms: number, start: (signal: AbortSignal) => Promise<T>, method: 'say' | 'speak',
) {
  const controller = new AbortController();
  const { signal } = controller;
  let session: T | undefined;
  function stop() {
    if (signal.aborted) return;
    parent.removeEventListener('abort', stop);
    controller.abort();
    if (session) safely(() => session?.stop());
  }
  if (parent.aborted) throw new Error('Call ended');
  parent.addEventListener('abort', stop, { once: true });
  try {
    const pending = Promise.resolve(start(signal)).then(value => {
      session = value;
      if (signal.aborted) safely(() => value.stop());
      if (signal.aborted || typeof value?.stop !== 'function' || typeof value.interrupt !== 'function'
        || typeof (value as unknown as Record<string, unknown>)[method] !== 'function'
        || ('setHidden' in value && value.setHidden !== undefined && typeof value.setHidden !== 'function')) {
        throw new Error('Invalid engine session');
      }
      return value;
    });
    const live = await bounded(pending, signal, ms);
    return { live, signal, stop, interrupt: () => { if (!signal.aborted) safely(() => live.interrupt()); } };
  } catch {
    stop();
    throw new Error('Engine failed to start or timed out');
  }
}

function deliver<T>(read: () => T | null, send: (value: T) => void) {
  let event: T | null;
  try { event = read(); } catch { return; }
  if (event) send(event);
}

function guardedVoice(engine: VoiceEngine, history: boolean, valid: () => boolean, ms: number): VoiceEngine {
  return {
    ...engine,
    availability: async () => await readAvailability(engine) ?? { state: 'unavailable' },
    ...(engine.accounts ? {
      async accounts() {
        const accounts = await readAccounts(engine);
        if (!accounts) throw new Error('Invalid account list');
        return accounts;
      },
    } : {}),
    async start(options) {
      if (!valid()) throw new Error('Voice permission changed');
      let ended = false;
      const { live, signal, stop, interrupt } = await startSession(options.signal, ms, active => engine.start({
        ...options, signal: active, context: history ? options.context : null,
        onEvent(event) {
          if (active.aborted || ended) return;
          deliver(() => readVoiceEvent(event), value => {
            // Set first: an engine may send more while the call handles `ended`.
            if (value.type === 'ended') ended = true;
            options.onEvent(value);
          });
        },
      }), 'say');
      return {
        stop, interrupt,
        setHidden(hidden) { if (!signal.aborted) safely(() => live.setHidden?.(hidden)); },
        async say(utterance) {
          const result = await spoken(() => live.say(utterance), signal, 'dropped');
          if (result !== 'said' && result !== 'interrupted' && result !== 'dropped') throw new Error('Invalid speech result');
          return result;
        },
      };
    },
  };
}

function guardedSpeech(engine: SpeechEngine, valid: () => boolean, ms: number): SpeechEngine {
  return {
    ...engine,
    availability: async () => await readAvailability(engine) ?? { state: 'unavailable' },
    async voices() {
      const voices = readSpeechVoices(await bounded(engine.voices(), new AbortController().signal, ms));
      if (!voices) throw new Error('Invalid voice list');
      return voices;
    },
    async start(options) {
      if (!valid()) throw new Error('Speech permission changed');
      const { live, signal, stop, interrupt } = await startSession(options.signal, ms, active => engine.start({
        ...options, signal: active,
        onError(error) { if (!active.aborted) deliver(() => readVoiceError(error), options.onError); },
      }), 'speak');
      return {
        stop, interrupt,
        async speak(text) {
          const result = await spoken(() => live.speak(text), signal, 'interrupted');
          if (result !== 'done' && result !== 'interrupted') throw new Error('Invalid speech result');
          return result;
        },
      };
    },
  };
}

type Registered<K extends EngineKind> = ReturnType<typeof registrations<K>>[number];
type Guarded<K extends EngineKind> = { voice: VoiceEngine; speech: SpeechEngine }[K];
/** `valid`: the consent, the destination and the registration are still those it was admitted for. */
export type AdmittedEngine<K extends EngineKind> = { engine: Guarded<K>; valid(): boolean };

async function admit<K extends EngineKind>(
  userId: string, kind: K, find: () => Registered<K> | null | undefined, deadlineMs: number,
): Promise<AdmittedEngine<K> | 'refused' | 'needs-setup' | 'unavailable'> {
  const entry = find();
  if (!entry) return 'unavailable';
  const { engine } = entry;
  const consent = consentRequest(userId, kind, entry);
  if (consent?.decision !== 'granted') return 'refused';
  const scope = machineKey('');
  const valid = () => {
    const current = consentRequest(userId, kind, entry);
    return scope === machineKey('') && current?.decision === 'granted'
      && fingerprint(current.destination) === fingerprint(consent.destination)
      && find()?.engine === engine;
  };
  const state = (await readAvailability(engine, Math.min(AVAILABILITY_DEADLINE_MS, deadlineMs)))?.state;
  if (state !== 'ready') return state ?? 'unavailable';
  if (!valid()) return 'refused';
  const guarded = kind === 'voice'
    ? guardedVoice(engine as VoiceEngine, consent.destination.context === 'history', valid, deadlineMs)
    : guardedSpeech(engine as SpeechEngine, valid, deadlineMs);
  return { engine: guarded as Guarded<K>, valid };
}

/** One engine named by its caller, whatever the person chose by default. */
export function admitEngine<K extends EngineKind>(userId: string, kind: K, ref: EngineRef, deadlineMs = START_MS) {
  return admit(userId, kind, () => registrations(kind).find(entry => entry.pluginId === ref.pluginId && entry.engineId === ref.engineId), deadlineMs);
}

/** The host opens its microphone inside the callback, after the last synchronous check. */
export async function withChosenEngine<K extends EngineKind, T>(
  userId: string, kind: K, open: (engine: Guarded<K>) => T, deadlineMs = START_MS,
): Promise<T | null> {
  const admitted = await admit(userId, kind, () => selected(userId, kind), deadlineMs);
  return typeof admitted === 'string' || !admitted.valid() ? null : open(admitted.engine);
}
