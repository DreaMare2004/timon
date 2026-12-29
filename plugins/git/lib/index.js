// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
function useCachedGit(req) {
  if (req.get("x-timon-git-refresh") !== "1") return true;
  timon.git.invalidateGitReads();
  return false;
}
function schemas() {
  const { z } = timon.kit;
  const { normalizeAgentName, isValidAgentName } = timon.agents;
  const { GIT_LOG_MAX, REMOTE_URL_MAX, REMOTE_URL_MESSAGES, REPO_PATH, checkRemoteUrl, validBranchName } = timon.git;
  const pathSegment = (max) => z.string().min(1).max(max).regex(/^[A-Za-z0-9._-]+$/).refine((s) => s !== "." && s !== "..", { message: "invalid name" });
  const SLUG = pathSegment(64);
  const AGENT_NAME = z.string().max(128).transform(normalizeAgentName).refine(isValidAgentName, { message: "invalid name" });
  const BRANCH = z.string().max(255).refine(validBranchName, { message: "invalid branch name" });
  const AgentParams = z.object({ name: AGENT_NAME }).strict();
  const SlugParams = z.object({ slug: SLUG }).strict();
  const REPO = REPO_PATH.optional();
  const StatusQuery = z.object({ slug: SLUG, repo: REPO }).strict();
  const ReposQuery = z.object({ slug: SLUG }).strict();
  const AgentGitQuery = z.object({ slug: SLUG.optional(), repo: REPO }).strict().refine((q) => q.repo === void 0 || q.slug !== void 0, { message: "repo needs a slug", path: ["repo"] });
  const count = (min, max) => z.string().regex(/^\d{1,6}$/).transform(Number).pipe(z.number().int().min(min).max(max));
  const LogQuery = z.object({
    slug: SLUG,
    limit: count(1, GIT_LOG_MAX).optional(),
    skip: count(0, 1e5).optional(),
    repo: REPO
  }).strict();
  const RepoQuery = z.object({ repo: REPO }).strict();
  const EmptyQuery = z.object({}).strict();
  const CreateRemoteBody = z.object({
    private: z.boolean().optional(),
    name: z.string().max(100).optional(),
    description: z.string().max(350).optional()
  }).strict();
  const EmptyBody = z.object({}).strict();
  const REMOTE_NAME = z.string().min(1).max(64).regex(/^[A-Za-z0-9_][A-Za-z0-9._-]*$/).refine((s) => !s.includes("..") && !s.endsWith(".") && !s.endsWith(".lock"), { message: "invalid remote name" });
  const REMOTE_URL = z.string().max(REMOTE_URL_MAX).superRefine((url, ctx) => {
    const checked = checkRemoteUrl(url);
    if (!checked.ok) ctx.addIssue({ code: z.ZodIssueCode.custom, message: REMOTE_URL_MESSAGES[checked.reason] });
  });
  const RemoteParams = z.object({ slug: SLUG, name: REMOTE_NAME }).strict();
  const PushBody = z.object({
    branch: z.union([z.literal(""), BRANCH]).optional(),
    remote: REMOTE_NAME.optional()
  }).strict();
  const AddRemoteBody = z.object({ name: REMOTE_NAME, url: REMOTE_URL, check: z.boolean().optional() }).strict();
  const SetRemoteUrlBody = z.object({ url: REMOTE_URL, check: z.boolean().optional() }).strict();
  const CheckoutBody = z.object({ slug: SLUG, branch: BRANCH, repo: REPO }).strict();
  const DeleteBranchBody = z.object({ slug: SLUG, branch: BRANCH, force: z.boolean().optional(), repo: REPO }).strict();
  return {
    AgentParams,
    SlugParams,
    StatusQuery,
    ReposQuery,
    AgentGitQuery,
    LogQuery,
    RepoQuery,
    EmptyQuery,
    CreateRemoteBody,
    EmptyBody,
    RemoteParams,
    PushBody,
    AddRemoteBody,
    SetRemoteUrlBody,
    CheckoutBody,
    DeleteBranchBody
  };
}
var READ_GIT = ["projects:manage", "widget:git", "plugin:@timon/git", "plugin:git"];
var READ_GIT_REMOTE = [...READ_GIT, "page:/agents"];
function parseOr400(schema, value, res) {
  const parsed = schema.safeParse(value ?? {});
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
  res.status(400).json(timon.kit.apiError("invalid_detail", `invalid request: ${issues}`, { detail: issues }));
  return null;
}
function workCwdOr400(slug, repo, res) {
  const cwd = timon.git.projectCwd(slug);
  if (!cwd) {
    res.status(400).json(timon.kit.apiError("project_no_cwd", "project has no configured cwd"));
    return null;
  }
  try {
    return timon.git.resolveRepoCwd(cwd, repo);
  } catch (err) {
    res.status(400).json(timon.kit.apiError("invalid_repo", err.message));
    return null;
  }
}
function registerRoutes(app) {
  const {
    AgentParams,
    SlugParams,
    StatusQuery,
    ReposQuery,
    AgentGitQuery,
    LogQuery,
    RepoQuery,
    EmptyQuery,
    CreateRemoteBody,
    EmptyBody,
    RemoteParams,
    PushBody,
    AddRemoteBody,
    SetRemoteUrlBody,
    CheckoutBody,
    DeleteBranchBody
  } = schemas();
  app.get("/api/agents/:name/git", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const params = parseOr400(AgentParams, req.params, res);
    const query = params && parseOr400(AgentGitQuery, req.query, res);
    if (!params || !query) return;
    try {
      let projectCwd;
      if (query.slug !== void 0) {
        projectCwd = timon.git.projectCwd(query.slug);
        if (projectCwd && query.repo !== void 0) {
          projectCwd = workCwdOr400(query.slug, query.repo, res);
          if (!projectCwd) return;
        }
      }
      const info = await timon.git.gitInfo(params.name, projectCwd, useCachedGit(req));
      res.json(info);
    } catch (err) {
      res.status(err instanceof timon.git.GitNoAnswerError ? 503 : 500).json(timon.kit.apiError("git_info_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/git-remote/:slug", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT_REMOTE)) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    if (!params || !query) return;
    try {
      res.json({ git: await timon.git.remoteStatus(params.slug, query.repo, useCachedGit(req)) });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remote_status_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/git-remote/:slug/create-remote", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    const body = query && parseOr400(CreateRemoteBody, req.body, res);
    if (!params || !query || !body) return;
    try {
      res.json({ git: await timon.git.createRemote(params.slug, body, query.repo) });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remote_create_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/git-remote/:slug/remotes", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    if (!params || !query) return;
    try {
      res.json({ remotes: await timon.git.listRemotes(params.slug, query.repo) });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remotes_list_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/git-remote/:slug/remotes", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    const body = query && parseOr400(AddRemoteBody, req.body, res);
    if (!params || !query || !body) return;
    try {
      res.json(await timon.git.addRemote(params.slug, body, query.repo));
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remote_add_failed", err.message, { detail: err.message }));
    }
  });
  app.patch("/api/git-remote/:slug/remotes/:name", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(RemoteParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    const body = query && parseOr400(SetRemoteUrlBody, req.body, res);
    if (!params || !query || !body) return;
    try {
      res.json(await timon.git.setRemoteUrl(params.slug, { name: params.name, ...body }, query.repo));
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remote_update_failed", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/git-remote/:slug/remotes/:name", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(RemoteParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    if (!params || !query || !parseOr400(EmptyBody, req.body, res)) return;
    try {
      res.json(await timon.git.removeRemote(params.slug, params.name, query.repo));
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_remote_remove_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/git-remote/:slug/push", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    const body = query && parseOr400(PushBody, req.body, res);
    if (!params || !query || !body) return;
    try {
      res.json({ git: await timon.git.pushRemote(params.slug, body.branch || void 0, query.repo, body.remote) });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_push_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/git-remote/:slug/fetch", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const params = parseOr400(SlugParams, req.params, res);
    const query = params && parseOr400(RepoQuery, req.query, res);
    if (!params || !query || !parseOr400(EmptyBody, req.body, res)) return;
    try {
      res.json({ git: await timon.git.fetchRemote(params.slug, query.repo) });
    } catch (err) {
      res.status(400).json(timon.kit.apiError("git_fetch_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/git/status", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const query = parseOr400(StatusQuery, req.query, res);
    if (!query) return;
    const cwd = workCwdOr400(query.slug, query.repo, res);
    if (!cwd) return;
    res.json(await timon.git.gitDashboard(cwd, useCachedGit(req)));
  });
  app.get("/api/git/repos", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const query = parseOr400(ReposQuery, req.query, res);
    if (!query) return;
    const cwd = timon.git.projectCwd(query.slug);
    if (!cwd) {
      res.status(400).json(timon.kit.apiError("project_no_cwd", "project has no configured cwd"));
      return;
    }
    res.json({ repos: await timon.git.discoverRepos(cwd) });
  });
  app.get("/api/git/worktrees", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const query = parseOr400(StatusQuery, req.query, res);
    if (!query) return;
    const cwd = workCwdOr400(query.slug, query.repo, res);
    if (!cwd) return;
    res.json(await timon.git.gitWorktrees(cwd, useCachedGit(req)));
  });
  app.get("/api/git/log", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectUnlessAny(req, res, READ_GIT)) return;
    const query = parseOr400(LogQuery, req.query, res);
    if (!query) return;
    const cwd = workCwdOr400(query.slug, query.repo, res);
    if (!cwd) return;
    res.json(await timon.git.gitLog(cwd, { limit: query.limit ?? 100, skip: query.skip ?? 0 }, useCachedGit(req)));
  });
  app.post("/api/git/checkout", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const body = parseOr400(EmptyQuery, req.query, res) && parseOr400(CheckoutBody, req.body, res);
    if (!body) return;
    const { slug, branch, repo } = body;
    const cwd = workCwdOr400(slug, repo, res);
    if (!cwd) return;
    const r = await timon.git.gitCheckout(cwd, branch);
    if (!r.ok) {
      res.status(400).json(r);
      return;
    }
    res.json(r);
  });
  app.post("/api/git/delete-branch", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "projects:manage")) return;
    const body = parseOr400(EmptyQuery, req.query, res) && parseOr400(DeleteBranchBody, req.body, res);
    if (!body) return;
    const { slug, branch, force, repo } = body;
    const cwd = workCwdOr400(slug, repo, res);
    if (!cwd) return;
    const r = await timon.git.gitDeleteBranch(cwd, branch, Boolean(force));
    if (!r.ok) {
      res.status(400).json(r);
      return;
    }
    res.json(r);
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
}
export {
  apply
};
