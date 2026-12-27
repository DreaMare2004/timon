/** The daemon's own card: its state, and restarting or rebuilding it from the chat of the `timon` project. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the CLI call.
  registerRoutes(ctx.timon.http.router());
}
