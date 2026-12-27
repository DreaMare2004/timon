/**
 * What the chat knows of a voice call: a button, the turns to draw in its
 * thread, and a way to say which conversation is on screen. The package that
 * runs the calls registers itself here (`registerCallControl`, through
 * `@timon/system`). Without it there is no button and nothing to draw.
 */
import type { CallTurn } from './thread';

/** The conversation a call is with. `draftKey` names a thread without a mission yet. */
export type CallInterlocutor = {
  readonly agent: string;
  readonly label: string;
  readonly missionId: string | null;
  readonly draftKey: string;
  /** Names the engine may tell the person. */
  readonly backend?: string;
  readonly model?: string;
  /** Goes with the first request of a thread without a mission: what the composer would have asked for. */
  readonly launch: Readonly<Record<string, unknown>>;
  /** Text the page puts before the first message of a thread. */
  readonly prefix: string;
  /** Why a request cannot be sent yet: the conversation loads, or could not be read. */
  readonly blocked: 'loading' | 'failed' | null;
};

/** Everything but the words: a new object only when one of these changes. */
export type CallControlView = {
  /** Shown on the button. `null`: no engine was chosen, so no button. */
  readonly engine: string | null;
  readonly call: null | {
    readonly state: 'connecting' | 'live' | 'reconnecting';
    readonly missionId: string | null;
    readonly draftKey: string;
  };
};

export type CallControlEvent =
  /** The words of these turns became a message of the mission, or only announced its answer: their bubbles go. */
  | { readonly type: 'delegated'; readonly ids: readonly string[] }
  /** A spoken request reached the mission, the call being over or not: a thread without one may just have been given it. */
  | { readonly type: 'sent'; readonly missionId: string; readonly draftKey: string };

export type CallControl = {
  view(): CallControlView;
  /** The spoken turns on screen now. */
  turns(): readonly CallTurn[];
  /** The view, or the turns, changed. */
  subscribe(listener: () => void): () => void;
  onEvent(listener: (event: CallControlEvent) => void): () => void;
  /** To call in the click. */
  start(interlocutor: CallInterlocutor): void;
  stop(): void;
  /** The page of this conversation knows more than when the call began. Ignored when it is not the call's. */
  update(interlocutor: CallInterlocutor): void;
};

const NOTHING: CallControlView = Object.freeze({ engine: null, call: null });
const NO_TURNS: readonly CallTurn[] = Object.freeze([]);

let control: CallControl | null = null;
let leave = () => {};
const listeners = new Set<() => void>();
const eventListeners = new Set<(event: CallControlEvent) => void>();

function publish(): void {
  for (const listener of [...listeners]) listener();
}

/** Answers for the calls of this window. The function returned stops it. */
export function registerCallControl(next: CallControl): () => void {
  leave();
  control = next;
  const offs = [next.subscribe(publish), next.onEvent((event) => { for (const listener of [...eventListeners]) listener(event); })];
  const mine = () => {
    if (control !== next) return;
    for (const off of offs) off();
    control = null;
    leave = () => {};
    publish();
  };
  leave = mine;
  publish();
  return mine;
}

export const callControl = (): CallControl | null => control;
export const callControlView = (): CallControlView => control?.view() ?? NOTHING;
export const callTurns = (): readonly CallTurn[] => control?.turns() ?? NO_TURNS;

export function subscribeCallControl(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function onCallControlEvent(listener: (event: CallControlEvent) => void): () => void {
  eventListeners.add(listener);
  return () => { eventListeners.delete(listener); };
}

/** Whether the call of this view is with that conversation. */
export function isCallOf(view: CallControlView, at: { missionId: string | null; draftKey: string }): boolean {
  const { call } = view;
  return call !== null && (call.missionId !== null && at.missionId !== null ? call.missionId === at.missionId : call.draftKey === at.draftKey);
}
