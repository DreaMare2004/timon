/**
 * Who may talk to an agent through a messaging connection, and where an agent
 * may write on its own. Refused by default: a connection starts with no owner,
 * no person and no place, and only a person signed in to Timon adds one, or the
 * holder of a one-use code that such a person asked for.
 */
import type Database from 'better-sqlite3';
import { createHash, randomInt } from 'node:crypto';
import { IntegrationQueueError } from './integration-error.js';
import type {
  PluginConnectionAccess, PluginConnectionPerson, PluginConnectionPlace, PluginMessagePlace, PluginMessageSender,
} from './integration-types.js';

export const CLAIM_TTL_MS = 15 * 60_000;
const NOTIFY_EVERY_MS = 24 * 3_600_000;
const MAX_REQUESTS = 100;
const MAX_PEOPLE = 1_000;
const MAX_PLACES = 500;
// No 0/O, 1/I/L: the code is also read on one screen and typed on another.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE = /(?<![A-Za-z0-9])TIMON-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}(?![A-Za-z0-9])/i;

type PersonStatus = 'allowed' | 'requested' | 'refused';
type PersonRow = {
  sender_id: string; sender_name: string | null; place_id: string; place_name: string | null; place_kind: 'direct' | 'group'; at: number;
};
type PlaceRow = { place_id: string; name: string | null; kind: 'direct' | 'group'; members: 'listed' | 'everyone'; post: number };

/** `asked`: nobody had seen this request yet. `notify`: tell the person, at most once a day. */
export type AccessVerdict = { allowed: true; owner: boolean } | { allowed: false; asked: boolean; notify: boolean };

const digest = (code: string): string => createHash('sha256').update(code.toUpperCase()).digest('hex');
const shownPlace = (row: { place_id: string; kind: 'direct' | 'group'; name: string | null }): PluginMessagePlace =>
  ({ id: row.place_id, kind: row.kind, ...(row.name ? { name: row.name } : {}) });

