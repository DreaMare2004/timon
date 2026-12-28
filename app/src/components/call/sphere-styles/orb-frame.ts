import type { CallActivity } from '@/lib/voice/contract';
import type { OrbFrame } from './orbkit/engine';

/** Who the call is on, and how loud each side is. */
type Heard = { activity: CallActivity; person: number; voice: number };

/**
 * What an orb shows of the call. An orb knows three looks: nobody talking and
 * the person talking share `idle`, told apart by what comes in.
 */
export function orbFrame({ activity, person, voice }: Heard, seconds: number): OrbFrame {
  switch (activity) {
    case 'listening':
      return { state: 'idle', input: 0, output: 0.3 };
    case 'hearing':
      return { state: 'idle', input: person, output: 0.3 + 0.3 * person };
    case 'speaking':
      return { state: 'speaking', input: 0, output: 0.45 + 0.55 * voice };
    case 'working':
      // Nothing to hear while the agent works: a slow wander keeps it restless.
      return {
        state: 'thinking',
        input: 0.38 + 0.07 * Math.sin(seconds * 0.7) + 0.05 * Math.sin(seconds * 2.1) * Math.sin(seconds * 0.37 + 1.2),
        output: 0.48 + 0.12 * Math.sin(seconds * 1.05 + 0.6),
      };
  }
}

/** With reduced motion the orb keeps still, and only its light answers. */
export function stillLight({ activity, person, voice }: Heard): number {
  const level = activity === 'speaking' ? voice : activity === 'hearing' ? person : 0;
  return 0.7 + 0.3 * level;
}
