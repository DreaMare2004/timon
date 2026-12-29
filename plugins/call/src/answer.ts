/**
 * The written answer of a delegated turn, as the voice is to say it. A page
 * frozen by its phone cannot hand it over, so the daemon reads it from the
 * mission itself, the same words the page would have sent.
 */
import { timon, type Timon } from './timon.js';

type BusEvent = Parameters<Parameters<Timon['events']['on']>[0]>[0];
export type EventRow = NonNullable<ReturnType<Timon['missions']['events']>>[number];

/** Tells the voice calls a turn ended, so one waiting for its answer gets it, until the package unloads. */
export function followTurnEnds(voice: { turnEnded: (missionId: string) => void }): void {
  const onEvent = (event: BusEvent): void => {
    // A cancelled turn was steered or stopped: it is not the answer.
    if (event.kind !== 'turn_complete' || event.outcome === 'cancelled') return;
    try {
      voice.turnEnded(event.missionId);
    } catch {
      // Never the publisher's problem.
      console.warn('[call] an answer could not be read for the voice');
    }
  };
  timon.events.on(onEvent);
}

/** The cards of `GET /api/permissions`: forms and permissions, asked, settled or expired. */
const LISTED_CARDS: ReadonlySet<string> = new Set(['permission_request', 'permission_resolved', 'permission_expired']);
/** What waits on the screen and is in no such list: a terminal command, a secret, a tool's own form. */
const SCREEN_CARDS: ReadonlySet<string> = new Set(['command_request', 'secret_request', 'elicitation_request']);

/** Tells the voice calls what their agent waits on changed, until the package unloads. */
export function followCards(voice: { cardsChanged: (missionId: string, screen: boolean) => void }): void {
  timon.events.on((event: BusEvent): void => {
    if (event.kind !== 'event' || !(LISTED_CARDS.has(event.type) || SCREEN_CARDS.has(event.type))) return;
    try {
      voice.cardsChanged(event.missionId, SCREEN_CARDS.has(event.type));
    } catch {
      console.warn('[call] a waiting card could not be told to the voice');
    }
  });
}

/** Both as the page has them (`client/bridge.ts`, `spokenAnswer`). */
const MAX_SPOKEN_CHARS = 1400;
const CODE = ' (code shown in the chat) ';

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ' };

