/**
 * The Google connector's routes: list the accounts, read one, connect one,
 * change what one may do, disconnect one.
 *
 * Authentication, every route: a person's session or the CLI's daemon token
 * (`requireAuth`, 401 otherwise), holding `mcp:manage` (the accounts feed MCP
 * servers), and never a mission: connecting an account is the account
 * owner's gesture in the browser, and an agent has no business reading which
 * accounts exist. No route answers a token.
 */
import type { Request, Response, Router } from 'express';
import { z } from 'zod';
import { apiError } from '../../api-error.js';
import { oauthReturnPath, OAUTH_RETURN_PATHS } from '../../oauth.js';
import { rejectIfDenied, requireAuth } from '../../users/identity.js';
import { isMissionToken } from '../../users/conversion-mission.js';
import { isLoopbackHost } from '../../users/setup-token.js';
import { trustedReturnOrigin } from '../agents/routes.js';
import { googleAgentClient } from './client.js';
import {
  getGoogleAccount, googleAccountIdentity, GoogleAccountError, googleAccountsStorable, listGoogleAccounts,
  setGoogleAccountLevels, type GoogleAccountErrorCode,
} from './accounts.js';
import { startGoogleConsent } from './flow.js';
import { disconnectGoogleAccount } from './disconnect.js';
import { syncGoogleMcpServers } from './servers.js';
import { anyService, completeLevels, levelsCovered, levelsSchema } from './scopes.js';

const returnPathSchema = z.enum(OAUTH_RETURN_PATHS).optional();

const connectBody = z.object({
  levels: levelsSchema,
  return_path: returnPathSchema,
}).strict();

const scopesBody = z.object({
  /** Omitted: the account's current levels, i.e. a reconnect. */
  levels: levelsSchema.optional(),
  return_path: returnPathSchema,
}).strict();

const ACCOUNT_ID = /^[0-9a-f]{16}$/;

const ERROR_STATUS: Record<GoogleAccountErrorCode, number> = {
  unavailable: 409,
  not_connected: 404,
  reconnect_required: 409,
  upstream: 502,
};

/** Answers and returns true unless the caller is a person (or the CLI) holding `mcp:manage`. */
function refuse(req: Request, res: Response): boolean {
  if (!requireAuth(req, res)) return true;
  if (isMissionToken(req)) {
    const reason = 'Google accounts are connected by their owner in the browser, not by an agent.';
    res.status(403).json({ ...apiError('mission_refused', reason), reason });
    return true;
  }
  return rejectIfDenied(req, res, 'mcp:manage');
}

