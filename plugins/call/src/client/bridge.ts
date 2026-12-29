/**
 * The spoken exchange grouped into turns, and which of those turns become a
 * request to the agent. Pure.
 *
 * An engine gives two transcripts — the user's words and what it actually
 * says — as fragments stamped on the audio timeline. Both may talk at once, and
 * the user pauses at will: see `appendFragment` for where a turn ends.
 *
 * A request often carries only the end of what was asked: it is rebuilt with
 * the user's words heard since the previous one. Those words are therefore
 * HELD, not journaled, until we know their fate — a delegated turn becomes the
 * mission's user message, and journaling it too would show it twice. A held
 * turn is journaled once the voice has answered it itself.
 */

import { closesNoise, isNoiseOnly, withoutNoises } from './noises.js';

/** A pause in the audio short enough to be the same sentence. */
export const TURN_GAP_MS = 1200;

/** Silence after which the voice's own turn is over. Its transcript arrives at
 *  the pace of the audio, and the synthesis pauses well past `TURN_GAP_MS` on
 *  an identifier read out character by character: one answer then split into
 *  two bubbles. */
export const VOICE_GAP_MS = 6000;

/** The voice is audibly talking: its turn is open AND a fragment came recently.
 *  An open voice turn alone is not enough, it outlives the speech by
 *  `VOICE_GAP_MS`. */
export function isSpeaking(state: VoiceTranscript, now: number): boolean {
  const turn = state.open.voice;
  return !!turn && now - turn.lastAt <= TURN_GAP_MS;
}

/** Spoken turns handed to the agent with a delegated request, at most. */
export const MAX_CONTEXT_TURNS = 12;
export const MAX_CONTEXT_CHARS = 4000;

/** `voice` is the engine itself: its output transcript, what the user heard. */
export type VoiceSpeaker = 'user' | 'voice';

export type VoiceTurn = {
  id: string;
  speaker: VoiceSpeaker;
  /** Fragments concatenated exactly as received. */
  text: string;
  startMs: number | null;
  endMs: number | null;
  /** Local clock of the last fragment, for the silence rule. */
  lastAt: number;
  /** Said about an answer the agent wrote in the thread, or is about to: the
   *  chat shows the written one only. */
  relay?: boolean;
  /** Said by the voice over the user's sentence: not on screen, so that it
   *  cannot appear above what it answers. */
  hidden?: boolean;
  /** Said over a request now sent: written after that message (see `journalAnchored`). */
  anchored?: boolean;
};

export type VoiceTranscript = {
  open: { user: VoiceTurn | null; voice: VoiceTurn | null };
  /** Closed turns waiting to be journaled: user turns whose fate is not known
   *  yet and what the voice said over them. */
  held: VoiceTurn[];
  /** Voice turns ended while the user's sentence goes on. */
  aside: VoiceTurn[];
  /** Journaled turns since the last delegation: the agent never heard them. */
  recent: VoiceTurn[];
  /** A request went to the agent, or its answer to the voice, and the user has
   *  not spoken since: whatever the voice says now is about that answer. */
  relaying: boolean;
  /** A request still waits for its written answer. */
  awaited: boolean;
  /** Audio time at which the user was last heard. */
  heardUntil: number | null;
  /** A sound transcribed on its own, kept in case the next words close it. */
  noise: string;
};

export type Fragment = { delta: string; startMs?: number | null; endMs?: number | null };

/** What a transition produced: turns to write into the mission, in order. */
export type Step = { state: VoiceTranscript; journal: VoiceTurn[] };

export function emptyTranscript(): VoiceTranscript {
  return {
    open: { user: null, voice: null }, held: [], aside: [], recent: [],
    relaying: false, awaited: false, heardUntil: null, noise: '',
  };
}

/** Punctuation left at the head of a sentence cut in two. */
const ORPHAN_PUNCTUATION = /^[\s,.;:!?…]+/;

/** The words of a turn, as shown, written and sent. */
export function turnText(turn: VoiceTurn): string {
  return withoutNoises(turn.text).replace(/\s+/g, ' ').replace(ORPHAN_PUNCTUATION, '').trim();
}

