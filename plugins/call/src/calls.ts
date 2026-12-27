/**
 * The calls in progress, one per person: which engine carries each, what was
 * asked of the agent during it, and what the agent wrote since. The engine only
 * listens and speaks. An answer goes to its daemon half first, which works with
 * the page frozen, and to the page when that half did not say it.
 */
import { randomUUID } from 'node:crypto';
import { cutLines, lastEvent, turnAnswer, writtenSince, type EventRow } from './answer.js';
import { callInProgress, callNotFound } from './errors.js';
import { createNews, type CallNews, type JobSettled, type News } from './news.js';
import type { Timon } from './timon.js';

type Voice = Timon['voice'];
type Utterance = Parameters<Voice['answer']>[1];
type PageHandler = Parameters<Voice['onPage']>[0];
type Page = Parameters<PageHandler>[2];

export type CallLimits = {
  /** A call whose page stopped polling for this long is ended. */
  idleMs: number;
  /** The same for a page that said it went to the background: a phone slows or freezes it. */
  hiddenIdleMs: number;
  sweepMs: number;
  /** How long an ended call still tells its page why. */
  retainMs: number;
};

const DEFAULT_LIMITS: CallLimits = {
  idleMs: 45_000,
  hiddenIdleMs: 10 * 60_000,
  sweepMs: 5_000,
  retainMs: 60_000,
};

/** Requests waiting for their answer, per call, at most. */
const MAX_PENDING = 20;
/** The message of a request is not older than this before it was asked. */
const ASKED_SLACK_MS = 5_000;

/** A mission as the person of the call may read it: asked again each time, access may be withdrawn meanwhile. */
export type Conversation = {
  missionId: string;
  /** Whose mission it is: someone may talk about another person's work, its news are not theirs. */
  ownerId: string | null;
  events: () => readonly EventRow[] | null;
};

export type Asked = {
  conversation: Conversation;
  text: string;
  /** Said when the agent wrote nothing, in the page's language. */
  fallback: string;
  askedAt: number;
};

export type StartCall = {
  engine: { pluginId: string; engineId: string };
  /** Told, as notes, what its agent writes without being asked by voice. */
  conversation?: Conversation;
  /** Ends the person's call in progress instead of refusing the new one. */
  replace?: boolean;
};

export type CallEndReason = 'hung-up' | 'replaced' | 'expired' | 'stopped';
type Happened =
  /** `said: false`: the engine's daemon half did not say it, the page does. */
  | { type: 'utterance'; utterance: Utterance; said: boolean }
  /** What the agent waits on changed: the page reads it with the person's own rights. `screen`: a card outside that list appeared. */
  | { type: 'cards'; screen: boolean }
  /** A job settled: the page takes the news once nobody speaks. */
  | { type: 'news' }
  /** Go to a page of Timon. `ask`: the card to follow once the person said yes; `null`, they already asked for it. */
  | { type: 'page'; ask: string | null; path: string; params: Record<string, string> };
export type CallEvent = { seq: number } & Happened;
export type CallPoll = { events: CallEvent[]; ended: CallEndReason | null };

type Call = {
  id: string;
  userId: string;
  ended: CallEndReason | null;
  events: CallEvent[];
  pending: Map<string, Asked>;
  /** Requests whose answer went to the engine: the page says the ones it did not take. */
  answered: Map<string, 'answer' | 'note'>;
  /** Result events already covered by a note before the page registered the request. */
  noted: Set<number>;
  conversation: Conversation | null;
  /** Last event of that mission the voice knows of. */
  heard: number;
  news: CallNews;
  notes: number;
  /** A page the agent thought of: asked once its turn is over, after what it wrote. */
  page: Page | null;
  /** The last thing given to the voice: settles once it was said. */
  told: Promise<unknown>;
  hidden: boolean;
  lastSeen: number;
};

export type Calls = ReturnType<typeof createCalls>;

export type CallsDeps = {
  voice: Voice;
  /** This call has something new for its page, which comes and reads it (`poll`). */
  changed(userId: string, callId: string): void;
  /** Said to every page of the person when a call begins or ends, and again every `sweepMs` while it is on. */
  live(userId: string, live: boolean): void;
  limits?: Partial<CallLimits>;
};

