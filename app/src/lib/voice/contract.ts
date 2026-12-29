import { ENGINE_ID_RE, MAX_DICTATION_TEXT, MAX_LABEL, MAX_MESSAGE, readLanguages, record } from '../audio/contract';

/** Browser mirror of the SDK, checked by sdk-guards/sdk-mirrors.ts. */
export type VoiceAvailability = { state: 'ready' | 'needs-setup' | 'unavailable'; reason?: string };

export type VoiceErrorCode =
  | 'unavailable' | 'needs-setup' | 'busy' | 'denied' | 'quota' | 'account' | 'network' | 'crashed' | 'unsupported';

export type VoiceAccount = {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
  readonly usable: boolean;
  readonly reopensAt?: number;
};

export type VoiceLanguages = {
  readonly codes: readonly string[];
  readonly mode: 'auto' | 'forced' | 'required';
};

export type VoiceMicrophone = {
  readonly stream: MediaStream;
  onPcm(listener: (pcm: Float32Array) => void): () => void;
};

export type VoiceOutput = {
  attach(stream: MediaStream, stats?: () => Promise<RTCStatsReport>): () => void;
  play(pcm: Float32Array, sampleRate: number): void;
  flush(): void;
  drained(): Promise<void>;
};

export type VoiceUtterance = {
  readonly id: string;
  readonly text: string;
  readonly kind: 'answer' | 'note' | 'notice';
};

export type VoiceEngineEvent =
  | { type: 'heard'; turnId: string; text: string; final: boolean; startMs?: number; endMs?: number }
  | { type: 'spoken'; turnId: string; text: string; final: boolean; startMs?: number; endMs?: number }
  | { type: 'request'; requestId: string; text: string | null }
  | { type: 'person-speaking'; active: boolean }
  | { type: 'voice-speaking'; active: boolean }
  | { type: 'interrupted' }
  | { type: 'reconnecting' }
  | { type: 'connected' }
  | { type: 'error'; code: VoiceErrorCode; message: string; fatal: boolean }
  | { type: 'ended'; reason: 'service' | 'limit' | 'idle' | 'error' };

export type VoiceStartOptions = {
  readonly callId: string;
  readonly account: string | null;
  readonly language: string | null;
  readonly microphone: VoiceMicrophone;
  readonly output: VoiceOutput;
  readonly brief: string;
  readonly context: null | {
    readonly history: readonly { role: 'user' | 'assistant'; text: string }[];
    readonly facts: { readonly agent: string; readonly backend?: string; readonly model?: string };
  };
  readonly signal: AbortSignal;
  onEvent(event: VoiceEngineEvent): void;
};

export type VoiceEngineSession = {
  say(utterance: VoiceUtterance): Promise<'said' | 'interrupted' | 'dropped'>;
  interrupt(): void;
  stop(): void;
  setHidden?(hidden: boolean): void;
};

export type VoiceEngine = {
  readonly id: string;
  readonly label: string;
  readonly accountProvider?: string;
  readonly languages: VoiceLanguages;
  readonly capabilities: {
    readonly bargeIn: boolean;
    readonly verbatim: boolean;
  };
  availability(): Promise<VoiceAvailability>;
  accounts?(options?: { forSettings: boolean }): Promise<readonly VoiceAccount[]>;
  start(options: VoiceStartOptions): Promise<VoiceEngineSession>;
};

export type SpeechVoice = { readonly id: string; readonly label: string; readonly language: string | null };

export type SpeechStartOptions = {
  readonly callId: string;
  readonly voice: string | null;
  readonly language: string | null;
  readonly output: VoiceOutput;
  readonly signal: AbortSignal;
  onError(error: { code: VoiceErrorCode; message: string; fatal: boolean }): void;
};

export type SpeechSession = {
  speak(text: string): Promise<'done' | 'interrupted'>;
  interrupt(): void;
  stop(): void;
};

export type SpeechEngine = {
  readonly id: string;
  readonly label: string;
  readonly languages: VoiceLanguages;
  availability(): Promise<VoiceAvailability>;
  voices(): Promise<readonly SpeechVoice[]>;
  start(options: SpeechStartOptions): Promise<SpeechSession>;
};

// Bubble: `call.bubble`, read with `useCallBubble()` from `@timon/ui`.

export type CallPhase = 'connecting' | 'live' | 'reconnecting' | 'ended';
export type CallActivity = 'listening' | 'hearing' | 'working' | 'speaking';

export type CallBubbleOptions = { readonly frame?: 'window' | 'none' };

export type CallView = {
  readonly phase: CallPhase;
  readonly activity: CallActivity;
  readonly muted: boolean;
  readonly startedAt: number | null;
  readonly interlocutor: { readonly agent: string; readonly label: string; readonly missionId: string | null };
  readonly engine: { readonly id: string; readonly label: string; readonly account: string | null };
  readonly turns: readonly { id: string; speaker: 'person' | 'voice'; text: string; open: boolean }[];
  readonly pendingRequests: number;
  readonly problem: { readonly code: VoiceErrorCode; readonly message: string } | null;
};

export type CallCommands = {
  hangUp(): void;
  setMuted(muted: boolean): void;
  interrupt(): void;
  restart(): void;
  openConversation(): void;
};

export type CallBubbleContext = {
  readonly call: CallView;
  readonly commands: CallCommands;
  levels(): { readonly person: number; readonly voice: number };
};

// Sphere: `call.sphere.style`, read with `useCallSphere()` from `@timon/ui`.

export type CallSphereOptions = { readonly label: string };

export type CallSphereContext = {
  readonly activity: CallActivity;
  levels(): { readonly person: number; readonly voice: number };
};

