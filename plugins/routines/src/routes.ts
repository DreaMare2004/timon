/**
 * The routes of the recurring tasks, driven by a cron expression, and of the
 * nightly backup, which is one of them.
 */
import type { Request, Response, Router } from 'express';
import type { AgentConfig } from '../../../orchestrator/src/agent-config.js';
import type { ApiErrorBody } from '../../../orchestrator/src/api-error.js';
import type { RoutineExtras, RoutineRow, TaskType } from '../../../orchestrator/src/db.js';
import { awaitsActivation, canOfferActivation, offerActivation, registerActivationCard, ROUTINE_ON_CARD } from './activation-card.js';
import { timon } from './timon.js';

/**
 * A routine is a schedule trigger (same rows, same Triggers page): the routes
 * ask what `/api/triggers` asks — an identity, `triggers:manage`, and the
 * caller only reaches its own rows (superadmin: all). Ownerless rows (the
 * daemon's, the nightly backup) are the superadmin's (TODO #573).
 */
const ROUTINES_PERMISSION = 'triggers:manage';
/** A routine opens tasks: what a trigger's `task` action needs. */
const TASK_PERMISSION = 'kanban:write';

function manager(req: Request, res: Response): boolean {
  if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return false; }
  if (!timon.identity.requestHasPermission(req, ROUTINES_PERMISSION)) {
    timon.identity.forbidden(req, res, { kind: 'permission', permission: ROUTINES_PERMISSION });
    return false;
  }
  return true;
}

function visible(req: Request, row: RoutineRow): boolean {
  if (req.auth?.isSuperadmin) return true;
  const me = req.auth?.user?.id ?? null;
  return me !== null && row.owner_user_id === me;
}

/** Someone else's routine answers like a missing one: its id leaks nothing. */
function loadVisible(req: Request, res: Response): RoutineRow | null {
  const value: unknown = req.params.id;
  const row = typeof value === 'string' ? timon.routines.get(value) : null;
  if (!row || !visible(req, row)) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return null; }
  return row;
}

/**
 * Can this caller make `agent` receive a task at every tick? Its rows carry no
 * grants nor acting agent, so the run does not re-check: the save does, as a
 * trigger's save does — delegation first, then the task permission.
 */
function taskRefusal(req: Request, agent: string): ApiErrorBody | null {
  const denied = timon.identity.delegationRefusal(req, agent);
  if (denied) return timon.kit.apiError('orchestration_denied', `task refused: ${denied}`, { detail: denied });
  if (!timon.identity.requestHasPermission(req, TASK_PERMISSION)) {
    return timon.kit.apiError('routine_not_permitted', `not permitted: a routine opens tasks, which needs ${TASK_PERMISSION}`, { permission: TASK_PERMISSION });
  }
  return null;
}

/**
 * A routine opens a task at every tick, long after the mission that made it
 * and its revoked token: like a trigger (TODO #529), what an agent sets up is
 * born off and runs once a person switched it on. An agent cannot switch one
 * on, and changing what an enabled one does switches it off. When a person is
 * in front of the mission, a card asks them there (`activation-card.ts`).
 *
 * A mission running with no safeguards (`bypassPermissions`) lifts that rule,
 * as for a trigger: its shell already runs any command, so its routine is
 * saved as asked (on by default), switched on by the agent, and left on when
 * the agent reshapes it; traced in the mission thread and audited
 * (maintainers' decision, 30/11/2026). Its row carries no acting agent, so the
 * boot sweep of the agents' unapproved triggers never reaches it.
 */
const AGENT_ROUTINE_OFF = 'Saved switched off: a routine an agent sets up only runs once the user switches it on '
  + '(Triggers page). Tell the user it is waiting for them; do not create it again.';
const ROUTINE_BEHAVIOUR = ['agent_name', 'prompt', 'task_type', 'cron_expr', 'project', 'strict_agent'] as const;

/** A card failure after a successful save must not prompt the agent to retry the write. */
function activationMessage(req: Request, row: RoutineRow, message: string | null = null): string {
  try {
    return offerActivation(req, row, message) ? ROUTINE_ON_CARD : AGENT_ROUTINE_OFF;
  } catch (err) {
    // The error message may contain the routine's prompt.
    const kind = err instanceof Error ? err.constructor.name : typeof err;
    console.warn(`[routines] Could not offer an activation card for saved routine ${row.id} (${req.method}, ${kind})`);
    return AGENT_ROUTINE_OFF;
  }
}

/**
 * The extras a routine copies onto each task it opens (`kanban_add`'s fields,
 * same bounds). Absent = unchanged on an update; null or an empty list clears.
 */
