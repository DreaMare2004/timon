'use client';

import { createContext, useContext } from 'react';
import {
  follow, LEVEL_PACE, levelFromDb, loudnessDb, REFERENCE_FLOOR_DB, stepReference, syntheticLevel,
} from '../voice-sphere-motion';
import type { CallActivity, CallSphereContext } from './contract';

/** What every style of the call sphere but the default one draws from, Timon's as well as a plugin's. */
export const CallSphereValue = createContext<CallSphereContext | null>(null);

export function useCallSphere(): CallSphereContext {
  const value = useContext(CallSphereValue);
  if (!value) throw new Error('useCallSphere needs a call sphere style');
  return value;
}

/** The analysers of a call, or `null` when nothing can be measured. */
export type SphereEars = { readonly person: AnalyserNode; readonly voice: AnalyserNode };

type Side = { level: number; referenceDb: number };
const SHUT: Side = { level: 0, referenceDb: REFERENCE_FLOOR_DB };

/** Two readings closer than this are one image drawn by two parts of a style. */
const SAME_IMAGE_MS = 4;
/** What a page left in the background missed is not caught up. */
const LONGEST_STEP_MS = 100;

/** A level that is not measured: only whoever is meant to talk moves. An inert sphere reads as a crash. */
function made(side: 'person' | 'voice', activity: CallActivity, seconds: number): number {
  if (activity !== (side === 'person' ? 'hearing' : 'speaking')) return 0;
  return syntheticLevel('speaking', seconds);
}

/**
 * The `levels()` of a style. Read as often as the style draws, it answers by
 * elapsed time: the same movement at 30 images a second as at 120.
 */
export function createSphereLevels(input: {
  ears(): SphereEars | null;
  activity(): CallActivity;
  /** `prefers-reduced-motion`: the levels rise and fall slowly. */
  reduced(): boolean;
  now(): number;
}): CallSphereContext['levels'] {
  let person = SHUT;
  let voice = SHUT;
  let last: number | null = null;
  let seconds = 0;
  let heard: SphereEars | null = null;
  let samples = new Float32Array(0);
  let answer: ReturnType<CallSphereContext['levels']> = Object.freeze({ person: 0, voice: 0 });

  const listen = (node: AnalyserNode): number => {
    if (samples.length !== node.fftSize) samples = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(samples);
    return loudnessDb(samples);
  };
  const step = (side: Side, db: number | null, synthetic: number, dt: number): Side => {
    const slow = input.reduced() ? 5 : 1;
    const pace = { up: LEVEL_PACE.up * slow, down: LEVEL_PACE.down * slow };
    const referenceDb = db === null ? side.referenceDb : stepReference(side.referenceDb, db, dt);
    const target = db === null ? synthetic : levelFromDb(db, referenceDb);
    return { level: follow(side.level, target, dt, pace), referenceDb };
  };

  return () => {
    const now = input.now();
    if (last !== null && now - last < SAME_IMAGE_MS) return answer;
    const dt = last === null ? 0 : Math.min(LONGEST_STEP_MS, now - last);
    last = now;
    seconds += dt / 1000;
    const ears = input.ears();
    if (ears !== heard) {
      // Another microphone, another loudness: the last one is no reference.
      heard = ears;
      person = { ...person, referenceDb: REFERENCE_FLOOR_DB };
      voice = { ...voice, referenceDb: REFERENCE_FLOOR_DB };
    }
    const activity = input.activity();
    person = step(person, ears && listen(ears.person), made('person', activity, seconds), dt);
    voice = step(voice, ears && listen(ears.voice), made('voice', activity, seconds), dt);
    answer = Object.freeze({ person: person.level, voice: voice.level });
    return answer;
  };
}
