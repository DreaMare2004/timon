// src/activation-card.ts
import { randomUUID } from "node:crypto";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/activation-card.ts
var ROUTINE_ACTIVATION_KIND = "routine-activation";
var ROUTINE_ON_CARD = 'Saved switched off. A card in this conversation shows it to the user with "Turn on" and "Not now": it runs only once they click, and their decision comes back to you as a message. Do not create it again, do not ask again in text, and do not say it already runs. End your turn, or carry on with something else.';
function shownRoutine(row) {
  const extras = timon.routines.routineTaskExtras(row);
  return {
    routineId: row.id,
    name: row.name,
    agent: row.agent_name,
    prompt: row.prompt,
    taskType: row.task_type,
    cron: row.cron_expr,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    project: row.project,
    strictAgent: row.strict_agent === 1,
    skills: extras.extraSkills,
    mcpServers: extras.extraMcpServers,
    tools: extras.extraAllowedTools
  };
}
function judge(rules, payload, req) {
  const problem = (code, message) => ({ problems: [{ code, message }] });
  if (!timon.identity.isPersonAuth(req.auth)) return problem("forbidden", "only a person switches a routine on");
  const id = payload && typeof payload === "object" ? payload.routineId : null;
  const row = typeof id === "string" ? timon.routines.get(id) : null;
  if (!row || !rules.visible(req, row)) return problem("routine_gone", "this routine no longer exists");
  if (JSON.stringify(payload) !== JSON.stringify(shownRoutine(row))) {
    return problem("routine_changed", "this routine changed since the card was shown");
  }
  const refused = rules.refusal(req, row);
  return refused ? problem("policy_refused", refused.error) : { row };
}
function reply(status, detail) {
  if (status === "applied") return `The user turned the routine on: ${detail ?? "it runs at its next time"}. Do not create it again.`;
  if (status === "dismissed") {
    return 'The user chose "Not now": the routine stays saved, switched off, and they can switch it on in the Triggers page. Do not propose it again unless they ask for it.';
  }
  return ROUTINE_ON_CARD;
}
function registerActivationCard(rules) {
  timon.proposals.registerKind(ROUTINE_ACTIVATION_KIND, {
    label: "routine",
    tool: "routine_create",
    authorize: (req) => rules.permissions.filter((permission) => !timon.identity.requestHasPermission(req, permission)).map((permission) => ({ code: "forbidden", message: permission })),
    revalidate: (payload, _owner, req) => {
      const judged = judge(rules, payload, req);
      return "problems" in judged ? judged.problems : [];
    },
    // Judged again inside the claim: nothing can be edited between this check and the switch.
    applyOnServer: (_card, payload, req) => {
      const judged = judge(rules, payload, req);
      if ("problems" in judged) return judged;
      const row = timon.routines.updateRoutine(judged.row.id, { enabled: true });
      return {
        detail: `"${row.name}", on the schedule ${row.cron_expr}`,
        after: () => {
          timon.automations.emitAutomationEvent({ kind: "routine_updated", row, origin: timon.automations.automationOriginOf(req) });
          timon.identity.auditRequest(req, "routine.activated_from_card", row.id);
        }
      };
    },
    reply,
    prefix: "[routine]"
  });
}
function routineCards(ownerUserId, missionId, routineId, status) {
  return timon.proposals.listByKind(ROUTINE_ACTIVATION_KIND, { ownerUserId, status, limit: 500 }).filter((card) => card.mission_id === missionId).map((card) => timon.proposals.view(card)).filter(({ payload }) => payload?.routineId === routineId);
}
function awaitsActivation(req, routineId) {
  const owner = req.auth?.user;
  const missionId = req.auth?.missionId;
  return !!owner && !!missionId && routineCards(owner.id, missionId, routineId, "pending").length > 0;
}
function watchedMission(req) {
  const owner = req.auth?.user ?? null;
  const missionId = req.auth?.missionId;
  if (!owner || !missionId || timon.missions.attended(missionId) !== true) return null;
  const mission = timon.missions.get(timon.identity.viewerFromRequest(req), missionId);
  return mission && !mission.parent_mission_id ? { mission, owner } : null;
}
function canOfferActivation(req) {
  return watchedMission(req) !== null;
}
function offerActivation(req, row, message = null) {
  const watched = watchedMission(req);
  if (!watched) return false;
  const { mission, owner } = watched;
  const payload = shownRoutine(row);
  const shown = JSON.stringify(payload);
  const cards = routineCards(owner.id, mission.id, row.id);
  const latest = cards[0];
  if (latest && cards.every((card) => card.createdAt < latest.createdAt || card.status === "pending" && JSON.stringify(card.payload) === shown)) return true;
  timon.proposals.create({ id: randomUUID(), kind: ROUTINE_ACTIVATION_KIND, mission, owner, payload, message });
  return true;
}

