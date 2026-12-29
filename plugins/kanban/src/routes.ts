/**
 * Module `kanban` — the generic backlog: tasks, pipelines, series fallback
 * plans. Tier `std`. The "code" half (git worktrees, merge) lives in
 * `kanban-code`, which may be missing.
 *
 * Routes extracted verbatim from `index.ts` (step 1.4).
 */
import express, { type Router } from 'express';
import type { z as Zod } from 'zod';
import type { AgentConfig } from '../../../orchestrator/src/agent.js';
import type { dbApi, MissionRunnerRow, TaskDeleteOutcome, TaskDeleteResult, TaskRow, TaskStatus, TaskType } from '../../../orchestrator/src/db.js';
import type { scopedDb } from '../../../orchestrator/src/users/scoped-db.js';
import type { SeriesLlmChoice, TaskLlmCache, TaskRouting } from '../../../orchestrator/src/dispatcher.js';
import type { FallbackRuleInput } from '../../../orchestrator/src/series-service.js';
import type { Pipeline, PipelineDefinition } from '../../../orchestrator/src/pipelines.js';
import type { RoleSpec } from '../../../orchestrator/src/projects.js';
import { approvalDetail, approvalView, pendingApprovalsByTask, type ApprovalView } from './approval-routes.js';
import { awaitingPersonView, pendingHumanStepsByTask, personDetail, type AwaitingPersonView } from './human-step-routes.js';
import type { Notify } from '../../../orchestrator/src/integration-poller.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { checkStepClose } from '../../../orchestrator/src/kanban/step-output-close.js';
import { parsePipelineCreateBody, parsePipelineRunBody, parsePipelineUpdateBody } from './pipeline-body.js';
import type { PendingPermissionSummary } from '../../../orchestrator/src/permissions.js';
import type { DispatchWait } from '../../../orchestrator/src/dispatch-wait.js';
import type { LinkRow, ProjectMatch, QueryRow, TaskListScope } from '../../../orchestrator/src/kanban/task-list-query.js';
import { timon } from './timon.js';

const { z } = timon.kit;

/** `:id` of a series route, resolved by the shared rule (`series-service.ts`). */
function resolveSeriesParam(req: express.Request): string | null {
  return timon.kanban.resolveSeriesId(String(req.params.id ?? ''), req.header('X-TIMON-Mission') ?? undefined);
}

/**
 * Longest `description` / `done_comment` the list sends by default. The board
 * shows two lines of description and a short closing note per card; the full
 * texts (8.6 MB of the 12 MB answer on 2,571 tasks, 26/09/2026) were reparsed
 * every 5 s by an open Kanban tab. The full text stays on `GET /api/tasks/:id`
 * and on `GET /api/tasks?full=1`.
 */
export const TASK_PREVIEW_CHARS = { description: 280, done_comment: 600 } as const;

