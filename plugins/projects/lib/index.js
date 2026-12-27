// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/activity.ts
var ACTIVITY_DAYS = 7;
var projectsActivityResponse = () => timon.kit.z.object({
  /** Last known activity of each project (lower-case slug), epoch ms. */
  activity: timon.kit.z.record(timon.kit.z.string(), timon.kit.z.number()),
  /** Agents whose mission is in a turn right now, per project (lower-case slug), sorted. A project with none is absent. */
  in_mission: timon.kit.z.record(timon.kit.z.string(), timon.kit.z.array(timon.kit.z.string())),
  /** The seven local days the counts cover, oldest first (`YYYY-MM-DD`, the daemon's time zone). */
  days: timon.kit.z.array(timon.kit.z.string()).length(ACTIVITY_DAYS),
  /** Missions started per day, aligned on `days`, per workspace slug. */
  workspaces: timon.kit.z.record(timon.kit.z.string(), timon.kit.z.object({
    missions_per_day: timon.kit.z.array(timon.kit.z.number().int().nonnegative()).length(ACTIVITY_DAYS)
  }).strict())
}).strict();
function dayStarts(now) {
  const starts = [];
  for (let back = ACTIVITY_DAYS - 1; back >= 0; back--) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - back);
    starts.push(day.getTime());
  }
  return starts;
}
function localDate(at) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function agentsInMission(agents, viewer, now, turnActive = timon.projects.missionTurnActive) {
  const projectOf = /* @__PURE__ */ new Map();
  for (const a of agents) if (a.project) projectOf.set(a.name, a.project.toLowerCase());
  const byProject = /* @__PURE__ */ new Map();
  for (const m of timon.projects.listActiveMissions(now, viewer)) {
    if (m.status !== "running" || !turnActive(m.id)) continue;
    const slug = projectOf.get(m.agent_name);
    if (!slug) continue;
    const names = byProject.get(slug) ?? /* @__PURE__ */ new Set();
    names.add(m.agent_name);
    byProject.set(slug, names);
  }
  return Object.fromEntries([...byProject].map(([slug, names]) => [slug, [...names].sort()]));
}
function workspaceMissionsPerDay(workspaces, agents, viewer, now) {
  const starts = dayStarts(now);
  const workspaceOfProject = /* @__PURE__ */ new Map();
  for (const w of workspaces) for (const p of w.projects) workspaceOfProject.set(p.toLowerCase(), w.slug);
  const workspaceOfAgent = /* @__PURE__ */ new Map();
  for (const a of agents) {
    const slug = a.project ? workspaceOfProject.get(a.project.toLowerCase()) : void 0;
    if (slug) workspaceOfAgent.set(a.name, slug);
  }
  for (const w of workspaces) if (w.lead_agent) workspaceOfAgent.set(w.lead_agent, w.slug);
  const counts = new Map(workspaces.map((w) => [w.slug, new Array(ACTIVITY_DAYS).fill(0)]));
  for (const row of timon.projects.missionStartsByDay(starts, viewer)) {
    const slug = workspaceOfAgent.get(row.agent_name);
    const perDay = slug ? counts.get(slug) : void 0;
    if (perDay && row.day >= 0 && row.day < ACTIVITY_DAYS) perDay[row.day] = (perDay[row.day] ?? 0) + row.n;
  }
  return {
    days: starts.map(localDate),
    workspaces: Object.fromEntries([...counts].map(([slug, perDay]) => [slug, { missions_per_day: perDay }]))
  };
}

// src/activity-routes.ts
function registerProjectActivityRoutes(app) {
  const { requireAuth, viewerFromRequest } = timon.identity;
  const { listAgents, listWorkspaceRecords, visibleProjectSlugs } = timon.projects;
  app.get("/api/projects/activity", (req, res) => {
    if (!requireAuth(req, res)) return;
    try {
      const visible = visibleProjectSlugs(viewerFromRequest(req));
      const seen = visible === null ? null : new Set([...visible].map((slug) => slug.toLowerCase()));
      const byProject = /* @__PURE__ */ new Map();
      const bump = (slug, at) => {
        if (!slug || !at) return;
        const key = slug.toLowerCase();
        if (seen && !seen.has(key)) return;
        byProject.set(key, Math.max(byProject.get(key) ?? 0, at));
      };
      for (const row of timon.projects.listProjectRows()) bump(row.slug, row.last_activity);
      const agents = listAgents();
      const projectOfAgent = /* @__PURE__ */ new Map();
      for (const a of agents) {
        if (a.project) projectOfAgent.set(a.name, a.project);
      }
      for (const r of timon.projects.lastActivityByAgent()) {
        bump(projectOfAgent.get(r.agent_name), r.at);
      }
      const viewer = viewerFromRequest(req);
      const now = Date.now();
      const inMission = Object.entries(agentsInMission(agents, viewer, now)).filter(([slug]) => !seen || seen.has(slug));
      res.json(projectsActivityResponse().parse({
        activity: Object.fromEntries(byProject),
        in_mission: Object.fromEntries(inMission),
        ...workspaceMissionsPerDay(listWorkspaceRecords(), agents, viewer, now)
      }));
    } catch (err) {
      res.status(500).json(timon.kit.apiError("project_request_failed", err.message, { detail: err.message }));
    }
  });
}

// src/usage-routes.ts
var DEFAULT_SINCE = "7d";
function registerProjectUsageRoutes(app) {
  const { apiError, z } = timon.kit;
  const { rejectIfProjectDenied, rejectUnlessAny } = timon.identity;
  const { listProjects, parseTimeBound, projectUsage } = timon.projects;
  const SlugSchema = z.string().regex(/^[A-Za-z0-9._-]{1,64}$/);
  app.get("/api/projects/:slug/usage", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!req.auth) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    if (rejectUnlessAny(req, res, ["projects:read", "projects:manage"])) return;
    const raw = String(req.params.slug ?? "");
    const slug = SlugSchema.safeParse(raw);
    if (!slug.success || !listProjects().includes(slug.data)) {
      res.status(404).json(apiError("project_not_found", `project not found: ${raw}`));
      return;
    }
    if (rejectIfProjectDenied(req, res, slug.data, "view")) return;
    const given = typeof req.query.since === "string" && req.query.since.trim() ? req.query.since : DEFAULT_SINCE;
    const now = Date.now();
    const since = parseTimeBound(given, now);
    if (since === null || since > now) {
      res.status(400).json(apiError("usage_since_invalid", `invalid since: ${given}`));
      return;
    }
    res.json(projectUsage(slug.data, since, now));
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const router = ctx.timon.http.router();
  registerProjectActivityRoutes(router);
  registerProjectUsageRoutes(router);
}
export {
  apply
};
