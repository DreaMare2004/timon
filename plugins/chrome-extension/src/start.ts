/** Mounts the routes, and what runs beside them. */
import { registerAutonomousRoutes } from './autonomous-routes.js';
import { registerGroupRoutes } from './group-routes.js';
import { registerPairingRoutes } from './pairing-routes.js';
import { registerChromeExtensionRoutes } from './routes.js';
import { registerSkillsRoutes } from './skills-routes.js';
import { timon, type PluginScope } from './timon.js';
import { registerWatchRoutes } from './watch-routes.js';

/** How often the due page watches are looked at; each has its own frequency, from 15 minutes. */
const WATCH_TICK_MS = 60_000;

export function start(ctx: PluginScope): void {
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  // Speech is the local piper service when this install has one; without it the panel simply offers no read-aloud.
  registerChromeExtensionRoutes(timon.http.router(), { synthesize: timon.chrome.synthesizer() });
  registerGroupRoutes(timon.http.router());
  registerWatchRoutes(timon.http.router());
  registerSkillsRoutes(timon.http.router());
  registerAutonomousRoutes(timon.http.router());
  registerPairingRoutes(timon.http.router());
  // Conversation events never end a lease (the process exits between turns); presence, revocation and tab closing do.
  timon.events.on(timon.chrome.tabs.onConversationEvent);
  // The pages Timon reads itself. The existing trigger sources (schedule, webhook, event) have no action that runs code in the daemon,
  // so the check is its own small tick, claimed row by row like a schedule trigger's, rather than a new public action type.
  ctx.effect(() => {
    const timer = setInterval(() => { timon.chrome.tickWatches().catch((err) => console.warn('[chrome-watch] tick failed:', (err as Error).message)); }, WATCH_TICK_MS);
    timer.unref();
    return () => { clearInterval(timer); };
  });
}
