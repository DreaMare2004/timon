// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
var NOTIFY_TTL_MAX_MIN = 30 * 24 * 60;
var NOTIFY_DEFAULT_TTL_MIN = 24 * 60;
var NOTIFY_BACKSTOP_TTL_MIN = 7 * 24 * 60;
function lifecycleBody() {
  const { z } = timon.kit;
  return z.object({
    dismiss_on: z.array(z.enum(timon.notifications.DISMISS_ON)).max(2).nullish(),
    ttl_minutes: z.number().int().min(1).max(NOTIFY_TTL_MAX_MIN).nullish()
  });
}
function notifyLifecycle(body, type, link, now = Date.now()) {
  const { apiError } = timon.kit;
  const raw = body ?? {};
  const parsed = lifecycleBody().safeParse({ dismiss_on: raw.dismiss_on, ttl_minutes: raw.ttl_minutes });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const detail = `${issue?.path.join(".") || "body"}: ${issue?.message ?? "invalid"}`;
    return { error: apiError("invalid_detail", detail, { detail }) };
  }
  const { dismiss_on: asked, ttl_minutes: ttl } = parsed.data;
  if (type !== "action_required") {
    return asked != null || ttl != null ? { error: apiError("notification_lifecycle_action_only", "dismiss_on and ttl_minutes apply to action_required only") } : { dismissOn: null, expiresAt: null };
  }
  if (asked?.includes("reply") && !link.missionId) return { error: apiError("notification_reply_needs_mission", "dismiss_on reply needs a mission") };
  if (asked?.includes("task_done") && !link.taskId) return { error: apiError("notification_task_done_needs_task", "dismiss_on task_done needs a task_id") };
  const dismissOn = asked ?? [
    ...link.missionId ? ["reply"] : [],
    ...link.taskId ? ["task_done"] : []
  ];
  const minutes = ttl ?? (dismissOn.length === 0 ? NOTIFY_DEFAULT_TTL_MIN : NOTIFY_BACKSTOP_TTL_MIN);
  return {
    dismissOn: dismissOn.length > 0 ? [...new Set(dismissOn)] : null,
    expiresAt: now + minutes * 6e4
  };
}
function registerRoutes(app) {
  const { apiError } = timon.kit;
  const { viewerFromRequest } = timon.identity;
  const { agentsOf, centreOf, closePushFor, create, dismiss, presentationsOf } = timon.notifications;
  app.get("/api/notifications", (req, res) => {
    const archived = req.query.archived === "true";
    const limit = Math.min(200, Number(req.query.limit ?? 50) || 50);
    const scope = centreOf(viewerFromRequest(req));
    const rows = scope.listNotifications({ archived, limit });
    const agents = agentsOf(rows);
    const presentations = presentationsOf(rows);
    const notifications = rows.map((n, i) => ({
      ...n,
      agent: agents.get(n.id) ?? null,
      presentation: presentations[i]
    }));
    const { counts, total } = scope.countActiveNotificationsSummary();
    res.json({ notifications, counts, total_active: total });
  });
  app.post("/api/notifications", (req, res) => {
    const { type, urgent, title, body, task_id, mission_id, anchor } = req.body ?? {};
    if (!type || !title) {
      res.status(400).json(apiError("notification_fields_required", "type and title required"));
      return;
    }
    if (!["action_required", "alert", "report"].includes(type)) {
      res.status(400).json(apiError("notification_type_invalid", "invalid type"));
      return;
    }
    const scope = centreOf(viewerFromRequest(req));
    if (typeof task_id === "string" && task_id && !scope.getTask(task_id)) {
      res.status(404).json(apiError("task_not_found", "task not found"));
      return;
    }
    if (typeof mission_id === "string" && mission_id && !scope.getMission(mission_id)) {
      res.status(404).json(apiError("mission_not_found", "mission not found"));
      return;
    }
    const lifecycle = notifyLifecycle(req.body, type, {
      taskId: typeof task_id === "string" && task_id ? task_id : null,
      missionId: typeof mission_id === "string" && mission_id ? mission_id : null
    });
    if ("error" in lifecycle) {
      res.status(400).json(lifecycle.error);
      return;
    }
    const n = create({
      type,
      urgent: Boolean(urgent),
      title,
      body,
      taskId: task_id,
      missionId: mission_id,
      anchor,
      ownerUserId: task_id || mission_id ? void 0 : viewerFromRequest(req)?.id ?? null,
      ...lifecycle
    });
    if (!n) {
      res.status(503).json(apiError("notifications_disabled", "notifications module disabled"));
      return;
    }
    res.status(201).json({ notification: n });
  });
  app.post("/api/notifications/dismiss-all", (req, res) => {
    const type = req.body?.type;
    if (type && !["action_required", "alert", "report"].includes(type)) {
      res.status(400).json(apiError("notification_type_invalid", "invalid type"));
      return;
    }
    const t = type;
    const scope = centreOf(viewerFromRequest(req));
    const rows = scope.listActiveNotifications(t);
    const dismissed = scope.dismissAllNotifications(t);
    for (const row of rows) closePushFor(row);
    if (dismissed > 0) timon.events.publish({ kind: "notifications_changed", ownerUserId: viewerFromRequest(req)?.id ?? null });
    res.json({ ok: true, dismissed });
  });
  app.post("/api/notifications/:id/dismiss", (req, res) => {
    const row = centreOf(viewerFromRequest(req)).getNotification(req.params.id);
    if (!row) {
      res.status(404).json(apiError("already_dismissed", "not found or already dismissed"));
      return;
    }
    if (!dismiss(row)) {
      res.status(404).json(apiError("already_dismissed", "not found or already dismissed"));
      return;
    }
    res.json({ ok: true });
  });
}

