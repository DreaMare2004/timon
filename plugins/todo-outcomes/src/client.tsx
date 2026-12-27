/**
 * Browser half: the outcome block of a TO DO idea, in the detail dialog. The
 * block hides itself while the daemon keeps idea outcomes off
 * (`TIMON_TODO_OUTCOME_ENABLED`).
 */
import { installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { OutcomeBlock } from './outcome-block.js';

const PLUGIN = 'todo-outcomes';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.slots.register({ slot: 'kanban.todo.detail', order: 10 }, scopedToPackage(PLUGIN, OutcomeBlock));
}