function invalid(res: Response, error: z.ZodError): void {
  const issues = error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`);
  res.status(400).json({ ...apiError('invalid_detail', 'invalid body', { detail: issues.join('; ') }), issues });
}

function sendAccountError(res: Response, err: unknown): void {
  if (err instanceof GoogleAccountError) {
    res.status(ERROR_STATUS[err.code]).json(apiError(`google_${err.code}`, err.message));
    return;
  }
  // Anything else may quote what it failed on: a generic word, the name in the log.
  console.warn(`[google-connector] request failed (${(err as Error).name})`);
  res.status(500).json(apiError('google_failed', 'The Google connector could not complete the request.'));
}

/** The app origin the browser came from, when it is one the daemon knows. */
function returnOrigin(req: Request): string | undefined {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const referer = typeof req.headers.referer === 'string' ? req.headers.referer : '';
  return trustedReturnOrigin(origin) ?? trustedReturnOrigin(referer) ?? undefined;
}

/**
 * Whether the app was opened from another machine: Google sends the browser
 * back to `127.0.0.1`, which there is that machine, not this one. The app
 * says so next to the Connect button.
 */
function browsingRemotely(req: Request): boolean {
  const raw = typeof req.headers.origin === 'string' ? req.headers.origin
    : typeof req.headers.referer === 'string' ? req.headers.referer : '';
  if (!raw) return false;
  try {
    return !isLoopbackHost(new URL(raw).hostname);
  } catch {
    return false;
  }
}

function connector(): { available: boolean; testing: boolean; vault: boolean; redirect_host: '127.0.0.1' } {
  const client = googleAgentClient();
  return { available: client !== null, testing: client?.testing ?? false, vault: googleAccountsStorable(), redirect_host: '127.0.0.1' };
}

function connectedBy(req: Request): string | null {
  return req.auth?.user?.id ?? null;
}

export function registerGoogleRoutes(router: Router): void {
  router.get('/api/google/accounts', (req, res) => {
    if (refuse(req, res)) return;
    res.json({ connector: connector(), accounts: listGoogleAccounts() });
  });

  router.get('/api/google/accounts/:id', (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? '';
    const account = ACCOUNT_ID.test(id) ? getGoogleAccount(id) : null;
    if (!account) { res.status(404).json(apiError('google_not_connected', 'This Google account is not connected.')); return; }
    res.json({ connector: connector(), account });
  });

  // Starts the consent of a new account (or of one already connected: Google says which).
  router.post('/api/google/accounts', (req, res) => {
    if (refuse(req, res)) return;
    const parsed = connectBody.safeParse(req.body ?? {});
    if (!parsed.success) { invalid(res, parsed.error); return; }
    const levels = completeLevels(parsed.data.levels);
    if (!anyService(levels)) {
      res.status(400).json(apiError('google_no_service', 'Choose at least one service to connect.'));
      return;
    }
    try {
      const started = startGoogleConsent({
        levels, connectedBy: connectedBy(req), returnTo: returnOrigin(req),
        returnPath: oauthReturnPath(parsed.data.return_path),
      });
      res.json({ authorize_url: started.authorize_url, remote: browsingRemotely(req) });
    } catch (err) {
      sendAccountError(res, err);
    }
  });

  /**
   * Changes what an account may do. Levels Google already granted are applied
   * at once (`authorize_url: null`); more asks a new consent for the whole
   * set. Without `levels`, the current ones: a reconnect.
   */
  router.post('/api/google/accounts/:id/scopes', (req, res) => {
    if (refuse(req, res)) return;
    const parsed = scopesBody.safeParse(req.body ?? {});
    if (!parsed.success) { invalid(res, parsed.error); return; }
    const id = req.params.id ?? '';
    const account = ACCOUNT_ID.test(id) ? getGoogleAccount(id) : null;
    const identity = account ? googleAccountIdentity(id) : null;
    if (!account || !identity) { res.status(404).json(apiError('google_not_connected', 'This Google account is not connected.')); return; }
    const levels = parsed.data.levels ? completeLevels(parsed.data.levels) : account.levels;
    if (!anyService(levels)) {
      res.status(400).json(apiError('google_no_service', 'Keep at least one service, or disconnect the account.'));
      return;
    }
    try {
      if (account.state === 'connected' && levelsCovered(levels, account.granted_scopes)) {
        const updated = setGoogleAccountLevels(id, levels);
        syncGoogleMcpServers();
        res.json({ authorize_url: null, account: updated });
        return;
      }
      const started = startGoogleConsent({
        levels, loginHint: identity.email, connectedBy: connectedBy(req), returnTo: returnOrigin(req),
        returnPath: oauthReturnPath(parsed.data.return_path),
      });
      res.json({ authorize_url: started.authorize_url, remote: browsingRemotely(req), account });
    } catch (err) {
      sendAccountError(res, err);
    }
  });

  /**
   * Disconnects an account: Google revokes the grant, the account, its
   * servers and what agents read from it go (`disconnect.ts`). A revocation
   * Google could not be reached for does not hold the local purge back: the
   * answer says so (`revocation.ok: false, retrying: true`).
   */
  router.delete('/api/google/accounts/:id', async (req, res) => {
    if (refuse(req, res)) return;
    const id = req.params.id ?? '';
    if (!ACCOUNT_ID.test(id)) { res.status(404).json(apiError('google_not_connected', 'This Google account is not connected.')); return; }
    try {
      res.json(await disconnectGoogleAccount(id));
    } catch (err) {
      sendAccountError(res, err);
    }
  });
}
