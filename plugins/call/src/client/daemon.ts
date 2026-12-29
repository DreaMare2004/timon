/**
 * What a call asks of the daemon: its own routes (`src/routes.ts`), and the
 * mission it talks to through the routes the chat uses. A lost answer is `null`,
 * never an exception.
 */
import type { CallInterlocutor, ClientContext, EngineRef, PlaybackReport, VoiceUtterance } from '@timon/system';
import { turnText, type VoiceTurn } from './bridge.js';
import type { WaitingCard } from './form-dialogue.js';
import type { Question } from './form-reader.js';
import type { News } from './news.js';
import type { PageEvent } from './pages.js';

/** Between two reads when the daemon says nothing: the heartbeat of the call, and what a cut stream would miss. */
const BEAT_MS = 5_000;
/** After a failed poll. */
const RETRY_MS = 1_000;
/** Consecutive failed polls before the call is given up. */
const MAX_FAILURES = 5;
/** The spoken turns a voice is given to start from, most recent last. */
const HISTORY_MESSAGES = 20;
const HISTORY_CHARS = 1_500;
/** Events read for them: a turn of an agent is mostly tools. */
const HISTORY_EVENTS = 300;

const mission = (id: string): string => `/api/ui/missions/${encodeURIComponent(id)}`;
const call = (id: string): string => `/api/ui/call/${encodeURIComponent(id)}`;

async function request(url: string, init: RequestInit): Promise<Response | null> {
  try { return await fetch(url, init); } catch { return null; }
}

const post = (url: string, body: unknown, keepalive = false, signal?: AbortSignal): Promise<Response | null> =>
  request(url, {
    method: 'POST', redirect: 'error', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    ...(signal ? { signal } : {}), ...(keepalive ? { keepalive } : {}),
  });

export const bodyOf = async (res: Response): Promise<Record<string, unknown>> => {
  const body: unknown = await res.clone().json().catch(() => null);
  return body !== null && typeof body === 'object' ? body as Record<string, unknown> : {};
};

/** The engine the install already chose, `null` without one; `undefined` when this person may not call, or nobody answers. */
export async function readStatus(): Promise<EngineRef | null | undefined> {
  const res = await request('/api/ui/call/status', { cache: 'no-store' });
  if (!res?.ok) return undefined;
  const { engine } = await bodyOf(res) as { engine?: EngineRef | null };
  return engine ?? null;
}

/** `replace`: the person already agreed on this screen, and a page that died must not hold the next call back. */
export async function openCall({ pluginId, engineId }: EngineRef, missionId: string | null): Promise<string | null> {
  const res = await post('/api/ui/call', { engine: { pluginId, engineId }, replace: true, ...(missionId ? { missionId } : {}) });
  const { callId } = res?.ok ? await bodyOf(res) : {};
  return typeof callId === 'string' ? callId : null;
}

/** Still sent while the page is being closed. A call nobody asks about is ended by the daemon. */
export function closeCall(callId: string): void {
  void request(call(callId), { method: 'DELETE', keepalive: true });
}

export function tellHidden(callId: string, hidden: boolean): void {
  void post(`${call(callId)}/visibility`, { hidden }, true);
}

export function tellConversation(callId: string, missionId: string): void {
  void post(`${call(callId)}/conversation`, { missionId });
}

/** The jobs that settled and were not told yet: once taken, this page says them. `again`: how more on them is introduced later. */
export async function takeNews(callId: string, again: string): Promise<readonly News[]> {
  const res = await post(`${call(callId)}/news`, { again });
  const { news } = res?.ok ? await bodyOf(res) : {};
  return Array.isArray(news) ? news as News[] : [];
}

/** What was just taken could not be said: it waits at the daemon again. `false`: it did not hear of it. */
export async function giveBackNews(callId: string): Promise<boolean> {
  return (await request(`${call(callId)}/news`, { method: 'PUT', keepalive: true }))?.ok ?? false;
}

/** No more of them until the call ends. */
export function muteNews(callId: string): void {
  void request(`${call(callId)}/news`, { method: 'DELETE', keepalive: true });
}

export function tellPlayback(report: PlaybackReport): void {
  void post('/api/ui/call/diagnostics', report, true);
}

/** Names the mission working on a request: its answer is then said even if this page is frozen. */
export async function expectAnswer(
  callId: string, asked: { requestId: string; missionId: string; text: string; fallback: string }, sentAt: number, waiting: () => boolean,
): Promise<'answer' | 'note' | null> {
  // Only the registration is idempotent. Include the wait in the age of the
  // message in case only the second registration reaches the daemon.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    if (!waiting()) return null;
    const body = { ...asked, text: asked.text.slice(0, 20_000), askedMsAgo: Math.max(0, Date.now() - sentAt) };
    const res = await post(`${call(callId)}/requests`, body, true, AbortSignal.timeout(8_000));
    if (res?.status === 204) return 'answer';
    if (res?.status === 200 && (await bodyOf(res)).noted === true) return 'note';
  }
  return null;
}

