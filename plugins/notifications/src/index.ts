/**
 * The notification centre: its routes, the imported sounds, and what closes a
 * card by itself.
 *
 * The daemon writes and stores the cards (`createNotification`), because its
 * permissions, its supervisor and the plugins raise them without knowing whether
 * the centre is there. Without this package, that write is a logged no-op: a
 * card nobody can read is not kept.
 */
import { registerRoutes } from './routes.js';
import { registerSoundRoutes } from './sound-routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy, the CLI and the agents.
  registerRoutes(ctx.timon.http.router());
  registerSoundRoutes(ctx.timon.http.router());
  ctx.timon.notifications.startResolver();
}
