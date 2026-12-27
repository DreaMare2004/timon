/**
 * The last known valid catalog index and revocation list, kept on disk in the
 * Timon home (`<home>/marketplace/`), so the daemon applies them offline and
 * at boot before any request (CDC F-APP-1, §11: the marketplace down never
 * blocks the boot nor an installed plugin).
 *
 * What is cached is the envelope exactly as served, never a re-serialisation:
 * every load re-runs the full verification, so a cache file altered on disk
 * fails its signature and is ignored like an absent one. The highest `seq`
 * accepted per kind lives apart (`state.json`), so losing or corrupting a
 * cached document does not reopen the door to a replay of an older one.
 *
 * Every write is atomic (temporary file in the same folder, then rename):
 * a crash leaves the previous file or the new one, never half of one.
 *
 * No network here: the caller fetches and hands the body to `accept()`.
 */
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { PLUGIN_PUBLIC_KEYS, type PluginPublicKey } from '../pubkey.js';
import { MARKETPLACE_DOCUMENT_KINDS, type CatalogIndexPayload, type MarketplaceDocumentKind, type PayloadOf } from './contract.js';
import { verifyMarketplaceDocument, type VerifyFailure } from './envelope.js';
import { RevocationIndex, type RevocationSubject, type RevocationVerdict } from './revocation.js';

export const MARKETPLACE_CACHE_DIRNAME = 'marketplace';
const STATE_FILE = 'state.json';

/** `<home>/marketplace`: the cache folder under a Timon home. */
export function marketplaceCacheDir(home: string): string {
  return join(home, MARKETPLACE_CACHE_DIRNAME);
}

/**
 * What is kept: the public index and the revocations, and the index served to
 * this licence. That one is a `catalog-index` like the public one but numbered
 * apart by the site, so it has its own file and its own replay floor.
 */
type Slot = MarketplaceDocumentKind | 'licensed-index';

const DOCUMENT_FILES: { [K in Slot]: string } = {
  'catalog-index': 'catalog-index.json',
  'licensed-index': 'licensed-index.json',
  revocations: 'revocations.json',
};

const SeqOrNull = z.number().int().positive().nullable().catch(null);
const PersistedState = z.object({
  lastSeq: z.object({ 'catalog-index': SeqOrNull, revocations: SeqOrNull, 'licensed-index': SeqOrNull.optional() }).catch({ 'catalog-index': null, revocations: null }),
});
type PersistedState = z.infer<typeof PersistedState>;

export type MarketplaceStoreDeps = {
  /** The cache folder, `marketplaceCacheDir(TIMON_HOME)` in the daemon. */
  dir: string;
  /** The key registry; the marketplace keys are picked from it. */
  keys?: () => readonly PluginPublicKey[];
  now?: () => Date;
};

type Held<K extends MarketplaceDocumentKind> = {
  payload: PayloadOf<K>;
  keyId: string;
  source: 'cache' | 'network';
};

export type DocumentStatus = {
  /** Null when no valid document is known. */
  seq: number | null;
  keyId: string | null;
  expiresAt: string | null;
  /** Past its `expiresAt`: still applied, worth a warning. */
  expired: boolean;
  /** Where the held document came from in this process. */
  source: 'cache' | 'network' | null;
  /** The highest `seq` ever accepted for this kind, held or not. */
  lastSeq: number | null;
};

export type StoreWarning = {
  kind: MarketplaceDocumentKind;
  code: 'cache_ignored' | 'expired' | 'entries_skipped' | 'cache_write_failed';
  message: string;
};

export type AcceptResult =
  | { ok: true; kind: MarketplaceDocumentKind; seq: number; expired: boolean; changed: boolean; warnings: StoreWarning[] }
  | { ok: false; kind: MarketplaceDocumentKind; reason: VerifyFailure; message: string };

export class MarketplaceDocumentStore {
  private held: { 'catalog-index': Held<'catalog-index'> | null; 'licensed-index': Held<'catalog-index'> | null; revocations: Held<'revocations'> | null } = {
    'catalog-index': null,
    'licensed-index': null,
    revocations: null,
  };
  private revocationIndex = RevocationIndex.empty();
  private state: PersistedState = { lastSeq: { 'catalog-index': null, revocations: null } };

