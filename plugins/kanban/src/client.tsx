/**
 * Browser half of the Kanban: the board with its TO DO column, the pipelines
 * page, the widgets of the ideas, of the jobs and of the pull requests, the
 * rows of a project's window, and the product's occupant of every slot the
 * board opens to plugins.
 *
 * The words stay in the app's locale files, read through `t` of `@timon/ui`:
 * a package carries every language it speaks in the file each page loads
 * first, and the board has close to a thousand of them.
 */
import { createElement, lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { KanbanSquare, Route } from 'lucide-react';
import {
  CONFLICT_DIALOG_SLOT, installPackageStyles, JOB_DIALOG_SLOT, KANBAN_CARD_SLOT, PIPELINE_EDITOR_SLOT, ProductTaskForm, PROJECT_SETTINGS_SLOT,
  PUBLISH_DIALOG_SLOT, PULL_REQUEST_DIALOG_SLOT, registerCockpitCard, registerDefaultOccupant, registerProductPage, registerProposalKind,
  scopedToPackage, TASK_FORM_SLOT, TODO_FORM_SLOT, TODO_LANDING_SLOT, whileZoneVisible, widgetPicto, type ClientContext, type WidgetProps,
} from '@timon/system';
import { t } from '@timon/ui';
import css from 'timon:styles';
import { ForgeProposalDialogHost } from './forge-proposal-host.js';

const PLUGIN = 'kanban';
/** The Pipelines page: its address predates its nav entry, and links already published keep it. */
const PIPELINES_PAGE = '/kanban/pipelines';

/** The project panel's section of the pipeline rows, right after its agents; its label is a locale key. */
export const PIPELINES_SECTION = { id: 'pipelines', label: 'kanbanPipelines.projectSection', after: 'agents' } as const;

/** What an agent may propose in a chat for this package: `kanban_pipeline_propose` and `kanban_step_propose`. */
const PROPOSAL_KINDS = ['kanban-pipeline', 'kanban-step'];

/** A screen in a file of its own, fetched when it first paints, inside the scope the package's styles are written for. */
function part<P extends object>(Lazy: LazyExoticComponent<ComponentType<P>>): ComponentType<P> {
  const Part = Lazy as unknown as ComponentType<P>;
  return scopedToPackage<P>(PLUGIN, (props) => <Suspense fallback={null}><Part {...props} /></Suspense>);
}

/** A row of a project's window, which may paint nothing: it lays the scope itself (`scope.tsx`). */
function row(Lazy: LazyExoticComponent<ComponentType>): ComponentType {
  return () => <Suspense fallback={null}><Lazy /></Suspense>;
}

const KanbanPage = part(lazy(() => import('./page.js').then((m) => ({ default: m.KanbanPage }))));
const KanbanPipelinesPage = part(lazy(() => import('./pipelines-page.js').then((m) => ({ default: m.KanbanPipelinesPage }))));
const KanbanTodoColumn = part(lazy(() => import('./kanban-todo-column.js').then((m) => ({ default: m.KanbanTodoColumn }))));
const ProjectTodoTile = part(lazy(() => import('./project-todo-tile.js').then((m) => ({ default: m.ProjectTodoTile }))));
const ProjectTodoWidget = part(lazy(() => import('./project-todo-project-widget.js').then((m) => ({ default: m.ProjectTodoWidget }))));
const PullRequestsWidget = part(lazy(() => import('./pull-requests-widget.js').then((m) => ({ default: m.PullRequestsWidget }))));
const LandingWidget = part(lazy(() => import('./landing-widget.js').then((m) => ({ default: m.LandingWidget }))));

const QueueRail = part(lazy(() => import('./queue-rail.js').then((m) => ({ default: m.QueueRail }))));

const ProductKanbanCard = part(lazy(() => import('./product-kanban-card.js').then((m) => ({ default: m.ProductKanbanCard }))));
const ProductTodoForm = part(lazy(() => import('./product-todo-form.js').then((m) => ({ default: m.ProductTodoForm }))));
const ProductTodoLanding = part(lazy(() => import('./product-todo-landing.js').then((m) => ({ default: m.ProductTodoLanding }))));
const ProductJobDialog = part(lazy(() => import('./landing-preview-dialog.js').then((m) => ({ default: m.ProductJobDialog }))));
const ProductPublishDialog = part(lazy(() => import('./product-publish-dialog.js').then((m) => ({ default: m.ProductPublishDialog }))));
const ProductConflictDialog = part(lazy(() => import('./product-conflict-dialog.js').then((m) => ({ default: m.ProductConflictDialog }))));
const ProductPullRequestDialog = part(lazy(() => import('./product-pull-request-dialog.js').then((m) => ({ default: m.ProductPullRequestDialog }))));
const ProductPipelineEditor = part(lazy(() => import('./product-pipeline-editor.js').then((m) => ({ default: m.ProductPipelineEditor }))));

const PullRequestSetting = row(lazy(() => import('./pull-request-setting.js').then((m) => ({ default: m.PullRequestSetting }))));
const ContributorConflictsSetting = row(lazy(() => import('./contributor-conflicts-setting.js').then((m) => ({ default: m.ContributorConflictsSetting }))));
const ProjectDefaultPipelineSetting = row(lazy(() => import('./project-default-pipeline-setting.js').then((m) => ({ default: m.ProjectDefaultPipelineSetting }))));
const PipelineAdjustmentsSetting = row(lazy(() => import('./pipeline-adjustments-setting.js').then((m) => ({ default: m.PipelineAdjustmentsSetting }))));

/**
 * The ideas notebook was a module of its own (`@timon/backlog`), whose option
 * chose between the column and a cockpit tile. It belongs to the Kanban: the
 * column is the board's first. What it keeps: the orchestrator NEVER takes
 * work from it, that is what sets it apart from PENDING. The tile is a widget
 * in its own right, movable to any widget zone, which takes nothing away from
 * the board.
 */
export function apply(ctx: ClientContext): void {
  const { realtime } = ctx;
  ctx.effect(() => installPackageStyles(PLUGIN, css));

  registerProductPage(ctx, {
    route: '/kanban',
    Component: KanbanPage,
    nav: { label: () => t('nav.kanban'), icon: KanbanSquare, order: 60, zone: 'nav.kanban', exceptRoutes: [PIPELINES_PAGE] },
  });
  // The pipelines and their steps serve the Kanban, the workflows and the
  // projects' adjustments: an entry of their own, right after the Kanban,
  // lit on both tabs (the tab is a query, not a route).
  registerProductPage(ctx, {
    route: PIPELINES_PAGE,
    Component: KanbanPipelinesPage,
    nav: { label: () => t('nav.pipelines'), icon: Route, order: 61, zone: 'nav.kanban' },
  });

  // Default occupants of the board's slots: a plugin that takes one replaces
  // the product's everywhere it is painted. The task form is the app's (the
  // Agents page opens it without this package): it is only offered here.
  registerDefaultOccupant(ctx, TASK_FORM_SLOT, ProductTaskForm);
  registerDefaultOccupant(ctx, KANBAN_CARD_SLOT, ProductKanbanCard);
  registerDefaultOccupant(ctx, TODO_FORM_SLOT, ProductTodoForm);
  // Where the branch of an idea's jobs stands, beside its tags.
  registerDefaultOccupant(ctx, TODO_LANDING_SLOT, ProductTodoLanding);
  // A job's diff, commits, pre-checks and links, opened from the Jobs and Pull
  // requests widgets and from an idea's landing badge.
  registerDefaultOccupant(ctx, JOB_DIALOG_SLOT, ProductJobDialog);
  // The one dialog through which a text of Timon's reaches GitHub, read and approved first.
  registerDefaultOccupant(ctx, PUBLISH_DIALOG_SLOT, ProductPublishDialog);
  registerDefaultOccupant(ctx, CONFLICT_DIALOG_SLOT, ProductConflictDialog);
  registerDefaultOccupant(ctx, PULL_REQUEST_DIALOG_SLOT, ProductPullRequestDialog);
  registerDefaultOccupant(ctx, PIPELINE_EDITOR_SLOT, ProductPipelineEditor);
  // The publication an address asks for (`?forge-proposal=…`), over any page.
  ctx.slots.register({ slot: 'overlay', key: 'forge-proposal' }, ForgeProposalDialogHost);
  ctx.effect(() => {
    const leaves = PROPOSAL_KINDS.map((kind) => registerProposalKind(kind, () => import('./kanban-proposal-kind.js').then((m) => m.KANBAN_PROPOSAL_RENDERER)));
    return () => { for (const leave of leaves) leave(); };
  });

  // The rows of a project's window. First whether the project's jobs merge
  // locally or land through a pull request, and where it goes.
  ctx.slots.register({ slot: PROJECT_SETTINGS_SLOT, key: 'pull-requests', order: 10 }, PullRequestSetting);
  // Whether Timon asks a contributor to resolve a conflict of their pull
  // request, or may resolve it itself. It paints nothing for a project that
  // does not open pull requests on GitHub.
  ctx.slots.register({ slot: PROJECT_SETTINGS_SLOT, key: 'contributor-conflicts', order: 20 }, ContributorConflictsSetting);
  // The project's pipelines get a section of their own, right after its agents
  // (who run the steps), rather than a place among the integrations: the
  // pipeline new tasks and series start in, then the project's own adjustments.
  ctx.slots.register({ slot: PROJECT_SETTINGS_SLOT, key: 'default-pipeline', order: 25, section: PIPELINES_SECTION }, ProjectDefaultPipelineSetting);
  ctx.slots.register({ slot: PROJECT_SETTINGS_SLOT, key: 'pipeline-adjustments', order: 30, section: PIPELINES_SECTION }, PipelineAdjustmentsSetting);

  // First in the list: the ideas column comes before the statuses. A negative
  // `order` keeps it in front even if a third-party plugin registers without
  // declaring one (those sort last).
  ctx.effect(() => whileZoneVisible('kanban.todo', () => (
    ctx.slots.register({ slot: 'kanban.column', key: 'todo', order: -10 }, () => <KanbanTodoColumn realtime={realtime} />)
  )));

  // `frame: 'none'`: each tile paints its own chassis, whose bar under the
  // title counts what it holds; framing it as well would give two headers.
  // `formerIds`: the place a person gave the card while the Kanban was a module.
  const widget = (key: string, picto: string, options: { title: string; description: string; height: number; tabTitle?: string; liveCount?: boolean }) => ({
    zone: 'droite' as const, minHeight: 160, frame: 'none' as const, icon: widgetPicto(picto), formerIds: [`plugin:@timon/kanban:${key}`], ...options,
  });
  registerCockpitCard(ctx, {
    key: 'todo',
    widget: widget('todo', 'allTodo', { title: t('widgetCatalog.allTodo.title'), description: t('widgetCatalog.allTodo.description'), height: 320 }),
    Component: (props: WidgetProps) => <ProjectTodoTile {...props} realtime={realtime} scope={{ kind: 'all' }} titre={t('projectTodo.titleAll')} />,
  });
  // The notebook of a single project, which fits just as well in a chat's rail
  // (the project comes from the agent) as elsewhere (it asks which one).
  registerCockpitCard(ctx, {
    key: 'project-todo',
    widget: widget('project-todo', 'projectTodo', { title: t('widgetCatalog.projectTodo.title'), description: t('widgetCatalog.projectTodo.description'), height: 300 }),
    Component: (props: WidgetProps) => <ProjectTodoWidget {...props} realtime={realtime} />,
  });
  // The pull requests open on the repository of one project in `pr` mode, and
  // their read-only relecture: "Review" prepares a brief the person reads and
  // sends; the verdict comes back on the row. With the jobs widget below, part
  // of the chat's "Git" stack (`widget-defaults.ts`).
  registerCockpitCard(ctx, {
    key: 'pull-requests',
    widget: widget('pull-requests', 'pullRequests', {
      title: t('widgetCatalog.pullRequests.title'), description: t('widgetCatalog.pullRequests.description'),
      tabTitle: t('widgetCatalog.pullRequests.tab'), liveCount: true, height: 320,
    }),
    Component: PullRequestsWidget,
  });
  // The jobs that land through a pull request, grouped by what they wait for:
  // their state, the forge's checks and a preview of the diff before the push.
  // In a chat's rail it narrows to the conversation's project.
  // The key stays `landings`: it is the widget's placement id.
  registerCockpitCard(ctx, {
    key: 'landings',
    widget: widget('landings', 'jobs', { title: t('widgetCatalog.jobs.title'), description: t('widgetCatalog.jobs.description'), liveCount: true, height: 320 }),
    Component: LandingWidget,
  });
  // What runs and what waits, in the cockpit's right column on a fresh install
  // (`widget-defaults.ts`). It was a card of the agents module: hence its zone
  // and its former id.
  registerCockpitCard(ctx, {
    key: 'tasks',
    widget: {
      title: t('widgetCatalog.taskQueue.title'), description: t('widgetCatalog.taskQueue.description'), icon: widgetPicto('taskQueue'),
      zone: 'agents.right.widget', height: 400, minHeight: 180, frame: 'none', formerIds: ['plugin:@timon/agents:tasks'],
    },
    Component: QueueRail,
  });
}
