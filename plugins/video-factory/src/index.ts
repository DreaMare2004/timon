/** The progress of the video productions of the neighbouring `video-factory` project, read from its own database. */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the CLI call.
  registerRoutes(ctx.timon.http.router());
}
