// src/routes.ts
import { randomUUID } from "node:crypto";
import { hostname as hostname2 } from "node:os";

// src/action-rules.ts
var MODIFIER = {
  ctrl: "ctrl",
  control: "ctrl",
  alt: "alt",
  option: "alt",
  opt: "alt",
  shift: "shift",
  meta: "meta",
  cmd: "meta",
  command: "meta",
  super: "meta",
  win: "meta",
  windows: "meta"
};
var KEY_ALIAS = {
  return: "enter",
  esc: "escape",
  del: "delete",
  bksp: "backspace",
  pgup: "pageup",
  page_up: "pageup",
  pgdn: "pagedown",
  page_down: "pagedown",
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right"
};
var NAVIGATION = /* @__PURE__ */ new Set(["escape", "tab", "up", "down", "left", "right", "home", "end", "pageup", "pagedown"]);
var KNOWN_KEYS = /* @__PURE__ */ new Set([...NAVIGATION, "enter", "space", "backspace", "delete"]);
var COMMON_SHORTCUTS = /* @__PURE__ */ new Set(["a", "b", "c", "f", "i", "n", "q", "s", "u", "v", "w", "x", "z", "backspace", "delete"]);
var DEFAULT_ALLOWED_COMMANDS = /* @__PURE__ */ new Set([
  "status",
  "screenshot",
  "list_windows",
  "cursor_position",
  "wait",
  "wait_for",
  "a11y_tree",
  "move",
  "scroll",
  "type",
  "focus_window",
  "open_app"
]);
function shortcutOf(raw) {
  if (typeof raw !== "string") return null;
  const parts = raw.toLowerCase().split("+").map((part) => part.trim());
  if (parts.length >= 2 && parts.at(-1) === "" && parts.at(-2) === "") parts.splice(-2, 2, "+");
  const modifiers = [];
  let key = "";
  for (const part of parts) {
    if (Object.hasOwn(MODIFIER, part)) modifiers.push(MODIFIER[part]);
    else if (key || !part) return null;
    else key = Object.hasOwn(KEY_ALIAS, part) ? KEY_ALIAS[part] : part;
  }
  if (!KNOWN_KEYS.has(key) && !/^(?:[a-z0-9`=\-\[\];',./+]|f(?:[1-9]|1[0-2]))$/.test(key)) return null;
  const ordered = [...new Set(modifiers)].sort();
  return { name: [...ordered, key].join("+"), key, modifiers: ordered };
}
function computerActionDecision(command, args, rules) {
  const shortcut = command === "key" ? shortcutOf(args.keys) : null;
  if (command === "key" && (!shortcut || rules.some((r) => r.shortcut !== void 0 && !shortcutOf(r.shortcut)))) return "deny";
  const rule = rules.find((r) => r.command === command && (r.action === void 0 || r.action === args.action) && (r.shortcut === void 0 || shortcutOf(r.shortcut)?.name === shortcut?.name));
  if (rule) return rule.decision;
  if (!shortcut) {
    if (command === "minimize_timon") return "confirm";
    if (command === "a11y_action") return args.action === "focus" || args.action === "scroll_into_view" ? "allow" : "deny";
    if (command === "type" && typeof args.text === "string" && /[\r\n]|^[ \t]* [ \t]*$/.test(args.text)) return "confirm";
    return DEFAULT_ALLOWED_COMMANDS.has(command) ? "allow" : "deny";
  }
  const { key, modifiers } = shortcut;
  if (modifiers.length === 0) {
    if (key === "tab") return "allow";
    return /^f\d+$/.test(key) ? "deny" : "confirm";
  }
  if (modifiers.length === 1 && modifiers[0] === "shift") {
    if (key === "tab") return "allow";
    if (NAVIGATION.has(key) || key.length === 1) return "confirm";
  }
  if (modifiers.length === 1 && (modifiers[0] === "ctrl" || modifiers[0] === "meta")) {
    if (COMMON_SHORTCUTS.has(key)) return "confirm";
  }
  if (shortcut.name === "alt+f4" || shortcut.name === "meta+shift+delete") return "confirm";
  return "deny";
}

// src/hosts-routes.ts
import { hostname } from "node:os";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/hosts-routes.ts
function schemas(z) {
  const helloSchema = z.object({
    name: z.string().trim().min(1).max(64),
    platform: z.string().trim().min(1).max(32),
    // The desktop's own `status` answer, kept as it came; only its size is bounded.
    status: z.record(z.string(), z.unknown()).refine((value) => JSON.stringify(value).length <= 8192, "status is too large"),
    // The agents whose request waits for the host's person; a host that predates it sends none.
    pending: z.array(z.string().max(200)).max(50).optional()
  }).strict();
  const resultSchema = z.discriminatedUnion("ok", [
    z.object({ id: z.string().uuid(), ok: z.literal(true), result: z.unknown() }).strict(),
    z.object({
      id: z.string().uuid(),
      ok: z.literal(false),
      status: z.number().int().min(400).max(599),
      code: z.string().max(80).regex(timon.computer.API_ERROR_CODE),
      message: z.string().max(2e3),
      // The host's refusals name the agent and the machine (`computer_remote_not_allowed`): without room for them here the
      // answer was refused and the agent only saw a timeout.
      params: z.record(z.string().max(64), z.union([z.string().max(200), z.number()])).refine((value) => Object.keys(value).length <= 8, "too many params").optional()
    }).strict()
  ]);
  return { helloSchema, resultSchema };
}
function requireDevice(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  res.setHeader("Cache-Control", "no-store");
  if (req.auth?.kind !== "device" || !req.auth.deviceId) {
    res.status(403).json(timon.kit.apiError("computer_host_device_required", "This channel is reserved to a paired device: a host's daemon calls it with its device token."));
    return null;
  }
  return req.auth.deviceId;
}
function registerComputerHostRoutes(app) {
  const { helloSchema, resultSchema } = schemas(timon.kit.z);
  app.post("/api/computer/hosts/hello", (req, res) => {
    const deviceId = requireDevice(req, res);
    if (!deviceId) return;
    const parsed = helloSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(timon.kit.apiError("computer_host_payload_invalid", "Expected a name, a platform and the desktop status."));
      return;
    }
    const host = timon.computer.announceHost({ id: deviceId, ownerUserId: req.auth?.user?.id ?? null, ...parsed.data });
    if (!host) {
      res.status(429).json(timon.kit.apiError("computer_host_registry_full", "Too many hosts are announced to this daemon."));
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/computer/hosts/next", async (req, res) => {
    const deviceId = requireDevice(req, res);
    if (!deviceId) return;
    const wait = Number(req.query.wait ?? timon.computer.HOST_POLL_MAX_S);
    let cancel = null;
    res.on("close", () => cancel?.());
    const command = await timon.computer.nextCommand(deviceId, Number.isFinite(wait) ? wait : timon.computer.HOST_POLL_MAX_S, (fn) => {
      cancel = fn;
    });
    if (res.destroyed || res.writableEnded) return;
    if (!command) {
      res.status(204).end();
      return;
    }
    res.json(command);
  });
  app.post("/api/computer/hosts/result", (req, res) => {
    const deviceId = requireDevice(req, res);
    if (!deviceId) return;
    const parsed = resultSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(timon.kit.apiError("computer_host_payload_invalid", "Expected an id and either ok with a result, or not ok with a status, a code and a message."));
      return;
    }
    const { id, ...outcome } = parsed.data;
    const accepted = timon.computer.completeCommand(deviceId, id, outcome.ok ? { ok: true, result: outcome.result } : { ok: false, status: outcome.status, code: outcome.code, message: outcome.message, ...outcome.params ? { params: outcome.params } : {} });
    if (!accepted) {
      res.status(404).json(timon.kit.apiError("computer_host_command_unknown", "No command is waiting for this answer: it is unknown, already answered or expired."));
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/computer/hosts", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError("computer_hosts_people_only", "The list of hosts is reserved to people."));
      return;
    }
    res.json({ ok: true, thisMachine: hostname(), hosts: timon.computer.listHosts({ userId: req.auth.user?.id ?? null, isSuperadmin: req.auth.isSuperadmin }) });
  });
}

// src/routes.ts
var personCommands = /* @__PURE__ */ new Set(["status", "list_windows", "a11y_probe_app", "stop", "resume", "request_permissions", "reset_permission", "repair_permissions", "cua_install", "cua_update", "cua_grant", "cursor_settings", "restart_app"]);
var humanOnly = /* @__PURE__ */ new Set(["stop", "resume", "request_permissions", "reset_permission", "repair_permissions", "cua_install", "cua_update", "cua_grant", "cursor_settings", "restart_app", "a11y_probe_app"]);
function refuse(error, status) {
  throw new timon.computer.NativeComputerError(error, status);
}
function actorOf(req, command) {
  if (timon.identity.isPersonAuth(req.auth)) {
    if (!personCommands.has(command)) refuse(timon.kit.apiError("computer_mission_token_required", "A mission-bound token is required to control the computer."), 403);
    return { actor: "human" };
  }
  if (req.auth?.kind !== "api-token" || !req.auth.missionId) {
    refuse(timon.kit.apiError("computer_mission_token_required", "A mission-bound token is required to control the computer."), 403);
  }
  if (humanOnly.has(command)) refuse(timon.kit.apiError("computer_command_user_only", "Stopping, resuming and setting up computer control is reserved for the user."), 403);
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), req.auth.missionId);
  const access = mission ? timon.computer.accessOf(mission) : null;
  if (!access) refuse(timon.kit.apiError("computer_use_disabled", "Computer use is turned off for this agent."), 403);
  const { scope, machine } = access;
  return { actor: "agent", scope, ...mission ? { agent: mission.agent_name } : {}, ...machine ? { machine } : {} };
}
function journalContext(req) {
  if (req.auth?.kind !== "api-token" || !req.auth.missionId) return null;
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), req.auth.missionId);
  return mission ? { agent: mission.agent_name, missionId: req.auth.missionId } : null;
}
var CALL_KEY = /^[a-z0-9]{4,16}\.\d{1,9}$/;
function callKeyOf(req) {
  const value = req.headers["x-timon-computer-call"];
  return typeof value === "string" && CALL_KEY.test(value) ? value : null;
}
function record(ctx, command, body, started, result, machine, outcome, callKey = null) {
  if (!ctx) return;
  try {
    const args = timon.computer.journalArgs(command, body, machine);
    if (outcome?.app && command !== "type") args.app = outcome.app;
    timon.computer.recordJournal({ agent: ctx.agent, mission_id: ctx.missionId, command, args, result, duration_ms: Date.now() - started, thumb: outcome?.thumb ?? null, call_key: callKey });
  } catch {
  }
}
async function callHost(machine, name, command, args, ctx, scope) {
  const host = timon.computer.getHost(machine);
  if (!host?.online) {
    refuse(timon.kit.apiError("computer_host_offline", `The computer ${name} is not connected: open Timon on it and turn on sharing with this machine.`, { machine: name }), 503);
  }
  try {
    return await timon.computer.dispatchToHost(machine, { agent: ctx.agent, missionId: ctx.missionId, command, args, allowedApps: scope.allowedApps, mode: scope.mode, ...scope.allApps ? { allApps: true, excludedApps: scope.excludedApps ?? [] } : {} });
  } catch (error) {
    if (!(error instanceof timon.computer.NativeComputerError)) throw error;
    let message = error.body.error;
    if (error.body.code === "computer_remote_not_allowed" && timon.computer.getHost(machine)?.pendingAgents.includes(ctx.agent)) {
      message = `This computer is waiting for its user to allow the agent ${ctx.agent} on ${name}: the request is on their screen. Ask them to allow it in Timon on ${name}, then try again.`;
    }
    const entered = timon.computer.isGuardedComputerCommand(command) ? timon.computer.parseGuardedComputerCommand(command, args)?.args : args;
    const fields = entered;
    for (const value of [fields?.text, fields?.value]) {
      if (typeof value === "string" && value) message = message.split(value).join("[redacted]");
    }
    throw new timon.computer.NativeComputerError({ ...error.body, error: message }, error.status);
  }
}
function noScreenMessage(reason, here, hosts) {
  const known = hosts.length > 0 ? `Computers that already share with this machine: ${hosts.join(", ")}.` : "No other computer shares with this machine yet.";
  return `${reason} This agent runs on ${here}, which has no Timon screen. ${known} Two settings are needed to control another computer: on that computer, turn on sharing with ${here} in the Machines settings; then set it as this agent's target machine in the agent's settings. Ask the user to do both, or use computer_use_propose to raise the request in the conversation. Do not try to install a daemon on another computer.`;
}
function assertCanConfirm(req, ctx) {
  if (!watchedMission(req, ctx.missionId)) {
    refuse(timon.kit.apiError("computer_action_confirmation_required", "This action requires confirmation from a person watching the conversation."), 403);
  }
}
var cardText = (text) => text.replace(/[\p{Cc}\p{Cf}]/gu, " ").trim().slice(0, 256);
async function confirmAction(req, res, ctx, command, args, target, machine) {
  assertCanConfirm(req, ctx);
  if (res.destroyed) refuse(timon.kit.apiError("computer_action_confirmation_required", "This action requires confirmation from a person watching the conversation."), 403);
  const waiting = new AbortController();
  const disconnected = () => waiting.abort();
  res.once("close", disconnected);
  const timeoutMs = 3e4;
  const signal = AbortSignal.any([waiting.signal, AbortSignal.timeout(timeoutMs)]);
  try {
    const decision = await timon.computer.requestPermission({
      mission_id: ctx.missionId,
      agent: ctx.agent,
      tool_name: `computer_${command}`,
      input: {
        machine: cardText(machine),
        application: cardText(target.application),
        ...target.windowId ? { window: cardText(target.window ?? ""), windowId: target.windowId } : {},
        ...timon.computer.reducedArgs(command, args)
      },
      tool_use_id: randomUUID(),
      signal,
      retireAtOnce: true,
      personOnly: { expiresAt: Date.now() + timeoutMs }
    });
    if (signal.aborted || res.destroyed || decision.behavior !== "allow" || !watchedMission(req, ctx.missionId)) {
      refuse(timon.kit.apiError("computer_action_confirmation_required", "The action was not confirmed in time or was declined."), 403);
    }
  } finally {
    res.off("close", disconnected);
  }
}
var MINIMIZE_CARD_MS = 3e4;
function watchedMission(req, missionId) {
  const mission = timon.computer.mission(timon.identity.viewerFromRequest(req), missionId);
  return !!mission && mission.status === "running" && !timon.computer.isAutonomousMission(mission);
}
function withTimonPageAdvice(req, error, ctx, machine) {
  if (!(error instanceof timon.computer.NativeComputerError) || error.body.code !== "computer_timon_page" || !ctx) return error;
  if (error.body.error.startsWith("Timon itself")) return error;
  const watched = watchedMission(req, ctx.missionId);
  return new timon.computer.NativeComputerError(timon.kit.apiError("computer_timon_page", timon.computer.timonPageMessage({ watched, ...machine ? { machine } : {} })), error.status);
}
async function confirmMinimize(req, res, ctx) {
  if (!watchedMission(req, ctx.missionId)) {
    refuse(timon.kit.apiError("computer_timon_minimize_unattended", "Nobody is watching this conversation, so Timon is not minimised and nobody can be asked. Work in another window by its windowId without bringing it to the front, or give up this step and report that Timon was in front."), 403);
  }
  const waiting = new AbortController();
  const disconnected = () => waiting.abort();
  res.once("close", disconnected);
  const signal = AbortSignal.any([waiting.signal, AbortSignal.timeout(MINIMIZE_CARD_MS)]);
  try {
    const decision = await timon.computer.requestPermission({
      mission_id: ctx.missionId,
      agent: ctx.agent,
      tool_name: "computer_minimize_timon",
      input: {},
      tool_use_id: randomUUID(),
      signal,
      retireAtOnce: true,
      personOnly: { expiresAt: Date.now() + MINIMIZE_CARD_MS }
    });
    if (signal.aborted || decision.behavior !== "allow" || !watchedMission(req, ctx.missionId)) {
      refuse(timon.kit.apiError("computer_timon_minimize_declined", "The user did not approve minimising Timon in time, or declined it: Timon stays where it is. Do not ask again in a loop: work in another window by its windowId, or stop this step and say so."), 403);
    }
  } finally {
    res.off("close", disconnected);
  }
}
function restoreTimonWhenTurnsEnd(call) {
  const minimizedBy = /* @__PURE__ */ new Map();
  timon.events.on((ev) => {
    if (ev.kind !== "turn_complete" && ev.kind !== "mission_complete") return;
    const agent = minimizedBy.get(ev.missionId);
    if (agent === void 0) return;
    minimizedBy.delete(ev.missionId);
    void call("restore_timon", {}, "agent", { agent }).catch(() => {
    });
  });
  return minimizedBy;
}
function forgetGrantsWhenMissionsEnd() {
  timon.events.on((ev) => {
    if (ev.kind !== "mission_complete") return;
    try {
      timon.computer.forgetConversationGrants(ev.missionId);
    } catch {
    }
  });
}
function minimizedNote(result) {
  const count = result && typeof result === "object" && typeof result.minimized === "number" ? result.minimized : 0;
  return count > 0 ? { minimized: count, note: "Timon is minimised: try your action again. It comes back when your turn ends or when the user presses Stop. A window showing Timon stays refused to you." } : { minimized: 0, note: "Nothing was minimised: Timon may be open in a browser, or already out of the way. If a Timon window is still in front, ask the user to move it themselves." };
}
function registerComputerRoutes(app, deps = {}) {
  const call = deps.call ?? timon.computer.callNativeComputer;
  timon.computer.registerProposalKind();
  forgetGrantsWhenMissionsEnd();
  const minimizedBy = restoreTimonWhenTurnsEnd(call);
  registerComputerHostRoutes(app);
  app.post("/api/computer/proposals", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    const out = timon.computer.proposeComputerUse(req, req.body);
    res.status(out.status).json(out.body);
  });
  app.get("/api/computer/journal", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError("computer_journal_people_only", "The computer-use journal is reserved to people."));
      return;
    }
    const missionId = typeof req.query.mission === "string" ? req.query.mission : "";
    if (missionId) {
      if (!timon.computer.mission(timon.identity.viewerFromRequest(req), missionId)) {
        res.status(404).json(timon.kit.apiError("computer_journal_not_found", "No such conversation."));
        return;
      }
      res.json({ ok: true, entries: timon.computer.journalOfMission(missionId) });
      return;
    }
    const agent = typeof req.query.agent === "string" ? req.query.agent : "";
    if (!agent || agent.length > 200) {
      res.status(400).json(timon.kit.apiError("computer_args_invalid", "An agent name is required."));
      return;
    }
    const limit = Number(req.query.limit ?? 50);
    res.json({ ok: true, entries: timon.computer.journalOfAgent(agent, Number.isFinite(limit) ? limit : 50) });
  });
  app.get("/api/computer/thumb/:mission/:name", (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (!timon.identity.isPersonAuth(req.auth)) {
      res.status(403).json(timon.kit.apiError("computer_journal_people_only", "The computer-use journal is reserved to people."));
      return;
    }
    const missionId = String(req.params.mission);
    const picture = timon.computer.mission(timon.identity.viewerFromRequest(req), missionId) ? timon.computer.readThumbnail(missionId, String(req.params.name)) : null;
    if (!picture) {
      res.status(404).json(timon.kit.apiError("computer_journal_not_found", "No such capture."));
      return;
    }
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.type(picture.mimeType).send(picture.bytes);
  });
  app.post("/api/computer/:command", async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    const started = Date.now();
    let ctx = null;
    let known = null;
    let result = "ok";
    let machineName;
    let outcome;
    const answered = (raw) => {
      const answer = timon.computer.withoutThumbData(raw);
      if (ctx) outcome = { app: timon.computer.appOfResult(known ?? "", answer), thumb: timon.computer.saveThumbnail(ctx.missionId, raw) };
      const captured = !!raw && typeof raw === "object" && typeof raw.data === "string";
      return captured && outcome?.thumb && answer && typeof answer === "object" ? { ...answer, thumb: outcome.thumb } : answer;
    };
    try {
      const command = String(req.params.command);
      if (!timon.computer.isComputerCommand(command)) refuse(timon.kit.apiError("computer_command_unknown", "Unknown computer command."), 400);
      known = command;
      ctx = journalContext(req);
      let { actor, scope, agent, machine } = actorOf(req, command);
      const parsed = timon.computer.SCHEMAS[command].safeParse(req.body ?? {});
      if (!parsed.success) refuse(timon.kit.apiError("computer_args_invalid", "Invalid arguments for this computer command."), 400);
      const args = parsed.data;
      if (command === "minimize_timon") {
        if (!ctx) refuse(timon.kit.apiError("computer_mission_token_required", "A mission-bound token is required to control the computer."), 403);
        if (machine) {
          const name = timon.computer.machineDisplayName(machine);
          refuse(timon.kit.apiError("computer_timon_minimize_remote", `Timon cannot be minimised on ${name} from here: ask the person at ${name} to move it out of the way, then try again.`, { machine: name }), 409);
        }
        if (computerActionDecision(command, args, timon.computer.actionRules()) === "deny") {
          refuse(timon.kit.apiError("computer_action_denied", "The computer-use rules refused this action."), 403);
        }
        await confirmMinimize(req, res, ctx);
        actorOf(req, command);
        if (computerActionDecision(command, args, timon.computer.actionRules()) === "deny") {
          refuse(timon.kit.apiError("computer_action_denied", "The computer-use rules refused this action."), 403);
        }
        const done = await call("minimize_timon", {}, "agent", { ...scope ?? {}, ...agent ? { agent } : {} });
        const answer = minimizedNote(done);
        if (answer.minimized !== 0) minimizedBy.set(ctx.missionId, agent ?? ctx.agent);
        res.json({ ok: true, result: answer });
        return;
      }
      if (machine && ctx) machineName = timon.computer.machineDisplayName(machine);
      const dispatch = (verb, body) => machine && ctx ? callHost(machine, machineName ?? timon.computer.machineDisplayName(machine), verb, body, ctx, scope ?? { allowedApps: [], mode: "foreground" }) : call(verb, body, actor, { ...scope ? { ...scope, ...agent ? { agent } : {} } : {}, ...timon.computer.commandTimeout(command) });
      try {
        const decision = actor === "agent" ? computerActionDecision(command, args, timon.computer.actionRules()) : "allow";
        if (decision === "deny") refuse(timon.kit.apiError("computer_action_denied", "The computer-use rules refused this action."), 403);
        if (decision === "confirm") {
          if (!ctx) refuse(timon.kit.apiError("computer_action_confirmation_required", "This action requires confirmation from a person watching the conversation."), 403);
          assertCanConfirm(req, ctx);
          const target = timon.computer.preparedAction.safeParse(await dispatch("prepare_action", { command, args }));
          if (!target.success || command !== "open_app" && !target.data.windowId) {
            refuse(timon.kit.apiError("computer_action_target_changed", "The host could not identify a target for this action."), 409);
          }
          await confirmAction(req, res, ctx, command, args, target.data, machineName ?? hostname2());
          const current = actorOf(req, command);
          if (current.machine !== machine || computerActionDecision(command, args, timon.computer.actionRules()) === "deny") {
            refuse(timon.kit.apiError("computer_action_denied", "The computer-use rules refused this action."), 403);
          }
          ({ actor, scope, agent, machine } = current);
          res.json({ ok: true, result: answered(await dispatch("confirmed_action", { command, args, approval: target.data.approval })) });
          return;
        }
        if (command === "wait") {
          await new Promise((resolve) => setTimeout(resolve, args.ms));
          res.json({ ok: true, result: { waited: args.ms } });
          return;
        }
        res.json({ ok: true, result: answered(await dispatch(command, args)) });
      } catch (error) {
        if (actor === "agent" && timon.computer.isDesktopMissing(error)) {
          const known2 = timon.computer.listHosts({ userId: req.auth?.user?.id ?? null, isSuperadmin: req.auth?.isSuperadmin === true }).map((host) => `${host.name} (${host.online ? "online" : "offline"})`);
          throw new timon.computer.NativeComputerError(timon.kit.apiError("computer_unavailable", noScreenMessage(timon.computer.computerErrorBody(error).error, hostname2(), known2)), 503);
        }
        if (!machine && actor === "agent" && ctx && error instanceof timon.computer.NativeComputerError && error.refusedApp && (error.body.code === "computer_app_not_allowed" || error.body.code === "computer_background_only" || error.body.code === "computer_virtual_input_unsupported")) {
          let offer = null;
          try {
            offer = timon.computer.offerAfterRefusal(ctx.missionId, error.refusedApp);
          } catch {
          }
          if (offer) throw new timon.computer.NativeComputerError({ ...error.body, error: `${error.body.error} ${timon.computer.refusalOfferMessage(offer)}` }, error.status);
        }
        throw error;
      }
    } catch (caught) {
      const error = withTimonPageAdvice(req, caught, ctx, machineName);
      result = timon.computer.computerErrorBody(error).code;
      res.status(error instanceof timon.computer.NativeComputerError ? error.status : 400).json(timon.computer.computerErrorBody(error));
    } finally {
      if (known) record(ctx, known, req.body, started, result, machineName, outcome, callKeyOf(req));
    }
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerComputerRoutes(ctx.timon.http.router());
}
export {
  apply
};
