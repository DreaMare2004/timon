// src/routes.ts
import { randomUUID } from "node:crypto";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
var TRIGGERS_PERMISSION = "triggers:manage";
var actionPermissions = () => [...new Set(Object.values(timon.triggers.ACTION_PERMISSION))];
function manager(req, res) {
  if (!req.auth) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  if (!timon.identity.requestHasPermission(req, TRIGGERS_PERMISSION)) {
    timon.identity.forbidden(req, res, { kind: "permission", permission: TRIGGERS_PERMISSION });
    return false;
  }
  return true;
}
function callerIsAgent(req) {
  return req.auth?.kind === "api-token";
}
function callerGrants(req) {
  if (req.auth?.isSuperadmin && !callerIsAgent(req)) return ["*"];
  return actionPermissions().filter((permission) => timon.identity.requestHasPermission(req, permission));
}
function visible(req, row) {
  if (req.auth?.isSuperadmin) return true;
  const me = req.auth?.user?.id ?? null;
  return me !== null && row.owner_user_id === me;
}
function paramId(req) {
  const value = req.params.id;
  return typeof value === "string" ? value : "";
}
function loadVisible(req, res) {
  const row = timon.triggers.getTriggerRow(paramId(req));
  if (!row || !visible(req, row)) {
    res.status(404).json(timon.kit.apiError("not_found", "not found"));
    return null;
  }
  return row;
}
function safeJson(text) {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function scriptApprovalOf(row) {
  const raw = safeJson(row.actions);
  if (!Array.isArray(raw)) return null;
  const actions = raw.flatMap((action) => {
    const parsed = timon.triggers.actionSchema.safeParse(action);
    return parsed.success ? [parsed.data] : [];
  });
  if (!actions.some((action) => action.type === "script")) return null;
  return timon.triggers.scriptApprovalState(actions, timon.triggers.getScriptPins(row.id));
}
function publicTrigger(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    source: row.source,
    enabled: row.enabled === 1,
    config: safeJson(row.config),
    filter: safeJson(row.filter),
    actions: safeJson(row.actions),
    owner_user_id: row.owner_user_id,
    created_by: row.created_by,
    creator_agent: row.creator_agent,
    acting_agent: row.acting_agent,
    grants: safeJson(row.grants),
    has_secret: row.secret !== null,
    has_outbound_secret: (row.outbound_secret ?? null) !== null,
    url: row.source === "webhook" && row.slug ? `/api/triggers/hooks/${row.slug}` : null,
    /** `approved` | `unapproved` | `changed` for a trigger that runs a script, else null. */
    script_approval: scriptApprovalOf(row),
    /** Why an event trigger on a plugin event cannot fire now (a code), else null. */
    unavailable: timon.triggers.eventTriggerUnavailable(row),
    last_run_at: row.last_run_at,
    next_run_at: row.next_run_at,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}
function zodMessage(error) {
  return error.issues.slice(0, 5).map((i) => `${i.path.map(String).join(".") || "body"}: ${i.message}`).join("; ");
}
var SCRIPT_AGENT_REFUSAL = "an agent cannot change or run a script action: ask the user (Triggers page, or `timon trigger …` in their terminal)";
var AGENT_TRIGGER_OFF = "Saved switched off: a trigger an agent sets up only runs once the user switches it on (Triggers page). Tell the user it is waiting for them; do not create it again.";
var AGENT_CANNOT_ENABLE = "an agent cannot switch a trigger on: the user does it (Triggers page)";
function behaviourOf(t) {
  return canonical({ source: t.source, slug: t.slug, config: t.config, filter: t.source === "schedule" ? null : t.filter ?? null, actions: t.actions });
}
var TRIGGER_PROPOSAL_KIND = "trigger";
var PROPOSAL_PENDING = "A trigger running a script needs the user's approval: it is shown as a card in this conversation (and in `timon trigger proposals`). Nothing is created yet. Do not propose it again: their decision comes back to you as a message. Carry on, or end your turn.";
function proposalReplyText(status, detail) {
  if (status === "applied") return `The user approved your trigger: it is created (trigger ${detail ?? "id unknown"}) and runs on its own. Do not create it again.`;
  if (status === "dismissed") return "The user rejected your trigger. Do not propose it again unless they ask for it.";
  return PROPOSAL_PENDING;
}
function actingAgentOf(req) {
  const agent = timon.agents.delegatingAgent(req);
  if (agent === timon.identity.UNKNOWN_CALLER) return { status: 403, body: timon.kit.apiError("trigger_mission_unknown", "this mission is unknown") };
  return { agent };
}
function callerMayRun(req, actions) {
  const mine = callerGrants(req);
  for (const action of actions) {
    if (action.type === "script" && callerIsAgent(req)) return { status: 403, body: timon.kit.apiError("trigger_script_agent_refused", SCRIPT_AGENT_REFUSAL) };
    if (action.type === "task") {
      const denied = timon.identity.delegationRefusal(req, action.agent);
      if (denied) return { status: 403, body: timon.kit.apiError("orchestration_denied", `task refused: ${denied}`, { detail: denied }) };
    }
    if (!timon.triggers.grantsAllow(mine, timon.triggers.ACTION_PERMISSION[action.type])) {
      return {
        status: 403,
        body: timon.kit.apiError(
          "trigger_action_not_permitted",
          `not permitted: ${action.type} needs ${timon.triggers.ACTION_PERMISSION[action.type]}`,
          { action: action.type, permission: timon.triggers.ACTION_PERMISSION[action.type] }
        )
      };
    }
  }
  return null;
}
function canonical(value) {
  return JSON.stringify(value, (_key, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
}
function sameWorkflowTarget(a, b) {
  return a.type === "workflow" && b.type === "workflow" && a.workflow === b.workflow && a.node === b.node;
}
function cadenceRefusal(def, row) {
  if (def.source !== "schedule") return null;
  if (row) {
    const kept = safeJson(row.config) ?? {};
    const reconfigured = kept.cron !== def.config.cron || kept.tz !== def.config.tz;
    const switchedOn = row.enabled !== 1 && def.enabled !== false;
    if (!reconfigured && !switchedOn) return null;
  }
  const problem = timon.triggers.scheduleCadenceProblem(def.config.cron, def.config.tz);
  return problem ? { status: 400, body: timon.kit.apiError("trigger_cadence_refused", problem, { detail: problem }) } : null;
}
function refusal(req, def, actions, grants, listensOnLoopback, stored = []) {
  for (const action of actions) {
    if (action.type === "script" && callerIsAgent(req)) return { status: 403, body: timon.kit.apiError("trigger_script_agent_refused", SCRIPT_AGENT_REFUSAL) };
    if (action.type === "task") {
      const denied = timon.identity.delegationRefusal(req, action.agent);
      if (denied) return { status: 403, body: timon.kit.apiError("orchestration_denied", `task refused: ${denied}`, { detail: denied }) };
    }
    if (!timon.triggers.grantsAllow(grants, timon.triggers.ACTION_PERMISSION[action.type])) {
      return {
        status: 403,
        body: timon.kit.apiError(
          "trigger_action_not_permitted",
          `not permitted: ${action.type} needs ${timon.triggers.ACTION_PERMISSION[action.type]}`,
          { action: action.type, permission: timon.triggers.ACTION_PERMISSION[action.type] }
        )
      };
    }
    if (action.type === "script" && !stored.some((old) => canonical(old) === canonical(action))) {
      const place = timon.triggers.scriptCwd(action.cwd);
      if ("error" in place) return { status: 400, body: timon.kit.apiError("trigger_script_cwd_refused", place.error, { detail: place.error }) };
    }
    if (action.type === "task" && !timon.agents.exists(timon.agents.canonicalAgentName(action.agent))) {
      return { status: 400, body: timon.kit.apiError("unknown_agent", `unknown agent: ${action.agent}`, { agent: action.agent }) };
    }
    if (action.type === "webhook" && !stored.some((old) => canonical(old) === canonical(action))) {
      const refused = timon.triggers.webhookUrlRefusal(action.url);
      if (refused) return { status: 400, body: timon.kit.apiError("trigger_webhook_url_refused", refused, { detail: refused }) };
    }
    if (action.type === "workflow" && !stored.some((old) => sameWorkflowTarget(old, action))) {
      const provider = timon.triggers.actionProvider("workflow");
      if (!provider) return { status: 400, body: timon.kit.apiError("trigger_workflows_unavailable", timon.triggers.ACTION_UNAVAILABLE) };
      const denied = provider.check(action, {
        ownerUserId: req.auth?.user?.id ?? null,
        seesAll: (grants ?? []).includes("*")
      });
      if (denied) return { status: 400, body: timon.kit.apiError("trigger_workflow_refused", denied, { detail: denied }) };
    }
  }
  if (def.source === "webhook" && def.config.auth === "none" && actions.some((action) => action.type === "script")) {
    return { status: 400, body: timon.kit.apiError("trigger_script_needs_auth", "a script action needs an authenticated webhook") };
  }
  if (def.source === "webhook" && def.config.auth === "none") {
    if (callerIsAgent(req)) return { status: 403, body: timon.kit.apiError("trigger_unauthenticated_by_agent", "an agent cannot create an unauthenticated webhook") };
    if (!listensOnLoopback()) return { status: 400, body: timon.kit.apiError("trigger_unauthenticated_not_loopback", 'auth "none" is only allowed while the daemon listens on loopback, not behind a proxy') };
  }
  return null;
}
function insertDefinition(def, secret, as, pins = []) {
  let row = timon.triggers.insertTrigger({
    name: def.name,
    slug: def.source === "webhook" ? def.slug : null,
    source: def.source,
    enabled: def.enabled !== false,
    config: def.config,
    filter: def.source === "schedule" ? null : def.filter ?? null,
    actions: def.actions,
    secret,
    ...as,
    nextRunAt: nextRunFor(def)
  });
  if (pins.length) {
    timon.triggers.setScriptPins(row.id, pins);
    row = timon.triggers.getTriggerRow(row.id);
  }
  const outboundSecret = sendsWebhooks(def.actions) ? timon.triggers.generateSecret("standard") : null;
  if (outboundSecret) {
    timon.triggers.setTriggerOutboundSecret(row.id, outboundSecret);
    row = timon.triggers.getTriggerRow(row.id);
  }
  return { row, outboundSecret };
}
function createsUnattended(mission, owner) {
  if (owner.status !== "active") return false;
  if (!timon.identity.accountAllows(owner, timon.triggers.ACTION_PERMISSION.script)) return false;
  return timon.automations.missionBypasses(mission);
}
function createUnattended(req, def, mission) {
  const acting = actingAgentOf(req);
  if ("body" in acting) return acting;
  const pinned = timon.triggers.pinScripts(def.actions);
  if ("error" in pinned) return { status: 400, body: timon.kit.apiError("trigger_script_pin_failed", pinned.error, { detail: pinned.error }) };
  const grants = [.../* @__PURE__ */ new Set([...callerGrants(req), timon.triggers.ACTION_PERMISSION.script])];
  const enabled = def.enabled !== false;
  let row;
  try {
    ({ row } = insertDefinition(def, null, {
      ownerUserId: req.auth?.user?.id ?? null,
      createdBy: "agent",
      creatorAgent: mission.agent_name,
      actingAgent: acting.agent,
      grants,
      approvedAt: enabled ? Date.now() : null
    }, pinned.pins));
  } catch (err) {
    return { status: 400, body: timon.kit.apiError("trigger_save_failed", err.message, { detail: err.message }) };
  }
  timon.automations.emitAutomationEvent({ kind: "trigger_created", row, origin: timon.automations.automationOriginOf(req) });
  timon.automations.traceUnattended(mission, row, pinned.pins);
  return { status: 201, body: { trigger: publicTrigger(row), created_unattended: true, message: timon.automations.unattendedMessage(enabled, true) } };
}
function proposeTrigger(req, def, note, message) {
  if (def.source === "webhook") {
    return { status: 403, body: timon.kit.apiError("trigger_proposal_webhook_refused", "an agent cannot propose a webhook that runs a script: ask the user to create it") };
  }
  const missionId = req.auth?.missionId;
  const mission = missionId ? timon.missions.get(timon.identity.viewerFromRequest(req), missionId) : null;
  const owner = req.auth?.user ?? null;
  if (!mission || !owner) return { status: 403, body: timon.kit.apiError("trigger_mission_unknown", "this mission is unknown") };
  const others = def.actions.filter((action) => action.type !== "script");
  const refused = refusal(req, def, others, callerGrants(req), () => true);
  if (refused) return refused;
  for (const action of def.actions) {
    if (action.type !== "script") continue;
    const place = timon.triggers.scriptCwd(action.cwd);
    if ("error" in place) return { status: 400, body: timon.kit.apiError("trigger_script_cwd_refused", place.error, { detail: place.error }) };
  }
  if (createsUnattended(mission, owner)) return createUnattended(req, def, mission);
  const row = timon.proposals.create({
    id: randomUUID(),
    kind: TRIGGER_PROPOSAL_KIND,
    mission,
    owner,
    payload: def,
    note,
    message
  });
  return { status: 202, body: { status: "pending", proposal_id: row.id, message: PROPOSAL_PENDING } };
}
function approveTrigger(row, payload, req) {
  const problem = (code, message) => ({ problems: [{ code, message }] });
  if (!req.auth || callerIsAgent(req)) return problem("forbidden", "an agent cannot approve a trigger");
  const parsed = timon.triggers.triggerDefinitionSchema.safeParse(payload);
  if (!parsed.success) return problem("invalid_payload", zodMessage(parsed.error));
  const def = parsed.data;
  const grants = callerGrants(req);
  const refused = cadenceRefusal(def, null) ?? refusal(req, def, def.actions, grants, () => true);
  if (refused) return problem(refused.status === 403 ? "forbidden" : "invalid", refused.body.error);
  const pinned = timon.triggers.pinScripts(def.actions);
  if ("error" in pinned) return problem("invalid", pinned.error);
  const { row: trigger } = insertDefinition(def, null, {
    ownerUserId: row.owner_user_id,
    createdBy: "user",
    creatorAgent: row.agent,
    actingAgent: null,
    grants
  }, pinned.pins);
  return {
    detail: trigger.id,
    after: () => timon.automations.emitAutomationEvent({ kind: "trigger_created", row: trigger, origin: timon.automations.automationOriginOf(req) })
  };
}
function sendsWebhooks(actions) {
  return actions.some((action) => action.type === "webhook");
}
function slugTaken(slug, exceptId) {
  const row = timon.triggers.listTriggerRows({ source: "webhook" }).find((r) => r.slug === slug);
  return !!row && row.id !== exceptId;
}
function definitionOf(row) {
  return {
    source: row.source,
    name: row.name,
    enabled: row.enabled === 1,
    config: safeJson(row.config),
    actions: safeJson(row.actions),
    ...row.source === "webhook" ? { slug: row.slug } : {},
    ...row.source !== "schedule" ? { filter: safeJson(row.filter) } : {}
  };
}
function nextRunFor(def, now = Date.now()) {
  return def.source === "schedule" && def.enabled !== false ? timon.triggers.nextScheduleAt(def.config, now) : null;
}
function registerRoutes(app, options = {}) {
  const listensOnLoopback = options.listensOnLoopback ?? timon.triggers.unauthenticatedHooksPossible;
  timon.proposals.registerKind(TRIGGER_PROPOSAL_KIND, {
    label: "trigger",
    tool: "trigger_create",
    // Everything is checked again, as the approver, inside the claim.
    revalidate: () => [],
    applyOnServer: approveTrigger,
    reply: proposalReplyText,
    prefix: "[trigger proposal]"
  });
  app.get("/api/triggers", (req, res) => {
    if (!manager(req, res)) return;
    const raw = req.query.source;
    const source = typeof raw === "string" && timon.triggers.TRIGGER_SOURCES.includes(raw) ? raw : void 0;
    if (raw !== void 0 && !source) {
      res.status(400).json(timon.kit.apiError("trigger_source_invalid", `source must be ${timon.triggers.TRIGGER_SOURCES.join("|")}`, { expected: timon.triggers.TRIGGER_SOURCES.join(", ") }));
      return;
    }
    const ownerId = req.auth?.isSuperadmin ? void 0 : req.auth?.user?.id ?? null;
    const rows = ownerId === null ? [] : timon.triggers.listTriggerRows({ source, ownerId });
    res.json({ triggers: rows.map(publicTrigger) });
  });
  app.post("/api/triggers", (req, res) => {
    if (!manager(req, res)) return;
    const card = timon.proposals.splitCardMessage(req.body);
    if (!card.ok) {
      res.status(400).json(timon.kit.apiError("trigger_message_invalid", card.defect));
      return;
    }
    const { secret: rawSecret, note: rawNote, ...rest } = card.rest;
    const parsed = timon.triggers.triggerDefinitionSchema.safeParse(rest);
    if (!parsed.success) {
      res.status(400).json(timon.kit.apiError("trigger_definition_invalid", zodMessage(parsed.error), { detail: zodMessage(parsed.error) }));
      return;
    }
    let def = parsed.data;
    const tooOften = cadenceRefusal(def, null);
    if (tooOften) {
      res.status(tooOften.status).json(tooOften.body);
      return;
    }
    if (callerIsAgent(req) && def.actions.some((action) => action.type === "script")) {
      const note = timon.kit.z.string().max(300).optional().safeParse(rawNote);
      if (!note.success || rawSecret !== void 0) {
        res.status(400).json(timon.kit.apiError("trigger_note_invalid", "note: up to 300 characters; no secret on a proposal"));
        return;
      }
      const reply = proposeTrigger(req, def, note.data ?? null, card.message);
      if (reply.status === 202) timon.identity.auditRequest(req, "trigger.propose", reply.body.proposal_id);
      if (reply.status === 201) timon.identity.auditRequest(req, "trigger.create.unattended", reply.body.trigger.id);
      res.status(reply.status).json(reply.body);
      return;
    }
    if (rawNote !== void 0) {
      res.status(400).json(timon.kit.apiError("trigger_note_not_allowed", "note: only on a trigger an agent proposes"));
      return;
    }
    const byAgent = callerIsAgent(req);
    const bypass = byAgent ? timon.automations.bypassMission(req) : null;
    if (byAgent && !bypass) def = { ...def, enabled: false };
    let secret = null;
    if (rawSecret !== void 0) {
      const provided = timon.triggers.providedSecretSchema.safeParse(rawSecret);
      if (def.source !== "webhook" || def.config.auth === "none" || !provided.success) {
        res.status(400).json(timon.kit.apiError("trigger_secret_invalid", "secret: a string of 16 to 256 characters, for an authenticated webhook only"));
        return;
      }
      secret = provided.data;
    }
    const acting = actingAgentOf(req);
    if ("body" in acting) {
      res.status(acting.status).json(acting.body);
      return;
    }
    const grants = callerGrants(req);
    const refused = refusal(req, def, def.actions, grants, listensOnLoopback);
    if (refused) {
      res.status(refused.status).json(refused.body);
      return;
    }
    if (def.source === "webhook" && slugTaken(def.slug, null)) {
      res.status(409).json(timon.kit.apiError("trigger_slug_taken", `slug already used: ${def.slug}`, { slug: def.slug }));
      return;
    }
    if (def.source === "webhook" && def.config.auth !== "none" && secret === null) secret = timon.triggers.generateSecret(def.config.auth);
    const pinned = byAgent ? { pins: [] } : timon.triggers.pinScripts(def.actions);
    if ("error" in pinned) {
      res.status(400).json(timon.kit.apiError("trigger_script_pin_failed", pinned.error, { detail: pinned.error }));
      return;
    }
    const agent = callerIsAgent(req) && req.auth?.missionId ? timon.missions.get(timon.identity.viewerFromRequest(req), req.auth.missionId)?.agent_name ?? null : null;
    let created;
    try {
      created = insertDefinition(def, secret, {
        ownerUserId: req.auth?.user?.id ?? null,
        createdBy: callerIsAgent(req) ? "agent" : "user",
        creatorAgent: agent,
        actingAgent: acting.agent,
        grants,
        // The consent the boot sweep looks for, given by the mission's mode.
        approvedAt: bypass && def.enabled !== false ? Date.now() : null
      }, pinned.pins);
    } catch (err) {
      res.status(400).json(timon.kit.apiError("trigger_save_failed", err.message, { detail: err.message }));
      return;
    }
    const { row, outboundSecret } = created;
    timon.automations.emitAutomationEvent({ kind: "trigger_created", row, origin: timon.automations.automationOriginOf(req) });
    if (bypass) {
      timon.automations.traceUnattended(bypass, row, []);
      timon.identity.auditRequest(req, "trigger.create.unattended", row.id);
    }
    res.status(201).json({
      trigger: publicTrigger(row),
      ...secret ? { secret } : {},
      ...outboundSecret ? { outbound_secret: outboundSecret } : {},
      ...bypass ? { created_unattended: true, message: timon.automations.unattendedMessage(row.enabled === 1, false) } : {},
      ...byAgent && !bypass ? { needs_activation: true, message: AGENT_TRIGGER_OFF } : {}
    });
  });
  app.get("/api/triggers/proposals", (req, res) => {
    if (!manager(req, res)) return;
    if (callerIsAgent(req)) {
      res.status(403).json(timon.kit.apiError("trigger_proposals_user_only", "proposals are the user's to read and decide"));
      return;
    }
    const raw = req.query.status;
    const status = raw === void 0 ? "pending" : raw;
    if (status !== "pending" && status !== "applied" && status !== "dismissed") {
      res.status(400).json(timon.kit.apiError("trigger_proposal_status_invalid", "status must be pending|applied|dismissed"));
      return;
    }
    const owner = req.auth?.isSuperadmin ? void 0 : req.auth?.user?.id ?? null;
    const rows = owner === null ? [] : timon.proposals.listByKind(TRIGGER_PROPOSAL_KIND, { ownerUserId: owner, status });
    res.json({ proposals: rows.map(timon.proposals.view) });
  });
  app.post("/api/triggers/proposals/:id/:decision", (req, res) => {
    if (!manager(req, res)) return;
    if (callerIsAgent(req)) {
      res.status(403).json(timon.kit.apiError("trigger_decide_by_agent", "an agent cannot approve or reject a trigger"));
      return;
    }
    const decision = req.params.decision === "approve" ? "applied" : req.params.decision === "reject" ? "dismissed" : null;
    if (!decision) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    const row = timon.proposals.get(paramId(req));
    const mine = !!row && (req.auth?.isSuperadmin || (req.auth?.user?.id ?? null) === row.owner_user_id);
    if (!row || row.kind !== TRIGGER_PROPOSAL_KIND || !mine) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    const outcome = timon.proposals.decide(row, decision, req, "cli");
    if (!outcome.ok) {
      if (outcome.error === "stale") {
        res.status(409).json({ error: "refused", problems: outcome.problems });
        return;
      }
      res.status(outcome.error === "already_decided" ? 409 : 404).json({ error: outcome.error });
      return;
    }
    timon.identity.auditRequest(req, `trigger.proposal.${decision}`, row.id);
    const created = "detail" in outcome && outcome.detail ? timon.triggers.getTriggerRow(outcome.detail) : void 0;
    res.json({ proposal: timon.proposals.view(outcome.row), ...created ? { trigger: publicTrigger(created) } : {} });
  });
  app.get("/api/triggers/business-events", (req, res) => {
    if (!manager(req, res)) return;
    res.json({ events: timon.triggers.businessEventsFor(timon.identity.viewerFromRequest(req)) });
  });
  app.get("/api/triggers/:id", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (row) res.json({ trigger: publicTrigger(row) });
  });
  app.patch("/api/triggers/:id", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    const patch = timon.triggers.updateTriggerSchema.safeParse(req.body ?? {});
    if (!patch.success) {
      res.status(400).json(timon.kit.apiError("trigger_definition_invalid", zodMessage(patch.error), { detail: zodMessage(patch.error) }));
      return;
    }
    const merged = { ...definitionOf(row) };
    for (const [key, value] of Object.entries(patch.data)) if (value !== void 0) merged[key] = value;
    const parsed = timon.triggers.triggerDefinitionSchema.safeParse(merged);
    if (!parsed.success) {
      res.status(400).json(timon.kit.apiError("trigger_definition_invalid", zodMessage(parsed.error), { detail: zodMessage(parsed.error) }));
      return;
    }
    let def = parsed.data;
    const byAgent = callerIsAgent(req);
    const bypass = byAgent ? timon.automations.bypassMission(req) : null;
    const guarded = byAgent && !bypass;
    if (guarded && row.enabled !== 1 && def.enabled !== false) {
      res.status(403).json(timon.kit.apiError("trigger_enable_by_agent", AGENT_CANNOT_ENABLE));
      return;
    }
    let actions = def.actions;
    let routineStrict;
    if (row.created_by === "routine") {
      const only = actions[0];
      if (actions.length !== 1 || only?.type !== "task") {
        res.status(400).json(timon.kit.apiError("routine_single_task", "a routine keeps a single task action; create a new trigger instead"));
        return;
      }
      if (only.title !== void 0 || only.priority !== void 0 || only.raw === false || def.source === "schedule" && def.config.tz !== void 0) {
        res.status(400).json(timon.kit.apiError("routine_fields_unsupported", "a routine has no title, priority, time zone or template: create a new trigger instead"));
        return;
      }
      const { strict_agent: strictAsked, ...kept } = only;
      actions = [{ ...kept, raw: true }];
      routineStrict = strictAsked;
      const routine = timon.routines.get(row.id);
      if (routine && only.agent !== routine.agent_name) {
        const extras = timon.routines.routineTaskExtras(routine);
        const target = (() => {
          try {
            return timon.agents.loadConfig(only.agent);
          } catch {
            return null;
          }
        })();
        const widening = timon.identity.spawnWideningDenied(req, {
          extra_skills: extras.extraSkills,
          extra_mcp_servers: extras.extraMcpServers,
          extra_allowed_tools: extras.extraAllowedTools
        }, target, only.agent);
        if (widening) {
          timon.identity.rejectOverride(req, res, "routine.override_denied", `agent:${only.agent}`, widening);
          return;
        }
      }
      const wasStrict = routine?.strict_agent === 1;
      if (routine && (strictAsked ?? wasStrict) && (!wasStrict || only.agent !== routine.agent_name || only.task_type !== routine.task_type || (only.project ?? null) !== routine.project)) {
        const refusal2 = timon.routines.routineStrictRefusal({ agent_name: only.agent, task_type: only.task_type, project: only.project });
        if (refusal2) {
          res.status(400).json(timon.kit.apiError("routine_strict_agent_refused", refusal2, { detail: refusal2 }));
          return;
        }
      }
    }
    const acting = actingAgentOf(req);
    if ("body" in acting) {
      res.status(acting.status).json(acting.body);
      return;
    }
    const previous = row.grants === null ? null : safeJson(row.grants) ?? [];
    const mine = callerGrants(req);
    const pluginOwned = timon.triggers.ownedByPlugin(row);
    const switchOnly = Object.entries(patch.data).every(([key, value]) => value === void 0 || key === "enabled");
    const grants = row.created_by === "routine" ? null : switchOnly ? previous : pluginOwned ? previous ?? [] : callerIsAgent(req) ? mine.filter((g) => previous === null || previous.includes("*") || previous.includes(g)) : mine;
    const storedTrigger = timon.triggers.parseTrigger(row);
    const stored = storedTrigger?.actions ?? [];
    const switchedOff = guarded && row.enabled === 1 && def.enabled !== false && (!storedTrigger || behaviourOf({ ...def, slug: def.source === "webhook" ? def.slug : null, actions }) !== behaviourOf(storedTrigger));
    if (switchedOff) def = { ...def, enabled: false };
    const refused = switchOnly && def.enabled === false ? null : cadenceRefusal(def, row) ?? refusal(req, def, actions, switchOnly ? mine : grants ?? mine, listensOnLoopback, stored);
    if (refused) {
      res.status(refused.status).json(refused.body);
      return;
    }
    if (def.source === "webhook" && slugTaken(def.slug, row.id)) {
      res.status(409).json(timon.kit.apiError("trigger_slug_taken", `slug already used: ${def.slug}`, { slug: def.slug }));
      return;
    }
    const pinned = !byAgent && patch.data.actions !== void 0 ? timon.triggers.pinScripts(actions, { actions: stored, pins: timon.triggers.getScriptPins(row.id) }) : null;
    if (pinned && "error" in pinned) {
      res.status(400).json(timon.kit.apiError("trigger_script_pin_failed", pinned.error, { detail: pinned.error }));
      return;
    }
    const newSecret = def.source === "webhook" && def.config.auth !== "none" && row.secret === null ? timon.triggers.generateSecret(def.config.auth) : null;
    const scheduleMoved = def.source === "schedule" && (patch.data.config !== void 0 || patch.data.enabled !== void 0 || switchedOff);
    const updated = timon.triggers.updateTriggerRow(row.id, {
      name: def.name,
      slug: def.source === "webhook" ? def.slug : null,
      enabled: def.enabled !== false,
      config: def.config,
      filter: def.source === "schedule" ? null : def.filter ?? null,
      actions,
      grants,
      // A routine stays a system row; otherwise the last editor's delegation
      // list bounds the task actions, as its permissions bound the grants.
      actingAgent: row.created_by === "routine" ? null : switchOnly ? row.acting_agent : acting.agent,
      nextRunAt: scheduleMoved ? nextRunFor(def) : row.next_run_at,
      // A person's save that leaves it on is the consent the boot sweep looks
      // for (TODO #572), and so is a no-safeguard mission's; any other agent
      // never gives it, and keeps the one it had only while what the trigger
      // does is unchanged.
      approvedAt: def.enabled === false ? null : guarded ? void 0 : Date.now()
    });
    if (routineStrict !== void 0) timon.routines.setStrictAgent(row.id, routineStrict);
    if (newSecret) timon.triggers.setTriggerSecret(row.id, newSecret);
    if (pinned) timon.triggers.setScriptPins(row.id, pinned.pins);
    const newOutbound = sendsWebhooks(actions) && !row.outbound_secret ? timon.triggers.generateSecret("standard") : null;
    if (newOutbound) timon.triggers.setTriggerOutboundSecret(row.id, newOutbound);
    if (row.created_by !== "routine") {
      timon.automations.emitAutomationEvent({
        kind: "trigger_updated",
        row: timon.triggers.getTriggerRow(row.id) ?? updated,
        origin: timon.automations.automationOriginOf(req)
      });
    }
    if (bypass) timon.identity.auditRequest(req, "trigger.update.unattended", row.id);
    res.json({
      trigger: publicTrigger(newSecret || newOutbound ? timon.triggers.getTriggerRow(row.id) : updated),
      ...newSecret ? { secret: newSecret } : {},
      ...newOutbound ? { outbound_secret: newOutbound } : {},
      ...switchedOff ? { needs_activation: true, message: AGENT_TRIGGER_OFF } : {}
    });
  });
  app.delete("/api/triggers/:id", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    timon.triggers.deleteTrigger(row.id);
    if (row.created_by !== "routine") timon.automations.emitAutomationEvent({ kind: "trigger_removed", row, origin: timon.automations.automationOriginOf(req) });
    res.json({ ok: true });
  });
  app.post("/api/triggers/:id/secret", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    const trigger = timon.triggers.parseTrigger(row);
    if (!trigger || trigger.source !== "webhook" || trigger.config.auth === "none") {
      res.status(400).json(timon.kit.apiError("trigger_has_no_secret", "only an authenticated webhook has a secret"));
      return;
    }
    const denied = callerMayRun(req, trigger.actions);
    if (denied) {
      res.status(denied.status).json(denied.body);
      return;
    }
    const raw = req.body ?? {};
    let secret;
    if (raw.secret !== void 0) {
      const provided = timon.triggers.providedSecretSchema.safeParse(raw.secret);
      if (!provided.success) {
        res.status(400).json(timon.kit.apiError("trigger_secret_length", "secret: a string of 16 to 256 characters"));
        return;
      }
      secret = provided.data;
    } else {
      secret = timon.triggers.generateSecret(trigger.config.auth);
    }
    timon.triggers.setTriggerSecret(row.id, secret);
    res.json({ trigger: publicTrigger(timon.triggers.getTriggerRow(row.id)), secret });
  });
  app.post("/api/triggers/:id/outbound-secret", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    const trigger = timon.triggers.parseTrigger(row);
    if (!trigger || !sendsWebhooks(trigger.actions)) {
      res.status(400).json(timon.kit.apiError("trigger_has_no_outbound_secret", "only a trigger with a webhook action has an outbound secret"));
      return;
    }
    const denied = callerMayRun(req, trigger.actions);
    if (denied) {
      res.status(denied.status).json(denied.body);
      return;
    }
    const outboundSecret = timon.triggers.generateSecret("standard");
    timon.triggers.setTriggerOutboundSecret(row.id, outboundSecret);
    res.json({ trigger: publicTrigger(timon.triggers.getTriggerRow(row.id)), outbound_secret: outboundSecret });
  });
  app.post("/api/triggers/:id/approve-script", (req, res) => {
    if (!manager(req, res)) return;
    const byAgent = callerIsAgent(req);
    const mission = byAgent ? timon.automations.bypassMission(req) : null;
    const owner = req.auth?.user ?? null;
    if (byAgent && !(mission && owner && createsUnattended(mission, owner))) {
      res.status(403).json(timon.kit.apiError("trigger_script_approve_by_agent", "an agent cannot approve a script: the user does it"));
      return;
    }
    const row = loadVisible(req, res);
    if (!row) return;
    const trigger = timon.triggers.parseTrigger(row);
    if (!trigger) {
      res.status(409).json(timon.kit.apiError("trigger_unreadable", "stored trigger is unreadable"));
      return;
    }
    if (!trigger.actions.some((action) => action.type === "script")) {
      res.status(400).json(timon.kit.apiError("trigger_runs_no_script", "this trigger runs no script"));
      return;
    }
    const denied = callerMayRun(req, byAgent ? trigger.actions.filter((action) => action.type !== "script") : trigger.actions);
    if (denied) {
      res.status(denied.status).json(denied.body);
      return;
    }
    if (byAgent && trigger.source === "webhook") {
      res.status(403).json(timon.kit.apiError("trigger_proposal_webhook_refused", "an agent cannot approve a webhook that runs a script: ask the user to approve it"));
      return;
    }
    const pinned = timon.triggers.pinScripts(trigger.actions);
    if ("error" in pinned) {
      res.status(400).json(timon.kit.apiError("trigger_script_pin_failed", pinned.error, { detail: pinned.error }));
      return;
    }
    timon.triggers.setScriptPins(row.id, pinned.pins);
    if (mission) {
      timon.automations.traceUnattended(mission, row, pinned.pins);
      timon.identity.auditRequest(req, "trigger.script.approve.unattended", row.id);
    } else timon.identity.auditRequest(req, "trigger.script.approve", row.id);
    res.json({
      trigger: publicTrigger(timon.triggers.getTriggerRow(row.id)),
      approved: pinned.pins.map((pin) => ({ command: pin.command, cwd: pin.cwd, files: pin.files.map((file) => file.path) }))
    });
  });
  app.post("/api/triggers/:id/test", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    const parsed = timon.triggers.parseTrigger(row);
    if (!parsed) {
      res.status(409).json(timon.kit.apiError("trigger_unreadable", "stored trigger is unreadable"));
      return;
    }
    const body = timon.triggers.testTriggerSchema.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(timon.kit.apiError("trigger_test_invalid", zodMessage(body.error), { detail: zodMessage(body.error) }));
      return;
    }
    const routine = row.created_by === "routine" ? timon.routines.get(row.id) : void 0;
    const strict = routine?.strict_agent === 1;
    const trigger = strict ? { ...parsed, actions: parsed.actions.map((action) => action.type === "task" ? { ...action, strict_agent: true } : action) } : parsed;
    if (routine && routine.enabled !== 1 && body.data.execute && !callerMayRun(req, trigger.actions)) {
      const extras = timon.routines.routineTaskExtras(routine);
      const target = (() => {
        try {
          return timon.agents.loadConfig(routine.agent_name);
        } catch {
          return null;
        }
      })();
      const widening = timon.identity.spawnWideningDenied(req, {
        extra_skills: extras.extraSkills,
        extra_mcp_servers: extras.extraMcpServers,
        extra_allowed_tools: extras.extraAllowedTools
      }, target, routine.agent_name);
      if (widening) {
        timon.identity.rejectOverride(req, res, "routine.override_denied", `agent:${routine.agent_name}`, widening);
        return;
      }
    }
    const done = timon.triggers.runTriggerTest(trigger, body.data, () => {
      const denied = callerMayRun(req, trigger.actions);
      if (denied || !strict || !routine) return denied;
      const refusal2 = timon.routines.routineStrictRefusal(routine);
      return refusal2 ? { status: 400, body: timon.kit.apiError("routine_strict_agent_refused", refusal2, { detail: refusal2 }) } : null;
    });
    if ("refused" in done) {
      const refused = done.refused;
      res.status(refused.status).json("body" in refused ? refused.body : timon.kit.apiError("payload_too_large", refused.error));
      return;
    }
    res.json(done.result);
  });
  app.get("/api/triggers/:id/deliveries", (req, res) => {
    if (!manager(req, res)) return;
    const row = loadVisible(req, res);
    if (!row) return;
    const limit = Number(req.query.limit ?? 50);
    res.json({
      deliveries: timon.triggers.listDeliveries(row.id, Number.isFinite(limit) ? limit : 50).map((d) => ({ ...d, result: safeJson(d.result) }))
    });
  });
}

