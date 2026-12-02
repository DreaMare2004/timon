/**
 * Pairing the Chrome side panel from the web app (contract: `extensions/chrome/API.md`,
 * "Pairing" and "Managing tokens"). Plain functions, so the page stays thin and
 * the rules are tested without a DOM.
 *
 * The token the daemon returns goes from the response straight to the extension:
 * it is never stored, shown or logged here.
 */

export const CHROME_EXTENSION_MODULE = '@timon/chrome-extension';

/** The app's own relays: the app forwards `/api/ui/**` to the daemon (a person's gestures), and the extension's own routes on their bearer token (`relay.ts`); anything else under `/api` is a 404. */
const BASE = '/api/ui/chrome-extension';

/** A Chrome extension id: 32 letters from a to p. */
export const EXTENSION_ID_PATTERN = /^[a-p]{32}$/;
export const EXTENSION_NAME_MAX = 80;

export type ExtensionToken = {
  id: string;
  name: string;
  extension_id: string;
  created_at: number;
  last_seen_at: number | null;
  revoked_at: number | null;
  /** The HTTPS address a Chrome on ANOTHER computer paired through; null for this computer's own Chrome. */
  remote_origin?: string | null;
};

/** `baseUrl`: the daemon's address, which the extension (not the app) talks to. */
export type PairingCode = { code: string; expires_at: number; baseUrl: string };

/** `rejected_*`: the extension answered `ok: false` with a reason (see API.md); a bare `rejected` is an older extension. */
export type PairFailure = 'invalid_id' | 'unavailable' | 'no_extension' | 'rejected' | 'rejected_origin' | 'rejected_verify' | 'rejected_unreachable' | 'rejected_existing' | 'request';
const REJECTION_REASONS = new Set(['origin', 'verify', 'unreachable', 'existing']);

export function isExtensionId(value: string): boolean {
  return EXTENSION_ID_PATTERN.test(value);
}

/** The id an `?extension_id=` parameter carries, or '' when it is not a valid one. */
export function extensionIdFromSearch(search: string): string {
  const value = new URLSearchParams(search).get('extension_id')?.trim() ?? '';
  return isExtensionId(value) ? value : '';
}

type ChromeRuntime = {
  sendMessage(extensionId: string, message: unknown, callback: (response?: unknown) => void): void;
  lastError?: { message?: string };
};

function chromeRuntime(): ChromeRuntime | null {
  const runtime = (globalThis as { chrome?: { runtime?: Partial<ChromeRuntime> } }).chrome?.runtime;
  return runtime && typeof runtime.sendMessage === 'function' ? (runtime as ChromeRuntime) : null;
}

/** True when this browser can message an extension (Chrome and its forks, on a page the extension allows). */
export function canMessageExtension(): boolean {
  return chromeRuntime() !== null;
}

/** Hands the token to the extension. Resolves to null on success, else why not. */
export function sendPairToken(extensionId: string, token: string, baseUrl: string): Promise<PairFailure | null> {
  const runtime = chromeRuntime();
  if (!runtime) return Promise.resolve('unavailable');
  return new Promise((resolve) => {
    try {
      runtime.sendMessage(extensionId, { type: 'timon-pair', token, base_url: baseUrl }, (response) => {
        // Reading lastError is what stops Chrome logging "Unchecked runtime.lastError".
        if (runtime.lastError) { resolve('no_extension'); return; }
        const answer = typeof response === 'object' && response !== null ? (response as { ok?: unknown; reason?: unknown }) : null;
        if (answer?.ok === true) { resolve(null); return; }
        const reason = typeof answer?.reason === 'string' && REJECTION_REASONS.has(answer.reason) ? answer.reason : '';
        resolve(reason ? (`rejected_${reason}` as PairFailure) : 'rejected');
      });
    } catch {
      resolve('no_extension');
    }
  });
}

const jsonInit = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
});

async function call(path: string, init: RequestInit): Promise<Response | null> {
  try {
    return await fetch(path, { cache: 'no-store', ...init });
  } catch {
    return null;
  }
}

/**
 * Mints a token for `extensionId` and sends it to the extension. The token never
 * leaves this function. A failed hand-over leaves a token the daemon issued:
 * the caller lists it so the person can revoke it.
 */
export async function authorizeExtension(input: { extensionId: string; name: string }): Promise<{ ok: true } | { ok: false; reason: PairFailure }> {
  if (!isExtensionId(input.extensionId)) return { ok: false, reason: 'invalid_id' };
  const name = input.name.trim();
  const response = await call(`${BASE}/authorize`, jsonInit('POST', { extension_id: input.extensionId, ...(name ? { name } : {}) }));
  if (!response?.ok) return { ok: false, reason: 'request' };
  const body = await response.json().catch(() => null) as { token?: unknown; base_url?: unknown } | null;
  // The daemon's address, as the daemon gives it: the app's own origin is not where the extension connects.
  if (typeof body?.token !== 'string' || typeof body.base_url !== 'string' || body.base_url === '') return { ok: false, reason: 'request' };
  const failure = await sendPairToken(input.extensionId, body.token, body.base_url);
  return failure ? { ok: false, reason: failure } : { ok: true };
}

