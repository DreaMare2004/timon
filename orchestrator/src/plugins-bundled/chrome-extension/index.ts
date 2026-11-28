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
import { onConversationEvent } from '../../chrome-extension/tab-lease.js';
import type { Host } from '../../host/index.js';
import { config } from '../../config/load.js';
import { piperSynthesizer, ttsUrlOf } from '../../chrome-extension/voice.js';
import { tickWatches } from '../../chrome-extension/watch-run.js';
import { registerChromeExtensionRoutes } from './routes.js';
import { registerGroupRoutes } from './group-routes.js';
import { registerWatchRoutes } from './watch-routes.js';
import { registerSkillsRoutes } from './skills-routes.js';
import { registerAutonomousRoutes } from './autonomous-routes.js';
import { registerPairingRoutes } from './pairing-routes.js';

/** How often the due page watches are looked at; each has its own frequency, from 15 minutes. */
const WATCH_TICK_MS = 60_000;

export const manifest: ModuleManifest = {
  name: '@timon/chrome-extension',
  tier: 'opt',
  inject: ['http', 'db', 'host'],
};

export const name = manifest.name;
export const inject = manifest.inject;

export function apply(ctx: Context): void {
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  // Speech is the local piper service when this install has one; without it the panel simply offers no read-aloud.
  const ttsUrl = ttsUrlOf(ctx.host as Host, config());
  registerChromeExtensionRoutes(ctx.http.router(), { synthesize: ttsUrl ? piperSynthesizer(ttsUrl) : null });
  registerGroupRoutes(ctx.http.router());
  registerWatchRoutes(ctx.http.router());
  registerSkillsRoutes(ctx.http.router());
  registerAutonomousRoutes(ctx.http.router());
  registerPairingRoutes(ctx.http.router());
  // Conversation events never end a lease (the process exits between turns); presence, revocation and tab closing do.
  const onEvent = onConversationEvent;
  ctx.effect(() => {
    bus.on('event', onEvent);
    return () => { bus.off('event', onEvent); };
  });
  // The pages Timon reads itself. The existing trigger sources (schedule, webhook, event) have no action that runs code in the daemon,
  // so the check is its own small tick, claimed row by row like a schedule trigger's, rather than a new public action type.
  ctx.effect(() => {
    const timer = setInterval(() => { tickWatches().catch((err) => console.warn('[chrome-watch] tick failed:', (err as Error).message)); }, WATCH_TICK_MS);
    timer.unref();
    return () => { clearInterval(timer); };
  });
}
