/**
 * The `machines` package: the other Timon daemons a person of this one pairs
 * with, so that one interface switches from one computer to another on the same
 * origin. The app relays to the active machine with the device token kept here.
 *
 * It ships switched off: it keeps credentials to other computers, a door the
 * user opens on purpose. The registry, the vault that seals the tokens and the
 * relays stay in the daemon (`timon.machines`); their life is this package's.
 *
 * What it does NOT carry: device pairing itself. The machine being reached
 * accepts a device without this package, which is only needed on the computer
 * that keeps the fleet.
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.timon.machines.startRelays();
}
