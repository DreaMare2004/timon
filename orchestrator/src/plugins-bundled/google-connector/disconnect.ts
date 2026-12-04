/**
 * Disconnecting a Google account (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md §6,
 * docs/GOOGLE-CONNECTOR.md): what the Workspace AI Tools Addendum asks when
 * a person removes Timon's access.
 *
 *  1. Every Google consent still waiting is cancelled: one started for this
 *     account would reconnect it right after its removal.
 *  2. The account's rows go, tokens with them: from now on the relay and the
 *     plugin API answer "not connected", running missions included.
 *  3. Google revokes the grant (`POST /revoke`, the token in the body). A
 *     failure (network, 5xx) never holds the local purge back: the tokens are
 *     kept sealed, alone, and the revocation is retried by the sweep, and
 *     the person is told. Google answering that the token is already invalid
 *     counts as revoked.
 *  4. Its MCP servers are detached from every agent and deleted.
 *  5. The content agents read from it is erased (`purge.ts`) in every
 *     mission of the touch ledger, and the ledger rows go.
 *  6. `google.account.changed` (`removed`) tells the plugins to drop what
 *     they derived.
 *
 * A level change never revokes: at Google, revoking a token revokes the
 * app's whole grant for the account, the fresh token included. The old
 * refresh token is only forgotten locally (`saveGoogleConsent`).
 */
import { z } from 'zod';
import { dbApi } from '../../db.js';
import { isSealed } from '../../secrets/box.js';
import { vaultEnabled } from '../../secrets/availability.js';
import { openWithVault, pluginKvIdentity, sealWithVault } from '../../secrets/store.js';
import { createNotification } from '../../notifications.js';
import { forgetOAuthFlows } from '../../oauth.js';
import { deleteMcp, getMcp, listMcp } from '../../mcp.js';
import { loadConfig } from '../../agent-config.js';
import { isRunning, listAgents, patchAgentConfig } from '../../agent.js';
import { deleteGoogleTouch, googleTouches, setGoogleTouchPurgePending } from '../../google-content.js';
import { GOOGLE_ACCOUNTS_STORE, GoogleAccountError, removeGoogleAccount } from './accounts.js';
import { emitGoogleAccountChanged } from './events.js';
import { GOOGLE_FLOW_ID } from './flow.js';
import { defaultSessionRoots, purgeGoogleContent, type GooglePurgeCounts, type GooglePurgeDeps } from './purge.js';

export const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
const REVOKE_TIMEOUT_MS = 10_000;
const REVOCATIONS = '@settings/revocations/';
/** Past this, a token Google could never be reached for is left to the person (their Google account page). */
const REVOCATION_GIVE_UP_MS = 30 * 86_400_000;
const RETRY_BASE_MS = 5 * 60_000;
const RETRY_MAX_MS = 6 * 3_600_000;

export type RevocationError = 'network' | `http_${number}`;
export type RevokeOutcome = { ok: true } | { ok: false; error: RevocationError };

/**
 * Asks Google to revoke a token. `invalid_token` means it is already dead
 * (revoked by the person, expired): nothing is left to revoke. Never logs
 * nor returns the token or Google's body.
 */
export async function revokeGoogleToken(token: string): Promise<RevokeOutcome> {
  let res: Response;
  try {
    res = await fetch(GOOGLE_REVOKE_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }).toString(),
      signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, error: 'network' };
  }
  if (res.ok) {
    await res.body?.cancel().catch(() => undefined);
    return { ok: true };
  }
  let code = '';
  try { code = String(((await res.json()) as { error?: unknown }).error ?? ''); } catch { /* not JSON */ }
  if (res.status === 400 && code === 'invalid_token') return { ok: true };
  return { ok: false, error: `http_${res.status}` };
}

/* ── Revocations Google could not be reached for ───────────────────────── */

const pendingSchema = z.object({
  account: z.string(),
  email: z.string(),
  connected_by: z.string().nullable(),
  tokens: z.array(z.string()),
  attempts: z.number(),
  created_at: z.number(),
  next_at: z.number(),
});
type PendingRevocation = z.infer<typeof pendingSchema>;

function saveRevocation(p: PendingRevocation): void {
  const key = `${REVOCATIONS}${p.account}`;
  dbApi.pluginKvSet(GOOGLE_ACCOUNTS_STORE, key, sealWithVault(JSON.stringify(p), pluginKvIdentity(GOOGLE_ACCOUNTS_STORE, key)));
}

function pendingRevocations(): PendingRevocation[] {
  if (!vaultEnabled()) return [];
  const out: PendingRevocation[] = [];
  for (const row of dbApi.pluginKvList(GOOGLE_ACCOUNTS_STORE, REVOCATIONS)) {
    if (!isSealed(row.value)) continue;
    try {
      const parsed = pendingSchema.safeParse(JSON.parse(openWithVault(row.value, pluginKvIdentity(GOOGLE_ACCOUNTS_STORE, row.key))));
      if (parsed.success) out.push(parsed.data);
    } catch { /* an unopenable row waits for its key */ }
  }
  return out;
}

function dropRevocation(account: string): void {
  dbApi.pluginKvDelete(GOOGLE_ACCOUNTS_STORE, `${REVOCATIONS}${account}`);
}

function revocationAnchor(account: string): string {
  return `google-revocation:${account}`;
}

/** Revokes each token; returns those Google could not be reached for, and the last error. */
async function revokeAll(tokens: readonly string[]): Promise<{ left: string[]; error: RevocationError | null }> {
  const left: string[] = [];
  let error: RevocationError | null = null;
  for (const token of tokens) {
    const outcome = await revokeGoogleToken(token);
    if (!outcome.ok) { left.push(token); error = outcome.error; }
  }
  return { left, error };
}

