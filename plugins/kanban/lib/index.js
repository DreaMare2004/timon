var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/timon.ts
function useTimon(api) {
  timon = api;
}
var timon;
var init_timon = __esm({
  "src/timon.ts"() {
    "use strict";
  }
});

// src/approval-routes.ts
function person(req, res, what = "an approval is decided") {
  const auth = timon.identity.requireAuth(req, res);
  if (!auth) return null;
  if (!timon.identity.isSessionAuth(auth) || !auth.user) {
    res.status(403).json(timon.kit.apiError("person_required", `${what} by a person signed in to the app, never by an agent or a token`));
    return null;
  }
  return auth;
}
function mayResolve(user, root) {
  if (!root) return false;
  return user.isSuperadmin || root.owner_user_id != null && root.owner_user_id === user.id;
}
function pendingApprovalsByTask() {
  return new Map(timon.kanban.db.listPendingChainApprovals().map((row) => [row.task_id, row]));
}
function approvalView(req, row) {
  const root = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(row.root_task_id);
  const ownerId = root?.owner_user_id ?? null;
  const auth = req.auth;
  const viewer = timon.identity.isSessionAuth(auth) && auth.user ? { id: auth.user.id, isSuperadmin: auth.isSuperadmin } : null;
  return {
    id: row.id,
    step_id: row.step_id,
    iteration: row.iteration,
    status: row.status,
    kind: row.kind === "publish" ? "publish" : "step",
    requested_at: row.requested_at,
    owner_user_id: ownerId,
    owner_name: ownerId ? timon.kanban.db.getUserById(ownerId)?.name ?? null : null,
    can_resolve: !!viewer && mayResolve(viewer, root),
    root_title: root?.title ?? null
  };
}
function approvalDetail(req, taskId) {
  const row = timon.kanban.db.chainApprovalOfTask(taskId) ?? timon.kanban.db.publicationApprovalOfTask(taskId);
  if (!row || row.status !== "pending") return {};
  const output = timon.kanban.db.getTaskStepOutput(taskId)?.output;
  return { awaiting_approval: approvalView(req, row), ...output ? { step_output: output } : {} };
}
function listed(scope, row) {
  const task = scope.getTask(row.task_id);
  const root = scope.getTask(row.root_task_id);
  return {
    id: row.id,
    task_id: row.task_id,
    root_task_id: row.root_task_id,
    step_id: row.step_id,
    iteration: row.iteration,
    status: row.status,
    kind: row.kind === "publish" ? "publish" : "step",
    requested_at: row.requested_at,
    task_title: task?.title ?? null,
    root_title: root?.title ?? null
  };
}
async function decide(req, res, decision) {
  const auth = person(req, res);
  if (!auth) return;
  const params = Params.safeParse(req.params);
  const row = params.success ? timon.kanban.db.getChainApproval(params.data.id) : void 0;
  if (!row || !mayResolve({ id: auth.user.id, isSuperadmin: auth.isSuperadmin }, timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(row.root_task_id))) {
    res.status(404).json(timon.kit.apiError("not_found", "no such approval"));
    return;
  }
  const body = (decision === "approved" ? ApproveBody : RequestChangesBody).safeParse(req.body ?? {});
  if (!body.success) {
    const detail = body.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    res.status(400).json(timon.kit.apiError("approval_body_invalid", detail, { detail }));
    return;
  }
  if (row.status !== "pending" || !timon.kanban.recordApprovalDecision(row, decision, auth.user.id, body.data.comment || null)) {
    res.status(409).json(timon.kit.apiError("approval_resolved", "this approval was already decided"));
    return;
  }
  try {
    await timon.kanban.runTaskChain(row.task_id);
  } catch (err) {
    console.error(`[approval] chain after ${row.id} failed: ${err.message}`);
  }
  const after = timon.kanban.db.getChainApproval(row.id) ?? row;
  res.json({ approval: approvalView(req, after) });
}
function registerApprovalRoutes(app) {
  app.get("/api/kanban/approvals", (req, res) => {
    const auth = person(req, res);
    if (!auth) return;
    const user = { id: auth.user.id, isSuperadmin: auth.isSuperadmin };
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const approvals = timon.kanban.db.listPendingChainApprovals().filter((row) => mayResolve(user, scope.getTask(row.root_task_id))).map((row) => listed(scope, row));
    res.json({ approvals });
  });
  app.post("/api/kanban/approvals/:id/approve", (req, res) => {
    void decide(req, res, "approved");
  });
  app.post("/api/kanban/approvals/:id/request-changes", (req, res) => {
    void decide(req, res, "changes_requested");
  });
}
var z, Params, ApproveBody, RequestChangesBody;
var init_approval_routes = __esm({
  "src/approval-routes.ts"() {
    "use strict";
    init_timon();
    ({ z } = timon.kit);
    Params = z.object({ id: z.uuid() });
    ApproveBody = z.strictObject({
      comment: z.string().trim().max(timon.kanban.APPROVAL_COMMENT_MAX).optional()
    });
    RequestChangesBody = z.strictObject({
      comment: z.string().trim().min(1, "say what to change").max(timon.kanban.APPROVAL_COMMENT_MAX)
    });
  }
});

// src/human-step-routes.ts
function pendingHumanStepsByTask() {
  return new Map(timon.kanban.db.listPendingHumanSteps().map((row) => [row.task_id, row]));
}
function awaitingPersonView(req, row) {
  const auth = req.auth;
  const viewer = timon.identity.isSessionAuth(auth) && auth.user ? { id: auth.user.id, isSuperadmin: auth.isSuperadmin } : null;
  return {
    id: row.id,
    step_id: row.step_id,
    deadline_at: row.deadline_at,
    can_answer: !!viewer && timon.kanban.mayCloseHumanStep(viewer, row),
    root_title: timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(row.root_task_id)?.title ?? null
  };
}
function personDetail(req, taskId) {
  const row = timon.kanban.db.humanStepOfTask(taskId);
  return row && row.status === "pending" ? { awaiting_person: awaitingPersonView(req, row) } : {};
}
function previousWork(req, row) {
  const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
  const view3 = (task) => task?.done_comment ? { task_id: scope.getTask(task.id) ? task.id : null, comment: task.done_comment } : null;
  const work = timon.kanban.workBeforeHumanStep(row);
  return { code: view3(work.code), review: view3(work.review) };
}
function stepFor(req, res, auth) {
  const params = Params2.safeParse(req.params);
  const row = params.success ? timon.kanban.db.getHumanStep(params.data.id) : void 0;
  if (!row || !timon.kanban.mayCloseHumanStep({ id: auth.user.id, isSuperadmin: auth.isSuperadmin }, row)) {
    res.status(404).json(timon.kit.apiError("not_found", "no such step"));
    return null;
  }
  return row;
}
function registerHumanStepRoutes(app) {
  app.get("/api/kanban/human-steps", (req, res) => {
    const auth = person(req, res, WHAT);
    if (!auth) return;
    const user = { id: auth.user.id, isSuperadmin: auth.isSuperadmin };
    const steps = timon.kanban.db.listPendingHumanSteps().filter((row) => timon.kanban.mayCloseHumanStep(user, row)).map((row) => timon.kanban.humanStepView(row)).filter((view3) => view3 !== null);
    res.json({ steps });
  });
  app.get("/api/kanban/human-steps/:id", (req, res) => {
    const auth = person(req, res, WHAT);
    if (!auth) return;
    const row = stepFor(req, res, auth);
    if (!row) return;
    const view3 = timon.kanban.humanStepView(row);
    if (!view3) {
      res.status(404).json(timon.kit.apiError("not_found", "no such step"));
      return;
    }
    res.json({ step: { ...view3, previous: previousWork(req, row) } });
  });
  app.post("/api/kanban/human-steps/:id/close", (req, res) => {
    const auth = person(req, res, WHAT);
    if (!auth) return;
    const row = stepFor(req, res, auth);
    if (!row) return;
    const body = CloseBody.safeParse(req.body ?? {});
    if (!body.success) {
      const detail = body.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
      res.status(400).json(timon.kit.apiError("human_step_body_invalid", detail, { detail }));
      return;
    }
    const closed = timon.kanban.closeHumanStepWith(row, auth.user.id, body.data.output);
    if (!closed.ok && closed.reason === "invalid") {
      const detail = timon.kanban.describeStepOutputIssues(closed.issues);
      res.status(400).json({ ...timon.kit.apiError("human_step_output_invalid", `the form does not meet the step's contract: ${detail}`, { detail }), issues: closed.issues });
      return;
    }
    if (!closed.ok) {
      res.status(409).json(timon.kit.apiError("human_step_closed", "this step no longer waits: it was closed, its deadline passed, or its task was moved"));
      return;
    }
    const after = timon.kanban.db.getHumanStep(row.id) ?? row;
    res.json({ step: timon.kanban.humanStepView(after) });
  });
}
var z2, Params2, CloseBody, WHAT;
var init_human_step_routes = __esm({
  "src/human-step-routes.ts"() {
    "use strict";
    init_approval_routes();
    init_timon();
    ({ z: z2 } = timon.kit);
    Params2 = z2.object({ id: z2.uuid() });
    CloseBody = z2.strictObject({
      /** What the person hands over: checked against the step's contract next. */
      output: z2.record(z2.string(), z2.unknown()).optional()
    });
    WHAT = "a person's step is closed";
  }
});

// src/pipeline-body.ts
function parsePipelineCreateBody(raw) {
  return timon.kanban.parseStrictBody(PipelineCreateSchema, Object.keys(PIPELINE_FIELDS), raw);
}
function parsePipelineUpdateBody(raw) {
  return timon.kanban.parseStrictBody(PipelineUpdateSchema, Object.keys(PIPELINE_FIELDS), raw);
}
function parsePipelineRunBody(raw) {
  return timon.kanban.parseStrictBody(PipelineRunSchema, Object.keys(PIPELINE_RUN_FIELDS), raw);
}
var z3, names, PIPELINE_STEP_FIELDS, PipelineDefinitionSchema, PIPELINE_FIELDS, PipelineCreateSchema, PipelineUpdateSchema, PIPELINE_RUN_FIELDS, PipelineRunSchema;
var init_pipeline_body = __esm({
  "src/pipeline-body.ts"() {
    "use strict";
    init_timon();
    ({ z: z3 } = timon.kit);
    names = z3.array(z3.string().max(512)).max(256);
    PIPELINE_STEP_FIELDS = {
      id: z3.string().max(64),
      agent: z3.string().max(255),
      type: z3.string().max(64).optional(),
      prompt: z3.string(),
      deps_on: z3.array(z3.string().max(64)).max(256).optional(),
      priority: z3.number().int().optional(),
      extra_skills: names.optional(),
      extra_mcp_servers: names.optional(),
      extra_allowed_tools: names.optional(),
      model_override: z3.string().max(255).optional(),
      permission_mode_override: z3.string().max(255).optional()
    };
    PipelineDefinitionSchema = z3.object({
      steps: z3.array(z3.object(PIPELINE_STEP_FIELDS).strict()).max(256)
    }).strict();
    PIPELINE_FIELDS = {
      name: z3.string().min(1).max(255),
      description: z3.string().max(4e3).nullable().optional(),
      definition: PipelineDefinitionSchema
    };
    PipelineCreateSchema = z3.object(PIPELINE_FIELDS).strict();
    PipelineUpdateSchema = z3.object(PIPELINE_FIELDS).partial().strict();
    PIPELINE_RUN_FIELDS = { input: z3.record(z3.string(), z3.unknown()).optional() };
    PipelineRunSchema = z3.object(PIPELINE_RUN_FIELDS).strict();
  }
});

