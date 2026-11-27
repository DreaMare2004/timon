/**
 * What a person keeps from the web with the Chrome extension ("Remember this").
 *
 * A clip is a page (title, address), what was selected on it, a note of the
 * person's own and optionally the project it belongs to. It has a store of its
 * own on purpose: the TO DO notebook ranks and dispatches ideas, the memory
 * holds rules injected into agents, and the vault is an optional folder of
 * Markdown. None of them is a place to list, search and delete pages.
 *
 *  - a clip belongs to ONE account: every read and delete is scoped to it, and
 *    another account's clip is "not found", never "forbidden";
 *  - the text is stored as typed and only ever drawn as text by the client;
 *  - search is accent- and case-insensitive, every word must appear somewhere.
 */
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';

export const CLIP_TITLE_MAX = 300;
export const CLIP_URL_MAX = 2048;
export const CLIP_EXCERPT_MAX = 20_000;
export const CLIP_NOTE_MAX = 2_000;
/** Clips one account may keep: the search reads them all, so the set stays small. */
export const CLIPS_PER_USER = 2_000;

export type ClipRow = {
  id: string;
  user_id: string;
  project: string | null;
  title: string;
  url: string;
  excerpt: string;
  note: string;
  created_at: number;
};

export type NewClip = { project?: string | null; title: string; url: string; excerpt?: string; note?: string };

export class ClipLimitError extends Error {
  constructor() {
    super('too many clips');
    this.name = 'ClipLimitError';
  }
}

let schemaReady = false;

/** The feature owns its schema. Idempotent, run before the first statement. */
export function ensureClipSchema(): void {
  if (schemaReady) return;
  db.exec(`
CREATE TABLE IF NOT EXISTS chrome_clips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  project TEXT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chrome_clips_user ON chrome_clips(user_id, created_at);
`);
  schemaReady = true;
}

export function addClip(userId: string, clip: NewClip, now: number = Date.now()): ClipRow {
  ensureClipSchema();
  return db.transaction(() => {
    const held = db.prepare(`SELECT COUNT(*) AS n FROM chrome_clips WHERE user_id = ?`).get(userId) as { n: number };
    if (held.n >= CLIPS_PER_USER) throw new ClipLimitError();
    const row: ClipRow = {
      id: randomUUID(), user_id: userId, project: clip.project ?? null, title: clip.title, url: clip.url,
      excerpt: clip.excerpt ?? '', note: clip.note ?? '', created_at: now,
    };
    db.prepare(`INSERT INTO chrome_clips (id, user_id, project, title, url, excerpt, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(row.id, row.user_id, row.project, row.title, row.url, row.excerpt, row.note, row.created_at);
    return row;
  })();
}

/** Lowercase, accents removed: an accented word and its plain spelling meet. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
}

/** Words of a query, folded; empty when it holds none. */
export function queryTerms(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean).slice(0, 8);
}

/** Where a word counts most: the title, then the note the person wrote, then the address, then the page text. */
function score(row: ClipRow, terms: string[]): number {
  const title = foldText(row.title);
  const note = foldText(row.note);
  const url = foldText(row.url);
  const excerpt = foldText(row.excerpt);
  let total = 0;
  for (const term of terms) {
    const here = (title.includes(term) ? 4 : 0) + (note.includes(term) ? 3 : 0) + (url.includes(term) ? 2 : 0) + (excerpt.includes(term) ? 1 : 0);
    if (here === 0) return 0; // every word has to appear somewhere
    total += here;
  }
  return total;
}

/** Newest first; with a query, the best matches first (newest among equals). */
export function listClips(userId: string, opts: { query?: string; project?: string; limit?: number } = {}): ClipRow[] {
  ensureClipSchema();
  const rows = (opts.project
    ? db.prepare(`SELECT * FROM chrome_clips WHERE user_id = ? AND project = ? ORDER BY created_at DESC, rowid DESC`).all(userId, opts.project)
    : db.prepare(`SELECT * FROM chrome_clips WHERE user_id = ? ORDER BY created_at DESC, rowid DESC`).all(userId)) as ClipRow[];
  const limit = opts.limit ?? 50;
  const terms = queryTerms(opts.query ?? '');
  if (!terms.length) return rows.slice(0, limit);
  return rows
    .map((row, order) => ({ row, order, hit: score(row, terms) }))
    .filter((m) => m.hit > 0)
    .sort((a, b) => b.hit - a.hit || a.order - b.order)
    .slice(0, limit)
    .map((m) => m.row);
}

/** Deletes one of this account's clips; false when it is not theirs or not there. */
export function deleteClip(userId: string, id: string): boolean {
  ensureClipSchema();
  return db.prepare(`DELETE FROM chrome_clips WHERE id = ? AND user_id = ?`).run(id, userId).changes > 0;
}
