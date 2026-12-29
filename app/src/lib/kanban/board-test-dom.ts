/**
 * The sources of the `kanban` package for its tests: one bundle, bound to the
 * app's own modules as the platform binds the shipped half, so what two files
 * share (a list kept for the page, a draft) is shared here too.
 */
import { packageSources } from '@/lib/package-client-test-dom';

type Sources = {
  'agent-type-model': typeof import('../../../../plugins/kanban/src/agent-type-model');
  'board-refresh': typeof import('../../../../plugins/kanban/src/board-refresh');
  'conflict-dialog-context': typeof import('../../../../plugins/kanban/src/conflict-dialog-context');
  'contributor-conflicts-setting': typeof import('../../../../plugins/kanban/src/contributor-conflicts-setting');
  'forge-proposals-api': typeof import('../../../../plugins/kanban/src/forge-proposals-api');
  'job-dialog': typeof import('../../../../plugins/kanban/src/job-dialog');
  'kanban-card-slot': typeof import('../../../../plugins/kanban/src/kanban-card-slot');
  'kanban-filters-context': typeof import('../../../../plugins/kanban/src/kanban-filters-context');
  'kanban-page': typeof import('../../../../plugins/kanban/src/kanban-page');
  'kanban-proposal-kind': typeof import('../../../../plugins/kanban/src/kanban-proposal-kind');
  'kanban-task-card': typeof import('../../../../plugins/kanban/src/kanban-task-card');
  'kanban-todo-column': typeof import('../../../../plugins/kanban/src/kanban-todo-column');
  'landing-api': typeof import('../../../../plugins/kanban/src/landing-api');
  'landing-events': typeof import('../../../../plugins/kanban/src/landing-events');
  'landing-land': typeof import('../../../../plugins/kanban/src/landing-land');
  'landing-widget': typeof import('../../../../plugins/kanban/src/landing-widget');
  'new-step-type': typeof import('../../../../plugins/kanban/src/new-step-type');
  'pipeline-adjustment-model': typeof import('../../../../plugins/kanban/src/pipeline-adjustment-model');
  'pipeline-adjustments-setting': typeof import('../../../../plugins/kanban/src/pipeline-adjustments-setting');
  'pipeline-draft-store': typeof import('../../../../plugins/kanban/src/pipeline-draft-store');
  'pipeline-edit-model': typeof import('../../../../plugins/kanban/src/pipeline-edit-model');
  'pipeline-editor-host': typeof import('../../../../plugins/kanban/src/pipeline-editor-host');
  'pipeline-editor-model': typeof import('../../../../plugins/kanban/src/pipeline-editor-model');
  'pipelines-page': typeof import('../../../../plugins/kanban/src/pipelines-page');
  'product-kanban-card': typeof import('../../../../plugins/kanban/src/product-kanban-card');
  'product-pipeline-editor': typeof import('../../../../plugins/kanban/src/product-pipeline-editor');
  'product-todo-form': typeof import('../../../../plugins/kanban/src/product-todo-form');
  'product-todo-landing': typeof import('../../../../plugins/kanban/src/product-todo-landing');
  'project-default-pipeline-setting': typeof import('../../../../plugins/kanban/src/project-default-pipeline-setting');
  'project-todo-tag-chips': typeof import('../../../../plugins/kanban/src/project-todo-tag-chips');
  'project-todo-tile': typeof import('../../../../plugins/kanban/src/project-todo-tile');
  'proposal-handoff': typeof import('../../../../plugins/kanban/src/proposal-handoff');
  'publish-dialog': typeof import('../../../../plugins/kanban/src/publish-dialog');
  'pull-request-page-api': typeof import('../../../../plugins/kanban/src/pull-request-page-api');
  'pull-request-setting': typeof import('../../../../plugins/kanban/src/pull-request-setting');
  'pull-requests-model': typeof import('../../../../plugins/kanban/src/pull-requests-model');
  'pull-requests-widget': typeof import('../../../../plugins/kanban/src/pull-requests-widget');
  'queue-rail': typeof import('../../../../plugins/kanban/src/queue-rail');
  'queue-rail-filter': typeof import('../../../../plugins/kanban/src/queue-rail-filter');
  'step-library': typeof import('../../../../plugins/kanban/src/step-library');
  'step-library-api': typeof import('../../../../plugins/kanban/src/step-library-api');
  'step-library-model': typeof import('../../../../plugins/kanban/src/step-library-model');
  'task-links-badge': typeof import('../../../../plugins/kanban/src/task-links-badge');
  'task-params-badge': typeof import('../../../../plugins/kanban/src/task-params-badge');
  'todo-card-parts': typeof import('../../../../plugins/kanban/src/todo-card-parts');
  'todo-issue-chips': typeof import('../../../../plugins/kanban/src/todo-issue-chips');
  'todo-landing-slot': typeof import('../../../../plugins/kanban/src/todo-landing-slot');
  'use-forge-proposals': typeof import('../../../../plugins/kanban/src/use-forge-proposals');
};

export async function boardSource<File extends keyof Sources>(file: File): Promise<Sources[File]> {
  const leave = await pageForTheKit();
  try {
    return (await packageSources('kanban', FILES) as unknown as Sources)[file];
  } finally {
    leave();
  }
}

/** The product's form in its slot, as the mounted package puts it: an idea's modal paints nothing without it. Once, until the slots are reset. */
export async function registerProductTodoForm(): Promise<void> {
  const { ProductTodoForm } = await boardSource('product-todo-form');
  const { declareSlot, register, slotEntries, slotKind, TODO_FORM_SLOT } = await import('@/lib/plugin-host/slots');
  if (slotKind(TODO_FORM_SLOT) === null) declareSlot(TODO_FORM_SLOT, 'single');
  if (slotEntries(TODO_FORM_SLOT).length === 0) register({ slot: TODO_FORM_SLOT, fallback: true, pluginId: 'kanban' }, ProductTodoForm);
}

/** React and Radix decide once, when they load, whether they are in a page: a test without its own gets one for that long. */
async function pageForTheKit(): Promise<() => void> {
  if (typeof document !== 'undefined') return () => {};
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('');
  const undo = Object.entries({ window, document: window.document }).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  return () => { for (const back of undo) back(); window.close(); };
}

const FILES = [
  'agent-type-model', 'board-refresh', 'conflict-dialog-context', 'contributor-conflicts-setting', 'forge-proposals-api',
  'job-dialog', 'kanban-card-slot', 'kanban-filters-context', 'kanban-page',
  'kanban-proposal-kind', 'kanban-task-card', 'kanban-todo-column', 'landing-api',
  'landing-events', 'landing-land', 'landing-widget', 'new-step-type',
  'pipeline-adjustment-model', 'pipeline-adjustments-setting', 'pipeline-draft-store', 'pipeline-edit-model',
  'pipeline-editor-host', 'pipeline-editor-model', 'pipelines-page', 'product-kanban-card',
  'product-pipeline-editor', 'product-todo-form', 'product-todo-landing', 'project-default-pipeline-setting',
  'project-todo-tag-chips', 'project-todo-tile', 'proposal-handoff', 'publish-dialog',
  'pull-request-page-api', 'pull-request-setting', 'pull-requests-model', 'pull-requests-widget',
  'queue-rail', 'queue-rail-filter', 'step-library', 'step-library-api', 'step-library-model', 'task-links-badge',
  'task-params-badge', 'todo-card-parts', 'todo-issue-chips', 'todo-landing-slot',
  'use-forge-proposals',
] as const satisfies readonly (keyof Sources)[];