/** Retries the revocations still owed. Run by the sweep; never throws. */
export async function retryGoogleRevocations(now: number = Date.now()): Promise<{ revoked: number; left: number }> {
  let revoked = 0;
  let left = 0;
  for (const p of pendingRevocations()) {
    if (p.next_at > now) { left++; continue; }
    const result = await revokeAll(p.tokens);
    if (!result.left.length) {
      dropRevocation(p.account);
      revoked++;
      continue;
    }
    if (now - p.created_at > REVOCATION_GIVE_UP_MS) {
      dropRevocation(p.account);
      createNotification({
        type: 'action_required',
        title: `Remove Timon's access in your Google account (${p.email})`,
        body: 'Google could not be reached for a month to revoke the access of a disconnected account. Remove "Timon" from the third-party apps of your Google account.',
        anchor: revocationAnchor(p.account),
        ownerUserId: p.connected_by,
      });
      continue;
    }
    const attempts = p.attempts + 1;
    saveRevocation({ ...p, tokens: result.left, attempts, next_at: now + Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** attempts) });
    left++;
  }
  return { revoked, left };
}

/* ── MCP servers of the account ────────────────────────────────────────── */

/** The connector's servers of an account: their file binds them to it, or their id carries its prefix. */
export function googleServerIdsOf(account: string): string[] {
  const byId = new RegExp(`^google-(gmail|calendar|drive)-${account.slice(0, 8)}$`);
  return listMcp().map((s) => s.id).filter((id) => {
    if (byId.test(id)) return true;
    const transport = getMcp(id)?.transport as { google?: { account?: unknown } } | undefined;
    return transport?.google?.account === account;
  });
}

/** Detaches the servers from every agent, then deletes them. Returns how many went. */
function removeServers(ids: readonly string[]): { servers: number; agents: number } {
  if (!ids.length) return { servers: 0, agents: 0 };
  const gone = new Set(ids);
  let agents = 0;
  for (const { name } of listAgents()) {
    let servers: string[] | undefined;
    try { servers = loadConfig(name).mcp_servers; } catch { continue; }
    if (!servers?.some((id) => gone.has(id))) continue;
    try {
      patchAgentConfig(name, { mcp_servers: servers.filter((id) => !gone.has(id)) });
      agents++;
    } catch (err) {
      console.warn(`[google-connector] agent ${name} kept a Google server: ${(err as Error).message}`);
    }
  }
  let servers = 0;
  for (const id of ids) {
    try { if (deleteMcp(id)) servers++; } catch (err) {
      console.warn(`[google-connector] server ${id} could not be deleted: ${(err as Error).message}`);
    }
  }
  return { servers, agents };
}

/* ── Disconnect ────────────────────────────────────────────────────────── */

export type GoogleDisconnectOutcome = {
  account: string;
  email: string;
  revocation: { ok: boolean; error: RevocationError | null; retrying: boolean };
  servers: number;
  agents: number;
  purge: GooglePurgeCounts;
};

export const defaultPurgeDeps: GooglePurgeDeps = { isRunning, sessionRoots: defaultSessionRoots };

/**
 * Disconnects an account: see the header for the order. Throws
 * `GoogleAccountError` `not_connected` for an unknown account and
 * `unavailable` with the vault off (its tokens cannot be read to revoke).
 */
export async function disconnectGoogleAccount(id: string, deps: GooglePurgeDeps = defaultPurgeDeps): Promise<GoogleDisconnectOutcome> {
  forgetOAuthFlows(GOOGLE_FLOW_ID);
  const removed = removeGoogleAccount(id);
  if (!removed) throw new GoogleAccountError('not_connected', 'This Google account is not connected.');

  const { left, error } = await revokeAll(removed.tokens);
  if (left.length) {
    const now = Date.now();
    saveRevocation({
      account: id, email: removed.email, connected_by: removed.connectedBy, tokens: left,
      attempts: 0, created_at: now, next_at: now + RETRY_BASE_MS,
    });
    createNotification({
      type: 'alert',
      title: `Google could not be reached to revoke ${removed.email}`,
      body: 'The account is disconnected and its data removed from Timon. Timon keeps trying to revoke its access at Google.',
      anchor: revocationAnchor(id),
      ownerUserId: removed.connectedBy,
    });
    console.warn(`[google-connector] revocation of account ${id} failed (${error ?? 'unknown'}): retried later`);
  }

  const { servers, agents } = removeServers(googleServerIdsOf(id));
  const purge = purgeAccountContent(id, deps);
  emitGoogleAccountChanged({ account: id, change: 'removed' });
  return {
    account: id,
    email: removed.email,
    revocation: { ok: left.length === 0, error: left.length ? error : null, retrying: left.length > 0 },
    servers,
    agents,
    purge,
  };
}

/** Erases the content of every mission that read the account; plugins learn it from the event. */
function purgeAccountContent(account: string, deps: GooglePurgeDeps): GooglePurgeCounts {
  const rows = googleTouches(account);
  const missions = rows.filter((r) => r.mission_id).map((r) => r.mission_id as string);
  const { counts, pending } = purgeGoogleContent(missions, { account, reason: 'disconnected', now: Date.now() }, deps, { allFiles: true });
  for (const row of rows) {
    // Its files wait for the CLI to stop: the sweep finishes it and drops the row.
    if (row.mission_id && pending.has(row.mission_id)) setGoogleTouchPurgePending(row.account, row.holder, true);
    else deleteGoogleTouch(row.account, row.holder);
  }
  return counts;
}
