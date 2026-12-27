import type { DictationAvailability, DictationLanguages } from '../dictation/contract';

export { ENGINE_ID_RE } from './declaration';
/** What the SDK promises an event carries at most (`DictationEvent`). */
export const MAX_DICTATION_TEXT = 20_000;
export const MAX_LABEL = 80;
export const MAX_MESSAGE = 2_000;
const MAX_LANGUAGES = 200;
const LANGUAGE_RE = /^[a-z]{2,3}$/;
const LANGUAGE_MODES: readonly string[] = ['auto', 'forced', 'required'];
const AVAILABILITY_STATES: readonly string[] = ['ready', 'needs-setup', 'unavailable'];

export function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

export function readLanguages(value: unknown): DictationLanguages | null {
  const v = record(value);
  if (!v || typeof v.mode !== 'string' || !LANGUAGE_MODES.includes(v.mode)) return null;
  if (!Array.isArray(v.codes) || v.codes.length > MAX_LANGUAGES) return null;
  if (![...v.codes].every((code): code is string => typeof code === 'string' && LANGUAGE_RE.test(code))) return null;
  return { codes: [...v.codes], mode: v.mode as DictationLanguages['mode'] };
}

/** An engine's answer to `availability()`, or null when it is not one. */
export function readDictationAvailability(value: unknown): DictationAvailability | null {
  const v = record(value);
  if (!v || typeof v.state !== 'string' || !AVAILABILITY_STATES.includes(v.state)) return null;
  const reason = typeof v.reason === 'string' ? v.reason.slice(0, MAX_MESSAGE) : undefined;
  return reason ? { state: v.state as DictationAvailability['state'], reason } : { state: v.state as DictationAvailability['state'] };
}
