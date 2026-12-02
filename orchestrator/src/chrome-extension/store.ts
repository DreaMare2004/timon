/**
 * Pairing of the Chrome extension (side panel) with this daemon.
 *
 * The extension is one more client of the daemon's API, but it never holds the
 * daemon-token, nor a session, nor a device token: it holds a token of its own
 * (`tcx_…`), good for the `/api/chrome-extension/*` routes and nothing else.
 *
 *  - only hashes are stored: a stolen row is neither a token nor a code;
 *  - a token is bound to ONE extension id (the `chrome-extension://<id>` origin
 *    it was granted to) and to the account that granted it;
 *  - a one-time code (fallback when the page cannot message the extension) is
 *    single-use and lives five minutes; every wrong answer is the same;
 *  - revocation is immediate: the row is read on every request, no cache.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { db, dbApi, type UserRow } from '../db.js';

export const EXTENSION_TOKEN_PREFIX = 'tcx_';
export const EXTENSION_CODE_TTL_MS = 5 * 60 * 1000;
/** Live codes one account may hold at once: pairing is a gesture, not a batch. */
export const EXTENSION_CODES_PER_USER = 5;
export const EXTENSION_NAME_MAX = 64;
/** `last_seen_at` is written at most this often per token. */
const TOUCH_INTERVAL_MS = 60 * 1000;

/** Chrome extension ids are 32 letters a–p. */
const EXTENSION_ID_RE = /^[a-p]{32}$/;
const ORIGIN_RE = /^chrome-extension:\/\/([a-p]{32})$/;
/** Crockford base32: nothing to misread on a screen. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 10;

export type ExtensionTokenRow = {
  id: string;
  token_hash: string;
  user_id: string;
  extension_id: string;
  name: string;
  created_at: number;
  last_seen_at: number;
  revoked_at: number | null;
  /**
   * The HTTPS origin the extension was paired through when its Chrome is on another computer than this daemon, else null.
   * The extension declares it when it redeems the code; it is shown to the person (and audited) and, above all, it only ever
   * RESTRICTS: a remote connection never reads this machine's browser profiles, so a wrong claim can cost features, not access.
   */
  remote_origin: string | null;
};

/** What a listing shows: never the hash. */
export type PublicExtensionToken = Omit<ExtensionTokenRow, 'token_hash'>;

let schemaReady = false;

/** The feature owns its schema. Idempotent, run before the first statement. */
export function ensureExtensionSchema(): void {
  if (schemaReady) return;
  db.exec(`
CREATE TABLE IF NOT EXISTS chrome_extension_tokens (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  extension_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chrome_extension_tokens_user ON chrome_extension_tokens(user_id);

CREATE TABLE IF NOT EXISTS chrome_extension_codes (
  code_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
`);
  // Added later: where a Chrome on another computer paired from (null for this computer's own Chrome).
  const columns = (db.prepare(`PRAGMA table_info(chrome_extension_tokens)`).all() as Array<{ name: string }>).map((c) => c.name);
  if (!columns.includes('remote_origin')) db.exec(`ALTER TABLE chrome_extension_tokens ADD COLUMN remote_origin TEXT`);
  schemaReady = true;
}

/**
 * The origin an extension says it pairs through, as stored: an HTTPS origin and nothing else (no path, no credentials).
 * `null` for anything else, which the route turns into a refusal: a remote Chrome must come in over TLS.
 */
export function remoteOriginOf(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 200) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function isExtensionToken(token: string): boolean {
  return token.startsWith(EXTENSION_TOKEN_PREFIX);
}

export function isValidExtensionId(id: unknown): id is string {
  return typeof id === 'string' && EXTENSION_ID_RE.test(id);
}

/** The extension id of an `Origin` header, `null` when it is not an extension's. */
export function extensionIdOfOrigin(origin: string | undefined): string | null {
  return origin ? ORIGIN_RE.exec(origin)?.[1] ?? null : null;
}

export function extensionOrigin(extensionId: string): string {
  return `chrome-extension://${extensionId}`;
}

export function normalizeExtensionCode(raw: string): string | null {
  const folded = raw.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (folded.length !== CODE_LENGTH) return null;
  for (const char of folded) if (!CROCKFORD.includes(char)) return null;
  return folded;
}

