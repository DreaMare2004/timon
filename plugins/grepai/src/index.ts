/** The local semantic index of each project: its watcher, kept alive, and the gestures on it. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';
import { superviseWatchers } from './watchers.js';

export function apply(ctx: { timon: Timon; effect(setup: () => () => void): void }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the CLI call.
  registerRoutes(ctx.timon.http.router());
  // The watchers themselves outlive the package, as they outlive the daemon: each has its own unit.
  ctx.effect(superviseWatchers);
}