/** `spoken`: a request of the voice always says it came by voice, the agent then answers in a form that can be read aloud. */
export function sendRequest(missionId: string, input: string, context: string): Promise<Response | null> {
  return post(`${mission(missionId)}/send`, { input: `${input}\n`, voiceContext: context || 'No earlier spoken exchange in this session.' });
}

export function startMission(who: CallInterlocutor, input: string, context: string): Promise<Response | null> {
  return post('/api/ui/missions', { ...who.launch, agent: who.agent, input, voiceContext: context || 'No earlier spoken exchange in this session.' });
}

/** One spoken turn written in the mission. Whether it was, or can never be. */
export async function writeTurn(missionId: string, turn: VoiceTurn, engine: string): Promise<boolean> {
  const res = await post(`${mission(missionId)}/voice-transcript`, {
    role: turn.speaker, text: turnText(turn).slice(0, 4_000), clientId: turn.id, engine: engine.slice(0, 80),
    ...(turn.relay ? { relay: true } : {}),
    ...(turn.startMs !== null ? { startMs: turn.startMs } : {}),
    ...(turn.endMs !== null ? { endMs: turn.endMs } : {}),
  }, true);
  return res !== null;
}

type Row = { id?: unknown; type?: unknown; payload?: unknown };
type Payload = Record<string, unknown>;

async function readEvents(missionId: string, tail: number): Promise<Row[] | null> {
  const res = await request(`${mission(missionId)}?tail=${tail}`, { cache: 'no-store', signal: AbortSignal.timeout(3_000) });
  const { events } = res?.ok ? await bodyOf(res) : {};
  return Array.isArray(events) && events.every((row: unknown) => row !== null && typeof row === 'object') ? events as Row[] : null;
}

function payloadOf({ payload }: Row): Payload {
  let value: unknown = payload;
  if (typeof payload === 'string') { try { value = JSON.parse(payload); } catch { return {}; } }
  return value !== null && typeof value === 'object' ? value as Payload : {};
}

function wordsOf(payload: Payload): string {
  const content = (payload.message as { content?: unknown } | undefined)?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return (content as Array<{ type?: unknown; text?: unknown }>).filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string).join('\n');
}

/** What the person asked, without the spoken context added to it for the agent. */
const askedIn = (payload: Payload): string => wordsOf(payload).split('\n\n<voice_conversation>', 1)[0]!;

export type History = readonly { role: 'user' | 'assistant'; text: string }[];

/** The last messages of the conversation: the person's, the agent's, and what was already said aloud. */
export async function readHistory(missionId: string): Promise<History> {
  const history: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  for (const row of await readEvents(missionId, HISTORY_EVENTS) ?? []) {
    const payload = payloadOf(row);
    // A sub-agent's words, and a turn another agent posted, are not this conversation's.
    if (payload.parent_tool_use_id || (row.type === 'user' && payload.origin)) continue;
    const spoken = row.type === 'voice_transcript' && payload.relay !== true && typeof payload.text === 'string' ? payload.text : null;
    if (spoken === null && row.type !== 'user' && row.type !== 'assistant') continue;
    const text = (spoken ?? (row.type === 'user' ? askedIn(payload) : wordsOf(payload))).replace(/\s+/g, ' ').trim().slice(0, HISTORY_CHARS);
    if (text) history.push({ role: row.type === 'user' || payload.role === 'user' ? 'user' : 'assistant', text });
  }
  return history.slice(-HISTORY_MESSAGES);
}