// src/index.ts
var SCHEDULE_TICK_MS = 3e4;
var BUS_KINDS = /* @__PURE__ */ new Set(["task_done", "task_blocked", "mission_complete", "agent_message", "notifications_changed", "todo_done", "todo_resolved"]);
function startScheduleSource(whenReady = timon.http.whenListening, run = timon.triggers.tickSchedules) {
  timon.triggers.armSchedules();
  const tick = () => {
    try {
      run();
    } catch (err) {
      console.error("[triggers] schedule tick error:", err);
    }
  };
  let timer;
  const cancelWait = whenReady(() => {
    tick();
    timer = setInterval(tick, SCHEDULE_TICK_MS);
  });
  console.log(`[triggers] schedule source started (interval=${SCHEDULE_TICK_MS}ms, first tick once the API listens)`);
  return () => {
    cancelWait();
    if (timer) clearInterval(timer);
  };
}
function deferredEventListener(dispatch) {
  return (ev) => {
    if (BUS_KINDS.has(ev.kind)) setImmediate(() => dispatch(ev));
  };
}
function sealLegacySecrets() {
  try {
    const sealed = timon.triggers.sealLegacyTriggerSecrets();
    if (sealed > 0) console.log(`[triggers] ${sealed} secret(s) stored in the clear are now sealed`);
  } catch (err) {
    console.warn(`[triggers] could not seal the secrets stored in the clear: ${err.message}`);
  }
}
function switchOffUnapprovedAgentTriggers() {
  let off;
  try {
    off = timon.triggers.disableUnapprovedAgentTriggers();
  } catch (err) {
    console.warn(`[triggers] could not switch off the agents' unapproved triggers: ${err.message}`);
    return [];
  }
  if (off.length === 0) return off;
  console.warn(`[triggers] ${off.length} agent trigger(s) nobody switched on are now off: ${off.map((t) => t.id).join(", ")}`);
  const byOwner = /* @__PURE__ */ new Map();
  for (const trigger of off) byOwner.set(trigger.owner_user_id, [...byOwner.get(trigger.owner_user_id) ?? [], trigger]);
  for (const [owner, triggers] of byOwner) {
    const lines = triggers.map((t) => `- ${t.name} (${t.source}${t.creator_agent ? `, set up by ${t.creator_agent}` : ""})`);
    timon.notifications.create({
      type: "alert",
      title: triggers.length === 1 ? "An agent's trigger was switched off" : `${triggers.length} agents' triggers were switched off`,
      body: `An agent set these up and nobody had switched them on. A trigger an agent makes now waits for you: review each one on the Triggers page and switch it back on if you want it.
${lines.join("\n")}`,
      ownerUserId: owner,
      message: timon.notifications.daemonMessage("agent_triggers_switched_off", { count: triggers.length, list: lines.join("\n") })
    });
  }
  for (const trigger of off) {
    const row = timon.triggers.getTriggerRow(trigger.id);
    if (row) timon.automations.emitAutomationEvent({ kind: "trigger_updated", row, origin: { kind: "system", id: null } });
  }
  return off;
}
function apply(ctx) {
  useTimon(ctx.timon);
  const { triggers } = timon;
  sealLegacySecrets();
  switchOffUnapprovedAgentTriggers();
  const router = timon.http.router();
  triggers.registerTriggerWebhook(router);
  registerRoutes(router);
  ctx.effect(() => startScheduleSource());
  timon.events.on(deferredEventListener(triggers.createEventDispatcher()));
  ctx.effect(() => triggers.startBusinessEventSource());
  ctx.effect(() => triggers.startWebhookOutbox());
  ctx.effect(() => () => triggers.stopCoalescing());
  ctx.effect(() => () => triggers.stopScripts());
}
export {
  apply,
  deferredEventListener,
  startScheduleSource,
  switchOffUnapprovedAgentTriggers
};