// src/routes.ts
function resolveSeriesParam(req) {
  return timon.kanban.resolveSeriesId(String(req.params.id ?? ""), req.header("X-TIMON-Mission") ?? void 0);
}
function preview(text, max) {
  if (text == null || text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
function boardStatusRow(task) {
  return BOARD_STATUSES.includes(task.status) ? task : { ...task, status: "DONE" };
}
function readablePendingPermissions(tasks, scope) {
  const summaries = timon.kanban.pendingPermissionSummaries();
  if (summaries.size === 0) return summaries;
  const waiting = tasks.filter((t) => t.status === "IN_PROGRESS" && t.mission_id && summaries.has(t.mission_id)).map((t) => t.mission_id);
  const readable2 = scope.readableMissionIds(waiting);
  const out = /* @__PURE__ */ new Map();
  for (const id of readable2) out.set(id, summaries.get(id));
  return out;
}
function withPendingPermission(task, readable2) {
  if (task.status !== "IN_PROGRESS") return {};
  return { pending_permission: task.mission_id && readable2.get(task.mission_id) || null };
}
function withDispatchWait(task, now = Date.now()) {
  const wait = timon.kanban.dispatchWaitOf(task, now);
  return wait ? { dispatch_wait: wait } : {};
}
function boardTaskRow(task) {
  return {
    ...task,
    description: preview(task.description, TASK_PREVIEW_CHARS.description),
    done_comment: preview(task.done_comment, TASK_PREVIEW_CHARS.done_comment)
  };
}
function missionRunner(task, mission) {
  if (!mission || mission.agent_name === task.agent_name) return null;
  let meta = {};
  try {
    const parsed = mission.source_meta ? JSON.parse(mission.source_meta) : null;
    if (parsed && typeof parsed === "object") meta = parsed;
  } catch {
  }
  const text = (v) => typeof v === "string" && v ? v : null;
  return { agent: mission.agent_name, source: text(meta.routing), reason: text(meta.routing_reason) };
}
function taskExecution(task, cache, lookup = timon.kanban.db.getMissionRunner) {
  const mission = task.mission_id && task.status !== "PENDING" ? lookup(task.mission_id) : void 0;
  if (mission) return { ...timon.kanban.missionLlm(mission, cache), runner: missionRunner(task, mission) };
  const key = `${task.agent_name}\0${task.type}\0${task.project ?? ""}\0${task.creator_mission_id ?? ""}\0${task.routine_id ?? ""}\0${task.strict_agent}`;
  let routing = cache?.routing?.get(key);
  if (!routing) {
    routing = timon.kanban.previewTaskRouting(task);
    cache?.routing?.set(key, routing);
  }
  const rerouted = routing.agent !== task.agent_name;
  return {
    ...timon.kanban.resolveTaskLlm(task, cache, routing.agent),
    runner: rerouted ? { agent: routing.agent, source: routing.source, reason: routing.refusal ?? null, planned: true } : null
  };
}
function withDependents(rows, all) {
  const byTask = /* @__PURE__ */ new Map();
  const link = (target, from, kind) => {
    if (target === from) return;
    const links = byTask.get(target) ?? /* @__PURE__ */ new Map();
    if (links.get(from) !== "chain") links.set(from, kind);
    byTask.set(target, links);
  };
  for (const t of all) {
    let deps = [];
    try {
      deps = JSON.parse(t.deps ?? "[]");
    } catch {
    }
    if (Array.isArray(deps)) {
      for (const d of deps) if (typeof d === "string") link(d, t.id, "dep");
    }
    if (t.verification_root_id) link(t.verification_root_id, t.id, "chain");
  }
  return rows.map((row) => ({
    ...row,
    dependents: [...(byTask.get(row.id) ?? /* @__PURE__ */ new Map()).entries()].map(([id, kind]) => ({ id, kind }))
  }));
}
function deleteRefusal(outcome, requested, visible) {
  const result = outcome.result;
  const shown = outcome.blockers.filter((t) => visible(t.id));
  const hidden = outcome.blockers.length - shown.length;
  const kind = result === "chain" ? "chain" : "dep";
  let error = DELETE_REFUSALS[result];
  if (result === "worktree") error += ` Use timon worktree detach ${outcome.taskId}.`;
  if (outcome.taskId !== requested) error = `Chain task ${outcome.taskId}: ${error}`;
  if (shown.length > 0) {
    const ids = shown.slice(0, 10).map((t) => t.id).join(", ");
    error += ` Blocking tasks: ${ids}${shown.length > 10 ? `, +${shown.length - 10} more` : ""}.`;
  }
  if (hidden > 0) error += ` ${hidden} more blocking task(s) belong to another account.`;
  return {
    error,
    code: `task_${result}`,
    task_id: outcome.taskId,
    blockers: shown.map((t) => ({ id: t.id, title: t.title, status: t.status, kind })),
    hidden_blockers: hidden,
    ...result === "chain" ? { chain_size: outcome.chain.length } : {}
  };
}
function parseDoneLimit(raw) {
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}
function limitTaskList(tasks, limit) {
  if (tasks.length <= limit) return { tasks: [...tasks], total: tasks.length };
  const open = tasks.filter((t) => t.status !== "DONE");
  const done = tasks.filter((t) => t.status === "DONE").sort((a, b) => b.updated_at - a.updated_at);
  return { tasks: [...open, ...done].slice(0, limit), total: tasks.length };
}
function doneTaskFilter(agent, project, agentProjects = agentProjectMap, query2 = null) {
  const needle = query2?.trim().toLowerCase() || null;
  if (!agent && !project && !needle) return null;
  const byAgent = project ? agentProjects() : null;
  return (t) => {
    if (agent && t.agent_name !== agent) return false;
    if (project && (t.project || byAgent?.get(t.agent_name) || null) !== project) return false;
    if (needle && ![t.id, t.title, t.agent_name, preview(t.description, TASK_PREVIEW_CHARS.description)].some((v) => v?.toLowerCase().includes(needle))) return false;
    return true;
  };
}
function agentProjectMap() {
  return new Map(timon.kanban.listAgents().map((a) => [a.name, a.project ?? null]));
}
function seriesVisible(req, seriesId) {
  return timon.kanban.seriesVisibleTo(timon.identity.viewerFromRequest(req), seriesId);
}
function groupQuery(req) {
  const raw = req.query.group;
  if (raw === void 0) return void 0;
  return typeof raw === "string" ? raw : null;
}
function seriesForRolesRoute(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (!timon.kanban.SeriesParamSchema.safeParse(req.params).success) {
    res.status(400).json(timon.kit.apiError("series_invalid", "invalid series identifier"));
    return null;
  }
  const seriesId = resolveSeriesParam(req);
  if (!seriesId) {
    res.status(400).json(timon.kit.apiError("series_unresolved", "series unknown (X-TIMON-Mission header missing?)"));
    return null;
  }
  if (!seriesVisible(req, seriesId)) {
    res.status(404).json(timon.kit.apiError("series_not_found", "series not found"));
    return null;
  }
  return seriesId;
}
function seriesLlmDenied(req, res, seriesId, kind) {
  if (timon.kanban.isPrivilegedCaller(req)) return false;
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const refusal = timon.kanban.llmChoiceRefusal({ backend: body.backend, model: body.model }, timon.kanban.overrideAuthority(req), `series ${kind} rule`);
  if (!refusal) return false;
  timon.identity.rejectOverride(req, res, "series.override_denied", `series:${seriesId}`, refusal);
  return true;
}
function parseSummary(raw) {
  const parsed = SummarySchema.safeParse(raw);
  if (!parsed.success || !parsed.data) return void 0;
  const text = parsed.data.trim();
  if (!text) return void 0;
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX - 1).trimEnd()}…` : text;
}
function rejectCappedRequeue(req, res, task) {
  const hold = timon.kanban.chainCapHold(task);
  if (!hold) return false;
  timon.identity.auditRequest(req, "task.requeue_refused", task.id);
  const reason = hold.rootId === task.id ? hold.reason : `Chain root ${hold.rootId} reached the review cap: no round of this chain can be queued. ${hold.wayOut}`;
  res.status(409).json(timon.kit.apiError("verification_cap_held", `task refused: ${reason}`));
  return true;
}
function rejectUnprovenClose(res, task, sha) {
  const prRefusal = timon.kanban.pullRequestCloseRefusal(task);
  if (prRefusal) {
    res.status(409).json(timon.kit.apiError("pr_not_opened", prRefusal, { detail: prRefusal }));
    return true;
  }
  const mergeRefusal = timon.kanban.mergeCloseRefusal(task, sha);
  if (mergeRefusal) {
    res.status(409).json(timon.kit.apiError("merge_not_proven", mergeRefusal, { detail: mergeRefusal }));
    return true;
  }
  const codeRefusal = timon.kanban.codeCloseRefusal(task);
  if (codeRefusal) {
    res.status(409).json(timon.kit.apiError("branch_unreviewable", codeRefusal, { detail: codeRefusal }));
    return true;
  }
  return false;
}
function pipelineWideningDenied(req, definition) {
  for (const step of definition?.steps ?? []) {
    const target = (() => {
      try {
        return timon.kanban.loadConfig(step.agent);
      } catch {
        return null;
      }
    })();
    const refusal = timon.identity.spawnWideningDenied(req, step, target, step.agent);
    if (refusal) {
      timon.identity.auditRequest(req, "pipeline.override_denied", `agent:${step.agent} — ${refusal}`);
      return `step ${step.id}: ${refusal}`;
    }
  }
  return null;
}
function pipelineAccountOf(req) {
  if (req.auth?.user?.id) return req.auth.user.id;
  const viewer = timon.identity.viewerFromRequest(req);
  return viewer && !viewer.isSuperadmin ? viewer.id : void 0;
}
function rejectPipelineProjects(req, res, definition, action) {
  if (!definition || !Array.isArray(definition.steps)) return false;
  for (const slug of timon.kanban.pipelineProjects({ definition }).projects) {
    if (timon.kanban.rejectProjectRole(req, res, slug, action)) return true;
  }
  return false;
}
function visiblePipeline(req, id) {
  const p = timon.kanban.getPipeline(id);
  return p && timon.kanban.pipelineVisibleTo(p, timon.identity.viewerFromRequest(req)) ? p : null;
}
function rejectReadOnlyPipeline(req, res, p) {
  if (timon.kanban.pipelineWritableBy(p, timon.identity.viewerFromRequest(req))) return false;
  if (p.owner_user_id !== null && rejectPipelineProjects(req, res, p.definition, "edit")) return true;
  const message = p.owner_user_id === null ? "this is a shared system pipeline: only a superadmin can change or delete it" : "this pipeline belongs to another account: you may read it, not change or delete it";
  res.status(403).json(timon.kit.apiError("pipeline_read_only", message));
  return true;
}
function rejectPipelineRedefinition(req, res, existing, definition) {
  if (!definition) return false;
  if (rejectPipelineProjects(req, res, definition, "edit")) return true;
  const viewer = timon.identity.viewerFromRequest(req);
  if (!viewer || viewer.isSuperadmin || existing.owner_user_id === viewer.id) return false;
  const before = new Set(timon.kanban.pipelineProjects(existing).projects);
  const after = timon.kanban.pipelineProjects({ definition });
  if (!after.unscoped && after.projects.length > 0 && after.projects.every((slug) => before.has(slug))) return false;
  res.status(403).json(timon.identity.forbiddenBody(req, { kind: "project_role" }));
  return true;
}
async function markIntegrationMerged(req, res, task, sha, comment, deps) {
  if (task.status !== "BLOCKED" && task.status !== "DONE") {
    res.status(409).json(timon.kit.apiError("task_still_running", "The task is still running: wait for it to finish before marking it merged."));
    return;
  }
  const row = timon.forge.integrationOfTask(task);
  if (!row) {
    const branch = task.base_branch ?? "";
    res.status(409).json(timon.kit.apiError("integration_not_found", `Timon has no record of the integration branch ${branch}: dispatch the job first.`, { branch }));
    return;
  }
  if (row.state === "merged") {
    res.status(409).json(timon.kit.apiError("integration_already_landed", `${row.branch} has already landed.`, { branch: row.branch }));
    return;
  }
  const target = timon.forge.integrationTargetLabel(row);
  const found = timon.kanban.shaInBase(row.repo, target, sha);
  if (found === "not_contained") {
    res.status(409).json(timon.kit.apiError("sha_not_in_base", `Commit ${sha} is not in ${target} of this repository. Check the sha of the merge.`, { sha, base: target }));
    return;
  }
  await timon.forge.concludeMerged(row.id, sha, deps.notifyLanding);
  const note = found === "contained" ? `Marked as merged outside Timon: ${row.branch} landed as ${sha} (found in ${target}).` : `Marked as merged outside Timon: ${row.branch} landed as ${sha} (not found in the local ${target}: not verified, fetch to check).`;
  const trimmed = comment?.trim();
  const report = trimmed ? `${note}

${trimmed}` : note;
  const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
  if (task.status === "BLOCKED") {
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    task.merged_commit_sha = sha;
    timon.kanban.closeTask(scope.getTask, task, "DONE", { doneComment: report });
  } else {
    if (!task.merged_commit_sha) timon.kanban.db.setTaskMergedSha(task.id, sha);
    timon.kanban.db.appendTaskDoneComment(task.id, report);
    try {
      timon.kanban.applyTodoClosure(scope.getTask(task.id) ?? task);
    } catch (err) {
      console.error(`[kanban] TO DO closure failed for ${task.id}: ${err.message}`);
    }
  }
  timon.identity.auditRequest(req, "task.mark_merged", `${task.id} ${sha} ${row.branch}`);
  const landed = timon.kanban.db.getIntegrationById(row.id);
  res.json({
    task: scope.getTask(task.id),
    verified: found === "contained",
    integration: { id: row.id, branch: row.branch, state: landed?.state ?? row.state, merge_sha: landed?.merge_sha ?? sha }
  });
}
function registerRoutes(app, deps = {}) {
  timon.kanban.installTaskProjectResolver();
  app.use("/api/tasks", (req, _res, next) => timon.kanban.withTaskOrigin(timon.kanban.taskOriginFromRequest(req), next));
  app.use("/api/pipelines", (_req, res, next) => {
    res.setHeader("Deprecation", "true");
    res.setHeader("Link", `<${LEGACY_PIPELINES_SUCCESSOR_DOCS}>; rel="deprecation"; type="text/html"`);
    next();
  });
  app.get("/api/pipelines", (req, res) => {
    const viewer = timon.identity.viewerFromRequest(req);
    res.json({ pipelines: timon.kanban.listPipelines().filter((p) => timon.kanban.pipelineVisibleTo(p, viewer)) });
  });
  app.post("/api/pipelines", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = parsePipelineCreateBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("pipeline_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const body = parsed.value;
    const widening = pipelineWideningDenied(req, body.definition);
    if (widening) {
      res.status(403).json(timon.identity.forbiddenBody(req, { kind: "override", reason: widening }));
      return;
    }
    if (rejectPipelineProjects(req, res, body.definition, "edit")) return;
    try {
      const pipeline = timon.kanban.createPipeline({
        name: body.name,
        description: body.description ?? null,
        definition: body.definition,
        ownerUserId: pipelineAccountOf(req) ?? null
      });
      timon.kanban.emitAutomationEvent({ kind: "pipeline_created", pipeline, origin: timon.kanban.automationOriginOf(req) });
      res.status(201).json({ pipeline });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("pipeline_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/pipelines/:id", (req, res) => {
    const p = visiblePipeline(req, req.params.id);
    if (!p) {
      res.status(404).json(timon.kit.apiError("pipeline_not_found", "pipeline not found"));
      return;
    }
    res.json({ pipeline: p });
  });
  app.put("/api/pipelines/:id", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = parsePipelineUpdateBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("pipeline_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const existing = visiblePipeline(req, req.params.id);
    if (!existing) {
      res.status(404).json(timon.kit.apiError("pipeline_not_found", "pipeline not found"));
      return;
    }
    if (rejectReadOnlyPipeline(req, res, existing)) return;
    const { definition, ...rest } = parsed.value;
    const widening = pipelineWideningDenied(req, definition);
    if (widening) {
      res.status(403).json(timon.identity.forbiddenBody(req, { kind: "override", reason: widening }));
      return;
    }
    if (rejectPipelineRedefinition(req, res, existing, definition)) return;
    try {
      const updated = timon.kanban.updatePipeline(existing.id, { ...rest, ...definition ? { definition } : {} });
      timon.kanban.emitAutomationEvent({ kind: "pipeline_updated", pipeline: updated, origin: timon.kanban.automationOriginOf(req) });
      res.json({ pipeline: updated });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("pipeline_refused", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/pipelines/:id", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const existing = visiblePipeline(req, req.params.id);
    if (!existing) {
      res.status(404).json(timon.kit.apiError("pipeline_not_found", "pipeline not found"));
      return;
    }
    if (rejectReadOnlyPipeline(req, res, existing)) return;
    timon.kanban.deletePipeline(existing.id);
    timon.kanban.emitAutomationEvent({ kind: "pipeline_deleted", pipeline: existing, origin: timon.kanban.automationOriginOf(req) });
    res.json({ ok: true });
  });
  app.post("/api/pipelines/:id/run", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = parsePipelineRunBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("pipeline_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const target = visiblePipeline(req, req.params.id);
    if (!target) {
      res.status(404).json(timon.kit.apiError("pipeline_not_found", "pipeline not found"));
      return;
    }
    if (rejectPipelineProjects(req, res, target.definition, "launch")) return;
    for (const step of target.definition.steps) {
      const refusal = timon.identity.delegationRefusal(req, step.agent);
      if (refusal) {
        res.status(403).json(timon.kit.apiError("orchestration_denied", `pipeline run refused: step ${step.id}: ${refusal}`, { detail: `step ${step.id}: ${refusal}` }));
        return;
      }
    }
    for (const step of target.definition.steps) {
      const refusal = timon.kanban.taskOverrideDenied(req, { ...step }, step.agent);
      if (refusal) {
        res.status(403).json(timon.identity.forbiddenBody(req, { kind: "override", reason: `step ${step.id}: ${refusal}` }));
        return;
      }
    }
    const owner = pipelineAccountOf(req);
    try {
      const result = timon.kanban.runPipeline(target.id, parsed.value.input ?? {}, owner !== void 0 ? { ownerUserId: owner } : {});
      const pipeline = timon.kanban.getPipeline(target.id);
      if (pipeline) {
        timon.kanban.emitAutomationEvent({
          kind: "pipeline_run_started",
          pipeline,
          run: result,
          ownerUserId: owner ?? pipeline.owner_user_id,
          origin: timon.kanban.automationOriginOf(req)
        });
      }
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json(timon.kit.apiError("pipeline_run_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/pipelines/runs/:runId", (req, res) => {
    const run = timon.kanban.db.getPipelineRun(req.params.runId);
    const viewer = timon.identity.viewerFromRequest(req);
    const status = run && timon.kanban.pipelineRunVisibleTo(run, viewer) ? timon.kanban.getRunStatus(run.id, viewer) : null;
    if (!status) {
      res.status(404).json(timon.kit.apiError("pipeline_run_not_found", "run not found"));
      return;
    }
    res.json(status);
  });
  app.get("/api/tasks", (req, res) => {
    const status = typeof req.query.status === "string" ? timon.kanban.normalizeTaskStatusInput(req.query.status) : void 0;
    const full = req.query.full === "1" || req.query.full === "true";
    let view3 = null;
    if (req.query.view !== void 0) {
      const parsed = TaskListViewSchema.safeParse(req.query.view);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError("view_invalid", `view must be one of: ${TaskListViewSchema.options.join(", ")}`));
        return;
      }
      view3 = parsed.data;
    }
    let todoId = null;
    if (req.query.todo_id !== void 0) {
      const parsed = timon.kanban.TodoIdSchema.safeParse(Number(req.query.todo_id));
      if (typeof req.query.todo_id !== "string" || !parsed.success) {
        res.status(400).json(timon.kit.apiError("todo_id_invalid", "todo_id must be a positive integer"));
        return;
      }
      todoId = parsed.data;
    }
    let project = null;
    if (req.query.project !== void 0 && req.query.project !== "") {
      const parsed = ProjectSlugSchema.safeParse(req.query.project);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError("project_invalid", "project must be a project slug"));
        return;
      }
      project = parsed.data;
    }
    let limit = null;
    if (req.query.limit !== void 0 && req.query.limit !== "") {
      limit = parseDoneLimit(req.query.limit);
      if (limit === null) {
        res.status(400).json(timon.kit.apiError("limit_invalid", "limit must be a positive integer"));
        return;
      }
    }
    const doneLimit = parseDoneLimit(req.query.done_limit);
    const doneAgent = typeof req.query.done_agent === "string" && req.query.done_agent ? req.query.done_agent : null;
    let doneProject = null;
    if (req.query.done_project !== void 0 && req.query.done_project !== "") {
      const parsed = ProjectSlugSchema.safeParse(req.query.done_project);
      if (!parsed.success) {
        res.status(400).json(timon.kit.apiError("done_project_invalid", "done_project must be a project slug"));
        return;
      }
      doneProject = parsed.data;
    }
    const doneQuery = typeof req.query.done_q === "string" ? req.query.done_q.trim().slice(0, 200) : "";
    const viewer = timon.identity.viewerFromRequest(req);
    const scope = timon.kanban.scopedDb(viewer);
    const storedStatus = status;
    const byAgent = project !== null || doneProject !== null ? agentProjectMap() : null;
    const projectMatch = (slug) => ({
      slug,
      agents: [...byAgent ?? []].flatMap(([agent, p]) => p === slug ? [agent] : [])
    });
    const listScope = {
      viewer,
      ...storedStatus ? { status: storedStatus } : {},
      todoId,
      project: project === null ? null : projectMatch(project)
    };
    if (view3 === "deps") {
      const heads = timon.kanban.listScopedTaskHeads(listScope).map((h) => BOARD_STATUSES.includes(h.status) ? h : { ...h, status: "DONE" });
      res.json({ tasks: heads, view: "deps" });
      return;
    }
    const doneWindow = doneLimit === null || view3 === "queue" ? null : timon.kanban.listTaskWindow(listScope, doneLimit, {
      agent: doneAgent,
      project: doneProject === null ? null : projectMatch(doneProject),
      query: doneQuery ? doneTaskFilter(null, null, void 0, doneQuery) : null,
      descriptionChars: TASK_PREVIEW_CHARS.description
    });
    let tasks;
    let cut = null;
    if (doneWindow) {
      const windowed = doneWindow.tasks.map(boardStatusRow);
      cut = limit === null ? null : limitTaskList(windowed, limit);
      tasks = cut?.tasks ?? windowed;
    } else if (view3 === "queue") {
      tasks = timon.kanban.listQueuedTasks(listScope);
    } else if (limit !== null) {
      cut = timon.kanban.listTasksCut(listScope, limit);
      tasks = cut.tasks.map(boardStatusRow);
    } else {
      tasks = timon.kanban.listScopedTasks(listScope).map(boardStatusRow);
    }
    const cache = {
      cfg: /* @__PURE__ */ new Map(),
      roles: /* @__PURE__ */ new Map(),
      series: /* @__PURE__ */ new Map(),
      modelBackend: /* @__PURE__ */ new Map(),
      routing: /* @__PURE__ */ new Map()
    };
    const listChain = timon.kanban.db.verificationChainLookup();
    const attachmentCounts = timon.kanban.countTaskAttachments(tasks);
    const rows = withDependents(tasks, timon.kanban.listLinkRows(viewer, storedStatus, tasks.map((t) => t.id)));
    const pending = readablePendingPermissions(rows, scope);
    const approvals = pendingApprovalsByTask();
    const approvalOf = (id) => {
      const row = approvals.get(id);
      return row ? { awaiting_approval: approvalView(req, row) } : {};
    };
    const people = pendingHumanStepsByTask();
    const personOf = (id) => {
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
        ...runner ? { run_by: runner } : {},
        ...withPendingPermission(t, pending),
        ...withDispatchWait(t),
        // A user pipeline's merge may follow a doc step, which `listChain` does not walk through.
        ...timon.kanban.codeAwaitsMerge(
          t,
          (root) => timon.kanban.db.gateDefinitionOf(t).builtin ? listChain(root) : timon.kanban.db.listChainSteps(root),
          (dep) => timon.kanban.db.gateDefinitionOf(dep)
        ) ? { awaiting_merge: true } : {},
        ...approvalOf(t.id),
        ...personOf(t.id),
        // Only on a chain merged into an integration branch: 'integrated'
        // until that branch lands, then 'landed' (or 'closed').
        ...timon.forge.usesIntegrationBranch(t.integration_mode) ? { landing: timon.forge.chainLanding(t) } : {}
      };
    });
    res.json({
      tasks: withLlm,
      ...view3 === "queue" ? { view: view3 } : full ? {} : { view: "board" },
      ...doneWindow ? { done_total: doneWindow.doneTotal } : {},
      ...cut ? { total: cut.total, truncated: cut.tasks.length < cut.total } : {}
    });
  });
  app.post("/api/tasks", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = timon.kanban.parseTaskCreateBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const r = timon.kanban.createTaskFromBody(req, parsed.value);
    res.status(r.status).json(r.json);
  });
  app.get("/api/series/:id/fallbacks", (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    res.json({ series_id: seriesId, fallbacks: timon.kanban.listSeriesFallbackRules(seriesId) });
  });
  app.put("/api/series/:id/fallbacks", async (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId || seriesLlmDenied(req, res, seriesId, "fallback")) return;
    try {
      res.json(await timon.kanban.setSeriesFallbackRule(seriesId, req.body ?? {}));
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) {
        res.status(400).json(timon.kit.apiError("series_rule_refused", err.message, { detail: err.message }));
        return;
      }
      throw err;
    }
  });
  app.delete("/api/series/:id/fallbacks/:scope", (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    const group = groupQuery(req);
    if (group === null) {
      res.status(400).json(timon.kit.apiError("series_group_invalid", "group must be a single string"));
      return;
    }
    try {
      res.json({ series_id: seriesId, fallbacks: timon.kanban.clearSeriesFallbackRule(seriesId, req.params.scope, group) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) {
        res.status(400).json(timon.kit.apiError("series_rule_refused", err.message, { detail: err.message }));
        return;
      }
      throw err;
    }
  });
  app.get("/api/series/:id/roles", (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    res.json({ series_id: seriesId, roles: timon.kanban.listSeriesRoleChoices(seriesId) });
  });
  app.put("/api/series/:id/roles", (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId || seriesLlmDenied(req, res, seriesId, "role")) return;
    try {
      res.json({ series_id: seriesId, roles: timon.kanban.setSeriesRoleChoice(seriesId, req.body) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) {
        res.status(400).json(timon.kit.apiError("series_rule_refused", err.message, { detail: err.message }));
        return;
      }
      throw err;
    }
  });
  app.delete("/api/series/:id/roles/:scope", (req, res) => {
    const seriesId = seriesForRolesRoute(req, res);
    if (!seriesId) return;
    const group = groupQuery(req);
    if (group === null) {
      res.status(400).json(timon.kit.apiError("series_group_invalid", "group must be a single string"));
      return;
    }
    try {
      res.json({ series_id: seriesId, roles: timon.kanban.clearSeriesRoleChoice(seriesId, req.params.scope, group) });
    } catch (err) {
      if (err instanceof timon.kanban.SeriesServiceError) {
        res.status(400).json(timon.kit.apiError("series_rule_refused", err.message, { detail: err.message }));
        return;
      }
      throw err;
    }
  });
  app.post("/api/tasks/close", (req, res) => {
    const auth = timon.identity.requireAuth(req, res);
    if (!auth) return;
    const parsed = timon.kanban.parseTaskCloseBody(req.body);
    const explicitId = parsed.ok && typeof parsed.value.id === "string" ? parsed.value.id.trim() : "";
    const claimedMission = parsed.ok ? (typeof parsed.value.mission_id === "string" ? parsed.value.mission_id.trim() : "") || req.header("X-TIMON-Mission") || "" : "";
    const ownTaskId = parsed.ok ? timon.kanban.ownMissionTaskId(req) : null;
    const ownClose = ownTaskId !== null && (explicitId ? explicitId === ownTaskId : !claimedMission || claimedMission === auth.missionId);
    if (!ownClose && timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const outcome = body.outcome ?? "done";
    if (outcome !== "done" && outcome !== "failed") {
      res.status(400).json(timon.kit.apiError("task_outcome_invalid", `invalid outcome "${String(body.outcome)}" (expected: done | failed)`));
      return;
    }
    let taskId = explicitId;
    if (!taskId) {
      const missionId = claimedMission || (ownClose ? auth.missionId ?? "" : "");
      if (!missionId) {
        res.status(400).json(timon.kit.apiError("task_close_target_missing", "no task id, and no mission to resolve one from (X-TIMON-Mission absent)"));
        return;
      }
      const resolved = timon.kanban.db.getTaskByMission(missionId);
      if (!resolved) {
        res.status(404).json(timon.kit.apiError("mission_has_no_task", `no task attached to mission ${missionId}`));
        return;
      }
      taskId = resolved.id;
    }
    const task = scope.getTask(taskId);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    const approves = body.verdict !== void 0 && body.verdict !== null || body.merged_sha !== void 0;
    if (!ownClose && timon.kanban.rejectTaskProjectRole(req, res, task, approves ? "approve" : "edit")) return;
    if (outcome === "failed") {
      const reason = (typeof body.reason === "string" ? body.reason : typeof body.blocked_reason === "string" ? body.blocked_reason : "").trim();
      if (!reason) {
        res.status(400).json(timon.kit.apiError("task_reason_required", "reason is required to mark a task as failed"));
        return;
      }
      timon.kanban.closeTask(scope.getTask, task, "BLOCKED", { blockedReason: reason, byPerson: timon.identity.isPersonAuth(req.auth) });
      res.json({ task: scope.getTask(taskId) });
      return;
    }
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (!comment) {
      res.status(400).json(timon.kit.apiError("task_comment_required", "comment is required to mark a task as done"));
      return;
    }
    const step = timon.kanban.checkStepClose(req, task, {
      output: body.output,
      comment,
      verdict: typeof body.verdict === "string" ? body.verdict : null,
      mergedSha: typeof body.merged_sha === "string" ? body.merged_sha : task.merged_commit_sha
    });
    if (!step.ok) {
      res.status(step.error.status).json(timon.kanban.stepCloseErrorBody(step.error));
      return;
    }
    const accepted = step.accepted;
    let verdict = null;
    if (!accepted && body.verdict !== void 0 && body.verdict !== null) {
      if (body.verdict !== "pass" && body.verdict !== "changes_requested") {
        res.status(400).json(timon.kit.apiError("task_verdict_invalid", `invalid verdict "${String(body.verdict)}" (expected: pass | changes_requested)`));
        return;
      }
      verdict = body.verdict;
    }
    const mergedShaIn = accepted?.mergedSha && accepted.mergedSha !== task.merged_commit_sha ? accepted.mergedSha : body.merged_sha;
    if (mergedShaIn !== void 0) {
      if (typeof mergedShaIn !== "string" || !MERGED_SHA_RE.test(mergedShaIn)) {
        res.status(400).json(timon.kit.apiError("sha_invalid", "merged_sha must be 7-40 hex chars"));
        return;
      }
      const shaRefusal = timon.kanban.mergedShaRefusal(task, mergedShaIn);
      if (shaRefusal) {
        res.status(409).json(timon.kit.apiError("sha_not_in_base", shaRefusal, { sha: mergedShaIn, base: task.base_branch ?? "" }));
        return;
      }
    }
    const declaredSha = typeof mergedShaIn === "string" ? mergedShaIn : null;
    if (rejectUnprovenClose(res, task, timon.kanban.effectiveMergeSha(task, declaredSha, comment))) return;
    if (typeof mergedShaIn === "string") {
      timon.kanban.db.setTaskMergedSha(taskId, mergedShaIn);
      task.merged_commit_sha = mergedShaIn;
    }
    const doneComment = accepted ? timon.kanban.withVerdictLine(comment, accepted.verdict) : verdict && !/^verdict\s*[:=]/i.test(comment) ? `verdict: ${verdict}

${comment}` : comment;
    if (accepted) timon.kanban.db.setTaskStepOutput(taskId, accepted.stepId, accepted.output);
    timon.kanban.closeTask(scope.getTask, task, "DONE", { doneComment, summary: parseSummary(body.summary) });
    res.json({ task: scope.getTask(taskId) });
  });
  app.post("/api/tasks/:id/mark-merged", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = z4.object({ id: z4.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) {
      res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
      return;
    }
    const parsed = timon.kanban.parseMarkMergedBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const rawSha = parsed.value.sha;
    if (typeof rawSha !== "string" || !MERGED_SHA_RE.test(rawSha)) {
      res.status(400).json(timon.kit.apiError("sha_invalid", "sha must be a commit id (7 to 40 hex characters)."));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("task_not_found", "Task not found."));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (timon.kanban.rejectTaskProjectRole(req, res, task, "approve")) return;
    if (task.type !== "code" && task.type !== "merge") {
      res.status(400).json(timon.kit.apiError("task_not_mergeable", "Only a code or merge task can be marked merged."));
      return;
    }
    if (timon.forge.usesIntegrationBranch(task.integration_mode)) {
      try {
        await markIntegrationMerged(req, res, task, rawSha.toLowerCase(), parsed.value.comment, deps);
      } catch (err) {
        console.error(`[kanban] marking ${task.id} merged failed: ${err.message}`);
        if (!res.headersSent) res.status(500).json(timon.kit.apiError("task_mark_merged_failed", "The task could not be marked merged."));
      }
      return;
    }
    const doneUnmerged = task.status === "DONE" && !task.merged_commit_sha;
    if (task.status !== "BLOCKED" && !doneUnmerged) {
      res.status(409).json(task.status === "DONE" && task.merged_commit_sha ? timon.kit.apiError("task_already_merged", `The task is already merged (${task.merged_commit_sha}).`, { sha: task.merged_commit_sha }) : timon.kit.apiError("task_not_blocked", task.merged_commit_sha ? `The task is already merged (${task.merged_commit_sha}).` : "Only a blocked task, or a done one without a merge commit, can be marked merged."));
      return;
    }
    const sha = rawSha.toLowerCase();
    const found = timon.kanban.shaInBase(timon.kanban.taskRepo(task), task.base_branch, sha);
    if (found === "not_contained") {
      res.status(409).json(timon.kit.apiError("sha_not_in_base", `Commit ${sha} is not in ${task.base_branch} of this repository. Check the sha of the merge.`, { sha, base: task.base_branch ?? "" }));
      return;
    }
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    task.merged_commit_sha = sha;
    const note = found === "contained" ? `Marked as merged outside Timon: ${sha} (found in ${task.base_branch}).` : `Marked as merged outside Timon: ${sha} (not found in the local ${task.base_branch ?? "base"}: not verified, fetch to check).`;
    const comment = parsed.value.comment?.trim();
    const report = comment ? `${note}

${comment}` : note;
    if (doneUnmerged) {
      timon.kanban.db.appendTaskDoneComment(task.id, report);
      try {
        timon.kanban.applyTodoClosure(task);
      } catch (err) {
        console.error(`[kanban] TO DO closure failed for ${task.id}: ${err.message}`);
      }
    } else {
      timon.kanban.closeTask(scope.getTask, task, "DONE", { doneComment: report });
    }
    timon.identity.auditRequest(req, "task.mark_merged", `${task.id} ${sha}`);
    res.json({ task: scope.getTask(task.id), verified: found === "contained" });
  });
  app.post("/api/tasks/:id/attach-series", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = z4.object({ id: z4.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) {
      res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
      return;
    }
    const parsed = timon.kanban.parseAttachSeriesBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const named = parsed.value.series;
    if (!named || !timon.kanban.SeriesParamSchema.safeParse({ id: named }).success) {
      res.status(400).json(timon.kit.apiError("series_invalid", 'series must be a series id, a pilot mission id or "current".'));
      return;
    }
    const viewer = timon.identity.viewerFromRequest(req);
    const scope = timon.kanban.scopedDb(viewer);
    const task = scope.getTask(params.data.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("task_not_found", "Task not found."));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (timon.kanban.rejectTaskProjectRole(req, res, task, "edit")) return;
    const tokenMission = req.auth?.kind === "api-token" ? req.auth.missionId : void 0;
    const raw = named === "current" ? (tokenMission ?? req.header("X-TIMON-Mission") ?? "").trim() : named;
    if (!raw) {
      res.status(400).json(timon.kit.apiError("series_invalid", 'series "current" needs a mission: call from inside one, or name the series.'));
      return;
    }
    const notFound = () => res.status(404).json(timon.kit.apiError("series_not_found", `Series ${raw} not found: name a series id or the id of the mission piloting it.`));
    const known = timon.kanban.db.seriesIdForMission(raw);
    const seriesId = known ?? (scope.getMission(raw) ? raw : null);
    if (!seriesId || !seriesVisible(req, seriesId)) {
      notFound();
      return;
    }
    const pilotId = (known ? timon.kanban.db.seriesPilotMission(known) : null) ?? seriesId;
    const pilot = scope.getMission(pilotId);
    if (!pilot) {
      notFound();
      return;
    }
    if (pilot.task_id) {
      res.status(400).json(timon.kit.apiError("series_pilot_is_task", `Mission ${pilot.id} runs a task: a series is piloted by the mission that plans it.`));
      return;
    }
    const lineage = (timon.kanban.db.listTaskLineage(task.id) ?? []).filter((t) => scope.getTask(t.id));
    const ids = lineage.map((t) => t.id);
    timon.kanban.db.attachTasksToSeries(ids, seriesId, pilot.id);
    timon.identity.auditRequest(req, "task.attach_series", `${task.id} series:${seriesId} pilot:${pilot.id} tasks:${ids.length}`);
    res.json({ series_id: seriesId, pilot_mission_id: pilot.id, attached: ids, task: scope.getTask(task.id) });
  });
  app.post("/api/tasks/:id/retry", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = z4.object({ id: z4.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) {
      res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
      return;
    }
    const parsed = timon.kanban.parseTaskRetryBody(req.body ?? {});
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (task.status !== "BLOCKED") {
      res.status(409).json(timon.kit.apiError(
        "task_retry_not_blocked",
        `task refused: only a BLOCKED task can be retried, this one is ${task.status}`,
        { status: task.status }
      ));
      return;
    }
    if (body.backend_override === void 0 !== (body.model_override === void 0)) {
      const detail = "backend and model go together: pass both, or neither";
      res.status(400).json(timon.kit.apiError("task_field_invalid", detail, { detail }));
      return;
    }
    const backendError = timon.kanban.backendRefusal(body);
    if (backendError) {
      res.status(400).json(timon.kit.apiError("task_field_invalid", backendError, { detail: backendError }));
      return;
    }
    if (body.backend_override !== void 0) {
      const slugs = timon.kanban.backendCatalog().find((b) => b.id === body.backend_override)?.models.map((m) => m.slug) ?? [];
      if (slugs.length > 0 && !slugs.includes(body.model_override ?? "")) {
        const detail = `model "${body.model_override}" is not a model of backend "${body.backend_override}" (available: ${slugs.join(" | ")})`;
        res.status(400).json(timon.kit.apiError("task_field_invalid", detail, { detail }));
        return;
      }
    }
    const reassigned = body.agent_name !== void 0 && body.agent_name !== task.agent_name;
    if (reassigned) {
      const refusal = timon.identity.delegationRefusal(req, body.agent_name);
      if (refusal) {
        res.status(403).json(timon.kit.apiError("orchestration_denied", `task refused: ${refusal}`, { detail: refusal }));
        return;
      }
    }
    const agent = body.agent_name ?? task.agent_name;
    if (timon.kanban.rejectTaskProjectRole(req, res, task, "launch")) return;
    if (timon.kanban.rejectTaskLaunch(req, res, task.project, agent)) return;
    const overrideRefusal = timon.kanban.taskOverrideDenied(req, body, agent, reassigned ? task : null, task);
    if (overrideRefusal) {
      timon.identity.forbidden(req, res, { kind: "override", reason: overrideRefusal });
      return;
    }
    if (reassigned && (task.type === "code" || task.type === "merge")) {
      const detail = timon.kanban.taskWorkspaceRefusal({ project: task.project, agent_name: agent }, timon.kanban.agentCwd(agent));
      if (detail) {
        res.status(400).json(timon.kit.apiError("task_field_invalid", detail, { detail }));
        return;
      }
    }
    const retrier = timon.kanban.delegatingAgent(req);
    if (retrier !== null) {
      const refusal = timon.kanban.agentRequeueRefusal(task, reassigned || body.backend_override !== void 0);
      if (refusal) {
        timon.identity.auditRequest(req, "task.requeue_refused", task.id);
        res.status(409).json(timon.kit.apiError("crash_loop", refusal, { detail: refusal }));
        return;
      }
    }
    if (rejectCappedRequeue(req, res, task)) return;
    if (reassigned || body.backend_override !== void 0) {
      timon.kanban.db.updateTask(task.id, {
        agentName: body.agent_name,
        backendOverride: body.backend_override,
        modelOverride: body.model_override
      });
    }
    timon.kanban.db.updateTaskStatus(task.id, "PENDING");
    timon.kanban.db.recordManualRetry(task.id);
    if (retrier === null) timon.kanban.db.resetTaskRequeues(task.id);
    timon.identity.auditRequest(req, "task.retry", `${task.id}${reassigned ? ` agent:${agent}` : ""}${body.backend_override ? ` backend:${body.backend_override}` : ""}`);
    res.json({ task: scope.getTask(task.id) });
  });
  app.post("/api/tasks/:id/continue", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = z4.object({ id: z4.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) {
      res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
      return;
    }
    const parsed = timon.kanban.parseTaskContinueBody(req.body ?? {});
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(params.data.id);
    const root = task?.verification_root_id ? scope.getTask(task.verification_root_id) : task;
    if (!root) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, root)) return;
    if (timon.kanban.delegatingAgent(req) !== null) {
      timon.identity.auditRequest(req, "task.continue_refused", root.id);
      res.status(403).json(timon.kit.apiError(
        "task_continue_person_only",
        "task refused: only a person can continue a chain past its review limit"
      ));
      return;
    }
    if (timon.kanban.rejectTaskProjectRole(req, res, root, "launch")) return;
    if (timon.kanban.rejectTaskLaunch(req, res, root.project, root.agent_name)) return;
    const continued = timon.kanban.continueCappedChain(root.id);
    if (!continued.ok) {
      res.status(409).json(timon.kit.apiError("task_continue_refused", `task refused: ${continued.reason}`, { detail: continued.reason }));
      return;
    }
    timon.identity.auditRequest(req, "task.continue", `${root.id} round:${continued.iteration} repair:${continued.repairId}`);
    res.json({ task: scope.getTask(continued.repairId), root_task_id: root.id, review_task_id: continued.reviewId });
  });
  app.get("/api/tasks/:id", (req, res) => {
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    let task = scope.getTask(req.params.id);
    if (!task) {
      const matches = scope.findTasksByIdPrefix(req.params.id);
      if (matches.length > 1) {
        const detail = `several tasks have an id starting with ${req.params.id}, use the full id`;
        res.status(409).json(timon.kit.apiError("task_body_invalid", detail, { detail }));
        return;
      }
      task = matches[0];
    }
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    const { backend, model, runner } = taskExecution(task);
    const attachments = timon.kanban.taskAttachmentsWithInherited(task).map(timon.kanban.publicTaskAttachment);
    res.json({ task: {
      ...task,
      effective_backend: backend,
      effective_model: model,
      attachments,
      ...runner ? { run_by: runner } : {},
      ...withPendingPermission(task, readablePendingPermissions([task], scope)),
      ...approvalDetail(req, task.id),
      ...personDetail(req, task.id),
      ...withDispatchWait(task)
    } });
  });
  app.put("/api/tasks/:id", (req, res, next) => {
    if (!timon.identity.requireAuth(req, res)) return;
    const parsed = timon.kanban.parseTaskUpdateBody(req.body);
    const ownClose = parsed.ok && timon.kanban.isClosingOnly(parsed.value) && timon.kanban.isOwnMissionTask(req, req.params.id);
    if (!ownClose && timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const body = parsed.value;
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    if (body.backend_override === "") body.backend_override = null;
    if (body.model_override === "") body.model_override = null;
    if (typeof body.agent_name === "string" && body.agent_name !== task.agent_name) {
      const refusal = timon.identity.delegationRefusal(req, body.agent_name);
      if (refusal) {
        res.status(403).json(timon.kit.apiError("orchestration_denied", `task refused: ${refusal}`, { detail: refusal }));
        return;
      }
    }
    const reassigned = typeof body.agent_name === "string" && body.agent_name !== task.agent_name;
    const overrideRefusal = timon.kanban.taskOverrideDenied(req, body, body.agent_name ?? task.agent_name, reassigned ? task : null, task);
    if (overrideRefusal) {
      timon.identity.forbidden(req, res, { kind: "override", reason: overrideRefusal });
      return;
    }
    if (!ownClose) {
      const restarts = reassigned || timon.kanban.normalizeTaskStatusInput(body.status) === "PENDING" && task.status !== "PENDING";
      const action = typeof body.merged_commit_sha === "string" ? "approve" : restarts ? "launch" : "edit";
      if (timon.kanban.rejectTaskProjectRole(req, res, task, action)) return;
      if (action === "launch" && timon.kanban.rejectTaskLaunch(req, res, task.project, reassigned ? body.agent_name : task.agent_name)) return;
    }
    const requeue = timon.kanban.normalizeTaskStatusInput(body.status) === "PENDING" && task.status === "BLOCKED";
    const requeuer = requeue ? timon.kanban.delegatingAgent(req) : null;
    if (requeue && requeuer !== null) {
      const refusal = timon.kanban.agentRequeueRefusal(task, timon.kanban.isCorrection(task, body));
      if (refusal) {
        timon.identity.auditRequest(req, "task.requeue_refused", task.id);
        res.status(409).json(timon.kit.apiError("crash_loop", refusal, { detail: refusal }));
        return;
      }
    }
    if (timon.kanban.normalizeTaskStatusInput(body.status) === "PENDING" && task.status !== "PENDING") {
      if (rejectCappedRequeue(req, res, task)) return;
    }
    if (timon.kanban.normalizeTaskStatusInput(body.status) === "PENDING" && task.status === "IN_PROGRESS" && task.mission_id && timon.kanban.isRunning(task.mission_id)) {
      res.status(409).json(timon.kit.apiError(
        "task_mission_running",
        `task refused: mission ${task.mission_id} is still running this task; stop that mission first, then put the task back in the queue`
      ));
      return;
    }
    const todo = timon.kanban.parseTodoLink(req, body.todo_id);
    if (!todo.ok) {
      res.status(todo.status).json(todo.body);
      return;
    }
    const base = body.base?.trim();
    if (base !== void 0) {
      if (timon.kanban.taskBaseInUse(task.id)) {
        const detail2 = "The worktree is being prepared. Its base cannot change during checkout.";
        res.status(409).json(timon.kit.apiError("task_field_invalid", detail2, { detail: detail2 }));
        return;
      }
      const status = timon.kanban.normalizeTaskStatusInput(body.status) ?? task.status;
      if (task.status !== "PENDING" && task.status !== "BLOCKED" || status !== "PENDING" && status !== "BLOCKED" || task.worktree_path || task.merged_commit_sha || body.merged_commit_sha !== void 0) {
        const detail2 = "Only a pending or blocked task without a worktree or merge commit can change its base.";
        res.status(409).json(timon.kit.apiError("task_field_invalid", detail2, { detail: detail2 }));
        return;
      }
      if (!timon.kanban.isPlausibleGitRef(base)) {
        res.status(400).json(timon.kit.apiError("task_base_invalid", `base "${base}" is not a plausible git ref`, { base }));
        return;
      }
      const detail = timon.kanban.taskIntegrationBaseRefusal({
        ...task,
        agent_name: body.agent_name ?? task.agent_name,
        deps: body.deps ?? task.deps
      }, base, scope.getTask);
      if (detail) {
        res.status(400).json(timon.kit.apiError("task_field_invalid", detail, { detail }));
        return;
      }
    }
    let sha = typeof body.merged_commit_sha === "string" ? body.merged_commit_sha : null;
    if (sha !== null) {
      if (!/^[0-9a-f]{7,40}$/i.test(sha)) {
        res.status(400).json(timon.kit.apiError("sha_invalid", "merged_commit_sha must be 7-40 hex chars"));
        return;
      }
      const shaRefusal = timon.kanban.mergedShaRefusal(task, sha);
      if (shaRefusal) {
        res.status(409).json(timon.kit.apiError("sha_not_in_base", shaRefusal, { sha, base: task.base_branch ?? "" }));
        return;
      }
    }
    const closingDone = timon.kanban.normalizeTaskStatusInput(body.status) === "DONE" && task.status !== "DONE";
    let accepted = null;
    if (body.output !== void 0 && !closingDone) {
      const detail = "output is only read when the call closes the task as DONE";
      res.status(400).json(timon.kit.apiError("step_output_unexpected", detail, { detail }));
      return;
    }
    if (closingDone) {
      const step = timon.kanban.checkStepClose(req, task, {
        output: body.output,
        comment: body.done_comment ?? task.done_comment,
        verdict: null,
        mergedSha: sha ?? task.merged_commit_sha
      });
      if (!step.ok) {
        res.status(step.error.status).json(timon.kanban.stepCloseErrorBody(step.error));
        return;
      }
      accepted = step.accepted;
      if (accepted?.mergedSha && accepted.mergedSha !== task.merged_commit_sha && sha === null) {
        if (!/^[0-9a-f]{7,40}$/i.test(accepted.mergedSha)) {
          res.status(400).json(timon.kit.apiError("sha_invalid", "merged_commit_sha must be 7-40 hex chars"));
          return;
        }
        const shaRefusal = timon.kanban.mergedShaRefusal(task, accepted.mergedSha);
        if (shaRefusal) {
          res.status(409).json(timon.kit.apiError("sha_not_in_base", shaRefusal, { sha: accepted.mergedSha, base: task.base_branch ?? "" }));
          return;
        }
        sha = accepted.mergedSha;
      }
    }
    if (closingDone && rejectUnprovenClose(res, task, timon.kanban.effectiveMergeSha(task, sha, body.done_comment))) return;
    const sched = timon.kanban.validateScheduledAt(body.scheduled_at);
    if (!sched.ok) {
      res.status(400).json(timon.kit.apiError("scheduled_at_invalid", sched.error, { detail: sched.error }));
      return;
    }
    const backendError = timon.kanban.backendRefusal(body);
    if (backendError) {
      res.status(400).json(timon.kit.apiError("task_field_invalid", backendError, { detail: backendError }));
      return;
    }
    let type;
    if (body.type !== void 0) {
      if (!timon.kanban.isTaskType(body.type)) {
        res.status(400).json(timon.kit.apiError("task_type_invalid", `invalid type "${body.type}"`, { type: String(body.type) }));
        return;
      }
      type = body.type;
    }
    const nextType = type ?? task.type;
    if ((reassigned || nextType !== task.type) && (nextType === "code" || nextType === "merge")) {
      const agent = body.agent_name ?? task.agent_name;
      const detail = timon.kanban.taskWorkspaceRefusal({ project: task.project, agent_name: agent }, timon.kanban.agentCwd(agent));
      if (detail) {
        res.status(400).json(timon.kit.apiError("task_field_invalid", detail, { detail }));
        return;
      }
    }
    const schedWarning = timon.kanban.checkScheduledAtPlausibility(sched.value, Date.now());
    if (schedWarning) console.warn(`[tasks] ${schedWarning}`);
    const writes = () => {
      if (base !== void 0) timon.kanban.db.setTaskBaseBranch(req.params.id, base);
      if (sha !== null) {
        timon.kanban.db.setTaskMergedSha(req.params.id, sha);
        task.merged_commit_sha = sha;
      }
      if (todo.value !== void 0) timon.kanban.db.setTaskTodoId(req.params.id, todo.value);
      const nextStatus = timon.kanban.normalizeTaskStatusInput(body.status);
      const replacesBlock = nextStatus === "BLOCKED" && task.status === "BLOCKED" && !!body.blocked_reason?.trim();
      if (nextStatus && (nextStatus !== task.status || replacesBlock)) {
        if (nextStatus === "DONE" || nextStatus === "BLOCKED") {
          if (nextStatus === "DONE" && accepted) timon.kanban.db.setTaskStepOutput(req.params.id, accepted.stepId, accepted.output);
          const doneComment = nextStatus === "DONE" && accepted ? timon.kanban.withVerdictLine(body.done_comment ?? task.done_comment ?? "", accepted.verdict) || void 0 : body.done_comment ?? void 0;
          timon.kanban.closeTask(scope.getTask, task, nextStatus, {
            doneComment,
            blockedReason: body.blocked_reason ?? void 0,
            summary: parseSummary(body.done_summary),
            // Only a browser session: an agent, the CLI or a plugin blocking a
            // task still hands it to the pilot.
            byPerson: timon.identity.isPersonAuth(req.auth)
          });
        } else {
          timon.kanban.db.updateTaskStatus(req.params.id, nextStatus, {
            blockedReason: body.blocked_reason,
            doneComment: body.done_comment
          });
        }
      }
      if (body.title || body.description !== void 0 || body.agent_name || body.priority !== void 0 || body.deps !== void 0 || "scheduled_at" in body || body.clear_scheduled_at === true || body.clear_fallback === true || body.clear_permission_mode === true || body.extra_skills !== void 0 || body.extra_mcp_servers !== void 0 || body.extra_allowed_tools !== void 0 || type !== void 0 || "backend_override" in body || "model_override" in body || "permission_mode_override" in body || "fallback_backend_override" in body || "fallback_model_override" in body || "preamble" in body) {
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
          ..."preamble" in body ? { preamble: timon.kanban.preambleToStore(body.preamble) } : {}
        });
      }
      if (requeue) {
        if (requeuer === null) timon.kanban.db.resetTaskRequeues(req.params.id);
        else {
          const delay = timon.kanban.agentRequeueDelayMs(task);
          if (delay > 0) timon.kanban.db.deferTask(req.params.id, Date.now() + delay);
        }
      }
    };
    const nextStatusForLock = timon.kanban.normalizeTaskStatusInput(body.status);
    const reopens = !!task.base_branch && task.status === "DONE" && !!nextStatusForLock && nextStatusForLock !== "DONE";
    const answer = () => {
      res.json({
        task: scope.getTask(req.params.id),
        ...schedWarning ? { warnings: [schedWarning] } : {}
      });
    };
    if (reopens) {
      timon.forge.withLandingBranchLock(task.base_branch, writes).then(answer, next);
      return;
    }
    writes();
    answer();
  });
  app.delete("/api/tasks/:id", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = z4.object({ id: z4.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/) }).safeParse(req.params);
    if (!params.success) {
      res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
      return;
    }
    const chainFlag = z4.enum(["0", "1", "true", "false"]).optional().safeParse(req.query.chain);
    if (!chainFlag.success) {
      res.status(400).json(timon.kit.apiError("chain_invalid", "chain must be 1 or 0."));
      return;
    }
    const chain = chainFlag.data === "1" || chainFlag.data === "true";
    try {
      const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
      const task = scope.getTask(params.data.id);
      if (!task) {
        res.status(404).json(timon.kit.apiError("task_not_found", "Task not found."));
        return;
      }
      if (timon.kanban.rejectCrossProject(req, res, task)) return;
      if (timon.kanban.rejectTaskProjectRole(req, res, task, "edit")) return;
      const outcome = timon.kanban.db.deleteTask(params.data.id, {
        chain,
        // A chain reaching into another project stops there, like one
        // reaching into someone else's tasks, or into a project where the
        // caller's role allows no edit.
        canDelete: (t) => scope.getTask(t.id) !== void 0 && timon.kanban.crossProjectRefusal(req, t) === null && timon.kanban.projectRoleRefusal(req, timon.kanban.taskProjectOf(t), "edit") === null
      });
      if (outcome.result === "deleted") {
        res.json({ ok: true, deleted: outcome.chain });
        return;
      }
      res.status(outcome.result === "not_found" ? 404 : outcome.result === "forbidden" ? 403 : 409).json(deleteRefusal(outcome, params.data.id, (id) => scope.getTask(id) !== void 0));
    } catch {
      res.status(500).json(timon.kit.apiError("task_delete_failed", "Unable to delete the task. Please try again."));
    }
  });
}
var z4, TASK_PREVIEW_CHARS, BOARD_STATUSES, DELETE_REFUSALS, ProjectSlugSchema, TaskListViewSchema, MERGED_SHA_RE, SUMMARY_MAX, SummarySchema, LEGACY_PIPELINES_SUCCESSOR_DOCS;
var init_routes = __esm({
  "src/routes.ts"() {
    "use strict";
    init_approval_routes();
    init_human_step_routes();
    init_pipeline_body();
    init_timon();
    ({ z: z4 } = timon.kit);
    TASK_PREVIEW_CHARS = { description: 280, done_comment: 600 };
    BOARD_STATUSES = ["PENDING", "IN_PROGRESS", "DONE", "BLOCKED"];
    DELETE_REFUSALS = {
      not_found: "Task not found.",
      forbidden: "Part of this verification chain belongs to another account.",
      state: "This task is in progress. Stop it before deleting it.",
      dependents: "Other tasks depend on this task. Remove those dependencies, or delete those tasks first.",
      chain: "This task is the root of a verification chain. Delete the whole chain (chain=1), or delete its other tasks first.",
      mission: "This task still has a running mission. Stop the mission before deleting it.",
      worktree: "This task still has a worktree. Review it and detach it before deleting the task.",
      pipeline: "This task belongs to a pipeline run and must be kept for its history."
    };
    ProjectSlugSchema = z4.string().regex(/^[A-Za-z0-9._-]{1,64}$/);
    TaskListViewSchema = z4.enum(["deps", "queue"]);
    MERGED_SHA_RE = /^[0-9a-f]{7,40}$/i;
    SUMMARY_MAX = 400;
    SummarySchema = z4.string().nullish();
    LEGACY_PIPELINES_SUCCESSOR_DOCS = "https://docs.timon-ai.com/usage/kanban#custom-pipelines";
  }
});

// src/project-todo-routes.ts
function parseTodoStatusFilter(v) {
  return v === "open" || v === "done" || v === "promoted" ? v : void 0;
}
function parseTodoStatusEdit(v) {
  return v === "open" || v === "done" ? v : void 0;
}
function resolveTodoAuthor(req, claimed) {
  const caller = req.header("X-TIMON-Agent");
  if (caller) return caller;
  if (typeof claimed === "string" && claimed.trim()) return claimed.trim();
  return "user";
}
function registerRoutes2(app) {
  app.get("/api/project-todo", (req, res) => {
    try {
      const rawStatus = typeof req.query.status === "string" ? req.query.status : void 0;
      if (rawStatus && rawStatus !== "all" && !parseTodoStatusFilter(rawStatus)) {
        res.status(400).json(timon.kit.apiError("todo_status_filter_invalid", "status must be open|done|promoted|all"));
        return;
      }
      const project = typeof req.query.project === "string" && req.query.project ? req.query.project : void 0;
      const query2 = LIST_QUERY.safeParse(req.query);
      if (!query2.success) {
        const field = query2.error.issues[0]?.path[0];
        res.status(400).json(field === "urgency" ? timon.kit.apiError("todo_urgency_filter_invalid", `urgency must be ${[...timon.kanban.TODO_URGENCIES, "none"].join("|")}, comma-separated for several`) : field === "landing" ? timon.kit.apiError("todo_landing_filter_invalid", `landing must be ${timon.kanban.TODO_LANDING_STATES.join("|")}`) : field === "limit" ? timon.kit.apiError("todo_limit_invalid", `limit must be an integer from 1 to ${PROJECT_TODO_LIST_MAX_LIMIT}`, { max: PROJECT_TODO_LIST_MAX_LIMIT }) : timon.kit.apiError("todo_ids_invalid", "ids must be comma-separated positive integers"));
        return;
      }
      const progress = timon.kanban.parseTodoProgress(req.query.progress);
      if (req.query.progress !== void 0 && !progress) {
        res.status(400).json(timon.kit.apiError("todo_progress_invalid", `progress must be ${timon.kanban.TODO_PROGRESSES.join("|")}`));
        return;
      }
      const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
      const status = rawStatus === "all" ? void 0 : parseTodoStatusFilter(rawStatus);
      const filter = { project, urgencies: query2.data.urgency, progress, ids: query2.data.ids, landing: query2.data.landing };
      const items = scope.listProjectTodo({ ...filter, status, limit: query2.data.limit });
      const counts = scope.countProjectTodo(filter);
      const matching = status ? counts.byStatus[status] : counts.byStatus.open + counts.byStatus.done + counts.byStatus.promoted;
      res.json({
        // Links ride on the rows the caller may see: no second visibility rule.
        items: timon.kanban.withLinks(items, timon.identity.viewerFromRequest(req)),
        counts,
        truncated: items.length < matching,
        // Kept for older clients: the caller's open ideas across EVERY
        // project, whatever the filters. `counts.byStatus.open` is the filtered one.
        open: scope.countOpenProjectTodo()
      });
    } catch (err) {
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/project-todo", (req, res) => {
    try {
      const KNOWN_POST = /* @__PURE__ */ new Set(["text", "project", "notes", "author", "urgency", "progress"]);
      const unknownPost = Object.keys(req.body ?? {}).filter((k) => !KNOWN_POST.has(k));
      if (unknownPost.length) {
        const accepted = [...KNOWN_POST].sort().join(", ");
        res.status(400).json(timon.kit.apiError("todo_field_unknown", `unknown field: ${unknownPost[0]}; accepted: ${accepted}`, { field: unknownPost[0] ?? "" }));
        return;
      }
      const body = req.body ?? {};
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text) {
        res.status(400).json(timon.kit.apiError("text_required", "text (non-empty string) required"));
        return;
      }
      if (body.project !== void 0 && body.project !== null && typeof body.project !== "string") {
        res.status(400).json(timon.kit.apiError("todo_project_invalid", "project must be a string or null"));
        return;
      }
      if (body.notes !== void 0 && body.notes !== null && typeof body.notes !== "string") {
        res.status(400).json(timon.kit.apiError("todo_notes_invalid", "notes must be a string or null"));
        return;
      }
      let urgency = null;
      if (body.urgency !== void 0 && body.urgency !== null) {
        const u = timon.kanban.parseTodoUrgency(body.urgency);
        if (!u) {
          res.status(400).json(timon.kit.apiError("todo_urgency_invalid", `urgency must be ${timon.kanban.TODO_URGENCIES.join("|")} or null`));
          return;
        }
        urgency = u;
      }
      let progress;
      if (body.progress !== void 0) {
        progress = timon.kanban.parseTodoProgress(body.progress);
        if (!progress) {
          res.status(400).json(timon.kit.apiError("todo_progress_invalid", `progress must be ${timon.kanban.TODO_PROGRESSES.join("|")}`));
          return;
        }
      }
      const project = typeof body.project === "string" ? body.project.trim() || null : null;
      if (timon.kanban.rejectProjectRole(req, res, project, "edit")) return;
      const item = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).insertProjectTodo({
        text,
        urgency,
        ...progress ? { progress } : {},
        project,
        notes: typeof body.notes === "string" ? body.notes : null,
        author: resolveTodoAuthor(req, body.author)
      });
      timon.kanban.publishTodoChanged(item);
      res.status(201).json({ item: timon.kanban.withLinksOne(item, timon.identity.viewerFromRequest(req)) });
    } catch (err) {
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
  app.patch("/api/project-todo/:id", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(timon.kit.apiError("invalid_id", "invalid id"));
        return;
      }
      const allKnown = /* @__PURE__ */ new Set([...timon.kanban.CORE_FIELDS, ...timon.kanban.todoExtensionFields()]);
      const unknown = Object.keys(req.body ?? {}).filter((k) => !allKnown.has(k));
      if (unknown.length) {
        const accepted = [...allKnown].sort().join(", ");
        res.status(400).json(timon.kit.apiError("todo_field_unknown", `unknown field: ${unknown[0]}; accepted: ${accepted}`, { field: unknown[0] ?? "" }));
        return;
      }
      const body = req.body ?? {};
      const fields = {};
      if (body.urgency !== void 0) {
        if (body.urgency === null) fields.urgency = null;
        else {
          const u = timon.kanban.parseTodoUrgency(body.urgency);
          if (!u) {
            res.status(400).json(timon.kit.apiError("todo_urgency_invalid", `urgency must be ${timon.kanban.TODO_URGENCIES.join("|")} or null`));
            return;
          }
          fields.urgency = u;
        }
      }
      if (body.progress !== void 0) {
        const p = timon.kanban.parseTodoProgress(body.progress);
        if (!p) {
          res.status(400).json(timon.kit.apiError("todo_progress_invalid", `progress must be ${timon.kanban.TODO_PROGRESSES.join("|")}`));
          return;
        }
        fields.progress = p;
      }
      if (body.text !== void 0) {
        const text = typeof body.text === "string" ? body.text.trim() : "";
        if (!text) {
          res.status(400).json(timon.kit.apiError("text_required", "text (non-empty string) required"));
          return;
        }
        fields.text = text;
      }
      if (body.project !== void 0) {
        if (body.project !== null && typeof body.project !== "string") {
          res.status(400).json(timon.kit.apiError("todo_project_invalid", "project must be a string or null"));
          return;
        }
        fields.project = typeof body.project === "string" ? body.project.trim() || null : null;
      }
      if (body.notes !== void 0) {
        if (body.notes !== null && typeof body.notes !== "string") {
          res.status(400).json(timon.kit.apiError("todo_notes_invalid", "notes must be a string or null"));
          return;
        }
        fields.notes = body.notes;
      }
      if (body.author !== void 0) {
        if (body.author !== null && typeof body.author !== "string") {
          res.status(400).json(timon.kit.apiError("todo_author_invalid", "author must be a string or null"));
          return;
        }
        fields.author = typeof body.author === "string" ? body.author.trim() || null : null;
      }
      if (body.status !== void 0) {
        const status = parseTodoStatusEdit(body.status);
        if (!status) {
          res.status(400).json(body.status === "promoted" ? timon.kit.apiError("todo_promoted_by_hand", 'status "promoted" cannot be set by hand — use POST /api/project-todo/:id/promote') : timon.kit.apiError("todo_status_invalid", "status must be open|done"));
          return;
        }
        fields.status = status;
      }
      const existing = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getProjectTodo(id);
      if (!existing) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      if (timon.kanban.rejectProjectRole(req, res, existing.project, "edit")) return;
      if (fields.project !== void 0 && fields.project !== existing.project && timon.kanban.rejectProjectRole(req, res, fields.project, "edit")) return;
      const item = timon.kanban.withTodoOrigin(timon.kanban.todoOriginFromRequest(req), () => timon.kanban.patchTodo(existing, fields, req.body ?? {}));
      if (!item) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      res.json({ item: timon.kanban.withLinksOne(item, timon.identity.viewerFromRequest(req)) });
    } catch (err) {
      if (err instanceof timon.kanban.TodoExtensionError) {
        res.status(err.status).json(timon.kit.apiError("todo_field_refused", err.message, { detail: err.message }));
        return;
      }
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/project-todo/:id/promote", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(timon.kit.apiError("invalid_id", "invalid id"));
        return;
      }
      const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
      const item = scope.getProjectTodo(id);
      if (!item) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      if (timon.kanban.rejectProjectRole(req, res, item.project, "edit")) return;
      const conflict = timon.kanban.alreadyPromoted(item);
      if (conflict) {
        res.status(conflict.status).json(conflict.json);
        return;
      }
      const body = req.body ?? {};
      if (typeof body.agent_name !== "string" || !body.agent_name.trim()) {
        res.status(400).json(timon.kit.apiError("agent_required", "agent_name (non-empty string) required — who runs the task?"));
        return;
      }
      const agentName = body.agent_name.trim();
      const outcome = timon.kanban.promoteTodoItem(
        item,
        timon.identity.viewerFromRequest(req),
        typeof body.project === "string" && body.project.trim() ? body.project.trim() : void 0,
        (spec) => timon.kanban.createTaskFromBody(req, {
          title: spec.title,
          description: spec.description,
          agent_name: agentName,
          ...typeof body.type === "string" ? { type: body.type } : {},
          ...typeof body.base === "string" ? { base: body.base } : {},
          ...typeof body.priority === "number" ? { priority: body.priority } : {},
          ...typeof body.pipeline === "string" ? { pipeline: body.pipeline } : {},
          ...spec.project ? { project: spec.project } : {},
          // Trace lineage: a promoted task traces back like a task created
          // directly, otherwise the trace stops at the idea.
          ...typeof body.trace_id === "string" ? { trace_id: body.trace_id } : {},
          // The task carries its idea: that is what closes it once the chain lands.
          todo_id: spec.todoId
        })
      );
      if (!outcome.ok) {
        res.status(outcome.status).json(outcome.json);
        return;
      }
      res.status(201).json({ task: outcome.task, item: outcome.item });
    } catch (err) {
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/project-todo/:id/handoff", async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(timon.kit.apiError("invalid_id", "invalid id"));
        return;
      }
      const item = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getProjectTodo(id);
      if (!item) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      if (!item.project) {
        res.status(400).json(timon.kit.apiError("todo_project_missing", "idea without a project — set a project so it can be routed"));
        return;
      }
      if (timon.kanban.rejectProjectRole(req, res, item.project, "launch")) return;
      const toAgent = timon.kanban.orchestratorForProject(item.project);
      if (!toAgent) {
        res.status(400).json(timon.kit.apiError("todo_no_orchestrator", `no orchestrator for project "${item.project}": give an agent of this project the orchestrator role`, { project: item.project }));
        return;
      }
      const payload = [
        `Idea raised from the Kanban TO DO notebook (item #${item.id}).`,
        ``,
        `Title: ${item.text}`,
        `Project: ${item.project}`,
        `Author: ${item.author ?? "unknown"}`,
        ``,
        item.notes ? `Description:
${item.notes}` : `(no description)`,
        ``,
        `Discuss it with the user. If they approve, PROMOTE the idea (\`project_todo_promote\`, id ${item.id}): the task it creates keeps the link to the idea. Do not recreate it with \`kanban_add\`: the link would be lost.`
      ].join("\n");
      const { randomUUID } = await import("node:crypto");
      const row = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).enqueueMessage({
        id: randomUUID(),
        fromMission: timon.kanban.systemMissionId(),
        fromAgent: "cockpit",
        toAgent,
        kind: "request",
        payload
      });
      res.status(201).json({ to_agent: toAgent, message_id: row.id });
    } catch (err) {
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/project-todo/:id", (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(timon.kit.apiError("invalid_id", "invalid id"));
        return;
      }
      const item = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getProjectTodo(id);
      if (!item) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      if (timon.kanban.rejectProjectRole(req, res, item.project, "edit")) return;
      if (!timon.kanban.withTodoOrigin(timon.kanban.todoOriginFromRequest(req), () => timon.kanban.db.deleteProjectTodo(id))) {
        res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
        return;
      }
      timon.kanban.publishTodoChanged(item);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json(timon.kit.apiError("todo_request_failed", err.message, { detail: err.message }));
    }
  });
}
var z5, PROJECT_TODO_LIST_MAX_LIMIT, splitComma, LIST_QUERY;
var init_project_todo_routes = __esm({
  "src/project-todo-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z5 } = timon.kit);
    PROJECT_TODO_LIST_MAX_LIMIT = 1e3;
    splitComma = (v) => v.split(",").map((x) => x.trim());
    LIST_QUERY = z5.object({
      limit: z5.coerce.number().int().min(1).max(PROJECT_TODO_LIST_MAX_LIMIT).default(timon.kanban.PROJECT_TODO_LIST_DEFAULT_LIMIT),
      ids: z5.string().transform(splitComma).pipe(z5.array(z5.string().regex(/^[1-9]\d{0,15}$/).transform(Number)).min(1).max(PROJECT_TODO_LIST_MAX_LIMIT)).optional(),
      // One tag, or several separated by commas; `none` keeps the untagged ideas.
      urgency: z5.string().transform(splitComma).pipe(z5.array(z5.enum([...timon.kanban.TODO_URGENCIES, "none"])).min(1)).optional(),
      // The idea's landing badge (its worst job): `open` = pull request open,
      // `pending` = not created yet.
      landing: z5.enum(timon.kanban.TODO_LANDING_STATES).optional()
    });
  }
});

