/**
 * Lets an agent that has the right drive a machine's mouse and keyboard
 * through the desktop app. The daemon only authorizes and relays: the desktop
 * holds the screen and the stop switch.
 */
import { registerComputerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  registerComputerRoutes(ctx.timon.http.router());
}
