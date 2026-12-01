/**
 * Speech for the Chrome side panel: reads an answer aloud through the same local
 * piper service the web app uses (`TIMON_TTS_URL` or the compose `tts` container).
 * Nothing leaves the machine: the daemon relays one sentence and returns the WAV.
 */
import { resolveTts, composeStackAvailable } from '../plugins-bundled/tts/index.js';
import type { Host } from '../host/index.js';
import type { TimonConfig } from '../config/schema.js';

/** Same default voice as the web app's `/api/ui/tts`: a trait of the TTS service, not of an agent (no agent has a voice setting yet). */
export const DEFAULT_VOICE = 'fr_FR-upmc-medium';
export const DEFAULT_SPEAKER = 'pierre';
/** Longest text one request may carry: the panel cuts an answer into pieces below this. */
export const SPEECH_MAX_CHARS = 1000;
/** A synthesis that takes longer than this is abandoned rather than holding the queue. */
export const SYNTHESIS_TIMEOUT_MS = 30_000;

export type Synthesizer = (text: string) => Promise<Buffer>;

export class SynthesisError extends Error {
  constructor(readonly code: 'unavailable' | 'failed', message: string) {
    super(message);
  }
}

/** The piper URL of this install, or null when it has no speech service. */
export function ttsUrlOf(host: Host, cfg: TimonConfig): string | null {
  return resolveTts(Boolean(host.containers), composeStackAvailable(cfg)).url;
}

/** Builds the synthesizer that calls a piper service. `fetchImpl` is injectable for tests. */
export function piperSynthesizer(url: string, fetchImpl: typeof fetch = fetch): Synthesizer {
  return async (text) => {
    let res: Response;
    try {
      res = await fetchImpl(`${url.replace(/\/+$/, '')}/synthesize`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, voice: DEFAULT_VOICE, speaker: DEFAULT_SPEAKER }),
        signal: AbortSignal.timeout(SYNTHESIS_TIMEOUT_MS),
      });
    } catch (err) {
      throw new SynthesisError('unavailable', (err as Error).message);
    }
    if (!res.ok) throw new SynthesisError('failed', `speech service answered ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  };
}
