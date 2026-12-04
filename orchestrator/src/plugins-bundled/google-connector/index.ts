/**
 * Module `@timon/google-connector` — agents' access to Gmail, Calendar and
 * Drive through Google's own remote MCP servers
 * (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md, docs/GOOGLE-CONNECTOR.md).
 *
 * This part owns the accounts: the OAuth client of the build (`client.ts`),
 * levels and scopes (`scopes.ts`), the consent (`flow.ts`), the sealed tokens
 * and their refresh (`accounts.ts`), the disconnect and the 30-day retention
 * of what agents read (`disconnect.ts`, `retention.ts`, `purge.ts`), and
 * the routes. The consent comes back
 * on the shared OAuth callback of `@timon/agents`, which hands Google's flows
 * to the completion registered here: switching the module off leaves a
 * pending consent with an explicit refusal, and stored accounts untouched.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ModuleManifest } from '../../kernel/registry.js';
import { registerOAuthFlowCompletion } from '../../oauth.js';
import { registerGoogleAccountResolver } from '../../google-content.js';
import { listGoogleAccounts } from './accounts.js';
import { completeGoogleConsent } from './flow.js';
import { startGoogleRetention } from './retention.js';
import { registerGoogleRoutes } from './routes.js';

export const manifest: ModuleManifest = {
  name: '@timon/google-connector',
  tier: 'std',
  inject: ['http'],
};

export const name = manifest.name;
export const inject = manifest.inject;

export function apply(ctx: Context): void {
  registerGoogleRoutes(ctx.http.router());
  ctx.effect(() => registerOAuthFlowCompletion('google', completeGoogleConsent));
  // A Google tool result names its account by the 8-hex prefix in its server's key.
  ctx.effect(() => registerGoogleAccountResolver((prefix) => listGoogleAccounts().find((a) => a.id.startsWith(prefix))?.id ?? null));
  ctx.effect(() => startGoogleRetention());
}
