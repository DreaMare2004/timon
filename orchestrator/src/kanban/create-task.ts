/**
 * Creating a task: the guards every path goes through (the board's routes, an
 * idea of the notebook promoted, a workflow's Pipeline block, the browser
 * extension), and the values a task inherits from its project and its pilot.
 */
import express from 'express';
import { z } from 'zod';
import { loadConfig, AgentConfig } from '../agent-config.js';
import { llmOfMission, isTemplateBackend, previewRoleAgent, roleForTaskType } from '../agent-seed.js';
import { type ApiErrorBody, apiError } from '../api-error.js';
import { type TaskRow, type TaskType, dbApi, isTaskType } from '../db.js';
import { delegationRefusal } from '../delegation-guard.js';
import { type TaskRouting, previewTaskRouting, describeRouting } from '../dispatcher.js';
import { getKanbanPipeline } from '../kanban-pipelines.js';
import { rootTaskTypeOf } from '../pipeline-definition.js';
import { isBuiltinPipelineId } from '../pipeline-modes.js';
import { taskPipelineAvailability, describePipelineUnavailable } from '../pipeline-step-runner.js';
import { type PreambleMode, storedPreambleMode, preambleRefusal, preambleToStore } from '../preamble-mode.js';
import { projectDefaultPipeline, viewerPipelineLookup } from '../project-default-pipeline.js';
import { type RoleSpec, readRoles, type TaskRole } from '../projects.js';
import { parsePlanGroup, seriesLlmChoice, resolveSeriesId } from '../series-service.js';
import { readSkillsAllowedTools } from '../skills.js';
import { gitTaskRefusal, isPlausibleGitRef } from '../task-git.js';
import { validateScheduledAt, checkScheduledAtPlausibility } from '../task-guards.js';
import { taskIntegrationBaseRefusal } from '../task-landing.js';
import { taskProjectSlug } from '../task-project.js';
import { taskWorkspaceRefusal } from '../task-workspace.js';
import { auditRequest } from '../users/audit-actor.js';
import { type ForbiddenBody, viewerFromRequest, forbiddenBody } from '../users/identity.js';
import { type TaskOverrides, spawnWideningDenied, isPrivilegedCaller, overrideAuthority, taskOverrideRefusal, canonicalizePermissionMode, pipelineLlmRefusal } from '../users/privileged-overrides.js';
import { scopedDb } from '../users/scoped-db.js';
import { projectRoleRefusal, taskLaunchRefusal } from './project-role.js';
import type { TaskCreateBody } from './task-create-body.js';
import { taskPipelineRefusal, backendRefusal, projectRefusal, planGroupRefusal, landingRefusal } from './task-field-guards.js';

export const TodoIdSchema = z.number().int().positive();

/**
 * Validate a `todo_id` from a request body against what the caller may see.
 *
 * Linking a task to an idea is what later CLOSES that idea, so the link is an
 * access decision (SECURITY.md): the idea must be visible to the caller under
 * the same owner scope as `GET /api/project-todo`. A missing idea and someone
 * else's idea get the very same answer — telling them apart would confirm that
 * the other account's idea exists. `null` is only meaningful on update (unlink).
 * An idea shared through its project is seen by a reader too: closing it is an
 * edit of that idea, so the link also asks the `edit` role on its project.
 */
export function parseTodoLink(
  req: express.Request,
  raw: unknown,
): { ok: true; value: number | null | undefined } | { ok: false; status: number; body: ApiErrorBody | ForbiddenBody } {
  if (raw === undefined) return { ok: true, value: undefined };
  if (raw === null) return { ok: true, value: null };
  const parsed = TodoIdSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, status: 400, body: apiError('todo_id_invalid', 'todo_id must be a positive integer') };
  const idea = scopedDb(viewerFromRequest(req)).getProjectTodo(parsed.data);
  if (!idea) {
    return { ok: false, status: 400, body: apiError('todo_link_not_found', `todo_id ${parsed.data}: no such TO DO item`, { id: String(parsed.data) }) };
  }
  const refusal = projectRoleRefusal(req, idea.project, 'edit');
  if (refusal) return { ok: false, status: refusal.status, body: refusal.json };
  return { ok: true, value: parsed.data };
}