// src/attachment-routes.ts
function visibleTask(req, res, access) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (access === "write" ? timon.identity.rejectIfDenied(req, res, "kanban:write") : timon.identity.rejectUnlessAny(req, res, READ_PERMISSIONS)) return null;
  const params = TaskParams.safeParse({ id: req.params.id });
  if (!params.success) {
    res.status(400).json(timon.kit.apiError("task_invalid", "Invalid task identifier."));
    return null;
  }
  const task = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(params.data.id);
  if (!task) {
    res.status(404).json(timon.kit.apiError("task_not_found", "Task not found."));
    return null;
  }
  if (access === "write" && timon.kanban.rejectCrossProject(req, res, task)) return null;
  if (access === "write" && timon.kanban.rejectTaskProjectRole(req, res, task, "edit")) return null;
  return task;
}
function visibleTodo(req, res, access) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (access === "write" ? timon.identity.rejectIfDenied(req, res, "kanban:write") : timon.identity.rejectUnlessAny(req, res, READ_PERMISSIONS)) return null;
  const params = TodoParams.safeParse({ id: req.params.id });
  if (!params.success) {
    res.status(400).json(timon.kit.apiError("invalid_id", "invalid id"));
    return null;
  }
  const todo = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getProjectTodo(params.data.id);
  if (!todo) {
    res.status(404).json(timon.kit.apiError("todo_not_found", "project-todo item not found"));
    return null;
  }
  if (access === "write" && timon.kanban.rejectProjectRole(req, res, todo.project, "edit")) return null;
  return todo;
}
function pilotsSeries(missionId) {
  if (timon.kanban.missionComesFromTask(missionId)) return false;
  const seriesId = timon.kanban.db.seriesIdForMission(missionId);
  return seriesId !== null && (timon.kanban.db.seriesPilotMission(seriesId) ?? seriesId) === missionId;
}
function stagingMission(req, res, todo) {
  const missionId = req.auth?.kind === "api-token" ? req.auth.missionId : null;
  const mission = missionId ? timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getMission(missionId) : void 0;
  if (!mission) {
    res.status(403).json(timon.kit.apiError("mission_token_required", "Only a mission may stage the files of an idea."));
    return null;
  }
  const project = timon.kanban.missionProjectOf(mission) ?? timon.kanban.agentProject(mission.agent_name);
  if (project && todo.project === project) return mission.id;
  if ((!project || pilotsSeries(mission.id)) && timon.identity.requestHasPermission(req, "kanban:read")) return mission.id;
  timon.identity.auditRequest(req, "authz.denied", `todo:${todo.id}:stage`);
  res.status(403).json(timon.kit.apiError("todo_other_project", "This mission may only open the files of ideas of its own project."));
  return null;
}
function attachmentParams(req, res) {
  const params = AttachmentParams.safeParse({ attachmentId: req.params.attachmentId });
  if (!params.success) {
    res.status(400).json(timon.kit.apiError("attachment_invalid", "Invalid attachment identifier."));
    return null;
  }
  return params.data.attachmentId;
}
function refuse(res, err) {
  if (err instanceof timon.kanban.AttachmentError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  console.warn(`[attachments] ${err.message}`);
  res.status(500).json(timon.kit.apiError("attachment_write_failed", "The file could not be stored. Please try again."));
}
function serve(req, res, found) {
  if (!found) {
    res.status(404).json(timon.kit.apiError("attachment_not_found", "Attachment not found."));
    return;
  }
  const download = req.query.download === "1";
  res.set(timon.kanban.attachmentHeaders(found, download));
  const stream = timon.kanban.attachmentStream(found);
  stream.on("error", () => {
    if (!res.headersSent) res.status(404).end();
    else res.destroy();
  });
  stream.pipe(res);
}
function uploadBody(req, res) {
  const body = timon.kanban.AttachmentUploadSchema.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json(timon.kit.apiError("attachment_invalid", "Expected { name, data } with data in base64."));
    return null;
  }
  return body.data;
}
function registerAttachmentRoutes(app) {
  app.get("/api/tasks/:id/attachments", (req, res) => {
    const task = visibleTask(req, res, "read");
    if (!task) return;
    res.json({ attachments: timon.kanban.taskAttachmentsWithInherited(task).map(timon.kanban.publicTaskAttachment) });
  });
  app.post("/api/tasks/:id/attachments", (req, res) => {
    const id = visibleTask(req, res, "write")?.id;
    if (!id) return;
    const body = uploadBody(req, res);
    if (!body) return;
    try {
      const saved = timon.kanban.saveTaskAttachment(id, body);
      timon.identity.auditRequest(req, "task.attachment_add", `${id} ${saved.id}`);
      res.status(201).json({ attachment: timon.kanban.publicTaskAttachment(saved) });
    } catch (err) {
      refuse(res, err);
    }
  });
  app.get("/api/tasks/:id/attachments/:attachmentId", (req, res) => {
    const id = visibleTask(req, res, "read")?.id;
    if (!id) return;
    const attachmentId = attachmentParams(req, res);
    if (!attachmentId) return;
    serve(req, res, timon.kanban.getTaskAttachment(id, attachmentId));
  });
  app.delete("/api/tasks/:id/attachments/:attachmentId", (req, res) => {
    const id = visibleTask(req, res, "write")?.id;
    if (!id) return;
    const attachmentId = attachmentParams(req, res);
    if (!attachmentId) return;
    if (!timon.kanban.deleteTaskAttachment(id, attachmentId)) {
      res.status(404).json(timon.kit.apiError("attachment_not_found", "Attachment not found."));
      return;
    }
    timon.identity.auditRequest(req, "task.attachment_delete", `${id} ${attachmentId}`);
    res.json({ ok: true });
  });
  app.get("/api/project-todo/:id/attachments", (req, res) => {
    const todo = visibleTodo(req, res, "read");
    if (!todo) return;
    res.json({ attachments: timon.kanban.listTodoAttachments(todo.id).map(timon.kanban.publicTodoAttachment) });
  });
  app.post("/api/project-todo/:id/attachments", (req, res) => {
    const todo = visibleTodo(req, res, "write");
    if (!todo) return;
    const id = todo.id;
    const body = uploadBody(req, res);
    if (!body) return;
    try {
      const saved = timon.kanban.saveTodoAttachment(id, body);
      timon.identity.auditRequest(req, "todo.attachment_add", `${id} ${saved.id}`);
      timon.kanban.publishTodoChanged(todo);
      res.status(201).json({ attachment: timon.kanban.publicTodoAttachment(saved) });
    } catch (err) {
      refuse(res, err);
    }
  });
  app.post("/api/project-todo/:id/attachments/stage", (req, res) => {
    const todo = visibleTodo(req, res, "read");
    if (!todo) return;
    const missionId = stagingMission(req, res, todo);
    if (!missionId) return;
    try {
      const staged = new Map(timon.kanban.stageTodoAttachments(todo.id, missionId).map((a) => [a.id, a.path]));
      timon.identity.auditRequest(req, "todo.attachment_stage", `${todo.id} mission:${missionId} files:${staged.size}`);
      res.json({
        attachments: timon.kanban.listTodoAttachments(todo.id).map((a) => {
          const path = staged.get(a.id);
          return path ? { ...timon.kanban.publicTodoAttachment(a), path } : timon.kanban.publicTodoAttachment(a);
        })
      });
    } catch (err) {
      refuse(res, err);
    }
  });
  app.get("/api/project-todo/:id/attachments/:attachmentId", (req, res) => {
    const id = visibleTodo(req, res, "read")?.id;
    if (!id) return;
    const attachmentId = attachmentParams(req, res);
    if (!attachmentId) return;
    serve(req, res, timon.kanban.getTodoAttachment(id, attachmentId));
  });
  app.delete("/api/project-todo/:id/attachments/:attachmentId", (req, res) => {
    const todo = visibleTodo(req, res, "write");
    if (!todo) return;
    const id = todo.id;
    const attachmentId = attachmentParams(req, res);
    if (!attachmentId) return;
    if (!timon.kanban.deleteTodoAttachment(id, attachmentId)) {
      res.status(404).json(timon.kit.apiError("attachment_not_found", "Attachment not found."));
      return;
    }
    timon.identity.auditRequest(req, "todo.attachment_delete", `${id} ${attachmentId}`);
    timon.kanban.publishTodoChanged(todo);
    res.json({ ok: true });
  });
}
var z6, READ_PERMISSIONS, TaskParams, TodoParams, AttachmentParams;
var init_attachment_routes = __esm({
  "src/attachment-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z6 } = timon.kit);
    READ_PERMISSIONS = ["kanban:read", "kanban:write"];
    TaskParams = z6.object({ id: timon.kanban.TaskIdSchema });
    TodoParams = z6.object({ id: timon.kanban.TodoIdParamSchema });
    AttachmentParams = z6.object({ attachmentId: timon.kanban.AttachmentIdSchema });
  }
});

