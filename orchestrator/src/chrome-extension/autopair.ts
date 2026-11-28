/**
 * Automatic pairing of the Chrome extension in a profile where it is installed but not paired yet.
 *
 * Two doors, both ending in the same extension token (`store.ts`), never a new kind of credential:
 *
 *  1. **The daemon opens the profile** (an agent switched to it). It issues a one-time code BOUND TO THAT PROFILE'S
 *     FOLDER and starts the browser on its own pairing page with the code in the URL fragment (never sent to a
 *     server). The page hands the code to the extension; the extension redeems it, reporting its profile key. The
 *     code is good for 60 seconds, once, is stored hashed, and is refused unless the key's folder on disk is the
 *     folder the code was issued for: a code read off a command line cannot pair another profile.
 *  2. **The extension asks** (the panel's "Pair with this computer's Timon"). The daemon records a pending request and
 *     shows a card to a person already signed in (the Timon app, or the control room of a paired profile). Only their
 *     approval creates the token; the asking side polls with a secret only it holds. A request nobody approves lapses
 *     in five minutes, and a program that merely asks gets nothing.
 *
 * Only extensions the daemon knows by id (`extension-id.ts`) are served: another extension of the same browser cannot
 * pair itself by asking. Everything wrong answers the same, like the typed-code route.
 */
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { db, dbApi } from '../db.js';
import { createToken, ensureExtensionSchema, formatExtensionCode, normalizeExtensionCode, randomCode, sha256, type ExtensionTokenRow } from './store.js';

export const AUTOPAIR_CODE_TTL_MS = 60 * 1000;
/** Wrong profile-key checks one code survives before it is burnt (the key may not be on disk yet: a few retries are normal). */
export const AUTOPAIR_CODE_TRIES = 30;
export const AUTOPAIR_REQUEST_TTL_MS = 5 * 60 * 1000;
/** Pending requests at once, whoever asks: the card list must stay readable and a flood must not bury a real one. */
export const AUTOPAIR_REQUESTS_MAX = 3;
const CLAIMED_TOKEN_TTL_MS = 2 * 60 * 1000;

let schemaReady = false;
function ensureSchema(): void {
  if (schemaReady) return;
  ensureExtensionSchema();
  db.exec(`
CREATE TABLE IF NOT EXISTS chrome_autopair_codes (
  code_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  browser_key TEXT NOT NULL,
  profile_dir TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  absent INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS chrome_autopair_requests (
  id TEXT PRIMARY KEY,
  secret_hash TEXT NOT NULL,
  extension_id TEXT NOT NULL,
  profile_key TEXT NOT NULL,
  label TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
`);
  schemaReady = true;
}

// ── Door 1: a code for a profile the daemon opens ───────────────────────────

/** Issues the code for one profile folder. An earlier unused code for the same folder is withdrawn: one at a time. */
export function issueAutopairCode(userId: string, browserKey: string, profileDir: string, now: number = Date.now()): { code: string; expiresAt: number } {
  ensureSchema();
  return db.transaction(() => {
    db.prepare(`DELETE FROM chrome_autopair_codes WHERE expires_at <= ? OR (browser_key = ? AND profile_dir = ?)`).run(now, browserKey, profileDir);
    const code = randomCode();
    const expiresAt = now + AUTOPAIR_CODE_TTL_MS;
    db.prepare(`INSERT INTO chrome_autopair_codes (code_hash, user_id, browser_key, profile_dir, expires_at) VALUES (?, ?, ?, ?, ?)`)
      .run(sha256(code), userId, browserKey, profileDir, expiresAt);
    return { code: formatExtensionCode(code), expiresAt };
  })();
}

/** The folder a profile key lives in, as the daemon finds it on disk. */
export type FolderOfKey = { browserKey: string; profileDir: string };

