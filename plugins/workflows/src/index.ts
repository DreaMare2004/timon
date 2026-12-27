/**
 * Workflows: the routes, and the clock that keeps the engine going. The engine
 * and the tables stay in the daemon (`orchestrator/src/workflows/`): without
 * this package a run in flight waits, a trigger's `workflow` action reports it
 * is unavailable, and everything resumes when the package is back.
 */
import type { Timon } from './timon.js';
import { timon, useTimon } from './timon.js';
import { registerRoutes } from './routes.js';

type Context = { timon: Timon; effect(setup: () => () => unknown): unknown };

/** The architect agent is created, and the per-workflow agents of older versions removed. */
function prepareAgents(): () => void {
  let active = true;
  // The purge lists agents, whose default backend only exists once the providers are
  // mounted; run synchronously at boot it threw and took the whole daemon down.
  void timon.workflows.whenProvidersLoaded().then(() => {
    if (!active) return;
    timon.workflows.seedWorkflowArchitect();
    const purged = timon.workflows.purgeLegacyWorkflowCoordinators();
    if (purged) console.log(`[workflows] removed ${purged} legacy per-workflow agent(s); assign an existing agent to each workflow`);
  }).catch((error: Error) => console.error(`[workflows] initialization failed: ${error.message}`));
  return () => { active = false; };
}

function followMissions(): void {
  const { completeWorkflowTurn, failWorkflowMission, scheduleKanbanPipelineCheck } = timon.workflows;
  // Every bus event, `mission_complete` included, goes out on the `event`
  // channel: there is no channel per kind.
  timon.events.on((event) => {
    if (event.kind === 'event' && event.type === 'result') completeWorkflowTurn(event.missionId, event.payload);
    if (event.kind === 'event' && event.type === 'turn_interrupted') failWorkflowMission(event.missionId, 'turn interrupted');
    if (event.kind === 'event' && event.type === 'rate_limit') failWorkflowMission(event.missionId, 'rate limited');
    // A mission that ends with its node still running will never close it: a
    // `completed` one already delivered its `result`, so only these two are
    // left for the 30 s reconcile, which would blame a restart.
    if (event.kind === 'mission_complete' && (event.status === 'failed' || event.status === 'terminated')) {
      failWorkflowMission(event.missionId, `mission ${event.status}`);
    }
    // What can end a Kanban chain a `kanban.pipeline` node waits for.
    if (event.kind === 'task_done' || event.kind === 'task_blocked' || event.kind === 'task_deleted' || event.kind === 'approval_resolved') {
      scheduleKanbanPipelineCheck();
    }
  });
}

function runClock(): () => Promise<void> {
  const { abortPluginExecutors, flushWorkflowReports, reconcile, startPluginWorkflowTriggers, tickWorkflowTriggers } = timon.workflows;
  const stopPluginTriggers = startPluginWorkflowTriggers();
  const tick = () => { void reconcile(); tickWorkflowTriggers(Date.now(), true); };
  tick();
  void flushWorkflowReports();
  const reports = setInterval(() => { void flushWorkflowReports(); }, 2000);
  const timer = setInterval(tick, 30_000);
  return async () => {
    clearInterval(timer);
    clearInterval(reports);
    abortPluginExecutors();
    await stopPluginTriggers();
  };
}

export function apply(ctx: Context): void {
  useTimon(ctx.timon);
  ctx.effect(prepareAgents);
  registerRoutes(timon.http.router());
  // Offered whether the triggers run or not: they ask for it when one fires.
  timon.workflows.serveTriggerAction();
  timon.workflows.migrateLegacyWorkflowTriggers();
  followMissions();
  ctx.effect(runClock);
}
