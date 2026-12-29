// src/routes.ts
import { existsSync, statSync } from "node:fs";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
function schemas(z) {
  const ScopeBody = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("project"), slug: z.string().regex(/^[A-Za-z0-9._-]{1,64}$/) }),
    z.object({ kind: z.literal("agent"), name: z.string().min(1).max(128) })
  ]);
  const CreateBody = z.object({
    cwd: z.string().max(4096).optional(),
    scope: ScopeBody.optional(),
    cols: z.number().int().optional(),
    rows: z.number().int().optional()
  }).strict();
  const ClientMessage = z.discriminatedUnion("type", [
    z.object({ type: z.literal("input"), data: z.string().max(65536) }),
    z.object({ type: z.literal("resize"), cols: z.number(), rows: z.number() })
  ]);
  return { CreateBody, ClientMessage };
}
var WS_PATH_RE = /^\/api\/terminal\/web\/sessions\/([0-9a-f-]{36})\/ws(?:\?.*)?$/i;
function matchTerminalWsPath(url) {
  if (!url) return null;
  const m = WS_PATH_RE.exec(url);
  return m ? m[1].toLowerCase() : null;
}
var PING_MS = 3e4;
function registerRoutes(app, sessions) {
  const { decideAccess, denialBody, denialStatus, isKnownCwd, defaultCwd, LimitError } = timon.terminal;
  const { apiError } = timon.kit;
  const { auditRequest } = timon.identity;
  const { CreateBody } = schemas(timon.kit.z);
  app.get("/api/terminal/web", async (req, res) => {
    if (!req.auth) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const access = decideAccess(req.auth);
    if ("denied" in access) {
      res.json({ enabled: false, reason: access.denied, sessions: [] });
      return;
    }
    if (!timon.terminal.available()) {
      res.json({ enabled: false, reason: "pty_unavailable", sessions: [] });
      return;
    }
    try {
      const persistence = await sessions.persistence();
      res.json({ enabled: true, persistence, sessions: await sessions.list(access.user.id) });
    } catch (err) {
      console.warn("[terminal-web] status failed:", err.message);
      res.status(500).json(apiError("terminal_status_failed", "terminal status unavailable"));
    }
  });
  app.post("/api/terminal/web/sessions", async (req, res) => {
    const access = decideAccess(req.auth);
    if ("denied" in access) {
      res.status(denialStatus(access.denied)).json(denialBody(access.denied));
      return;
    }
    const parsed = CreateBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(apiError("invalid_request", "invalid body"));
      return;
    }
    const requested = parsed.data.cwd?.trim();
    const scope = parsed.data.scope ?? null;
    let cwd = scope ? scopeCwd(scope) ?? defaultCwd() : defaultCwd();
    if (requested) {
      if (!isKnownCwd(requested) || !isDirectory(requested)) {
        res.status(400).json(apiError("path_unknown", "path unknown to Timon (neither an agent cwd nor a task worktree)"));
        return;
      }
      cwd = requested;
    }
    const { shell, args, env } = timon.terminal.shell();
    try {
      const session = await sessions.create(access.user.id, {
        shell,
        args,
        cwd,
        env,
        cols: parsed.data.cols,
        rows: parsed.data.rows,
        scope: scope ? scopeKey(scope) : null
      });
      auditRequest(req, "terminal.open", session.id);
      res.status(201).json({ session });
    } catch (err) {
      if (err instanceof LimitError) {
        res.status(429).json(apiError("terminal_limit", err.message, { detail: err.message }));
        return;
      }
      const message = err.message;
      if (message === "pty_unavailable") res.status(501).json(apiError("pty_unavailable", message));
      else res.status(500).json(apiError("terminal_start_failed", "could not start the shell"));
    }
  });
  app.delete("/api/terminal/web/sessions/:id", async (req, res) => {
    const access = decideAccess(req.auth);
    if ("denied" in access) {
      res.status(denialStatus(access.denied)).json(denialBody(access.denied));
      return;
    }
    if (!await sessions.kill(access.user.id, req.params.id)) {
      res.status(404).json(apiError("not_found", "not found"));
      return;
    }
    auditRequest(req, "terminal.close", req.params.id);
    res.json({ ok: true });
  });
}
function scopeKey(scope) {
  return scope.kind === "project" ? `project:${scope.slug}` : `agent:${scope.name}`;
}
function scopeCwd(scope) {
  try {
    const dir = timon.terminal.scopeCwd(scope);
    return dir && isDirectory(dir) ? dir : null;
  } catch {
    return null;
  }
}
function isDirectory(path) {
  try {
    return existsSync(path) && statSync(path).isDirectory();
  } catch {
    return false;
  }
}
function refuse(socket, status, reason) {
  socket.end(`HTTP/1.1 ${status} ${reason}\r
Connection: close\r
Content-Length: 0\r
\r
`);
}
function peerIp(req) {
  return req.socket.remoteAddress ?? null;
}
function createUpgradeHandler(sessions) {
  const { auditAttach, decideAccess, denialStatus, isSameOriginUpgrade } = timon.terminal;
  const { reauthenticate, trackDeviceConnection, trackLiveConnection } = timon.identity;
  const wss = new timon.http.WebSocketServer({ noServer: true, maxPayload: 128 * 1024 });
  const handle = (req, socket, head, auth) => {
    const id = matchTerminalWsPath(req.url);
    if (!id) {
      socket.destroy();
      return;
    }
    if (!isSameOriginUpgrade(req)) {
      refuse(socket, 403, "Forbidden");
      return;
    }
    const access = decideAccess(auth);
    if ("denied" in access) {
      refuse(socket, denialStatus(access.denied), access.denied === "unauthorized" ? "Unauthorized" : "Forbidden");
      return;
    }
    const ownerId = access.user.id;
    const deviceId = auth?.kind === "device" ? auth.deviceId : void 0;
    sessions.get(ownerId, id).then((found) => {
      if (!found) {
        refuse(socket, 404, "Not Found");
        return;
      }
      if (socket.destroyed) return;
      wss.handleUpgrade(req, socket, head, (ws) => {
        if (deviceId) {
          const untrack = trackDeviceConnection(deviceId, "terminal", () => ws.close(1008, "device revoked"));
          ws.once("close", untrack);
        }
        const untrackAccess = trackLiveConnection({
          kind: "terminal",
          userId: ownerId,
          stillAllowed: () => {
            const now = reauthenticate(req, auth);
            if (!now) return false;
            const still = decideAccess(now.auth);
            return "user" in still && still.user.id === ownerId;
          },
          close: () => ws.close(1008, "access revoked")
        });
        ws.once("close", untrackAccess);
        attachSocket(sessions, ownerId, id, ws);
        auditAttach(ownerId, id, peerIp(req));
      });
    }, () => refuse(socket, 503, "Service Unavailable"));
  };
  return {
    match: (req) => matchTerminalWsPath(req.url) !== null,
    auth: "required",
    handle,
    close: () => {
      for (const ws of wss.clients) ws.terminate();
      wss.close();
    }
  };
}
function attachSocket(sessions, ownerId, id, ws) {
  const { ClientMessage } = schemas(timon.kit.z);
  const send = (message) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
  };
  let handle = null;
  let gone = false;
  const queued = [];
  const apply2 = (msg) => {
    if (!handle) {
      queued.push(msg);
      return;
    }
    if (msg.type === "input") handle.input(msg.data);
    else handle.resize(msg.cols, msg.rows);
  };
  sessions.attach(ownerId, id, { send, close: () => ws.close(1e3, "session closed") }).then((h) => {
    if (!h) {
      ws.close(1008, "session not found");
      return;
    }
    if (gone) {
      h.detach();
      return;
    }
    handle = h;
    for (const msg of queued.splice(0)) apply2(msg);
  }, () => ws.close(1011, "terminal unavailable"));
  let alive = true;
  const ping = setInterval(() => {
    if (!alive) {
      ws.terminate();
      return;
    }
    alive = false;
    try {
      ws.ping();
    } catch {
    }
  }, PING_MS);
  ping.unref?.();
  ws.on("pong", () => {
    alive = true;
  });
  ws.on("message", (raw, isBinary) => {
    if (isBinary) return;
    let json;
    try {
      json = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const msg = ClientMessage.safeParse(json);
    if (!msg.success) return;
    apply2(msg.data);
  });
  const done = () => {
    clearInterval(ping);
    gone = true;
    handle?.detach();
    handle = null;
  };
  ws.on("close", done);
  ws.on("error", done);
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const sessions = ctx.timon.terminal.openSessions();
  registerRoutes(ctx.timon.http.router(), sessions);
  const upgrade = createUpgradeHandler(sessions);
  ctx.timon.http.upgrade(upgrade);
  ctx.effect(() => () => upgrade.close());
}
export {
  apply
};
