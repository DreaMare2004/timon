/** `GET /api/projects/activity`: what `activity.ts` reads, for one viewer. */
import type { Router } from 'express';
import { agentsInMission, projectsActivityResponse, workspaceMissionsPerDay } from './activity.js';
import { timon } from './timon.js';

export function registerProjectActivityRoutes(app: Router): void {
  const { requireAuth, viewerFromRequest } = timon.identity;
  const { listAgents, listWorkspaceRecords, visibleProjectSlugs } = timon.projects;
  // Signed-in callers only: the live part names the agents in a mission, and
  // both new parts are scoped to the caller's own missions.
  app.get('/api/projects/activity', (req, res) => {
    if (!requireAuth(req, res)) return;
    try {
      const visible = visibleProjectSlugs(viewerFromRequest(req));
      const seen = visible === null ? null : new Set([...visible].map((slug) => slug.toLowerCase()));
      const byProject = new Map<string, number>();
      const bump = (slug: string | null | undefined, at: number | null | undefined) => {
        if (!slug || !at) return;
        const key = slug.toLowerCase();
        if (seen && !seen.has(key)) return;
        byProject.set(key, Math.max(byProject.get(key) ?? 0, at));
      };

      for (const row of timon.projects.listProjectRows()) bump(row.slug, row.last_activity);

      const agents = listAgents();
      const projectOfAgent = new Map<string, string>();
      for (const a of agents) {
        if (a.project) projectOfAgent.set(a.name, a.project);
      }
      for (const r of timon.projects.lastActivityByAgent()) {
        bump(projectOfAgent.get(r.agent_name), r.at);
      }

      const viewer = viewerFromRequest(req);
      const now = Date.now();
      // The caller's own missions, still filtered: removed from a project, one
      // no longer learns who works on it.
      const inMission = Object.entries(agentsInMission(agents, viewer, now)).filter(([slug]) => !seen || seen.has(slug));
      res.json(projectsActivityResponse().parse({
        activity: Object.fromEntries(byProject),
        in_mission: Object.fromEntries(inMission),
        ...workspaceMissionsPerDay(listWorkspaceRecords(), agents, viewer, now),
      }));
    } catch (err) {
      res.status(500).json(timon.kit.apiError('project_request_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });
}
