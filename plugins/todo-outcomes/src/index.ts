/**
 * Tells the author of an idea what became of it.
 *
 * An idea of the TO DO notebook (typically a tester's report `TIM-…` or a
 * suggestion `SUG-…`) gets an outcome — fixed, declined, duplicate, needs info,
 * in progress, planned — and a public note. The package keeps them in their own
 * table, closes the idea on a settling outcome, and publishes `todo_resolved`
 * for a trigger to forward to the channel the idea came from (a chat bot, an
 * issue tracker…).
 *
 * The notebook knows none of this: the package rides its extension hook, and
 * occupies the `kanban.todo.detail` slot on the screen side. Without it, a
 * write that carries an outcome is refused by the notebook like any unknown field.
 * Off unless `TIMON_TODO_OUTCOME_ENABLED` is set: the package loads (its data
 * stays readable, a 403 tells the caller why) but accepts no outcome.
 */
import { createOutcomeExtension } from './outcome.js';
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.timon.todos.registerExtension(createOutcomeExtension());
}
