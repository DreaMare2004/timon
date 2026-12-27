/**
 * Routes of the journeys the person taught ("Show Timon once"). Every route is the extension's, on its
 * own token (`tcx_…`, checked by the gate in `chrome-extension/auth.ts` before anything else).
 *
 *   GET  /api/chrome-extension/skills   the journeys taught from Chrome: agents, start URL and routine
 *   POST /api/chrome-extension/skills   create a skill from recorded steps, attach it to an agent,
 *                                       and optionally schedule a routine that reminds the person to replay it
 *
 * A skill is a file every attached agent reads, and an attachment rewrites that agent's prompt: the
 * account needs `skills:manage` and `agents:manage`, the same rights the app asks for. A routine is a
 * schedule trigger with a `notify` action only (`triggers:manage`): the replay itself needs a lent tab,
 * which only the person can give, so the routine opens the tab and asks; it never acts alone.
 */
import type { Request, Response, Router } from 'express';
import type { z as Zod } from 'zod';
import type { TriggerRow } from '../../../orchestrator/src/triggers/store.js';
import { timon } from './timon.js';

const { z } = timon.kit;

const ATTEMPTS = 20;

function invalid(res: Response, issues?: Zod.ZodIssue[]): void {
  res.status(400).json({ ...timon.kit.apiError('invalid_request', 'invalid request'), ...(issues ? { issues: issues.map((i) => `${i.path.join('.')}: ${i.message}`) } : {}) });
}

/** What the extension needs of a routine: when it last fired, so it can bring the person back. */
function routineView(row: TriggerRow) {
  const trigger = timon.triggers.parseTrigger(row);
  if (!trigger || trigger.source !== 'schedule') return null;
  return { id: row.id, cron: trigger.config.cron, tz: trigger.config.tz ?? null, enabled: trigger.enabled, last_run_at: row.last_run_at, next_run_at: row.next_run_at };
}

/** The routines of this account, by the skill their notification names. */
function routinesOf(userId: string): Map<string, ReturnType<typeof routineView>> {
  const out = new Map<string, ReturnType<typeof routineView>>();
  for (const row of timon.triggers.listTriggerRows({ source: 'schedule', ownerId: userId })) {
    const trigger = timon.triggers.parseTrigger(row);
    const action = trigger?.actions.find((a) => a.type === 'notify');
    const marked = action?.type === 'notify' ? action.body?.split('\n').find((l) => l.startsWith(timon.chrome.ROUTINE_MARKER)) : undefined;
    if (marked) out.set(marked.slice(timon.chrome.ROUTINE_MARKER.length).trim(), routineView(row));
  }
  return out;
}

function createSkill(name: string, build: (id: string) => string): string {
  for (let n = 1; n <= ATTEMPTS; n++) {
    const id = timon.chrome.skillIdFor(name, n === 1 ? '' : `-${n}`);
    try {
      timon.chrome.upsertSkill(id, build(id), { createOnly: true });
      return id;
    } catch (err) {
      if (!(err instanceof timon.chrome.SkillExistsError)) throw err;
    }
  }
  throw new timon.chrome.SkillExistsError(timon.chrome.skillIdFor(name));
}

function missing(req: Request, res: Response, permission: string): boolean {
  if (timon.identity.requestHasPermission(req, permission)) return false;
  res.status(403).json(timon.kit.apiError('permission_denied', `This account is not allowed to do that (${permission}).`, { permission }));
  return true;
}

