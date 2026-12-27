/**
 * What the board runs: its routes, then the engine that starts and lands the
 * tasks. Read once `timon` is set, since the routes build their schemas as they
 * load.
 */
import { registerRoutes } from './routes.js';
import { registerRoutes as registerProjectTodoRoutes } from './project-todo-routes.js';
import { registerAttachmentRoutes } from './attachment-routes.js';
import { registerIntegrationRoutes } from './integration-routes.js';
import { registerPrRoutes } from './pr-routes.js';
import { registerExternalPrRoutes } from './external-pr-routes.js';
import { registerLandingRoutes } from './landing-routes.js';
import { registerForgeProposalRoutes } from './forge-proposal-routes.js';
import { registerForgeBranchRoutes } from './forge-branch-routes.js';
import { registerForgeAvatarRoutes } from './forge-avatar-routes.js';
import { registerKanbanPipelineRoutes } from './kanban-pipeline-routes.js';
import { registerKanbanPipelineAdjustmentRoutes } from './kanban-pipeline-adjustment-routes.js';
import { registerKanbanStepTemplateRoutes } from './kanban-step-template-routes.js';
import { registerKanbanProposalRoutes } from './kanban-proposal-routes.js';
import { registerApprovalRoutes } from './approval-routes.js';
import { registerHumanStepRoutes } from './human-step-routes.js';
import { timon, type PluginScope } from './timon.js';

export function start(ctx: PluginScope): void {
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy, the CLI and the agents.
  registerRoutes(timon.http.router());
  registerProjectTodoRoutes(timon.http.router());
  registerAttachmentRoutes(timon.http.router());
  registerIntegrationRoutes(timon.http.router());
  registerPrRoutes(timon.http.router());
  registerExternalPrRoutes(timon.http.router());
  registerLandingRoutes(timon.http.router());
  registerForgeProposalRoutes(timon.http.router());
  registerForgeBranchRoutes(timon.http.router());
  registerForgeAvatarRoutes(timon.http.router());
  registerKanbanPipelineRoutes(timon.http.router());
  registerKanbanPipelineAdjustmentRoutes(timon.http.router());
  registerKanbanStepTemplateRoutes(timon.http.router());
  registerKanbanProposalRoutes(timon.http.router());
  registerApprovalRoutes(timon.http.router());
  registerHumanStepRoutes(timon.http.router());

  timon.kanban.seedBundledPipelines();

  // `startDispatcher` registers `watchMissionComplete`, which MUST stay the
  // first consumer of `mission_complete` — it is the one that turns a suffered
  // death into BLOCKED, and the only path for a mission dead without closing
  // its task. It puts itself at the head of the bus: the order here does not
  // matter to it (`mission-complete-order.test.ts`).
  ctx.effect(() => timon.kanban.startDispatcher(timon.kanban.settingInt('DISPATCHER_INTERVAL_MS')));
  ctx.effect(() => timon.kanban.startTaskChain());
  // The wake loop itself belongs to the missions; what the board owes it is the
  // tasks left BLOCKED while nothing was listening.
  timon.kanban.sweepBlockedTasksAtBoot();
  // Learns when the pull request of a job is merged or closed; reaches the
  // network only while one is open.
  ctx.effect(() => timon.forge.startIntegrationPoller());
  // Runs the plugin steps of a job once its parts are complete
  // (`plugin-job-steps.ts`); holds its dependents until they pass.
  ctx.effect(() => timon.kanban.startPluginJobSteps());
  // A job of a project that merges locally lands when its `--landing local`
  // task is DONE, not through the forge.
  ctx.effect(() => timon.forge.watchLocalLandings());
  // Brings the verdict of a pull request's relecture back to its row.
  ctx.effect(() => timon.forge.watchReviewMissions());
  // An imported idea declined, duplicated or short of details: its issue's
  // answer (and closing) wait for a person in the "Publish on GitHub" window.
  ctx.effect(() => timon.forge.watchIssueOutcomes());
  // A pull request's page read a moment ago is dropped when its job moves.
  ctx.effect(() => timon.forge.watchPullRequestPages());
  // A publication cut by a stop is failed, and looked for on the forge before
  // it is written again.
  timon.forge.recoverInterruptedPublications();
  // A conflict resolution nobody published keeps fetched objects on the disk.
  timon.forge.sweepConflictScratch();

  // A card's files live as long as the card. The sweep catches the cards
  // deleted while this module was off.
  ctx.effect(() => {
    const stop = timon.kanban.watchTaskDeletions();
    const purged = timon.kanban.purgeOrphanTaskAttachments((id) => timon.kanban.db.getTask(id) !== undefined);
    if (purged.length > 0) console.log(`[task-attachments] removed the files of ${purged.length} deleted task(s)`);
    return stop;
  });
  // Same for the ideas of the TO DO notebook (`todo_deleted`).
  ctx.effect(() => {
    const stop = timon.kanban.watchTodoDeletions();
    const purged = timon.kanban.purgeOrphanTodoAttachments((id) => timon.kanban.db.getProjectTodo(id) !== undefined);
    if (purged.length > 0) console.log(`[attachments] removed the files of ${purged.length} deleted idea(s)`);
    return stop;
  });
}