/** A missing baseline cannot rule out a previous identical request. */
export async function lastEventId(missionId: string): Promise<number | null> {
  const rows = await readEvents(missionId, 1);
  if (!rows) return null;
  if (!rows.length) return 0;
  const id = rows.at(-1)?.id;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** The mission and the browser need not agree on the time. */
export async function holdsMessage(missionId: string, input: string, after: number): Promise<boolean | null> {
  const rows = await readEvents(missionId, 50);
  if (!rows) return null;
  return rows.some((row) => {
    if (row.type !== 'user' || typeof row.id !== 'number' || row.id <= after) return false;
    const payload = payloadOf(row);
    if (payload.origin || payload.parent_tool_use_id) return false;
    // The spoken context can itself quote the request.
    return askedIn(payload).trim() === input.trim();
  });
}

/** What the agent waits on right now, oldest first; `null` when it could not be read. */
export async function readCards(missionId: string): Promise<WaitingCard[] | null> {
  const res = await request(`/api/ui/permissions?mission_id=${encodeURIComponent(missionId)}`, { cache: 'no-store', signal: AbortSignal.timeout(8_000) });
  const { pending } = res?.ok ? await bodyOf(res) : {};
  if (!Array.isArray(pending)) return null;
  return (pending as Array<Record<string, unknown>>)
    .filter((card) => typeof card?.id === 'string' && card.mission_id === missionId)
    .sort((a, b) => Number(a.created_at) - Number(b.created_at))
    .map((card) => {
      const form = card.tool_name === 'ask_user' || card.tool_name === 'AskUserQuestion';
      const input = (card.input ?? {}) as { questions?: unknown; form?: unknown };
      const questions = Array.isArray(input.questions) ? input.questions as Question[] : [];
      // The plan of a job is a form of its own, with menus: it is filled in on screen.
      const read = form && !input.form && questions.length > 0 && questions.every((one) => typeof one?.question === 'string');
      return { id: card.id as string, missionId, form, questions: read ? questions : null, message: typeof card.form_message === 'string' ? card.form_message : '' };
    });
}

/** The decision on a page's card, by the route its button uses. `gone`: it was already decided. */
export async function settlePage(id: string, decision: 'applied' | 'dismissed'): Promise<'done' | 'gone' | 'failed'> {
  const res = await post(`/api/ui/layout/proposals/${encodeURIComponent(id)}/resolve`, { decision, origin: 'voice' }, false, AbortSignal.timeout(8_000));
  if (res?.ok) return 'done';
  return res?.status === 409 && (await bodyOf(res)).error === 'already_decided' ? 'gone' : 'failed';
}

export type CallEvent = { seq: number } & (
  | { type: 'utterance'; utterance: VoiceUtterance; said: boolean }
  | { type: 'cards'; screen: boolean }
  | { type: 'news' }
  | ({ type: 'page' } & PageEvent)
);
export type CallEnd = 'hung-up' | 'replaced' | 'expired' | 'stopped' | 'unreachable';

/** `ctx.realtime`: the word of the daemon, on the stream every page of Timon already holds. */
export type Realtime = Pick<ClientContext['realtime'], 'subscribe'>;

/**
 * When to read the events of a call again: the daemon said there are some, or
 * `ms` went by. No request waits for them: a browser opens six connections to
 * Timon for all its tabs, and with those of the call no other page opened.
 */
function createBell(realtime: Realtime, callId: string, signal: AbortSignal) {
  let rung = false;
  let wake = () => {};
  const ring = () => { rung = true; wake(); };
  const off = realtime.subscribe('changed', (payload) => { if ((payload as { callId?: unknown } | null)?.callId === callId) ring(); });
  const stop = () => { off(); ring(); };
  signal.addEventListener('abort', stop, { once: true });
  return {
    /** Before a read: what rings during it asks for another. */
    reset() { rung = false; },
    async wait(ms: number): Promise<void> {
      if (rung) return;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ms);
        wake = () => { clearTimeout(timer); resolve(); };
      });
    },
    off() { off(); signal.removeEventListener('abort', stop); },
  };
}

/** Asks what happened until the call ends or `signal` aborts. Also its heartbeat. */
export async function watchCall(
  realtime: Realtime, callId: string, handlers: { event(event: CallEvent): void; ended(reason: CallEnd): void }, signal: AbortSignal, retryMs = RETRY_MS,
): Promise<void> {
  let after = 0;
  let failures = 0;
  const bell = createBell(realtime, callId, signal);
  try {
    while (!signal.aborted) {
      bell.reset();
      const res = await request(`${call(callId)}/events?after=${after}`, { cache: 'no-store', signal });
      const body = res?.ok ? await bodyOf(res) as { events?: CallEvent[]; ended?: CallEnd | null } : null;
      if (signal.aborted) return;
      if (!body) {
        // Gone for good: asking again would not bring it back. It ended while this page slept.
        if (res && [401, 403, 404].includes(res.status)) { handlers.ended('expired'); return; }
        failures += 1;
        if (failures >= MAX_FAILURES) { handlers.ended('unreachable'); return; }
        await bell.wait(retryMs);
        continue;
      }
      failures = 0;
      for (const event of body.events ?? []) {
        after = Math.max(after, event.seq);
        handlers.event(event);
      }
      if (body.ended) { handlers.ended(body.ended); return; }
      await bell.wait(BEAT_MS);
    }
  } finally {
    bell.off();
  }
}