/** Letters and digits only, to compare two transcriptions of the same words. */
function letters(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function remember(recent: VoiceTurn[], turns: VoiceTurn[]): VoiceTurn[] {
  return [...recent, ...turns].slice(-MAX_CONTEXT_TURNS);
}

function shown(turn: VoiceTurn): VoiceTurn {
  if (!turn.hidden) return turn;
  const { hidden: _hidden, ...rest } = turn;
  return rest;
}

/** Writes everything settled so far, with `last` after it. */
function settle(state: VoiceTranscript, last: VoiceTurn[] = []): Step {
  const journal = [...state.held, ...state.aside, ...last].filter((turn) => !!turnText(turn)).map(shown);
  return { state: { ...state, held: [], aside: [], recent: remember(state.recent, journal) }, journal };
}

/** Nothing to write: no text, or a full stop alone said over the user. */
function empty(turn: VoiceTurn): boolean {
  return !turnText(turn) || (!!turn.hidden && !letters(turnText(turn)));
}

/** A user turn waits for its fate; a voice turn settles every held one,
 *  unless it was said over a sentence that still goes on. */
function close(state: VoiceTranscript, speaker: VoiceSpeaker): Step {
  const turn = state.open[speaker];
  if (!turn) return { state, journal: [] };
  const closed = { ...state, open: { ...state.open, [speaker]: null } };
  if (empty(turn)) return { state: closed, journal: [] };
  if (speaker === 'user') return { state: { ...closed, held: [...closed.held, turn] }, journal: [] };
  if (closed.open.user && turn.hidden) return { state: { ...closed, aside: [...closed.aside, turn] }, journal: [] };
  // It said its own piece: with a request still out, the rest is about that one again.
  return settle({ ...closed, relaying: closed.relaying || (closed.awaited && !closed.open.user) }, [turn]);
}

function chain(first: Step, next: (state: VoiceTranscript) => Step): Step {
  const second = next(first.state);
  return { state: second.state, journal: [...first.journal, ...second.journal] };
}

function grow(turn: VoiceTurn, fragment: Fragment, now: number): VoiceTurn {
  return { ...turn, text: turn.text + fragment.delta, endMs: fragment.endMs ?? turn.endMs, lastAt: now };
}

function startTurn(state: VoiceTranscript, speaker: VoiceSpeaker, fragment: Fragment, now: number, newId: () => string): VoiceTurn {
  return {
    id: newId(),
    speaker,
    text: fragment.delta,
    startMs: fragment.startMs ?? null,
    endMs: fragment.endMs ?? null,
    lastAt: now,
    ...(speaker === 'voice' && state.relaying ? { relay: true } : {}),
  };
}

function withTurn(state: VoiceTranscript, speaker: VoiceSpeaker, turn: VoiceTurn): VoiceTranscript {
  return { ...state, open: { ...state.open, [speaker]: turn } };
}

/** Under this many letters, what the voice says over the user is an
 *  acknowledgement ("okay, I see"), not an answer. */
const ACK_MAX_LETTERS = 24;
/** A short answer is an answer once nobody has said anything for this long. */
export const REPLY_SILENCE_MS = 4000;
/** Audio silence before the voice answering a sentence that just ended. */
const REPLY_PAUSE_MS = 500;

/** The voice answered: the user's sentence is over, and goes before it. */
function publish(state: VoiceTranscript): VoiceTranscript {
  const block = state.open.user;
  if (!block) return state;
  const voice = state.open.voice;
  return {
    ...state,
    open: { user: null, voice: voice ? shown(voice) : null },
    held: [...state.held, block, ...state.aside.map(shown)],
    aside: [],
  };
}

function voiceTurnIsOver(state: VoiceTranscript, speaker: VoiceSpeaker, at: number | null, now: number): boolean {
  const voice = state.open.voice;
  if (!voice) return false;
  const paused = at === null || voice.endMs === null ? null : at - voice.endMs;
  // Audio that follows on is the same sentence, however late its words arrive.
  if (speaker === 'voice' && now - voice.lastAt > VOICE_GAP_MS) return paused === null || paused > TURN_GAP_MS;
  if (at === null || voice.endMs === null || paused === null) return false;
  if (speaker === 'user') return paused > TURN_GAP_MS;
  if (paused > TURN_GAP_MS && (state.heardUntil ?? -1) > voice.endMs) return true;
  // What it was saying when the user cut in is not its answer to them.
  const block = state.open.user;
  return !!block && !voice.hidden && paused > REPLY_PAUSE_MS && block.endMs !== null && block.endMs <= at;
}

/**
 * Both may talk at once, and the user pauses at will. So everything the user
 * says is one turn, a block, until the voice really answers, hands it over, or
 * the call ends; the other one speaking ends nothing by itself. Turns follow the
 * audio times, not the arrival ones.
 */
function appendToBlock(state: VoiceTranscript, speaker: VoiceSpeaker, fragment: Fragment, now: number, newId: () => string): Step {
  const at = fragment.startMs ?? null;
  let step: Step = voiceTurnIsOver(state, speaker, at, now) ? close(state, 'voice') : { state, journal: [] };

  if (speaker === 'user') {
    const block = step.state.open.user;
    const said = { ...step.state, relaying: false, heardUntil: fragment.endMs ?? step.state.heardUntil };
    if (block) return { state: withTurn(said, 'user', grow(block, fragment, now)), journal: step.journal };
    // Going on without a real pause is the same sentence, even once the voice
    // talked over it and it went on screen.
    const last = [...said.held].reverse().find((turn) => turn.speaker === 'user');
    if (last && at !== null && last.endMs !== null && at - last.endMs <= TURN_GAP_MS) {
      const held = said.held.map((turn) => (turn === last ? grow(turn, fragment, now) : turn));
      return { state: { ...said, held }, journal: step.journal };
    }
    // A new sentence: what was answered before it is not part of it.
    step = chain({ state: said, journal: step.journal }, (s) => settle(s));
    return { state: withTurn(step.state, 'user', startTurn(step.state, 'user', fragment, now, newId)), journal: step.journal };
  }

  const current = step.state.open.voice;
  const block = step.state.open.user;
  const turn = current
    ? grow(current, fragment, now)
    : {
        ...startTurn(step.state, 'voice', fragment, now, newId),
        ...(block && (at ?? 0) >= (block.startMs ?? 0) ? { hidden: true } : {}),
      };
  const next = withTurn(step.state, 'voice', turn);
  // Words alone do not make an answer while the user is still talking: it must
  // also run on after they stopped.
  const outlasts = !block || turn.endMs === null || block.endMs === null || turn.endMs - block.endMs > TURN_GAP_MS;
  const answers = turn.hidden && !turn.relay && outlasts && letters(turnText(turn)).length > ACK_MAX_LETTERS;
  return { state: answers ? publish(next) : next, journal: step.journal };
}

/** One transcript fragment. `newId` names the turn it opens, if it opens one. */
export function appendFragment(
  state: VoiceTranscript,
  speaker: VoiceSpeaker,
  fragment: Fragment,
  now: number,
  newId: () => string,
): Step {
  let from = state;
  let said = fragment;
  if (speaker === 'user') {
    // "[sniff" then "]Ok": the two halves are one annotation.
    if (closesNoise(from.noise, said.delta)) said = { ...said, delta: from.noise + said.delta };
    if (from.noise) from = { ...from, noise: '' };
    // A sound opens no turn; inside one, it goes when the turn is read.
    if (!from.open.user && isNoiseOnly(said.delta)) {
      return { state: { ...from, noise: /\]\s*$/.test(said.delta) ? '' : said.delta }, journal: [] };
    }
  }
  return appendToBlock(from, speaker, said, now, newId);
}

