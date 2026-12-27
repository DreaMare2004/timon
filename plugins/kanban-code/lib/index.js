// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
function registerRoutes(app) {
  const answer = (res, err) => {
    if (!(err instanceof timon.code.WorktreeServiceError)) throw err;
    if (err.code === "busy") res.status(409).json(timon.kit.apiError("worktree_busy", err.message));
    else if (err.code === "invalid") res.status(400).json(timon.kit.apiError("worktree_invalid", err.message, { detail: err.message }));
    else res.status(500).json(timon.kit.apiError("worktree_failed", err.message, { detail: err.message }));
  };
  app.post("/api/tasks/:id/worktree", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = timon.code.parseWorktreeCreateBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    const base = parsed.value.base;
    try {
      res.json({ worktree: await timon.code.createTaskWorktree(task, base, scope.getTask) });
    } catch (err) {
      answer(res, err);
    }
  });
  app.delete("/api/tasks/:id/worktree", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.kanban.isOwnMissionTask(req, req.params.id) && timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const task = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(req.params.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    try {
      res.json({ ok: true, ...await timon.code.disposeTaskWorktree(task) });
    } catch (err) {
      answer(res, err);
    }
  });
  app.post("/api/tasks/:id/worktree/detach", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = timon.code.parseWorktreeDetachBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("task_not_found", "Task not found."));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    try {
      res.json({ ok: true, ...await timon.code.detachTaskWorktree(task, {
        discard: parsed.value.discard,
        canDetach: (owner) => scope.getTask(owner.id) !== void 0 && timon.kanban.crossProjectRefusal(req, owner) === null
      }) });
    } catch (err) {
      answer(res, err);
    }
  });
  app.post("/api/tasks/:id/merged-sha", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.kanban.isOwnMissionTask(req, req.params.id) && timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    const parsed = timon.code.parseMergedShaBody(req.body);
    if (!parsed.ok) {
      res.status(400).json(timon.kit.apiError("task_body_invalid", parsed.error, { detail: parsed.error }));
      return;
    }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("not_found", "not found"));
      return;
    }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    const sha = typeof parsed.value.sha === "string" ? parsed.value.sha : void 0;
    if (!sha || !/^[0-9a-f]{7,40}$/i.test(sha)) {
      res.status(400).json(timon.kit.apiError("sha_invalid", "sha (7-40 hex chars) required"));
      return;
    }
    const prRefusal = timon.kanban.pullRequestCloseRefusal(task);
    if (prRefusal) {
      res.status(409).json(timon.kit.apiError("pr_not_opened", prRefusal, { detail: prRefusal }));
      return;
    }
    const refusal = timon.kanban.mergeCloseRefusal(task, sha);
    if (refusal) {
      res.status(409).json(timon.kit.apiError("merge_not_proven", refusal, { detail: refusal }));
      return;
    }
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    res.json({ task: scope.getTask(task.id) });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(timon.http.router());
  ctx.effect(() => {
    let active = true;
    let stop;
    void timon.code.whenProvidersLoaded().then(() => {
      if (!active) return;
      timon.code.seedLibrarianAgent();
      stop = timon.code.startLibrarian();
    }).catch((error) => console.error(`[librarian] initialization failed: ${error.message}`));
    return () => {
      active = false;
      stop?.();
    };
  });
  ctx.effect(() => timon.code.startMergeIntegrityCheck());
  ctx.effect(() => timon.code.startDeployHook());
  ctx.effect(() => timon.code.registerReconcileRule({
    name: "code-without-review",
    invariant: "Every DONE code task in the full pipeline with a non-empty diff has a child review task.",
    cadence: "both",
    run: timon.code.reconcileMissingReviews
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: "review-without-merge",
    invariant: "Every DONE review with verdict `pass` has a child merge task.",
    cadence: "both",
    run: timon.code.reconcileMissingMerges
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: "changes-requested-without-iteration",
    invariant: "Every DONE review with verdict `changes_requested` in a verification chain has a code iteration N+1 on that chain (unless the iteration cap is reached).",
    cadence: "both",
    run: timon.code.reconcileMissingChangesRequested
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: "user-pipeline-step-missing",
    invariant: "Every DONE step of a chain that follows a user pipeline has the next step its definition names (unless it waits for a person, or its root is BLOCKED).",
    cadence: "both",
    run: timon.code.reconcileMissingUserSteps
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: "librarian-config",
    invariant: "The on-disk librarian config matches what the code requires.",
    cadence: "both",
    run: timon.code.reconcileLibrarianConfig
  }));
}
export {
  apply
};
