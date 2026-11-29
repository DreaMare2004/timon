// Comparing several open tabs: which tabs can be offered, how their text is read and bounded together, and
// how the table the agent answers with is exported. No DOM here, so node --test can run this file.
import { classifyTabUrl, PAGES_MAX, PAGES_TOTAL_MAX_BYTES } from './page.js';
import { captureTab } from './capture.js';
import { parseMarkdown, parseInline, inlineText } from './markdown.js';
import { ensureOrigins } from './all-sites.js';

/**
 * The tabs of the window the person is in that can be shared (http(s) pages), in tab order. `selected` is the
 * tabs they highlighted (ctrl/shift-click): taken as the choice when there are at least two of them.
 */
export async function listComparableTabs(c = chrome) {
  const tabs = await c.tabs.query({ lastFocusedWindow: true });
  const shareable = tabs.filter((tab) => tab.id !== undefined && classifyTabUrl(tab.url).ok)
    .map((tab) => ({ id: tab.id, title: String(tab.title ?? ''), url: String(tab.url), active: tab.active === true, highlighted: tab.highlighted === true }));
  const lit = shareable.filter((tab) => tab.highlighted);
  return { tabs: shareable, selected: lit.length >= 2 ? lit.map((tab) => tab.id) : [] };
}

/**
 * Reads the chosen tabs, on the click only, as "Attach this page" does (same function, same exclusions).
 * The text of all of them together stays under one budget (each gets its share, never more than 50 KB), the
 * way the daemon bounds it. Access refused by Chrome on some tabs is asked ONCE for all their sites.
 * Resolves to { pages: [page_context], skipped: [{ tab, reason }], truncated }.
 */
export async function captureTabs(tabs, c = chrome) {
  const picked = tabs.slice(0, PAGES_MAX);
  const maxBytes = Math.floor(PAGES_TOTAL_MAX_BYTES / Math.max(1, picked.length));
  const outcomes = [];
  for (const tab of picked) outcomes.push(await captureTab(tab, c, { maxBytes, asked: true }));

  // The injection was refused on these: one prompt for their sites, while the click is still fresh.
  const refused = picked.map((tab, i) => (outcomes[i].reason === 'denied' ? i : -1)).filter((i) => i >= 0);
  if (refused.length) {
    const origins = [...new Set(refused.map((i) => `${classifyTabUrl(picked[i].url).origin}/*`))];
    const granted = await ensureOrigins(origins, c);
    if (granted) for (const i of refused) outcomes[i] = await captureTab(picked[i], c, { maxBytes, asked: true });
  }

  const pages = [];
  const skipped = [];
  picked.forEach((tab, i) => (outcomes[i].ok ? pages.push(outcomes[i].context) : skipped.push({ tab, reason: outcomes[i].reason })));
  return { pages, skipped, truncated: pages.some((p) => p.truncated) };
}

/** The tables of an answer, as { head, rows } of plain text (inline markup removed, line breaks kept). */
export function extractTables(text) {
  const plain = (raw) => inlineText(parseInline(raw));
  return parseMarkdown(text).filter((b) => b.t === 'table')
    .map((b) => ({ head: b.head.map(plain), rows: b.rows.map((r) => r.map(plain)) }));
}

// A cell read as a formula by a spreadsheet would run in it: what comes from the web is never trusted to be inert.
const FORMULA = /^[=@\t\r]|^[+-](?![\d.,]+$)/;

/** CSV (RFC 4180, CRLF), with a byte-order mark so that spreadsheets read UTF-8. */
export function tableToCsv(table) {
  const cell = (value) => {
    const safe = FORMULA.test(value) ? `'${value}` : value;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `﻿${[table.head, ...table.rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

/** The table as Markdown again (pipes escaped, line breaks as <br>), to paste elsewhere. */
export function tableToMarkdown(table) {
  const cell = (value) => value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
  const line = (row) => `| ${row.map(cell).join(' | ')} |`;
  return `${[line(table.head), line(table.head.map(() => '---')), ...table.rows.map(line)].join('\n')}\n`;
}