/** The words `before` of a turn were heard anew as `after`: an engine may correct
 *  itself. Nothing changes once they are part of a request, or written. */
export function reviseFragment(state: VoiceTranscript, speaker: VoiceSpeaker, before: string, after: string): VoiceTranscript {
  const revised = (turn: VoiceTurn): VoiceTurn => ({ ...turn, text: turn.text.slice(0, turn.text.length - before.length) + after });
  const has = (turn: VoiceTurn | null): turn is VoiceTurn => !!turn && turn.speaker === speaker && turn.text.endsWith(before);
  const open = state.open[speaker];
  if (has(open)) return withTurn(state, speaker, revised(open));
  for (const list of ['held', 'aside'] as const) {
    const last = [...state[list]].reverse().find(has);
    if (last) return { ...state, [list]: state[list].map((turn) => (turn === last ? revised(turn) : turn)) };
  }
  return state;
}

/** An agent answer was just handed to the voice. What it was saying before
 *  closes now, so the reading starts a turn of its own. */
export function startRelay(state: VoiceTranscript): Step {
  const step = close(state, 'voice');
  return { state: { ...step.state, relaying: true }, journal: step.journal };
}

/** Whether a request waits for its written answer. Once one does, what the voice
 *  says of it has no bubble: "I'll look into it" announces what will be written. */
