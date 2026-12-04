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
 *  5. The content agents read from it is erased (`google-purge.ts`) in every
 *     mission of the touch ledger, and the ledger rows go.
 *  6. `google.account.changed` (`removed`) tells the plugins to drop what
 *     they derived.
 *
 * A level change never revokes: at Google, revoking a token revokes the
 * app's whole grant for the account, the fresh token included. The old
 * refresh token is only forgotten locally (`saveGoogleConsent`).
 */
import { forgetOAuthFlows } from '../../oauth.js';
import { listGoogleMcpServers } from '../../mcp.js';
import { loadConfig } from '../../agent-config.js';
import { listAgents, patchAgentConfig } from '../../agent.js';
import { createNotification } from '../../notifications.js';
import { deleteGoogleTouch, googleTouches, setGoogleTouchPurgePending } from '../../google-content.js';
import { emitGoogleAccountChanged } from '../../google-events.js';
import { purgeGoogleContent, type GooglePurgeCounts, type GooglePurgeDeps } from '../../google-purge.js';
import { defaultPurgeDeps } from '../../google-retention.js';
import {
  RETRY_BASE_MS, revocationAnchor, revokeAll, saveRevocation, type RevocationError,
} from '../../google-revocations.js';
import { GoogleAccountError, removeGoogleAccount } from './accounts.js';
import { GOOGLE_FLOW_ID } from './flow.js';
import { removeGoogleAccountServers } from './servers.js';

/* ── MCP servers of the account ────────────────────────────────────────── */

/**
 * Detaches the account's servers from every agent, then deletes them
 * (`removeGoogleAccountServers`, the relay's own). A link left in an agent's
 * list would name a server that no longer exists.
 */
function removeServers(account: string): { servers: number; agents: number } {
  const gone = new Set(listGoogleMcpServers().filter((s) => s.binding.account === account).map((s) => s.id));
  let agents = 0;
  if (gone.size) {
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
  }
  return { servers: removeGoogleAccountServers(account).length, agents };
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

  const { servers, agents } = removeServers(id);
  const purge = purgeAccountContent(id, deps);
  emitGoogleAccountChanged({ account: id, email: removed.email, change: 'removed' });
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
