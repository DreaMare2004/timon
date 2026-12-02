/**
 * Page watches of the Chrome extension: what the person asked to be told about,
 * and the history of what the daemon (or their Chrome) read.
 *
 * A watch belongs to the ACCOUNT, not to the token: re-pairing the extension
 * keeps it. Only the last readings are kept, as short excerpts: the page itself
 * is never stored.
 */
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import type { WatchCondition, WatchTarget } from './watch-extract.js';

export const WATCH_MODES = ['daemon', 'browser'] as const;
export type WatchMode = (typeof WATCH_MODES)[number];
/** Choices of the frequency, in minutes: 15 min to 1 day. */
export const WATCH_INTERVALS = [15, 30, 60, 180, 360, 720, 1440] as const;
/** Watches one account may hold: each is a request to a site, every so often. */
export const WATCHES_PER_USER = 20;
/** Readings kept per watch. */
export const READINGS_KEEP = 100;

export type WatchRow = {
  id: string;
  user_id: string;
  name: string;
  url: string;
  mode: WatchMode;
  target: WatchTarget;
  selector: string | null;
  condition: WatchCondition;
  cond_value: string | null;
  interval_min: number;
  /** The agent told when the watch fires; null: a notification only. */
  agent: string | null;
  paused: number;
  created_at: number;
  next_check_at: number;
  last_check_at: number | null;
  last_excerpt: string | null;
  last_fp: string | null;
  last_number: number | null;
  last_met: number | null;
  last_error: string | null;
  errors: number;
  /** The last alert, and the last one the extension showed as a Chrome notification. */
  alert_seq: number;
  alert_acked: number;
  alert_text: string | null;
  alert_at: number | null;
};

export type ReadingRow = { id: number; watch_id: string; at: number; excerpt: string | null; number: number | null; triggered: number; error: string | null };

let ready = false;

export function ensureWatchSchema(): void {
  if (ready) return;
  db.exec(`
CREATE TABLE IF NOT EXISTS chrome_watches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  mode TEXT NOT NULL,
  target TEXT NOT NULL,
  selector TEXT,
  condition TEXT NOT NULL,
  cond_value TEXT,
  interval_min INTEGER NOT NULL,
  agent TEXT,
  paused INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  next_check_at INTEGER NOT NULL,
  last_check_at INTEGER,
  last_excerpt TEXT,
  last_fp TEXT,
  last_number REAL,
  last_met INTEGER,
  last_error TEXT,
  errors INTEGER NOT NULL DEFAULT 0,
  alert_seq INTEGER NOT NULL DEFAULT 0,
  alert_acked INTEGER NOT NULL DEFAULT 0,
  alert_text TEXT,
  alert_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chrome_watches_user ON chrome_watches(user_id);
CREATE INDEX IF NOT EXISTS idx_chrome_watches_due ON chrome_watches(paused, mode, next_check_at);

CREATE TABLE IF NOT EXISTS chrome_watch_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watch_id TEXT NOT NULL,
  at INTEGER NOT NULL,
  excerpt TEXT,
  number REAL,
  triggered INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  FOREIGN KEY (watch_id) REFERENCES chrome_watches(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chrome_watch_readings ON chrome_watch_readings(watch_id, id);
`);
  ready = true;
}

export type NewWatch = {
  userId: string;
  name: string;
  url: string;
  mode: WatchMode;
  target: WatchTarget;
  selector: string | null;
  condition: WatchCondition;
  condValue: string | null;
  intervalMin: number;
  agent: string | null;
};

export class WatchLimitError extends Error {
  constructor() {
    super('too many watches');
    this.name = 'WatchLimitError';
  }
}

export function insertWatch(w: NewWatch, now: number = Date.now()): WatchRow {
  ensureWatchSchema();
  return db.transaction(() => {
    const held = db.prepare(`SELECT COUNT(*) AS n FROM chrome_watches WHERE user_id = ?`).get(w.userId) as { n: number };
    if (held.n >= WATCHES_PER_USER) throw new WatchLimitError();
    const row: WatchRow = {
      id: randomUUID(), user_id: w.userId, name: w.name, url: w.url, mode: w.mode, target: w.target, selector: w.selector,
      condition: w.condition, cond_value: w.condValue, interval_min: w.intervalMin, agent: w.agent, paused: 0, created_at: now,
      // Due at once: the first reading is the baseline.
      next_check_at: now, last_check_at: null, last_excerpt: null, last_fp: null, last_number: null, last_met: null, last_error: null,
      errors: 0, alert_seq: 0, alert_acked: 0, alert_text: null, alert_at: null,
    };
    db.prepare(
      `INSERT INTO chrome_watches (id, user_id, name, url, mode, target, selector, condition, cond_value, interval_min, agent, paused, created_at, next_check_at,
         errors, alert_seq, alert_acked)
       VALUES (@id, @user_id, @name, @url, @mode, @target, @selector, @condition, @cond_value, @interval_min, @agent, 0, @created_at, @next_check_at, 0, 0, 0)`,
    ).run(row);
    return row;
  })();
}

export function getWatch(id: string): WatchRow | undefined {
  ensureWatchSchema();
  return db.prepare(`SELECT * FROM chrome_watches WHERE id = ?`).get(id) as WatchRow | undefined;
}

