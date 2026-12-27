/**
 * The conversation of a call: who it is with, and its spoken turns written into
 * the mission. A thread opened by voice has no mission before its first
 * request: its turns wait for it, the call being over or not.
 */
import type { CallInterlocutor } from '@timon/system';
import { turnText, type VoiceTurn } from './bridge.js';
import { writeTurn } from './daemon.js';

const RETRY_MS = 2_000;

export type Thread = {
  who(): CallInterlocutor;
  /** The turns not written yet. */
  waiting(): readonly VoiceTurn[];
  /** Once they are, or after `withinMs`: what comes next in the mission goes after them. */
  settled(withinMs: number): Promise<void>;
  write(turns: readonly VoiceTurn[]): void;
  /** Whether that conversation is this one. */
  is(who: CallInterlocutor): boolean;
  /** What the page now knows of it. `true` when it was just given its mission. */
  learn(who: CallInterlocutor): boolean;
  bind(missionId: string): void;
};

/** `changed`: a waiting turn was written, or is to be. */
export function createThread(start: CallInterlocutor, engine: string, changed: () => void): Thread {
  let who = start;
  let queue: VoiceTurn[] = [];
  let busy = false;
  let flushing = Promise.resolve();

  const flush = () => { if (!busy) flushing = run(); };
  async function run(): Promise<void> {
    busy = true;
    try {
      while (who.missionId && queue.length > 0) {
        const turn = queue[0]!;
        if (!await writeTurn(who.missionId, turn, engine)) {
          await new Promise((resolve) => { setTimeout(resolve, RETRY_MS); });
          // Losing one line beats blocking the rest: its bubble stays on screen.
          await writeTurn(who.missionId, turn, engine);
        }
        queue = queue.filter((other) => other !== turn);
        changed();
      }
    } finally {
      busy = false;
    }
  }

  return {
    who: () => who,
    waiting: () => queue,
    settled: (withinMs) => Promise.race([flushing, new Promise<void>((resolve) => { setTimeout(resolve, withinMs); })]),
    write(turns) {
      const said = turns.filter((turn) => !!turnText(turn));
      if (said.length === 0) return;
      queue = [...queue, ...said];
      flush();
    },
    is: (other) => (who.missionId && other.missionId ? who.missionId === other.missionId : who.draftKey === other.draftKey),
    learn(next) {
      const { missionId, draftKey } = who;
      who = { ...next, missionId: missionId ?? next.missionId, draftKey };
      const given = missionId === null && who.missionId !== null;
      if (given) flush();
      return given;
    },
    bind(missionId) {
      // What the page put before the first message went with it.
      who = { ...who, missionId, prefix: '' };
      flush();
    },
  };
}
