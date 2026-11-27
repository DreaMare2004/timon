// Pure helpers for pairing: no chrome.* here, so node --test can run them.

export const DEFAULT_BASE_URL = 'http://127.0.0.1:3000';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost']);

/** Normalises a user-typed daemon address to an origin, or null if it is not a loopback http origin. */
export function normalizeBaseUrl(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `http://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' || !LOOPBACK_HOSTS.has(url.hostname)) return null;
  return url.origin;
}

/**
 * Validates a pairing message from the Timon web app (runtime.onMessageExternal).
 * The token is accepted only from a loopback origin, and only for the daemon
 * at that same origin: a page can never hand us a token for another host.
 * Returns { token, baseUrl } or null.
 */
export function parseExternalPairing(message, sender) {
  if (!message || message.type !== 'timon-pair') return null;
  if (typeof message.token !== 'string' || message.token.length < 16) return null;
  const origin = normalizeBaseUrl(sender?.origin ?? sender?.url);
  if (!origin) return null;
  // The app's message says `base_url` (API.md); `baseUrl` is tolerated.
  const claimed = message.base_url ?? message.baseUrl;
  const baseUrl = claimed === undefined ? origin : normalizeBaseUrl(claimed);
  if (baseUrl !== origin) return null;
  return { token: message.token, baseUrl };
}

/** An existing pairing is only replaced by one for the same daemon origin (token refresh). */
export function canReplaceConnection(existing, pairing) {
  return !existing || existing.baseUrl === pairing.baseUrl;
}