function extrasSchema() {
  const { z } = timon.kit;
  const list = z.array(z.string().min(1).max(512)).max(256).nullable().optional();
  return z.object({ extra_skills: list, extra_mcp_servers: list, extra_allowed_tools: list });
}

/** The extras of a request body, or the zod message that refuses them. */
function parseExtras(body: unknown): { ok: true; value: RoutineExtras } | { ok: false; error: string } {
  const parsed = extrasSchema().safeParse(body ?? {});
  if (parsed.success) return { ok: true, value: parsed.data };
  const issue = parsed.error.issues[0];
  return { ok: false, error: `${issue?.path.join('.') || 'body'}: ${issue?.message ?? 'invalid'}` };
}

/** `strict_agent` of a request body: absent = unchanged on an update, false on a create. */
function parseStrict(body: unknown): { ok: true; value: boolean | undefined } | { ok: false; error: string } {
  const { z } = timon.kit;
  const parsed = z.object({ strict_agent: z.boolean().optional() }).safeParse(body ?? {});
  if (parsed.success) return { ok: true, value: parsed.data.strict_agent };
  return { ok: false, error: `strict_agent: ${parsed.error.issues[0]?.message ?? 'invalid'}` };
}

/**
 * A strict routine's agent is judged as the dispatcher will judge its tasks
 * (an orchestrator of the project is accepted, the holder of another role is
 * not): refused at the save rather than blocked at every tick.
 */
function strictRefusal(agent: string, taskType: TaskType | undefined, project: string | null): ApiErrorBody | null {
  const refusal = timon.routines.routineStrictRefusal({ agent_name: agent, task_type: taskType, project });
  return refusal ? timon.kit.apiError('routine_strict_agent_refused', refusal, { detail: refusal }) : null;
}

function hasExtras(extras: RoutineExtras): boolean {
  return extras.extra_skills !== undefined || extras.extra_mcp_servers !== undefined
    || extras.extra_allowed_tools !== undefined;
}

/**
 * The extras go to a task at every tick, which then starts like one a person
 * wrote (the dispatcher re-judges only a mission's tasks): the rule is
 * `kanban_add`'s, applied at the save. From an agent's token, no tool, no
 * skill that pre-authorises one and no stdio MCP server the agent does not
 * already hold. `kept` is the routine being edited, when its agent stays: the
 * extras it already carries were judged then, and re-sending them grants
 * nothing new.
 */
function extrasWidening(req: Request, extras: RoutineExtras, agent: string, kept: RoutineRow | null): string | null {
  if (!hasExtras(extras)) return null;
  const config = (() => { try { return timon.agents.loadConfig(agent); } catch { return null; } })();
  let granted: AgentConfig | null = config;
  if (kept) {
    const stored = timon.routines.routineTaskExtras(kept);
    granted = {
      ...config,
      allowed_tools: [...(config?.allowed_tools ?? []), ...stored.extraAllowedTools, ...timon.agents.readSkillsAllowedTools(stored.extraSkills)],
      mcp_servers: [...(config?.mcp_servers ?? []), ...stored.extraMcpServers],
    } as AgentConfig;
  }
  return timon.identity.spawnWideningDenied(req, extras, granted, agent);
}

/** Whether `extras` changes what `row` copies onto its tasks (order counts, as stored). */
function extrasChanged(extras: RoutineExtras, row: RoutineRow): boolean {
  return (['extra_skills', 'extra_mcp_servers', 'extra_allowed_tools'] as const).some((key) => {
    const sent = extras[key];
    if (sent === undefined) return false;
    return (sent?.length ? JSON.stringify(sent) : null) !== row[key];
  });
}

/** Mission tokens are agents. Read from the credential, never from a header. */
function callerIsAgent(req: Request): boolean {
  return req.auth?.kind === 'api-token';
}

/**
 * The nightly backup archives the whole home, every account's data included,
 * and its status names where those archives lie: the superadmin's, like
 * `POST /api/admin/export` and `ctx.backup.enable` (TODO #611). A mission
 * reaches it only when its owner is a developer account; an ordinary one is
 * capped and gets a 403 pointing to the CLI.
 */
function backupOperator(req: Request, res: Response): boolean {
  if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return false; }
  if (!req.auth.isSuperadmin) {
    timon.identity.forbidden(req, res, {
      kind: 'operator',
      hint: 'The nightly backup covers every account: a superadmin manages it, or the operator runs `timon backup status|enable` from a terminal.',
    });
    return false;
  }
  return true;
}