export function awaitAnswer(state: VoiceTranscript, awaited: boolean): VoiceTranscript {
  return { ...state, awaited, relaying: awaited || state.relaying };
}

/** The voice is about to say something the thread does not hold: its words show
 *  as its own, even right after an answer it read aloud. */
export function endRelay(state: VoiceTranscript): Step {
  const step = close(state, 'voice');
  return { state: { ...step.state, relaying: false }, journal: step.journal };
}

/** A short answer only shows as one once it is followed by silence. Both then
 *  go on screen, and are journaled as any answered turn. */
function publishAnswered(state: VoiceTranscript, now: number): VoiceTranscript {
  const block = state.open.user;
  if (!block) return state;
  const reply = state.open.voice?.hidden ? state.open.voice : state.aside.at(-1);
  if (!reply || reply.relay || reply.lastAt < block.lastAt || now - reply.lastAt <= REPLY_SILENCE_MS) return state;
  return publish(state);
}

/** Clock tick: closes the voice turn that went silent. A block is not closed by
 *  its own silence: the user may just be looking for their words. */
export function closeIdle(state: VoiceTranscript, now: number): Step {
  const answered = publishAnswered(state, now);
  const voice = answered.open.voice;
  return voice && now - voice.lastAt > VOICE_GAP_MS ? close(answered, 'voice') : { state: answered, journal: [] };
}

/** End of session: everything still pending is part of the conversation. */
export function flushAll(state: VoiceTranscript): Step {
  const pending = [
    ...state.held,
    ...state.aside,
    ...[state.open.user, state.open.voice].filter((t): t is VoiceTurn => !!t && !empty(t)),
  ].filter((turn) => !!turnText(turn)).map(shown).sort((a, b) => (a.startMs ?? a.lastAt) - (b.startMs ?? b.lastAt));
  return { state: emptyTranscript(), journal: pending };
}

/** Plain-text recap of the turns the agent never heard, newest kept first. */
export function voiceContext(turns: readonly VoiceTurn[]): string {
  const lines: string[] = [];
  let budget = MAX_CONTEXT_CHARS;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const turn = turns[i]!;
    const line = `${turn.speaker === 'user' ? 'User' : 'Voice assistant'}: ${turnText(turn)}`;
    if (line.length > budget) break;
    budget -= line.length;
    lines.unshift(line);
  }
  return lines.join('\n');
}

export type Delegation = {
  state: VoiceTranscript;
  /** The user's words that make up the request; empty if nothing was heard. */
  request: string;
  /** Earlier spoken exchanges, for the agent to know what "it" refers to. */
  context: string;
  /** Turns folded into the request: their live bubbles give way to the
   *  mission's user message. */
  consumed: VoiceTurn[];
  /** What the voice said over the request: the bubbles these had go too. */
  over: VoiceTurn[];
};

