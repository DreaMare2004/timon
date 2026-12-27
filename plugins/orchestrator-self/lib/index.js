// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
var READ_SELF = ["settings:write", "widget:orchestrator-self", "plugin:orchestrator-self", "plugin:@timon/orchestrator-self"];
function registerRoutes(app) {
  const { rejectIfDenied, rejectUnlessAny } = timon.identity;
  const { service } = timon;
  app.get("/api/orchestrator/self", (req, res) => {
    if (rejectUnlessAny(req, res, READ_SELF)) return;
    try {
      res.json({ orchestrator: service.status() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  app.post("/api/orchestrator/self/restart", (req, res) => {
    if (rejectIfDenied(req, res, "settings:write")) return;
    res.json({ restarting: true });
    service.restart();
  });
  app.post("/api/orchestrator/self/rebuild", (req, res) => {
    if (rejectIfDenied(req, res, "settings:write")) return;
    try {
      service.rebuild();
      res.json({ started: true });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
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