/** `XXXXX-XXXXX`, the form shown to the person who types it. */
export function formatExtensionCode(code: string): string {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

export function randomCode(): string {
  // 256 is a multiple of 32: masking a byte keeps the draw unbiased.
  let out = '';
  for (const byte of randomBytes(CODE_LENGTH)) out += CROCKFORD[byte & 31];
  return out;
}

export class ExtensionCodeLimitError extends Error {
  constructor() {
    super('too many pending extension codes');
    this.name = 'ExtensionCodeLimitError';
  }
}

/** The plaintext code is returned ONCE; only its hash is kept. */
export function issueExtensionCode(userId: string, now: number = Date.now()): { code: string; expiresAt: number } {
  ensureExtensionSchema();
  return db.transaction(() => {
    db.prepare(`DELETE FROM chrome_extension_codes WHERE expires_at <= ?`).run(now);
    const pending = db.prepare(`SELECT COUNT(*) AS n FROM chrome_extension_codes WHERE user_id = ?`).get(userId) as { n: number };
    if (pending.n >= EXTENSION_CODES_PER_USER) throw new ExtensionCodeLimitError();
    const code = randomCode();
    const expiresAt = now + EXTENSION_CODE_TTL_MS;
    db.prepare(`INSERT INTO chrome_extension_codes (code_hash, user_id, expires_at) VALUES (?, ?, ?)`)
      .run(sha256(code), userId, expiresAt);
    return { code, expiresAt };
  })();
}

export function createToken(userId: string, extensionId: string, name: string, now: number, remoteOrigin: string | null = null): { row: ExtensionTokenRow; token: string } {
  const token = `${EXTENSION_TOKEN_PREFIX}${randomBytes(32).toString('hex')}`;
  const row: ExtensionTokenRow = {
    id: randomUUID(), token_hash: sha256(token), user_id: userId, extension_id: extensionId,
    name: name.trim().slice(0, EXTENSION_NAME_MAX) || 'Chrome', created_at: now, last_seen_at: now, revoked_at: null, remote_origin: remoteOrigin,
  };
  db.prepare(
    `INSERT INTO chrome_extension_tokens (id, token_hash, user_id, extension_id, name, created_at, last_seen_at, revoked_at, remote_origin)
     VALUES (@id, @token_hash, @user_id, @extension_id, @name, @created_at, @last_seen_at, NULL, @remote_origin)`,
  ).run(row);
  return { row, token };
}

/** A signed-in person authorises one extension from the app: the token goes back to the app, which hands it over. */
export function grantExtensionToken(userId: string, extensionId: string, name: string, now: number = Date.now()): { row: ExtensionTokenRow; token: string } {
  ensureExtensionSchema();
  return createToken(userId, extensionId, name, now);
}

/** The code is consumed whatever follows. `null`: unknown, used or expired — one answer for all three. */
export function redeemExtensionCode(code: string, extensionId: string, name: string, now: number = Date.now(), remoteOrigin: string | null = null): { row: ExtensionTokenRow; token: string } | null {
  ensureExtensionSchema();
  const normalized = normalizeExtensionCode(code);
  if (!normalized) return null;
  return db.transaction(() => {
    const found = db.prepare(`SELECT user_id, expires_at FROM chrome_extension_codes WHERE code_hash = ?`)
      .get(sha256(normalized)) as { user_id: string; expires_at: number } | undefined;
    if (!found) return null;
    db.prepare(`DELETE FROM chrome_extension_codes WHERE code_hash = ?`).run(sha256(normalized));
    if (found.expires_at <= now) return null;
    if (!dbApi.getUserById(found.user_id)) return null;
    return createToken(found.user_id, extensionId, name, now, remoteOrigin);
  })();
}

export type ExtensionLookup =
  | { kind: 'live'; row: ExtensionTokenRow; user: UserRow }
  | { kind: 'none' };

/** Read on every request: a revoked token is refused at once, an orphan too. */
export function lookupExtensionToken(token: string, now: number = Date.now()): ExtensionLookup {
  ensureExtensionSchema();
  const row = db.prepare(`SELECT * FROM chrome_extension_tokens WHERE token_hash = ?`).get(sha256(token)) as ExtensionTokenRow | undefined;
  if (!row || row.revoked_at !== null) return { kind: 'none' };
  const user = dbApi.getUserById(row.user_id);
  if (!user || user.status !== 'active') return { kind: 'none' };
  if (now - row.last_seen_at >= TOUCH_INTERVAL_MS) {
    db.prepare(`UPDATE chrome_extension_tokens SET last_seen_at = ? WHERE id = ?`).run(now, row.id);
  }
  return { kind: 'live', row, user };
}

/** Whether some live token is bound to this extension: the only origin CORS then admits. */
export function extensionIsPaired(extensionId: string): boolean {
  ensureExtensionSchema();
  return db.prepare(`SELECT 1 FROM chrome_extension_tokens WHERE extension_id = ? AND revoked_at IS NULL LIMIT 1`).get(extensionId) !== undefined;
}

function toPublic(row: ExtensionTokenRow): PublicExtensionToken {
  const { token_hash: _hash, ...rest } = row;
  return rest;
}

/** Own tokens; `all` (a superadmin) lists every account's. */
export function listExtensionTokens(userId: string, all: boolean): PublicExtensionToken[] {
  ensureExtensionSchema();
  const rows = (all
    ? db.prepare(`SELECT * FROM chrome_extension_tokens ORDER BY created_at DESC`).all()
    : db.prepare(`SELECT * FROM chrome_extension_tokens WHERE user_id = ? ORDER BY created_at DESC`).all(userId)) as ExtensionTokenRow[];
  return rows.map(toPublic);
}

export function getExtensionToken(id: string): ExtensionTokenRow | undefined {
  ensureExtensionSchema();
  return db.prepare(`SELECT * FROM chrome_extension_tokens WHERE id = ?`).get(id) as ExtensionTokenRow | undefined;
}

export function revokeExtensionToken(id: string, now: number = Date.now()): boolean {
  ensureExtensionSchema();
  return db.prepare(`UPDATE chrome_extension_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`).run(now, id).changes > 0;
}
