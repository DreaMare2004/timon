/**
 * The knowledge vaults of this machine: the graph of their notes, the disc, a
 * note's text, and their declaration.
 *
 * The daemon keeps the list of vaults and reads them for its own needs; this
 * package shows them. Removing it stops its folder watchers and declares nothing
 * away.
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';
import { closeVaultDiscWatchers } from './vault-disc.js';
import { closeVaultGraphWatchers } from './vault-graph.js';

export function apply(ctx: { timon: Timon; effect(run: () => () => void): unknown }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  registerRoutes(ctx.timon.http.router());
  ctx.effect(() => () => {
    closeVaultGraphWatchers();
    closeVaultDiscWatchers();
  });
}