export class IntegrationAccess {
  constructor(private readonly db: Database.Database) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS access_owners (
        connection_id TEXT PRIMARY KEY REFERENCES connections(id) ON DELETE CASCADE,
        sender_id TEXT NOT NULL, name TEXT, at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS access_claims (
        connection_id TEXT PRIMARY KEY REFERENCES connections(id) ON DELETE CASCADE,
        code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS access_places (
        connection_id TEXT NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
        place_id TEXT NOT NULL, name TEXT, kind TEXT NOT NULL, members TEXT NOT NULL, post INTEGER NOT NULL,
        PRIMARY KEY (connection_id, place_id)
      );
      CREATE TABLE IF NOT EXISTS access_people (
        connection_id TEXT NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
        place_id TEXT NOT NULL, sender_id TEXT NOT NULL, sender_name TEXT, place_name TEXT, place_kind TEXT NOT NULL,
        status TEXT NOT NULL, at INTEGER NOT NULL, notified_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (connection_id, place_id, sender_id)
      );
    `);
  }

  owner(connectionId: string): PluginMessageSender | undefined {
    const row = this.db.prepare('SELECT sender_id,name FROM access_owners WHERE connection_id=?').get(connectionId) as { sender_id: string; name: string | null } | undefined;
    return row && { id: row.sender_id, ...(row.name ? { name: row.name } : {}) };
  }
  isOwner(connectionId: string, senderId: string | undefined): boolean {
    return senderId !== undefined && this.owner(connectionId)?.id === senderId;
  }

  /** A fresh one-use code; an earlier one stops working. Only its hash is kept. */
  startClaim(connectionId: string, now = Date.now()): { code: string; expiresAt: number } {
    const group = () => Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
    const code = `TIMON-${group()}-${group()}-${group()}`;
    const expiresAt = now + CLAIM_TTL_MS;
    this.db.prepare(`INSERT INTO access_claims VALUES (?,?,?)
      ON CONFLICT(connection_id) DO UPDATE SET code_hash=excluded.code_hash,expires_at=excluded.expires_at`).run(connectionId, digest(code), expiresAt);
    return { code, expiresAt };
  }
  claimOpen(connectionId: string, now = Date.now()): number | null {
    const row = this.db.prepare('SELECT expires_at FROM access_claims WHERE connection_id=? AND expires_at>?').get(connectionId, now) as { expires_at: number } | undefined;
    return row?.expires_at ?? null;
  }
  /** The message carries the open code: its sender becomes the owner, once. */
  claimWithText(connectionId: string, sender: PluginMessageSender, text: string, now = Date.now()): boolean {
    const code = text.length <= 400 ? CODE.exec(text)?.[0] : undefined;
    return code !== undefined && this.spendClaim(connectionId, sender, digest(code), now);
  }
  /** The platform proved who opened the link Timon showed: any claim still open. */
  claimByLink(connectionId: string, sender: PluginMessageSender, now = Date.now()): boolean {
    return this.spendClaim(connectionId, sender, null, now);
  }
  private spendClaim(connectionId: string, sender: PluginMessageSender, hash: string | null, now: number): boolean {
    return this.db.transaction(() => {
      const spent = this.db.prepare('DELETE FROM access_claims WHERE connection_id=? AND expires_at>? AND (? IS NULL OR code_hash=?)')
        .run(connectionId, now, hash, hash).changes > 0;
      if (!spent) return false;
      this.db.prepare(`INSERT INTO access_owners VALUES (?,?,?,?)
        ON CONFLICT(connection_id) DO UPDATE SET sender_id=excluded.sender_id,name=excluded.name,at=excluded.at`)
        .run(connectionId, sender.id, sender.name ?? null, now);
      // What this person asked for before is settled.
      this.db.prepare("DELETE FROM access_people WHERE connection_id=? AND sender_id=? AND status!='allowed'").run(connectionId, sender.id);
      return true;
    }).immediate();
  }
  forgetOwner(connectionId: string): boolean {
    return this.db.prepare('DELETE FROM access_owners WHERE connection_id=?').run(connectionId).changes > 0;
  }

  /** Whether somebody may write there now, asking nothing and leaving no request behind. */
  allows(connectionId: string, senderId: string, place: PluginMessagePlace): boolean {
    if (this.isOwner(connectionId, senderId)) return true;
    const person = this.db.prepare('SELECT status FROM access_people WHERE connection_id=? AND place_id=? AND sender_id=?')
      .get(connectionId, place.id, senderId) as { status: PersonStatus } | undefined;
    if (person?.status === 'allowed') return true;
    return person?.status !== 'refused' && place.kind === 'group' && this.place(connectionId, place.id)?.members === 'everyone';
  }

  /** Decides on a sender. A stranger leaves a request, never their words. */
  check(connectionId: string, sender: PluginMessageSender, place: PluginMessagePlace, now = Date.now()): AccessVerdict {
    if (this.isOwner(connectionId, sender.id)) return { allowed: true, owner: true };
    return this.db.transaction((): AccessVerdict => {
      const person = this.db.prepare('SELECT status,notified_at FROM access_people WHERE connection_id=? AND place_id=? AND sender_id=?')
        .get(connectionId, place.id, sender.id) as { status: PersonStatus; notified_at: number } | undefined;
      if (person?.status === 'allowed') return { allowed: true, owner: false };
      if (person?.status === 'refused') return { allowed: false, asked: false, notify: false };
      // "Everyone" never applies to a direct chat: it has one person, allowed by name.
      if (place.kind === 'group' && this.place(connectionId, place.id)?.members === 'everyone') return { allowed: true, owner: false };
      if (person) {
        const notify = now - person.notified_at >= NOTIFY_EVERY_MS;
        if (notify) this.db.prepare('UPDATE access_people SET notified_at=? WHERE connection_id=? AND place_id=? AND sender_id=?').run(now, connectionId, place.id, sender.id);
        return { allowed: false, asked: false, notify };
      }
      const waiting = this.db.prepare("SELECT COUNT(*) AS n FROM access_people WHERE connection_id=? AND status='requested'").get(connectionId) as { n: number };
      if (waiting.n >= MAX_REQUESTS) return { allowed: false, asked: false, notify: false };
      // The same person asking in ten groups gets one notice a day, not ten.
      const last = this.db.prepare('SELECT MAX(notified_at) AS at FROM access_people WHERE connection_id=? AND sender_id=?').get(connectionId, sender.id) as { at: number | null };
      const notify = now - (last.at ?? 0) >= NOTIFY_EVERY_MS;
      this.db.prepare("INSERT INTO access_people VALUES (?,?,?,?,?,?,'requested',?,?)")
        .run(connectionId, place.id, sender.id, sender.name ?? null, place.name ?? null, place.kind, now, notify ? now : last.at ?? 0);
      return { allowed: false, asked: true, notify };
    }).immediate();
  }

  /** A person's answer to a request, or a change of mind. False when nobody by that id is known there. */
  decide(connectionId: string, placeId: string, senderId: string, decision: 'allow' | 'refuse' | 'forget', now = Date.now()): boolean {
    return this.db.transaction(() => {
      if (decision === 'forget') {
        return this.db.prepare('DELETE FROM access_people WHERE connection_id=? AND place_id=? AND sender_id=?').run(connectionId, placeId, senderId).changes > 0;
      }
      if (decision === 'allow') {
        const allowed = this.db.prepare("SELECT COUNT(*) AS n FROM access_people WHERE connection_id=? AND status='allowed'").get(connectionId) as { n: number };
        if (allowed.n >= MAX_PEOPLE) throw new IntegrationQueueError(409, `At most ${MAX_PEOPLE} people per connection`);
      }
      return this.db.prepare('UPDATE access_people SET status=?,at=? WHERE connection_id=? AND place_id=? AND sender_id=?')
        .run(decision === 'allow' ? 'allowed' : 'refused', now, connectionId, placeId, senderId).changes > 0;
    }).immediate();
  }

  place(connectionId: string, placeId: string): PluginConnectionPlace | undefined {
    const row = this.db.prepare('SELECT * FROM access_places WHERE connection_id=? AND place_id=?').get(connectionId, placeId) as PlaceRow | undefined;
    return row && { ...shownPlace(row), members: row.members, post: row.post === 1 };
  }
  places(connectionId: string): PluginConnectionPlace[] {
    return (this.db.prepare('SELECT * FROM access_places WHERE connection_id=? ORDER BY name,place_id').all(connectionId) as PlaceRow[])
      .map((row) => ({ ...shownPlace(row), members: row.members, post: row.post === 1 }));
  }
  putPlace(connectionId: string, place: PluginConnectionPlace): void {
    if (place.kind === 'direct' && place.members === 'everyone') throw new IntegrationQueueError(400, 'A direct chat has no members to open');
    this.db.transaction(() => {
      if (!this.place(connectionId, place.id)) {
        const { n } = this.db.prepare('SELECT COUNT(*) AS n FROM access_places WHERE connection_id=?').get(connectionId) as { n: number };
        if (n >= MAX_PLACES) throw new IntegrationQueueError(409, `At most ${MAX_PLACES} places per connection`);
      }
      this.db.prepare(`INSERT INTO access_places VALUES (?,?,?,?,?,?)
        ON CONFLICT(connection_id,place_id) DO UPDATE SET name=excluded.name,kind=excluded.kind,members=excluded.members,post=excluded.post`)
        .run(connectionId, place.id, place.name ?? null, place.kind, place.members, place.post ? 1 : 0);
    }).immediate();
  }
  removePlace(connectionId: string, placeId: string): boolean {
    return this.db.prepare('DELETE FROM access_places WHERE connection_id=? AND place_id=?').run(connectionId, placeId).changes > 0;
  }

  read(connectionId: string): PluginConnectionAccess {
    const people = (status: PersonStatus): PluginConnectionPerson[] =>
      (this.db.prepare('SELECT * FROM access_people WHERE connection_id=? AND status=? ORDER BY at DESC,sender_id').all(connectionId, status) as PersonRow[])
        .map((row) => ({
          id: row.sender_id, name: row.sender_name, at: row.at,
          place: shownPlace({ place_id: row.place_id, kind: row.place_kind, name: row.place_name }),
        }));
    const owner = this.owner(connectionId);
    return {
      owner: owner ? { id: owner.id, name: owner.name ?? null } : null,
      places: this.places(connectionId), people: people('allowed'), requests: people('requested'), refused: people('refused'),
    };
  }
}
