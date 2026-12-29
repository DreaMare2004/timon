/** A project's repository: its branches, its history, its remotes, and the folder an agent works in. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy, the CLI and the agents call.
  registerRoutes(ctx.timon.http.router());
}
