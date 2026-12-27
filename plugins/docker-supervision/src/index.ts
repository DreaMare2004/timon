/** The containers of each project: whether they run, where they answer, and starting, stopping or rebuilding them. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the CLI call.
  registerRoutes(ctx.timon.http.router());
}