export type AutopairOutcome =
  | { ok: true; row: ExtensionTokenRow; token: string; browserKey: string; profileDir: string }
  /** `retry`: the profile key is not on disk yet; the same code may be tried again. */
  | { ok: false; reason: 'invalid' | 'retry' };

/**
 * Redeems a code. `folderOf(key)` tells where the extension's key lives on disk. One answer (`invalid`) for an unknown,
 * used, expired or wrong-profile code; the code is burnt on a wrong profile and on success, kept on `retry` (bounded).
 */
export function redeemAutopairCode(
  rawCode: string, extensionId: string, name: string, profileKey: string, folderOf: (key: string) => FolderOfKey | null, now: number = Date.now(),
): AutopairOutcome {
  ensureSchema();
  const normalized = normalizeExtensionCode(rawCode);
  if (!normalized) return { ok: false, reason: 'invalid' };
  const hash = sha256(normalized);
  return db.transaction((): AutopairOutcome => {
    const found = db.prepare(`SELECT user_id, browser_key, profile_dir, expires_at, tries FROM chrome_autopair_codes WHERE code_hash = ?`)
      .get(hash) as { user_id: string; browser_key: string; profile_dir: string; expires_at: number; tries: number } | undefined;
    if (!found) return { ok: false, reason: 'invalid' };
    const burn = () => db.prepare(`DELETE FROM chrome_autopair_codes WHERE code_hash = ?`).run(hash);
    if (found.expires_at <= now || !dbApi.getUserById(found.user_id)) { burn(); return { ok: false, reason: 'invalid' }; }
    const where = folderOf(profileKey);
    if (where === null) {
      // Chrome writes the extension's key to the profile's folder a moment after it is stored: not finding it yet is not a refusal.
      if (found.tries + 1 >= AUTOPAIR_CODE_TRIES) { burn(); return { ok: false, reason: 'invalid' }; }
      db.prepare(`UPDATE chrome_autopair_codes SET tries = tries + 1 WHERE code_hash = ?`).run(hash);
      return { ok: false, reason: 'retry' };
    }
    burn();
    if (where.browserKey !== found.browser_key || where.profileDir !== found.profile_dir) return { ok: false, reason: 'invalid' };
    const granted = createToken(found.user_id, extensionId, name, now);
    return { ok: true, ...granted, browserKey: found.browser_key, profileDir: found.profile_dir };
  })();
}

/** The page found no extension to hand the code to. The waiting daemon reads it to stop waiting and tell the agent. */
export function markAutopairAbsent(rawCode: string, now: number = Date.now()): boolean {
  ensureSchema();
  const normalized = normalizeExtensionCode(rawCode);
  if (!normalized) return false;
  return db.prepare(`UPDATE chrome_autopair_codes SET absent = 1 WHERE code_hash = ? AND expires_at > ?`).run(sha256(normalized), now).changes > 0;
}

export function autopairIsAbsent(formattedCode: string): boolean {
  ensureSchema();
  const normalized = normalizeExtensionCode(formattedCode);
  if (!normalized) return false;
  const row = db.prepare(`SELECT absent FROM chrome_autopair_codes WHERE code_hash = ?`).get(sha256(normalized)) as { absent: number } | undefined;
  return row?.absent === 1;
}

// ── Door 2: a request a signed-in person approves ───────────────────────────

export type PairRequestView = { id: string; label: string; extension_id: string; created_at: number; expires_at: number };

/** Tokens of approved requests, held in memory until the asking extension collects them (once), never written down. */
const approved = new Map<string, { token: string; row: ExtensionTokenRow; until: number }>();

export class PairRequestLimitError extends Error {
  constructor() {
    super('too many pending pairing requests');
    this.name = 'PairRequestLimitError';
  }
}

function sweep(now: number): void {
  db.prepare(`DELETE FROM chrome_autopair_requests WHERE expires_at <= ?`).run(now);
  for (const [id, a] of approved) if (a.until <= now) approved.delete(id);
}

