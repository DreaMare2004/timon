/**
 * What happens on the projects: their activity and what they consumed, for the
 * card, the Agents page, the project panel and the command line. The projects
 * themselves (their list, settings and roles) belong to the foundation: this
 * package gone, they are all still there.
 */
import { registerProjectActivityRoutes } from './activity-routes.js';
import { useTimon, type Timon } from './timon.js';
import { registerProjectUsageRoutes } from './usage-routes.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the CLI call.
  const router = ctx.timon.http.router();
  registerProjectActivityRoutes(router);
  registerProjectUsageRoutes(router);
}