type TaskUpdateOverrides = TaskOverrides & {
  clear_fallback?: boolean;
  clear_permission_mode?: boolean;
  preamble?: PreambleMode | null;
};

/**
 * A task carries the overrides a spawn would (permission level, backend, model,
 * extra tools/MCP): it is a spawn deferred to the dispatcher, so it takes the
 * same guard. Null = accepted; the refusal text names the refused value, and
 * every refusal is audited like the agent and spawn gates.
 *
 * `reassigned` is the task being handed to `agentName`: the overrides it already
 * carries were judged against its former agent, so they are judged again
 * against the new one, merged with what the body changes. Otherwise a task
 * created with `bypassPermissions` or extra tools by someone allowed to could
 * be pointed at any agent by someone who is not.
 *
 * `current` is the task a `PUT` edits: its fallback is judged as it will be
 * stored (see `fallbackAfterUpdate`).
 */
export function taskOverrideDenied(
  req: express.Request,
  body: TaskUpdateOverrides,
  agentName: string,
  reassigned: TaskRow | null = null,
  current: TaskRow | null = null,
): string | null {
  // Before the privileged exemption: `none` is the right to set the agent's system prompt, which a
  // mission token has only within the prompt-rewrite guard, a superadmin owner's included. A task
  // handed to another agent is judged again, with the preamble it already carries.
  const wantedPreamble = body.preamble ?? (reassigned ? storedPreambleMode(reassigned.preamble) : null);
  const preambleDenied = preambleRefusal(req, wantedPreamble, agentName);
  if (preambleDenied) {
    auditRequest(req, 'task.override_denied', `agent:${agentName} — ${preambleDenied}`);
    return preambleDenied;
  }
  const target = (() => { try { return loadConfig(agentName); } catch { return null; } })();
  // Extra tools, a skill that pre-authorises tools or a stdio MCP server need a
  // person, whatever an agent's token holds: before the privileged exemption,
  // which a developer-owner mission passes. A PUT that re-sends the extras the
  // task already carries grants nothing new.
  const granted = current && !reassigned ? withTaskExtras(target, current) : target;
  let widening = spawnWideningDenied(req, body, granted, agentName);
  if (!widening && reassigned) {
    const kept = spawnWideningDenied(req, overridesAfterUpdate(reassigned, body), target, agentName);
    if (kept) widening = `the task already carries extras agent "${agentName}" may not receive from an agent's token: ${kept}`;
  }
  if (widening) {
    auditRequest(req, 'task.override_denied', `agent:${agentName} — ${widening}`);
    return widening;
  }
  if (isPrivilegedCaller(req)) return null;
  const authority = overrideAuthority(req);
  const judged = current ? {
    ...body,
    ...fallbackAfterUpdate(current, body),
    permission_mode_override: body.clear_permission_mode ? null : body.permission_mode_override,
  } : body;
  let refusal = taskOverrideRefusal(judged, target, authority);
  if (!refusal && reassigned) {
    const kept = taskOverrideRefusal(overridesAfterUpdate(reassigned, body), target, authority);
    if (kept) refusal = `the task already carries overrides agent "${agentName}" may not receive from this caller: ${kept}`;
  }
  if (refusal) auditRequest(req, 'task.override_denied', `agent:${agentName} — ${refusal}`);
  // The dispatcher hands this value to whichever dialect runs the task: store
  // the name they all understand (see `canonicalPermissionMode`).
  else canonicalizePermissionMode(body as Record<string, unknown>, 'permission_mode_override');
  return refusal;
}

/**
 * A task that chooses a user Kanban pipeline runs its steps on the backends
 * they name, a deferred spawn like a `backend_override`: a caller the override
 * gate would refuse one of them is refused the pipeline (audited the same
 * way). Called once the pipeline is known to be visible to the caller.
 */