// src/integration-routes.ts
function projectForRoute(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return null;
  const slug = req.params.slug;
  if (typeof slug !== "string") {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  try {
    timon.kanban.readMeta(slug);
  } catch {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  return slug;
}
function visibleProject(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  const slug = req.params.slug;
  if (typeof slug !== "string") {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  try {
    timon.kanban.readMeta(slug);
  } catch {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  return slug;
}
function answerError(res, err) {
  if (err instanceof PersonRequired) {
    res.status(403).json(timon.kit.apiError("person_required", err.message));
    return;
  }
  if (err instanceof timon.forge.ProjectIntegrationError) {
    if (err.code === "not_found") {
      res.status(404).json(timon.kit.apiError("project_not_found", err.message));
      return;
    }
    res.status(400).json(timon.kit.apiError("integration_invalid", err.message, { detail: err.message }));
    return;
  }
  console.error("[kanban] project integration request failed:", err.message);
  res.status(500).json(timon.kit.apiError("project_request_failed", "the integration setting could not be handled", {
    detail: "the integration setting could not be handled"
  }));
}
function plannerProject(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return null;
  const slug = req.params.slug;
  if (typeof slug !== "string") {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  try {
    timon.kanban.readMeta(slug);
  } catch {
    res.status(400).json(timon.kit.apiError("project_refused", "invalid project slug", { detail: "invalid project slug" }));
    return null;
  }
  return slug;
}
function registerIntegrationRoutes(app, deps = {}) {
  const login = deps.ghLogin ?? ((dir) => timon.forge.ghLogin(dir));
  app.get("/api/projects/:slug/integration/mode", (req, res) => {
    const slug = visibleProject(req, res);
    if (!slug) return;
    try {
      const read = timon.forge.readProjectIntegration(slug);
      res.json({
        mode: read.integration.mode,
        configured: read.configured,
        valid: !read.invalid,
        forgeReady: read.integration.mode === "pr" && timon.forge.projectRepository(slug).ok
      });
    } catch (err) {
      answerError(res, err);
    }
  });
  app.get("/api/projects/:slug/integration", (req, res) => {
    const slug = projectForRoute(req, res);
    if (!slug) return;
    try {
      res.json(timon.forge.readProjectIntegration(slug));
    } catch (err) {
      answerError(res, err);
    }
  });
  app.put("/api/projects/:slug/integration", (req, res) => {
    const slug = projectForRoute(req, res);
    if (!slug) return;
    const person3 = !!req.auth && timon.identity.isPersonAuth(req.auth);
    let journal = { conflicts: null, pushTarget: [] };
    const guard2 = (current, next) => {
      journal = {
        conflicts: current.contributor_conflicts !== next.contributor_conflicts ? next.contributor_conflicts : null,
        pushTarget: timon.forge.changedPushTargetFields(current, next)
      };
      if (person3 || next.contributor_conflicts !== "resolve") return;
      if (current.contributor_conflicts !== "resolve") {
        throw new PersonRequired("only a signed-in person lets Timon resolve a contributor's conflict");
      }
      const changed = timon.forge.changedPushTargetFields(current, next);
      if (changed.length > 0) {
        throw new PersonRequired(
          `while Timon resolves contributors' conflicts, only a signed-in person changes ${changed.join(", ")}`
        );
      }
    };
    try {
      const integration = timon.forge.updateProjectIntegration(slug, req.body, { ...deps.home ? { home: deps.home } : {}, guard: guard2 });
      timon.identity.auditRequest(req, "project.integration_set", `${slug}:${integration.mode}`);
      if (journal.conflicts) timon.identity.auditRequest(req, "project.contributor_conflicts_set", `${slug}:${journal.conflicts}`);
      if (journal.pushTarget.length > 0) timon.identity.auditRequest(req, "project.push_target_changed", `${slug}:${journal.pushTarget.join(",")}`);
      timon.kanban.announceProjectUpdated(slug, ["integration"], timon.kanban.todoOriginFromRequest(req));
      res.json({ integration, configured: true });
    } catch (err) {
      answerError(res, err);
    }
  });
  app.delete("/api/projects/:slug/integration", (req, res) => {
    const slug = projectForRoute(req, res);
    if (!slug) return;
    try {
      timon.forge.clearProjectIntegration(slug);
      timon.identity.auditRequest(req, "project.integration_cleared", slug);
      timon.kanban.announceProjectUpdated(slug, ["integration"], timon.kanban.todoOriginFromRequest(req));
      res.json(timon.forge.readProjectIntegration(slug));
    } catch (err) {
      answerError(res, err);
    }
  });
  app.post("/api/projects/:slug/integration/check", async (req, res) => {
    const slug = projectForRoute(req, res);
    if (!slug) return;
    const draft = CheckDraftBody.safeParse(req.body ?? {});
    if (!draft.success) {
      const detail = draft.error.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
      res.status(400).json(timon.kit.apiError("integration_invalid", detail, { detail }));
      return;
    }
    const drafted = Object.keys(draft.data).length > 0;
    let read;
    try {
      read = timon.forge.readProjectIntegration(slug);
    } catch (err) {
      answerError(res, err);
      return;
    }
    if (read.invalid && !drafted) {
      res.status(409).json(timon.kit.apiError("integration_invalid", `the stored setting is invalid: ${read.invalid}`, { detail: read.invalid }));
      return;
    }
    let checked = read.integration;
    if (drafted) {
      try {
        checked = timon.forge.checkProjectIntegration(
          { ...read.integration, ...draft.data, mode: "local" },
          deps.home ? { home: deps.home } : {}
        );
      } catch (err) {
        answerError(res, err);
        return;
      }
    }
    const { account, gh_config_dir: configDir } = checked;
    const out = await login(configDir);
    if (!out.ok) {
      res.json({ ok: false, expected: account, code: out.code, reason: out.reason });
      return;
    }
    const matches = account !== null && out.login.toLowerCase() === account.toLowerCase();
    res.json({ ok: matches, login: out.login, expected: account, matches });
  });
  app.post("/api/projects/:slug/integration/branch", (req, res) => {
    const slug = plannerProject(req, res);
    if (!slug) return;
    const parsed = PlanBranchBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      const detail = parsed.error.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
      res.status(400).json(timon.kit.apiError("plan_branch_refused", detail, { detail }));
      return;
    }
    const found = timon.forge.landingSetting(slug);
    if (!found) {
      res.status(409).json(timon.kit.apiError("plan_branch_unavailable", `the integration setting of project ${slug} cannot be read`));
      return;
    }
    const out = timon.forge.checkPlanBranch(parsed.data.branch, found.setting, found.repo, {
      kind: parsed.data.kind ?? "new",
      strict: true,
      local: found.setting.mode !== "pr"
    });
    if (!out.ok) {
      res.status(400).json({
        ...timon.kit.apiError("plan_branch_refused", out.refusal, { detail: out.refusal }),
        ok: false,
        branch: out.branch,
        refusal: out.refusal
      });
      return;
    }
    res.json({ ok: true, branch: out.branch });
  });
}
var z7, PersonRequired, CheckDraftBody, PlanBranchBody;
var init_integration_routes = __esm({
  "src/integration-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z7 } = timon.kit);
    PersonRequired = class extends Error {
    };
    CheckDraftBody = timon.forge.ProjectIntegrationPatchSchema.pick({ account: true, gh_config_dir: true }).strict();
    PlanBranchBody = z7.object({
      branch: z7.string().max(timon.forge.MAX_PLAN_BRANCH_CHARS),
      /** `new` (default) cuts a branch, `existing` starts from one the repository has. */
      kind: z7.enum(["new", "existing"]).optional()
    }).strict();
  }
});

// src/pr-routes.ts
function zodDetail(err) {
  return err.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function refusalBody(code, reason) {
  const params = { detail: reason };
  switch (code) {
    case "pr_target_not_found":
      return timon.kit.apiError("pr_target_not_found", reason, params);
    case "pr_refused":
      return timon.kit.apiError("pr_refused", reason, params);
    case "pr_open_busy":
      return timon.kit.apiError("pr_open_busy", reason, params);
    case "pr_precheck_failed":
      return timon.kit.apiError("pr_precheck_failed", reason, params);
    case "pr_push_failed":
      return timon.kit.apiError("pr_push_failed", reason, params);
    case "pr_create_failed":
      return timon.kit.apiError("pr_create_failed", reason, params);
  }
}
function seriesBranchBody(code, reason) {
  const params = { detail: reason };
  switch (code) {
    case "series_not_found":
      return timon.kit.apiError("series_not_found", reason);
    case "series_branch_not_pr":
      return timon.kit.apiError("series_branch_not_pr", reason, params);
    case "series_branch_refused":
      return timon.kit.apiError("series_branch_refused", reason, params);
    case "series_branch_unavailable":
      return timon.kit.apiError("series_branch_unavailable", reason, params);
    case "series_worktree_failed":
      return timon.kit.apiError("series_worktree_failed", reason, params);
  }
}
function registerPrRoutes(app, deps = {}) {
  const handler = (target) => async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = PrOpenParams.safeParse(req.params);
    const parsed = PrOpenBody.safeParse(req.body ?? {});
    if (!params.success || !parsed.success) {
      const detail = !params.success ? zodDetail(params.error) : !parsed.success ? zodDetail(parsed.error) : "";
      res.status(400).json(timon.kit.apiError("pr_request_invalid", detail, { detail }));
      return;
    }
    let out;
    try {
      out = await timon.forge.openPullRequest({ target, id: params.data.id, ...parsed.data }, deps);
    } catch (err) {
      console.error("[kanban] opening a pull request failed:", err.message);
      res.status(500).json(timon.kit.apiError("pr_request_failed", "the pull request could not be opened"));
      return;
    }
    if (!out.ok) {
      res.status(out.status).json({
        ...refusalBody(out.code, out.reason),
        ...out.checks ? { checks: out.checks } : {}
      });
      return;
    }
    timon.identity.auditRequest(req, out.updated ? "integration.pr_updated" : "integration.pr_opened", `${out.repository}#${out.pr.number}`);
    res.json(out);
  };
  app.post("/api/tasks/:id/pull-request", handler("task"));
  app.post("/api/series/:id/pull-request", handler("series"));
  const reconcileHandler = (target) => async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = PrOpenParams.safeParse(req.params);
    const parsed = PrReconcileBody.safeParse(req.body ?? {});
    if (!params.success || !parsed.success) {
      const detail = !params.success ? zodDetail(params.error) : !parsed.success ? zodDetail(parsed.error) : "";
      res.status(400).json(timon.kit.apiError("pr_request_invalid", detail, { detail }));
      return;
    }
    let out;
    try {
      out = await timon.forge.reconcilePullRequest({ target, id: params.data.id }, deps);
    } catch (err) {
      console.error("[kanban] reconciling a pull request failed:", err.message);
      res.status(500).json(timon.kit.apiError("pr_request_failed", "the pull request could not be reconciled"));
      return;
    }
    if (!out.ok) {
      res.status(out.status).json(refusalBody(out.code, out.reason));
      return;
    }
    if (!out.existing) {
      timon.identity.auditRequest(req, "integration.pr_reconciled", `${out.repository}#${out.pr.number}`);
    }
    res.json(out);
  };
  app.post("/api/tasks/:id/pull-request/reconcile", reconcileHandler("task"));
  app.post("/api/series/:id/pull-request/reconcile", reconcileHandler("series"));
  app.post("/api/series/:id/integration-branch", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const params = timon.kanban.SeriesParamSchema.safeParse(req.params);
    const parsed = SeriesBranchBody.safeParse(req.body ?? {});
    if (!params.success || !parsed.success) {
      const detail = !params.success ? "invalid series identifier" : !parsed.success ? zodDetail(parsed.error) : "";
      res.status(400).json(timon.kit.apiError("series_branch_invalid", detail, { detail }));
      return;
    }
    const seriesId = timon.kanban.resolveSeriesId(params.data.id, req.header("X-TIMON-Mission") ?? void 0);
    if (!seriesId || !timon.kanban.seriesVisibleTo(timon.identity.viewerFromRequest(req), seriesId)) {
      res.status(404).json(timon.kit.apiError("series_not_found", "series not found"));
      return;
    }
    let out;
    try {
      out = await timon.forge.prepareSeriesBranch(seriesId, parsed.data.branch, deps);
    } catch (err) {
      console.error("[kanban] preparing a series integration branch failed:", err.message);
      res.status(500).json(timon.kit.apiError("series_branch_failed", "the integration branch could not be prepared"));
      return;
    }
    if (!out.ok) {
      res.status(out.status).json(seriesBranchBody(out.code, out.reason));
      return;
    }
    timon.identity.auditRequest(req, "integration.series_branch", `${out.project}:${out.branch}`);
    res.json(out);
  });
}
var z8, PrOpenParams, PrOpenBody, PrReconcileBody, SeriesBranchBody;
var init_pr_routes = __esm({
  "src/pr-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z8 } = timon.kit);
    PrOpenParams = z8.object({
      id: z8.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/, "a task or series id")
    });
    PrOpenBody = z8.object({
      title: z8.string().trim().min(1).max(256),
      body: z8.string().max(16e3).default("")
    }).strict();
    PrReconcileBody = z8.object({}).strict();
    SeriesBranchBody = z8.object({
      branch: z8.string().trim().min(1).max(timon.forge.MAX_PLAN_BRANCH_CHARS)
    }).strict();
  }
});