// src/sound-routes.ts
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
var SOUND_EVENTS = ["taskDone", "taskBlocked", "approval", "missionDone", "taskStarted"];
var SOUND_MAX_BYTES = 1024 * 1024;
var USER_ID = /^[A-Za-z0-9-]{1,64}$/;
function sniffAudio(b) {
  if (b.length < 12) return null;
  const ascii = (from, to) => b.toString("latin1", from, to);
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return "audio/wav";
  if (ascii(0, 4) === "OggS") return "audio/ogg";
  if (ascii(0, 4) === "fLaC") return "audio/flac";
  if (ascii(4, 8) === "ftyp") return "audio/mp4";
  if (b[0] === 26 && b[1] === 69 && b[2] === 223 && b[3] === 163) return "audio/webm";
  if (ascii(0, 3) === "ID3") return "audio/mpeg";
  if (b[0] === 255 && (b[1] & 224) === 224) return (b[1] & 6) === 0 ? "audio/aac" : "audio/mpeg";
  return null;
}
function fileOf(userId, event) {
  return join(timon.notifications.soundsDir, userId, event);
}
function readMeta(userId, event) {
  try {
    const raw = JSON.parse(readFileSync(`${fileOf(userId, event)}.json`, "utf8"));
    if (typeof raw.mime === "string" && typeof raw.size === "number") {
      return { mime: raw.mime, name: typeof raw.name === "string" ? raw.name : "", size: raw.size, updatedAt: Number(raw.updatedAt) || 0 };
    }
  } catch {
  }
  return null;
}
function sessionUserId(req, res) {
  const { auth } = req;
  if (!auth) {
    res.status(401).json({ error: "unauthorized" });
    return null;
  }
  if (!timon.identity.isPersonAuth(auth) || !auth.user || !USER_ID.test(auth.user.id)) {
    res.status(403).json(timon.kit.apiError("sound_session_required", "a notification sound belongs to a signed-in account"));
    return null;
  }
  return auth.user.id;
}
function cleanName(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, "").split(/[\\/]/).pop().slice(0, 80);
}
function registerSoundRoutes(router) {
  const { apiError, z } = timon.kit;
  const { auditRequest } = timon.identity;
  const EventParam = z.enum(SOUND_EVENTS);
  const raw = timon.http.rawBody(SOUND_MAX_BYTES);
  router.get("/api/notifications/sounds", (req, res) => {
    const userId = sessionUserId(req, res);
    if (!userId) return;
    const sounds = {};
    for (const event of SOUND_EVENTS) {
      const meta = readMeta(userId, event);
      if (meta) sounds[event] = { name: meta.name, size: meta.size, mime: meta.mime, updatedAt: meta.updatedAt };
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({ sounds, maxBytes: SOUND_MAX_BYTES });
  });
  router.get("/api/notifications/sounds/:event", (req, res) => {
    const userId = sessionUserId(req, res);
    if (!userId) return;
    const event = EventParam.safeParse(req.params.event);
    if (!event.success) {
      res.status(404).json(apiError("not_found", "not_found"));
      return;
    }
    const meta = readMeta(userId, event.data);
    const file = fileOf(userId, event.data);
    if (!meta || !existsSync(file)) {
      res.status(404).json(apiError("not_found", "not_found"));
      return;
    }
    const bytes = readFileSync(file);
    const etag = `"${createHash("sha256").update(bytes).digest("hex").slice(0, 32)}"`;
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", "private, no-cache");
    if (req.headers["if-none-match"] === etag) {
      res.status(304).end();
      return;
    }
    res.setHeader("Content-Type", meta.mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", 'attachment; filename="notification-sound"');
    res.send(bytes);
  });
  router.put("/api/notifications/sounds/:event", (req, res) => {
    const userId = sessionUserId(req, res);
    if (!userId) return;
    const event = EventParam.safeParse(req.params.event);
    if (!event.success) {
      res.status(404).json(apiError("not_found", "not_found"));
      return;
    }
    raw(req, res, (err) => {
      if (err) {
        const status = err.status;
        if (status === 413) res.status(413).json(apiError("sound_too_large", `a sound is at most ${SOUND_MAX_BYTES / 1024} KiB`, { max: SOUND_MAX_BYTES / 1024 }));
        else res.status(400).json(apiError("sound_unreadable", "could not read the sound"));
        return;
      }
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        res.status(400).json(apiError("sound_empty", "expected the sound bytes"));
        return;
      }
      const mime = sniffAudio(body);
      if (!mime) {
        res.status(415).json(apiError("sound_format_unsupported", "not a known audio file (WAV, MP3, OGG, FLAC, AAC/M4A, WebM)"));
        return;
      }
      const file = fileOf(userId, event.data);
      mkdirSync(join(timon.notifications.soundsDir, userId), { recursive: true, mode: 448 });
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, body, { mode: 384 });
      renameSync(tmp, file);
      const meta = { mime, name: cleanName(req.header("x-sound-name")), size: body.length, updatedAt: Date.now() };
      writeFileSync(`${file}.json`, JSON.stringify(meta), { mode: 384 });
      try {
        chmodSync(file, 384);
      } catch {
      }
      auditRequest(req, "notification-sound.set", event.data);
      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({ ok: true, event: event.data, mime, size: body.length, name: meta.name });
    });
  });
  router.delete("/api/notifications/sounds/:event", (req, res) => {
    const userId = sessionUserId(req, res);
    if (!userId) return;
    const event = EventParam.safeParse(req.params.event);
    if (!event.success) {
      res.status(404).json(apiError("not_found", "not_found"));
      return;
    }
    const file = fileOf(userId, event.data);
    rmSync(file, { force: true });
    rmSync(`${file}.json`, { force: true });
    auditRequest(req, "notification-sound.clear", event.data);
    res.json({ ok: true });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  registerSoundRoutes(ctx.timon.http.router());
  ctx.timon.notifications.startResolver();
}
export {
  apply
};