export const VOICE_ENGINE_SLOT = 'voice.engine';
export const SPEECH_ENGINE_SLOT = 'speech.engine';
export const CALL_BUBBLE_SLOT = 'call.bubble';
export const CALL_SPHERE_SLOT = 'call.sphere.style';

const codes: readonly VoiceErrorCode[] = ['unavailable', 'needs-setup', 'busy', 'denied', 'quota', 'account', 'network', 'crashed', 'unsupported'];
const MAX_ACCOUNTS = 50;
const MAX_ACCOUNT_ID = 200;

function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 214 && !!value.trim();
}

function timestamp(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value) && value >= 0);
}

export function readVoiceError(value: unknown) {
  const v = record(value);
  if (!v) return null;
  const { code, fatal, message } = v;
  if (!codes.includes(code as VoiceErrorCode) || typeof fatal !== 'boolean' || typeof message !== 'string') return null;
  return { code: code as VoiceErrorCode, message: message.slice(0, MAX_MESSAGE), fatal };
}

export function readVoiceEvent(value: unknown): VoiceEngineEvent | null {
  const v = record(value);
  if (!v) return null;
  const { type } = v;
  switch (type) {
    case 'heard': case 'spoken': {
      const { turnId, text, final, startMs, endMs } = v;
      if (!identifier(turnId) || typeof text !== 'string' || text.length > MAX_DICTATION_TEXT || typeof final !== 'boolean') return null;
      if (!timestamp(startMs) || !timestamp(endMs) || (startMs !== undefined && endMs !== undefined && endMs < startMs)) return null;
      return { type, turnId, text, final, startMs, endMs };
    }
    case 'request': {
      const { requestId, text } = v;
      if (!identifier(requestId) || !(text === null || (typeof text === 'string' && text.trim() && text.length <= MAX_DICTATION_TEXT))) return null;
      return { type, requestId, text };
    }
    case 'person-speaking': case 'voice-speaking': {
      const { active } = v;
      return typeof active === 'boolean' ? { type, active } : null;
    }
    case 'connected': case 'reconnecting': case 'interrupted': return { type };
    case 'error': {
      const error = readVoiceError(v);
      return error && { type, ...error };
    }
    case 'ended': {
      const { reason } = v;
      return reason === 'service' || reason === 'limit' || reason === 'idle' || reason === 'error' ? { type, reason } : null;
    }
    default: return null;
  }
}

export function readSpeechVoices(value: unknown): SpeechVoice[] | null {
  if (!Array.isArray(value) || value.length > 1000) return null;
  const voices: SpeechVoice[] = [];
  const ids = new Set<string>();
  for (const raw of value) {
    const { id, label, language } = record(raw) ?? {};
    if (!identifier(id) || ids.has(id) || !identifier(label) || label.length > MAX_LABEL) return null;
    if (language !== null && (typeof language !== 'string' || !/^[a-z]{2,3}(-[a-z0-9]{1,8}){0,6}$/i.test(language))) return null;
    ids.add(id);
    voices.push({ id, label, language });
  }
  return voices;
}

/** An engine's answer to `accounts()`. One malformed entry refuses the list: a choice is never shown amputated. */
export function readVoiceAccounts(value: unknown, forSettings = false): VoiceAccount[] | null {
  if (!Array.isArray(value) || value.length > MAX_ACCOUNTS) return null;
  const accounts: VoiceAccount[] = [];
  for (const raw of value) {
    const { id, label, detail, usable, reopensAt } = record(raw) ?? {};
    if (!identifier(id) || id.length > MAX_ACCOUNT_ID || accounts.some(account => account.id === id)) return null;
    if (!identifier(label) || label.length > MAX_LABEL || typeof usable !== 'boolean' || !timestamp(reopensAt)) return null;
    const showDetail = forSettings && typeof detail === 'string' && detail.trim() && detail.length <= 254;
    accounts.push({ id, label, usable, ...(showDetail ? { detail } : {}), ...(reopensAt === undefined ? {} : { reopensAt }) });
  }
  return accounts;
}

/** Capture identity once. The plugin cannot change the destination by mutating its engine object. */
export function readEngine(kind: 'voice', value: VoiceEngine | undefined): VoiceEngine;
export function readEngine(kind: 'speech', value: SpeechEngine | undefined): SpeechEngine;
export function readEngine(kind: 'voice' | 'speech', value: VoiceEngine | SpeechEngine | undefined) {
  if (value) {
    const { id, label, availability, start } = value;
    const languages = readLanguages(value.languages);
    if (typeof id === 'string' && ENGINE_ID_RE.test(id) && identifier(label) && label.length <= MAX_LABEL && languages
      && typeof availability === 'function' && typeof start === 'function') {
      const base = { id, label, languages, availability: availability.bind(value) };
      if (kind === 'voice' && 'capabilities' in value) {
        const { bargeIn, verbatim } = value.capabilities ?? {};
        const { accounts, accountProvider } = value;
        if (typeof bargeIn === 'boolean' && typeof verbatim === 'boolean' && (accounts === undefined || typeof accounts === 'function')) {
          return Object.freeze({
            ...base, capabilities: { bargeIn, verbatim }, start: value.start.bind(value),
            ...(identifier(accountProvider) && accountProvider.length <= MAX_LABEL ? { accountProvider } : {}),
            ...(accounts ? { accounts: accounts.bind(value) } : {}),
          });
        }
      }
      if (kind === 'speech' && 'voices' in value && typeof value.voices === 'function') {
        return Object.freeze({ ...base, voices: value.voices.bind(value), start: value.start.bind(value) });
      }
    }
  }
  throw new TypeError(`Invalid ${kind} engine`);
}
