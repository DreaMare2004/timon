/**
 * The Apps catalogue: remote MCP servers hosted by their own publisher,
 * connected in one click.
 *
 * What it owns: the reviewed entries (`catalog/`), the routes that list them
 * and turn one into an MCP server, and their cards in the Connectors space.
 * What it does not: the MCP storage, the OAuth flow and the launch, which stay
 * in the daemon and in the routes of `@timon/agents`, hence `requires`.
 * Uninstalling it takes the cards and the routes away; servers already
 * connected stay, as ordinary MCP servers.
 */
import { registerMcpAppsRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  registerMcpAppsRoutes(ctx.timon.http.router());
}
