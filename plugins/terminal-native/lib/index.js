// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/terminal.ts
function isTerminalEnabled() {
  return timon.settings.settingBool("TIMON_TERMINAL_ENABLED");
}
function terminalCommand() {
  return timon.settings.settingStr("TIMON_TERMINAL_COMMAND").trim() || "hyper";
}
function hostHasGui() {
  return typeof timon.host.getHost().gui?.openTerminal === "function";
}
function terminalStatus() {
  const command = terminalCommand();
  if (!hostHasGui()) return { enabled: false, command, reason: "no_gui" };
  if (!isTerminalEnabled()) return { enabled: false, command, reason: "disabled" };
  return { enabled: true, command };
}
function openTerminal(cwd) {
  const gui = timon.host.getHost().gui;
  if (gui?.openTerminal) {
    try {
      gui.openTerminal(cwd);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }
  return { ok: false, error: "host has no gui capability", reason: "no_gui" };
}

// src/routes.ts
function registerRoutes(app) {
  timon.agents.normalizeAgentNameParam(app);
  app.post("/api/agents/:name/files/reveal", async (req, res) => {
    const body = req.body ?? {};
    const rel = typeof body.path === "string" ? body.path : "";
    try {
      res.json(await timon.agents.revealAgentPath(req.params.name, rel, { clientCanOpen: body.client === "desktop" }));
    } catch (err) {
      if (err instanceof timon.agents.RevealUnavailableError) {
        res.status(409).json({ error: err.message, code: err.code });
        return;
      }
      res.status(400).json({ error: err.message });
    }
  });
  app.get("/api/terminal", (_req, res) => {
    res.json(terminalStatus());
  });
  app.post("/api/terminal/open", (req, res) => {
    if (!hostHasGui()) {
      res.status(501).json({ ok: false, error: "host has no gui capability", reason: "no_gui" });
      return;
    }
    if (!isTerminalEnabled()) {
      res.status(403).json({ error: "terminal opening is disabled (TIMON_TERMINAL_ENABLED)" });
      return;
    }
    const cwd = (req.body ?? {}).cwd;
    if (typeof cwd !== "string" || !cwd.trim()) {
      res.status(400).json({ error: "cwd is required" });
      return;
    }
    if (!timon.projects.isKnownCwd(cwd)) {
      res.status(400).json(timon.kit.apiError("path_unknown", "path unknown to Timon (neither an agent cwd nor a task worktree)"));
      return;
    }
    const out = openTerminal(cwd);
    if (!out.ok) {
      res.status(500).json(out);
      return;
    }
    res.json({ ok: true, cwd, command: terminalCommand() });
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