// src/external-pr-routes.ts
function zodDetail2(err) {
  return err.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function refusalBody2(out) {
  const params = { detail: out.reason };
  switch (out.code) {
    case "project_not_found":
      return timon.kit.apiError("project_not_found", out.reason);
    case "integration_invalid":
      return timon.kit.apiError("integration_invalid", out.reason, params);
    case "integration_not_pr":
      return timon.kit.apiError("integration_not_pr", out.reason);
    case "pr_repository_unknown":
      return timon.kit.apiError("pr_repository_unknown", out.reason);
    case "forge_read_failed":
      return timon.kit.apiError("forge_read_failed", out.reason, params);
    case "forge_account_mismatch":
      return timon.kit.apiError("forge_account_mismatch", out.reason, params);
    case "pr_review_running":
      return timon.kit.apiError("pr_review_running", out.reason);
  }
}
function guard(req, res, body) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return null;
  const params = Params3.safeParse(req.params);
  if (!params.success) {
    const detail = zodDetail2(params.error);
    res.status(400).json(timon.kit.apiError("pr_request_invalid", detail, { detail }));
    return null;
  }
  if (body) {
    const parsed = body.safeParse(req.body ?? {});
    if (!parsed.success) {
      const detail = zodDetail2(parsed.error);
      res.status(400).json(timon.kit.apiError("pr_request_invalid", detail, { detail }));
      return null;
    }
  }
  return params.data;
}
function failed(res, err) {
  console.error("[kanban] pull request read failed:", err.message);
  res.status(500).json(timon.kit.apiError("pr_read_failed", "the pull request could not be read"));
}
function query(req, res, schema) {
  const parsed = schema.safeParse(req.query);
  if (parsed.success) return parsed.data;
  const detail = zodDetail2(parsed.error);
  res.status(400).json(timon.kit.apiError("pr_request_invalid", detail, { detail }));
  return null;
}
function registerExternalPrRoutes(app, deps = {}) {
  app.get("/api/projects/:slug/pull-requests", async (req, res) => {
    const p = guard(req, res);
    if (!p) return;
    try {
      const out = await timon.forge.listPullRequests(p.slug, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody2(out));
        return;
      }
      const links = timon.forge.pullRequestLinks(p.slug, out.repo, out.pulls, timon.identity.viewerFromRequest(req));
      const setting = timon.forge.readProjectIntegration(p.slug).integration;
      res.json({
        repo: out.repo,
        pulls: out.pulls.map((pull) => ({
          ...pull,
          links: links.get(pull.number),
          gestures: timon.forge.branchGestures(out.repo, pull, setting)
        }))
      });
    } catch (err) {
      failed(res, err);
    }
  });
  app.get("/api/projects/:slug/pull-requests/:number", async (req, res) => {
    const p = guard(req, res);
    if (!p || p.number === void 0) return;
    const q = query(req, res, PageQuery);
    if (!q) return;
    try {
      const out = await timon.forge.readPullRequestPage(p.slug, p.number, deps, { fresh: q.fresh === "1", updatedAt: q.updated ?? null });
      if (!out.ok) {
        res.status(out.status).json(refusalBody2(out));
        return;
      }
      res.json({ pull: out.view, cached: out.cached });
    } catch (err) {
      failed(res, err);
    }
  });
  app.get("/api/projects/:slug/pull-requests/:number/check-log", async (req, res) => {
    const p = guard(req, res);
    if (!p || p.number === void 0) return;
    const q = query(req, res, CheckLogQuery);
    if (!q) return;
    try {
      const out = await timon.forge.readCheckLog(p.slug, q.url, deps);
      if (out.ok) {
        res.json({ log: out.log });
        return;
      }
      if (out.code === "check_log_unavailable") {
        res.status(out.status).json(timon.kit.apiError("forge_read_failed", out.reason, { detail: out.reason }));
        return;
      }
      res.status(out.status).json(refusalBody2(out));
    } catch (err) {
      failed(res, err);
    }
  });
  app.get("/api/projects/:slug/pull-requests/:number/diff", async (req, res) => {
    const p = guard(req, res);
    if (!p || p.number === void 0) return;
    try {
      const out = await timon.forge.readPullRequestDiff(p.slug, p.number, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody2(out));
        return;
      }
      res.json({ diff: out.diff, truncated: out.truncated });
    } catch (err) {
      failed(res, err);
    }
  });
  app.post("/api/projects/:slug/pull-requests/:number/review", async (req, res) => {
    const p = guard(req, res, PrepareBody);
    if (!p || p.number === void 0) return;
    try {
      const out = await timon.forge.prepareReview(p.slug, p.number, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody2(out));
        return;
      }
      res.json({ review: out.review, brief: out.brief });
    } catch (err) {
      failed(res, err);
    }
  });
}
var z9, Params3, PrepareBody, PageQuery, CheckLogQuery;
var init_external_pr_routes = __esm({
  "src/external-pr-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z9 } = timon.kit);
    Params3 = z9.object({
      slug: z9.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/i, "a project slug"),
      number: z9.coerce.number().int().positive().max(1e9).optional()
    });
    PrepareBody = z9.object({}).strict();
    PageQuery = z9.object({
      fresh: z9.enum(["0", "1"]).optional(),
      updated: z9.string().max(40).regex(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/).optional()
    });
    CheckLogQuery = z9.object({
      url: z9.string().max(500).url().refine((u) => u.startsWith("https://"), "an https address")
    });
  }
});

