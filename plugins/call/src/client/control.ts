/** The calls of this window, as the chat knows them (`registerCallControl`): a button, the turns of a thread, one call at a time. */
import {
  callHost, consentRequest, currentAccount, hangUpCall, openSettingsFromAnywhere, toast,
  type CallControl, type CallControlEvent, type CallControlView, type CallInterlocutor, type CallTurn,
} from '@timon/system';
import type { Realtime } from './daemon.js';
import { followEngine } from './engine.js';
import { createSession, type Session } from './session.js';
import { t } from './strings.js';
import type { Thread } from './thread.js';
import { threadTurns } from './turns.js';

const NONE: readonly CallTurn[] = [];

export function createCallControl(realtime: Realtime): { control: CallControl; choiceChanged(): void; dispose(): void } {
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(event: CallControlEvent) => void>();
  let current: Session | null = null;
  /** The thread of the last call, while it still has turns to write. */
  let last: Thread | null = null;
  let view: CallControlView = { engine: null, call: null };
  let turns: readonly CallTurn[] = NONE;

  const publish = () => { for (const listener of [...listeners]) listener(); };
  const viewChanged = () => {
    const state = current?.state() ?? null;
    const who = current?.thread.who();
    view = {
      engine: engine.current()?.label ?? null,
      call: state && who ? { state, missionId: who.missionId, draftKey: who.draftKey } : null,
    };
    publish();
  };
  const turnsChanged = () => {
    turns = current ? threadTurns(current.turns()) : NONE;
    publish();
  };
  const engine = followEngine(() => viewChanged());

  const start = (who: CallInterlocutor) => {
    if (current?.thread.is(who)) return;
    const chosen = engine.current();
    if (!chosen) { toast.error(t('noEngine')); return; }
    const user = currentAccount();
    // A refusal is kept, and the card is not shown again: say where it is undone.
    if (user && consentRequest(user, 'voice', chosen)?.decision === 'refused') {
      toast.error(t('refused', { engine: chosen.label }), {
        action: { label: t('openSettings'), onClick: () => { openSettingsFromAnywhere({ category: 'interface', tab: 'voice' }); } },
      });
      return;
    }
    const mine: Session = createSession(chosen, who, {
      viewChanged: () => { if (current === mine) viewChanged(); },
      turnsChanged: () => { if (current === mine) turnsChanged(); },
      event: (event) => { for (const listener of [...eventListeners]) listener(event); },
      failed: (message) => { toast.error(message); },
      told: (message) => { toast.info(message); },
      restart: start,
      over() {
        if (current !== mine) return;
        last = mine.thread;
        current = null;
        turns = NONE;
        viewChanged();
      },
    }, realtime);
    const take = () => { if (mine.state()) { current = mine; turnsChanged(); viewChanged(); } };
    // Another call goes on until the person agreed to end it.
    if (!current) take();
    void mine.open();
    if (current !== mine) waitForTurn(mine, take);
  };
  /** The core ends the other call, once the person agreed, just before this one begins. */
  const waitForTurn = (mine: Session, take: () => void) => {
    const off = subscribe(() => {
      if (!mine.state()) off();
      else if (!current) { off(); take(); }
    });
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };

  return {
    control: {
      view: () => view,
      turns: () => turns,
      subscribe,
      onEvent(listener) {
        eventListeners.add(listener);
        return () => { eventListeners.delete(listener); };
      },
      start,
      stop() {
        // Nothing to explain: the person ended it.
        if (callHost.current()) hangUpCall();
        else current?.cancel();
      },
      update(who) {
        if (current?.thread.is(who)) current.learn(who);
        else if (last?.is(who)) last.learn(who);
      },
    },
    choiceChanged: () => engine.reread(),
    dispose() {
      engine.dispose();
      if (callHost.current()) hangUpCall();
      current?.cancel();
      listeners.clear();
      eventListeners.clear();
    },
  };
}
