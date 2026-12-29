// src/push.ts
import { randomUUID } from "node:crypto";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/push.ts
function notificationHref(n, { board = true } = {}) {
  const egress = n.anchor ? EGRESS_ANCHOR.exec(n.anchor) : null;
  if (egress) return `/chat?mission=${encodeURIComponent(egress[1])}&egress=1`;
  if (n.mission_id) {
    const anchor = n.anchor ? `&highlight=${encodeURIComponent(n.anchor)}` : "";
    return `/chat?mission=${encodeURIComponent(n.mission_id)}${anchor}`;
  }
  const human = n.anchor ? HUMAN_STEP_ANCHOR.exec(n.anchor) : null;
  if (human && !board) return "/notifications";
  if (human) return `/kanban?human-step=${encodeURIComponent(human[1])}`;
  if (n.task_id) return `/chat?task=${encodeURIComponent(n.task_id)}`;
  if (n.anchor && n.anchor.startsWith("/")) return n.anchor;
  const consent = n.anchor ? PLUGIN_SECRET_ANCHOR.exec(n.anchor) : null;
  if (consent) return `/secrets?grant=${encodeURIComponent(consent[2])}&plugin=${encodeURIComponent(consent[1])}`;
  const launch = n.anchor ? PROVIDER_LAUNCH_ANCHOR.exec(n.anchor) : null;
  const proposal = n.anchor ? FORGE_PROPOSAL_ANCHOR.exec(n.anchor) : null;
  if (proposal) return `/?forge-proposal=${encodeURIComponent(proposal[2])}&forge-project=${encodeURIComponent(proposal[1])}`;
  if (launch) return `/?settings=${encodeURIComponent("models/backends")}&provider=${encodeURIComponent(launch[1])}`;
  const spawn = n.anchor ? PLUGIN_SPAWN_ANCHOR.exec(n.anchor) : null;
  if (spawn) return `/plugins?plugin=${encodeURIComponent(spawn[1])}`;
  return null;
}
var PLUGIN_SPAWN_ANCHOR = /^plugin-spawn:(.+)$/;
var EGRESS_ANCHOR = /^egress:(.+)$/;
var HUMAN_STEP_ANCHOR = /^human-step:([0-9a-f-]{36})$/i;
var PROVIDER_LAUNCH_ANCHOR = /^provider-launch:(.+)$/;
var FORGE_PROPOSAL_ANCHOR = /^forge-proposal:([a-z0-9][a-z0-9._-]*):([0-9a-f-]{36})$/i;
var PLUGIN_SECRET_ANCHOR = /^plugin-secret:(.+):([A-Z][A-Z0-9_]*)$/;
function pushTag(n) {
  return n.anchor ? `timon-anchor-${n.anchor}` : `timon-notif-${n.id}`;
}
function pushTagForAnchor(anchor) {
  return `timon-anchor-${anchor}`;
}
function isGone(statusCode) {
  return statusCode === 404 || statusCode === 410;
}
var EMPTY_FANOUT = {
  configured: false,
  targeted: 0,
  delivered: 0,
  failed: 0,
  gone: 0,
  skipped: 0
};
async function sendRaw(row, payload) {
  try {
    await timon.push.send(row, payload);
    timon.push.setSubscriptionError(row.id, null);
    return { status: "sent", error: null };
  } catch (err) {
    const e = err;
    const label = row.device_label ?? row.id.slice(0, 8);
    if (isGone(e.statusCode)) {
      timon.push.deleteSubscription(row.id);
      console.log(`[push] subscription purged (${e.statusCode}) — ${label}`);
      return { status: "gone", error: null };
    }
    const detail = `${e.statusCode ?? "?"} ${e.message ?? "unknown error"}`;
    timon.push.setSubscriptionError(row.id, detail);
    console.warn(`[push] send failed — ${label}: ${detail}`);
    return { status: "failed", error: detail };
  }
}
async function pushNotification(n, opts) {
  if (n.type !== "action_required") return { ...EMPTY_FANOUT };
  if (!timon.push.isConfigured()) return { ...EMPTY_FANOUT };
  const subs = timon.push.listSubscriptions();
  const result = {
    ...EMPTY_FANOUT,
    configured: true,
    targeted: subs.length
  };
  if (subs.length === 0) return result;
  const payload = {
    kind: "notification",
    id: n.id,
    title: n.title,
    body: n.body ?? "",
    tag: pushTag(n),
    url: notificationHref(n, { board: timon.kit.moduleActive("@timon/kanban") }),
    urgent: n.urgent === 1,
    permissionId: opts?.permissionId ?? null,
    // A card relayed from another machine of the fleet: the service worker
    // answers it and opens it on THAT machine, not on the active one.
    machineId: timon.push.relayedMachineId(n.source)
  };
  await Promise.all(
    subs.map(async (sub) => {
      if (timon.push.wasDelivered(n.id, sub.id)) {
        result.skipped += 1;
        return;
      }
      const { status, error } = await sendRaw(sub, payload);
      if (status === "gone") {
        result.gone += 1;
        return;
      }
      if (status === "sent") result.delivered += 1;
      else result.failed += 1;
      timon.push.recordDelivery(n.id, sub.id, status, error);
    })
  );
  return result;
}
async function pushCloseTag(tag) {
  if (!timon.push.isConfigured()) return;
  const subs = timon.push.listSubscriptions();
  if (subs.length === 0) return;
  const payload = { kind: "close", tag };
  await Promise.all(subs.map((sub) => sendRaw(sub, payload)));
}
function subscribeDevice(input) {
  const existing = timon.push.findSubscription(input.endpoint);
  return timon.push.saveSubscription({
    id: existing?.id ?? randomUUID(),
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    deviceLabel: input.deviceLabel ?? null
  });
}
function unsubscribeDevice(endpoint) {
  return timon.push.deleteSubscriptionByEndpoint(endpoint);
}