// src/landing-routes.ts
function zodDetail3(err) {
  return err.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function invalid(res, detail) {
  res.status(400).json(timon.kit.apiError("landing_request_invalid", detail, { detail }));
}
function landingForRoute(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  const id = Id.safeParse(req.params.id);
  if (!id.success) {
    invalid(res, zodDetail3(id.error));
    return null;
  }
  const row = timon.kanban.db.getIntegrationById(id.data);
  if (!row || !timon.forge.integrationVisibleTo(timon.identity.viewerFromRequest(req), row)) {
    res.status(404).json(timon.kit.apiError("landing_not_found", "no job with this id"));
    return null;
  }
  return row;
}
function repairRefusal(code, reason) {
  const params = { detail: reason };
  switch (code) {
    case "landing_repair_refused":
      return timon.kit.apiError("landing_repair_refused", reason, params);
    case "landing_repair_cap":
      return timon.kit.apiError("landing_repair_cap", reason, params);
    case "landing_repair_busy":
      return timon.kit.apiError("landing_repair_busy", reason, params);
    case "landing_repair_unavailable":
      return timon.kit.apiError("landing_repair_unavailable", reason, params);
  }
}
function landingToLand(req, res) {
  const id = Id.safeParse(req.params.id);
  if (!id.success) {
    invalid(res, zodDetail3(id.error));
    return null;
  }
  const viewer = timon.identity.viewerFromRequest(req);
  const notFound = () => {
    res.status(404).json(timon.kit.apiError("landing_not_found", "no job with this id"));
    return null;
  };
  const direct = timon.kanban.db.getIntegrationById(id.data);
  if (direct) return timon.forge.integrationVisibleTo(viewer, direct) ? direct : notFound();
  const seriesId = timon.kanban.resolveSeriesId(id.data, req.header("X-TIMON-Mission") ?? void 0);
  const rows = seriesId ? timon.kanban.db.listIntegrationsBySeries(seriesId).filter((r) => timon.forge.integrationVisibleTo(viewer, r)) : [];
  if (rows.length === 0) return notFound();
  if (rows.length > 1) {
    const reason = `the series has several jobs (${rows.map((r) => r.branch).join(", ")}): land one by its id`;
    res.status(409).json(timon.kit.apiError("landing_refused", reason, { detail: reason }));
    return null;
  }
  return rows[0];
}
function landRefusal(code, reason, files) {
  const params = { detail: reason };
  const extra = files ? { files } : {};
  switch (code) {
    case "landing_refused":
      return { ...timon.kit.apiError("landing_refused", reason, params), ...extra };
    case "landing_busy":
      return { ...timon.kit.apiError("landing_busy", reason, params), ...extra };
    case "landing_job_running":
      return { ...timon.kit.apiError("landing_job_running", reason, params), ...extra };
    case "landing_conflict":
      return { ...timon.kit.apiError("landing_conflict", reason, params), ...extra };
    case "landing_target_dirty":
      return { ...timon.kit.apiError("landing_target_dirty", reason, params), ...extra };
    case "landing_move_failed":
      return { ...timon.kit.apiError("landing_move_failed", reason, params), ...extra };
  }
}
function failed2(res, what, err) {
  console.error(`[kanban] ${what} failed:`, err.message);
  res.status(500).json(timon.kit.apiError("landing_request_failed", "the landing of the job could not be read"));
}
function registerLandingRoutes(app, deps = {}) {
  app.get("/api/kanban/landings", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    const query2 = ListQuery.safeParse(req.query);
    if (!query2.success) {
      invalid(res, zodDetail3(query2.error));
      return;
    }
    try {
      const viewer = timon.identity.viewerFromRequest(req);
      res.json({ landings: timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks(timon.forge.listIntegrationViews(query2.data, viewer), viewer))) });
    } catch (err) {
      failed2(res, "listing the landings", err);
    }
  });
  app.get("/api/kanban/landings/:id", (req, res) => {
    const row = landingForRoute(req, res);
    if (!row) return;
    try {
      const [landing] = timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks([timon.forge.integrationView(row)], timon.identity.viewerFromRequest(req))));
      res.json({ landing });
    } catch (err) {
      failed2(res, "reading the links of a job", err);
    }
  });
  app.post("/api/kanban/landings/:id/checks", async (req, res) => {
    const row = landingForRoute(req, res);
    if (!row) return;
    const body = EmptyBody.safeParse(req.body ?? {});
    if (!body.success) {
      invalid(res, zodDetail3(body.error));
      return;
    }
    try {
      const out = await timon.forge.refreshIntegrationChecks(row, deps);
      if (!out.ok) {
        const status = out.code === "checks_not_applicable" ? 409 : 502;
        res.status(status).json(timon.kit.apiError("landing_checks_unavailable", out.reason, { detail: out.reason }));
        return;
      }
      const [landing] = timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks([out.integration], timon.identity.viewerFromRequest(req))));
      res.json({ landing, fresh: out.fresh });
    } catch (err) {
      failed2(res, "reading the checks of a pull request", err);
    }
  });
  app.post("/api/kanban/landings/:id/preview", async (req, res) => {
    const row = landingForRoute(req, res);
    if (!row) return;
    const body = PreviewBody.safeParse(req.body ?? {});
    if (!body.success) {
      invalid(res, zodDetail3(body.error));
      return;
    }
    try {
      const preview2 = await timon.forge.previewIntegration(row, {
        ...body.data,
        prechecks: timon.identity.requestHasPermission(req, "projects:manage")
      }, deps);
      res.json(preview2);
    } catch (err) {
      failed2(res, "previewing a pull request", err);
    }
  });
  app.post("/api/kanban/landings/:id/repairs", async (req, res) => {
    const auth = timon.identity.requireAuth(req, res);
    if (!auth) return;
    if (!timon.identity.isPersonAuth(auth) || !auth.user) {
      res.status(403).json(timon.kit.apiError("person_required", "a repair of a pull request is asked for by a signed-in person"));
      return;
    }
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const row = landingForRoute(req, res);
    if (!row) return;
    const body = RepairBody.safeParse(req.body ?? {});
    if (!body.success) {
      invalid(res, zodDetail3(body.error));
      return;
    }
    try {
      const out = await timon.forge.requestRepair(row, body.data.kind, auth.user.id, deps);
      if (!out.ok) {
        res.status(out.status).json(repairRefusal(out.code, out.reason));
        return;
      }
      timon.identity.auditRequest(req, "integration.repair_requested", `${row.branch}:${body.data.kind}`);
      const fresh = timon.kanban.db.getIntegrationById(row.id) ?? row;
      const [landing] = timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks([timon.forge.integrationView(fresh)], timon.identity.viewerFromRequest(req))));
      res.status(201).json({ repair: out.repair, task_id: out.task_id, landing });
    } catch (err) {
      failed2(res, "asking for a repair", err);
    }
  });
  app.post("/api/kanban/landings/:id/land", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const row = landingToLand(req, res);
    if (!row) return;
    const body = LandBody.safeParse(req.body ?? {});
    if (!body.success) {
      invalid(res, zodDetail3(body.error));
      return;
    }
    try {
      const out = await timon.forge.landIntegrationBranch(row, body.data, deps);
      if (!out.ok) {
        if (timon.forge.isPrRefusal(out)) {
          res.status(out.status).json({ ...refusalBody(out.code, out.reason), ...out.checks ? { checks: out.checks } : {} });
        } else {
          res.status(out.status).json(landRefusal(out.code, out.reason, out.files));
        }
        return;
      }
      if (!out.already) {
        const event = out.outcome === "merged" ? "integration.landed" : out.updated ? "integration.pr_updated" : "integration.pr_opened";
        timon.identity.auditRequest(req, event, row.branch);
      }
      const fresh = timon.kanban.db.getIntegrationById(row.id) ?? row;
      const [landing] = timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks([timon.forge.integrationView(fresh)], timon.identity.viewerFromRequest(req))));
      res.json({ ...out, landing });
    } catch (err) {
      failed2(res, "landing a job", err);
    }
  });
  app.post("/api/kanban/landings/:id/reconcile", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const row = landingToLand(req, res);
    if (!row) return;
    const body = EmptyBody.safeParse(req.body ?? {});
    if (!body.success) {
      invalid(res, zodDetail3(body.error));
      return;
    }
    try {
      const out = await timon.forge.reconcilePullRequest(
        { target: "integration", id: row.id },
        deps.notify && !deps.notifyMerged ? { ...deps, notifyMerged: deps.notify } : deps
      );
      if (!out.ok) {
        res.status(out.status).json(refusalBody(out.code, out.reason));
        return;
      }
      if (!out.existing) {
        timon.identity.auditRequest(req, "integration.pr_reconciled", `${out.repository}#${out.pr.number}`);
      }
      const fresh = timon.kanban.db.getIntegrationById(row.id) ?? row;
      const [landing] = timon.forge.withKeptState(timon.forge.withRepairs(timon.forge.withJobLinks([timon.forge.integrationView(fresh)], timon.identity.viewerFromRequest(req))));
      res.json({ ...out, landing });
    } catch (err) {
      failed2(res, "reconciling a pull request", err);
    }
  });
}
var z10, Id, ListQuery, PreviewBody, EmptyBody, RepairBody, LandBody;
var init_landing_routes = __esm({
  "src/landing-routes.ts"() {
    "use strict";
    init_pr_routes();
    init_timon();
    ({ z: z10 } = timon.kit);
    Id = z10.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/, "an id");
    ListQuery = z10.object({
      project: z10.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/i, "a project slug").optional(),
      series: Id.optional(),
      todo: z10.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional()
    }).strict();
    PreviewBody = z10.object({
      title: z10.string().max(256).optional(),
      body: z10.string().max(16e3).optional()
    }).strict();
    EmptyBody = z10.object({}).strict();
    RepairBody = z10.object({ kind: z10.enum(timon.forge.REPAIR_KINDS) }).strict();
    LandBody = z10.object({
      title: z10.string().trim().min(1).max(256).optional(),
      body: z10.string().max(16e3).optional()
    }).strict();
  }
});