/** The text a reader would see once the markdown is rendered. */
function plain(markdown: string): string {
  // Code is set aside first: what it holds is not markup.
  const spans: string[] = [];
  const text = markdown
    .replace(/^ {0,3}(```|~~~)[^\n]*(?:\n[\s\S]*?(?:^ {0,3}\1[^\n]*$|(?![\s\S])))/gm, CODE)
    .replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, code: string) => `\u0000${spans.push(code) - 1}\u0000`)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^ {0,3}\[[^\]]+\]:\s+\S.*$/gm, '')
    .replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, '')
    .replace(/\[([^\]]*)\](?:\((?:[^()]|\([^)]*\))*\)|\[[^\]]*\])/g, '$1')
    .replace(/<((?:https?|mailto):[^>\s]+)>/g, '$1')
    .replace(/<\/?[a-zA-Z][^>\n]*>/g, '')
    // A table's ruler and a rule under or between paragraphs say nothing.
    .replace(/^[ \t]*\|?[ \t:]*-{3,}[-| \t:]*$/gm, '')
    .replace(/^[ \t]*(?:=+|([-*_])(?:[ \t]*\1){2,})[ \t]*$/gm, '')
    .replace(/^[ \t]*(?:>[ \t]?)+/gm, '')
    .replace(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/gm, '$1')
    .replace(/^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/gm, '')
    .replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (_, row: string) => row.replace(/\|/g, ' '))
    .replace(/(\*\*|~~)(?=\S)([\s\S]*?\S)\1/g, '$2')
    .replace(/(?<![\p{L}\p{N}])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}])/gu, '$1')
    .replace(/(?<![\\*])\*(?=[^\s*])([^*\n]*?[^\s*\\])\*/g, '$1')
    .replace(/(?<![\p{L}\p{N}\\])_(?=\S)([^\n]*?\S)_(?![\p{L}\p{N}])/gu, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1')
    .replace(/&(amp|lt|gt|quot|apos|#39|nbsp);/g, (_, name: string) => ENTITIES[name]!);
  return text.replace(/\u0000(\d+)\u0000/g, (_, index: string) => spans[Number(index)] ?? '');
}

/** Line by line, for whoever reads it before it is said: an item of a list ends without a full stop. */
function spokenLines(markdown: string): string[] {
  return plain(markdown).split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** As much of `lines` as is said, in one utterance once joined. */
export function cutLines(lines: readonly string[]): string[] {
  const text = lines.join(' ');
  if (text.length <= MAX_SPOKEN_CHARS) return [...lines];
  const sentence = text.slice(0, MAX_SPOKEN_CHARS).lastIndexOf('. ');
  let left = sentence > MAX_SPOKEN_CHARS / 2 ? sentence + 1 : MAX_SPOKEN_CHARS;
  const kept: string[] = [];
  for (const line of lines) {
    if (left <= 0) break;
    kept.push(line.slice(0, left));
    left -= line.length + 1;
  }
  return [...kept.slice(0, -1), `${kept.at(-1)}… (the rest is in the chat)`];
}

export function spokenMarkdown(markdown: string): string {
  return cutLines(spokenLines(markdown)).join(' ');
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function payload(row: EventRow): Record<string, unknown> {
  try { return object(JSON.parse(row.payload)); } catch { return {}; }
}

function textBlocks(content: unknown): string[] {
  if (typeof content === 'string') return [content];
  if (!Array.isArray(content)) return [];
  return content.map(object).filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string);
}

export type TurnAnswer = {
  /** Spoken-ready, one utterance once joined; empty when the agent wrote nothing. */
  lines: string[];
  /** The turn that answers has its result. */
  over: boolean;
  /** The last event read for it. */
  last: number;
};

/**
 * What the agent wrote after the message carrying `request`, up to the end of
 * that turn. `null` when the mission does not hold the message yet (still
 * queued by the page). `since` keeps an identical earlier request out.
 * Sub-agents' words stay theirs, as in the chat.
 */
export function turnAnswer(events: readonly EventRow[], request: string, since: number): TurnAnswer | null {
  const wanted = request.trim();
  let anchor = -1;
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const row = events[i]!;
    if (row.timestamp < since) break;
    if (row.type !== 'user') continue;
    const p = payload(row);
    if (p.parent_tool_use_id) continue;
    if (textBlocks(object(p.message).content).join('\n').includes(wanted)) { anchor = i; break; }
  }
  if (anchor < 0) return null;
  const written: string[] = [];
  for (const row of events.slice(anchor + 1)) {
    if (row.type !== 'assistant' && row.type !== 'result') continue;
    const p = payload(row);
    if (p.parent_tool_use_id) continue;
    if (row.type === 'result') {
      // A turn Timon replays or a steer cut goes on.
      if ((p.timon_retry !== undefined && p.timon_retry !== null) || p.timon_steered === true) continue;
      return { lines: cutLines(spokenLines(written.join('\n'))), over: true, last: row.id };
    }
    written.push(...agentTexts(p));
  }
  return { lines: cutLines(spokenLines(written.join('\n'))), over: false, last: lastEvent(events) };
}

function agentTexts(p: Record<string, unknown>): string[] {
  return textBlocks(object(p.message).content).filter((text) => text.trim() !== '');
}

export function lastEvent(events: readonly EventRow[] | null): number {
  return events?.at(-1)?.id ?? 0;
}

/** What the agent wrote after event `after`, whoever it answered, all of it: `cutLines` keeps what is said. */
export function writtenSince(events: readonly EventRow[], after: number): string[] {
  return spokenLines(events
    .filter((row) => row.id > after && row.type === 'assistant')
    .map(payload)
    .filter((p) => !p.parent_tool_use_id)
    .flatMap(agentTexts)
    .join('\n'));
}
