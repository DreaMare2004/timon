/**
 * The group message: one text to several agents, or to a project through its orchestrator.
 *
 *   POST /api/chrome-extension/messages/group
 *     { agents?: string[], projects?: string[], message, page_context?, image?, group_id?, missions?: { <agent>: <mission id> } }
 *     -> { group_id, members: [{ agent, mission_id, spawned, lead, project?, error? }], page_attached, pages_attached, page_truncated }
 *
 * Authentication: the extension's own token (`tcx_…`, checked by the gate in `chrome-extension/auth.ts` before
 * anything else); another account's conversation is a 404. Each member is an ordinary conversation, linked to the
 * others by `group_id` (see `chrome-extension/group.ts`). `missions` continues the conversations of an earlier
 * group message; an agent without one starts a new conversation.
 */
import { randomUUID } from 'node:crypto';
import type { Router } from 'express';
import type { MissionRow } from '../../../orchestrator/src/db.js';
import { timon } from './timon.js';

const { z } = timon.kit;

const MESSAGE_MAX = 20_000;
const Name = z.string().min(1).max(128);
const GroupBody = z.object({
  agents: z.array(Name).max(timon.chrome.GROUP_MEMBERS_MAX).default([]),
  projects: z.array(Name).max(timon.chrome.GROUP_PROJECTS_MAX).default([]),
  message: z.string().max(MESSAGE_MAX).refine((text) => text.trim() !== '', 'message is empty'),
  page_context: timon.chrome.pageContextsSchema.optional(),
  image: timon.chrome.imageSchema.optional(),
  /** Continues a group the panel already holds. */
  group_id: z.string().uuid().optional(),
  /** The conversations of an earlier group message, by agent. */
  missions: z.record(Name, z.string().uuid()).optional(),
  /** The browser window of the panel the person typed in: the agents open their tabs there. */
  window_id: z.number().int().min(0).optional(),
}).strict().refine((b) => b.agents.length + b.projects.length > 0, { message: 'name at least one agent or project' });

type Target = { agent: string; lead: boolean; project?: string; projectName?: string };
type MemberResult = { agent: string; mission_id?: string; spawned?: boolean; lead: boolean; project?: string; error?: { code: string; message: string } };