export function registerRoutes(app: Router): void {
  registerActivationCard({
    permissions: [ROUTINES_PERMISSION, TASK_PERMISSION],
    visible,
    refusal: (req, row) => taskRefusal(req, row.agent_name)
      ?? (row.strict_agent === 1 ? strictRefusal(row.agent_name, row.task_type, row.project) : null),
  });

  app.get('/api/backup/status', (req, res) => {
    if (!backupOperator(req, res)) return;
    res.json(timon.routines.backupStatus());
  });

  app.post('/api/backup/enable', (req, res) => {
    if (!backupOperator(req, res)) return;
    try {
      res.json({ ok: true, ...timon.routines.enableBackupRoutine() });
    } catch (err) {
      res.status(400).json(timon.kit.apiError('backup_enable_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/routines', (req, res) => {
    if (!manager(req, res)) return;
    res.json({ routines: timon.routines.list().filter((r) => visible(req, r)) });
  });

  app.get('/api/routines/:id', (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (r) res.json({ routine: r });
  });

  app.post('/api/routines', (req, res) => {
    if (!manager(req, res)) return;
    const body = req.body as {
      name?: string; agent_name?: string; prompt?: string;
      task_type?: string; cron_expr?: string; enabled?: boolean;
      project?: string | null;
    };
    if (!body.name || !body.agent_name || !body.prompt || !body.cron_expr) {
      res.status(400).json(timon.kit.apiError('routine_fields_required', 'name, agent_name, prompt, cron_expr required'));
      return;
    }
    if (body.task_type !== undefined && !timon.routines.isTaskType(body.task_type)) {
      res.status(400).json(timon.kit.apiError('task_type_invalid', `invalid task_type "${body.task_type}"`, { type: String(body.task_type) }));
      return;
    }
    // The agent's `message` is posted above the card: without one, it goes nowhere.
    const card = timon.proposals.splitCardMessage(req.body);
    if (!card.ok) { res.status(400).json(timon.kit.apiError('trigger_message_invalid', card.defect)); return; }
    const extras = parseExtras(req.body);
    if (!extras.ok) { res.status(400).json({ error: extras.error }); return; }
    const strict = parseStrict(req.body);
    if (!strict.ok) { res.status(400).json({ error: strict.error }); return; }
    const refused = taskRefusal(req, body.agent_name);
    if (refused) { res.status(403).json(refused); return; }
    const unroutable = strict.value === true
      ? strictRefusal(body.agent_name, body.task_type as TaskType | undefined, body.project ?? null) : null;
    if (unroutable) { res.status(400).json(unroutable); return; }
    const widening = extrasWidening(req, extras.value, body.agent_name, null);
    if (widening) { timon.identity.rejectOverride(req, res, 'routine.override_denied', `agent:${body.agent_name}`, widening); return; }
    const byAgent = callerIsAgent(req);
    const bypass = byAgent ? timon.automations.bypassMission(req) : null;
    const guarded = byAgent && !bypass;
    let r: RoutineRow;
    try {
      r = timon.routines.createRoutine({
        name: body.name,
        agent_name: body.agent_name,
        prompt: body.prompt,
        task_type: body.task_type as TaskType | undefined,
        cron_expr: body.cron_expr,
        enabled: guarded ? false : body.enabled,
        project: body.project ?? null,
        ownerUserId: req.auth?.user?.id ?? null,
        strict_agent: strict.value === true,
        ...extras.value,
      });
    } catch (err) {
      res.status(400).json(timon.kit.apiError('routine_save_failed', (err as Error).message, { detail: (err as Error).message }));
      return;
    }
    timon.automations.emitAutomationEvent({ kind: 'routine_created', row: r, origin: timon.automations.automationOriginOf(req) });
    if (bypass) {
      timon.automations.traceUnattended(bypass, { id: r.id, name: r.name, source: 'schedule', enabled: r.enabled }, []);
      timon.identity.auditRequest(req, 'routine.create.unattended', r.id);
    }
    res.status(201).json({
      routine: r,
      ...(bypass ? { created_unattended: true, message: timon.automations.unattendedMessage(r.enabled === 1, false) } : {}),
      ...(guarded ? { needs_activation: true, message: body.enabled === false ? AGENT_ROUTINE_OFF : activationMessage(req, r, card.message) } : {}),
    });
  });

  app.put('/api/routines/:id', (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (!r) return;
    const body = req.body as Record<string, unknown>;
    if (body.task_type !== undefined && !timon.routines.isTaskType(body.task_type)) {
      res.status(400).json(timon.kit.apiError('task_type_invalid', `invalid task_type "${body.task_type}"`, { type: String(body.task_type) }));
      return;
    }
    const extras = parseExtras(body);
    if (!extras.ok) { res.status(400).json({ error: extras.error }); return; }
    const strict = parseStrict(body);
    if (!strict.ok) { res.status(400).json({ error: strict.error }); return; }
    const fields = {
      name: typeof body.name === 'string' ? body.name : undefined,
      agent_name: typeof body.agent_name === 'string' ? body.agent_name : undefined,
      prompt: typeof body.prompt === 'string' ? body.prompt : undefined,
      task_type: body.task_type as TaskType | undefined,
      cron_expr: typeof body.cron_expr === 'string' ? body.cron_expr : undefined,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
      project: 'project' in body ? (body.project as string | null) : undefined,
      strict_agent: strict.value,
      ...extras.value,
    };
    // Switching off (or renaming) asks nothing more; anything that leaves it
    // opening tasks needs the caller to be allowed to open them, as on create.
    const offOnly = Object.entries(fields).every(([key, value]) => value === undefined || key === 'name'
      || (key === 'enabled' && value === false));
    if (!offOnly) {
      const refused = taskRefusal(req, fields.agent_name ?? r.agent_name);
      if (refused) { res.status(403).json(refused); return; }
      const willBeStrict = fields.strict_agent ?? r.strict_agent === 1;
      // Merged as the save merges it: a null project keeps the stored one.
      const unroutable = willBeStrict
        ? strictRefusal(fields.agent_name ?? r.agent_name, fields.task_type ?? r.task_type, fields.project ?? r.project) : null;
      if (unroutable) { res.status(400).json(unroutable); return; }
    }
    // A routine handed to another agent carries its extras there: they are
    // judged again against that agent, as a reassigned task's are.
    const agent = fields.agent_name ?? r.agent_name;
    const reassigned = agent !== r.agent_name;
    const stored = timon.routines.routineTaskExtras(r);
    const judged: RoutineExtras = reassigned ? {
      extra_skills: fields.extra_skills === undefined ? stored.extraSkills : fields.extra_skills,
      extra_mcp_servers: fields.extra_mcp_servers === undefined ? stored.extraMcpServers : fields.extra_mcp_servers,
      extra_allowed_tools: fields.extra_allowed_tools === undefined ? stored.extraAllowedTools : fields.extra_allowed_tools,
    } : extras.value;
    const widening = extrasWidening(req, judged, agent, reassigned ? null : r);
    if (widening) { timon.identity.rejectOverride(req, res, 'routine.override_denied', `agent:${agent}`, widening); return; }
    let switchedOff = false;
    let asksPerson = false;
    // No safeguards: the agent switches on, and edits without switching off.
    const bypass = callerIsAgent(req) ? timon.automations.bypassMission(req) : null;
    if (callerIsAgent(req) && !bypass) {
      if (r.enabled !== 1 && fields.enabled === true) {
        if (!canOfferActivation(req)) {
          res.status(403).json(timon.kit.apiError('routine_enable_by_agent', 'an agent cannot switch a routine on: the user does it (Triggers page)'));
          return;
        }
        // It stays off: what the agent asked for becomes a question to the person.
        fields.enabled = undefined;
        asksPerson = true;
      }
      // The card it waits on shows the former version, and refuses from now on: the new one gets its own.
      if (r.enabled !== 1 && fields.enabled !== false && awaitsActivation(req, r.id)) asksPerson = true;
      switchedOff = r.enabled === 1 && fields.enabled !== false
        && (ROUTINE_BEHAVIOUR.some((key) => fields[key] !== undefined
          && (key === 'strict_agent' ? fields.strict_agent !== (r.strict_agent === 1) : fields[key] !== r[key]))
          || extrasChanged(extras.value, r));
      if (switchedOff) fields.enabled = false;
    }
    let updated: RoutineRow;
    try {
      updated = timon.routines.updateRoutine(r.id, fields);
    } catch (err) {
      res.status(400).json(timon.kit.apiError('routine_save_failed', (err as Error).message, { detail: (err as Error).message }));
      return;
    }
    timon.automations.emitAutomationEvent({ kind: 'routine_updated', row: updated, origin: timon.automations.automationOriginOf(req) });
    if (bypass) timon.identity.auditRequest(req, 'routine.update.unattended', r.id);
    res.json({
      routine: updated,
      ...(switchedOff || asksPerson ? { needs_activation: true, message: activationMessage(req, updated) } : {}),
    });
  });

  app.delete('/api/routines/:id', (req, res) => {
    if (!manager(req, res)) return;
    const r = loadVisible(req, res);
    if (!r) return;
    timon.routines.delete(r.id);
    timon.automations.emitAutomationEvent({ kind: 'routine_deleted', row: r, origin: timon.automations.automationOriginOf(req) });
    res.json({ ok: true });
  });
}
