/**
 * Google revocations owed after a disconnect (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md
 * §6): the tokens Google could not be reached for, kept sealed alone in the
 * connector's store and retried by the sweep (`google-retention.ts`).
 */
import { z } from 'zod';
import { dbApi } from './db.js';
import { isSealed } from './secrets/box.js';
import { vaultEnabled } from './secrets/availability.js';
import { openWithVault, pluginKvIdentity, sealWithVault } from './secrets/store.js';
import { createNotification } from './notifications.js';

/**
 * The connector's store (`plugin_kv`): its accounts, and the revocations owed
 * after a disconnect, which the core retries even with the connector off.
 */
export const GOOGLE_ACCOUNTS_STORE = '@timon/google-accounts';

export const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
const REVOKE_TIMEOUT_MS = 10_000;
const REVOCATIONS = '@settings/revocations/';
/** Past this, a token Google could never be reached for is left to the person (their Google account page). */
const REVOCATION_GIVE_UP_MS = 30 * 86_400_000;
export const RETRY_BASE_MS = 5 * 60_000;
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

export function saveRevocation(p: PendingRevocation): void {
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

export function revocationAnchor(account: string): string {
  return `google-revocation:${account}`;
}

/** Revokes each token; returns those Google could not be reached for, and the last error. */
export async function revokeAll(tokens: readonly string[]): Promise<{ left: string[]; error: RevocationError | null }> {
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
