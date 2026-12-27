/**
 * The board: tasks, pipelines, series fallback plans, and the "TO DO" notebook
 * of parked ideas. The "code" half (git worktrees, merge) is the package
 * `kanban-code`, which may be absent.
 *
 * The notebook's table stays separate from `tasks` on purpose (see
 * `project-todo-routes.ts`): that is what keeps the dispatcher structurally
 * unable to pick an idea up. Tables and rules are the daemon's: without this
 * package the tasks wait, they are not lost.
 */
import { useTimon, type PluginScope } from './timon.js';

export async function apply(ctx: PluginScope): Promise<void> {
  useTimon(ctx.timon);
  const { start } = await import('./board.js');
  start(ctx);
}
