/**
 * One word per job: `job_settled`, for whoever follows the work a conversation
 * started without being its agent.
 *
 * `task_done` closes a step, not a job: the code of a feature closes long before
 * its merge. The wake loop knows the difference, but it speaks to the agent, in
 * a digest it holds for as long as it can. This listener says the same thing as
 * a fact, at once, to nobody in particular: it only reads, wakes no mission and
 * writes nothing, so the wake rules stay what they are.
 *
 * What settles a job:
 *  - its chain has nothing left to run and its last step passed: `done`, once.
 *    A part of `code-group` waits for the merge that gathers the batch;
 *  - any of its steps is blocked: `blocked`, under the job's own title;
 *  - a step waits for a person: `needs_person`;
 *  - a delegated mission gave its pilot its return: `done`, `failed`, `blocked`
 *    or `needs_decision`.
 *
 * A review, a merge or a doc is never a job.
 */
import { bus, type BusEvent } from './bus.js';
import { approvalStateOf } from './chain-approval.js';
import { awaitChainBarriers } from './chain-barrier.js';
import { chainTasksOf, codeRootsOfMerge } from './chain-code.js';
import { CHAIN_DONE, CHAIN_FAILED, dbApi, type MissionRow, type TaskRow } from './db.js';
import { chainStepOutcome } from './human-step.js';
import { toInterruptionReason, triggersBackendFallback } from './interruption.js';
import { nextStep } from './pipeline-evaluator.js';
import { redactText } from './secrets/redact.js';
import { isMirrorTask } from './task-mirror.js';

export type JobOutcome = 'done' | 'blocked' | 'failed' | 'needs_decision' | 'needs_person';

/** How long a closing waits for its chain to say what follows it. */
const CHAIN_WAIT_MS = 15_000;
const CHAIN_LOOK_MS = 50;
/** Jobs whose last word is remembered, so it is not given twice. */
const REMEMBERED = 500;

const isOpen = (task: TaskRow): boolean => task.status === 'PENDING' || task.status === 'IN_PROGRESS';

/** The jobs a step belongs to: the chains it merges, else the root it descends from. */
function jobsOf(task: TaskRow): TaskRow[] {
  const merged = task.type === 'merge' ? codeRootsOfMerge(task) : [];
  return merged.length > 0 ? merged : (dbApi.listTaskLineage(task.id) ?? []).slice(0, 1);
}

/** The mission a job was started from, in the order the wake loop looks for its pilot. */
function startedFrom(job: TaskRow): string | null {
  return job.creator_mission_id ?? (job.series_id ? dbApi.seriesPilotMission(job.series_id) ?? job.series_id : null);
}

/** Did this closed step end its chain, with nothing sent back nor waiting? */
function endedWell(task: TaskRow): boolean {
  const { definition, rootId } = dbApi.chainDefinitionOf(task);
  const step = rootId ? dbApi.chainStepOf(task, definition, rootId) : undefined;
  // A step made by hand for the chain, such as a grouped merge. After a review made by hand, its author merges.
  if (!step) return task.type === 'merge' ? !!task.merged_commit_sha : task.type !== 'review';
  const outcome = chainStepOutcome(step.kind, task, step);
  return outcome === 'pass'
    && nextStep(definition, { step, outcome, iteration: task.iteration, approval: approvalStateOf(task) }).kind !== 'waiting';
}

/** Whether `job` is over now that `closed` is, and whether its code landed. */
function overBy(job: TaskRow, closed: TaskRow): { merged: boolean } | null {
  // The pull request that lands a whole batch is the batch's end, not each part's.
  const steps = chainTasksOf(job.id).filter((task) => task.type !== 'doc' && !task.landing);
  if (steps.some((task) => isOpen(task) || task.status === 'BLOCKED')) return null;
  const merged = [closed, job, ...steps].some((task) => task.status === 'DONE' && !!task.merged_commit_sha);
  // Its branch waits for the merge of the whole batch.
  if (!merged && job.branch_name && dbApi.chainDefinitionOf(job).definition.id === 'code-group') return null;
  return { merged };
}

/** The words written for the person: the job's own, else its last round's. */
function summaryOf(job: TaskRow): string | null {
  const rounds = chainTasksOf(job.id).filter((task) => task.type === 'code' && task.done_summary);
  return job.done_summary ?? rounds.at(-1)?.done_summary ?? null;
}

async function chainRan(taskId: string): Promise<boolean> {
  await awaitChainBarriers([taskId], CHAIN_WAIT_MS);
  // A person's decision re-runs the chain without a barrier.
  for (let waited = 0; waited < CHAIN_WAIT_MS; waited += CHAIN_LOOK_MS) {
    const state = dbApi.getTask(taskId)?.chain_ran;
    if (state === undefined || state === CHAIN_DONE || state === CHAIN_FAILED) return state === CHAIN_DONE;
    await new Promise<void>((resolve) => { setTimeout(resolve, CHAIN_LOOK_MS).unref(); });
  }
  return false;
}

