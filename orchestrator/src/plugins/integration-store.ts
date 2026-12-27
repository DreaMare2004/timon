import Database from 'better-sqlite3';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { IntegrationAccess } from './integration-access.js';
import { IntegrationQueueError } from './integration-error.js';
import type { ReplyFiles } from './integration-replies.js';
import type { IntegrationConversation, StoredAttachment, StoredMessage } from './integration-inbound.js';
import type { PluginJsonValue, PluginMessagePlace, PluginMessagingConnection, PluginReplyStatus } from './integration-types.js';

export { IntegrationQueueError };
export type IntegrationReceipt = {
  id: string;
  connection_id: string;
  external_id: string;
  connection: string;
  message: string;
  stage: 'inbox' | 'reply' | 'delivered';
  mission_id: string | null;
  reply_text: string | null;
  reply_files: string | null;
  checkpoint: string;
  attempts: number;
  next_at: number;
  lease: string | null;
  lease_until: number;
  created_at: number;
  /** When the retries gave up; 0 while the receipt is still in the queue. */
  failed_at: number;
  /** Scrubbed reason of the last failure, for whoever diagnoses it. */
  last_error: string | null;
  /** Messages of one connection with the same key follow each other in one mission. Null: a mission of its own. */
  conversation_key: string | null;
  /** How the turn ended; `stopped` is written when someone asks for it, before the turn ends. */
  outcome: PluginReplyStatus | null;
};
/** A receipt `listTroubled` returns: delivered ones are never in trouble. */
export type TroubledReceipt = IntegrationReceipt & { stage: 'inbox' | 'reply' };
export type IntegrationReceiptCounts = { queued: number; retrying: number; failed: number };
export type IntegrationReceiptStatus = 'failed' | 'retrying';
const retryDelay = (attempts: number) => Math.min(300_000, 1000 * 2 ** Math.min(attempts, 9));
/** An HTML card sent through a connection: what a tap on it is checked against, and where it goes on. */
export type SentCard = {
  id: string;
  connectionId: string;
  missionId: string;
  agent: string;
  title: string;
  conversationKey: string | null;
  replyContext: PluginJsonValue;
  /** The sender of the message the card answered; null when the transport named none. */
  authorId: string | null;
  place: PluginMessagePlace | null;
};
/** The oldest cards of a connection stop taking taps past this. */
const MAX_CARDS_PER_CONNECTION = 500;

// Longer than the maximum bounded read + transport call (30s + 5min).
const LEASE_MS = 360_000;
/** About 24 h of the delays above: long enough to outlast a provider outage. */
export const RECEIPT_MAX_ATTEMPTS = 295;
const MAX_LIVE_RECEIPTS = 10_000;
// A failed receipt leaves the live bound, or a dead transport would end up
// refusing every other connection's traffic. Per connection, so that one noisy
// connection cannot push out what another still has to replay.
const MAX_FAILED_PER_CONNECTION = 1_000;
// Files wait in the database until their turn is sent. Per connection first, so
// that one busy group cannot refuse the files of every other connection.
const MAX_WAITING_FILE_BYTES = { connection: 100 * 1024 * 1024, total: 400 * 1024 * 1024 };
/** A reply in this much trouble no longer holds back the next ones of its conversation. */
const REPLY_BLOCKS_BELOW_ATTEMPTS = 3;

