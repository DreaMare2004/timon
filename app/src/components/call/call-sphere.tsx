'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { VoiceSphereInline } from '@/components/cockpit/voice-sphere-inline';
import { levelOf, QUIET, sphereActivity, sphereLook, stepActivity } from '@/lib/voice/activity';
import { callEars, subscribeCall, type CallEars } from '@/lib/voice/lease';
import type { CallActivity, CallSphereContext } from '@/lib/voice/contract';
import { createSphereLevels } from '@/lib/voice/sphere';
import { useSphereStyleId } from '@/lib/voice/sphere-choice';
import { SPHERE_FFT_SIZE } from '@/lib/voice-sphere-motion';
import { SphereFigure } from './sphere-figure';
import { useSphereStyles } from './sphere-styles';

const ACTIVITY_TICK_MS = 50;
const nothing = () => null;

/** The analysers of the call. None is given out while their context is
 *  suspended (a phone does it to a page in the background): it would measure a
 *  silence that is not there. */
function useEars(): CallEars | null {
  const ears = useSyncExternalStore(subscribeCall, callEars, nothing);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!ears) return;
    const { context } = ears.person;
    const look = () => setRunning(context.state === 'running');
    look();
    context.addEventListener('statechange', look);
    return () => { context.removeEventListener('statechange', look); setRunning(false); };
  }, [ears]);
  return running ? ears : null;
}

/** Whether the person, and the voice, can be heard right now. */
function useActivity(ears: CallEars | null): { userTalking: boolean; voiceAudible: boolean } {
  const [heard, setHeard] = useState({ userTalking: false, voiceAudible: false });
  useEffect(() => {
    if (!ears) return;
    const samples = new Uint8Array(SPHERE_FFT_SIZE);
    const level = (node: AnalyserNode): number => {
      node.getByteTimeDomainData(samples);
      return levelOf(samples);
    };
    let activity = QUIET;
    const timer = setInterval(() => {
      activity = stepActivity(activity, { mic: level(ears.person), remote: level(ears.voice) }, Date.now());
      const userTalking = activity.user.open;
      const voiceAudible = activity.voice.open;
      setHeard((current) => (current.userTalking === userTalking && current.voiceAudible === voiceAudible
        ? current
        : { userTalking, voiceAudible }));
    }, ACTIVITY_TICK_MS);
    return () => {
      clearInterval(timer);
      setHeard({ userTalking: false, voiceAudible: false });
    };
  }, [ears]);
  return heard;
}

/** The `levels()` of a style, one function for as long as the sphere is there. `null`: nothing to measure, they are made up. */
export function useSphereLevels(ears: CallEars | null, activity: CallActivity): CallSphereContext['levels'] {
  const latest = useRef({ ears, activity });
  latest.current = { ears, activity };
  const [levels] = useState(() => createSphereLevels({
    ears: () => latest.current.ears,
    activity: () => latest.current.activity,
    reduced: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    now: () => performance.now(),
  }));
  return levels;
}

/**
 * The voice sphere of the call of this window, in the style its person chose:
 * it moves to the microphone and to the voice themselves, whichever engine
 * carries them. It takes no pointer event: what it covers stays clickable.
 */
export function CallSphere({ working, speaking, className }: {
  /** The agent is on a spoken request. */
  working: boolean;
  /** What the words say of the voice, while nothing measures it. */
  speaking: boolean;
  className?: string;
}) {
  const ears = useEars();
  const activity = useActivity(ears);
  const heard = { userTalking: activity.userTalking, voiceAudible: ears ? activity.voiceAudible : speaking, waiting: working };
  const look = sphereLook(heard);
  const doing = sphereActivity(heard);
  const levels = useSphereLevels(ears, doing);
  const chosen = useSphereStyleId();
  const style = useSphereStyles().find(({ id }) => id === chosen);
  return (
    <SphereFigure
      style={style}
      activity={doing}
      levels={levels}
      className={className}
      star={(
        <VoiceSphereInline
          state={look.state}
          analyser={ears && (look.hear === 'remote' ? ears.voice : ears.person)}
          className={className}
        />
      )}
    />
  );
}