// src/forge-proposal-routes.ts
function zodDetail4(err) {
  return err.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function refusalBody3(out) {
  const params = { detail: out.reason };
  const extra = out.proposal ? { proposal: out.proposal } : {};
  switch (out.code) {
    case "project_not_found":
      return { ...timon.kit.apiError("project_not_found", out.reason), ...extra };
    case "integration_invalid":
      return { ...timon.kit.apiError("integration_invalid", out.reason, params), ...extra };
    case "integration_not_pr":
      return { ...timon.kit.apiError("integration_not_pr", out.reason), ...extra };
    case "pr_repository_unknown":
      return { ...timon.kit.apiError("pr_repository_unknown", out.reason), ...extra };
    case "forge_proposal_not_found":
      return { ...timon.kit.apiError("forge_proposal_not_found", out.reason), ...extra };
    case "forge_proposal_invalid":
      return { ...timon.kit.apiError("forge_proposal_invalid", out.reason, params), ...extra };
    case "forge_proposal_closed":
      return { ...timon.kit.apiError("forge_proposal_closed", out.reason), ...extra };
    case "forge_proposal_busy":
      return { ...timon.kit.apiError("forge_proposal_busy", out.reason), ...extra };
    case "forge_proposal_repository_changed":
      return { ...timon.kit.apiError("forge_proposal_repository_changed", out.reason, params), ...extra };
    case "forge_account_unset":
      return { ...timon.kit.apiError("forge_account_unset", out.reason), ...extra };
    case "forge_account_unknown":
      return { ...timon.kit.apiError("forge_account_unknown", out.reason, params), ...extra };
    case "forge_account_mismatch":
      return { ...timon.kit.apiError("forge_account_mismatch", out.reason, params), ...extra };
    case "forge_publish_failed":
      return { ...timon.kit.apiError("forge_publish_failed", out.reason, params), ...extra };
    case "forge_proposal_not_editable":
      return { ...timon.kit.apiError("forge_proposal_not_editable", out.reason), ...extra };
    case "forge_read_failed":
      return { ...timon.kit.apiError("forge_read_failed", out.reason, params), ...extra };
    case "forge_pull_closed":
      return { ...timon.kit.apiError("forge_pull_closed", out.reason, params), ...extra };
    case "forge_pull_not_behind":
      return { ...timon.kit.apiError("forge_pull_not_behind", out.reason, params), ...extra };
    case "forge_pull_not_conflicting":
      return { ...timon.kit.apiError("forge_pull_not_conflicting", out.reason, params), ...extra };
    case "forge_pull_not_fork":
      return { ...timon.kit.apiError("forge_pull_not_fork", out.reason), ...extra };
    case "forge_head_unknown":
      return { ...timon.kit.apiError("forge_head_unknown", out.reason), ...extra };
    case "forge_head_moved":
      return { ...timon.kit.apiError("forge_head_moved", out.reason), ...extra };
    case "forge_branch_not_modifiable":
      return { ...timon.kit.apiError("forge_branch_not_modifiable", out.reason, params), ...extra };
    case "forge_branch_conflict":
      return { ...timon.kit.apiError("forge_branch_conflict", out.reason), ...extra };
    case "forge_branch_forbidden":
      return { ...timon.kit.apiError("forge_branch_forbidden", out.reason, params), ...extra };
    case "forge_push_rejected":
      return { ...timon.kit.apiError("forge_push_rejected", out.reason, params), ...extra };
    case "forge_conflict_changed":
      return { ...timon.kit.apiError("forge_conflict_changed", out.reason, params), ...extra };
    case "conflict_resolution_disabled":
      return { ...timon.kit.apiError("conflict_resolution_disabled", out.reason), ...extra };
    case "conflict_not_found":
      return { ...timon.kit.apiError("conflict_not_found", out.reason), ...extra };
    case "conflict_closed":
      return { ...timon.kit.apiError("conflict_closed", out.reason, params), ...extra };
    case "conflict_invalid":
      return { ...timon.kit.apiError("conflict_invalid", out.reason, params), ...extra };
    case "conflict_git_unavailable":
      return { ...timon.kit.apiError("conflict_git_unavailable", out.reason, params), ...extra };
    case "conflict_fetch_failed":
      return { ...timon.kit.apiError("conflict_fetch_failed", out.reason, params), ...extra };
    case "conflict_fetch_too_large":
      return { ...timon.kit.apiError("conflict_fetch_too_large", out.reason, params), ...extra };
    case "conflict_none":
      return { ...timon.kit.apiError("conflict_none", out.reason), ...extra };
    case "conflict_unsupported":
      return { ...timon.kit.apiError("conflict_unsupported", out.reason, params), ...extra };
    case "conflict_markers_left":
      return { ...timon.kit.apiError("conflict_markers_left", out.reason, params), ...extra };
    case "conflict_unresolved":
      return { ...timon.kit.apiError("conflict_unresolved", out.reason, params), ...extra };
    case "conflict_outside_files":
      return { ...timon.kit.apiError("conflict_outside_files", out.reason, params), ...extra };
    case "conflict_suggest_unavailable":
      return { ...timon.kit.apiError("conflict_suggest_unavailable", out.reason, params), ...extra };
    case "conflict_suggest_failed":
      return { ...timon.kit.apiError("conflict_suggest_failed", out.reason, params), ...extra };
  }
}
function parseParams(req, res) {
  const params = Params4.safeParse(req.params);
  if (!params.success) {
    const detail = zodDetail4(params.error);
    res.status(400).json(timon.kit.apiError("forge_proposal_invalid", detail, { detail }));
    return null;
  }
  return params.data;
}
function parseBody(req, res, schema) {
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const detail = zodDetail4(parsed.error);
    res.status(400).json(timon.kit.apiError("forge_proposal_invalid", detail, { detail }));
    return null;
  }
  return parsed.data;
}
function reader(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return null;
  return parseParams(req, res);
}
function personAt(req, res) {
  const auth = timon.identity.requireAuth(req, res);
  if (!auth) return null;
  if (!timon.identity.isPersonAuth(auth) || !auth.user) {
    res.status(403).json(timon.kit.apiError("person_required", "a publication on GitHub is proposed and validated by a signed-in person"));
    return null;
  }
  if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return null;
  return { userId: auth.user.id };
}
function person2(req, res) {
  const who = personAt(req, res);
  if (!who) return null;
  const params = parseParams(req, res);
  return params ? { ...params, userId: who.userId } : null;
}
function publisher(req, res) {
  const auth = timon.identity.requireAuth(req, res);
  if (!auth) return null;
  if (!timon.identity.isSessionAuth(auth) || !auth.user) {
    res.status(403).json(timon.kit.apiError("person_required", "a publication on GitHub is validated from a signed-in session of this app, not from a paired device"));
    return null;
  }
  if (timon.identity.rejectIfDenied(req, res, "forge:publish")) return null;
  const params = parseParams(req, res);
  return params ? { ...params, userId: auth.user.id } : null;
}
function failed3(res, err) {
  console.error("[kanban] forge proposal request failed:", err.name);
  res.status(500).json(timon.kit.apiError("forge_proposal_failed", "the proposal could not be handled"));
}
function registerForgeProposalRoutes(app, deps = {}) {
  app.get("/api/projects/:slug/forge-proposals", (req, res) => {
    const p = reader(req, res);
    if (!p) return;
    const query2 = ListQuery2.safeParse(req.query ?? {});
    if (!query2.success) {
      const detail = zodDetail4(query2.error);
      res.status(400).json(timon.kit.apiError("forge_proposal_invalid", detail, { detail }));
      return;
    }
    try {
      res.json({ proposals: timon.forge.listForgeProposals(p.slug, query2.data.state).map(timon.forge.viewOf) });
    } catch (err) {
      failed3(res, err);
    }
  });
  app.get("/api/projects/:slug/forge-proposals/:id", (req, res) => {
    const p = reader(req, res);
    if (!p?.id) return;
    const row = timon.forge.getForgeProposal(p.slug, p.id);
    if (!row) {
      res.status(404).json(timon.kit.apiError("forge_proposal_not_found", "no proposal has this id in this project"));
      return;
    }
    res.json({ proposal: timon.forge.viewOf(row) });
  });
  app.post("/api/projects/:slug/forge-proposals", (req, res) => {
    const p = person2(req, res);
    if (!p) return;
    const body = parseBody(req, res, CreateBody);
    if (!body) return;
    try {
      const out = timon.forge.proposeForgeWrite({
        project: p.slug,
        kind: body.kind,
        target: body.target,
        body: body.body,
        trigger: "person",
        createdBy: p.userId
      }, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      if (out.created) timon.identity.auditRequest(req, "forge.proposal_created", `${p.slug}:${out.proposal.id}`);
      res.status(out.created ? 201 : 200).json({ proposal: timon.forge.viewOf(out.proposal), created: out.created });
    } catch (err) {
      failed3(res, err);
    }
  });
  app.patch("/api/projects/:slug/forge-proposals/:id", (req, res) => {
    const p = person2(req, res);
    if (!p?.id) return;
    const body = parseBody(req, res, EditBody);
    if (!body) return;
    try {
      const out = timon.forge.editForgeProposal(p.slug, p.id, body.body, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      res.json({ proposal: timon.forge.viewOf(out.proposal) });
    } catch (err) {
      failed3(res, err);
    }
  });
  app.post("/api/projects/:slug/forge-proposals/:id/publish", async (req, res) => {
    const p = publisher(req, res);
    if (!p?.id) return;
    const body = parseBody(req, res, PublishBody);
    if (!body) return;
    try {
      const out = await timon.forge.publishForgeProposal(p.slug, p.id, p.userId, body.body, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      if (!out.already) timon.identity.auditRequest(req, "forge.proposal_published", `${p.slug}:${p.id}`);
      res.json({ proposal: timon.forge.viewOf(out.proposal), already: out.already });
    } catch (err) {
      failed3(res, err);
    }
  });
  app.post("/api/projects/:slug/forge-proposals/:id/discard", (req, res) => {
    const p = person2(req, res);
    if (!p?.id) return;
    if (!parseBody(req, res, DiscardBody)) return;
    try {
      const out = timon.forge.discardForgeProposal(p.slug, p.id, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      timon.identity.auditRequest(req, "forge.proposal_discarded", `${p.slug}:${p.id}`);
      res.json({ proposal: timon.forge.viewOf(out.proposal) });
    } catch (err) {
      failed3(res, err);
    }
  });
}
var z11, Params4, ListQuery2, Body, CreateBody, EditBody, PublishBody, DiscardBody;
var init_forge_proposal_routes = __esm({
  "src/forge-proposal-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z11 } = timon.kit);
    Params4 = z11.object({
      slug: z11.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/i, "a project slug"),
      id: z11.uuid().optional()
    });
    ListQuery2 = z11.object({ state: z11.enum(timon.forge.FORGE_PROPOSAL_STATES).optional() }).strict();
    Body = z11.string().max(timon.forge.FORGE_PROPOSAL_BODY_LIMIT);
    CreateBody = z11.object({
      kind: z11.literal("comment"),
      target: z11.object({
        type: z11.enum(timon.forge.FORGE_PROPOSAL_TARGETS),
        number: z11.number().int().positive().max(1e9)
      }).strict(),
      body: Body
    }).strict();
    EditBody = z11.object({ body: Body }).strict();
    PublishBody = z11.object({ body: Body.optional() }).strict();
    DiscardBody = z11.object({}).strict();
  }
});

// src/forge-branch-routes.ts
function zodDetail5(err) {
  return err.issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function invalid2(res, err) {
  const detail = zodDetail5(err);
  res.status(400).json(timon.kit.apiError("forge_proposal_invalid", detail, { detail }));
}
function pullRequest(req, res) {
  const who = personAt(req, res);
  if (!who) return null;
  const params = PullParams.safeParse(req.params);
  if (!params.success) {
    invalid2(res, params.error);
    return null;
  }
  const body = EmptyBody2.safeParse(req.body ?? {});
  if (!body.success) {
    invalid2(res, body.error);
    return null;
  }
  return { ...params.data, userId: who.userId };
}
function conflictWrite(req, res, schema) {
  const who = personAt(req, res);
  if (!who) return null;
  const params = ConflictParams.safeParse(req.params);
  if (!params.success) {
    invalid2(res, params.error);
    return null;
  }
  const body = schema.safeParse(req.body ?? {});
  if (!body.success) {
    invalid2(res, body.error);
    return null;
  }
  return { ...params.data, userId: who.userId, body: body.data };
}
function failed4(res, err) {
  console.error("[kanban] branch request failed:", err.name);
  res.status(500).json(timon.kit.apiError("forge_proposal_failed", "the proposal could not be handled"));
}
function registerForgeBranchRoutes(app, deps = {}) {
  app.post("/api/projects/:slug/pull-requests/:number/update-branch", async (req, res) => {
    const p = pullRequest(req, res);
    if (!p) return;
    try {
      const out = await timon.forge.proposeBranchUpdate(p.slug, p.number, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      if (out.created) timon.identity.auditRequest(req, "forge.branch_update_proposed", `${p.slug}:${out.proposal.id}`);
      res.status(out.created ? 201 : 200).json({ proposal: timon.forge.viewOf(out.proposal), created: out.created });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.post("/api/projects/:slug/pull-requests/:number/conflict/ask", async (req, res) => {
    const p = pullRequest(req, res);
    if (!p) return;
    try {
      const out = await timon.forge.proposeAskContributor(p.slug, p.number, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      if (out.created) timon.identity.auditRequest(req, "forge.conflict_ask_proposed", `${p.slug}:${out.proposal.id}`);
      res.status(out.created ? 201 : 200).json({ proposal: timon.forge.viewOf(out.proposal), created: out.created });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.post("/api/projects/:slug/pull-requests/:number/conflict", async (req, res) => {
    const p = pullRequest(req, res);
    if (!p) return;
    try {
      const out = await timon.forge.prepareConflict(p.slug, p.number, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      if (out.created) timon.identity.auditRequest(req, "forge.conflict_prepared", `${p.slug}:${out.row.id}`);
      res.status(out.created ? 201 : 200).json({ conflict: await timon.forge.conflictView(out.row, deps), created: out.created });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.get("/api/projects/:slug/forge-conflicts/:id", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = ConflictParams.safeParse(req.params);
    if (!params.success) {
      invalid2(res, params.error);
      return;
    }
    try {
      const row = timon.forge.getForgeConflict(params.data.slug, params.data.id);
      if (!row) {
        res.status(404).json(timon.kit.apiError("conflict_not_found", "no conflict resolution has this id in this project"));
        return;
      }
      res.json({ conflict: await timon.forge.conflictView(row, deps), diff: await timon.forge.resolutionDiff(row, deps) });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.put("/api/projects/:slug/forge-conflicts/:id/files", async (req, res) => {
    const p = conflictWrite(req, res, FileBody);
    if (!p) return;
    try {
      const out = await timon.forge.resolveConflictFile(p.slug, p.id, p.body, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      res.json({ conflict: await timon.forge.conflictView(out.row, deps) });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.post("/api/projects/:slug/forge-conflicts/:id/suggest", async (req, res) => {
    const p = conflictWrite(req, res, SuggestBody);
    if (!p) return;
    try {
      const out = await timon.forge.suggestConflictResolution(p.slug, p.id, p.body.path, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      timon.identity.auditRequest(req, "forge.conflict_suggested", `${p.slug}:${p.id}`);
      res.json({ path: p.body.path, text: out.text });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.post("/api/projects/:slug/forge-conflicts/:id/propose", async (req, res) => {
    const p = conflictWrite(req, res, EmptyBody2);
    if (!p) return;
    try {
      const out = await timon.forge.proposeConflictResolution(p.slug, p.id, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      timon.identity.auditRequest(req, "forge.conflict_proposed", `${p.slug}:${out.proposal.id}`);
      res.status(201).json({ conflict: await timon.forge.conflictView(out.row, deps), proposal: timon.forge.viewOf(out.proposal), diff: out.diff });
    } catch (err) {
      failed4(res, err);
    }
  });
  app.post("/api/projects/:slug/forge-conflicts/:id/discard", (req, res) => {
    const p = conflictWrite(req, res, EmptyBody2);
    if (!p) return;
    try {
      const out = timon.forge.discardConflict(p.slug, p.id, p.userId, deps);
      if (!out.ok) {
        res.status(out.status).json(refusalBody3(out));
        return;
      }
      timon.identity.auditRequest(req, "forge.conflict_discarded", `${p.slug}:${p.id}`);
      res.json({ state: out.row.state });
    } catch (err) {
      failed4(res, err);
    }
  });
}
var z12, PullParams, ConflictParams, EmptyBody2, PathField, FileBody, SuggestBody;
var init_forge_branch_routes = __esm({
  "src/forge-branch-routes.ts"() {
    "use strict";
    init_forge_proposal_routes();
    init_timon();
    ({ z: z12 } = timon.kit);
    PullParams = z12.object({
      slug: z12.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/i, "a project slug"),
      number: z12.coerce.number().int().positive().max(1e9)
    });
    ConflictParams = z12.object({
      slug: z12.string().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/i, "a project slug"),
      id: z12.uuid()
    });
    EmptyBody2 = z12.object({}).strict();
    PathField = z12.string().min(1).max(4096);
    FileBody = z12.discriminatedUnion("choice", [
      z12.object({ path: PathField, choice: z12.literal("contributor") }).strict(),
      z12.object({ path: PathField, choice: z12.literal("target") }).strict(),
      // Bytes are checked again once decoded; characters bound the body first.
      z12.object({ path: PathField, choice: z12.literal("text"), text: z12.string().max(timon.forge.MAX_CONFLICT_FILE_BYTES) }).strict()
    ]);
    SuggestBody = z12.object({ path: PathField }).strict();
  }
});

// src/forge-avatar-routes.ts
function registerForgeAvatarRoutes(app, deps = {}) {
  app.get("/api/forge/avatar", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError("person_required", "a picture is served to a signed-in person"));
      return;
    }
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const query2 = AvatarQuery.safeParse(req.query);
    if (!query2.success) {
      res.status(400).json(timon.kit.apiError("avatar_url_refused", "only a picture of avatars.githubusercontent.com is served"));
      return;
    }
    try {
      const out = await timon.forge.readForgeAvatar(query2.data.url, deps);
      if (!out.ok) {
        res.status(out.status).json(out.code === "avatar_url_refused" ? timon.kit.apiError("avatar_url_refused", out.reason) : timon.kit.apiError("avatar_unavailable", out.reason));
        return;
      }
      res.set({
        "content-type": out.avatar.mime,
        "content-length": String(out.avatar.bytes.length),
        // Private: the answer depends on who asked. Short: a new picture shows within minutes.
        "cache-control": `private, max-age=${Math.floor(timon.forge.AVATAR_CACHE_MS / 1e3)}`,
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
        "cross-origin-resource-policy": "same-origin"
      });
      res.end(out.avatar.bytes);
    } catch (err) {
      console.error("[kanban] forge avatar failed:", err.message);
      res.status(502).json(timon.kit.apiError("avatar_unavailable", "the picture could not be downloaded"));
    }
  });
}
var z13, AvatarQuery;
var init_forge_avatar_routes = __esm({
  "src/forge-avatar-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z13 } = timon.kit);
    AvatarQuery = z13.object({ url: z13.string().min(1).max(500) }).strict();
  }
});

// src/kanban-pipeline-routes.ts
function readable(req, res) {
  if (!timon.identity.requireAuth(req, res)) return false;
  return !timon.identity.rejectIfDenied(req, res, "kanban:read");
}
function writable(req, res, what = "a Kanban pipeline") {
  const auth = timon.identity.requireAuth(req, res);
  if (!auth) return false;
  if (auth.missionId != null) {
    timon.identity.forbidden(req, res, {
      kind: "permission",
      permission: timon.kanban.KANBAN_PIPELINES_MANAGE,
      reason: `a mission never writes ${what}`,
      hint: "Propose it instead (kanban_pipeline_propose, kanban_step_propose): the user creates it from a card in the conversation."
    });
    return false;
  }
  return !timon.identity.rejectIfDenied(req, res, timon.kanban.KANBAN_PIPELINES_MANAGE);
}
function sentSteps(body) {
  return body && typeof body === "object" ? body.steps : void 0;
}
function answerError2(req, res, err, steps) {
  if (err instanceof timon.kanban.KanbanPipelineError) {
    switch (err.code) {
      case "denied":
        timon.identity.rejectOverride(req, res, "kanban_pipeline.override_denied", null, err.message);
        return;
      case "invalid": {
        const issues = timon.kanban.locatedIssues(err.issues, steps);
        const detail = issues.length ? timon.kanban.describeIssues(issues) : err.message;
        res.status(400).json({ ...timon.kit.apiError("kanban_pipeline_invalid", `invalid pipeline: ${detail}`, { detail }), issues });
        return;
      }
      case "not_found":
        res.status(404).json(timon.kit.apiError("kanban_pipeline_not_found", "Kanban pipeline not found"));
        return;
      case "forbidden":
        res.status(403).json(timon.kit.apiError("kanban_pipeline_read_only", err.message, { detail: err.message }));
        return;
      case "conflict":
        res.status(409).json(timon.kit.apiError("kanban_pipeline_conflict", err.message, { detail: err.message }));
        return;
    }
  }
  const kind = err instanceof Error ? err.name : typeof err;
  console.error(`[kanban] Kanban pipeline request failed (${kind})`);
  res.status(500).json(timon.kit.apiError("kanban_pipeline_failed", "the Kanban pipeline request failed"));
}
function view(pipeline) {
  return {
    ...pipeline.definition,
    builtin: pipeline.builtin,
    owner_user_id: pipeline.owner_user_id,
    created_at: pipeline.created_at,
    updated_at: pipeline.updated_at
  };
}
function projectOf(req) {
  const parsed = projectQuery.safeParse(req.query.project);
  if (!parsed.success) return null;
  for (const slug of [parsed.data, parsed.data.toLowerCase()]) if (timon.kanban.db.getProjectRow(slug)) return slug;
  return null;
}
function agentProjectOf(req) {
  const agent = agentQuery.safeParse(req.query.agent);
  if (!agent.success) return null;
  try {
    return timon.kanban.taskProjectSlug({}, timon.kanban.loadConfig(agent.data));
  } catch {
    return null;
  }
}
function availabilityJudge(req) {
  const project = projectOf(req);
  const agent = agentQuery.safeParse(req.query.agent);
  if (agent.success) return (def) => timon.kanban.taskPipelineAvailability(def, project, agent.data).unavailable;
  if (project) return (def) => timon.kanban.pipelineUnavailable(def, timon.kanban.pipelineProjectFor(def, project));
  return null;
}
function idParam(req) {
  return String(req.params.id ?? "");
}
function extensionsView() {
  return {
    kinds: timon.kanban.listRegisteredStepKinds().map((k) => ({
      kind: k.kind,
      plugin_id: k.pluginId,
      plugin_version: k.pluginVersion,
      label: k.label,
      description: k.description ?? null,
      scope: k.scope,
      config_fields: k.configFields,
      output_fields: k.outputFields,
      proofs: k.proofs,
      writes_remote: k.writesRemote
    })),
    proofs: timon.kanban.listRegisteredProofs().map((p) => ({
      proof: p.proof,
      plugin_id: p.pluginId,
      plugin_version: p.pluginVersion,
      label: p.label,
      description: p.description ?? null,
      field_type: p.fieldType,
      settings_fields: p.settingsFields
    }))
  };
}
function registerKanbanPipelineRoutes(app) {
  app.get("/api/kanban/pipeline-extensions", (req, res) => {
    if (!readable(req, res)) return;
    res.json(extensionsView());
  });
  app.get("/api/kanban/pipelines", (req, res) => {
    if (!readable(req, res)) return;
    const judge = availabilityJudge(req);
    const defaults = timon.kanban.projectsByDefaultPipeline();
    const named = projectOf(req);
    const project = named ?? agentProjectOf(req);
    const viewer = timon.identity.viewerFromRequest(req);
    const projectDefault = project ? timon.kanban.projectDefaultPipeline(project, timon.kanban.viewerPipelineLookup(viewer)) : null;
    res.json({
      pipelines: timon.kanban.listKanbanPipelines(viewer).map((pipeline) => {
        const unavailable = judge ? judge(pipeline.definition) : null;
        const shown = { ...view(pipeline), default_for: defaults.get(pipeline.definition.id) ?? [] };
        const withCrew = named ? { ...shown, crew: timon.kanban.accountCrew(pipeline.definition, timon.kanban.pipelineProjectFor(pipeline.definition, named), viewer?.id ?? null) } : shown;
        return unavailable ? { ...withCrew, unavailable } : withCrew;
      }),
      ...projectDefault && (projectDefault.pipeline || projectDefault.refusal) ? { project_default: projectDefault } : {}
    });
  });
  app.get("/api/kanban/pipelines/:id", (req, res) => {
    if (!readable(req, res)) return;
    const found = timon.kanban.getKanbanPipeline(idParam(req), timon.identity.viewerFromRequest(req));
    if (!found) {
      res.status(404).json(timon.kit.apiError("kanban_pipeline_not_found", "Kanban pipeline not found"));
      return;
    }
    const pipeline = { ...view(found), default_for: timon.kanban.projectsByDefaultPipeline().get(found.definition.id) ?? [] };
    const project = found.builtin ? null : projectOf(req);
    if (!project) {
      res.json({ pipeline });
      return;
    }
    const { effective, ...adjustment } = timon.kanban.readProjectAdjustment(project, found.definition.id, timon.identity.viewerFromRequest(req));
    res.json({ pipeline, adjustment, effective });
  });
  app.post("/api/kanban/pipelines", (req, res) => {
    if (!writable(req, res)) return;
    try {
      const created = timon.kanban.createKanbanPipeline(req.body, timon.identity.viewerFromRequest(req), timon.kanban.writeOptions(req));
      timon.identity.auditRequest(req, "kanban_pipeline.create", created.definition.id);
      timon.kanban.emitKanbanPipelineEvent({ kind: "kanban_pipeline_created", pipeline: created, origin: timon.kanban.writeOriginFromRequest(req) });
      res.status(201).json({ pipeline: view(created) });
    } catch (err) {
      answerError2(req, res, err, sentSteps(req.body));
    }
  });
  app.patch("/api/kanban/pipelines/:id", (req, res) => {
    if (!writable(req, res)) return;
    try {
      const updated = timon.kanban.updateKanbanPipeline(idParam(req), req.body, timon.identity.viewerFromRequest(req), timon.kanban.writeOptions(req));
      timon.identity.auditRequest(req, "kanban_pipeline.update", `${updated.definition.id} v${updated.definition.version}`);
      timon.kanban.emitKanbanPipelineEvent({ kind: "kanban_pipeline_updated", pipeline: updated, origin: timon.kanban.writeOriginFromRequest(req) });
      const unfit = timon.kanban.unfitAdjustments(updated.definition);
      res.json(unfit.length ? { pipeline: view(updated), adjustments_unfit: unfit } : { pipeline: view(updated) });
    } catch (err) {
      answerError2(req, res, err, sentSteps(req.body));
    }
  });
  app.post("/api/kanban/pipelines/:id/duplicate", (req, res) => {
    if (!writable(req, res)) return;
    try {
      const copy = timon.kanban.duplicateKanbanPipeline(idParam(req), req.body ?? {}, timon.identity.viewerFromRequest(req), timon.kanban.writeOptions(req));
      timon.identity.auditRequest(req, "kanban_pipeline.duplicate", `${idParam(req)} -> ${copy.definition.id}`);
      timon.kanban.emitKanbanPipelineEvent({ kind: "kanban_pipeline_created", pipeline: copy, origin: timon.kanban.writeOriginFromRequest(req) });
      res.status(201).json({ pipeline: view(copy) });
    } catch (err) {
      answerError2(req, res, err, timon.kanban.getKanbanPipeline(idParam(req), timon.identity.viewerFromRequest(req))?.definition.steps);
    }
  });
  app.delete("/api/kanban/pipelines/:id", (req, res) => {
    if (!writable(req, res)) return;
    try {
      const before = timon.kanban.getKanbanPipeline(idParam(req), timon.identity.viewerFromRequest(req));
      timon.kanban.deleteKanbanPipeline(idParam(req), timon.identity.viewerFromRequest(req));
      timon.identity.auditRequest(req, "kanban_pipeline.delete", idParam(req));
      if (before) timon.kanban.emitKanbanPipelineEvent({ kind: "kanban_pipeline_deleted", pipeline: before, origin: timon.kanban.writeOriginFromRequest(req) });
      res.json({ ok: true, id: idParam(req) });
    } catch (err) {
      answerError2(req, res, err, void 0);
    }
  });
}
var z14, projectQuery, agentQuery;
var init_kanban_pipeline_routes = __esm({
  "src/kanban-pipeline-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z14 } = timon.kit);
    projectQuery = z14.string().max(100).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);
    agentQuery = z14.string().max(200).refine(timon.kanban.isValidAgentName);
  }
});

// src/kanban-pipeline-adjustment-routes.ts
function projectParam(req, res) {
  const parsed = slugSchema.safeParse(req.params.slug);
  if (parsed.success) {
    for (const slug of [parsed.data, parsed.data.toLowerCase()]) if (timon.kanban.db.getProjectRow(slug)) return slug;
  }
  res.status(404).json(timon.kit.apiError("project_not_found", "project not found"));
  return null;
}
function idParam2(req) {
  return String(req.params.id ?? "");
}
function answerError3(req, res, err) {
  if (err instanceof timon.kanban.KanbanPipelineError) {
    switch (err.code) {
      case "denied":
        timon.identity.rejectOverride(req, res, "kanban_pipeline.override_denied", null, err.message);
        return;
      case "invalid": {
        const detail = err.issues.length ? timon.kanban.describeIssues(err.issues) : err.message;
        res.status(400).json({ ...timon.kit.apiError("kanban_pipeline_adjustment_invalid", `invalid adjustment: ${detail}`, { detail }), issues: err.issues });
        return;
      }
      case "not_found":
        res.status(404).json(timon.kit.apiError("kanban_pipeline_not_found", "Kanban pipeline not found"));
        return;
      case "forbidden":
        res.status(403).json(timon.kit.apiError("kanban_pipeline_read_only", err.message, { detail: err.message }));
        return;
      case "conflict":
        res.status(409).json(timon.kit.apiError("kanban_pipeline_conflict", err.message, { detail: err.message }));
        return;
    }
  }
  const kind = err instanceof Error ? err.name : typeof err;
  console.error(`[kanban] pipeline adjustment request failed (${kind})`);
  res.status(500).json(timon.kit.apiError("kanban_pipeline_adjustment_failed", "the pipeline adjustment request failed"));
}
function adjustable(req, res) {
  if (!writable(req, res, "a project's adjustment of a Kanban pipeline")) return false;
  return !timon.identity.rejectIfDenied(req, res, "projects:manage");
}
function registerKanbanPipelineAdjustmentRoutes(app) {
  app.get("/api/kanban/projects/:slug/pipeline-adjustments", (req, res) => {
    if (!readable(req, res)) return;
    const project = projectParam(req, res);
    if (!project) return;
    res.json({ adjustments: timon.kanban.listProjectAdjustments(project, timon.identity.viewerFromRequest(req)) });
  });
  app.get("/api/kanban/projects/:slug/pipeline-adjustments/:id", (req, res) => {
    if (!readable(req, res)) return;
    const project = projectParam(req, res);
    if (!project) return;
    try {
      const { effective, ...adjustment } = timon.kanban.readProjectAdjustment(project, idParam2(req), timon.identity.viewerFromRequest(req));
      res.json({ adjustment, effective });
    } catch (err) {
      answerError3(req, res, err);
    }
  });
  app.put("/api/kanban/projects/:slug/pipeline-adjustments/:id", (req, res) => {
    if (!adjustable(req, res)) return;
    const project = projectParam(req, res);
    if (!project) return;
    try {
      const { effective, ...adjustment } = timon.kanban.putProjectAdjustment(project, idParam2(req), req.body, timon.identity.viewerFromRequest(req), timon.kanban.writeOptions(req));
      timon.identity.auditRequest(req, "kanban_pipeline.adjust", `${project}/${idParam2(req)}`);
      res.json({ adjustment, effective });
    } catch (err) {
      answerError3(req, res, err);
    }
  });
  app.delete("/api/kanban/projects/:slug/pipeline-adjustments/:id", (req, res) => {
    if (!adjustable(req, res)) return;
    const project = projectParam(req, res);
    if (!project) return;
    try {
      const removed = timon.kanban.deleteProjectAdjustment(project, idParam2(req), timon.identity.viewerFromRequest(req));
      if (removed) timon.identity.auditRequest(req, "kanban_pipeline.adjust_reset", `${project}/${idParam2(req)}`);
      res.json({ ok: true, removed });
    } catch (err) {
      answerError3(req, res, err);
    }
  });
}
var z15, slugSchema;
var init_kanban_pipeline_adjustment_routes = __esm({
  "src/kanban-pipeline-adjustment-routes.ts"() {
    "use strict";
    init_kanban_pipeline_routes();
    init_timon();
    ({ z: z15 } = timon.kit);
    slugSchema = z15.string().max(100).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);
  }
});

// src/kanban-step-template-routes.ts
function describeIssues(issues) {
  return issues.map((i) => i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message).join("; ");
}
function answerError4(req, res, err) {
  if (err instanceof timon.kanban.KanbanPipelineError) {
    switch (err.code) {
      case "denied":
        timon.identity.rejectOverride(req, res, "kanban_step_template.override_denied", null, err.message);
        return;
      case "invalid": {
        const detail = err.issues.length ? describeIssues(err.issues) : err.message;
        res.status(400).json({ ...timon.kit.apiError("kanban_step_template_invalid", `invalid step template: ${detail}`, { detail }), issues: err.issues });
        return;
      }
      case "not_found":
        res.status(404).json(timon.kit.apiError("kanban_step_template_not_found", "Kanban step template not found"));
        return;
      case "forbidden":
        res.status(403).json(timon.kit.apiError("kanban_step_template_read_only", err.message, { detail: err.message }));
        return;
      case "conflict":
        res.status(409).json(timon.kit.apiError("kanban_step_template_conflict", err.message, { detail: err.message }));
        return;
    }
  }
  const kind = err instanceof Error ? err.name : typeof err;
  console.error(`[kanban] Kanban step template request failed (${kind})`);
  res.status(500).json(timon.kit.apiError("kanban_step_template_failed", "the Kanban step template request failed"));
}
function view2(t) {
  return { ...t.template, builtin: t.builtin, owner_user_id: t.owner_user_id, created_at: t.created_at, updated_at: t.updated_at };
}
function idParam3(req) {
  return String(req.params.id ?? "");
}
function registerKanbanStepTemplateRoutes(app) {
  app.get("/api/kanban/steps", (req, res) => {
    if (!readable(req, res)) return;
    res.json({ templates: timon.kanban.listStepTemplates(timon.identity.viewerFromRequest(req)).map(view2) });
  });
  app.get("/api/kanban/steps/:id", (req, res) => {
    if (!readable(req, res)) return;
    const version = versionQuery.safeParse(req.query.version);
    const template = timon.kanban.getStepTemplate(idParam3(req), timon.identity.viewerFromRequest(req), version.success ? version.data : null);
    if (!template) {
      res.status(404).json(timon.kit.apiError("kanban_step_template_not_found", "Kanban step template not found"));
      return;
    }
    res.json({ template: view2(template) });
  });
  app.post("/api/kanban/steps", (req, res) => {
    if (!writable(req, res, WHAT2)) return;
    try {
      const created = timon.kanban.createStepTemplate(req.body, timon.identity.viewerFromRequest(req), timon.kanban.stepTemplateWriteOptions(req));
      timon.identity.auditRequest(req, "kanban_step_template.create", created.template.id);
      res.status(201).json({ template: view2(created) });
    } catch (err) {
      answerError4(req, res, err);
    }
  });
  app.patch("/api/kanban/steps/:id", (req, res) => {
    if (!writable(req, res, WHAT2)) return;
    try {
      const updated = timon.kanban.updateStepTemplate(idParam3(req), req.body, timon.identity.viewerFromRequest(req), timon.kanban.stepTemplateWriteOptions(req));
      timon.identity.auditRequest(req, "kanban_step_template.update", `${updated.template.id} v${updated.template.version}`);
      res.json({ template: view2(updated) });
    } catch (err) {
      answerError4(req, res, err);
    }
  });
  app.post("/api/kanban/steps/:id/duplicate", (req, res) => {
    if (!writable(req, res, WHAT2)) return;
    try {
      const copy = timon.kanban.duplicateStepTemplate(idParam3(req), req.body ?? {}, timon.identity.viewerFromRequest(req), timon.kanban.stepTemplateWriteOptions(req));
      timon.identity.auditRequest(req, "kanban_step_template.duplicate", `${idParam3(req)} -> ${copy.template.id}`);
      res.status(201).json({ template: view2(copy) });
    } catch (err) {
      answerError4(req, res, err);
    }
  });
  app.delete("/api/kanban/steps/:id", (req, res) => {
    if (!writable(req, res, WHAT2)) return;
    try {
      timon.kanban.deleteStepTemplate(idParam3(req), timon.identity.viewerFromRequest(req));
      timon.identity.auditRequest(req, "kanban_step_template.delete", idParam3(req));
      res.json({ ok: true, id: idParam3(req) });
    } catch (err) {
      answerError4(req, res, err);
    }
  });
}
var z16, WHAT2, versionQuery;
var init_kanban_step_template_routes = __esm({
  "src/kanban-step-template-routes.ts"() {
    "use strict";
    init_kanban_pipeline_routes();
    init_timon();
    ({ z: z16 } = timon.kit);
    WHAT2 = "a Kanban step template";
    versionQuery = z16.coerce.number().int().min(1).max(999999999);
  }
});

// src/kanban-proposal-routes.ts
function registerKanbanProposalRoutes(app) {
  timon.kanban.registerKanbanProposalKinds();
  app.post("/api/kanban/pipeline-proposals", (req, res) => {
    if (!timon.identity.requireAuth(req, res) || timon.identity.rejectIfDenied(req, res, "kanban:read")) return;
    res.setHeader("Cache-Control", "no-store");
    const out = timon.kanban.proposePipeline(req, req.body);
    res.status(out.status).json(out.body);
  });
  app.post("/api/kanban/step-proposals", (req, res) => {
    if (!timon.identity.requireAuth(req, res) || timon.identity.rejectIfDenied(req, res, "kanban:read")) return;
    res.setHeader("Cache-Control", "no-store");
    const out = timon.kanban.proposeStepTemplate(req, req.body);
    res.status(out.status).json(out.body);
  });
  app.get("/api/kanban/proposals/:id", (req, res) => {
    const auth = timon.identity.requireAuth(req, res);
    if (!auth) return;
    res.setHeader("Cache-Control", "no-store");
    const id = ProposalId.safeParse(req.params.id);
    const row = id.success ? timon.kanban.db.getLayoutProposal(id.data.toLowerCase()) : void 0;
    const mine = !!row && (auth.missionId ? auth.missionId === row.mission_id : timon.identity.isPersonAuth(auth) && auth.user?.id === row.owner_user_id);
    const outcome = row && mine ? timon.kanban.kanbanProposalOutcome(row) : null;
    if (!outcome) {
      res.status(404).json(timon.kit.apiError("kanban_proposal_not_found", "Kanban proposal not found"));
      return;
    }
    res.json({ proposal: outcome });
  });
}
var z17, ProposalId;
var init_kanban_proposal_routes = __esm({
  "src/kanban-proposal-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z17 } = timon.kit);
    ProposalId = z17.uuid();
  }
});

// src/board.ts
var board_exports = {};
__export(board_exports, {
  start: () => start
});
function start(ctx) {
  registerRoutes(timon.http.router());
  registerRoutes2(timon.http.router());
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
  ctx.effect(() => timon.kanban.startDispatcher(timon.kanban.settingInt("DISPATCHER_INTERVAL_MS")));
  ctx.effect(() => timon.kanban.startTaskChain());
  timon.kanban.sweepBlockedTasksAtBoot();
  ctx.effect(() => timon.forge.startIntegrationPoller());
  ctx.effect(() => timon.kanban.startPluginJobSteps());
  ctx.effect(() => timon.forge.watchLocalLandings());
  ctx.effect(() => timon.forge.watchReviewMissions());
  ctx.effect(() => timon.forge.watchIssueOutcomes());
  ctx.effect(() => timon.forge.watchPullRequestPages());
  timon.forge.recoverInterruptedPublications();
  timon.forge.sweepConflictScratch();
  ctx.effect(() => {
    const stop = timon.kanban.watchTaskDeletions();
    const purged = timon.kanban.purgeOrphanTaskAttachments((id) => timon.kanban.db.getTask(id) !== void 0);
    if (purged.length > 0) console.log(`[task-attachments] removed the files of ${purged.length} deleted task(s)`);
    return stop;
  });
  ctx.effect(() => {
    const stop = timon.kanban.watchTodoDeletions();
    const purged = timon.kanban.purgeOrphanTodoAttachments((id) => timon.kanban.db.getProjectTodo(id) !== void 0);
    if (purged.length > 0) console.log(`[attachments] removed the files of ${purged.length} deleted idea(s)`);
    return stop;
  });
}
var init_board = __esm({
  "src/board.ts"() {
    "use strict";
    init_routes();
    init_project_todo_routes();
    init_attachment_routes();
    init_integration_routes();
    init_pr_routes();
    init_external_pr_routes();
    init_landing_routes();
    init_forge_proposal_routes();
    init_forge_branch_routes();
    init_forge_avatar_routes();
    init_kanban_pipeline_routes();
    init_kanban_pipeline_adjustment_routes();
    init_kanban_step_template_routes();
    init_kanban_proposal_routes();
    init_approval_routes();
    init_human_step_routes();
    init_timon();
  }
});

// src/index.ts
init_timon();
async function apply(ctx) {
  useTimon(ctx.timon);
  const { start: start2 } = await Promise.resolve().then(() => (init_board(), board_exports));
  start2(ctx);
}
export {
  apply
};
