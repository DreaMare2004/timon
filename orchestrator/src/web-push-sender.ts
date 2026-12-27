/**
 * Signs and sends one Web Push message, for the `web-push` package: which
 * devices, which notifications and what they say are its own business.
 *
 * It stays in the daemon because of the VAPID private key: read here, handed to
 * the library here, never returned, never logged, never given to a package.
 *
 * ── VAPID keys ──────────────────────────────────────────────────────────────
 * Never in the repository.
 *   TIMON_VAPID_PUBLIC_KEY   public key (base64url) — served to the browser;
 *                            env, then the setting of the same name
 *   TIMON_VAPID_PRIVATE_KEY  private key (base64url) — never leaves the host;
 *                            `daemonSecret`: env, then the vault (no recipient), then `secrets.env`
 *   TIMON_VAPID_SUBJECT      `mailto:…` or service URL; env, then the setting
 *                            (default mailto:timon@localhost)
 * Generate the pair once: `node orchestrator/scripts/generate-vapid.mjs`.
 * Without the keys nothing is sent, and no loud error says so.
 */
import webpush from 'web-push';
import { daemonSecret } from './secrets/daemon-secret.js';
import { settingStr } from './settings.js';

export type VapidKeys = { publicKey: string; privateKey: string; subject: string };

/** The VAPID material, or null when the pair is incomplete. */
export function resolveVapidKeys(): VapidKeys | null {
  const publicKey = (process.env.TIMON_VAPID_PUBLIC_KEY ?? settingStr('TIMON_VAPID_PUBLIC_KEY') ?? '').trim();
  const privateKey = daemonSecret('TIMON_VAPID_PRIVATE_KEY');
  if (!publicKey || !privateKey) return null;
  const subject = (process.env.TIMON_VAPID_SUBJECT ?? settingStr('TIMON_VAPID_SUBJECT') ?? '').trim() || 'mailto:timon@localhost';
  return { publicKey, privateKey, subject };
}

let configured: boolean | null = null;
let publicKey = '';

function ensureConfigured(): boolean {
  if (configured !== null) return configured;
  const keys = resolveVapidKeys();
  if (!keys) {
    configured = false;
    console.log('[push] disabled — TIMON_VAPID_PUBLIC_KEY / TIMON_VAPID_PRIVATE_KEY missing');
    return false;
  }
  try {
    webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
  } catch (err) {
    configured = false;
    console.warn('[push] invalid VAPID keys:', (err as Error).message);
    return false;
  }
  publicKey = keys.publicKey;
  configured = true;
  console.log('[push] active (VAPID configured)');
  return true;
}

export function isPushConfigured(): boolean {
  return ensureConfigured();
}

/** Public key served to the browser for `pushManager.subscribe()`. */
export function getVapidPublicKey(): string | null {
  return ensureConfigured() ? publicKey : null;
}

/** One message to one device; rejects with the push service's `statusCode`. */
export async function sendWebPush(subscription: { endpoint: string; p256dh: string; auth: string }, payload: unknown): Promise<void> {
  if (!ensureConfigured()) throw new Error('VAPID is not configured');
  const { endpoint, p256dh, auth } = subscription;
  await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(payload), { TTL: 900 });
}