function pipelineSelectionDenied(req: express.Request, pipeline: string | null | undefined): string | null {
  if (pipeline == null || isBuiltinPipelineId(pipeline) || isPrivilegedCaller(req)) return null;
  const chosen = getKanbanPipeline(pipeline, viewerFromRequest(req));
  if (!chosen) return null;
  const refusal = pipelineLlmRefusal(chosen.definition.steps, overrideAuthority(req));
  if (refusal) auditRequest(req, 'task.override_denied', `pipeline:${pipeline} — ${refusal}`);
  return refusal ? `the chosen Kanban pipeline: ${refusal}` : null;
}

/**
 * Where a task that chooses a user Kanban pipeline runs, and whether the
 * pipeline can run there (`pipeline-step-runner.ts`): `refusal` names the
 * first step no agent of that project can run, from the stored pipeline,
 * never the request. `project`: what the task records when a step names an
 * agent and the request named no project, so the dispatcher judges the
 * chain against the project it was created for, not one an agent moved to.
 */
function pipelineAvailability(
  req: express.Request, body: Pick<TaskCreateBody, 'pipeline' | 'project' | 'agent_name'>,
): { refusal: string | null; project: string | null } {
  const pipeline = body.pipeline;
  if (pipeline == null || isBuiltinPipelineId(pipeline)) return { refusal: null, project: null };
  const chosen = getKanbanPipeline(pipeline, viewerFromRequest(req))?.definition;
  if (!chosen) return { refusal: null, project: null };
  const { project, unavailable } = taskPipelineAvailability(chosen, body.project || null, body.agent_name || null);
  if (unavailable) return { refusal: describePipelineUnavailable(unavailable), project: null };
  const names = chosen.steps.some((s) => s.agent !== undefined);
  return { refusal: null, project: names && !body.project ? project : null };
}

/** The type of the root task the user pipeline `pipeline` starts with
 *  (`rootTaskTypeOf`), or null for a built-in, none, or one not visible. */
function pipelineRootType(req: express.Request, pipeline: string | null | undefined): 'code' | 'chore' | null {
  if (pipeline == null || isBuiltinPipelineId(pipeline)) return null;
  const chosen = getKanbanPipeline(pipeline, viewerFromRequest(req))?.definition;
  return chosen ? rootTaskTypeOf(chosen) : null;
}

/**
 * Why the caller may not choose `pipeline` for a task: an agent one of its
 * steps names is one the caller does not orchestrate. Choosing the pipeline
 * hands that agent its step, so the delegation list the task's own agent is
 * judged by applies to it too (a scoped mission included). Read from the
 * stored pipeline the caller sees, never the request; null when it may.
 */
function pipelineRunnersDenied(req: express.Request, pipeline: string | null | undefined): string | null {
  if (pipeline == null || isBuiltinPipelineId(pipeline)) return null;
  const chosen = getKanbanPipeline(pipeline, viewerFromRequest(req))?.definition;
  if (!chosen) return null;
  for (const step of chosen.steps) {
    if (step.agent === undefined) continue;
    const refusal = delegationRefusal(req, step.agent);
    if (refusal) return `the chosen Kanban pipeline: step ${step.id}: ${refusal}`;
  }
  return null;
}

/**
 * The project's default pipeline for a root task created without one
 * (`project-default-pipeline.ts`), or null to keep today's behaviour. Only a
 * task whose type, given, is the one the pipeline's root task has: a task
 * typed nothing stays the plain chore it always was, and a review, merge,
 * doc or finishing task is never a root. Judged as a named pipeline would be
 * (the caller sees it, may hand its steps over, and it can run there), but
 * silently: a default that does not fit this task is skipped, not refused,
 * and the next fallback (no pipeline: `full`) applies.
 */
