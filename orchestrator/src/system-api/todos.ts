/**
 * System area `todos`: the TO DO notebook, for a package that adds fields to
 * its ideas, and the outcomes stored beside them. A read goes through a viewer:
 * an idea nobody may see answers like a missing one.
 */
import { registerTodoExtension, TodoExtensionError, type TodoExtension } from '../project-todo-extensions.js';
import { ensureOutcomeTable, getOutcome, putOutcome } from '../todo-outcomes.js';
import { scopedDb } from '../users/scoped-db.js';
import type { SystemScope } from './index.js';

type Viewer = Parameters<typeof scopedDb>[0];

export function open({ ctx }: SystemScope) {
  ensureOutcomeTable();
  return {
    get: (viewer: Viewer, id: number) => scopedDb(viewer).getProjectTodo(id) ?? null,
    /** Fields of an idea the package owns, until it unloads. */
    registerExtension(extension: TodoExtension): void {
      ctx.effect(() => registerTodoExtension(extension));
    },
    TodoExtensionError,
    getOutcome,
    putOutcome,
  };
}
