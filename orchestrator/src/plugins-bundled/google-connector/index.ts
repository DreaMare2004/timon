/**
 * Module `@timon/google-connector` — agents' access to Gmail, Calendar and
 * Drive through Google's own remote MCP servers
 * (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md, docs/GOOGLE-CONNECTOR.md).
 *
 * This part owns the accounts: the OAuth client of the build (`client.ts`),
 * levels and scopes (`scopes.ts`), the consent (`flow.ts`), the sealed tokens
 * and their refresh (`accounts.ts`), and the routes; and `ctx.google`, the
 * plugin API (`plugin-api.ts`, `plugin-grants.ts`, `mcp-call.ts`,
 * `elicitations.ts`, `tools.ts`). The consent comes back
 * on the shared OAuth callback of `@timon/agents`, which hands Google's flows
 * to the completion registered here: switching the module off leaves a
 * pending consent with an explicit refusal, and stored accounts untouched.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ModuleManifest } from '../../kernel/registry.js';
import { registerOAuthFlowCompletion } from '../../oauth.js';
import { registerGooglePluginApi } from '../../plugins/google-facade.js';
import { completeGoogleConsent } from './flow.js';
import { googlePluginApi, relayGoogleEventsToPlugins } from './plugin-api.js';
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
  // `ctx.google` for third-party plugins: off with this module, every member answers `unavailable`.
  ctx.effect(() => registerGooglePluginApi(googlePluginApi));
  ctx.effect(() => relayGoogleEventsToPlugins());
}
