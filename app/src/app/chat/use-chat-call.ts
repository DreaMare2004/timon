'use client';

/**
 * What a chat has to do with the voice calls: say which conversation it shows,
 * draw the turns of the call that is with it, and offer the button. The call
 * itself lives elsewhere (`lib/voice/control.ts`) and outlives this page.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  callControl, callControlView, callTurns, isCallOf, onCallControlEvent, subscribeCallControl, type CallInterlocutor,
} from '@/lib/voice/control';
import type { CallTurn } from '@/lib/voice/thread';

/** The conversation of each agent that has no mission yet, for the page that comes back to it. */
const unsent = new Map<string, string>();

/** Whether a call goes on in the conversation this agent has not started in writing. */
export function hasUnsentCall(agent: string): boolean {
  const draftKey = unsent.get(agent);
  return draftKey !== undefined && callControlView().call?.missionId === null && isCallOf(callControlView(), { missionId: null, draftKey });
}

/**
 * Names the conversation on screen while no mission does, and keeps that name
 * once it has one. `renew` when another conversation takes its place. `ready`:
 * a chat without a mission shows a new conversation, not one still opening.
 */
export function useDraftKey(agent: string, missionId: string | null, ready: boolean): { draftKey: string; renew: () => void } {
  const [draftKey, setDraftKey] = useState(() => crypto.randomUUID() as string);
  useLayoutEffect(() => {
    if (missionId !== null) {
      if (unsent.get(agent) === draftKey) unsent.delete(agent);
      return;
    }
    if (!ready || unsent.get(agent) === draftKey) return;
    if (hasUnsentCall(agent)) setDraftKey(unsent.get(agent)!);
    else unsent.set(agent, draftKey);
  }, [agent, missionId, ready, draftKey]);
  const renew = useCallback(() => setDraftKey(crypto.randomUUID()), []);
  return { draftKey, renew };
}

export type ComposerCall = {
  readonly state: 'idle' | 'connecting' | 'live' | 'reconnecting';
  readonly toggle: () => void;
};

export function useChatCall({ who, loaded, onTurns, onDelegated, onSent }: {
  who: CallInterlocutor;
  /** The messages on screen are this conversation's: until then a turn would be drawn above them. */
  loaded: () => boolean;
  onTurns: (turns: readonly CallTurn[]) => void;
  /** These turns are now a message, or announced its answer: their bubbles go. */
  onDelegated: (ids: readonly string[]) => void;
  /** A spoken request reached the mission of this conversation, maybe its first. */
  onSent: (missionId: string) => void;
}): { call: ComposerCall | null; redraw: () => void } {
  const view = useSyncExternalStore(subscribeCallControl, callControlView, callControlView);
  const latest = useRef({ who, loaded, onTurns, onDelegated, onSent });
  latest.current = { who, loaded, onTurns, onDelegated, onSent };
  const drawn = useRef<readonly CallTurn[] | null>(null);

  // The page renders for the words it shows, never because a call is running.
  const draw = useCallback(() => {
    const { who: here, loaded: ready, onTurns: show } = latest.current;
    const turns = callTurns();
    if (turns === drawn.current || !isCallOf(callControlView(), here) || !ready()) return;
    drawn.current = turns;
    if (turns.length > 0) show(turns);
  }, []);
  /** The thread was emptied or replayed: every turn again. */
  const redraw = useCallback(() => { drawn.current = null; draw(); }, [draw]);
  useEffect(() => {
    redraw();
    return subscribeCallControl(draw);
  }, [draw, redraw, who.missionId, who.draftKey]);

  useEffect(() => onCallControlEvent((event) => {
    const now = latest.current;
    if (event.type === 'delegated') now.onDelegated(event.ids);
    else if (now.who.missionId !== null ? now.who.missionId === event.missionId : now.who.draftKey === event.draftKey) now.onSent(event.missionId);
  }), []);

  // The call keeps what this page last knew of the conversation: its mission
  // once a typed message gave it one, the model chosen for the first request.
  useEffect(() => { callControl()?.update(who); });
  useEffect(() => () => { callControl()?.update({ ...latest.current.who, blocked: null }); }, []);

  const toggle = useCallback(() => {
    const { who: here } = latest.current;
    if (isCallOf(callControlView(), here)) callControl()?.stop();
    else callControl()?.start(here);
  }, []);
  const state = isCallOf(view, who) ? view.call!.state : 'idle';
  return { call: view.engine === null ? null : { state, toggle }, redraw };
}