/** The account's own watch: someone else's is `undefined`, like one that does not exist. */
export function getWatchOf(userId: string, id: string): WatchRow | undefined {
  const row = getWatch(id);
  return row && row.user_id === userId ? row : undefined;
}

export function listWatches(userId: string): WatchRow[] {
  ensureWatchSchema();
  return db.prepare(`SELECT * FROM chrome_watches WHERE user_id = ? ORDER BY created_at ASC`).all(userId) as WatchRow[];
}

export function deleteWatch(id: string): void {
  ensureWatchSchema();
  db.prepare(`DELETE FROM chrome_watches WHERE id = ?`).run(id);
}

export function setPaused(id: string, paused: boolean, now: number = Date.now()): void {
  ensureWatchSchema();
  // Resuming makes it due: a watch paused for a week must not wait another interval.
  db.prepare(`UPDATE chrome_watches SET paused = ?, next_check_at = CASE WHEN ? = 0 THEN ? ELSE next_check_at END WHERE id = ?`).run(paused ? 1 : 0, paused ? 1 : 0, now, id);
}

/** Watches the daemon itself reads that are due. */
export function dueDaemonWatches(now: number, limit: number): WatchRow[] {
  ensureWatchSchema();
  return db.prepare(`SELECT * FROM chrome_watches WHERE paused = 0 AND mode = 'daemon' AND next_check_at <= ? ORDER BY next_check_at ASC LIMIT ?`).all(now, limit) as WatchRow[];
}

/**
 * Claims a due watch before its check runs, so two ticks (or a tick and a "check now") never read it twice. `false`: someone else has it.
 * The lease is short: a check that dies leaves the watch due again soon.
 */
export const CLAIM_LEASE_MS = 5 * 60_000;
export function claimWatch(id: string, now: number): boolean {
  ensureWatchSchema();
  return db.prepare(`UPDATE chrome_watches SET next_check_at = ? WHERE id = ? AND next_check_at <= ?`).run(now + CLAIM_LEASE_MS, id, now).changes === 1;
}

export type Outcome = {
  at: number;
  excerpt: string | null;
  fingerprint: string | null;
  number: number | null;
  met: boolean | null;
  error: string | null;
  triggered: boolean;
  /** What the alert says, when `triggered`. */
  alertText: string | null;
};

/** Records one check: the watch's last state, the history, and the alert when it fired. Returns the new alert number (0: none). */
export function recordOutcome(row: WatchRow, o: Outcome): number {
  ensureWatchSchema();
  return db.transaction(() => {
    const failed = o.error !== null;
    const alertSeq = o.triggered ? row.alert_seq + 1 : row.alert_seq;
    db.prepare(
      `UPDATE chrome_watches SET last_check_at = @at, next_check_at = @next,
         last_excerpt = CASE WHEN @failed = 1 THEN last_excerpt ELSE @excerpt END,
         last_fp = CASE WHEN @failed = 1 THEN last_fp ELSE @fp END,
         last_number = CASE WHEN @failed = 1 THEN last_number ELSE @number END,
         last_met = CASE WHEN @failed = 1 THEN last_met ELSE @met END,
         last_error = @error, errors = CASE WHEN @failed = 1 THEN errors + 1 ELSE 0 END,
         alert_seq = @alert_seq,
         alert_text = CASE WHEN @triggered = 1 THEN @alert_text ELSE alert_text END,
         alert_at = CASE WHEN @triggered = 1 THEN @at ELSE alert_at END
       WHERE id = @id`,
    ).run({
      id: row.id, at: o.at, next: o.at + row.interval_min * 60_000, failed: failed ? 1 : 0, excerpt: o.excerpt, fp: o.fingerprint, number: o.number,
      met: o.met === null ? null : o.met ? 1 : 0, error: o.error, alert_seq: alertSeq, triggered: o.triggered ? 1 : 0, alert_text: o.alertText,
    });
    db.prepare(`INSERT INTO chrome_watch_readings (watch_id, at, excerpt, number, triggered, error) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(row.id, o.at, o.excerpt, o.number, o.triggered ? 1 : 0, o.error);
    db.prepare(`DELETE FROM chrome_watch_readings WHERE watch_id = ? AND id NOT IN (SELECT id FROM chrome_watch_readings WHERE watch_id = ? ORDER BY id DESC LIMIT ?)`)
      .run(row.id, row.id, READINGS_KEEP);
    return o.triggered ? alertSeq : 0;
  })();
}

export function listReadings(watchId: string, limit = 50): ReadingRow[] {
  ensureWatchSchema();
  return db.prepare(`SELECT * FROM chrome_watch_readings WHERE watch_id = ? ORDER BY id DESC LIMIT ?`).all(watchId, limit) as ReadingRow[];
}

/** The extension showed the alerts up to `seq` as Chrome notifications. */
export function ackAlert(id: string, seq: number): void {
  ensureWatchSchema();
  db.prepare(`UPDATE chrome_watches SET alert_acked = MAX(alert_acked, MIN(?, alert_seq)) WHERE id = ?`).run(seq, id);
}
