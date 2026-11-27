// What an agent is doing, as a mascot state: the pool of expressions, the cadence, the blinks and the gaze.
// A port of app/src/components/mascot/mascot-states.ts and agent-activity.ts (the states the panel uses).
import { isExpression } from './geometry.js';

export const STATES = {
  idle: { pool: ['base', 'base', 'base', 'big', 'happy'], every: [7000, 13000], blink: [2500, 6500], gaze: [0, 0] },
  thinking: { pool: ['dots', 'quizzical', 'skeptic', 'dots'], every: [1800, 3200], blink: [3500, 7000], gaze: 'glance' },
  working: { pool: ['squint', 'pill', 'squint'], every: [1800, 3000], blink: [2800, 5500], gaze: [0, 1.4] },
  searching: { pool: ['pill', 'big', 'surprised'], every: [1000, 1800], blink: [1600, 4000], gaze: 'scan' },
  waiting: { pool: ['big', 'pill', 'big'], every: [3000, 5500], blink: [2200, 4500], gaze: [0, 0.4], bounce: true },
  done: { pool: ['happy', 'star', 'happy'], every: [2200, 4000], blink: null, gaze: [0, 0], enter: 'jump' },
  error: { pool: ['x', 'sad', 'x'], every: [2600, 4200], blink: null, gaze: [0, 1.2], enter: 'wiggle' },
  sleeping: { pool: ['sleepy'], every: [6000, 10000], blink: null, gaze: [0, 1.2] },
};
export const isState = (v) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATES, v);

// Closed or drawn eyes never blink.
const NO_BLINK = new Set(['sleepy', 'happy', 'x', 'heart', 'star', 'code', 'dots', 'sad', 'squint']);
export const blinks = (expr) => !NO_BLINK.has(expr);

/** The expression a state shows first — and the only one, without motion. */
export function stateExpression(state, base) {
  const first = STATES[state].pool[0];
  return first === 'base' || !isExpression(first) ? base : first;
}

/**
 * What the conversation is doing, from what the stream says, as the thread shows it:
 *   idle | thinking | writing | acting (in the lent tab) | waiting (for the person) | done | error
 * and the mascot state that carries it.
 */
export const PHASE_STATE = { idle: 'idle', thinking: 'thinking', writing: 'working', working: 'working', acting: 'searching', waiting: 'waiting', done: 'done', error: 'error' };
export const phaseState = (phase) => PHASE_STATE[phase] ?? 'idle';
