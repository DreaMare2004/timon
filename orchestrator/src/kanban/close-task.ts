/** Closing a task: what every path that closes one does, in the same order. */
import { killAgent, missionTurnActive } from '../agent.js';
import { bus, type BusEvent } from '../bus.js';
import { shaInBase, taskRepo, inspectGitBranch, evaluateCodeDone } from '../code-gate.js';
import { type TaskRow, dbApi } from '../db.js';
import { humanStepCloseRefusal } from '../human-step.js';
import { isCodeOnlyPipeline } from '../pipeline-modes.js';
import { scopedDb } from '../users/scoped-db.js';

/**
 * A sha on a full-pipeline `code` task skips its review, releases its
 * dependents and closes its idea (TIM-0109, marked merged by hand). Every
 * path that records one refuses a commit git places outside the base; a
 * commit this clone does not have is taken on trust, as it may be a PR
 * merged on GitHub and not fetched yet.
 */
export function mergedShaRefusal(task: TaskRow, sha: string): string | null {
  if (task.type !== 'code' || isCodeOnlyPipeline(task.pipeline)) return null;
  if (shaInBase(taskRepo(task), task.base_branch, sha) !== 'not_contained') return null;
  return `Commit ${sha} is not in ${task.base_branch} of this repository. Check the sha of the merge.`;
}

type ScopedTaskReader = ReturnType<typeof scopedDb>['getTask'];

/**
 * Closing of a task: code gate, status transition, process stop.
 *
 * Shared by `PUT /api/tasks/:id` and `POST /api/tasks/close`, so that both
 * paths do exactly the same thing. The order matters: the merge sha is
 * set by the caller BEFORE this call (the merge guard refuses DONE without it),
 * then the code gate's annotation, then the transition, then the deferred stop of the
 * process (`stopClosedTaskMission`) — it is the process's exit that publishes
 * `mission_complete`, hence that primes the verification-loop and the doc task.
 */
export function closeTask(
  getTask: ScopedTaskReader,
  task: TaskRow,
  status: 'DONE' | 'BLOCKED',
  opts: { doneComment?: string; blockedReason?: string; summary?: string; byPerson?: boolean },
): void {
  const taskId = task.id;
  // A person's step is closed by its settlement alone (`human-step.ts`): the
  // callers refuse it with a status of their own first; this holds if a new
  // path forgets to.
  if (status === 'DONE') {
    const refusal = humanStepCloseRefusal(task);
    if (refusal) throw new Error(refusal);
  }
  let doneComment = opts.doneComment;
  // Before the transition, like the merge sha: `task_done` builds the return
  // from the stored row. Rewritten on every close so a reopened task never
  // shows the summary of an earlier attempt.
  dbApi.setTaskDoneSummary(taskId, status === 'DONE' ? opts.summary ?? null : null);
  // Prefix the report so missing work or merge evidence stays visible in review.
  if (status === 'DONE' && task.type === 'code' && task.branch_name) {
    const git = inspectGitBranch(task.worktree_path, task.branch_name, task.base_branch, task.pipeline, task.merged_commit_sha);
    const annotation = evaluateCodeDone(task, git);
    if (annotation) doneComment = doneComment ? `${annotation}\n\n${doneComment}` : annotation;
  }
  dbApi.updateTaskStatus(taskId, status, {
    blockedReason: opts.blockedReason,
    doneComment,
    byPerson: opts.byPerson,
  });
  // A dispatched task runs in a `persistentProcess` mission: after its
  // `result` the process keeps stdin open and stays idle indefinitely →
  // `proc.on('exit')` never fires → `mission_complete` never published → the
  // pipeline does not start. So its process is terminated cleanly. killAgent
  // is idempotent (no-op if already dead). ONLY the missions of a dispatched task
  // are touched — never the interactive chat missions, persistent by design.
  if (task.mission_id) stopClosedTaskMission(getTask, task.mission_id, taskId, `task ${taskId} ${status}`);
}

/**
 * Grace period before a closed task's process is stopped. The agent closes its
 * task through its own stdio MCP server (`kanban_mark_as_done`), a child of the
 * very process being killed: killed in the same tick, that server died before
 * the HTTP answer reached it, the agent read "Connection closed", took the
 * close for a failure and retried on a task already DONE.
 */
export const CLOSED_TASK_STOP_DELAY_MS = 1_000;

/** Ceiling on the wait for the turn to end: a turn that never finishes must not
 *  keep a closed task's process alive for ever. */
export const CLOSED_TASK_TURN_WAIT_MAX_MS = 10 * 60_000;

const pendingStops = new Set<string>();

/**
 * Non-blocking and idempotent: one stop per mission however many closes race.
 *
 * The agent closes its task from inside its turn (the MCP call is part of it),
 * and still writes its final answer afterwards. Stopping a fixed second later
 * cut that answer short on every backend whose turn lasts longer than that
 * (issue #161: Pi, "the session is closed"). So the stop waits for the turn to
 * end (`turn_complete`), then keeps the short grace period above. A task
 * reopened meanwhile is left running; an explicit Stop still interrupts at once
 * (it does not go through here).
 */
function stopClosedTaskMission(getTask: ScopedTaskReader, missionId: string, taskId: string, detail: string): void {
  if (pendingStops.has(missionId)) return;
  pendingStops.add(missionId);
  let grace: NodeJS.Timeout | undefined;
  let ceiling: NodeJS.Timeout | undefined;
  const settle = (): void => {
    clearTimeout(grace);
    clearTimeout(ceiling);
    bus.off('event', onEvent);
    pendingStops.delete(missionId);
  };
  const stop = (): void => {
    settle();
    // The closing caller may have lost access to the project during the turn.
    const status = getTask(taskId)?.status;
    if (status !== 'DONE' && status !== 'BLOCKED') return;
    killAgent(missionId, { source: 'kanban: task closed', detail });
  };
  const armGrace = (): void => {
    clearTimeout(grace);
    grace = setTimeout(() => {
      // A cancelled turn (steer) is followed by a new one: keep waiting.
      if (missionTurnActive(missionId)) return;
      stop();
    }, CLOSED_TASK_STOP_DELAY_MS);
    // A pending stop must not hold a shutting-down daemon open: its exit stops
    // the process anyway.
    grace.unref();
  };
  const onEvent = (ev: BusEvent): void => {
    if (!('missionId' in ev) || ev.missionId !== missionId) return;
    if (ev.kind === 'turn_complete') armGrace();
    // The process is already gone: nothing left to stop.
    else if (ev.kind === 'mission_complete') settle();
  };
  bus.on('event', onEvent);
  ceiling = setTimeout(stop, CLOSED_TASK_TURN_WAIT_MAX_MS);
  ceiling.unref();
  if (!missionTurnActive(missionId)) armGrace();
}