function preview(text: string | null, max: number): string | null {
  if (text == null || text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

const BOARD_STATUSES: readonly string[] = ['PENDING', 'IN_PROGRESS', 'DONE', 'BLOCKED'];

/**
 * The list only speaks the four statuses the board has columns for. A row
 * carrying another one (TIM-0101: `CANCELLED`, left by an older version or a
 * hand edit) is a task that no longer runs: it is shown as DONE, never as
 * BLOCKED, which asks for a human. Read-side only — the stored value is kept,
 * and the dispatcher keeps seeing the raw status, so a task is never released
 * as completed because of this display rule.
 */
export function boardStatusRow<T extends TaskRow>(task: T): T {
  return BOARD_STATUSES.includes(task.status) ? task : { ...task, status: 'DONE' };
}

/**
 * The cards the running tasks' missions wait on (TODO #1094), keyed by
 * mission, kept only where the viewer may read the mission itself:
 * `tasks:read:all` does not grant `missions:read:all`, so seeing a task does
 * not tell whose mission waits on what. One pass over the cards and one
 * query for the whole list.
 */
function readablePendingPermissions(
  tasks: readonly TaskRow[],
  scope: ReturnType<typeof scopedDb>,
): Map<string, PendingPermissionSummary> {
  const summaries = timon.kanban.pendingPermissionSummaries();
  if (summaries.size === 0) return summaries;
  const waiting = tasks
    .filter((t) => t.status === 'IN_PROGRESS' && t.mission_id && summaries.has(t.mission_id))
    .map((t) => t.mission_id!);
  const readable = scope.readableMissionIds(waiting);
  const out = new Map<string, PendingPermissionSummary>();
  for (const id of readable) out.set(id, summaries.get(id)!);
  return out;
}

/**
 * A running task's `pending_permission`: the summary, or null when there is
 * no card or the viewer may not read the mission. Absent on any other status.
 */
function withPendingPermission(
  task: TaskRow,
  readable: ReadonlyMap<string, PendingPermissionSummary>,
): { pending_permission?: PendingPermissionSummary | null } {
  if (task.status !== 'IN_PROGRESS') return {};
  return { pending_permission: (task.mission_id && readable.get(task.mission_id)) || null };
}

/** Why a ready PENDING task has not started (#195); absent otherwise. */
export function withDispatchWait(task: TaskRow, now = Date.now()): { dispatch_wait?: DispatchWait } {
  const wait = timon.kanban.dispatchWaitOf(task, now);
  return wait ? { dispatch_wait: wait } : {};
}

/** A task as the list sends it by default: every column, long texts cut. */
export function boardTaskRow(task: TaskRow): TaskRow {
  return {
    ...task,
    description: preview(task.description, TASK_PREVIEW_CHARS.description),
    done_comment: preview(task.done_comment, TASK_PREVIEW_CHARS.done_comment),
  };
}

/**
 * The agent that ran a task, when it is not the one the task names (TIM-0109:
 * a tester saw 12 tasks out of 186 run by another agent, and the board only
 * showed the assigned one). Read from the task's mission: `agent_name` is who
 * ran it, `source_meta.routing` / `routing_reason` why (`dispatcher.ts`). A
 * mission spawned before that instrumentation has no reason: `null`.
 */
export type TaskRunner = {
  agent: string;
  /** `pinned` | `named` | `role` | `convention`. */
  source: string | null;
  /** `pinned` | `missing` | `other_project` | `orchestrator` | `other_role`. */
  reason: string | null;
  /** No mission ran it yet: the agent the dispatcher WILL hand it to (#1109). */
  planned?: true;
};

export function taskRunner(
  task: Pick<TaskRow, 'agent_name' | 'mission_id'>,
  lookup: (missionId: string) => { agent_name: string; source_meta: string | null } | undefined = timon.kanban.db.getMissionRunner,
): TaskRunner | null {
  if (!task.mission_id) return null;
  return missionRunner(task, lookup(task.mission_id));
}

function missionRunner(
  task: Pick<TaskRow, 'agent_name'>,
  mission: { agent_name: string; source_meta: string | null } | undefined,
): TaskRunner | null {
  if (!mission || mission.agent_name === task.agent_name) return null;
  let meta: Record<string, unknown> = {};
  try {
    const parsed: unknown = mission.source_meta ? JSON.parse(mission.source_meta) : null;
    if (parsed && typeof parsed === 'object') meta = parsed as Record<string, unknown>;
  } catch { /* an unreadable meta only loses the reason */ }
  const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
  return { agent: mission.agent_name, source: text(meta.routing), reason: text(meta.routing_reason) };
}

/** Memo of one board read: `taskExecution` over every task of the list. */
export type TaskExecutionCache = TaskLlmCache & { routing?: Map<string, TaskRouting> };

/**
 * Who runs a task and on what, as the board shows it (#1109). Once a mission
 * ran it, the mission says: its agent, and the backend and model frozen on it
 * at dispatch. A task waiting for its turn (PENDING, even with an older
 * mission behind it) shows what the dispatcher will do with it now: the agent
 * the role system hands it to, and that agent's pair under the overrides,
 * the series rules and the project role.
 */
export function taskExecution(
  task: TaskRow,
  cache?: TaskExecutionCache,
  lookup: (missionId: string) => MissionRunnerRow | undefined = timon.kanban.db.getMissionRunner,
): { backend: string; model: string | null; runner: TaskRunner | null } {
  const mission = task.mission_id && task.status !== 'PENDING' ? lookup(task.mission_id) : undefined;
  if (mission) return { ...timon.kanban.missionLlm(mission, cache), runner: missionRunner(task, mission) };
  // The routine and the strict flag change who runs a task named on an orchestrator.
  const key = `${task.agent_name}\u0000${task.type}\u0000${task.project ?? ''}\u0000${task.creator_mission_id ?? ''}` +
    `\u0000${task.routine_id ?? ''}\u0000${task.strict_agent}`;
  let routing = cache?.routing?.get(key);
  if (!routing) {
    routing = timon.kanban.previewTaskRouting(task);
    cache?.routing?.set(key, routing);
  }
  const rerouted = routing.agent !== task.agent_name;
  return {
    ...timon.kanban.resolveTaskLlm(task, cache, routing.agent),
    runner: rerouted ? { agent: routing.agent, source: routing.source, reason: routing.refusal ?? null, planned: true } : null,
  };
}

/** A task that keeps another one alive, as the board and the 409 show it. */
export type TaskLink = { id: string; kind: 'dep' | 'chain' };

/**
 * Adds to each row the tasks that depend on it: explicit `deps`, and the
 * verification chain it heads (`verification_root_id`), which `deps` never
 * shows. Both block a deletion; without them the board showed no reason why
 * (TIM-0078). Computed over `all`, not the DONE window, so a card still counts
 * the children the window left out.
 */
export function withDependents<T extends TaskRow>(rows: readonly T[], all: readonly LinkRow[]): (T & { dependents: TaskLink[] })[] {
  const byTask = new Map<string, Map<string, TaskLink['kind']>>();
  const link = (target: string, from: string, kind: TaskLink['kind']) => {
    if (target === from) return;
    const links = byTask.get(target) ?? new Map<string, TaskLink['kind']>();
    if (links.get(from) !== 'chain') links.set(from, kind);
    byTask.set(target, links);
  };
  for (const t of all) {
    let deps: unknown = [];
    try { deps = JSON.parse(t.deps ?? '[]'); } catch { /* malformed deps link nothing */ }
    if (Array.isArray(deps)) for (const d of deps) if (typeof d === 'string') link(d, t.id, 'dep');
    if (t.verification_root_id) link(t.verification_root_id, t.id, 'chain');
  }
  return rows.map((row) => ({
    ...row,
    dependents: [...(byTask.get(row.id) ?? new Map()).entries()].map(([id, kind]) => ({ id, kind })),
  }));
}

const DELETE_REFUSALS: Record<Exclude<TaskDeleteResult, 'deleted'>, string> = {
  not_found: 'Task not found.',
  forbidden: 'Part of this verification chain belongs to another account.',
  state: 'This task is in progress. Stop it before deleting it.',
  dependents: 'Other tasks depend on this task. Remove those dependencies, or delete those tasks first.',
  chain: 'This task is the root of a verification chain. Delete the whole chain (chain=1), or delete its other tasks first.',
  mission: 'This task still has a running mission. Stop the mission before deleting it.',
  worktree: 'This task still has a worktree. Review it and detach it before deleting the task.',
  pipeline: 'This task belongs to a pipeline run and must be kept for its history.',
};

/** The 409 body: the reason, and the tasks behind it by id so an agent reading
 *  only `error` can act on them. Titles of tasks the viewer cannot see stay out. */
export function deleteRefusal(
  outcome: TaskDeleteOutcome,
  requested: string,
  visible: (id: string) => boolean,
): Record<string, unknown> {
  const result = outcome.result as Exclude<TaskDeleteResult, 'deleted'>;
  const shown = outcome.blockers.filter((t) => visible(t.id));
  const hidden = outcome.blockers.length - shown.length;
  const kind: TaskLink['kind'] = result === 'chain' ? 'chain' : 'dep';
  let error = DELETE_REFUSALS[result];
  if (result === 'worktree') error += ` Use timon worktree detach ${outcome.taskId}.`;
  if (outcome.taskId !== requested) error = `Chain task ${outcome.taskId}: ${error}`;
  if (shown.length > 0) {
    const ids = shown.slice(0, 10).map((t) => t.id).join(', ');
    error += ` Blocking tasks: ${ids}${shown.length > 10 ? `, +${shown.length - 10} more` : ''}.`;
  }
  if (hidden > 0) error += ` ${hidden} more blocking task(s) belong to another account.`;
  return {
    error,
    code: `task_${result}`,
    task_id: outcome.taskId,
    blockers: shown.map((t) => ({ id: t.id, title: t.title, status: t.status, kind })),
    hidden_blockers: hidden,
    ...(result === 'chain' ? { chain_size: outcome.chain.length } : {}),
  };
}

function parseDoneLimit(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d{1,6}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}

/** A project slug as it travels in a URL (same shape `projects.ts` accepts). */
const ProjectSlugSchema = z.string().regex(/^[A-Za-z0-9._-]{1,64}$/);

/**
 * The `limit` cut of the list: every unfinished task first, in the list's
 * order, then the most recently closed ones. An agent asking for a few tasks
 * wants the work in flight, not the oldest DONE rows the database order puts
 * first. `total` is how many tasks matched before the cut.
 */
export function limitTaskList(
  tasks: readonly TaskRow[],
  limit: number,
): { tasks: TaskRow[]; total: number } {
  if (tasks.length <= limit) return { tasks: [...tasks], total: tasks.length };
  const open = tasks.filter((t) => t.status !== 'DONE');
  const done = tasks
    .filter((t) => t.status === 'DONE')
    .sort((a, b) => b.updated_at - a.updated_at);
  return { tasks: [...open, ...done].slice(0, limit), total: tasks.length };
}

/**
 * Which DONE tasks the board's filters keep. A task's project is
 * `taskProjectSlug`'s: its own `project`, else its agent's — the same rule the
 * board applies on the client with the agents list, so `doneTotal` counts
 * exactly the cards the column can show.
 */
export function doneTaskFilter(
  agent: string | null,
  project: string | null,
  agentProjects: () => ReadonlyMap<string, string | null> = agentProjectMap,
  query: string | null = null,
): ((task: QueryRow) => boolean) | null {
  const needle = query?.trim().toLowerCase() || null;
  if (!agent && !project && !needle) return null;
  const byAgent = project ? agentProjects() : null;
  return (t) => {
    if (agent && t.agent_name !== agent) return false;
    if (project && (t.project || byAgent?.get(t.agent_name) || null) !== project) return false;
    // Same fields and same description cut as the board (`kanban-filters.ts`):
    // the client sees the preview, so the count must be taken on it too.
    if (needle && ![t.id, t.title, t.agent_name, preview(t.description, TASK_PREVIEW_CHARS.description)]
      .some((v) => v?.toLowerCase().includes(needle))) return false;
    return true;
  };
}

/** Agent → project, as `/api/agents` serves it (`cfg.project`, else the cwd's). */
function agentProjectMap(): Map<string, string | null> {
  return new Map(timon.kanban.listAgents().map((a) => [a.name, a.project ?? null]));
}

/** The series visibility rule applied to a request's caller. */
function seriesVisible(req: express.Request, seriesId: string): boolean {
  return timon.kanban.seriesVisibleTo(timon.identity.viewerFromRequest(req), seriesId);
}

/** `?group=<name>` of a `DELETE` on a series rule: the group of volets the rule
 *  belongs to; absent = the series-wide rule. Validated by the service (shape,
 *  length, control characters); here only its presence as ONE string. */
function groupQuery(req: express.Request): string | undefined | null {
  const raw = req.query.group;
  if (raw === undefined) return undefined;
  return typeof raw === 'string' ? raw : null;
}

/** Auth + series resolution shared by the `/roles` routes. Answers the error
 *  itself and returns null when the request stops there. */
function seriesForRolesRoute(req: express.Request, res: express.Response): string | null {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (!timon.kanban.SeriesParamSchema.safeParse(req.params).success) {
    res.status(400).json(timon.kit.apiError('series_invalid', 'invalid series identifier'));
    return null;
  }
  const seriesId = resolveSeriesParam(req);
  if (!seriesId) {
    res.status(400).json(timon.kit.apiError('series_unresolved', 'series unknown (X-TIMON-Mission header missing?)'));
    return null;
  }
  if (!seriesVisible(req, seriesId)) {
    res.status(404).json(timon.kit.apiError('series_not_found', 'series not found'));
    return null;
  }
  return seriesId;
}

/**
 * A series rule names the backend the dispatcher will run the series' tasks on
 * (a role) or switch them to (a fallback rule), with nobody asked then: it takes
 * the grid of a task's `backend_override` (TODO #561). Seeing the series is not
 * enough — `seriesForRolesRoute` only proves that. Refused = 403, audited.
 */
function seriesLlmDenied(req: express.Request, res: express.Response, seriesId: string, kind: 'role' | 'fallback'): boolean {
  if (timon.kanban.isPrivilegedCaller(req)) return false;
  const body: { backend?: unknown; model?: unknown } = req.body && typeof req.body === 'object' ? req.body : {};
  const refusal = timon.kanban.llmChoiceRefusal({ backend: body.backend, model: body.model }, timon.kanban.overrideAuthority(req), `series ${kind} rule`);
  if (!refusal) return false;
  timon.identity.rejectOverride(req, res, 'series.override_denied', `series:${seriesId}`, refusal);
  return true;
}
/** The lighter reads of `GET /api/tasks` (`view=`). */
const TaskListViewSchema = z.enum(['deps', 'queue']);
type TaskListView = Zod.infer<typeof TaskListViewSchema>;

/** Acceptable merge sha: 7 to 40 hex. Below 7, the abbreviated sha git
 *  shows everywhere proves nothing. */
const MERGED_SHA_RE = /^[0-9a-f]{7,40}$/i;

/** Ceiling of the human summary shown on a return card. Clamped, never
 *  refused: closing is the gesture that must not fail. */
const SUMMARY_MAX = 400;
const SummarySchema = z.string().nullish();

/** `undefined` = the caller sent nothing usable (the column is then cleared). */
function parseSummary(raw: unknown): string | undefined {
  const parsed = SummarySchema.safeParse(raw);
  if (!parsed.success || !parsed.data) return undefined;
  const text = parsed.data.trim();
  if (!text) return undefined;
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX - 1).trimEnd()}…` : text;
}

function rejectCappedRequeue(req: express.Request, res: express.Response, task: TaskRow): boolean {
  const hold = timon.kanban.chainCapHold(task);
  if (!hold) return false;
  timon.identity.auditRequest(req, 'task.requeue_refused', task.id);
  const reason = hold.rootId === task.id
    ? hold.reason
    : `Chain root ${hold.rootId} reached the review cap: no round of this chain can be queued. ${hold.wayOut}`;
  res.status(409).json(timon.kit.apiError('verification_cap_held', `task refused: ${reason}`));
  return true;
}

/** Answers 409 when a `merge` or `full` code task may not go DONE yet; true if it did. */
function rejectUnprovenClose(res: express.Response, task: TaskRow, sha: string | null): boolean {
  // First: until its pull request is open, the PR task has nothing to prove.
  const prRefusal = timon.kanban.pullRequestCloseRefusal(task);
  if (prRefusal) { res.status(409).json(timon.kit.apiError('pr_not_opened', prRefusal, { detail: prRefusal })); return true; }
  const mergeRefusal = timon.kanban.mergeCloseRefusal(task, sha);
  if (mergeRefusal) { res.status(409).json(timon.kit.apiError('merge_not_proven', mergeRefusal, { detail: mergeRefusal })); return true; }
  const codeRefusal = timon.kanban.codeCloseRefusal(task);
  if (codeRefusal) { res.status(409).json(timon.kit.apiError('branch_unreviewable', codeRefusal, { detail: codeRefusal })); return true; }
  return false;
}

export type { TaskCreateBody } from '../../../orchestrator/src/kanban/task-create-body.js';

/**
 * A pipeline's steps carry the extras a task does: an agent's token that adds a
 * tool, a skill that pre-authorises one or a stdio MCP server through them is
 * refused when it writes the pipeline, not only when it runs it (the run takes
 * `taskOverrideDenied` step by step). Judged against each step's agent.
 */
function pipelineWideningDenied(req: express.Request, definition: PipelineDefinition | undefined): string | null {
  for (const step of definition?.steps ?? []) {
    const target = (() => { try { return timon.kanban.loadConfig(step.agent); } catch { return null; } })();
    const refusal = timon.identity.spawnWideningDenied(req, step, target, step.agent);
    if (refusal) {
      timon.identity.auditRequest(req, 'pipeline.override_denied', `agent:${step.agent} — ${refusal}`);
      return `step ${step.id}: ${refusal}`;
    }
  }
  return null;
}

/**
 * The account a pipeline or a run written by this request belongs to: the
 * signed-in user, else the identity a token acts for (as `scopedDb().createTask`
 * reads it). `undefined` for a superadmin with no account behind (first run):
 * the row stays a system row, the run's tasks inherit their owner.
 */
function pipelineAccountOf(req: express.Request): string | undefined {
  if (req.auth?.user?.id) return req.auth.user.id;
  const viewer = timon.identity.viewerFromRequest(req);
  return viewer && !viewer.isSuperadmin ? viewer.id : undefined;
}

/**
 * The projects a pipeline definition works on must allow `action` to the caller
 * (`edit` to write it, `launch` to run it). The first one that does not answers
 * like a card would (`project-role.ts`): 404 without its name when the caller
 * may not see it, 403 when its role there is too low.
 */
function rejectPipelineProjects(
  req: express.Request, res: express.Response, definition: PipelineDefinition | undefined, action: 'edit' | 'launch',
): boolean {
  if (!definition || !Array.isArray(definition.steps)) return false;
  for (const slug of timon.kanban.pipelineProjects({ definition }).projects) {
    if (timon.kanban.rejectProjectRole(req, res, slug, action)) return true;
  }
  return false;
}

/** The pipeline as this caller may see it, `null` when missing or someone else's. */
function visiblePipeline(req: express.Request, id: string): Pipeline | null {
  const p = timon.kanban.getPipeline(id);
  return p && timon.kanban.pipelineVisibleTo(p, timon.identity.viewerFromRequest(req)) ? p : null;
}

/**
 * 403 on a visible pipeline the caller may not change: a system row, for a
 * non-superadmin; another account's pipeline shared through projects where the
 * caller's role does not reach `edit` (a reader).
 */
function rejectReadOnlyPipeline(req: express.Request, res: express.Response, p: Pipeline): boolean {
  if (timon.kanban.pipelineWritableBy(p, timon.identity.viewerFromRequest(req))) return false;
  if (p.owner_user_id !== null && rejectPipelineProjects(req, res, p.definition, 'edit')) return true;
  // A `pipelines:read:all` holder sees another account's row without the role to change it.
  const message = p.owner_user_id === null
    ? 'this is a shared system pipeline: only a superadmin can change or delete it'
    : 'this pipeline belongs to another account: you may read it, not change or delete it';
  res.status(403).json(timon.kit.apiError('pipeline_read_only', message));
  return true;
}

/**
 * A new definition for an existing pipeline: every project it names must allow
 * `edit` to the caller, and a teammate's pipeline the caller changes only
 * through its projects keeps to the projects it already had. Without the second
 * rule, a member of X and Y could add a step on Y to a pipeline of X, showing
 * Y's prompts to its owner, who may not be a member of Y; or a step outside any
 * project, which would take the pipeline out of X.
 */
function rejectPipelineRedefinition(
  req: express.Request, res: express.Response, existing: Pipeline, definition: PipelineDefinition | undefined,
): boolean {
  if (!definition) return false;
  if (rejectPipelineProjects(req, res, definition, 'edit')) return true;
  const viewer = timon.identity.viewerFromRequest(req);
  if (!viewer || viewer.isSuperadmin || existing.owner_user_id === viewer.id) return false;
  const before = new Set(timon.kanban.pipelineProjects(existing).projects);
  const after = timon.kanban.pipelineProjects({ definition });
  if (!after.unscoped && after.projects.length > 0 && after.projects.every((slug) => before.has(slug))) return false;
  res.status(403).json(timon.identity.forbiddenBody(req, { kind: 'project_role' }));
  return true;
}

export type KanbanRouteDeps = {
  /** How a landing reaches the series pilot; the wake loop by default. */
  notifyLanding?: Notify;
};

/**
 * `mark-merged` for a chain whose base is an integration branch (`pr`, or
 * `branch` under embargo or in a project that merges locally): the sha is the
 * commit of the target that brought the branch in, so it is checked against
 * `<remote>/<target>` (the local target when there is no remote), and the whole
 * job lands through the same gate as the poller's (`concludeMerged`). The
 * task itself closes like a local one when it was BLOCKED or had no sha.
 */
async function markIntegrationMerged(
  req: express.Request, res: express.Response, task: TaskRow, sha: string, comment: string | undefined,
  deps: KanbanRouteDeps,
): Promise<void> {
  // A PENDING or running task still belongs to its agent.
  if (task.status !== 'BLOCKED' && task.status !== 'DONE') {
    res.status(409).json(timon.kit.apiError('task_still_running', 'The task is still running: wait for it to finish before marking it merged.'));
    return;
  }
  // Keyed by the agent's repository, as the dispatcher recorded it: never the
  // task's worktree.
  const row = timon.forge.integrationOfTask(task);
  if (!row) {
    const branch = task.base_branch ?? '';
    res.status(409).json(timon.kit.apiError('integration_not_found', `Timon has no record of the integration branch ${branch}: dispatch the job first.`, { branch }));
    return;
  }
  if (row.state === 'merged') {
    res.status(409).json(timon.kit.apiError('integration_already_landed', `${row.branch} has already landed.`, { branch: row.branch }));
    return;
  }
  // `origin/main`, or the local `main` of a job that merges locally.
  const target = timon.forge.integrationTargetLabel(row);
  const found = timon.kanban.shaInBase(row.repo, target, sha);
  if (found === 'not_contained') {
    res.status(409).json(timon.kit.apiError('sha_not_in_base', `Commit ${sha} is not in ${target} of this repository. Check the sha of the merge.`, { sha, base: target }));
    return;
  }
  await timon.forge.concludeMerged(row.id, sha, deps.notifyLanding);
  const note = found === 'contained'
    ? `Marked as merged outside Timon: ${row.branch} landed as ${sha} (found in ${target}).`
    : `Marked as merged outside Timon: ${row.branch} landed as ${sha} (not found in the local ${target}: not verified, fetch to check).`;
  const trimmed = comment?.trim();
  const report = trimmed ? `${note}\n\n${trimmed}` : note;
  const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
  if (task.status === 'BLOCKED') {
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    task.merged_commit_sha = sha;
    timon.kanban.closeTask(scope.getTask, task, 'DONE', { doneComment: report });
  } else {
    // A DONE task keeps the sha of its merge into the integration branch;
    // one without any gets the target's, as in a local chain.
    if (!task.merged_commit_sha) timon.kanban.db.setTaskMergedSha(task.id, sha);
    timon.kanban.db.appendTaskDoneComment(task.id, report);
    try {
      timon.kanban.applyTodoClosure(scope.getTask(task.id) ?? task);
    } catch (err) {
      console.error(`[kanban] TO DO closure failed for ${task.id}: ${(err as Error).message}`);
    }
  }
  timon.identity.auditRequest(req, 'task.mark_merged', `${task.id} ${sha} ${row.branch}`);
  const landed = timon.kanban.db.getIntegrationById(row.id);
  res.json({
    task: scope.getTask(task.id),
    verified: found === 'contained',
    integration: { id: row.id, branch: row.branch, state: landed?.state ?? row.state, merge_sha: landed?.merge_sha ?? sha },
  });
}

/** Where the `/api/pipelines*` deprecation points: Kanban pipelines replace them. */
export const LEGACY_PIPELINES_SUCCESSOR_DOCS = 'https://docs.timon-ai.com/usage/kanban#custom-pipelines';

export function registerRoutes(app: Router, deps: KanbanRouteDeps = {}): void {
  // Project sharing reads a task's project from its agent when it has none.
  timon.kanban.installTaskProjectResolver();
  // The writer of every task write below, for the `origin` that the lifecycle
  // events carry: without it a change made from the board would read as the
  // daemon's, and a sync plugin could not tell it from its own echo.
  app.use('/api/tasks', (req, _res, next) => timon.kanban.withTaskOrigin(timon.kanban.taskOriginFromRequest(req), next));

  // The legacy templates answer as before; the headers only tell a client that
  // Kanban pipelines replace them (RFC 9745 `Deprecation`, RFC 8288 `Link`).
  // Set before any handler runs, so a refusal carries them too, and no access
  // check moves.
  app.use('/api/pipelines', (_req, res, next) => {
    res.setHeader('Deprecation', 'true');
    res.setHeader('Link', `<${LEGACY_PIPELINES_SUCCESSOR_DOCS}>; rel="deprecation"; type="text/html"`);
    next();
  });

  app.get('/api/pipelines', (req, res) => {
    const viewer = timon.identity.viewerFromRequest(req);
    res.json({ pipelines: timon.kanban.listPipelines().filter((p) => timon.kanban.pipelineVisibleTo(p, viewer)) });
  });

  // Writing or running a pipeline opens Kanban tasks: `kanban:write`, after
  // identity and before the body's shape (TODO #787). Then the owner scope
  // (TODO #797): someone else's pipeline answers 404 like a missing one, and a
  // shared system row (owner NULL) is read and run by all, changed by a
  // superadmin only (403, the row being visible).
  app.post('/api/pipelines', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = parsePipelineCreateBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('pipeline_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const body = parsed.value;
    const widening = pipelineWideningDenied(req, body.definition as PipelineDefinition);
    if (widening) { res.status(403).json(timon.identity.forbiddenBody(req, { kind: 'override', reason: widening })); return; }
    if (rejectPipelineProjects(req, res, body.definition as PipelineDefinition, 'edit')) return;
    try {
      const pipeline = timon.kanban.createPipeline({
        name: body.name,
        description: body.description ?? null,
        definition: body.definition as PipelineDefinition,
        ownerUserId: pipelineAccountOf(req) ?? null,
      });
      timon.kanban.emitAutomationEvent({ kind: 'pipeline_created', pipeline, origin: timon.kanban.automationOriginOf(req) });
      res.status(201).json({ pipeline });
    } catch (err) {
      res.status(400).json(timon.kit.apiError('pipeline_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/pipelines/:id', (req, res) => {
    const p = visiblePipeline(req, req.params.id);
    if (!p) {
      res.status(404).json(timon.kit.apiError('pipeline_not_found', 'pipeline not found'));
      return;
    }
    res.json({ pipeline: p });
  });

  app.put('/api/pipelines/:id', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = parsePipelineUpdateBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('pipeline_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const existing = visiblePipeline(req, req.params.id);
    if (!existing) { res.status(404).json(timon.kit.apiError('pipeline_not_found', 'pipeline not found')); return; }
    if (rejectReadOnlyPipeline(req, res, existing)) return;
    const { definition, ...rest } = parsed.value;
    const widening = pipelineWideningDenied(req, definition as PipelineDefinition | undefined);
    if (widening) { res.status(403).json(timon.identity.forbiddenBody(req, { kind: 'override', reason: widening })); return; }
    if (rejectPipelineRedefinition(req, res, existing, definition as PipelineDefinition | undefined)) return;
    try {
      const updated = timon.kanban.updatePipeline(existing.id, { ...rest, ...(definition ? { definition: definition as PipelineDefinition } : {}) });
      timon.kanban.emitAutomationEvent({ kind: 'pipeline_updated', pipeline: updated, origin: timon.kanban.automationOriginOf(req) });
      res.json({ pipeline: updated });
    } catch (err) {
      res.status(400).json(timon.kit.apiError('pipeline_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.delete('/api/pipelines/:id', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const existing = visiblePipeline(req, req.params.id);
    if (!existing) { res.status(404).json(timon.kit.apiError('pipeline_not_found', 'pipeline not found')); return; }
    if (rejectReadOnlyPipeline(req, res, existing)) return;
    timon.kanban.deletePipeline(existing.id);
    timon.kanban.emitAutomationEvent({ kind: 'pipeline_deleted', pipeline: existing, origin: timon.kanban.automationOriginOf(req) });
    res.json({ ok: true });
  });

  app.post('/api/pipelines/:id/run', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = parsePipelineRunBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('pipeline_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const target = visiblePipeline(req, req.params.id);
    if (!target) { res.status(404).json(timon.kit.apiError('pipeline_not_found', 'pipeline not found')); return; }
    // Each step opens a card on its agent's project: the role a card created
    // by hand needs there (`launch`), so a reader of X sees X's pipeline and
    // may not start it.
    if (rejectPipelineProjects(req, res, target.definition, 'launch')) return;
    // Each step assigns work to its agent: the delegation list `POST /api/tasks`
    // applies, step by step, before anything is written. A mission that does
    // not orchestrate `coder` cannot make it work through a pipeline either. A
    // person or an operator has no list (`delegatingAgent` is null).
    for (const step of target.definition.steps) {
      const refusal = timon.identity.delegationRefusal(req, step.agent);
      if (refusal) {
        res.status(403).json(timon.kit.apiError('orchestration_denied', `pipeline run refused: step ${step.id}: ${refusal}`, { detail: `step ${step.id}: ${refusal}` }));
        return;
      }
    }
    // Each step opens a task carrying its overrides: the guard a task created
    // by hand takes (`POST /api/tasks`), before `runPipeline` writes the run.
    // Without it, a pipeline was the way around that guard.
    for (const step of target.definition.steps) {
      const refusal = timon.kanban.taskOverrideDenied(req, { ...step }, step.agent);
      if (refusal) {
        res.status(403).json(timon.identity.forbiddenBody(req, { kind: 'override', reason: `step ${step.id}: ${refusal}` }));
        return;
      }
    }
    // The run and its tasks are the caller's, as a task created by hand is
    // (`ctx.pipelines.run` does the same with `runOwner()`): without it the run
    // row stayed NULL and its tasks took an inherited owner.
    const owner = pipelineAccountOf(req);
    try {
      const result = timon.kanban.runPipeline(target.id, parsed.value.input ?? {}, owner !== undefined ? { ownerUserId: owner } : {});
      const pipeline = timon.kanban.getPipeline(target.id);
      if (pipeline) {
        timon.kanban.emitAutomationEvent({
          kind: 'pipeline_run_started', pipeline, run: result,
          ownerUserId: owner ?? pipeline.owner_user_id, origin: timon.kanban.automationOriginOf(req),
        });
      }
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json(timon.kit.apiError('pipeline_run_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/pipelines/runs/:runId', (req, res) => {
    // Someone else's run answers like a missing one: its input and steps are theirs.
    const run = timon.kanban.db.getPipelineRun(req.params.runId);
    const viewer = timon.identity.viewerFromRequest(req);
    const status = run && timon.kanban.pipelineRunVisibleTo(run, viewer) ? timon.kanban.getRunStatus(run.id, viewer) : null;
    if (!status) {
      res.status(404).json(timon.kit.apiError('pipeline_run_not_found', 'run not found'));
      return;
    }
    res.json(status);
  });

  app.get('/api/tasks', (req, res) => {
    // `TODO` as input = deprecated alias of `PENDING` (see normalizeTaskStatusInput).
    const status = typeof req.query.status === 'string'
      ? timon.kanban.normalizeTaskStatusInput(req.query.status)
      : undefined;
    const full = req.query.full === '1' || req.query.full === 'true';
    // A lighter read for a screen that needs less than the board, over the
    // same rights and filters: `deps` (the task form's dependency picker) or
    // `queue` (the queue rail: the waiting and running tasks, as board rows).
    let view: TaskListView | null = null;
    if (req.query.view !== undefined) {
      const parsed = TaskListViewSchema.safeParse(req.query.view);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError('view_invalid', `view must be one of: ${TaskListViewSchema.options.join(', ')}`));
        return;
      }
      view = parsed.data;
    }
    // Tasks implementing one TO DO idea: what its detail dialog lists.
    let todoId: number | null = null;
    if (req.query.todo_id !== undefined) {
      const parsed = timon.kanban.TodoIdSchema.safeParse(Number(req.query.todo_id));
      if (typeof req.query.todo_id !== 'string' || !parsed.success) {
        res.status(400).json(timon.kit.apiError('todo_id_invalid', 'todo_id must be a positive integer'));
        return;
      }
      todoId = parsed.data;
    }
    // `project` and `limit` scope the whole list (an agent's `kanban_list`);
    // without them the list is every task, as the board and the CLI read it.
    let project: string | null = null;
    if (req.query.project !== undefined && req.query.project !== '') {
      const parsed = ProjectSlugSchema.safeParse(req.query.project);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError('project_invalid', 'project must be a project slug'));
        return;
      }
      project = parsed.data;
    }
    let limit: number | null = null;
    if (req.query.limit !== undefined && req.query.limit !== '') {
      limit = parseDoneLimit(req.query.limit);
      if (limit === null) {
        res.status(400).json(timon.kit.apiError('limit_invalid', 'limit must be a positive integer'));
        return;
      }
    }
    const doneLimit = parseDoneLimit(req.query.done_limit);
    const doneAgent = typeof req.query.done_agent === 'string' && req.query.done_agent ? req.query.done_agent : null;
    let doneProject: string | null = null;
    if (req.query.done_project !== undefined && req.query.done_project !== '') {
      const parsed = ProjectSlugSchema.safeParse(req.query.done_project);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError('done_project_invalid', 'done_project must be a project slug'));
        return;
      }
      doneProject = parsed.data;
    }
    const doneQuery = typeof req.query.done_q === 'string' ? req.query.done_q.trim().slice(0, 200) : '';
    // Filters, order and windows run in SQL (`task-list-query.ts`): the board
    // polls this route, and reading the whole table froze the daemon.
    const viewer = timon.identity.viewerFromRequest(req);
    const scope = timon.kanban.scopedDb(viewer);
    const storedStatus = status as TaskStatus | undefined;
    const byAgent = project !== null || doneProject !== null ? agentProjectMap() : null;
    const projectMatch = (slug: string): ProjectMatch => ({
      slug,
      agents: [...(byAgent ?? [])].flatMap(([agent, p]) => (p === slug ? [agent] : [])),
    });
    const listScope: TaskListScope = {
      viewer,
      ...(storedStatus ? { status: storedStatus } : {}),
      todoId,
      project: project === null ? null : projectMatch(project),
    };
    if (view === 'deps') {
      // Id, title and the status the board shows: the whole list, none of
      // its enrichment (backends, links, chains) the picker never reads.
      const heads = timon.kanban.listScopedTaskHeads(listScope)
        .map((h) => (BOARD_STATUSES.includes(h.status) ? h : { ...h, status: 'DONE' as TaskStatus }));
      res.json({ tasks: heads, view: 'deps' });
      return;
    }
    const doneWindow = doneLimit === null || view === 'queue'
      ? null
      : timon.kanban.listTaskWindow(listScope, doneLimit, {
        agent: doneAgent,
        project: doneProject === null ? null : projectMatch(doneProject),
        query: doneQuery ? doneTaskFilter(null, null, undefined, doneQuery) : null,
        descriptionChars: TASK_PREVIEW_CHARS.description,
      });
    let tasks: TaskRow[];
    let cut: { tasks: TaskRow[]; total: number } | null = null;
    if (doneWindow) {
      const windowed = doneWindow.tasks.map(boardStatusRow);
      cut = limit === null ? null : limitTaskList(windowed, limit);
      tasks = cut?.tasks ?? windowed;
    } else if (view === 'queue') {
      // No closed task, so no chain to walk: only what the rail shows.
      tasks = timon.kanban.listQueuedTasks(listScope);
    } else if (limit !== null) {
      cut = timon.kanban.listTasksCut(listScope, limit);
      tasks = cut.tasks.map(boardStatusRow);
    } else {
      tasks = timon.kanban.listScopedTasks(listScope).map(boardStatusRow);
    }
    // Effective backend + model per task (override → role → config → default),
    // resolved on the server side because the client does not have the agent config. Cache shared
    // over the batch: the tasks reuse the same agents/projects.
    const cache: TaskExecutionCache = {
      cfg: new Map<string, AgentConfig>(),
      roles: new Map<string, RoleSpec | undefined>(),
      series: new Map<string, SeriesLlmChoice | undefined>(),
      modelBackend: new Map<string, string | null>(),
      routing: new Map<string, TaskRouting>(),
    };
    // One lookup for the whole reply: the links are read once, and the
    // iterations of one chain share their root's walk.
    const listChain = timon.kanban.db.verificationChainLookup();
    // Only the number: the card shows a paperclip, the dialog reads the list.
    const attachmentCounts = timon.kanban.countTaskAttachments(tasks);
    // Over every task the viewer reads (stored status aside), not the filtered
    // list: a todo_id or project filter must not hide a task's dependents.
    const rows = withDependents(tasks, timon.kanban.listLinkRows(viewer, storedStatus, tasks.map((t) => t.id)));
    const pending = readablePendingPermissions(rows, scope);
    // A chain waiting for a person's approval: the card's pill, read once.
    const approvals = pendingApprovalsByTask();
    const approvalOf = (id: string): { awaiting_approval?: ApprovalView } => {
      const row = approvals.get(id);
      return row ? { awaiting_approval: approvalView(req, row) } : {};
    };
    // A person's step waiting for its answer: the card says for whom.
    const people = pendingHumanStepsByTask();
    const personOf = (id: string): { awaiting_person?: AwaitingPersonView } => {
      const row = people.get(id);
      return row ? { awaiting_person: awaitingPersonView(req, row) } : {};
    };
    const withLlm = rows.map((t) => {
      const { backend, model, runner } = taskExecution(t, cache);
      const row = full ? t : boardTaskRow(t);
      return {
        ...row,
        effective_backend: backend,
        effective_model: model,
        attachment_count: attachmentCounts.get(t.id) ?? 0,
        ...(runner ? { run_by: runner } : {}),
        ...withPendingPermission(t, pending),
        ...withDispatchWait(t),
        // A user pipeline's merge may follow a doc step, which `listChain` does not walk through.
        ...(timon.kanban.codeAwaitsMerge(t, (root) => (timon.kanban.db.gateDefinitionOf(t).builtin ? listChain(root) : timon.kanban.db.listChainSteps(root)),
          (dep) => timon.kanban.db.gateDefinitionOf(dep)) ? { awaiting_merge: true } : {}),
        ...approvalOf(t.id),
        ...personOf(t.id),
        // Only on a chain merged into an integration branch: 'integrated'
        // until that branch lands, then 'landed' (or 'closed').
        ...(timon.forge.usesIntegrationBranch(t.integration_mode) ? { landing: timon.forge.chainLanding(t) } : {}),
      };
    });
    res.json({
      tasks: withLlm,
      ...(view === 'queue' ? { view } : full ? {} : { view: 'board' }),
      ...(doneWindow ? { done_total: doneWindow.doneTotal } : {}),
      ...(cut ? { total: cut.total, truncated: cut.tasks.length < cut.total } : {}),
    });
  });

  app.post('/api/tasks', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    // After the right, like the update: a refused caller learns nothing of the shape.
    const parsed = timon.kanban.parseTaskCreateBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const r = timon.kanban.createTaskFromBody(req, parsed.value);
    res.status(r.status).json(r.json);
  });

  // The fallback routes take the `/roles` guard too: a series' plan is steered
  // by its pilot's owner, never by another account that merely knows its id.
  app.get('/api/series/:id/fallbacks', (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    res.json({ series_id: seriesId, fallbacks: timon.kanban.listSeriesFallbackRules(seriesId) });
  });

  /** Sets a fallback rule and applies it, unless `apply: false` (see `setSeriesFallbackRule`). */
  app.put('/api/series/:id/fallbacks', async (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId || seriesLlmDenied(req, res, seriesId, 'fallback')) return;
    try {
      res.json(await timon.kanban.setSeriesFallbackRule(seriesId, (req.body ?? {}) as FallbackRuleInput));
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) { res.status(400).json(timon.kit.apiError('series_rule_refused', err.message, { detail: err.message })); return; }
      throw err;
    }
  });

  app.delete('/api/series/:id/fallbacks/:scope', (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    const group = groupQuery(req);
    if (group === null) { res.status(400).json(timon.kit.apiError('series_group_invalid', 'group must be a single string')); return; }
    try {
      res.json({ series_id: seriesId, fallbacks: timon.kanban.clearSeriesFallbackRule(seriesId, req.params.scope, group) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) { res.status(400).json(timon.kit.apiError('series_rule_refused', err.message, { detail: err.message })); return; }
      throw err;
    }
  });

  /** Backend/model per task type FOR THIS SERIES — see `series-service.ts`. */
  app.get('/api/series/:id/roles', (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    res.json({ series_id: seriesId, roles: timon.kanban.listSeriesRoleChoices(seriesId) });
  });

  app.put('/api/series/:id/roles', (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId || seriesLlmDenied(req, res, seriesId, 'role')) return;
    try {
      res.json({ series_id: seriesId, roles: timon.kanban.setSeriesRoleChoice(seriesId, req.body) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) { res.status(400).json(timon.kit.apiError('series_rule_refused', err.message, { detail: err.message })); return; }
      throw err;
    }
  });

  app.delete('/api/series/:id/roles/:scope', (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    const group = groupQuery(req);
    if (group === null) { res.status(400).json(timon.kit.apiError('series_group_invalid', 'group must be a single string')); return; }
    try {
      res.json({ series_id: seriesId, roles: timon.kanban.clearSeriesRoleChoice(seriesId, req.params.scope, group) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) { res.status(400).json(timon.kit.apiError('series_rule_refused', err.message, { detail: err.message })); return; }
      throw err;
    }
  });

  /**
   * TYPED closing of a task: the end gesture, not a generic edit.
   *
   * Why a separate route when `PUT /api/tasks/:id` already does it all:
   * depending on the LLM backend, agents did not manage to close. The id
   * had to be copied from the brief's text, the comment went through
   * shell quoting, and nothing designated `kanban_update` as THE end gesture.
   * Here the task is resolved from the current mission (`X-TIMON-Mission`, injected
   * into the env of every dispatched agent) and the comment is MANDATORY:
   * that is what structurally prevents the silent closing, the one that leaves the
   * pilot with an empty `task_closed`.
   *
   * `timon task done`, `timon task block` and `kanban_update` stay valid:
   * nothing was removed, the path that cannot fail was added.
   */
  app.post('/api/tasks/close', (req, res) => {
    // Identity, then the right, then the shape (TODO #787), like the PUT.
    const auth = timon.identity.requireAuth(req, res);
    if (!auth) return;
    const parsed = timon.kanban.parseTaskCloseBody(req.body);
    const explicitId = parsed.ok && typeof parsed.value.id === 'string' ? parsed.value.id.trim() : '';
    const claimedMission = parsed.ok
      ? (typeof parsed.value.mission_id === 'string' ? parsed.value.mission_id.trim() : '') || req.header('X-TIMON-Mission') || ''
      : '';
    // Closing the task one's own mission runs needs no `kanban:write`. Its
    // mission is the token's binding: the header and `mission_id` only say
    // which mission the caller claims, so a claim elsewhere needs the right.
    const ownTaskId = parsed.ok ? timon.kanban.ownMissionTaskId(req) : null;
    const ownClose = ownTaskId !== null && (explicitId
      ? explicitId === ownTaskId
      : !claimedMission || claimedMission === auth.missionId);
    if (!ownClose && timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const outcome = body.outcome ?? 'done';
    if (outcome !== 'done' && outcome !== 'failed') {
      res.status(400).json(timon.kit.apiError('task_outcome_invalid', `invalid outcome "${String(body.outcome)}" (expected: done | failed)`));
      return;
    }
    // Resolution by mission: no id to copy, the first cause of a failed
    // closing. `id` is still accepted to close ANOTHER task than one's own.
    let taskId = explicitId;
    if (!taskId) {
      const missionId = claimedMission || (ownClose ? auth.missionId ?? '' : '');
      if (!missionId) {
        res.status(400).json(timon.kit.apiError('task_close_target_missing', 'no task id, and no mission to resolve one from (X-TIMON-Mission absent)'));
        return;
      }
      const resolved = timon.kanban.db.getTaskByMission(missionId);
      if (!resolved) {
        res.status(404).json(timon.kit.apiError('mission_has_no_task', `no task attached to mission ${missionId}`));
        return;
      }
      taskId = resolved.id;
    }
    // Read again under the caller's scope: the resolution by mission goes
    // through `dbApi`, which does not know the viewer. Without this second pass, the
    // closing would be the only path of this file ignoring the partitioning.
    const task = scope.getTask(taskId);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    // Someone else's card of a shared project: closing it is an edit, a review
    // verdict or a merge sha an approval. The mission closing its own card is
    // spared, as it is the right.
    const approves = (body.verdict !== undefined && body.verdict !== null) || body.merged_sha !== undefined;
    if (!ownClose && timon.kanban.rejectTaskProjectRole(req, res, task, approves ? 'approve' : 'edit')) return;

    if (outcome === 'failed') {
      const reason = (typeof body.reason === 'string' ? body.reason
        : typeof body.blocked_reason === 'string' ? body.blocked_reason : '').trim();
      if (!reason) {
        res.status(400).json(timon.kit.apiError('task_reason_required', 'reason is required to mark a task as failed'));
        return;
      }
      timon.kanban.closeTask(scope.getTask, task, 'BLOCKED', { blockedReason: reason, byPerson: timon.identity.isPersonAuth(req.auth) });
      res.json({ task: scope.getTask(taskId) });
      return;
    }

    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    if (!comment) {
      res.status(400).json(timon.kit.apiError('task_comment_required', 'comment is required to mark a task as done'));
      return;
    }
    // A user pipeline step's contract first: it may carry the verdict and the
    // sha, which then go through the same checks as the closing's own.
    const step = timon.kanban.checkStepClose(req, task, {
      output: body.output,
      comment,
      verdict: typeof body.verdict === 'string' ? body.verdict : null,
      mergedSha: typeof body.merged_sha === 'string' ? body.merged_sha : task.merged_commit_sha,
    });
    if (!step.ok) { res.status(step.error.status).json(timon.kanban.stepCloseErrorBody(step.error)); return; }
    const accepted = step.accepted;
    let verdict: 'pass' | 'changes_requested' | null = null;
    // A checked contract judged the verdict against the step's own values.
    if (!accepted && body.verdict !== undefined && body.verdict !== null) {
      if (body.verdict !== 'pass' && body.verdict !== 'changes_requested') {
        res.status(400).json(timon.kit.apiError('task_verdict_invalid', `invalid verdict "${String(body.verdict)}" (expected: pass | changes_requested)`));
        return;
      }
      verdict = body.verdict;
    }
    const mergedShaIn: unknown = accepted?.mergedSha && accepted.mergedSha !== task.merged_commit_sha ? accepted.mergedSha : body.merged_sha;
    if (mergedShaIn !== undefined) {
      if (typeof mergedShaIn !== 'string' || !MERGED_SHA_RE.test(mergedShaIn)) {
        res.status(400).json(timon.kit.apiError('sha_invalid', 'merged_sha must be 7-40 hex chars'));
        return;
      }
      const shaRefusal = timon.kanban.mergedShaRefusal(task, mergedShaIn);
      if (shaRefusal) { res.status(409).json(timon.kit.apiError('sha_not_in_base', shaRefusal, { sha: mergedShaIn, base: task.base_branch ?? '' })); return; }
    }
    const declaredSha = typeof mergedShaIn === 'string' ? mergedShaIn : null;
    if (rejectUnprovenClose(res, task, timon.kanban.effectiveMergeSha(task, declaredSha, comment))) return;
    if (typeof mergedShaIn === 'string') {
      // Set BEFORE the status: the merge guard refuses DONE on a
      // type='merge' task without a sha, and the reverse order degrades the transition into BLOCKED.
      timon.kanban.db.setTaskMergedSha(taskId, mergedShaIn);
      // The gate must inspect the SHA just persisted, not the earlier snapshot.
      task.merged_commit_sha = mergedShaIn;
    }
    // Plain 1st line: it is the contract of `parseReviewVerdict`, which survives
    // the truncation of everything that follows. It is not doubled if the agent has
    // already written it itself. A checked review states the verdict its proof read.
    const doneComment = accepted
      ? timon.kanban.withVerdictLine(comment, accepted.verdict)
      : verdict && !/^verdict\s*[:=]/i.test(comment)
        ? `verdict: ${verdict}\n\n${comment}`
        : comment;
    // Stored before the status, like the sha: `task_done` readers find it.
    if (accepted) timon.kanban.db.setTaskStepOutput(taskId, accepted.stepId, accepted.output);
    timon.kanban.closeTask(scope.getTask, task, 'DONE', { doneComment, summary: parseSummary(body.summary) });
    res.json({ task: scope.getTask(taskId) });
  });

  /**
   * TIM-0109 — a branch integrated outside Timon (a PR merged on GitHub, a
   * merge by hand) left its task BLOCKED and every dependent waiting. Marking
   * it merged records the sha and closes it DONE: the dependency gate counts
   * it as landed, and no review is chained on it.
   *
   * A task already DONE without a sha (a `full` code task whose review or
   * merge never came, its PR merged elsewhere) only records the sha and a
   * note: it is not closed again, so its return and follow-ups do not replay.
   *
   * A chain on an integration branch (`integration_mode` 'pr' or 'branch')
   * lands its whole job instead: `markIntegrationMerged`.
   */
  app.post('/api/tasks/:id/mark-merged', async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    // A human gesture of the board: no exception for a mission (TODO #787).
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const params = z.object({ id: z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) { res.status(400).json(timon.kit.apiError('task_invalid', 'Invalid task identifier.')); return; }
    const parsed = timon.kanban.parseMarkMergedBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const rawSha = parsed.value.sha;
    if (typeof rawSha !== 'string' || !MERGED_SHA_RE.test(rawSha)) {
      res.status(400).json(timon.kit.apiError('sha_invalid', 'sha must be a commit id (7 to 40 hex characters).'));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    if (!task) { res.status(404).json(timon.kit.apiError('task_not_found', 'Task not found.')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (timon.kanban.rejectTaskProjectRole(req, res, task, 'approve')) return;
    if (task.type !== 'code' && task.type !== 'merge') {
      res.status(400).json(timon.kit.apiError('task_not_mergeable', 'Only a code or merge task can be marked merged.'));
      return;
    }
    if (timon.forge.usesIntegrationBranch(task.integration_mode)) {
      try {
        await markIntegrationMerged(req, res, task, rawSha.toLowerCase(), parsed.value.comment, deps);
      } catch (err) {
        // Not echoed: an unexpected failure may quote a path of this machine.
        console.error(`[kanban] marking ${task.id} merged failed: ${(err as Error).message}`);
        if (!res.headersSent) res.status(500).json(timon.kit.apiError('task_mark_merged_failed', 'The task could not be marked merged.'));
      }
      return;
    }
    // A PENDING or running task still belongs to its agent.
    const doneUnmerged = task.status === 'DONE' && !task.merged_commit_sha;
    if (task.status !== 'BLOCKED' && !doneUnmerged) {
      res.status(409).json(task.status === 'DONE' && task.merged_commit_sha
        ? timon.kit.apiError('task_already_merged', `The task is already merged (${task.merged_commit_sha}).`, { sha: task.merged_commit_sha })
        : timon.kit.apiError('task_not_blocked', task.merged_commit_sha
          ? `The task is already merged (${task.merged_commit_sha}).`
          : 'Only a blocked task, or a done one without a merge commit, can be marked merged.'));
      return;
    }
    const sha = rawSha.toLowerCase();
    const found = timon.kanban.shaInBase(timon.kanban.taskRepo(task), task.base_branch, sha);
    if (found === 'not_contained') {
      res.status(409).json(timon.kit.apiError('sha_not_in_base', `Commit ${sha} is not in ${task.base_branch} of this repository. Check the sha of the merge.`, { sha, base: task.base_branch ?? '' }));
      return;
    }
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    task.merged_commit_sha = sha;
    const note = found === 'contained'
      ? `Marked as merged outside Timon: ${sha} (found in ${task.base_branch}).`
      : `Marked as merged outside Timon: ${sha} (not found in the local ${task.base_branch ?? 'base'}: not verified, fetch to check).`;
    const comment = parsed.value.comment?.trim();
    const report = comment ? `${note}\n\n${comment}` : note;
    if (doneUnmerged) {
      timon.kanban.db.appendTaskDoneComment(task.id, report);
      // The close already ran its chain: the TO DO idea it realises only lands now.
      try {
        timon.kanban.applyTodoClosure(task);
      } catch (err) {
        console.error(`[kanban] TO DO closure failed for ${task.id}: ${(err as Error).message}`);
      }
    } else {
      timon.kanban.closeTask(scope.getTask, task, 'DONE', { doneComment: report });
    }
    timon.identity.auditRequest(req, 'task.mark_merged', `${task.id} ${sha}`);
    res.json({ task: scope.getTask(task.id), verified: found === 'contained' });
  });

  /**
   * Attach a task's whole chain to a series (TODO #1013): its root, and every
   * review, merge, doc and repair iteration below it, get the series and its
   * current pilot. A task created without a mission (a `curl` with the
   * daemon-token, a board click) has neither, so its returns reach no pilot
   * and its reviews ignore the series' roles; this is the gesture that repairs
   * it without touching the database by hand.
   *
   * `series`: the series id, the id of the mission piloting it, or `current`
   * (the caller's own mission). A mission that pilots no task yet starts its
   * series here. Neither a series nor a mission = 404, and a series the caller
   * cannot see answers the same, so the refusal confirms nothing.
   */
  app.post('/api/tasks/:id/attach-series', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const params = z.object({ id: z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) { res.status(400).json(timon.kit.apiError('task_invalid', 'Invalid task identifier.')); return; }
    const parsed = timon.kanban.parseAttachSeriesBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const named = parsed.value.series;
    if (!named || !timon.kanban.SeriesParamSchema.safeParse({ id: named }).success) {
      res.status(400).json(timon.kit.apiError('series_invalid', 'series must be a series id, a pilot mission id or "current".'));
      return;
    }
    const viewer = timon.identity.viewerFromRequest(req);
    const scope = timon.kanban.scopedDb(viewer);
    const task = scope.getTask(params.data.id);
    if (!task) { res.status(404).json(timon.kit.apiError('task_not_found', 'Task not found.')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (timon.kanban.rejectTaskProjectRole(req, res, task, 'edit')) return;
    // A mission-bound token IS its mission; the header is only a claim (`pilotMissionOf`).
    const tokenMission = req.auth?.kind === 'api-token' ? req.auth.missionId : undefined;
    const raw = named === 'current' ? (tokenMission ?? req.header('X-TIMON-Mission') ?? '').trim() : named;
    if (!raw) {
      res.status(400).json(timon.kit.apiError('series_invalid', 'series "current" needs a mission: call from inside one, or name the series.'));
      return;
    }
    const notFound = () => res.status(404).json(timon.kit.apiError('series_not_found', `Series ${raw} not found: name a series id or the id of the mission piloting it.`));
    const known = timon.kanban.db.seriesIdForMission(raw);
    const seriesId = known ?? (scope.getMission(raw) ? raw : null);
    if (!seriesId || !seriesVisible(req, seriesId)) { notFound(); return; }
    const pilotId = (known ? timon.kanban.db.seriesPilotMission(known) : null) ?? seriesId;
    // The stored pilot seeds follow-up agents on its backend (TIM-0082): a
    // restricted caller may only name a pilot it can see.
    const pilot = scope.getMission(pilotId);
    if (!pilot) { notFound(); return; }
    if (pilot.task_id) {
      res.status(400).json(timon.kit.apiError('series_pilot_is_task', `Mission ${pilot.id} runs a task: a series is piloted by the mission that plans it.`));
      return;
    }
    // Only what the caller sees moves: someone else's follow-up keeps its row.
    const lineage = (timon.kanban.db.listTaskLineage(task.id) ?? []).filter((t) => scope.getTask(t.id));
    const ids = lineage.map((t) => t.id);
    timon.kanban.db.attachTasksToSeries(ids, seriesId, pilot.id);
    timon.identity.auditRequest(req, 'task.attach_series', `${task.id} series:${seriesId} pilot:${pilot.id} tasks:${ids.length}`);
    res.json({ series_id: seriesId, pilot_mission_id: pilot.id, attached: ids, task: scope.getTask(task.id) });
  });

  // Runs a BLOCKED task again now (#282): the way out of a quota wait that the
  // task would otherwise sit through, optionally on another agent or backend.
  // It is the PUT's requeue with its refusals, minus everything that is not a
  // retry: the chain (iteration, root, group, series, worktree) is not touched.
  app.post('/api/tasks/:id/retry', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const params = z.object({ id: z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) { res.status(400).json(timon.kit.apiError('task_invalid', 'Invalid task identifier.')); return; }
    const parsed = timon.kanban.parseTaskRetryBody(req.body ?? {});
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (task.status !== 'BLOCKED') {
      res.status(409).json(timon.kit.apiError('task_retry_not_blocked',
        `task refused: only a BLOCKED task can be retried, this one is ${task.status}`, { status: task.status }));
      return;
    }
    if ((body.backend_override === undefined) !== (body.model_override === undefined)) {
      const detail = 'backend and model go together: pass both, or neither';
      res.status(400).json(timon.kit.apiError('task_field_invalid', detail, { detail }));
      return;
    }
    const backendError = timon.kanban.backendRefusal(body);
    if (backendError) { res.status(400).json(timon.kit.apiError('task_field_invalid', backendError, { detail: backendError })); return; }
    if (body.backend_override !== undefined) {
      const slugs = timon.kanban.backendCatalog().find((b) => b.id === body.backend_override)?.models.map((m) => m.slug) ?? [];
      if (slugs.length > 0 && !slugs.includes(body.model_override ?? '')) {
        const detail = `model "${body.model_override}" is not a model of backend "${body.backend_override}" (available: ${slugs.join(' | ')})`;
        res.status(400).json(timon.kit.apiError('task_field_invalid', detail, { detail }));
        return;
      }
    }
    const reassigned = body.agent_name !== undefined && body.agent_name !== task.agent_name;
    if (reassigned) {
      const refusal = timon.identity.delegationRefusal(req, body.agent_name!);
      if (refusal) {
        res.status(403).json(timon.kit.apiError('orchestration_denied', `task refused: ${refusal}`, { detail: refusal }));
        return;
      }
    }
    const agent = body.agent_name ?? task.agent_name;
    // A retry starts the card again: on its project, and on the project of the
    // agent that will run it (its new one when reassigned).
    if (timon.kanban.rejectTaskProjectRole(req, res, task, 'launch')) return;
    if (timon.kanban.rejectTaskLaunch(req, res, task.project, agent)) return;
    const overrideRefusal = timon.kanban.taskOverrideDenied(req, body, agent, reassigned ? task : null, task);
    if (overrideRefusal) {
      timon.identity.forbidden(req, res, { kind: 'override', reason: overrideRefusal });
      return;
    }
    if (reassigned && (task.type === 'code' || task.type === 'merge')) {
      const detail = timon.kanban.taskWorkspaceRefusal({ project: task.project, agent_name: agent }, timon.kanban.agentCwd(agent));
      if (detail) { res.status(400).json(timon.kit.apiError('task_field_invalid', detail, { detail })); return; }
    }
    // Same budget as a requeue through the PUT: an agent's retry of a task that
    // keeps dying is refused, a person's resets it.
    const retrier = timon.kanban.delegatingAgent(req);
    if (retrier !== null) {
      const refusal = timon.kanban.agentRequeueRefusal(task, reassigned || body.backend_override !== undefined);
      if (refusal) {
        timon.identity.auditRequest(req, 'task.requeue_refused', task.id);
        res.status(409).json(timon.kit.apiError('crash_loop', refusal, { detail: refusal }));
        return;
      }
    }
    if (rejectCappedRequeue(req, res, task)) return;
    if (reassigned || body.backend_override !== undefined) {
      timon.kanban.db.updateTask(task.id, {
        agentName: body.agent_name,
        backendOverride: body.backend_override,
        modelOverride: body.model_override,
      });
    }
    // Clears the blocked reason, the interruption cause and the quota wait with
    // the status, so the dispatcher no longer holds the task for the reopening.
    timon.kanban.db.updateTaskStatus(task.id, 'PENDING');
    timon.kanban.db.recordManualRetry(task.id);
    if (retrier === null) timon.kanban.db.resetTaskRequeues(task.id);
    timon.identity.auditRequest(req, 'task.retry', `${task.id}${reassigned ? ` agent:${agent}` : ''}${body.backend_override ? ` backend:${body.backend_override}` : ''}`);
    res.json({ task: scope.getTask(task.id) });
  });

  // One more repair round, from the latest review, for a chain stopped on its
  // review limit (#602). `id` is any task of the chain. A person's decision: an
  // agent that could grant itself rounds would make the limit void.
  app.post('/api/tasks/:id/continue', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const params = z.object({ id: z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) { res.status(400).json(timon.kit.apiError('task_invalid', 'Invalid task identifier.')); return; }
    const parsed = timon.kanban.parseTaskContinueBody(req.body ?? {});
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    const root = task?.verification_root_id ? scope.getTask(task.verification_root_id) : task;
    if (!root) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, root)) return;
    if (timon.kanban.delegatingAgent(req) !== null) {
      timon.identity.auditRequest(req, 'task.continue_refused', root.id);
      res.status(403).json(timon.kit.apiError('task_continue_person_only',
        'task refused: only a person can continue a chain past its review limit'));
      return;
    }
    if (timon.kanban.rejectTaskProjectRole(req, res, root, 'launch')) return;
    if (timon.kanban.rejectTaskLaunch(req, res, root.project, root.agent_name)) return;
    const continued = timon.kanban.continueCappedChain(root.id);
    if (!continued.ok) {
      res.status(409).json(timon.kit.apiError('task_continue_refused', `task refused: ${continued.reason}`, { detail: continued.reason }));
      return;
    }
    timon.identity.auditRequest(req, 'task.continue', `${root.id} round:${continued.iteration} repair:${continued.repairId}`);
    res.json({ task: scope.getTask(continued.repairId), root_task_id: root.id, review_task_id: continued.reviewId });
  });

  app.get('/api/tasks/:id', (req, res) => {
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    let task = scope.getTask(req.params.id);
    if (!task) {
      const matches = scope.findTasksByIdPrefix(req.params.id);
      if (matches.length > 1) {
        const detail = `several tasks have an id starting with ${req.params.id}, use the full id`;
        res.status(409).json(timon.kit.apiError('task_body_invalid', detail, { detail }));
        return;
      }
      task = matches[0];
    }
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    const { backend, model, runner } = taskExecution(task);
    // Inherited ones included: an iteration works with its root's files.
    const attachments = timon.kanban.taskAttachmentsWithInherited(task).map(timon.kanban.publicTaskAttachment);
    res.json({ task: {
      ...task, effective_backend: backend, effective_model: model, attachments,
      ...(runner ? { run_by: runner } : {}),
      ...withPendingPermission(task, readablePendingPermissions([task], scope)),
      ...approvalDetail(req, task.id),
      ...personDetail(req, task.id),
      ...withDispatchWait(task),
    } });
  });

  app.put('/api/tasks/:id', (req, res, next) => {
    // Identity, then the right, then the shape (TODO #752): a caller refused
    // learns nothing of the body's shape nor of the task's existence.
    if (!timon.identity.requireAuth(req, res)) return;
    const parsed = timon.kanban.parseTaskUpdateBody(req.body);
    // Without `kanban:write`, a mission may still close the task it runs
    // (`timon task done` / `block`): `POST /api/tasks/close` lets it, and a
    // task its owner can no longer close would hang IN_PROGRESS.
    const ownClose = parsed.ok && timon.kanban.isClosingOnly(parsed.value) && timon.kanban.isOwnMissionTask(req, req.params.id);
    if (!ownClose && timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    // An empty override means none: stored as '', it would pass for a requeue
    // correction while the dispatcher runs the task on the same LLM (TIM-0065).
    if (body.backend_override === '') body.backend_override = null;
    if (body.model_override === '') body.model_override = null;
    // Re-assigning is delegating, same list as at creation. Before any write.
    if (typeof body.agent_name === 'string' && body.agent_name !== task.agent_name) {
      const refusal = timon.identity.delegationRefusal(req, body.agent_name);
      if (refusal) {
        res.status(403).json(timon.kit.apiError('orchestration_denied', `task refused: ${refusal}`, { detail: refusal }));
        return;
      }
    }
    const reassigned = typeof body.agent_name === 'string' && body.agent_name !== task.agent_name;
    const overrideRefusal = timon.kanban.taskOverrideDenied(req, body, body.agent_name ?? task.agent_name, reassigned ? task : null, task);
    if (overrideRefusal) {
      timon.identity.forbidden(req, res, { kind: 'override', reason: overrideRefusal });
      return;
    }
    // The role on the card's project: an edit, a start when it goes back to the
    // queue or to another agent (the project of the agent that will run it must
    // allow it too), an approval when it records a merge. The mission closing
    // its own card is spared.
    if (!ownClose) {
      const restarts = reassigned || (timon.kanban.normalizeTaskStatusInput(body.status) === 'PENDING' && task.status !== 'PENDING');
      const action = typeof body.merged_commit_sha === 'string' ? 'approve' : restarts ? 'launch' : 'edit';
      if (timon.kanban.rejectTaskProjectRole(req, res, task, action)) return;
      if (action === 'launch' && timon.kanban.rejectTaskLaunch(req, res, task.project, reassigned ? body.agent_name as string : task.agent_name)) return;
    }
    // A task that keeps dying must not be replayed by its pilot forever
    // (TIM-0065, crash-loop.ts). `null` = a human or an operator.
    const requeue = timon.kanban.normalizeTaskStatusInput(body.status) === 'PENDING' && task.status === 'BLOCKED';
    const requeuer = requeue ? timon.kanban.delegatingAgent(req) : null;
    if (requeue && requeuer !== null) {
      const refusal = timon.kanban.agentRequeueRefusal(task, timon.kanban.isCorrection(task, body));
      if (refusal) {
        timon.identity.auditRequest(req, 'task.requeue_refused', task.id);
        res.status(409).json(timon.kit.apiError('crash_loop', refusal, { detail: refusal }));
        return;
      }
    }
    if (timon.kanban.normalizeTaskStatusInput(body.status) === 'PENDING' && task.status !== 'PENDING') {
      if (rejectCappedRequeue(req, res, task)) return;
    }
    // A running task put back in the queue while its mission still runs: the
    // next tick would launch a second agent in the same worktree (TODO #1263,
    // night of 29/11/2026). Stopping the mission is what frees the task.
    if (timon.kanban.normalizeTaskStatusInput(body.status) === 'PENDING' && task.status === 'IN_PROGRESS'
      && task.mission_id && timon.kanban.isRunning(task.mission_id)) {
      res.status(409).json(timon.kit.apiError('task_mission_running',
        `task refused: mission ${task.mission_id} is still running this task; stop that mission first, then put the task back in the queue`));
      return;
    }
    // Before any write, like the delegation check: a refused link changes nothing.
    const todo = timon.kanban.parseTodoLink(req, body.todo_id);
    if (!todo.ok) { res.status(todo.status).json(todo.body); return; }
    const base = body.base?.trim();
    if (base !== undefined) {
      if (timon.kanban.taskBaseInUse(task.id)) {
        const detail = 'The worktree is being prepared. Its base cannot change during checkout.';
        res.status(409).json(timon.kit.apiError('task_field_invalid', detail, { detail }));
        return;
      }
      const status = timon.kanban.normalizeTaskStatusInput(body.status) ?? task.status;
      if ((task.status !== 'PENDING' && task.status !== 'BLOCKED') || (status !== 'PENDING' && status !== 'BLOCKED')
        || task.worktree_path || task.merged_commit_sha || body.merged_commit_sha !== undefined) {
        const detail = 'Only a pending or blocked task without a worktree or merge commit can change its base.';
        res.status(409).json(timon.kit.apiError('task_field_invalid', detail, { detail }));
        return;
      }
      if (!timon.kanban.isPlausibleGitRef(base)) {
        res.status(400).json(timon.kit.apiError('task_base_invalid', `base "${base}" is not a plausible git ref`, { base }));
        return;
      }
      const detail = timon.kanban.taskIntegrationBaseRefusal({
        ...task, agent_name: body.agent_name ?? task.agent_name, deps: body.deps ?? task.deps,
      }, base, scope.getTask);
      if (detail) { res.status(400).json(timon.kit.apiError('task_field_invalid', detail, { detail })); return; }
    }
    // The merge sha's shape and base, checked with the rest: every refusal
    // comes before the first write, so a 400 or 409 leaves the task untouched.
    let sha = typeof body.merged_commit_sha === 'string' ? body.merged_commit_sha : null;
    if (sha !== null) {
      if (!/^[0-9a-f]{7,40}$/i.test(sha)) {
        res.status(400).json(timon.kit.apiError('sha_invalid', 'merged_commit_sha must be 7-40 hex chars'));
        return;
      }
      const shaRefusal = timon.kanban.mergedShaRefusal(task, sha);
      if (shaRefusal) { res.status(409).json(timon.kit.apiError('sha_not_in_base', shaRefusal, { sha, base: task.base_branch ?? '' })); return; }
    }
    // A user pipeline step's contract, on the closing to DONE only: the sha it
    // hands over goes through the checks above as if the body had sent it.
    const closingDone = timon.kanban.normalizeTaskStatusInput(body.status) === 'DONE' && task.status !== 'DONE';
    let accepted: Extract<ReturnType<typeof checkStepClose>, { ok: true }>['accepted'] = null;
    if (body.output !== undefined && !closingDone) {
      const detail = 'output is only read when the call closes the task as DONE';
      res.status(400).json(timon.kit.apiError('step_output_unexpected', detail, { detail }));
      return;
    }
    if (closingDone) {
      const step = timon.kanban.checkStepClose(req, task, {
        output: body.output,
        comment: body.done_comment ?? task.done_comment,
        verdict: null,
        mergedSha: sha ?? task.merged_commit_sha,
      });
      if (!step.ok) { res.status(step.error.status).json(timon.kanban.stepCloseErrorBody(step.error)); return; }
      accepted = step.accepted;
      if (accepted?.mergedSha && accepted.mergedSha !== task.merged_commit_sha && sha === null) {
        if (!/^[0-9a-f]{7,40}$/i.test(accepted.mergedSha)) {
          res.status(400).json(timon.kit.apiError('sha_invalid', 'merged_commit_sha must be 7-40 hex chars'));
          return;
        }
        const shaRefusal = timon.kanban.mergedShaRefusal(task, accepted.mergedSha);
        if (shaRefusal) { res.status(409).json(timon.kit.apiError('sha_not_in_base', shaRefusal, { sha: accepted.mergedSha, base: task.base_branch ?? '' })); return; }
        sha = accepted.mergedSha;
      }
    }
    if (closingDone && rejectUnprovenClose(res, task, timon.kanban.effectiveMergeSha(task, sha, body.done_comment))) return;
    // See creation: a non-numeric scheduled_at would go into the database as is.
    const sched = timon.kanban.validateScheduledAt(body.scheduled_at);
    if (!sched.ok) {
      res.status(400).json(timon.kit.apiError('scheduled_at_invalid', sched.error, { detail: sched.error }));
      return;
    }
    // See creation: an unknown backend would be dropped at dispatch silently.
    const backendError = timon.kanban.backendRefusal(body);
    if (backendError) { res.status(400).json(timon.kit.apiError('task_field_invalid', backendError, { detail: backendError })); return; }
    let type: TaskType | undefined;
    if (body.type !== undefined) {
      if (!timon.kanban.isTaskType(body.type)) {
        res.status(400).json(timon.kit.apiError('task_type_invalid', `invalid type "${body.type}"`, { type: String(body.type) }));
        return;
      }
      type = body.type;
    }
    const nextType = type ?? task.type;
    if ((reassigned || nextType !== task.type) && (nextType === 'code' || nextType === 'merge')) {
      const agent = body.agent_name ?? task.agent_name;
      const detail = timon.kanban.taskWorkspaceRefusal({ project: task.project, agent_name: agent }, timon.kanban.agentCwd(agent));
      if (detail) { res.status(400).json(timon.kit.apiError('task_field_invalid', detail, { detail })); return; }
    }
    const schedWarning = timon.kanban.checkScheduledAtPlausibility(sched.value, Date.now());
    if (schedWarning) console.warn(`[tasks] ${schedWarning}`);

    const writes = (): void => {
      // ── Writes: every refusal of the request is above. ──
      if (base !== undefined) timon.kanban.db.setTaskBaseBranch(req.params.id, base);
      // The merge sha goes BEFORE any status transition: the merge guard
      // (dbApi.updateTaskStatus) refuses DONE on a type='merge' task without
      // merged_commit_sha. Lets the direct API/MCP paths close in one call.
      if (sha !== null) {
        timon.kanban.db.setTaskMergedSha(req.params.id, sha);
        // The gate receives this snapshot, loaded before the SHA was persisted.
        task.merged_commit_sha = sha;
      }
      // Written before the status: a task linked and closed in the same call must
      // already carry its idea when `task_done` fires.
      if (todo.value !== undefined) timon.kanban.db.setTaskTodoId(req.params.id, todo.value);
      const nextStatus = timon.kanban.normalizeTaskStatusInput(body.status);
      // Only a nonblank reason can replace an existing block and cancel its retry.
      // A client may send null to leave the reason unchanged.
      const replacesBlock = nextStatus === 'BLOCKED' && task.status === 'BLOCKED' && !!body.blocked_reason?.trim();
      if (nextStatus && (nextStatus !== task.status || replacesBlock)) {
        // Terminal status: exactly the same path as `POST /api/tasks/close`
        // (code gate, transition, process stop). The non-terminal statuses
        // have neither a gate nor a process to stop.
        if (nextStatus === 'DONE' || nextStatus === 'BLOCKED') {
          // A checked review states the verdict its proof read; its output is
          // stored before the status, like the sha.
          if (nextStatus === 'DONE' && accepted) timon.kanban.db.setTaskStepOutput(req.params.id, accepted.stepId, accepted.output);
          // Whatever the call carries a comment or not (`timon task done
          // --output-file` with none): the evaluator and the dependency gate
          // read the verdict from the comment alone.
          const doneComment = nextStatus === 'DONE' && accepted
            ? timon.kanban.withVerdictLine(body.done_comment ?? task.done_comment ?? '', accepted.verdict) || undefined
            : body.done_comment ?? undefined;
          timon.kanban.closeTask(scope.getTask, task, nextStatus, {
            doneComment,
            blockedReason: body.blocked_reason ?? undefined,
            summary: parseSummary(body.done_summary),
            // Only a browser session: an agent, the CLI or a plugin blocking a
            // task still hands it to the pilot.
            byPerson: timon.identity.isPersonAuth(req.auth),
          });
        } else {
          timon.kanban.db.updateTaskStatus(req.params.id, nextStatus as Parameters<typeof dbApi.updateTaskStatus>[1], {
            blockedReason: body.blocked_reason,
            doneComment: body.done_comment,
          });
        }
      }
      if (body.title || body.description !== undefined || body.agent_name ||
          body.priority !== undefined || body.deps !== undefined || 'scheduled_at' in body ||
          body.clear_scheduled_at === true ||
          body.clear_fallback === true || body.clear_permission_mode === true ||
          body.extra_skills !== undefined || body.extra_mcp_servers !== undefined ||
          body.extra_allowed_tools !== undefined || type !== undefined ||
          'backend_override' in body || 'model_override' in body || 'permission_mode_override' in body ||
          'fallback_backend_override' in body || 'fallback_model_override' in body || 'preamble' in body) {
        timon.kanban.db.updateTask(req.params.id, {
          title: body.title,
          description: body.description,
          agentName: body.agent_name,
          priority: body.priority,
          deps: body.deps,
          scheduledAt: sched.value ?? null,
          clearScheduledAt: body.clear_scheduled_at === true,
          extraSkills: body.extra_skills,
          extraMcpServers: body.extra_mcp_servers,
          extraAllowedTools: body.extra_allowed_tools,
          type,
          backendOverride: body.backend_override,
          modelOverride: body.model_override,
          fallbackBackendOverride: body.fallback_backend_override,
          fallbackModelOverride: body.fallback_model_override,
          clearFallback: body.clear_fallback === true,
          permissionModeOverride: body.permission_mode_override,
          clearPermissionMode: body.clear_permission_mode === true,
          // `null` puts the full preamble back, the default is stored as nothing.
          ...('preamble' in body ? { preamble: timon.kanban.preambleToStore(body.preamble) } : {}),
        });
      }
      // After `updateTask`, so a `scheduled_at` in the same body cannot bring an
      // agent's requeue forward past its backoff.
      if (requeue) {
        if (requeuer === null) timon.kanban.db.resetTaskRequeues(req.params.id);
        else {
          const delay = timon.kanban.agentRequeueDelayMs(task);
          if (delay > 0) timon.kanban.db.deferTask(req.params.id, Date.now() + delay);
        }
      }
    };
    // A task based on a landed branch, reopened, waits for a cleanup deleting
    // that branch to finish (`landing-lock.ts`), or the cleanup reads it
    // reopened and keeps the branch.
    const nextStatusForLock = timon.kanban.normalizeTaskStatusInput(body.status);
    const reopens = !!task.base_branch && task.status === 'DONE' && !!nextStatusForLock && nextStatusForLock !== 'DONE';
    const answer = (): void => {
      res.json({
        task: scope.getTask(req.params.id),
        ...(schedWarning ? { warnings: [schedWarning] } : {}),
      });
    };
    if (reopens) {
      timon.forge.withLandingBranchLock(task.base_branch!, writes).then(answer, next);
      return;
    }
    writes();
    answer();
  });

  app.delete('/api/tasks/:id', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const params = z.object({ id: z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) { res.status(400).json(timon.kit.apiError('task_invalid', 'Invalid task identifier.')); return; }
    const chainFlag = z.enum(['0', '1', 'true', 'false']).optional().safeParse(req.query.chain);
    if (!chainFlag.success) { res.status(400).json(timon.kit.apiError('chain_invalid', 'chain must be 1 or 0.')); return; }
    const chain = chainFlag.data === '1' || chainFlag.data === 'true';
    try {
      const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
      const task = scope.getTask(params.data.id);
      if (!task) { res.status(404).json(timon.kit.apiError('task_not_found', 'Task not found.')); return; }
      if (timon.kanban.rejectCrossProject(req, res, task)) return;
      if (timon.kanban.rejectTaskProjectRole(req, res, task, 'edit')) return;
      const outcome = timon.kanban.db.deleteTask(params.data.id, {
        chain,
        // A chain reaching into another project stops there, like one
        // reaching into someone else's tasks, or into a project where the
        // caller's role allows no edit.
        canDelete: (t) => scope.getTask(t.id) !== undefined && timon.kanban.crossProjectRefusal(req, t) === null
          && timon.kanban.projectRoleRefusal(req, timon.kanban.taskProjectOf(t), 'edit') === null,
      });
      if (outcome.result === 'deleted') { res.json({ ok: true, deleted: outcome.chain }); return; }
      res.status(outcome.result === 'not_found' ? 404 : outcome.result === 'forbidden' ? 403 : 409)
        .json(deleteRefusal(outcome, params.data.id, (id) => scope.getTask(id) !== undefined));
    } catch {
      res.status(500).json(timon.kit.apiError('task_delete_failed', 'Unable to delete the task. Please try again.'));
    }
  });
}