  constructor(private readonly deps: MarketplaceStoreDeps) {}

  private now(): Date {
    return this.deps.now?.() ?? new Date();
  }

  private keys(): readonly PluginPublicKey[] {
    return this.deps.keys?.() ?? PLUGIN_PUBLIC_KEYS;
  }

  private file(name: string): string {
    return join(this.deps.dir, name);
  }

  private writeAtomically(name: string, data: string | Buffer): void {
    mkdirSync(this.deps.dir, { recursive: true });
    const target = this.file(name);
    const tmp = this.file(`.${name}.${process.pid}.${Date.now()}.tmp`);
    try {
      writeFileSync(tmp, data);
      renameSync(tmp, target);
    } catch (error) {
      try { unlinkSync(tmp); } catch { /* never written, or already renamed */ }
      throw error;
    }
  }

  private readState(): PersistedState {
    try {
      return PersistedState.parse(JSON.parse(readFileSync(this.file(STATE_FILE), 'utf8')) as unknown);
    } catch {
      return { lastSeq: { 'catalog-index': null, revocations: null } };
    }
  }

  private lastSeq(kind: Slot): number | null {
    const persisted = this.state.lastSeq[kind] ?? null;
    const held = this.held[kind]?.payload.seq ?? null;
    if (persisted === null) return held;
    return held === null ? persisted : Math.max(persisted, held);
  }

  private revokedKeyIds(): Set<string> {
    return this.revocationIndex.revokedSigningKeys();
  }

  private hold<K extends MarketplaceDocumentKind>(kind: K, entry: Held<K>, slot: Slot): StoreWarning[] {
    const warnings: StoreWarning[] = [];
    if (kind === 'revocations') {
      const index = RevocationIndex.fromPayload(entry.payload as PayloadOf<'revocations'>);
      this.revocationIndex = index;
      this.held.revocations = entry as Held<'revocations'>;
      if (index.skipped.length > 0) {
        warnings.push({ kind, code: 'entries_skipped', message: `${index.skipped.length} revocation entries could not be read and are not applied` });
      }
      for (const slot of ['catalog-index', 'licensed-index'] as const) {
        const heldIndex = this.held[slot];
        if (!heldIndex || !index.revokedSigningKeys().has(heldIndex.keyId)) continue;
        this.held[slot] = null;
        warnings.push({ kind: 'catalog-index', code: 'cache_ignored', message: `catalog-index dropped: its key ${heldIndex.keyId} is revoked` });
      }
    } else {
      this.held[slot === 'licensed-index' ? slot : 'catalog-index'] = entry as Held<'catalog-index'>;
    }
    return warnings;
  }

  /**
   * Reads the cache: the last state known valid, re-verified. The revocation
   * list first, so a `signing-key` entry already refuses an index signed by
   * that key. Never throws: a missing, unreadable or altered file is ignored.
   */
  load(): StoreWarning[] {
    const warnings: StoreWarning[] = [];
    this.state = this.readState();
    this.held = { 'catalog-index': null, 'licensed-index': null, revocations: null };
    this.revocationIndex = RevocationIndex.empty();
    const now = this.now();
    for (const slot of ['revocations', 'catalog-index', 'licensed-index'] as const) {
      const kind = slot === 'licensed-index' ? 'catalog-index' : slot;
      let raw: Buffer;
      try {
        raw = readFileSync(this.file(DOCUMENT_FILES[slot]));
      } catch {
        continue;
      }
      const verified = verifyMarketplaceDocument(kind, raw, {
        keys: this.keys(),
        now,
        lastSeq: this.state.lastSeq[slot] ?? null,
        revokedKeyIds: kind === 'revocations' ? undefined : this.revokedKeyIds(),
      });
      if (!verified.ok) {
        warnings.push({ kind, code: 'cache_ignored', message: `cached ${kind} ignored (${verified.reason}): ${verified.message}` });
        continue;
      }
      warnings.push(...this.hold(kind, { payload: verified.payload, keyId: verified.keyId, source: 'cache' }, slot));
      if (verified.expired) warnings.push(expiredWarning(kind, verified.payload.expiresAt));
    }
    return warnings;
  }

