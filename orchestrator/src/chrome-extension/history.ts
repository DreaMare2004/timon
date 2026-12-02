/**
 * A conversation's history as the side panel draws it: the person's words and
 * the agent's answers, nothing else (no tool calls, no thinking, no runtime
 * preamble, and not the page block appended to a turn: the panel shows a chip).
 */

export type HistoryMessage = { role: 'user' | 'assistant'; text: string; page_attached?: boolean };

type Row = { type: string; payload: string };
type Part = { kind?: unknown; text?: unknown };

function parse(payload: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(payload);
    return value && typeof value === 'object' ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function userMessage(p: Record<string, unknown>): HistoryMessage | null {
  const content = (p.message as { content?: unknown } | undefined)?.content;
  const origin = p.origin as { kind?: unknown; from?: unknown; presentation?: { parts?: Part[] } } | undefined;
  // A turn sent by something else than the person (an agent, a routine) is not theirs to read here.
  // An origin with no sender only carries a presentation: the person typed it.
  if (origin?.kind !== undefined && !(origin.kind === 'chrome' && origin.from === 'chrome-extension')) return null;
  const parts = origin?.presentation?.parts;
  if (Array.isArray(parts) && parts.length) {
    const text = parts.filter((x) => x.kind === 'text' && typeof x.text === 'string').map((x) => x.text as string).join('');
    return { role: 'user', text, page_attached: parts.some((x) => x.kind === 'instruction') };
  }
  if (typeof content === 'string') return { role: 'user', text: content };
  if (Array.isArray(content)) {
    const text = content.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text as string).join('\n');
    return text ? { role: 'user', text } : null; // a tool result has no text block
  }
  return null;
}

function assistantMessage(p: Record<string, unknown>): HistoryMessage | null {
  const content = (p.message as { content?: unknown } | undefined)?.content;
  if (!Array.isArray(content)) return null;
  const text = content.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text as string).join('\n').trim();
  return text ? { role: 'assistant', text } : null;
}

/** The last `limit` messages of a conversation, oldest first. */
export function historyOf(rows: Row[], limit = 100): HistoryMessage[] {
  const out: HistoryMessage[] = [];
  for (const row of rows) {
    if (row.type !== 'user' && row.type !== 'assistant') continue;
    const payload = parse(row.payload);
    if (!payload) continue;
    const message = row.type === 'user' ? userMessage(payload) : assistantMessage(payload);
    if (message && message.text.trim()) out.push(message);
  }
  return out.slice(-limit);
}
