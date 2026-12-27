/**
 * Does the work around a closed Kanban task still move by itself?
 *
 * The wake loop holds a return that calls for no decision. It may only do so
 * while something else is bound to report later: once nothing moves, what is
 * held leaves. Which tasks count as unfinished is the rule of a delegated job
 * (`missionWaitReasons`). On top of it, an unfinished task that nothing will
 * start does not move: the series would otherwise keep its returns for ever
 * behind a blocked task or a person who does not answer.
 *
 * Everything is read from the database, so it survives a restart.
 */
import type { approvalStateOf } from './chain-approval.js';
import { dbApi, type TaskRow } from './db.js';
import type { chainStepOutcome, holdsForPerson } from './human-step.js';
import { missionWaitReasons } from './mission-wait.js';
import { nextStep } from './pipeline-evaluator.js';
import type { taskDepsGate } from './task-deps-gate.js';
import { isMirrorTask } from './task-mirror.js';
import { accountBlock } from './users/account-access.js';

// These gates load the dispatcher, which itself loads the wake loop.
type Gates = {
  approvalStateOf: typeof approvalStateOf;
  chainStepOutcome: typeof chainStepOutcome;
  holdsForPerson: typeof holdsForPerson;
  taskDepsGate: typeof taskDepsGate;
};

/** The work a task belongs to: its series, else its batch, else its own chain. */
export function workKeyOf(task: TaskRow): string {
  if (task.series_id) return `series:${task.series_id}`;
  if (task.group_id) return `group:${task.group_id}`;
  return `task:${rootIdOf(task)}`;
}

function tasksOfWork(task: TaskRow): TaskRow[] {
  if (task.series_id) return dbApi.listTasksBySeries(task.series_id);
  if (task.group_id) return dbApi.listTasksByGroup(task.group_id);
  return dbApi.listTaskLineage(task.id) ?? [];
}

function rootIdOf(task: TaskRow): string {
  return dbApi.chainDefinitionOf(task).rootId ?? task.id;
}

function depsOf(task: TaskRow): string[] {
  try {
    const deps: unknown = JSON.parse(task.deps);
    return Array.isArray(deps) ? deps.filter((d): d is string => typeof d === 'string') : [];
  } catch {
    return [];
  }
}

function unfinishedOf(tasks: readonly TaskRow[]): TaskRow[] {
  const ids = new Set(missionWaitReasons({ tasks, children: [], requests: [], pendingReturns: [] }).map((r) => r.id));
  return tasks.filter((t) => ids.has(t.id));
}

/** Will this unfinished task go on without anybody's help? A gate that refuses
 *  it for good, or a repair that never comes, blocks it: that reports too. */
function goesOnAlone(task: TaskRow, gates: Gates): boolean {
  if (isMirrorTask(task)) return false;
  if (task.status === 'IN_PROGRESS') return true;
  // A suspended account waits indefinitely. A disabled one reports a block.
  if (accountBlock(task.owner_user_id) === 'suspended') return false;
  if (gates.holdsForPerson(task) || dbApi.publicationApprovalOfTask(task.id)?.status === 'pending') return false;
  const gate = gates.taskDepsGate(task);
  return gate.ok || gate.blockedReason !== null || gate.awaitingRepairSince !== undefined;
}

export type WorkReader = {
  /** A task that waits for another one of the work moves only if that one does,
   *  so one task that goes on alone is enough, and none means a standstill. */
  stillMoves: (task: TaskRow) => boolean;
  /** Is what follows this finished chain already on the board, in the same
   *  series? A planned task names the code task it waits for, never the review
   *  or the merge that ends its chain. A doc proves nothing: it follows every chain. */
  nextIsPlanned: (task: TaskRow) => boolean;
  /** Did the chain of this DONE task stop short: its pipeline names a next step
   *  and nobody created it? Not for a doc, which needs a librarian, nor for
   *  code that has no branch or is already merged: no step follows it. */
  stoppedShort: (task: TaskRow) => boolean;
  /** Is this the clean end of an independent chain, while another chain of its
   *  series still runs? Independent: no batch, and no dependency either way.
   *  The independent tasks of a series are then one batch. Any doubt says no. */
  restOfSeriesRuns: (task: TaskRow) => boolean;
};

/** Reads each work once, for a batch of returns judged at one moment: a series
 *  can hold dozens of them. Nothing outlives the returned reader. */