// src/routes.ts
var ROUTINES_PERMISSION = "triggers:manage";
var TASK_PERMISSION = "kanban:write";
function manager(req, res) {
  if (!req.auth) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  if (!timon.identity.requestHasPermission(req, ROUTINES_PERMISSION)) {
    timon.identity.forbidden(req, res, { kind: "permission", permission: ROUTINES_PERMISSION });
    return false;
  }
  return true;
}
function visible(req, row) {
  if (req.auth?.isSuperadmin) return true;
  const me = req.auth?.user?.id ?? null;
  return me !== null && row.owner_user_id === me;
}
function loadVisible(req, res) {
  const value = req.params.id;
  const row = typeof value === "string" ? timon.routines.get(value) : null;
  if (!row || !visible(req, row)) {
    res.status(404).json(timon.kit.apiError("not_found", "not found"));
    return null;
  }
  return row;
}
function taskRefusal(req, agent) {
  const denied = timon.identity.delegationRefusal(req, agent);
  if (denied) return timon.kit.apiError("orchestration_denied", `task refused: ${denied}`, { detail: denied });
  if (!timon.identity.requestHasPermission(req, TASK_PERMISSION)) {
    return timon.kit.apiError("routine_not_permitted", `not permitted: a routine opens tasks, which needs ${TASK_PERMISSION}`, { permission: TASK_PERMISSION });
  }
  return null;
}
var AGENT_ROUTINE_OFF = "Saved switched off: a routine an agent sets up only runs once the user switches it on (Triggers page). Tell the user it is waiting for them; do not create it again.";
var ROUTINE_BEHAVIOUR = ["agent_name", "prompt", "task_type", "cron_expr", "project", "strict_agent"];
function activationMessage(req, row, message = null) {
  try {
    return offerActivation(req, row, message) ? ROUTINE_ON_CARD : AGENT_ROUTINE_OFF;
  } catch (err) {
    const kind = err instanceof Error ? err.constructor.name : typeof err;
    console.warn(`[routines] Could not offer an activation card for saved routine ${row.id} (${req.method}, ${kind})`);
    return AGENT_ROUTINE_OFF;
  }
}
function extrasSchema() {
  const { z } = timon.kit;
  const list = z.array(z.string().min(1).max(512)).max(256).nullable().optional();
  return z.object({ extra_skills: list, extra_mcp_servers: list, extra_allowed_tools: list });
}
function parseExtras(body) {
  const parsed = extrasSchema().safeParse(body ?? {});
  if (parsed.success) return { ok: true, value: parsed.data };
  const issue = parsed.error.issues[0];
  return { ok: false, error: `${issue?.path.join(".") || "body"}: ${issue?.message ?? "invalid"}` };
}
function parseStrict(body) {
  const { z } = timon.kit;
  const parsed = z.object({ strict_agent: z.boolean().optional() }).safeParse(body ?? {});
  if (parsed.success) return { ok: true, value: parsed.data.strict_agent };
  return { ok: false, error: `strict_agent: ${parsed.error.issues[0]?.message ?? "invalid"}` };
}
function strictRefusal(agent, taskType, project) {
  const refusal = timon.routines.routineStrictRefusal({ agent_name: agent, task_type: taskType, project });
  return refusal ? timon.kit.apiError("routine_strict_agent_refused", refusal, { detail: refusal }) : null;
}
function hasExtras(extras) {
  return extras.extra_skills !== void 0 || extras.extra_mcp_servers !== void 0 || extras.extra_allowed_tools !== void 0;
}
function extrasWidening(req, extras, agent, kept) {
  if (!hasExtras(extras)) return null;
  const config = (() => {
    try {
      return timon.agents.loadConfig(agent);
    } catch {
      return null;
    }
  })();
  let granted = config;
  if (kept) {
    const stored = timon.routines.routineTaskExtras(kept);
    granted = {
      ...config,
      allowed_tools: [...config?.allowed_tools ?? [], ...stored.extraAllowedTools, ...timon.agents.readSkillsAllowedTools(stored.extraSkills)],
      mcp_servers: [...config?.mcp_servers ?? [], ...stored.extraMcpServers]
    };
  }
  return timon.identity.spawnWideningDenied(req, extras, granted, agent);
}
function extrasChanged(extras, row) {
  return ["extra_skills", "extra_mcp_servers", "extra_allowed_tools"].some((key) => {
    const sent = extras[key];
    if (sent === void 0) return false;
    return (sent?.length ? JSON.stringify(sent) : null) !== row[key];
  });
}
function callerIsAgent(req) {
  return req.auth?.kind === "api-token";
}
function backupOperator(req, res) {
  if (!req.auth) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  if (!req.auth.isSuperadmin) {
    timon.identity.forbidden(req, res, {
      kind: "operator",
      hint: "The nightly backup covers every account: a superadmin manages it, or the operator runs `timon backup status|enable` from a terminal."
    });
    return false;
  }
  return true;
}
function registerRoutes(app) {
  registerActivationCard({
    permissions: [ROUTINES_PERMISSION, TASK_PERMISSION],
    visible,
    refusal: (req, row) => taskRefusal(req, row.agent_name) ?? (row.strict_agent === 1 ? strictRefusal(row.agent_name, row.task_type, row.project) : null)
  });
  app.get("/api/backup/status", (req, res) => {
    if (!backupOperator(req, res)) return;
    res.json(timon.routines.backupStatus());
  });
  app.post("/api/backup/enable", (req, res) => {
    if (!backupOperator(req, res)) return;
    try {
      res.json({ ok: true, ...timon.routines.enableBackupRoutine() });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("backup_enable_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/routines", (req, res) => {
    if (!manager(req, res)) return;
    res.json({ routines: timon.routines.list().filter((r) => visible(req, r)) });
  });
  app.get("/api/routines/:id", (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (r) res.json({ routine: r });
  });
  app.post("/api/routines", (req, res) => {
    if (!manager(req, res)) return;
    const body = req.body;
    if (!body.name || !body.agent_name || !body.prompt || !body.cron_expr) {
      res.status(400).json(timon.kit.apiError("routine_fields_required", "name, agent_name, prompt, cron_expr required"));
      return;
    }
    if (body.task_type !== void 0 && !timon.routines.isTaskType(body.task_type)) {
      res.status(400).json(timon.kit.apiError("task_type_invalid", `invalid task_type "${body.task_type}"`, { type: String(body.task_type) }));
      return;
    }
    const card = timon.proposals.splitCardMessage(req.body);
    if (!card.ok) {
      res.status(400).json(timon.kit.apiError("trigger_message_invalid", card.defect));
      return;
    }
    const extras = parseExtras(req.body);
    if (!extras.ok) {
      res.status(400).json({ error: extras.error });
      return;
    }
    const strict = parseStrict(req.body);
    if (!strict.ok) {
      res.status(400).json({ error: strict.error });
      return;
    }
    const refused = taskRefusal(req, body.agent_name);
    if (refused) {
      res.status(403).json(refused);
      return;
    }
    const unroutable = strict.value === true ? strictRefusal(body.agent_name, body.task_type, body.project ?? null) : null;
    if (unroutable) {
      res.status(400).json(unroutable);
      return;
    }
    const widening = extrasWidening(req, extras.value, body.agent_name, null);
    if (widening) {
      timon.identity.rejectOverride(req, res, "routine.override_denied", `agent:${body.agent_name}`, widening);
      return;
    }
    const byAgent = callerIsAgent(req);
    const bypass = byAgent ? timon.automations.bypassMission(req) : null;
    const guarded = byAgent && !bypass;
    let r;
    try {
      r = timon.routines.createRoutine({
        name: body.name,
        agent_name: body.agent_name,
        prompt: body.prompt,
        task_type: body.task_type,
        cron_expr: body.cron_expr,
        enabled: guarded ? false : body.enabled,
        project: body.project ?? null,
        ownerUserId: req.auth?.user?.id ?? null,
        strict_agent: strict.value === true,
        ...extras.value
      });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("routine_save_failed", err.message, { detail: err.message }));
      return;
    }
    timon.automations.emitAutomationEvent({ kind: "routine_created", row: r, origin: timon.automations.automationOriginOf(req) });
    if (bypass) {
      timon.automations.traceUnattended(bypass, { id: r.id, name: r.name, source: "schedule", enabled: r.enabled }, []);
      timon.identity.auditRequest(req, "routine.create.unattended", r.id);
    }
    res.status(201).json({
      routine: r,
      ...bypass ? { created_unattended: true, message: timon.automations.unattendedMessage(r.enabled === 1, false) } : {},
      ...guarded ? { needs_activation: true, message: body.enabled === false ? AGENT_ROUTINE_OFF : activationMessage(req, r, card.message) } : {}
    });
  });
  app.put("/api/routines/:id", (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (!r) return;
    const body = req.body;
    if (body.task_type !== void 0 && !timon.routines.isTaskType(body.task_type)) {
      res.status(400).json(timon.kit.apiError("task_type_invalid", `invalid task_type "${body.task_type}"`, { type: String(body.task_type) }));
      return;
    }
    const extras = parseExtras(body);
    if (!extras.ok) {
      res.status(400).json({ error: extras.error });
      return;
    }
    const strict = parseStrict(body);
    if (!strict.ok) {
      res.status(400).json({ error: strict.error });
      return;
    }
    const fields = {
      name: typeof body.name === "string" ? body.name : void 0,
      agent_name: typeof body.agent_name === "string" ? body.agent_name : void 0,
      prompt: typeof body.prompt === "string" ? body.prompt : void 0,
      task_type: body.task_type,
      cron_expr: typeof body.cron_expr === "string" ? body.cron_expr : void 0,
      enabled: typeof body.enabled === "boolean" ? body.enabled : void 0,
      project: "project" in body ? body.project : void 0,
      strict_agent: strict.value,
      ...extras.value
    };
    const offOnly = Object.entries(fields).every(([key, value]) => value === void 0 || key === "name" || key === "enabled" && value === false);
    if (!offOnly) {
      const refused = taskRefusal(req, fields.agent_name ?? r.agent_name);
      if (refused) {
        res.status(403).json(refused);
        return;
      }
      const willBeStrict = fields.strict_agent ?? r.strict_agent === 1;
      const unroutable = willBeStrict ? strictRefusal(fields.agent_name ?? r.agent_name, fields.task_type ?? r.task_type, fields.project ?? r.project) : null;
      if (unroutable) {
        res.status(400).json(unroutable);
        return;
      }
    }
    const agent = fields.agent_name ?? r.agent_name;
    const reassigned = agent !== r.agent_name;
    const stored = timon.routines.routineTaskExtras(r);
    const judged = reassigned ? {
      extra_skills: fields.extra_skills === void 0 ? stored.extraSkills : fields.extra_skills,
      extra_mcp_servers: fields.extra_mcp_servers === void 0 ? stored.extraMcpServers : fields.extra_mcp_servers,
      extra_allowed_tools: fields.extra_allowed_tools === void 0 ? stored.extraAllowedTools : fields.extra_allowed_tools
    } : extras.value;
    const widening = extrasWidening(req, judged, agent, reassigned ? null : r);
    if (widening) {
      timon.identity.rejectOverride(req, res, "routine.override_denied", `agent:${agent}`, widening);
      return;
    }
    let switchedOff = false;
    let asksPerson = false;
    const bypass = callerIsAgent(req) ? timon.automations.bypassMission(req) : null;
    if (callerIsAgent(req) && !bypass) {
      if (r.enabled !== 1 && fields.enabled === true) {
        if (!canOfferActivation(req)) {
          res.status(403).json(timon.kit.apiError("routine_enable_by_agent", "an agent cannot switch a routine on: the user does it (Triggers page)"));
          return;
        }
        fields.enabled = void 0;
        asksPerson = true;
      }
      if (r.enabled !== 1 && fields.enabled !== false && awaitsActivation(req, r.id)) asksPerson = true;
      switchedOff = r.enabled === 1 && fields.enabled !== false && (ROUTINE_BEHAVIOUR.some((key) => fields[key] !== void 0 && (key === "strict_agent" ? fields.strict_agent !== (r.strict_agent === 1) : fields[key] !== r[key])) || extrasChanged(extras.value, r));
      if (switchedOff) fields.enabled = false;
    }
    let updated;
    try {
      updated = timon.routines.updateRoutine(r.id, fields);
    } catch (err) {
      res.status(400).json(timon.kit.apiError("routine_save_failed", err.message, { detail: err.message }));
      return;
    }
    timon.automations.emitAutomationEvent({ kind: "routine_updated", row: updated, origin: timon.automations.automationOriginOf(req) });
    if (bypass) timon.identity.auditRequest(req, "routine.update.unattended", r.id);
    res.json({
      routine: updated,
      ...switchedOff || asksPerson ? { needs_activation: true, message: activationMessage(req, updated) } : {}
    });
  });
  app.delete("/api/routines/:id", (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (!r) return;
    timon.routines.delete(r.id);
    timon.automations.emitAutomationEvent({ kind: "routine_deleted", row: r, origin: timon.automations.automationOriginOf(req) });
    res.json({ ok: true });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.effect(() => ctx.timon.routines.startRoutines());
}
export {
  apply
};
