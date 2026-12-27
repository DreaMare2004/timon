/** The spoken turns of a call, as the thread and the bubble show them. */
import type { CallTurn, CallView } from '@timon/system';
import { isSpeaking, turnText, type VoiceTranscript, type VoiceTurn } from './bridge.js';

/** Turns the thread shows right now. The person's sentence is not one of them
 *  while they say it: its bubble appears whole, once it is over. */
export type LiveTurns = { readonly visible: readonly VoiceTurn[]; readonly speaking: boolean };

export const NO_TURNS: LiveTurns = { visible: [], speaking: false };

export function liveTurns(state: VoiceTranscript, now = Date.now()): LiveTurns {
  const voice = state.open.voice && !state.open.voice.hidden ? [state.open.voice] : [];
  return { visible: [...state.held, ...voice], speaking: isSpeaking(state, now) };
}

/** What is said about an agent answer has no bubble: the written one already says it, or is about to. */
function hasBubble(turn: VoiceTurn): boolean {
  return !turn.relay && !!turnText(turn);
}

/** What newer turns change in the thread: nothing, only the words of a
 *  bubble, or which turns there are. */
export function turnsChange(before: readonly VoiceTurn[], after: readonly VoiceTurn[]): 'none' | 'words' | 'turns' {
  const same = before.length === after.length && before.every((turn, i) => {
    const now = after[i]!;
    return turn === now || (turn.id === now.id && hasBubble(turn) === hasBubble(now));
  });
  if (!same) return 'turns';
  return before.some((turn, i) => turn.text !== after[i]!.text && hasBubble(turn)) ? 'words' : 'none';
}

export function threadTurns(turns: readonly VoiceTurn[]): CallTurn[] {
  return turns.filter(hasBubble).map((turn) => ({ id: turn.id, speaker: turn.speaker, text: turnText(turn) }));
}

type BubbleTurn = CallView['turns'][number];
/** The bubble shows the last words, not a thread. */
const BUBBLE_TURNS = 6;

/** The turns of the bubble: every word of both, an answer read aloud included, whatever becomes of them in the thread. */
export function bubbleTurns(before: readonly BubbleTurn[], state: VoiceTranscript): readonly BubbleTurn[] {
  const { user, voice } = state.open;
  const now = new Map<string, BubbleTurn>();
  for (const turn of [...state.held, ...state.aside, ...(user ? [user] : []), ...(voice ? [voice] : [])]) {
    const text = turnText(turn);
    if (text) now.set(turn.id, { id: turn.id, speaker: turn.speaker === 'user' ? 'person' : 'voice', text, open: turn === user || turn === voice });
  }
  const kept = before.map((turn) => {
    const next = now.get(turn.id) ?? { ...turn, open: false };
    now.delete(turn.id);
    return next.text === turn.text && next.open === turn.open ? turn : next;
  });
  const all = [...kept, ...now.values()].slice(-BUBBLE_TURNS);
  return all.length === before.length && all.every((turn, i) => turn === before[i]) ? before : all;
}
