/**
 * The `memory` package: rules injected at spawn, raw facts, agent and project
 * memories, promotion proposals, agent docs. Without it a running Timon has no
 * memory: the prompts ship without their memory block, no rule is recalled at
 * spawn, no overnight job runs. What was learned stays in the database.
 */
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy, the CLI and the agents.
  registerRoutes(ctx.timon.http.router());
  ctx.timon.memory.start();
}