function projectDefaultForTask(req: express.Request, body: TaskCreateBody, agent: string): string | null {
  if (body.pipeline != null || body.landing || (body.type !== 'code' && body.type !== 'chore')) return null;
  let own = body.project || null;
  if (!own) { try { own = taskProjectSlug({}, loadConfig(agent)); } catch { own = null; } }
  const viewer = viewerFromRequest(req);
  const { pipeline } = projectDefaultPipeline(own, viewerPipelineLookup(viewer));
  if (!pipeline) return null;
  if (isBuiltinPipelineId(pipeline)) return body.type === 'code' ? pipeline : null;
  const chosen = getKanbanPipeline(pipeline, viewer)?.definition;
  if (!chosen || rootTaskTypeOf(chosen) !== body.type) return null;
  if (pipelineRunnersDenied(req, pipeline)) return null;
  if (!isPrivilegedCaller(req) && pipelineLlmRefusal(chosen.steps, overrideAuthority(req))) return null;
  return taskPipelineAvailability(chosen, body.project || null, agent).unavailable ? null : pipeline;
}

/**
 * The agent's config plus the extras `task` already carries: what an edit of
 * that task keeps. Its extra skills count by the tools they pre-authorise.
 */
function withTaskExtras(config: AgentConfig | null, task: TaskRow): AgentConfig {
  const stored = (raw: string | null): string[] => {
    try {
      const value = raw ? JSON.parse(raw) as unknown : undefined;
      return Array.isArray(value) ? value.map(String) : [];
    } catch { return []; }
  };
  return {
    ...config,
    allowed_tools: [
      ...(config?.allowed_tools ?? []),
      ...stored(task.extra_allowed_tools),
      ...readSkillsAllowedTools(stored(task.extra_skills)),
    ],
    mcp_servers: [...(config?.mcp_servers ?? []), ...stored(task.extra_mcp_servers)],
  };
}

/**
 * The overrides a task will carry once `PUT /api/tasks/:id` wrote `body`,
 * following `dbApi.updateTask`'s rules: `undefined` keeps a value, `null` clears
 * only the backend and the model, an empty list and a null mode keep theirs.
 * Explicit clear sentinels win over values sent alongside them.
 */
function overridesAfterUpdate(task: TaskRow, body: TaskUpdateOverrides): TaskOverrides {
  const storedList = (raw: string | null): string[] | undefined => {
    try {
      const value = raw ? JSON.parse(raw) as unknown : undefined;
      return Array.isArray(value) ? value.map(String) : undefined;
    } catch { return undefined; }
  };
  const list = (sent: unknown, stored: string | null): unknown =>
    sent === undefined || sent === null || (Array.isArray(sent) && sent.length === 0) ? storedList(stored) : sent;
  return {
    permission_mode_override: body.clear_permission_mode ? null : body.permission_mode_override ?? task.permission_mode_override ?? undefined,
    backend_override: body.backend_override !== undefined ? body.backend_override : task.backend_override ?? undefined,
    model_override: body.model_override !== undefined ? body.model_override : task.model_override ?? undefined,
    extra_allowed_tools: list(body.extra_allowed_tools, task.extra_allowed_tools),
    extra_mcp_servers: list(body.extra_mcp_servers, task.extra_mcp_servers),
    extra_skills: list(body.extra_skills, task.extra_skills),
  };
}

/**
 * The fallback a task will carry once `PUT /api/tasks/:id` wrote `body`
 * (`clear_fallback` erases both columns, otherwise COALESCE), or none to judge when the body
 * changes neither: re-sending what is stored grants nothing, and a task an
 * operator gave a fallback its owner could not pick stays editable. A changed
 * model is judged with the backend it will ride with.
 *
 * Reassignment does not re-judge it, unlike `overridesAfterUpdate`: no agent
 * config bounds a fallback, so the new agent changes nothing about it.
 */
