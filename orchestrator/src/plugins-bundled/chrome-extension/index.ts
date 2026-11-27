/**
 * Module `@timon/chrome-extension` — the daemon side of the Chrome side panel.
 *
 * The extension is one more client of the daemon's API, like the web app: it
 * lists projects and agents, reads recent conversations, sends a message
 * (optionally with the page the person attached) and follows the reply on the
 * same event stream the app uses. This module only adds what was missing: the
 * pairing, a token of its own, and the routes that token may call.
 * Tier `opt`: nothing requires it.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ModuleManifest } from '../../kernel/registry.js';
import { bus } from '../../bus.js';
import { endLease } from '../../chrome-extension/tab-lease.js';
import { registerChromeExtensionRoutes } from './routes.js';

export const manifest: ModuleManifest = {
  name: '@timon/chrome-extension',
  tier: 'opt',
  inject: ['http', 'db'],
};

export const name = manifest.name;
export const inject = manifest.inject;

export function apply(ctx: Context): void {
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  registerChromeExtensionRoutes(ctx.http.router());
  // A conversation that ends ends the tabs lent to it.
  const onEvent = (ev: { kind: string; missionId?: string }): void => {
    if (ev.kind === 'mission_complete' && ev.missionId) endLease(ev.missionId);
  };
  ctx.effect(() => {
    bus.on('event', onEvent);
    return () => { bus.off('event', onEvent); };
  });
}
