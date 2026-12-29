/**
 * What a page tells about playing the voice of a call, written in the daemon's
 * log: a phone has no console to read.
 */
import { schema } from './timon.js';

const AudioRoute = schema((z) => z.enum(['default', 'speakerphone', 'earpiece', 'wired', 'bluetooth', 'usb', 'other']));
/** How the voice sphere ran on that device: a slow phone is only seen from here. */
const SphereReport = schema((z) => z.object({
  images: z.number().int().min(0).max(1e8),
  fps: z.number().min(0).max(1_000),
  worstMs: z.number().min(0).max(86_400_000),
  slowShare: z.number().min(0).max(1),
  rung: z.number().int().min(0).max(20),
  targetFps: z.number().min(0).max(1_000),
  drawMs: z.number().min(0).max(86_400_000),
  longTasks: z.number().int().min(0).max(1e8).nullable(),
  longTaskMs: z.number().min(0).max(86_400_000).nullable(),
}).strict());
/** Numbers and fixed words only, unknown keys refused: nothing said in a call
 *  can reach the log this way. */
export const PlaybackReport = schema((z) => z.object({
  when: z.enum(['anomaly', 'end']),
  verdict: z.enum(['nothing_received', 'received_not_played', 'played']),
  refusal: z.enum(['NotAllowedError', 'NotSupportedError', 'other']).nullable(),
  attached: z.boolean(),
  paused: z.boolean(),
  muted: z.boolean(),
  silenced: z.boolean(),
  readyState: z.number().int().min(0).max(4),
  advancing: z.boolean(),
  trackMuted: z.boolean(),
  bytes: z.number().int().min(0).max(1e12),
  energy: z.number().min(0).max(1e9).nullable(),
  spoke: z.boolean(),
  blocked: z.boolean(),
  seconds: z.number().int().min(0).max(86_400),
  mic: AudioRoute(),
  inputs: z.array(AudioRoute()).max(12),
  sink: z.enum(['default', 'chosen']),
  visibility: z.enum(['visible', 'hidden']),
  /** Null when the sphere never drew. */
  sphere: SphereReport().nullable(),
  /** What went on while the page was off screen, over all such periods. */
  hidden: z.object({
    periods: z.number().int().min(1).max(10_000),
    seconds: z.number().int().min(0).max(86_400),
    /** Longest time the page ran nothing: large when the phone froze it. */
    longestGap: z.number().int().min(0).max(86_400),
    /** Sound received from the network and played by the player meanwhile. */
    bytes: z.number().int().min(0).max(1e12),
    energy: z.number().min(0).max(1e9).nullable(),
    playedSeconds: z.number().int().min(0).max(86_400),
    micMuted: z.boolean(),
  }).strict().optional(),
}).strict());

/** A call sends two reports; the rest of a minute's allowance is for retries. */
const REPORTS_PER_MINUTE = 10;

/** Past the allowance a report is dropped: the page has nothing to do about it. */
export function createPlaybackLog(): (userId: string, report: object) => void {
  const reports = new Map<string, { since: number; count: number }>();
  return (userId, report) => {
    const now = Date.now();
    const seen = reports.get(userId);
    const window = seen && now - seen.since < 60_000 ? seen : { since: now, count: 0 };
    window.count += 1;
    reports.set(userId, window);
    if (window.count <= REPORTS_PER_MINUTE) console.info(`[call] playback: ${JSON.stringify(report)}`);
  };
}