function words(text: string): Array<{ word: string; end: number }> {
  return [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({ word: match[0].toLowerCase(), end: match.index + match[0].length }));
}

/** `announced` after `heard`, the words that end one and start the other said
 *  once; `null` when they share none there. */
function stitch(heard: string, announced: string): string | null {
  const head = words(heard);
  const tail = words(announced);
  let shared = Math.min(head.length, tail.length);
  while (shared > 0 && !tail.slice(0, shared).every((part, i) => part.word === head[head.length - shared + i]!.word)) shared -= 1;
  return shared > 0 ? `${heard}${announced.slice(tail[shared - 1]!.end)}` : null;
}

/** Share of the words heard that `announced` carries too, in the same order. */
function covered(heard: string, announced: string): number {
  const head = words(heard);
  const tail = words(announced);
  let row = new Array<number>(tail.length + 1).fill(0);
  for (const part of head) {
    const next = [0];
    tail.forEach((other, i) => next.push(part.word === other.word ? row[i]! + 1 : Math.max(row[i + 1]!, next[i]!)));
    row = next;
  }
  return head.length > 0 ? row[tail.length]! / head.length : 1;
}

/** Above this share, the announced text is the same speech transcribed anew. */
const SAME_SPEECH = 0.7;

/**
 * The delegation carries the request as the voice service cut it, often only
 * the end of what was said. Words heard are never dropped for it: the two are
 * joined, unless it is the same speech written anew, and then what was heard
 * is kept aside for the agent.
 */
function wholeRequest(heard: string, announced: string): { request: string; asHeard: string } {
  const head = letters(heard);
  const tail = letters(announced);
  const only = (request: string) => ({ request, asHeard: '' });
  if (!tail || head.includes(tail)) return only(heard);
  if (!head || tail.includes(head)) return only(announced);
  const joined = stitch(heard, announced);
  if (joined !== null) return only(joined);
  if (tail.length >= head.length && covered(heard, announced) >= SAME_SPEECH) return { request: announced, asHeard: heard };
  return only(`${heard} ${announced}`);
}

export function takeDelegation(state: VoiceTranscript, announced = ''): Delegation {
  const closed = close(state, 'user').state;
  const consumed = closed.held.filter((turn) => turn.speaker === 'user');
  const heard = consumed.map(turnText).filter(Boolean).join(' ');
  const whole = wholeRequest(heard, withoutNoises(announced).trim());
  const request = whole.request.replace(ORPHAN_PUNCTUATION, '');
  const from = consumed[0]?.startMs ?? null;
  const over: VoiceTurn[] = [];
  const anchor = (turn: VoiceTurn): VoiceTurn => {
    const said = turn.speaker === 'voice' && !turn.relay
      && (turn.hidden || (consumed.length > 0 && from !== null && turn.startMs !== null && turn.startMs >= from));
    if (!said) return turn;
    const anchored = { ...shown(turn), anchored: true, relay: true };
    over.push(anchored);
    return anchored;
  };
  const voice = closed.open.voice;
  return {
    state: {
      ...closed,
      open: { user: null, voice: voice ? anchor(voice) : null },
      held: closed.held.filter((turn) => turn.speaker === 'voice').map(anchor),
      aside: closed.aside.map(anchor),
      recent: [],
    },
    request,
    context: [voiceContext(closed.recent), whole.asHeard && `User (as heard): ${whole.asHeard}`].filter(Boolean).join('\n'),
    consumed,
    over,
  };
}

/** The request is in the thread: what the voice said over it is written after
 *  it. A turn still being said is written as it stands, and again once over. */
export function journalAnchored(state: VoiceTranscript): Step {
  const done = [...state.held, ...state.aside].filter((turn) => turn.anchored);
  const open = state.open.voice?.anchored ? [state.open.voice] : [];
  return {
    state: {
      ...state,
      held: state.held.filter((turn) => !turn.anchored),
      aside: state.aside.filter((turn) => !turn.anchored),
      recent: remember(state.recent, done),
    },
    journal: [...done, ...open].filter((turn) => !!turnText(turn)),
  };
}
