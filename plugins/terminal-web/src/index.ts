/** A real terminal in the browser: the routes and the stream of the user's own shells, which the daemon keeps. */
import { createUpgradeHandler, registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon; effect(fn: () => () => void): void }): void {
  useTimon(ctx.timon);
  const sessions = ctx.timon.terminal.openSessions();
  registerRoutes(ctx.timon.http.router(), sessions);
  const upgrade = createUpgradeHandler(sessions);
  ctx.timon.http.upgrade(upgrade);
  ctx.effect(() => () => upgrade.close());
}