  /**
   * A body fetched from the site. Verified against the last accepted `seq`
   * and the revoked keys; once accepted it replaces the held document and the
   * cache. A refusal leaves the held document and the cache untouched.
   */
  accept(kind: MarketplaceDocumentKind, raw: string | Buffer): AcceptResult {
    return this.acceptIn(kind, kind, raw);
  }

  /** The index served to this licence: same checks, its own `seq`. Held, it is the one `index()` answers. */
  acceptLicensedIndex(raw: string | Buffer): AcceptResult {
    return this.acceptIn('catalog-index', 'licensed-index', raw);
  }

  /** The licence opens nothing any more: its index goes, its `seq` stays so an older one never comes back. */
  dropLicensedIndex(): boolean {
    const held = this.held['licensed-index'] !== null;
    this.held['licensed-index'] = null;
    try { unlinkSync(this.file(DOCUMENT_FILES['licensed-index'])); } catch { /* already absent */ }
    return held;
  }

  /** Whether `index()` is the one served to this licence. */
  underLicence(): boolean {
    return this.held['licensed-index'] !== null;
  }

  private acceptIn(kind: MarketplaceDocumentKind, slot: Slot, raw: string | Buffer): AcceptResult {
    const verified = verifyMarketplaceDocument(kind, raw, {
      keys: this.keys(),
      now: this.now(),
      lastSeq: this.lastSeq(slot),
      revokedKeyIds: this.revokedKeyIds(),
    });
    if (!verified.ok) return { ok: false, kind, reason: verified.reason, message: verified.message };
    const before = this.held[slot]?.payload.seq ?? null;
    const warnings = this.hold(kind, { payload: verified.payload, keyId: verified.keyId, source: 'network' }, slot);
    if (verified.expired) warnings.push(expiredWarning(kind, verified.payload.expiresAt));
    // The document first, then the floor: a crash between the two leaves a cache at or above its floor.
    try {
      this.writeAtomically(DOCUMENT_FILES[slot], typeof raw === 'string' ? raw : Buffer.from(raw));
      this.state = { lastSeq: { ...this.state.lastSeq, [slot]: Math.max(this.state.lastSeq[slot] ?? 0, verified.payload.seq) } };
      this.writeAtomically(STATE_FILE, `${JSON.stringify(this.state, null, 2)}\n`);
    } catch (error) {
      // Still applied in memory: a full disk must not drop a revocation just received.
      warnings.push({ kind, code: 'cache_write_failed', message: `cannot write the ${kind} cache: ${(error as NodeJS.ErrnoException).code ?? 'error'}` });
    }
    return { ok: true, kind, seq: verified.payload.seq, expired: verified.expired, changed: before !== verified.payload.seq, warnings };
  }

  /** The catalog index held, the one of this licence first; null when none was ever verified. */
  index(): CatalogIndexPayload | null {
    return (this.held['licensed-index'] ?? this.held['catalog-index'])?.payload ?? null;
  }

  revocations(): RevocationIndex {
    return this.revocationIndex;
  }

  /** Against the revocation list held; nothing is revoked while none is known. */
  isRevoked(subject: RevocationSubject): RevocationVerdict {
    return this.revocationIndex.isRevoked(subject);
  }

  /** For the index, the status of the one `index()` answers. */
  status(kind: MarketplaceDocumentKind): DocumentStatus {
    const slot: Slot = kind === 'catalog-index' && this.underLicence() ? 'licensed-index' : kind;
    const held = this.held[slot];
    const expiresAt = held?.payload.expiresAt ?? null;
    return {
      seq: held?.payload.seq ?? null,
      keyId: held?.keyId ?? null,
      expiresAt,
      expired: expiresAt !== null && Date.parse(expiresAt) <= this.now().getTime(),
      source: held?.source ?? null,
      lastSeq: this.lastSeq(slot),
    };
  }

  statuses(): Record<MarketplaceDocumentKind, DocumentStatus> {
    return Object.fromEntries(MARKETPLACE_DOCUMENT_KINDS.map((kind) => [kind, this.status(kind)])) as Record<MarketplaceDocumentKind, DocumentStatus>;
  }
}

function expiredWarning(kind: MarketplaceDocumentKind, expiresAt: string): StoreWarning {
  return { kind, code: 'expired', message: `${kind} expired on ${expiresAt}; the last known state stays applied` };
}
