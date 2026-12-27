/** The recurring tasks: their clock, their routes, and the nightly backup that runs as one. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon; effect(run: () => () => void): unknown }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy, the CLI and the agents call.
  registerRoutes(ctx.timon.http.router());
  ctx.effect(() => ctx.timon.routines.startRoutines());
}