/** A request from an extension. The same profile asking again replaces its earlier request. The secret is returned once. */
export function createPairRequest(extensionId: string, profileKey: string, label: string, now: number = Date.now()): { id: string; secret: string; expiresAt: number } {
  ensureSchema();
  return db.transaction(() => {
    sweep(now);
    db.prepare(`DELETE FROM chrome_autopair_requests WHERE profile_key = ?`).run(profileKey);
    const pending = db.prepare(`SELECT COUNT(*) AS n FROM chrome_autopair_requests WHERE status = 'pending'`).get() as { n: number };
    if (pending.n >= AUTOPAIR_REQUESTS_MAX) throw new PairRequestLimitError();
    const id = randomUUID();
    const secret = randomBytes(24).toString('hex');
    const expiresAt = now + AUTOPAIR_REQUEST_TTL_MS;
    db.prepare(`INSERT INTO chrome_autopair_requests (id, secret_hash, extension_id, profile_key, label, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`)
      .run(id, sha256(secret), extensionId, profileKey, label.trim().slice(0, 100) || 'Chrome', now, expiresAt);
    return { id, secret, expiresAt };
  })();
}

/** The requests a person may decide, oldest first. */
export function listPairRequests(now: number = Date.now()): PairRequestView[] {
  ensureSchema();
  sweep(now);
  return (db.prepare(`SELECT id, label, extension_id, created_at, expires_at FROM chrome_autopair_requests WHERE status = 'pending' ORDER BY created_at`).all() as PairRequestView[]);
}

/** Approve (the token is made for the approver) or refuse. `false`: unknown, decided or lapsed. */
export function decidePairRequest(id: string, userId: string, approve: boolean, name: string, now: number = Date.now()): boolean {
  ensureSchema();
  return db.transaction(() => {
    sweep(now);
    const row = db.prepare(`SELECT extension_id, label FROM chrome_autopair_requests WHERE id = ? AND status = 'pending'`).get(id) as { extension_id: string; label: string } | undefined;
    if (!row) return false;
    if (!approve) {
      db.prepare(`UPDATE chrome_autopair_requests SET status = 'denied' WHERE id = ?`).run(id);
      return true;
    }
    const granted = createToken(userId, row.extension_id, name || row.label, now);
    approved.set(id, { token: granted.token, row: granted.row, until: now + CLAIMED_TOKEN_TTL_MS });
    db.prepare(`UPDATE chrome_autopair_requests SET status = 'approved' WHERE id = ?`).run(id);
    return true;
  })();
}

export type ClaimResult =
  | { status: 'pending' }
  | { status: 'denied' }
  | { status: 'approved'; token: string; row: ExtensionTokenRow }
  | { status: 'gone' };

/** The asking extension collects the answer. Wrong id, wrong secret and wrong extension are all `gone`. The token is handed over once. */
export function claimPairRequest(id: string, secret: string, extensionId: string, now: number = Date.now()): ClaimResult {
  ensureSchema();
  sweep(now);
  const row = db.prepare(`SELECT secret_hash, extension_id, status FROM chrome_autopair_requests WHERE id = ?`).get(id) as { secret_hash: string; extension_id: string; status: string } | undefined;
  const given = Buffer.from(sha256(secret));
  const expected = Buffer.from(row?.secret_hash ?? sha256('no such request'));
  if (!row || given.length !== expected.length || !timingSafeEqual(given, expected) || row.extension_id !== extensionId) return { status: 'gone' };
  if (row.status === 'pending') return { status: 'pending' };
  db.prepare(`DELETE FROM chrome_autopair_requests WHERE id = ? AND status != 'pending'`).run(id);
  if (row.status === 'denied') return { status: 'denied' };
  const granted = approved.get(id);
  approved.delete(id);
  return granted ? { status: 'approved', token: granted.token, row: granted.row } : { status: 'gone' };
}

/** Test seam. */
export function resetAutopair(): void {
  approved.clear();
}
