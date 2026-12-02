/**
 * Whether the conversation's current turn was typed in the Chrome side panel.
 *
 * A lent tab is reachable only from such a turn: a routine, the app or another
 * agent that writes into the same conversation must not drive the person's tab.
 */
import { isChromeOrigin } from './origin.js';

type Row = { type: string; payload: string };

/** Rows oldest first, as `listChatEvents` returns them. Tool results are `user` rows too: they carry no text and no origin, so they are skipped. */
export function latestTurnIsChrome(rows: readonly Row[]): boolean {
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i]!;
    if (row.type !== 'user') continue;
    let payload: { message?: { content?: unknown }; origin?: { kind?: unknown; from?: unknown } } | null;
    try {
      payload = JSON.parse(row.payload) as typeof payload;
    } catch {
      continue;
    }
    if (!payload || typeof payload !== 'object') continue;
    const content = payload.message?.content;
    const hasText = typeof content === 'string' || (Array.isArray(content) && content.some((b) => b?.type === 'text'));
    if (!payload.origin && !hasText) continue;
    return isChromeOrigin(payload.origin);
  }
  return false;
}
