/**
 * The OAuth client agents connect their Google account with: a client Google
 * registered by hand as a desktop app and flagged "AI agent", with no dynamic
 * registration. Its secret is sent at the exchange but is not confidential
 * (Google's native-app guide); Google's API terms still ask us to keep our
 * pair to ourselves, so the official one is injected at build time and never
 * committed (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md §3).
 *
 * First hit wins:
 *   1. environment `TIMON_GOOGLE_AGENT_CLIENT_ID` + `TIMON_GOOGLE_AGENT_CLIENT_SECRET`
 *      (a maintainer running from source sets the dev pair there);
 *   2. `google.agentClient` in `timon.config.json` (a fork's own client);
 *   3. `agent-client.generated.json` beside this module, which the release
 *      build writes from its secrets and git ignores;
 *   4. none: the connector says it is not available in this build.
 *
 * Never logged, never in an error, never in a URL, never handed to a plugin or
 * an agent; and not a vault secret either, which a mission could be granted.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { config } from '../../config/load.js';
import type { OAuthClient, OAuthMetadata } from '../../oauth.js';

/** Google's OAuth endpoints: fixed, not discovered (the agent client has no DCR either). */
export const GOOGLE_OAUTH_METADATA: OAuthMetadata = {
  authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  token_endpoint: 'https://oauth2.googleapis.com/token',
  code_challenge_methods_supported: ['S256'],
};

/** The `iss` of an id_token Google's token endpoint issues (both spellings exist). */
export const GOOGLE_ISSUERS: readonly string[] = ['https://accounts.google.com', 'accounts.google.com'];

export type GoogleAgentClientSource = 'env' | 'config' | 'build';

export type GoogleAgentClient = {
  clientId: string;
  clientSecret: string;
  /** The consent screen is in Testing: Google expires refresh tokens after 7 days. */
  testing: boolean;
  source: GoogleAgentClientSource;
};

const generatedSchema = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  testing: z.boolean().optional(),
});

const GENERATED_FILE = fileURLToPath(new URL('./agent-client.generated.json', import.meta.url));

function envFlag(value: string | undefined): boolean {
  return value === '1' || value?.toLowerCase() === 'true';
}

// Said once per process: a half pair stays half for every request.
let halfPairWarned = false;

function fromEnv(): GoogleAgentClient | null {
  const clientId = process.env.TIMON_GOOGLE_AGENT_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.TIMON_GOOGLE_AGENT_CLIENT_SECRET?.trim() ?? '';
  if (!clientId && !clientSecret) return null;
  if (!clientId || !clientSecret) {
    if (!halfPairWarned) {
      halfPairWarned = true;
      console.warn('[google-connector] TIMON_GOOGLE_AGENT_CLIENT_ID and TIMON_GOOGLE_AGENT_CLIENT_SECRET go together: the one set alone is ignored');
    }
    return null;
  }
  return { clientId, clientSecret, testing: envFlag(process.env.TIMON_GOOGLE_AGENT_CLIENT_TESTING), source: 'env' };
}

function fromConfig(): GoogleAgentClient | null {
  const pair = config().google.agentClient;
  return pair ? { clientId: pair.clientId, clientSecret: pair.clientSecret, testing: pair.testing, source: 'config' } : null;
}

let generated: { file: string; client: GoogleAgentClient | null } | null = null;

function fromBuild(): GoogleAgentClient | null {
  if (generated?.file === GENERATED_FILE) return generated.client;
  let client: GoogleAgentClient | null = null;
  if (existsSync(GENERATED_FILE)) {
    try {
      const parsed = generatedSchema.safeParse(JSON.parse(readFileSync(GENERATED_FILE, 'utf8')));
      if (parsed.success) client = { ...parsed.data, testing: parsed.data.testing ?? false, source: 'build' };
      else console.warn('[google-connector] the build\'s Google client file is malformed: ignored');
    } catch {
      // The parser's message may quote the file, secret included.
      console.warn('[google-connector] the build\'s Google client file is unreadable: ignored');
    }
  }
  generated = { file: GENERATED_FILE, client };
  return client;
}

/** The agent client of this install, or null when it has none. */
export function googleAgentClient(): GoogleAgentClient | null {
  return fromEnv() ?? fromConfig() ?? fromBuild();
}

/** The client as `oauth.ts` sends it to Google. */
export function oauthClientOf(client: GoogleAgentClient): OAuthClient {
  return { client_id: client.clientId, client_secret: client.clientSecret };
}

/**
 * A short, stable digest of a client id: accounts are stored under it, so a
 * switch between the dev and the prod client asks to reconnect instead of
 * sending one client's tokens to the other.
 */
export function clientIdHash(clientId: string): string {
  return createHash('sha256').update(clientId).digest('hex').slice(0, 16);
}

/** Tests: forget the build file read so far. */
export function resetGoogleAgentClientForTests(): void {
  generated = null;
  halfPairWarned = false;
}