/** Daemon-owned WAL store. Opening/importing the SDK itself never opens this file. */
export class IntegrationStore {
  readonly db: Database.Database;
  readonly access: IntegrationAccess;
  constructor(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path);
    // A file that is not a database fails on the first pragma, after the open: close it,
    // or the handle outlives the error and Windows refuses to rename or delete the file.
    try {
      chmodSync(path, 0o600);
      this.db.pragma('busy_timeout = 5000');
      this.db.pragma('journal_mode = WAL');
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS connections (
          id TEXT PRIMARY KEY, plugin_id TEXT NOT NULL, owner_user_id TEXT NOT NULL,
          enabled INTEGER NOT NULL, definition TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS connection_owners ON connections(plugin_id, owner_user_id);
        CREATE TABLE IF NOT EXISTS receipts (
          id TEXT PRIMARY KEY, connection_id TEXT NOT NULL REFERENCES connections(id),
          external_id TEXT NOT NULL, connection TEXT NOT NULL, message TEXT NOT NULL,
          stage TEXT NOT NULL DEFAULT 'inbox', mission_id TEXT, reply_text TEXT,
          checkpoint TEXT NOT NULL DEFAULT 'null', attempts INTEGER NOT NULL DEFAULT 0,
          next_at INTEGER NOT NULL DEFAULT 0, lease TEXT, lease_until INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL, failed_at INTEGER NOT NULL DEFAULT 0, last_error TEXT,
          UNIQUE(connection_id, external_id)
        );
        CREATE INDEX IF NOT EXISTS receipt_due ON receipts(stage,next_at,lease_until);
        CREATE INDEX IF NOT EXISTS receipt_rate ON receipts(connection_id,created_at);
      `);
      const columns = (this.db.pragma('table_info(receipts)') as { name: string }[]).map((column) => column.name);
      if (!columns.includes('failed_at')) this.db.exec('ALTER TABLE receipts ADD COLUMN failed_at INTEGER NOT NULL DEFAULT 0');
      if (!columns.includes('last_error')) this.db.exec('ALTER TABLE receipts ADD COLUMN last_error TEXT');
      if (!columns.includes('conversation_key')) this.db.exec('ALTER TABLE receipts ADD COLUMN conversation_key TEXT');
      if (!columns.includes('outcome')) this.db.exec('ALTER TABLE receipts ADD COLUMN outcome TEXT');
      if (!columns.includes('reply_files')) this.db.exec('ALTER TABLE receipts ADD COLUMN reply_files TEXT');
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS receipt_failed ON receipts(connection_id,failed_at) WHERE failed_at>0;
        CREATE INDEX IF NOT EXISTS receipt_open ON receipts(connection_id,created_at) WHERE stage!='delivered';
        CREATE INDEX IF NOT EXISTS receipt_conversation ON receipts(connection_id,conversation_key) WHERE stage!='delivered';
        CREATE INDEX IF NOT EXISTS receipt_mission ON receipts(mission_id) WHERE stage='reply';
        CREATE TABLE IF NOT EXISTS conversations (
          connection_id TEXT NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
          conversation_key TEXT NOT NULL, mission_id TEXT NOT NULL, agent TEXT NOT NULL, last_at INTEGER NOT NULL,
          PRIMARY KEY (connection_id, conversation_key)
        );
        CREATE INDEX IF NOT EXISTS conversation_mission ON conversations(mission_id);
        CREATE TABLE IF NOT EXISTS attachments (
          receipt_id TEXT NOT NULL REFERENCES receipts(id) ON DELETE CASCADE, n INTEGER NOT NULL,
          name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL,
          PRIMARY KEY (receipt_id, n)
        );
        CREATE TABLE IF NOT EXISTS cards (
          connection_id TEXT NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
          id TEXT NOT NULL, card TEXT NOT NULL, at INTEGER NOT NULL,
          PRIMARY KEY (connection_id, id)
        );
      `);
      this.db.pragma('foreign_keys = ON');
      this.access = new IntegrationAccess(this.db);
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  getConnection(id: string): PluginMessagingConnection | undefined {
    const row = this.db.prepare('SELECT definition FROM connections WHERE id=?').get(id) as { definition: string } | undefined;
    return row ? JSON.parse(row.definition) as PluginMessagingConnection : undefined;
  }
  listConnections(pluginId: string, ownerUserId: string): PluginMessagingConnection[] {
    return (this.db.prepare('SELECT definition FROM connections WHERE plugin_id=? AND owner_user_id=? ORDER BY id')
      .all(pluginId, ownerUserId) as { definition: string }[]).map((row) => JSON.parse(row.definition) as PluginMessagingConnection);
  }
  /** Every plugin's connections of one account, or all of them when `ownerUserId` is null. */
  connectionsOf(ownerUserId: string | null): PluginMessagingConnection[] {
    const rows = ownerUserId === null
      ? this.db.prepare('SELECT definition FROM connections ORDER BY id').all()
      : this.db.prepare('SELECT definition FROM connections WHERE owner_user_id=? ORDER BY id').all(ownerUserId);
    return (rows as { definition: string }[]).map((row) => JSON.parse(row.definition) as PluginMessagingConnection);
  }
  createConnection(connection: PluginMessagingConnection): void {
    this.db.prepare('INSERT INTO connections VALUES (?,?,?,?,?)')
      .run(connection.id, connection.pluginId, connection.identity.ownerUserId, connection.enabled ? 1 : 0, JSON.stringify(connection));
  }
  updateConnection(connection: PluginMessagingConnection, previousRevision: number): void {
    this.db.transaction(() => {
      const old = this.getConnection(connection.id);
      if (!old || old.revision !== previousRevision || old.pluginId !== connection.pluginId
        || old.identity.ownerUserId !== connection.identity.ownerUserId || old.transport !== connection.transport) {
        throw new IntegrationQueueError(409, 'Connection changed; reload before updating');
      }
      this.db.prepare('UPDATE connections SET enabled=?, definition=? WHERE id=?')
        .run(connection.enabled ? 1 : 0, JSON.stringify(connection), connection.id);
    }).immediate();
  }
  /** Everything the connection left here goes with it: receipts, files, conversations, people, places. */
  removeConnection(id: string): boolean {
    return this.db.transaction(() => {
      this.db.prepare('DELETE FROM receipts WHERE connection_id=?').run(id);
      return this.db.prepare('DELETE FROM connections WHERE id=?').run(id).changes > 0;
    }).immediate();
  }

  accept(connection: PluginMessagingConnection, message: StoredMessage, now = Date.now()): IntegrationReceipt {
    return this.acceptInbound(connection, message, {}, now).receipt;
  }
  findReceipt(connectionId: string, externalId: string): IntegrationReceipt | undefined {
    return this.db.prepare('SELECT * FROM receipts WHERE connection_id=? AND external_id=?').get(connectionId, externalId) as IntegrationReceipt | undefined;
  }
  /**
   * The message carries the open code: its sender becomes the owner. The code
   * and the receipt go together, so the same message offered again is a
   * duplicate, not the owner's first words. Neither code nor text is kept.
   */
  claimOwner(connection: PluginMessagingConnection, message: StoredMessage): boolean {
    const { sender, externalId, text } = message;
    if (!sender) return false;
    return this.db.transaction(() => {
      if (!this.access.claimWithText(connection.id, sender, text)) return false;
      this.acceptInbound(connection, { externalId, text: '', replyContext: null }, { settled: true });
      return true;
    }).immediate();
  }
  /** The message was the answer to a question of that mission: no turn of its own. False once the worker took it. */
  settleAnswer(id: string, missionId: string): boolean {
    return this.db.prepare("UPDATE receipts SET stage='delivered',mission_id=? WHERE id=? AND stage='inbox' AND lease IS NULL")
      .run(missionId, id).changes > 0;
  }
  /** `settled`: the message needs no turn, only its place in the deduplication. */
  acceptInbound(
    connection: PluginMessagingConnection, message: StoredMessage,
    options: { attachments?: readonly StoredAttachment[]; settled?: boolean } = {}, now = Date.now(),
  ): { receipt: IntegrationReceipt; fresh: boolean } {
    const { attachments = [], settled = false } = options;
    return this.db.transaction(() => {
      const current = this.getConnection(connection.id);
      if (!current?.enabled || current.revision !== connection.revision) throw new IntegrationQueueError(409, 'Connection changed during authentication');
      const existing = this.findReceipt(connection.id, message.externalId);
      if (existing) return { receipt: existing, fresh: false };
      if (this.liveCount() >= MAX_LIVE_RECEIPTS) throw new IntegrationQueueError(503, 'Integration queue full');
      const recent = this.db.prepare('SELECT COUNT(*) AS n FROM receipts WHERE connection_id=? AND created_at>?')
        .get(connection.id, now - 60_000) as { n: number };
      if (recent.n >= 30) throw new IntegrationQueueError(429, 'Connection rate limited');
      if (attachments.length) this.assertFileRoom(connection.id, attachments);
      const id = randomUUID();
      this.db.prepare(`INSERT INTO receipts(id,connection_id,external_id,connection,message,created_at,conversation_key,stage)
        VALUES (?,?,?,?,?,?,?,?)`)
        .run(id, connection.id, message.externalId, JSON.stringify(connection), JSON.stringify(message), now,
          message.conversationKey ?? null, settled ? 'delivered' : 'inbox');
      const insert = this.db.prepare('INSERT INTO attachments VALUES (?,?,?,?,?,?)');
      attachments.forEach((file, n) => insert.run(id, n, file.name, file.mime, file.data.byteLength, file.data));
      return { receipt: this.getReceipt(id)!, fresh: true };
    }).immediate();
  }
  private assertFileRoom(connectionId: string, files: readonly StoredAttachment[]): void {
    const added = files.reduce((sum, file) => sum + file.data.byteLength, 0);
    const { total, own } = this.db.prepare(`SELECT COALESCE(SUM(a.size),0) AS total,
        COALESCE(SUM(CASE WHEN r.connection_id=? THEN a.size END),0) AS own
      FROM attachments a JOIN receipts r ON r.id=a.receipt_id`).get(connectionId) as { total: number; own: number };
    if (own + added > MAX_WAITING_FILE_BYTES.connection || total + added > MAX_WAITING_FILE_BYTES.total) {
      throw new IntegrationQueueError(503, 'Too many files waiting');
    }
  }
  attachments(receiptId: string): StoredAttachment[] {
    return this.db.prepare('SELECT name,mime,data FROM attachments WHERE receipt_id=? ORDER BY n').all(receiptId) as StoredAttachment[];
  }

  conversation(connectionId: string, key: string): IntegrationConversation | undefined {
    return this.db.prepare('SELECT mission_id,agent,last_at FROM conversations WHERE connection_id=? AND conversation_key=?')
      .get(connectionId, key) as IntegrationConversation | undefined;
  }
  /** The turn under way in a conversation: sent to the agent, its answer not read yet. */
  currentTurn(connectionId: string, key: string): IntegrationReceipt | undefined {
    return this.db.prepare(`SELECT * FROM receipts WHERE connection_id=? AND conversation_key=? AND stage='reply'
      AND reply_text IS NULL AND failed_at=0 ORDER BY rowid LIMIT 1`).get(connectionId, key) as IntegrationReceipt | undefined;
  }
  turnOfMission(missionId: string): IntegrationReceipt | undefined {
    return this.db.prepare(`SELECT * FROM receipts WHERE mission_id=? AND stage='reply'
      AND reply_text IS NULL AND failed_at=0 ORDER BY rowid LIMIT 1`).get(missionId) as IntegrationReceipt | undefined;
  }
  markStopped(id: string): void {
    this.db.prepare("UPDATE receipts SET outcome='stopped' WHERE id=? AND stage='reply' AND reply_text IS NULL").run(id);
  }
  /** The mission moved: look again now at what waits on it, instead of at the next poll. */
  wake(missionId: string): void {
    this.db.prepare("UPDATE receipts SET next_at=0 WHERE mission_id=? AND stage='reply' AND attempts=0 AND failed_at=0").run(missionId);
    this.db.prepare(`UPDATE receipts SET next_at=0 WHERE stage='inbox' AND attempts=0 AND failed_at=0
      AND (connection_id,conversation_key) IN (SELECT connection_id,conversation_key FROM conversations WHERE mission_id=?)`).run(missionId);
  }
  private liveCount(): number {
    return (this.db.prepare("SELECT COUNT(*) AS n FROM receipts WHERE stage!='delivered' AND failed_at=0").get() as { n: number }).n;
  }
  getReceipt(id: string): IntegrationReceipt | undefined {
    return this.db.prepare('SELECT * FROM receipts WHERE id=?').get(id) as IntegrationReceipt | undefined;
  }
  /**
   * The next receipt to work on. In a conversation, a message waits for the
   * turns before it to end, and a reply for the replies before it to be sent,
   * unless one of those keeps failing. One that gave up holds nothing back.
   */
  claim(stage: 'inbox' | 'reply', now = Date.now()): IntegrationReceipt | undefined {
    const earlier = stage === 'inbox' ? "(e.stage='inbox' OR (e.stage='reply' AND e.reply_text IS NULL))"
      : `e.stage='reply' AND e.attempts<${REPLY_BLOCKS_BELOW_ATTEMPTS}`;
    return this.db.transaction(() => {
      const row = this.db.prepare(`SELECT r.* FROM receipts r JOIN connections c ON c.id=r.connection_id
        WHERE r.stage=? AND r.next_at<=? AND r.lease_until<=? AND r.failed_at=0 AND c.enabled=1
        AND (r.conversation_key IS NULL OR NOT EXISTS (SELECT 1 FROM receipts e WHERE e.connection_id=r.connection_id
          AND e.conversation_key=r.conversation_key AND e.rowid<r.rowid AND e.failed_at=0 AND e.stage!='delivered' AND ${earlier}))
        ORDER BY r.next_at,r.created_at,r.rowid LIMIT 1`).get(stage, now, now) as IntegrationReceipt | undefined;
      if (!row) return;
      const lease = randomUUID();
      this.db.prepare('UPDATE receipts SET lease=?,lease_until=? WHERE id=?').run(lease, now + LEASE_MS, row.id);
      return { ...row, lease, lease_until: now + LEASE_MS };
    }).immediate();
  }
  attachMission(row: IntegrationReceipt, missionId: string, now = Date.now()): boolean {
    return this.db.transaction(() => {
      const attached = this.db.prepare(`UPDATE receipts SET mission_id=?,stage='reply',attempts=0,last_error=NULL,next_at=0,lease=NULL,lease_until=0
        WHERE id=? AND stage='inbox' AND lease=? AND lease_until>?`).run(missionId, row.id, row.lease, now).changes > 0;
      if (!attached) return false;
      this.db.prepare('DELETE FROM attachments WHERE receipt_id=?').run(row.id);
      if (row.conversation_key !== null) {
        const { agent } = JSON.parse(row.connection) as PluginMessagingConnection;
        this.db.prepare(`INSERT INTO conversations VALUES (?,?,?,?,?) ON CONFLICT(connection_id,conversation_key)
          DO UPDATE SET mission_id=excluded.mission_id,agent=excluded.agent,last_at=excluded.last_at`)
          .run(row.connection_id, row.conversation_key, missionId, agent, now);
      }
      return true;
    }).immediate();
  }
  /** Ends a conversation: the next message opens a mission. `notice` is the reply of the message that asked for it. */
  resetConversation(row: IntegrationReceipt, notice: string, now = Date.now()): boolean {
    return this.db.transaction(() => {
      const done = this.db.prepare(`UPDATE receipts SET stage='reply',reply_text=?,outcome='done',attempts=0,last_error=NULL,next_at=0,lease=NULL,lease_until=0
        WHERE id=? AND stage='inbox' AND lease=? AND lease_until>?`).run(notice, row.id, row.lease, now).changes > 0;
      if (done) this.db.prepare('DELETE FROM conversations WHERE connection_id=? AND conversation_key=?').run(row.connection_id, row.conversation_key);
      return done;
    }).immediate();
  }
  saveReplyText(row: IntegrationReceipt, text: string, files: ReplyFiles | null, outcome: PluginReplyStatus, now = Date.now()): boolean {
    return this.db.transaction(() => {
      const saved = this.db.prepare(`UPDATE receipts SET reply_text=?,reply_files=?,outcome=COALESCE(outcome,?)
        WHERE id=? AND stage='reply' AND reply_text IS NULL AND lease=? AND lease_until>?`)
        .run(text, files && JSON.stringify(files), outcome, row.id, row.lease, now).changes > 0;
      // The delay of inactivity runs from the answer, not from a question that took an hour.
      if (saved && row.conversation_key !== null) {
        this.db.prepare('UPDATE conversations SET last_at=? WHERE connection_id=? AND conversation_key=? AND mission_id=?')
          .run(now, row.connection_id, row.conversation_key, row.mission_id);
      }
      return saved;
    }).immediate();
  }
  /** Written before the card leaves: its first tap may arrive before the platform's answer. */
  putCard(card: SentCard, now = Date.now()): void {
    this.db.transaction(() => {
      this.db.prepare('INSERT OR REPLACE INTO cards VALUES (?,?,?,?)').run(card.connectionId, card.id, JSON.stringify(card), now);
      this.db.prepare(`DELETE FROM cards WHERE connection_id=? AND id IN (
        SELECT id FROM cards WHERE connection_id=? ORDER BY at DESC,rowid DESC LIMIT -1 OFFSET ?)`)
        .run(card.connectionId, card.connectionId, MAX_CARDS_PER_CONNECTION);
    }).immediate();
  }
  /** Only ever a card of this connection. */
  card(connectionId: string, id: string): SentCard | undefined {
    const row = this.db.prepare('SELECT card FROM cards WHERE connection_id=? AND id=?').get(connectionId, id) as { card: string } | undefined;
    return row && JSON.parse(row.card) as SentCard;
  }
  forgetCard(connectionId: string, id: string): void {
    this.db.prepare('DELETE FROM cards WHERE connection_id=? AND id=?').run(connectionId, id);
  }
  pruneCards(cutoff: number): number {
    return this.db.prepare('DELETE FROM cards WHERE at<?').run(cutoff).changes;
  }

  /** A crash after the platform accepted a file must leave a notice, never a second upload. */
  startFile(row: IntegrationReceipt, rest: ReplyFiles): boolean {
    return this.saveProgress(row, { ...rest, missed: true });
  }
  /** What is left to send, written before a step that is taken once. */
  saveProgress(row: IntegrationReceipt, rest: ReplyFiles): boolean {
    return this.db.prepare(`UPDATE receipts SET reply_files=? WHERE id=? AND stage='reply' AND lease=? AND lease_until>?`)
      .run(JSON.stringify(rest), row.id, row.lease, Date.now()).changes > 0;
  }
  saveDelivery(row: IntegrationReceipt, checkpoint: PluginJsonValue, done: boolean, files: ReplyFiles | null, now = Date.now()): boolean {
    return this.db.prepare(`UPDATE receipts SET checkpoint=?,reply_files=?,stage=?,attempts=0,last_error=NULL,next_at=?,lease=NULL,lease_until=0
      WHERE id=? AND stage='reply' AND lease=? AND lease_until>?`)
      .run(JSON.stringify(checkpoint), !done && files ? JSON.stringify(files) : null, done ? 'delivered' : 'reply', now, row.id, row.lease, now).changes > 0;
  }
  /** Puts a claimed receipt back. Returns true when this failure used up its retries. */
  defer(row: IntegrationReceipt, failed: boolean, now = Date.now(), error: string | null = null): boolean {
    const givenUp = failed && row.attempts + 1 >= RECEIPT_MAX_ATTEMPTS;
    return this.db.transaction(() => {
      const changes = this.db.prepare(`UPDATE receipts SET attempts=attempts+?,next_at=?,lease=NULL,lease_until=0,
        last_error=COALESCE(?,last_error),failed_at=?
        WHERE id=? AND stage=? AND lease=? AND lease_until>?`)
        .run(failed ? 1 : 0, now + (failed ? retryDelay(row.attempts) : 5000), error, givenUp ? now : 0, row.id, row.stage, row.lease, now).changes;
      if (!changes || !givenUp) return false;
      this.db.prepare(`DELETE FROM receipts WHERE id IN (
        SELECT id FROM receipts WHERE connection_id=? AND failed_at>0
        ORDER BY failed_at DESC,rowid DESC LIMIT -1 OFFSET ?)`).run(row.connection_id, MAX_FAILED_PER_CONNECTION);
      return true;
    }).immediate();
  }

  /** What is still on its way for one connection, delivered receipts aside. */
  receiptCounts(connectionId: string): IntegrationReceiptCounts {
    return this.db.prepare(`SELECT COALESCE(SUM(failed_at>0),0) AS failed,
        COALESCE(SUM(failed_at=0 AND attempts>0),0) AS retrying,
        COALESCE(SUM(failed_at=0 AND attempts=0),0) AS queued
      FROM receipts WHERE connection_id=? AND stage!='delivered'`).get(connectionId) as IntegrationReceiptCounts;
  }
  /** Receipts someone may have to act on, failed first, newest first. */
  listTroubled(connectionId: string, status: IntegrationReceiptStatus | null, limit: number): TroubledReceipt[] {
    const filter = status === 'failed' ? 'failed_at>0' : status === 'retrying' ? 'failed_at=0 AND attempts>0' : '(failed_at>0 OR attempts>0)';
    return this.db.prepare(`SELECT * FROM receipts WHERE connection_id=? AND stage!='delivered' AND ${filter}
      ORDER BY failed_at>0 DESC,created_at DESC,rowid DESC LIMIT ?`).all(connectionId, limit) as TroubledReceipt[];
  }
  /**
   * Sends a failed or waiting receipt back to the worker, at the stage it
   * reached: a mission already created is not created again, and a reply
   * already partly sent resumes from its checkpoint. One still being processed
   * is left alone. Returns false when there is nothing to replay.
   */
  replay(id: string, now = Date.now()): boolean {
    return this.db.transaction(() => {
      const row = this.getReceipt(id);
      if (!row || row.stage === 'delivered' || !(row.failed_at > 0 || row.attempts > 0) || row.lease_until > now) return false;
      if (row.failed_at > 0 && this.liveCount() >= MAX_LIVE_RECEIPTS) throw new IntegrationQueueError(503, 'Integration queue full');
      this.db.prepare('UPDATE receipts SET failed_at=0,attempts=0,next_at=?,lease=NULL,lease_until=0 WHERE id=?').run(now, id);
      return true;
    }).immediate();
  }
  /** `replay` for every failed receipt of a connection. Returns how many went back. */
  replayFailed(connectionId: string, now = Date.now()): number {
    return this.db.transaction(() => {
      const failed = (this.db.prepare('SELECT COUNT(*) AS n FROM receipts WHERE connection_id=? AND failed_at>0').get(connectionId) as { n: number }).n;
      if (failed && this.liveCount() + failed > MAX_LIVE_RECEIPTS) throw new IntegrationQueueError(503, 'Integration queue full');
      return this.db.prepare('UPDATE receipts SET failed_at=0,attempts=0,next_at=?,lease=NULL,lease_until=0 WHERE connection_id=? AND failed_at>0')
        .run(now, connectionId).changes;
    }).immediate();
  }
  /** Gives up on a failed receipt for good. Only a failed one: the others are still owed. */
  discardFailed(id: string): boolean {
    return this.db.prepare('DELETE FROM receipts WHERE id=? AND failed_at>0').run(id).changes > 0;
  }
  /**
   * Drops delivered receipts older than `cutoff`. A delivered receipt only
   * serves to deduplicate a provider that sends the same message again, which
   * happens within minutes or hours, never months; kept forever they made the
   * file grow with every message (TODO #547). Receipts still on their way are
   * never touched. Short batches: the worker writes to the same file.
   */
  pruneDelivered(cutoff: number, batch = 1000): number {
    return this.pruneBatches(`DELETE FROM receipts WHERE rowid IN (
      SELECT rowid FROM receipts WHERE stage='delivered' AND created_at<? LIMIT ?)`, cutoff, batch);
  }
  /** Drops the receipts that failed before `cutoff`: nobody replayed them in time. */
  pruneFailed(cutoff: number, batch = 1000): number {
    return this.pruneBatches(`DELETE FROM receipts WHERE rowid IN (
      SELECT rowid FROM receipts WHERE failed_at>0 AND failed_at<? LIMIT ?)`, cutoff, batch);
  }
  private pruneBatches(sql: string, cutoff: number, batch: number): number {
    const stmt = this.db.prepare(sql);
    let dropped = 0;
    for (;;) {
      const changes = stmt.run(cutoff, batch).changes;
      dropped += changes;
      if (changes < batch) return dropped;
    }
  }
  close(): void { this.db.close(); }
}