export function registerGroupRoutes(app: Router): void {
  app.post('/api/chrome-extension/messages/group', async (req, res) => {
    const body = GroupBody.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json({ ...timon.kit.apiError('invalid_request', 'invalid request'), issues: body.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
      return;
    }
    const grant = timon.chrome.extensionGrant(req)!;
    // Project sharing: neither an agent nor a project the person may not see is named back.
    const viewer = timon.identity.viewerFromRequest(req);
    const visible = timon.chrome.agentsSeenBy(viewer).filter((a) => !a.ephemeral);
    const visibleProjects = timon.projects.visibleProjectSlugs(viewer);

    // Who is addressed: the named agents, then each project's orchestrator (which splits the work itself).
    const targets = new Map<string, Target>();
    for (const raw of body.data.agents) {
      const agent = timon.agents.canonicalAgentName(raw);
      const known = visible.find((a) => a.name === agent);
      if (!known) {
        res.status(404).json(timon.kit.apiError('agent_not_found', 'agent not found'));
        return;
      }
      targets.set(agent, { agent, lead: known.role === 'orchestrator' });
    }
    for (const slug of body.data.projects) {
      if (!timon.projects.listProjects().includes(slug) || (visibleProjects !== null && !visibleProjects.has(slug))) {
        res.status(404).json(timon.kit.apiError('project_not_found', 'project not found'));
        return;
      }
      const lead = timon.chrome.orchestratorOf(visible, slug);
      if (!lead) {
        res.status(404).json(timon.kit.apiError('project_without_orchestrator', 'This project has no orchestrator to receive the message.'));
        return;
      }
      targets.set(lead.name, { agent: lead.name, lead: true, project: slug, projectName: timon.projects.readMeta(slug).name || slug });
    }
    if (targets.size > timon.chrome.GROUP_MEMBERS_MAX) {
      res.status(400).json(timon.kit.apiError('group_too_large', `A message reaches at most ${timon.chrome.GROUP_MEMBERS_MAX} agents.`));
      return;
    }
    // Seeing an agent is not starting a turn on it: a reader of its project is refused.
    for (const target of targets.values()) {
      if (timon.identity.rejectIfAgentDenied(req, res, target.agent, 'launch')) return;
    }

    // The conversations to continue are the person's own, and belong to the agent they are named for.
    const existing = new Map<string, MissionRow>();
    for (const target of targets.values()) {
      const id = body.data.missions?.[target.agent];
      if (!id) continue;
      const mission = timon.missions.get(timon.identity.viewerFromRequest(req), id);
      if (!mission) {
        res.status(404).json(timon.kit.apiError('mission_not_found', 'mission not found'));
        return;
      }
      if (mission.agent_name !== target.agent) {
        res.status(400).json(timon.kit.apiError('mission_agent_mismatch', 'This conversation belongs to another agent.'));
        return;
      }
      existing.set(target.agent, mission);
    }
    if (existing.size < targets.size && !timon.identity.requestHasPermission(req, 'missions:spawn')) {
      res.status(403).json(timon.kit.apiError('spawn_not_allowed', 'Starting a conversation is not allowed for this account.'));
      return;
    }

    const plan = timon.chrome.planTurn(body.data.message, body.data.page_context, body.data.image);
    if (!plan.ok) {
      res.status(plan.status).json(plan.body);
      return;
    }
    const roster = [...targets.values()].map((t) => ({ agent: t.agent, lead: t.lead }));

    // One failing member never blocks the others: each reports its own outcome.
    const members: MemberResult[] = await Promise.all([...targets.values()].map(async (target): Promise<MemberResult> => {
      const base = { agent: target.agent, lead: target.lead, ...(target.project ? { project: target.project } : {}) };
      const extra = timon.chrome.groupGuidance(target.agent, roster, target.projectName);
      try {
        const mission = existing.get(target.agent);
        if (mission) {
          const turn = plan.turnFor(mission.id, timon.missions.backendOf(mission), extra);
          const outcome = await timon.missions.sendTurn(mission, { input: turn.input, images: turn.images }, timon.chrome.chromeOrigin(body.data.window_id), turn.shown, timon.identity.viewerFromRequest(req));
          if (outcome.status >= 300) {
            const failure = outcome.body as { error?: unknown; message?: unknown };
            return { ...base, mission_id: mission.id, error: { code: typeof failure.error === 'string' ? failure.error : 'send_failed', message: typeof failure.message === 'string' ? failure.message : 'The message was not delivered.' } };
          }
          timon.chrome.db.markMissionUserEngaged(mission.id);
          return { ...base, mission_id: mission.id, spawned: false };
        }
        const missionId = randomUUID();
        const first = plan.turnFor(missionId, timon.missions.backendOf({ agent_name: target.agent, backend_override: null }), extra);
        await timon.missions.spawn(target.agent, first.input, undefined, {
          missionId, ownerUserId: grant.user.id, origin: timon.chrome.chromeOrigin(body.data.window_id), presentation: first.shown.presentation, images: first.images,
          missionLabel: body.data.message.trim().slice(0, 200), explicitResume: null,
        });
        return { ...base, mission_id: missionId, spawned: true };
      } catch (err) {
        if (err instanceof timon.missions.BackendExhaustedError) return { ...base, error: { code: 'backend_exhausted', message: err.message } };
        return { ...base, error: { code: 'conversation_start_failed', message: (err as Error).message.slice(0, 300) } };
      }
    }));

    const reached = members.filter((m) => m.mission_id && !m.error);
    if (reached.length === 0) {
      res.status(502).json({ ...timon.kit.apiError('group_send_failed', 'No agent received the message.'), members });
      return;
    }
    const groupId = body.data.group_id ?? randomUUID();
    // Every conversation of the group is linked, including the ones continued, so the tab lock sees them all.
    const linked = [...members.filter((m) => m.mission_id).map((m) => ({ agent: m.agent, mission: m.mission_id! }))];
    if (!timon.chrome.registerGroup(groupId, grant.user.id, linked)) {
      res.status(409).json(timon.kit.apiError('group_conflict', 'This group belongs to someone else.'));
      return;
    }
    res.status(members.some((m) => m.spawned) ? 201 : 200).json({
      group_id: groupId, members, page_attached: plan.attached, pages_attached: plan.pagesAttached, page_truncated: plan.truncated,
    });
  });
}