function fallbackAfterUpdate(
  task: TaskRow,
  body: TaskUpdateOverrides,
): Pick<TaskOverrides, 'fallback_backend_override' | 'fallback_model_override'> {
  const sent = (value: unknown, stored: string | null): boolean =>
    value !== undefined && value !== null && value !== stored;
  if (body.clear_fallback || (!sent(body.fallback_backend_override, task.fallback_backend_override)
    && !sent(body.fallback_model_override, task.fallback_model_override))) {
    return { fallback_backend_override: undefined, fallback_model_override: undefined };
  }
  return {
    fallback_backend_override: body.fallback_backend_override ?? task.fallback_backend_override ?? undefined,
    fallback_model_override: body.fallback_model_override ?? task.fallback_model_override ?? undefined,
  };
}

/** The agent's working directory, `null` when it has none or cannot be read. */
export function agentCwd(agentName: string): string | null {
  try { return loadConfig(agentName).cwd ?? null; } catch { return null; }
}

/**
 * The LLM a task inherits from the mission that creates it, when that mission
 * does not run on Claude and nothing else decides the task's LLM (TIM-0082).
 *
 * A pilot on GPT that leaves `backend_override` / `model_override` empty used
 * to see its tasks fall to the Claude default of the role's agent — "prepared
 * with GPT, executed with Opus". A stored override is frozen and beats the
 * series roles and `roles.json`, so it is only laid down where none of them has
 * a say: no series role for this type, no `roles.json` backend, and no agent
 * that pins its own backend (an agent the pilot named, or that holds the role).
 */
function pilotLlmDefault(
  body: TaskCreateBody,
  type: TaskType | undefined,
  creatorMission: string | null,
  creatorAgent: string | null,
): { backend: string; model: string | null } | null {
  if (!creatorMission) return null;
  const llm = llmOfMission(creatorMission);
  // The template provider, account instances included: its default is already the status quo.
  if (!llm || isTemplateBackend(llm.backend)) return null;
  const taskType = type ?? 'chore';
  const seriesId = dbApi.seriesIdForMission(creatorMission) ?? creatorMission;
  const planGroup = parsePlanGroup(body.plan_group);
  if (seriesLlmChoice(seriesId, taskType, planGroup.ok ? planGroup.value : null)) return null;

  let named: AgentConfig = {};
  try { named = loadConfig(body.agent_name ?? ''); } catch { /* unknown agent */ }
  const slug = body.project || taskProjectSlug({}, named);
  let executor = body.agent_name ?? '';
  if (slug) {
    let spec: RoleSpec | undefined;
    try { spec = readRoles(slug.toLowerCase())[taskType as TaskRole]; } catch { /* no roles.json */ }
    if (spec?.backend) return null;
    const preview = previewRoleAgent(slug, roleForTaskType(taskType), spec, {
      named: body.agent_name,
      avoid: [creatorAgent],
      orchestratorRuns: body.strict_agent === true,
    });
    if (preview) executor = preview.agent;
  }
  try { if (executor && loadConfig(executor).backend) return null; } catch { /* seeded later */ }
  return llm;
}

/**
 * The mission whose LLM a task may inherit, or null.
 *
 * A mission-bound api-token is the identity the daemon issued: its own mission
 * is the pilot, whatever `X-TIMON-Mission` or `creator_mission_id` claim — a
 * visible mission id is not proof of who is calling (same rule as
 * `delegatingAgent`). Without such a token only an unrestricted caller (the
 * operator's daemon-token, an open first-run install) may name one: a
 * restricted human session has no mission behind it, so inherits nothing.
 */
function pilotMissionOf(
  req: express.Request,
  claimed: string | null,
  claimedAgent: string | null,
): { id: string; agent: string } | null {
  const auth = req.auth;
  if (auth?.kind === 'api-token' && auth.missionId) {
    // Through the viewer's scope like every owned read: the token's own mission
    // is always inside it (the token acts as the mission's owner).
    const own = scopedDb(viewerFromRequest(req)).getMission(auth.missionId);
    return own ? { id: own.id, agent: own.agent_name } : null;
  }
  if (isPrivilegedCaller(req) && claimed && claimedAgent) return { id: claimed, agent: claimedAgent };
  return null;
}