// src/routes.ts
function registerRoutes(app) {
  const { apiError } = timon.kit;
  const { create: createNotification, daemonMessage } = timon.notifications;
  const { isConfigured: isPushConfigured, listSubscriptions, publicKey } = timon.push;
  app.get("/api/push/config", (_req, res) => {
    res.json({ enabled: isPushConfigured(), public_key: publicKey() });
  });
  app.get("/api/push/subscriptions", (_req, res) => {
    const subs = listSubscriptions().map((s) => ({
      id: s.id,
      endpoint: s.endpoint,
      device_label: s.device_label,
      created_at: s.created_at,
      last_seen_at: s.last_seen_at,
      last_error: s.last_error
    }));
    res.json({ subscriptions: subs });
  });
  app.post("/api/push/subscribe", (req, res) => {
    const { endpoint, keys, device_label } = req.body ?? {};
    const p256dh = keys?.p256dh;
    const auth = keys?.auth;
    if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") {
      res.status(400).json(apiError("push_subscription_invalid", "endpoint, keys.p256dh and keys.auth are required"));
      return;
    }
    if (!isPushConfigured()) {
      res.status(503).json(apiError("push_not_configured", "VAPID is not configured on the orchestrator"));
      return;
    }
    const row = subscribeDevice({
      endpoint,
      p256dh,
      auth,
      deviceLabel: typeof device_label === "string" ? device_label.slice(0, 120) : null
    });
    console.log(`[push] subscription recorded — ${row.device_label ?? row.id.slice(0, 8)}`);
    res.status(201).json({ ok: true, id: row.id });
  });
  app.post("/api/push/unsubscribe", (req, res) => {
    const { endpoint } = req.body ?? {};
    if (typeof endpoint !== "string") {
      res.status(400).json(apiError("push_endpoint_required", "endpoint is required"));
      return;
    }
    const removed = unsubscribeDevice(endpoint);
    res.json({ ok: true, removed });
  });
  app.post("/api/push/test", async (_req, res) => {
    if (!isPushConfigured()) {
      res.status(503).json(apiError("push_not_configured", "VAPID is not configured on the orchestrator"));
      return;
    }
    const n = createNotification({
      type: "action_required",
      urgent: true,
      title: "Timon test push",
      body: "If you can read this on your phone, the channel works.",
      anchor: "/notifications",
      message: daemonMessage("push_test")
    });
    if (!n) {
      res.status(503).json(apiError("notifications_disabled", "notifications module disabled"));
      return;
    }
    res.json({ ok: true, id: n.id, devices: listSubscriptions().length });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.timon.push.registerSink({
    notify: (n, opts) => pushNotification(n, { permissionId: opts.permissionId }),
    closeFor: (n) => pushCloseTag(pushTag(n)),
    closeForAnchor: (anchor) => pushCloseTag(pushTagForAnchor(anchor))
  });
}
export {
  apply
};
