import { closeSync } from 'node:fs';
import { buffer } from 'node:stream/consumers';
import { isStoredMediaFile, mediaStream, openGeneratedMedia } from '../chat-media.js';
import { extraCardsNotice, MAX_REPLY_CARDS } from './integration-cards.js';
import { MAX_INBOUND_ATTACHMENTS, MAX_INBOUND_ATTACHMENT_BYTES } from './integration-inbound.js';

/** Same turn-result contract as app channels, kept local because each ships independently. */
export type MissionReplySource = {
  status: string;
  /** Those of the turn being answered, when the mission holds several. */
  events: { type: string; payload: unknown }[];
  /** A question or a permission request holds the turn. */
  waiting?: boolean;
};
export type TurnResult = {
  text: string;
  status: 'done' | 'failed';
  /** `text` stands for an answer the agent did not write. */
  empty: boolean;
};

function lastWords(events: MissionReplySource['events']): string | undefined {
  for (const event of [...events].reverse()) {
    if (event.type !== 'assistant') continue;
    const payload = event.payload as { text?: unknown; message?: { content?: unknown } } | null;
    const content = payload?.message?.content;
    const text = Array.isArray(content) ? content.filter((block) => block?.type === 'text' && typeof block.text === 'string').map((block) => block.text).join('\n')
      : typeof content === 'string' ? content : typeof payload?.text === 'string' ? payload.text : '';
    if (text.trim()) return text.trim();
  }
  return undefined;
}

/** What the agent wrote last in a turn that goes on. */
export function turnSoFar(mission: MissionReplySource): string | null { return lastWords(mission.events) ?? null; }

export function turnResult(mission: MissionReplySource): TurnResult | undefined {
  const resultIndex = mission.events.findIndex((event) => event.type === 'result');
  const terminal = !['running', 'pending', 'waiting'].includes(mission.status);
  if (resultIndex < 0 && !terminal) return;
  const events = resultIndex < 0 ? mission.events : mission.events.slice(0, resultIndex + 1);
  const result = resultIndex < 0 ? undefined : mission.events[resultIndex]!.payload as { result?: unknown; is_error?: boolean } | null;
  // A result settles the turn, whatever became of the mission since.
  const failed = resultIndex < 0 ? ['failed', 'terminated', 'cancelled'].includes(mission.status) : result?.is_error === true;
  const status = failed ? 'failed' : 'done';
  const text = typeof result?.result === 'string' && result.result.trim() ? result.result.trim() : lastWords(events);
  if (text) return { text, status, empty: false };
  return result?.is_error || ['failed', 'terminated', 'cancelled'].includes(mission.status)
    ? { text: '(mission failed or stopped — no text output)', status: 'failed', empty: true }
    : { text: '(turn completed — no text output)', status, empty: true };
}

export function completedReply(mission: MissionReplySource): string | undefined { return turnResult(mission)?.text; }

/**
 * What follows the text of an answer: host-only progress, independent of the
 * transport's text checkpoint. `cards`: ids of the documents still to send.
 * `notes`: what the person is told in place of a card, after everything else.
 */
export type ReplyFiles = {
  pending: string[]; remaining: number; missed: boolean; textDone: boolean;
  cards?: { id: string; title: string }[]; notes?: string[];
};
export const FILE_NOTICE = 'At least one file stayed in Timon because delivery could not be confirmed.';

/** `cards`: the transport sends them. Without it they are not looked at. */
export function replyFiles(events: MissionReplySource['events'], options: { cards?: boolean } = {}): ReplyFiles | null {
  const pending: string[] = [];
  const cards = new Map<string, string>();
  let missed = false;
  let extra = 0;
  for (const { type, payload } of events) {
    if (type === 'result') break;
    if (type === 'media') {
      const file = (payload as { file?: unknown } | null)?.file;
      if (!isStoredMediaFile(file) || pending.length >= MAX_INBOUND_ATTACHMENTS) missed = true;
      else pending.push(file);
    } else if (type === 'ui_document' && options.cards) {
      const { id, title, origin } = (payload ?? {}) as { id?: unknown; title?: unknown; origin?: { kind?: unknown } };
      // Only what the agent showed: a plugin's own document has its own screen.
      if (typeof id !== 'string' || origin?.kind !== 'agent' || cards.has(id)) continue;
      if (cards.size >= MAX_REPLY_CARDS) extra += 1;
      else cards.set(id, typeof title === 'string' ? title : '');
    }
  }
  if (!pending.length && !missed && !cards.size) return null;
  return {
    pending, remaining: MAX_INBOUND_ATTACHMENT_BYTES, missed, textDone: false,
    ...(cards.size ? { cards: [...cards].map(([id, title]) => ({ id, title })) } : {}),
    ...(extra ? { notes: [extraCardsNotice(extra)] } : {}),
  };
}

/** True once nothing of an answer is left to send. */
export const replyOver = (files: ReplyFiles): boolean => !files.pending.length && !files.cards?.length && !files.missed && !files.notes?.length;
/** What is said after the files and the cards: those that stayed in Timon. */
export const replyNotice = (files: ReplyFiles): string => [...(files.missed ? [FILE_NOTICE] : []), ...(files.notes ?? [])].join('\n\n');

/** Read the chat's own descriptor, bounded even if the file grows during the read. */
export async function readReplyFile(missionId: string, file: string, remaining: number) {
  try {
    const opened = openGeneratedMedia(missionId, file);
    const { size, media, name } = opened;
    if (size > remaining) { closeSync(opened.fd); return; }
    const data = await buffer(mediaStream(opened, { start: 0, end: size - 1 }));
    if (data.length === size) return { name, mime: media.mime, size, data };
  } catch { /* a missing or unreadable copy gets the same notice as a refusal */ }
}
