/**
 * What an engine heard and said, as the fragments `bridge.ts` groups. An engine
 * tells each of its turns again whole, may correct what it told, and may stamp
 * nothing on the audio timeline: the clock of the page stands in for it.
 */
import type { VoiceEngineEvent } from '@timon/system';
import { appendFragment, reviseFragment, type Step, type VoiceSpeaker, type VoiceTranscript } from './bridge.js';

type Speech = Extract<VoiceEngineEvent, { type: 'heard' | 'spoken' }>;
type Told = { turnId: string; text: string; endMs: number };

/** Turns of an engine are often one sentence cut by a breath: their words must not touch. */
const joined = (before: string | undefined, text: string): string =>
  (before && !/\s$/.test(before) && /^[\p{L}\p{N}]/u.test(text) ? ` ${text}` : text);

export function createHearing(newId: () => string, now: () => number = Date.now) {
  const startedAt = now();
  const told: Record<VoiceSpeaker, Told | null> = { user: null, voice: null };

  return function hear(state: VoiceTranscript, event: Speech): Step {
    const speaker: VoiceSpeaker = event.type === 'heard' ? 'user' : 'voice';
    const before = told[speaker];
    const same = before?.turnId === event.turnId ? before : null;
    if (same?.text === event.text) return { state, journal: [] };
    const clock = Math.max(0, now() - startedAt);
    const startMs = Math.round(same ? same.endMs : event.startMs ?? clock);
    const endMs = Math.max(startMs, Math.round(event.endMs ?? clock));
    told[speaker] = { turnId: event.turnId, text: event.text, endMs };
    if (same && !event.text.startsWith(same.text)) return { state: reviseFragment(state, speaker, same.text, event.text), journal: [] };
    const delta = same ? event.text.slice(same.text.length) : joined(before?.text, event.text);
    return delta ? appendFragment(state, speaker, { delta, startMs, endMs }, now(), newId) : { state, journal: [] };
  };
}