/**
 * Creation of a task — the path taken by `POST /api/tasks` and by the promotion
 * of an idea from the notebook (`POST /api/project-todo/:id/promote`). Extracted verbatim from the
 * handler: same validations, same codes, same messages. Two entrances,
 * a single exit — otherwise the promotion would replay in its own way the
 * dozen guards set here (pipeline, backend, project, `scheduled_at`, git base).
 */
export function createTaskFromBody(
  req: express.Request,
  body: TaskCreateBody,
  // In-process callers only, never the wire: a workflow's Pipeline block
  // follows its chain itself, so nothing of it goes up to a pilot.
  opts: { silentReturn?: boolean } = {},
): { status: number; json: Record<string, unknown> } {
  if (!body.title || !body.agent_name) {
    return { status: 400, json: { ...apiError('task_fields_required', 'title and agent_name required') } };
  }
  // Delegation list: assigning work to another agent is delegating. Checked
  // first so a refused caller learns nothing from the other validations.
  const refusal = delegationRefusal(req, body.agent_name);
  if (refusal) {
    return { status: 403, json: { ...apiError('orchestration_denied', `task refused: ${refusal}`, { detail: refusal }) } };
  }
  // No pipeline named: the project's default, when it fits this task.
  const projectDefault = projectDefaultForTask(req, body, body.agent_name);
  if (projectDefault) body.pipeline = projectDefault;
  // The same list for every agent the chosen pipeline's steps name.
  const runnerRefusal = pipelineRunnersDenied(req, body.pipeline);
  if (runnerRefusal) {
    return { status: 403, json: { ...apiError('orchestration_denied', `task refused: ${runnerRefusal}`, { detail: runnerRefusal }) } };
  }
  const overrideRefusal = taskOverrideDenied(req, body, body.agent_name);
  if (overrideRefusal) {
    // `taskOverrideDenied` audited the refusal already (`task.override_denied`).
    return { status: 403, json: { ...forbiddenBody(req, { kind: 'override', reason: overrideRefusal }) } };
  }
  // Strict validation: an unknown value would silently disable
  // the review if it were let through. Reject instead of guessing.
  const fieldRefusal = taskPipelineRefusal(body.pipeline, viewerFromRequest(req)) ?? backendRefusal(body) ?? projectRefusal(body.project, viewerFromRequest(req))
    ?? planGroupRefusal(body.plan_group);
  if (fieldRefusal) return { status: 400, json: { ...apiError('task_field_invalid', fieldRefusal, { detail: fieldRefusal }) } };
  // A card is work the dispatcher starts: `launch` on the project it names AND
  // on its agent's, where the work runs.
  const roleRefusal = taskLaunchRefusal(req, body.project, body.agent_name);
  if (roleRefusal) return { status: roleRefusal.status, json: { ...roleRefusal.json } };
  // Choosing a Kanban pipeline selects the backends its steps name: judged
  // like this task's own overrides, against the creator (the dispatcher
  // judges the copy it freezes again, against the task's owner).
  const pipelineLlm = pipelineSelectionDenied(req, body.pipeline);
  if (pipelineLlm) return { status: 403, json: { ...forbiddenBody(req, { kind: 'override', reason: pipelineLlm }) } };
  // A pipeline a step of which no agent of the task's project can run.
  const availability = pipelineAvailability(req, body);
  if (availability.refusal) {
    const detail = `the chosen Kanban pipeline is ${availability.refusal}`;
    return { status: 400, json: { ...apiError('kanban_pipeline_unavailable', detail, { detail }) } };
  }
  const planGroup = parsePlanGroup(body.plan_group);
  // Same discipline: a `scheduled_at` as an ISO string was stored as is,
  // then compared numerically at dispatch → the task never left (or
  // left right away). No error anywhere. Reject.
  const sched = validateScheduledAt(body.scheduled_at);
  if (!sched.ok) {
    return { status: 400, json: { ...apiError('scheduled_at_invalid', sched.error, { detail: sched.error }) } };
  }
  const schedWarning = checkScheduledAtPlausibility(sched.value, Date.now());
  if (schedWarning) console.warn(`[tasks] ${schedWarning}`);
  let type: TaskType | undefined;
  if (body.type !== undefined) {
    if (!isTaskType(body.type)) {
      return { status: 400, json: { ...apiError('task_type_invalid', `invalid type "${body.type}"`, { type: String(body.type) }) } };
    }
    type = body.type;
  }
  // The root task of a Kanban pipeline follows its entry step: a chore when
  // that step touches no repository or is a person's, a code task otherwise.
  // Left out, the type is the entry step's; given, it must be.
  const rootType = pipelineRootType(req, body.pipeline);
  if (rootType && type === undefined) type = rootType;
  else if (rootType && (type === 'code' || type === 'chore') && type !== rootType) {
    const detail = `the chosen Kanban pipeline starts with a step whose root task is a ${rootType} task: create the task with type ${rootType}`;
    return { status: 400, json: { ...apiError('task_field_invalid', detail, { detail }) } };
  }
  const landing = landingRefusal(body.landing, type);
  if (landing) return { status: 400, json: { ...apiError('task_field_invalid', landing, { detail: landing }) } };
  // Refused here rather than BLOCKED at dispatch: the caller learns at once
  // that this host cannot run it (TODO #275).
  const cwd = agentCwd(body.agent_name);
  if (type === 'code' || type === 'merge') {
    const detail = taskWorkspaceRefusal({ project: body.project ?? null, agent_name: body.agent_name }, cwd);
    if (detail) return { status: 400, json: { ...apiError('task_field_invalid', detail, { detail }) } };
  }
  const gitRefusal = gitTaskRefusal(type, { cwd });
  if (gitRefusal) return { status: 400, json: { ...apiError('git_missing', gitRefusal) } };
  // The base becomes an argument of `git worktree add`: a leading `-` would be
  // read as a flag there. The dubious shape is refused here rather than
  // discovered at dispatch, as for an unknown pipeline or project. A
  // well-formed but non-existent reference, on the other hand, will fail loudly at
  // dispatch — the right place for that, the branch may be born in the meantime.
  let base: string | null = null;
  if (body.base != null && body.base !== '') {
    base = String(body.base).trim();
    if (!isPlausibleGitRef(base)) {
      return { status: 400, json: { ...apiError('task_base_invalid', `base "${body.base}" is not a plausible git ref`, { base }) } };
    }
  }
  // Checked before the task exists: a refused link must not leave a task behind.
  const todo = parseTodoLink(req, body.todo_id);
  if (!todo.ok) return { status: todo.status, json: { ...todo.body } };
  // Calling mission: the header is authoritative (it comes from the agent process), the body
  // is only a fallback. Only a mission that REALLY exists is kept — a ghost
  // id would attach the series to an unreachable pilot.
  const claimedMission = req.header('X-TIMON-Mission') ?? body.creator_mission_id ?? null;
  const claimed = claimedMission ? scopedDb(viewerFromRequest(req)).getMission(claimedMission) : undefined;
  // What is STORED is the authenticated pilot, never the claim: the dispatcher
  // and the verification loop read `creator_mission_id` back to seed agents on
  // the pilot's backend, so a visible mission id named by a restricted caller
  // would seed on someone else's backend (TIM-0082). Lineage keeps working for
  // every agent — its token IS its mission; a restricted session has none.
  const pilot = pilotMissionOf(req, claimed ? claimedMission : null, claimed?.agent_name ?? null);
  const creatorMission = pilot?.id ?? null;
  const scope = scopedDb(viewerFromRequest(req));
  if (base) {
    const detail = taskIntegrationBaseRefusal({
      title: body.title, deps: body.deps,
      project: body.project ?? null, agent_name: body.agent_name, landing: body.landing,
      series_id: resolveSeriesId('current', creatorMission ?? undefined),
    }, base, scope.getTask);
    if (detail) return { status: 400, json: { ...apiError('task_field_invalid', detail, { detail }) } };
  }
  let pilotLlm = !body.backend_override && !body.model_override && pilot
    ? pilotLlmDefault(body, type, pilot.id, pilot.agent)
    : null;
  // An inherited value is a selection like any other: the override gate ran on
  // the request, which carried none, so it is judged here against the caller's
  // own authority. Refused = nothing is inherited, the task falls back on the
  // role's agent as before (never a 403: the caller asked for nothing).
  if (pilotLlm && !isPrivilegedCaller(req)) {
    let target: AgentConfig | null = null;
    try { target = loadConfig(body.agent_name); } catch { /* unknown agent: judged bare */ }
    const inherited = { backend_override: pilotLlm.backend, model_override: pilotLlm.model };
    if (taskOverrideRefusal(inherited, target, overrideAuthority(req))) pilotLlm = null;
  }
  const id = crypto.randomUUID();
  scope.createTask(id, body.title, body.agent_name, {
    description: body.description,
    priority: body.priority,
    deps: body.deps,
    scheduledAt: sched.value ?? undefined,
    extraSkills: body.extra_skills,
    extraMcpServers: body.extra_mcp_servers,
    extraAllowedTools: body.extra_allowed_tools,
    type,
    backendOverride: body.backend_override || pilotLlm?.backend || null,
    modelOverride: body.model_override || pilotLlm?.model || null,
    fallbackBackendOverride: body.fallback_backend_override ?? null,
    fallbackModelOverride: body.fallback_model_override ?? null,
    reasoningEffort: body.reasoning_effort ?? null,
    permissionModeOverride: body.permission_mode_override ?? null,
    preamble: preambleToStore(body.preamble),
    groupId: body.group_id ?? null,
    planGroup: planGroup.ok ? planGroup.value : null,
    // Lineage: the calling mission is the pilot of the work. The header is
    // set by the `timon` CLI AND by the MCP on ALL their calls; it was
    // simply never read here, so that `creator_mission_id` stayed null
    // for every task created by an agent. Consequence observed on 2026-08-20:
    // the dispatcher fell back on "the most recent orchestrator mission"
    // and the task returns scattered across new missions, each
    // without the plan. This line is what attaches a series to ONE pilot.
    creatorMissionId: creatorMission,
    pipeline: body.pipeline ?? null,
    project: body.project || availability.project || null,
    baseBranch: base,
    traceId: typeof body.trace_id === 'string' ? body.trace_id : null,
    landing: body.landing || null,
    silentReturn: opts.silentReturn === true,
    strictAgent: body.strict_agent === true,
  });
  if (todo.value) dbApi.setTaskTodoId(id, todo.value);
  const created = scope.getTask(id);
  const warnings = [schedWarning, created ? reroutingWarning(created) : null].filter((w): w is string => !!w);
  // `warnings` only if there are any: a client that ignores it keeps exactly
  // the previous contract.
  return {
    status: 201,
    json: {
      task: created,
      ...(warnings.length ? { warnings } : {}),
    },
  };
}

/**
 * Said to whoever creates a task its named agent will not run (#1109): the
 * task is kept as asked, the dispatcher hands it to the role's agent. Without
 * it a pilot believes its own choice of agent, and of model, holds.
 */
export function reroutingWarning(task: TaskRow): string | null {
  let routing: TaskRouting;
  try { routing = previewTaskRouting(task); } catch { return null; }
  if (routing.unroutable) return `task ${task.id.slice(0, 8)} will be blocked at dispatch: ${routing.unroutable}`;
  if (routing.agent === task.agent_name) return null;
  return `task ${task.id.slice(0, 8)} will be run by ${routing.agent}, not ${task.agent_name}: ` +
    `${describeRouting(task.agent_name, routing)} (backend and model follow ${routing.agent})`;
}
