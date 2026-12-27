/**
 * The `dreams` package: the overnight pass that proposes improvement leads, and
 * the project scoring it ranks them with. Both read the long-term memory, which
 * the manifest `requires`.
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

/**
 * Options of the package. `ui` is the key the client half already reads to
 * decide whether the surfaces exist (same lever as `@timon/company`); it governs
 * the two background passes here TOO. One key to flip, and above all no
 * overnight pass burning credits to produce proposals no screen displays.
 * Absent means withheld.
 */
type DreamsOptions = { ui?: unknown };

export function apply(ctx: { timon: Timon }, options?: DreamsOptions): void {
  useTimon(ctx.timon);
  // Registered even when the feature is withheld: the CLI and the agents
  // address them, and a 404 would read as a broken daemon rather than as a
  // feature that is off.
  registerRoutes(ctx.timon.http.router());

  if (options?.ui !== true) return;
  ctx.timon.dreams.startNightly();
}
