/**
 * Opening the terminal of the machine Timon runs on, and showing a file in its
 * file manager. Needs a graphical session (`gui`): without one, there is
 * nothing to open. No web shell, by choice (see `terminal.ts`).
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy and the desktop app call.
  registerRoutes(ctx.timon.http.router());
}