export function workReader(gates: Gates): WorkReader {
  const works = new Map<string, TaskRow[]>();
  const pilots = new Map<string, Set<string>>();
  const moving = new Map<string, boolean>();
  const roots = new Map<string, string>();
  const workOf = (task: TaskRow): TaskRow[] => {
    const key = workKeyOf(task);
    const tasks = works.get(key) ?? tasksOfWork(task);
    works.set(key, tasks);
    return tasks;
  };
  // Reading a root parses its frozen pipeline, too much to repeat for each pair of tasks.
  const rootOf = (task: TaskRow): string => {
    const known = roots.get(task.id) ?? rootIdOf(task);
    roots.set(task.id, known);
    return known;
  };
  /** A task run by a mission that pilots this work may wait for the very
   *  returns we hold: counted as moving, it would keep them for ever. */
  const awaitsReturns = (task: TaskRow): boolean => {
    if (task.status !== 'IN_PROGRESS' || !task.mission_id) return false;
    const key = workKeyOf(task);
    const known = pilots.get(key) ?? new Set(workOf(task).flatMap((t) => t.creator_mission_id ?? []));
    pilots.set(key, known);
    return known.has(task.mission_id);
  };
  const moves = (task: TaskRow): boolean => {
    const known = moving.get(task.id) ?? (!awaitsReturns(task) && goesOnAlone(task, gates));
    moving.set(task.id, known);
    return known;
  };
  /** The chain step a task stands for and what its pipeline says comes next. */
  const stepOf = (task: TaskRow) => {
    const { definition, rootId } = dbApi.chainDefinitionOf(task);
    const step = rootId ? dbApi.chainStepOf(task, definition, rootId) : undefined;
    if (!step) return undefined;
    const outcome = gates.chainStepOutcome(step.kind, task, step);
    const next = nextStep(definition, { step, outcome, iteration: task.iteration, approval: gates.approvalStateOf(task) });
    return { step, outcome, next };
  };
  /** Did the chain of this task end with nothing left for its pilot to do? */
  const endedWell = (task: TaskRow): boolean => {
    if (task.status !== 'DONE') return false;
    const root = dbApi.getTask(rootOf(task));
    if (!root) return false;
    // A branch nobody merged, such as a part of `code-group`: the pilot has to.
    if ((task.type === 'code' || task.type === 'review')
      && [task, root].some((t) => t.branch_name && !t.merged_commit_sha)) return false;
    const at = stepOf(task);
    // A step made by hand for the chain, such as a grouped merge, is no end of it.
    if (!at) return root.id === task.id;
    return at.outcome === 'pass' && at.next.kind !== 'waiting';
  };
  const isIndependent = (task: TaskRow): boolean => {
    const rootId = rootOf(task);
    const root = dbApi.getTask(rootId);
    if (!root || task.group_id || root.group_id || depsOf(root).length > 0) return false;
    const chain = new Set(workOf(task).filter((t) => rootOf(t) === rootId).map((t) => t.id));
    return !workOf(task).some((t) => t.type !== 'doc' && !chain.has(t.id) && depsOf(t).some((id) => chain.has(id)));
  };
  return {
    stillMoves: (task) => unfinishedOf(workOf(task)).some(moves),
    nextIsPlanned(task) {
      if (!task.series_id) return false;
      const rootId = rootOf(task);
      return unfinishedOf(workOf(task)).some((t) => t.type !== 'doc'
        && depsOf(t).some((id) => id === rootId || id === task.id)
        && rootOf(t) !== rootId);
    },
    stoppedShort(task) {
      if (task.status !== 'DONE') return false;
      const at = stepOf(task);
      if (!at || at.outcome !== 'pass') return false;
      if (at.step.kind === 'code' && (task.merged_commit_sha || (!task.branch_name && !task.worktree_path))) return false;
      if (at.next.kind !== 'spawned' || at.next.step.kind === 'doc') return false;
      const rootId = rootOf(task);
      return !workOf(task).some((t) => t.id !== task.id && t.type !== 'doc'
        && (t.parent_task_id === task.id || (depsOf(t).includes(task.id) && rootOf(t) === rootId)));
    },
    restOfSeriesRuns(task) {
      if (!task.series_id) return false;
      const rootId = rootOf(task);
      const now = Date.now();
      // A doc follows every chain and a task planned for later may be days
      // away: neither is worth keeping a result from its pilot.
      return unfinishedOf(workOf(task)).some((t) => t.type !== 'doc'
        && (t.status === 'IN_PROGRESS' || (t.scheduled_at ?? 0) <= now)
        && rootOf(t) !== rootId && moves(t))
        && endedWell(task) && isIndependent(task);
    },
  };
}