export async function createPairingCode(): Promise<PairingCode | null> {
  const response = await call(`${BASE}/codes`, jsonInit('POST', {}));
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null) as { code?: unknown; expires_at?: unknown; base_url?: unknown } | null;
  if (typeof body?.code !== 'string' || typeof body.expires_at !== 'number' || typeof body.base_url !== 'string') return null;
  return { code: body.code, expires_at: body.expires_at, baseUrl: body.base_url };
}

export async function listExtensionTokens(): Promise<ExtensionToken[] | null> {
  const response = await call(`${BASE}/tokens`, {});
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null) as { tokens?: ExtensionToken[] } | null;
  return (body?.tokens ?? []).filter((row) => row.revoked_at === null);
}

export async function revokeExtensionToken(id: string): Promise<boolean> {
  const response = await call(`${BASE}/tokens/${encodeURIComponent(id)}`, jsonInit('DELETE'));
  return response?.ok === true;
}

// ── All profiles: requests to approve, "connect my profiles" ──

export type PairRequest = { id: string; label: string; extension_id: string; created_at: number; expires_at: number };

export async function listPairRequests(): Promise<PairRequest[] | null> {
  const response = await call(`${BASE}/pair-requests`, {});
  if (!response?.ok) return null;
  return ((await response.json().catch(() => null)) as { requests?: PairRequest[] } | null)?.requests ?? [];
}

export async function decidePairRequest(id: string, decision: 'allow' | 'deny'): Promise<boolean> {
  return (await call(`${BASE}/pair-requests/${encodeURIComponent(id)}`, jsonInit('POST', { decision })))?.ok === true;
}

export async function connectProfiles(): Promise<{ opened: string[]; failed: string[]; skipped: number } | null> {
  const response = await call(`${BASE}/connect-profiles`, jsonInit('POST', {}));
  return response?.ok ? ((await response.json().catch(() => null)) as { opened: string[]; failed: string[]; skipped: number } | null) : null;
}

// ── The one screen: profiles with a state and one action each, one switch for the agents ──

export type SetupState = 'connected' | 'paired' | 'installed' | 'not_installed';
export type SetupProfile = {
  id: string; browser: string; name: string; email: string; state: SetupState;
  removed?: boolean; adding: boolean; failed: 'open' | 'timeout' | null; autonomy: boolean | null;
  /** The HTTPS address of a Chrome on another computer: such a profile can only be driven while connected, never opened or added from here. */
  remote?: string | null;
};
/**
 * `available`: a Chrome Web Store id is configured, so the browsers can be offered the extension. `placed`: that offer is in
 * place for every browser that can take it. Without a store id the "add to all my profiles" button stays off.
 */
export type Everywhere = { available: boolean; placed: boolean; browsers: { key: string; name: string; placed: boolean }[] };
export type ProfilesView = { profiles: SetupProfile[]; install: { store: boolean; url: string }; everywhere: Everywhere };
export type Autonomy = { enabled: boolean; consented_at: number | null };

/** The single button a row carries, or none: there is never more than one action per profile. */
export type RowAction = 'add' | 'pair' | 'waiting' | 'retry' | null;

export function actionOf(profile: Pick<SetupProfile, 'state' | 'adding' | 'failed'>): RowAction {
  if (profile.state === 'connected' || profile.state === 'paired') return null;
  if (profile.adding) return 'waiting';
  if (profile.failed) return 'retry';
  return profile.state === 'installed' ? 'pair' : 'add';
}

/** Whether to offer the "Connect Chrome" card on the home: nothing is connected and the list was read. */
export function needsConnectCard(profiles: SetupProfile[] | null): boolean {
  return profiles !== null && !profiles.some((p) => p.state === 'connected' || p.state === 'paired');
}

export async function getProfiles(): Promise<ProfilesView | null> {
  const response = await call(`${BASE}/profiles`, {});
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null) as Partial<ProfilesView> | null;
  return body && Array.isArray(body.profiles) && body.install ? ({ ...body, everywhere: body.everywhere ?? { available: false, placed: false, browsers: [] } } as ProfilesView) : null;
}

/** "Add to all my profiles" (`on`) or "Remove from all my profiles": the daemon writes or removes the browsers' own entry. */
export async function setEverywhere(on: boolean): Promise<Everywhere | null> {
  const response = await call(`${BASE}/everywhere`, jsonInit(on ? 'POST' : 'DELETE', on ? {} : undefined));
  return response?.ok ? ((await response.json().catch(() => null)) as Everywhere | null) : null;
}

export async function addToProfile(id: string): Promise<boolean> {
  return (await call(`${BASE}/profiles/add`, jsonInit('POST', { id })))?.ok === true;
}

export async function getAutonomy(): Promise<Autonomy | null> {
  const response = await call(`${BASE}/autonomy`, {});
  return response?.ok ? ((await response.json().catch(() => null)) as Autonomy | null) : null;
}

/** Switching on sends `consent: true` only when the person just ticked the explicit agreement. */
export async function setAutonomy(enabled: boolean, consent: boolean): Promise<{ ok: true; state: Autonomy } | { ok: false; consentRequired: boolean }> {
  const response = await call(`${BASE}/autonomy`, jsonInit('PUT', { enabled, ...(consent ? { consent: true } : {}) }));
  const body = await response?.json().catch(() => null) as (Autonomy & { code?: string }) | null;
  if (response?.ok && body) return { ok: true, state: body };
  return { ok: false, consentRequired: body?.code === 'consent_required' };
}