export function registerSkillsRoutes(app: Router): void {
  app.get('/api/chrome-extension/skills', (req, res) => {
    if (missing(req, res, 'skills:manage')) return;
    const routines = routinesOf(timon.chrome.extensionGrant(req)!.user.id);
    const attached = timon.chrome.listSkillAttachments({ scope: 'agent' });
    const skills = timon.chrome.listSkills().filter((s) => s.id.startsWith(timon.chrome.TAUGHT_SKILL_PREFIX)).map((s) => ({
      id: s.id, title: s.title, updated_at: s.updated_at,
      // Where a replay starts, for the tab a routine opens.
      start_url: /^Start at (https?:\/\/\S+)$/m.exec(timon.chrome.getSkill(s.id)?.content ?? '')?.[1] ?? null,
      agents: attached.filter((a) => a.skill === s.id && !a.exclude).map((a) => a.target),
      routine: routines.get(s.id) ?? null,
    }));
    res.json({ skills });
  });

  app.post('/api/chrome-extension/skills', (req, res) => {
    const body = timon.chrome.TeachBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    const b = body.data;
    if (missing(req, res, 'skills:manage') || missing(req, res, 'agents:manage')) return;
    if (b.routine && missing(req, res, 'triggers:manage')) return;
    // The triggers are a package of their own: without it a routine would be written and never fire.
    if (b.routine && !timon.triggers.triggersOn()) {
      res.status(409).json(timon.kit.apiError('triggers_absent', 'The Triggers plugin is off or uninstalled: teach the journey without a routine.'));
      return;
    }
    // Whatever the panel said: a value that is a card number is a variable, never a line of a file every agent reads.
    if (timon.chrome.secretStep(b.steps) >= 0) {
      res.status(422).json(timon.kit.apiError('secret_in_steps', 'A typed value looks like a secret: make it a variable.'));
      return;
    }
    if (!timon.agents.names().includes(b.agent)) {
      res.status(404).json(timon.kit.apiError('agent_not_found', 'agent not found'));
      return;
    }
    // Teaching an agent a skill changes it: `edit` on its project, a 404 outside it.
    if (timon.identity.rejectIfAgentDenied(req, res, b.agent, 'edit')) return;
    const grant = timon.chrome.extensionGrant(req)!;
    let cron: string | null = null;
    if (b.routine) {
      cron = timon.chrome.cronOf(b.routine);
      const problem = timon.triggers.scheduleCadenceProblem(cron, b.routine.tz);
      if (problem) return invalid(res, [{ code: 'custom', path: ['routine'], message: problem }]);
      try { timon.triggers.nextScheduleAt({ cron, tz: b.routine.tz }, Date.now()); } catch {
        return invalid(res, [{ code: 'custom', path: ['routine', 'tz'], message: 'unknown time zone' }]);
      }
    }
    let skill: string;
    try {
      skill = createSkill(b.name, (id) => timon.chrome.renderTaughtSkill(id, b));
    } catch (err) {
      if (err instanceof timon.chrome.SkillExistsError) {
        res.status(409).json(timon.kit.apiError('skill_exists', 'A skill with this name already exists: rename the journey.'));
        return;
      }
      throw err;
    }
    timon.chrome.putSkillAttachment({ skill, scope: 'agent', target: b.agent, mode: 'include', exclude: false });
    let routine: ReturnType<typeof routineView> = null;
    if (b.routine && cron) {
      const config = { cron, ...(b.routine.tz ? { tz: b.routine.tz } : {}) };
      const row = timon.triggers.insertTrigger({
        name: `Replay: ${b.name}`.slice(0, 120), slug: null, source: 'schedule', enabled: true, config, filter: null,
        // Only a notification: the replay needs the person to lend the tab, so the routine never acts on its own.
        actions: [{ type: 'notify', title: b.name.slice(0, 200), body: `${timon.chrome.ROUTINE_MARKER}${skill}`, level: 'report' }],
        secret: null, ownerUserId: grant.user.id, createdBy: 'user', creatorAgent: null, actingAgent: null,
        grants: ['notify'], nextRunAt: timon.triggers.nextScheduleAt(config, Date.now()),
      });
      routine = routineView(row);
    }
    res.status(201).json({ skill: { id: skill, agent: b.agent, steps: b.steps.length, routine } });
  });
}