export function createCalls(deps: CallsDeps) {
  const limits: CallLimits = { ...DEFAULT_LIMITS, ...deps.limits };
  const calls = new Map<string, Call>();
  const byUser = new Map<string, Call>();

  /** Ends a call once, whoever asks first. */
  function end(call: Call, reason: CallEndReason): void {
    if (call.ended) return;
    call.ended = reason;
    // Nobody hung up: the log says which side let go of it, and since when its page was silent.
    if (reason !== 'hung-up') console.warn(`[call] a call ended (${reason}), last heard of ${Date.now() - call.lastSeen} ms ago`);
    if (byUser.get(call.userId) === call) byUser.delete(call.userId);
    call.pending.clear();
    deps.voice.end(call.id);
    deps.changed(call.userId, call.id);
    deps.live(call.userId, false);
    setTimeout(() => calls.delete(call.id), limits.retainMs).unref();
  }

  /** One call per person, on every window and device of theirs. */
  function start(request: unknown, userId: string, input: StartCall): string {
    const previous = byUser.get(userId);
    if (previous && !input.replace) throw callInProgress();
    const id = randomUUID();
    if (previous) end(previous, 'replaced');
    if (!deps.voice.begin(request, id, input.engine.pluginId, input.engine.engineId)) throw new Error('the call could not begin');
    const call: Call = {
      id, userId, ended: null, events: [], pending: new Map(), answered: new Map(), noted: new Set(), conversation: null, heard: 0,
      news: createNews(), notes: 0, page: null, told: Promise.resolve(), hidden: false, lastSeen: Date.now(),
    };
    if (input.conversation) follow(call, input.conversation);
    calls.set(id, call);
    byUser.set(userId, call);
    deps.live(userId, true);
    return id;
  }

  function follow(call: Call, conversation: Conversation): void {
    if (call.conversation?.missionId !== conversation.missionId) moveTo(call, conversation, lastEvent(conversation.events()));
    call.conversation = conversation;
  }

  function moveTo(call: Call, conversation: Conversation, heardUntil: number): void {
    if (call.conversation) call.news.clear();
    call.page = null;
    call.conversation = conversation;
    call.heard = heardUntil;
  }

  /**
   * The thread of the call became a mission without a spoken request: a message
   * was typed in it. Nothing it holds was heard, a turn already over included.
   */
  function join(userId: string, callId: string, conversation: Conversation): void {
    const call = liveCall(userId, callId);
    if (call.conversation?.missionId === conversation.missionId) return;
    moveTo(call, conversation, 0);
    if (conversation.events()?.some((event) => event.type === 'result')) note(call, conversation);
  }

  /** The call, for its owner alone: another person's looks like none. */
  function owned(userId: string, callId: string): Call {
    const call = calls.get(callId);
    if (!call || call.userId !== userId) throw callNotFound();
    return call;
  }

  function liveCall(userId: string, callId: string): Call {
    const call = owned(userId, callId);
    if (call.ended) throw callNotFound();
    return call;
  }

  /** Whether the engine said it. The page is told either way, once that is known. */
  function tell(call: Call, utterance: Utterance): Promise<boolean> {
    const told = deps.voice.answer(call.id, utterance).then((said) => {
      if (!call.ended) push(call, { type: 'utterance', utterance, said });
      return said;
    });
    call.told = told;
    return told;
  }

  function push(call: Call, event: Happened): void {
    call.events.push({ seq: call.events.length + 1, ...event });
    deps.changed(call.userId, call.id);
  }

  /** The agent of `missionId` waits on something new, or no longer does. */
  function cardsChanged(missionId: string, screen: boolean): void {
    for (const call of byUser.values()) {
      if (call.conversation?.missionId === missionId && call.conversation.events() !== null) push(call, { type: 'cards', screen });
    }
  }

  function deliver(call: Call, requestId: string, asked: Asked, lines: readonly string[]): void {
    call.pending.delete(requestId);
    call.answered.set(requestId, 'answer');
    call.news.answered(lines, asked.conversation.events() ?? []);
    void tell(call, { id: requestId, kind: 'answer', text: lines.join(' ') || asked.fallback }).then((said) => {
      if (said) console.info(`[call] answer sent to the voice by the daemon (page ${call.hidden ? 'hidden' : 'visible'})`);
    });
  }

  function read(asked: Asked): ReturnType<typeof turnAnswer> {
    const events = asked.conversation.events();
    return events && turnAnswer(events, asked.text, asked.askedAt - ASKED_SLACK_MS);
  }

  /** The page names the mission working on a request: its answer goes to the voice at the end of the turn. */
  function expect(userId: string, callId: string, requestId: string, asked: Asked): 'answer' | 'note' {
    const call = liveCall(userId, callId);
    // The page can lose the acknowledgement and register again, even after
    // another request. Keep the original mission, time and place in the queue.
    const previous = call.answered.get(requestId);
    if (previous) return previous;
    if (call.pending.has(requestId)) return 'answer';
    const answer = read(asked);
    if (answer?.over && call.noted.has(answer.last)) {
      call.answered.set(requestId, 'note');
      return 'note';
    }
    follow(call, asked.conversation);
    if (call.pending.size >= MAX_PENDING) {
      call.pending.delete(call.pending.keys().next().value!);
    }
    call.pending.set(requestId, asked);
    // A turn already over when the page names it: no end of turn is coming.
    if (answer?.over) {
      heard(call, asked, answer.last);
      deliver(call, requestId, asked, answer.lines);
    }
    return 'answer';
  }

  function heard(call: Call, asked: Asked, last: number): void {
    if (call.conversation?.missionId === asked.conversation.missionId) call.heard = Math.max(call.heard, last);
  }

  /**
   * A turn of `missionId` ended: it answers the oldest request it holds, else it
   * is a note. Requests that joined that same turn have the same answer, said
   * once: left waiting, no later turn would ever answer them.
   */
  function turnEnded(missionId: string): void {
    for (const call of [...byUser.values()]) {
      const waiting = [...call.pending].filter(([, asked]) => asked.conversation.missionId === missionId);
      let last: number | null = null;
      for (const [requestId, asked] of waiting) {
        const answer = read(asked);
        if (!answer) continue;
        if (last === null) {
          last = answer.last;
          heard(call, asked, last);
          deliver(call, requestId, asked, answer.lines);
        } else if (answer.over && answer.last === last) {
          call.pending.delete(requestId);
          call.answered.set(requestId, 'answer');
          push(call, { type: 'utterance', utterance: { id: requestId, kind: 'answer', text: answer.lines.join(' ') || asked.fallback }, said: true });
        }
      }
      // While a request waits, a turn that ends may be the start of its answer.
      if (waiting.length === 0 && call.conversation?.missionId === missionId) note(call, call.conversation);
      if (call.conversation?.missionId === missionId) askPage(call);
    }
  }

  /**
   * The agent of `missionId` sends its user to a page they may open. It opens at
   * once when they are waiting for an answer to something they said, unless the
   * agent says the idea is its own. Anything else is asked first.
   */
  const page: PageHandler = (userId, missionId, target, suggested) => {
    const call = byUser.get(userId);
    if (!call || call.conversation?.missionId !== missionId) return null;
    const requested = [...call.pending.values()].some((asked) => asked.conversation.missionId === missionId);
    if (suggested || !requested) {
      call.page = target;
      return 'asked';
    }
    call.page = null;
    push(call, { type: 'page', ask: null, path: target.path, params: target.params });
    return 'opened';
  };

  function askPage(call: Call): void {
    const target = call.page;
    if (!target) return;
    call.page = null;
    void call.told.catch(() => {}).then(() => {
      if (!call.ended) push(call, { type: 'page', ask: target.id, path: target.path, params: target.params });
    });
  }

  /** What the agent wrote without a spoken request: a typed message, a routine, a wake-up. */
  function note(call: Call, conversation: Conversation): void {
    const events = conversation.events();
    if (!events) return;
    const written = writtenSince(events, call.heard);
    const rows = events.filter((row) => row.id > call.heard);
    call.heard = lastEvent(events);
    const lines = cutLines(call.news.remainder(written, rows));
    if (lines.length === 0) return;
    for (const row of rows) if (row.type === 'result') call.noted.add(row.id);
    call.news.answered(lines, rows);
    void tell(call, { id: `note-${call.notes += 1}`, kind: 'note', text: lines.join(' ') });
  }

  /** A job a conversation started settled. Only a call in progress about it, by the person it belongs to, has news. */
  function jobSettled(job: JobSettled): void {
    for (const call of [...byUser.values()]) {
      const { conversation } = call;
      if (conversation?.missionId !== job.missionId || conversation.ownerId !== call.userId) continue;
      // Access may have been withdrawn since the call opened.
      if (!conversation.events() || !call.news.hear(job)) continue;
      push(call, { type: 'news' });
    }
  }

  /** What to say at the silence the page hears. `again`: how it presents more on a job already announced. */
  function takeNews(userId: string, callId: string, again: string): News[] {
    return liveCall(userId, callId).news.take(again);
  }

  /** What the page just took and could not say. */
  function giveBackNews(userId: string, callId: string): void {
    liveCall(userId, callId).news.giveBack();
  }

  function muteNews(userId: string, callId: string): void {
    liveCall(userId, callId).news.mute();
  }

  /**
   * What happened since `after`, answered at once: a browser opens six
   * connections to Timon for all its tabs, and one held here for the length of a
   * call is one less for the pages. Also the heartbeat.
   */
  function poll(userId: string, callId: string, after: number): CallPoll {
    const call = owned(userId, callId);
    call.lastSeen = Date.now();
    return { events: call.events.filter((event) => event.seq > after), ended: call.ended };
  }

  /** The page says it leaves the screen, or comes back. */
  function setHidden(userId: string, callId: string, hidden: boolean): void {
    const call = liveCall(userId, callId);
    call.hidden = hidden;
    call.lastSeen = Date.now();
  }

  function stop(userId: string, callId: string): void {
    end(owned(userId, callId), 'hung-up');
  }

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const call of [...byUser.values()]) {
      if (now - call.lastSeen > (call.hidden ? limits.hiddenIdleMs : limits.idleMs)) end(call, 'expired');
      // Repeated: a page opened since then has not heard it, and one that stops hearing it knows the call is over.
      else deps.live(call.userId, true);
    }
  }, limits.sweepMs);
  sweep.unref();

  function dispose(): void {
    clearInterval(sweep);
    for (const call of [...byUser.values()]) end(call, 'stopped');
  }

  return { start, join, expect, turnEnded, page, cardsChanged, jobSettled, takeNews, giveBackNews, muteNews, poll, setHidden, stop, dispose };
}