export function startJobEvents(): () => void {
  const last = new Map<string, string>();
  let stopped = false;

  function publishTask(job: TaskRow, outcome: JobOutcome, merged = false): void {
    if (isMirrorTask(job) || job.silent_return === 1) return;
    const missionId = startedFrom(job);
    if (!missionId) return;
    // The job alone, never the step that says so: an approval then a person's step
    // both leave it waiting. Run again, it has a new mission, and news of its own.
    const word = `${outcome}:${job.mission_id}`;
    if (last.get(job.id) === word) return;
    last.delete(job.id);
    if (last.size >= REMEMBERED) last.delete(last.keys().next().value!);
    last.set(job.id, word);
    const summary = outcome === 'done' ? summaryOf(job) : null;
    bus.publish({
      kind: 'job_settled', missionId, job: { kind: 'task', id: job.id }, agent: job.agent_name, title: redactText(job.title),
      outcome, merged, summary: summary && redactText(summary), at: Date.now(),
    });
  }

  async function closed(taskId: string): Promise<void> {
    if (!(await chainRan(taskId)) || stopped) return;
    const task = dbApi.getTask(taskId);
    if (!task || task.status !== 'DONE' || !endedWell(task)) return;
    for (const job of jobsOf(task)) {
      // A review, a merge or a doc nobody's work leads to is not a job, unless a doc was the work asked for.
      if (job.type === 'review' || job.type === 'merge' || (task.type === 'doc' && job.id !== task.id)) continue;
      const over = overBy(job, task);
      if (over) publishTask(job, 'done', over.merged);
    }
  }

  function halted(taskId: string, outcome: 'blocked' | 'needs_person', still: (task: TaskRow) => boolean): void {
    const task = dbApi.getTask(taskId);
    if (!task || isMirrorTask(task) || task.type === 'doc' || !still(task)) return;
    for (const job of jobsOf(task)) publishTask(job, outcome);
  }

  function returned(messageId: string): void {
    const message = dbApi.getMessage(messageId);
    if (message?.kind !== 'notification') return;
    const payload = JSON.parse(message.payload) as { kind?: unknown; task_id?: unknown; status?: unknown; outcome?: unknown };
    // A task reports at its closing, above.
    if (payload.kind !== 'mission_complete' || payload.task_id) return;
    const mission = message.from_mission ? dbApi.getMission(message.from_mission) : undefined;
    const outcome = mission && missionOutcome(mission, payload);
    if (mission?.parent_mission_id && outcome) publishMission(mission, mission.parent_mission_id, outcome);
  }

  function publishMission(mission: MissionRow, missionId: string, outcome: JobOutcome): void {
    bus.publish({
      kind: 'job_settled', missionId, job: { kind: 'mission', id: mission.id }, agent: mission.agent_name,
      title: mission.title && redactText(mission.title), outcome, merged: false, summary: null, at: Date.now(),
    });
  }

  function hear(ev: BusEvent): void {
    if (stopped) return;
    if (ev.kind === 'task_done') void closed(ev.taskId).catch(failed);
    else if (ev.kind === 'approval_resolved') void closed(ev.taskId).catch(failed);
    else if (ev.kind === 'task_blocked') halted(ev.taskId, 'blocked', (task) => task.status === 'BLOCKED');
    else if (ev.kind === 'approval_pending') halted(ev.taskId, 'needs_person', () => true);
    else if (ev.kind === 'task_created') halted(ev.taskId, 'needs_person', (task) => dbApi.humanStepOfTask(task.id)?.status === 'pending');
    else if (ev.kind === 'agent_message') returned(ev.messageId);
  }

  const onBus = (ev: BusEvent): void => {
    // What a person stopped is no news to them.
    if (ev.kind === 'task_blocked' && ev.byPerson) return;
    if (!HEARD.has(ev.kind)) return;
    // Published inside the write that caused it, maybe in a transaction: read once it is over.
    setImmediate(() => {
      try { hear(ev); } catch (err) { failed(err); }
    });
  };
  bus.on('event', onBus);
  return () => {
    stopped = true;
    bus.off('event', onBus);
  };
}

const HEARD: ReadonlySet<BusEvent['kind']> = new Set([
  'task_done', 'task_blocked', 'task_created', 'approval_pending', 'approval_resolved', 'agent_message',
] as const);

/** How a delegated mission stands once its pilot has its return; null when there is nothing to announce. */
function missionOutcome(mission: MissionRow, told: { status?: unknown; outcome?: unknown }): JobOutcome | null {
  if (told.outcome === 'done' || told.outcome === 'blocked' || told.outcome === 'needs_decision') return told.outcome;
  // An exhausted quota can end on a clean exit.
  const cause = toInterruptionReason(mission.interrupted_reason);
  if (told.status === 'failed' || (cause && triggersBackendFallback(cause))) return 'failed';
  // Stopped by someone, or let go while idle: no failure, and no result either.
  if (told.status !== 'completed') return null;
  // A job that went quiet concluded nothing: its pilot looks into it first. One that declares nothing answered.
  return told.outcome === 'no_conclusion' ? null : 'done';
}

function failed(err: unknown): void {
  console.error(`[jobs] a job's end could not be announced: ${(err as Error).message}`);
}
