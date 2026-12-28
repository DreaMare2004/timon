import { ease, stepMs } from '@/lib/voice-sphere-motion';
import type { CallActivity } from '@/lib/voice/contract';

/** What Timon's flat styles draw an image from. Pure, in elapsed time. */
export type Beat = {
  /** How loud whoever is heard is, 0 to 1. */
  level: number;
  /** The same, heavier: a body that trails its light. */
  swell: number;
  /** Way made by the figure: forward while the voice speaks, back while the person does. */
  drift: number;
  /** Which way it is going, 1 out to -1 in. */
  push: number;
  /** 1 while the agent is on a request. */
  work: number;
  seconds: number;
  gapMs: number;
};

export const RESTING_BEAT: Beat = { level: 0, swell: 0, drift: 0, push: 0, work: 0, seconds: 0, gapMs: 0 };

const PUSH: Record<CallActivity, number> = { listening: 0.25, hearing: -1, speaking: 1, working: 0.4 };
const SWELL_TAU_MS = 130;
const TURN_TAU_MS = 280;

export function stepBeat(beat: Beat, heard: { activity: CallActivity; person: number; voice: number }, elapsedMs: number): Beat {
  const dt = stepMs(elapsedMs, beat.gapMs);
  const { activity } = heard;
  const level = activity === 'speaking' ? heard.voice : activity === 'hearing' ? heard.person : 0;
  const swell = ease(beat.swell, level, dt, SWELL_TAU_MS);
  const push = ease(beat.push, PUSH[activity], dt, TURN_TAU_MS);
  return {
    // Eased too: from one speaker to the other the level would jump.
    level: ease(beat.level, level, dt, 30),
    swell,
    push,
    drift: beat.drift + (dt / 1000) * push * (0.5 + swell),
    work: ease(beat.work, activity === 'working' ? 1 : 0, dt, TURN_TAU_MS),
    seconds: beat.seconds + dt / 1000,
    gapMs: elapsedMs,
  };
}

/** With reduced motion the figure stays as it is at rest, and only its light answers. */
export function stillLight(heard: { activity: CallActivity; person: number; voice: number }): number {
  const level = heard.activity === 'speaking' ? heard.voice : heard.activity === 'hearing' ? heard.person : 0;
  return 0.7 + 0.3 * level;
}
