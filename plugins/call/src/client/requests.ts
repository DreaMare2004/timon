/**
 * What was asked by voice, sent to the mission one at a time and in order. A
 * request outlives the call: hung up while the agent is still busy, it is sent
 * all the same. It is never turned into a second mission behind the person's
 * back, and words that could not be sent stay visible.
 */
import { apiErrorMessage } from '@timon/system';
import type { VoiceTurn } from './bridge.js';
import { bodyOf, holdsMessage, lastEventId, sendRequest, startMission } from './daemon.js';
import { t } from './strings.js';
import type { Thread } from './thread.js';

/** Requests waiting to be sent, at most: past this the person is told to wait. */
const MAX_WAITING = 5;
/** A journal that answers slowly does not hold a request longer. */
const WRITTEN_MS = 1_500;
/** The conversation is still loading. */
const LOADING_MS = 20_000;
/** The agent is in the middle of a turn that takes no message. */
const BUSY_RETRY_MS = 2_000;
const BUSY_MS = 30 * 60_000;
/** A mission found without its process: it is being replaced. */
const REPLACED_MS = 1_500;

export type Asked = {
  readonly id: string;
  readonly text: string;
  readonly context: string;
  /** Turns folded into the request. */
  readonly consumed: readonly VoiceTurn[];
};

export type RequestsHost = {
  /** The words of these turns become a message: their bubbles go. */
  delegated(ids: readonly string[]): void;
  /** The mission holds the message. */
  sent(asked: Asked, missionId: string, sentAt: number): void;
  /** It could not be sent. `why` is for the person. */
  failed(asked: Asked, why: string): void;
  /** The agent takes no message right now: it is tried again until it does. Told once. */
  delayed(asked: Asked): void;
  /** Which words are shown while they wait changed. */
  changed(): void;
};

const pause = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

export function createRequests(thread: Thread, host: RequestsHost) {
  type Item = Asked & { shown: boolean };
  let queue: Item[] = [];
  let busy = false;

  const show = (item: Item, shown: boolean) => {
    if (item.shown === shown) return;
    item.shown = shown;
    host.changed();
  };

  /** The mission that took it, or why none did. */
  async function send(item: Item): Promise<{ missionId: string; at: number } | { why: string }> {
    const loading = Date.now();
    while (thread.who().blocked === 'loading' && Date.now() - loading < LOADING_MS) await pause(100);
    const { blocked } = thread.who();
    if (blocked) return { why: t(blocked === 'loading' ? 'stillLoading' : 'notLoaded') };

    const giveUpAt = Date.now() + BUSY_MS;
    let waitedForReplacement = false;
    let told = false;
    for (;;) {
      const who = thread.who();
      const { missionId } = who;
      const input = who.prefix ? `${who.prefix}\n\n${item.text}` : item.text;
      // What was said before it is written before it.
      if (missionId) await thread.settled(WRITTEN_MS);
      const before = missionId ? await lastEventId(missionId) : null;
      // Taken off the thread before its message comes back in it, or both would show.
      host.delegated(item.consumed.map((turn) => turn.id));
      show(item, false);
      const at = Date.now();
      const res = missionId ? await sendRequest(missionId, input, item.context) : await startMission(who, input, item.context);
      if (res?.ok) {
        const started = missionId ?? (await bodyOf(res)).mission_id;
        return typeof started === 'string' && started ? { missionId: started, at } : { why: t('sendUnconfirmed') };
      }
      if (!res || res.status >= 500 || res.status === 408) {
        // Even a successful read without the message cannot prove the agent
        // did not get it. Only a definite refusal below allows another POST.
        if (missionId && before !== null) {
          await pause(WRITTEN_MS);
          if (await holdsMessage(missionId, input, before)) return { missionId, at };
        }
        return { why: t('sendUnconfirmed') };
      }
      show(item, true);
      const body = await bodyOf(res);
      if (missionId && res.status === 409 && body.code === 'turn_in_progress' && Date.now() < giveUpAt) {
        if (!told) { told = true; host.delayed(item); }
        await pause(BUSY_RETRY_MS);
        continue;
      }
      if (missionId && res.status === 404 && body.code === 'mission_not_running' && !waitedForReplacement) {
        waitedForReplacement = true;
        await pause(REPLACED_MS);
        continue;
      }
      return { why: apiErrorMessage(body, { status: res.status }) };
    }
  }

  async function drain(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      while (queue.length > 0) {
        const item = queue[0]!;
        const result = await send(item).catch(() => ({ why: t('requestFailed') }));
        queue = queue.slice(1);
        if ('why' in result) {
          host.failed(item, result.why);
          continue;
        }
        if (thread.who().missionId !== result.missionId) thread.bind(result.missionId);
        host.sent(item, result.missionId, result.at);
      }
    } finally {
      busy = false;
    }
  }

  return {
    /** The turns of the requests not sent yet, for the thread to keep showing them. */
    waiting: (): readonly VoiceTurn[] => queue.filter((item) => item.shown).flatMap((item) => item.consumed),
    /** `false`: too many already wait. */
    add(asked: Asked): boolean {
      if (queue.length >= MAX_WAITING) return false;
      queue = [...queue, { ...asked, shown: true }];
      void drain();
      // Sent at once, there is nothing to show.
      host.changed();
      return true;
    },
  };
}
