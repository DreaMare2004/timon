var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};

// src/timon.ts
function useTimon(api) {
  timon = api;
}
var timon;
var init_timon = __esm({
  "src/timon.ts"() {
    "use strict";
  }
});

// src/autonomous-routes.ts
function describeIssue(i) {
  const field = i.path.join(".") || "arguments";
  if (i.code === "too_big") return `${field} must be at most ${String(i.maximum)}${field === "scroll_amount" ? " (scroll ticks, not pixels)" : ""}`;
  if (i.code === "too_small") return `${field} must be at least ${String(i.minimum)}`;
  if (i.code === "invalid_value") return `${field} must be one of: ${i.values.map(String).join(", ")}`;
  if (i.code === "invalid_type") {
    const received = /received (\w+)/.exec(i.message)?.[1];
    return received === "undefined" ? `${field} is required` : `${field} must be a ${i.expected}${received ? ` (got ${received})` : ""}`;
  }
  return `${field}: ${i.message}`;
}
function agentOf(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  const auth = req.auth;
  if (auth?.kind !== "api-token" || !auth.missionId) {
    res.status(403).json(timon.kit.apiError("chrome_agent_only", "The Chrome tools are reached by the agent of a conversation."));
    return null;
  }
  const mission = timon.missions.get(timon.identity.viewerFromRequest(req), auth.missionId);
  if (!mission || !AGENT_NAME.test(mission.agent_name)) {
    res.status(404).json(timon.kit.apiError("mission_not_found", "mission not found"));
    return null;
  }
  if (!auth.user) {
    res.status(403).json(timon.kit.apiError("chrome_agent_no_owner", "This conversation has no account whose Chrome it could use."));
    return null;
  }
  return { agent: mission.agent_name, userId: auth.user.id, missionId: auth.missionId };
}
function registerAutonomousRoutes(app) {
  app.get("/api/chrome-extension/autonomous/stream", (req, res) => {
    const grant = timon.chrome.extensionGrant(req);
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" });
    res.write("event: ready\ndata: {}\n\n");
    const unsubscribe = timon.chrome.subscribeConnection(grant.token.id, (command) => {
      if (!res.writableEnded && !res.destroyed) res.write(`event: autonomous-command
data: ${JSON.stringify(command)}

`);
    });
    const ping = setInterval(() => {
      if (!res.writableEnded) res.write(": ping\n\n");
    }, 15e3);
    const untrackAccess = timon.chrome.trackExtensionStream(req, res);
    res.on("close", () => {
      unsubscribe();
      clearInterval(ping);
      untrackAccess();
    });
  });
  app.post("/api/chrome-extension/autonomous/presence", (req, res) => {
    const body = PresenceBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    const grant = timon.chrome.extensionGrant(req);
    timon.chrome.announceConnection(grant.token.id, grant.user.id, {
      profileKey: body.data.profile_key ?? null,
      label: body.data.label,
      account: body.data.account ?? null,
      enabled: body.data.enabled,
      paused: body.data.paused,
      javascript: body.data.javascript,
      agents: body.data.agents.map((a) => ({ agent: a.agent, windowId: a.window_id ?? null, site: a.site ?? null, tabs: a.tabs, since: a.since }))
    });
    res.json({ ok: true });
  });
  app.post("/api/chrome-extension/autonomous/result", (req, res) => {
    const body = ResultBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    if (JSON.stringify(body.data.data ?? null).length > RESULT_MAX_BYTES) {
      res.status(413).json(timon.kit.apiError("result_too_large", "result too large"));
      return;
    }
    const accepted = timon.chrome.completeCommand(timon.chrome.extensionGrant(req).token.id, body.data.command_id, {
      ok: body.data.ok,
      ...body.data.error ? { error: body.data.error } : {},
      ...body.data.data !== void 0 ? { data: body.data.data } : {}
    });
    if (!accepted) {
      res.status(404).json(timon.kit.apiError("command_not_found", "command not found"));
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/chrome-agent/call", async (req, res) => {
    const who = agentOf(req, res);
    if (!who) return;
    const body = CallBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    const tool = body.data.tool;
    if (!timon.chrome.AUTONOMOUS_TOOLS.includes(tool)) {
      res.status(400).json(timon.kit.apiError("chrome_tool_unknown", `Unknown tool: ${body.data.tool}`));
      return;
    }
    const args = ARGS[tool].safeParse(body.data.args ?? {});
    if (!args.success) return invalid(res, args.error.issues, tool);
    try {
      if (tool === "list_profiles") {
        res.json(asText(timon.chrome.listProfilesText(who.userId, who.agent)));
        return;
      }
      if (tool === "switch_profile") {
        res.json(asText(await timon.chrome.switchProfile(who.userId, who.agent, String(args.data.profile), { browser: typeof args.data.browser === "string" ? args.data.browser : void 0 })));
        return;
      }
      let sent = args.data;
      if (tool === "upload_file") {
        try {
          const files = await timon.chrome.validateUploadPaths(args.data.paths);
          sent = { ...args.data, paths: files.paths, sizes: files.sizes };
        } catch (err) {
          if (err instanceof timon.chrome.UploadPathError) {
            res.status(422).json(timon.kit.apiError("chrome_upload_refused", err.message));
            return;
          }
          throw err;
        }
      }
      const result = await timon.chrome.dispatchAgentCommand(who.userId, who.agent, tool, sent, { timeoutMs: timon.chrome.AUTONOMOUS_TIMEOUT_MS, panelWindowId: timon.chrome.latestTurnWindow(timon.chrome.db.listChatEvents(who.missionId)) });
      if (!result.ok) {
        res.status(422).json(timon.kit.apiError("chrome_action_failed", result.error ?? "The action failed."));
        return;
      }
      const content = result.data?.content;
      res.json({ content: Array.isArray(content) ? content : [] });
    } catch (err) {
      if (err instanceof timon.chrome.AutonomousError) {
        refuse(res, err);
        return;
      }
      throw err;
    }
  });
}
function refuse(res, err) {
  switch (err.code) {
    case "not_connected":
      res.status(502).json(timon.kit.apiError("chrome_not_connected", err.message));
      return;
    case "profile_not_connected":
      res.status(502).json(timon.kit.apiError("profile_not_connected", err.message));
      return;
    case "profile_open_failed":
      res.status(502).json(timon.kit.apiError("profile_open_failed", err.message));
      return;
    case "profile_open_timeout":
      res.status(504).json(timon.kit.apiError("profile_open_timeout", err.message));
      return;
    case "profile_not_paired":
      res.status(409).json(timon.kit.apiError("profile_not_paired", err.message));
      return;
    case "disconnected":
      res.status(502).json(timon.kit.apiError("chrome_disconnected", err.message));
      return;
    case "timeout":
      res.status(504).json(timon.kit.apiError("chrome_timeout", err.message));
      return;
    case "autonomous_off":
      res.status(409).json(timon.kit.apiError("autonomous_off", err.message));
      return;
    case "paused":
      res.status(409).json(timon.kit.apiError("paused", err.message));
      return;
    case "upload_remote":
      res.status(409).json(timon.kit.apiError("upload_remote", err.message));
      return;
    case "javascript_off":
      res.status(409).json(timon.kit.apiError("javascript_off", err.message));
      return;
    case "ambiguous_profile":
      res.status(409).json(timon.kit.apiError("ambiguous_profile", err.message));
      return;
    case "unknown_profile":
      res.status(404).json(timon.kit.apiError("unknown_profile", err.message));
      return;
  }
}
var z, RESULT_MAX_BYTES, AGENT_NAME, text, tabId, ARGS, CallBody, PresenceBody, ResultBody, invalid, asText;
var init_autonomous_routes = __esm({
  "src/autonomous-routes.ts"() {
    "use strict";
    init_timon();
    ({ z } = timon.kit);
    RESULT_MAX_BYTES = 8 * 1024 * 1024;
    AGENT_NAME = /^[\w.-]{1,64}$/;
    text = (max) => z.string().max(max);
    tabId = z.number().int().min(0).optional();
    ARGS = {
      list_profiles: z.object({}),
      switch_profile: z.object({ profile: text(200).min(1), browser: text(64).optional() }),
      tabs_context: z.object({}),
      tabs_create: z.object({ url: text(2048).optional() }),
      tabs_close: z.object({ tabId: z.number().int().min(0) }),
      navigate: z.object({ tabId, url: text(2048).min(1) }),
      get_page_text: z.object({ tabId, max_chars: z.number().int().min(1).max(1e5).optional(), max_items: z.number().int().min(1).max(500).optional() }),
      read_page: z.object({ tabId, filter: z.enum(["interactive", "all"]).optional(), max_chars: z.number().int().min(1).max(1e5).optional() }),
      find: z.object({ tabId, query: text(500).min(1) }),
      computer: z.object({
        tabId,
        action: z.enum(["screenshot", "left_click", "right_click", "double_click", "triple_click", "hover", "type", "key", "scroll", "scroll_to", "left_click_drag", "wait"]),
        coordinate: z.tuple([z.number().finite(), z.number().finite()]).optional(),
        ref: text(64).optional(),
        start_coordinate: z.tuple([z.number().finite(), z.number().finite()]).optional(),
        start_ref: text(64).optional(),
        text: text(2e4).optional(),
        scroll_direction: z.enum(["up", "down", "left", "right"]).optional(),
        scroll_amount: z.number().int().min(1).max(50).optional(),
        duration: z.number().min(0).max(10).optional()
      }),
      form_input: z.object({ tabId, ref: text(64).min(1), value: z.union([z.string().max(2e4), z.number(), z.boolean()]) }),
      upload_file: z.object({
        tabId,
        ref: text(64).min(1).optional(),
        // Where to attach when the target has no ref (a drop zone made of a plain div): a CSS selector, or a point of the latest screenshot.
        selector: text(1e3).min(1).optional(),
        coordinate: z.tuple([z.number().finite(), z.number().finite()]).optional(),
        paths: z.array(text(4096).min(1)).min(1).max(timon.chrome.UPLOAD_MAX_FILES),
        method: z.enum(["auto", "drop"]).optional()
      }).refine((v) => [v.ref, v.selector, v.coordinate].filter((t) => t !== void 0).length <= 1, { message: "Give only one of ref, selector and coordinate." }),
      handle_dialog: z.object({ tabId, action: z.enum(["accept", "dismiss"]), prompt_text: text(2e4).optional() }),
      wait_for: z.object({
        tabId,
        text: text(2e3).min(1).optional(),
        selector: text(1e3).min(1).optional(),
        ref: text(64).min(1).optional(),
        state: z.enum(["visible", "hidden"]).optional(),
        timeout_s: z.number().finite().min(0).max(60).optional()
      }).refine((v) => v.text !== void 0 || v.selector !== void 0 || v.ref !== void 0, { message: "Give text, selector or ref." }),
      // Without url or ref it lists the agent's downloads; with one of them it downloads and waits.
      downloads: z.object({
        tabId,
        // Absolute or relative to the page, but never another scheme: a blob: or data: address only exists inside the page that made it,
        // and file:, ftp: and the like are not the web. The extension checks again, and the site (redirects too) against the person's rules.
        url: text(4096).min(1).refine((u) => !/^(?!https?:)[a-z][a-z0-9+.-]*:/i.test(u.trim()), { message: "Only http(s) addresses can be downloaded (not blob:, data:, file:…)." }).optional(),
        ref: text(64).min(1).optional(),
        timeout_s: z.number().finite().min(0).max(90).optional()
      }).refine((v) => v.url === void 0 || v.ref === void 0, { message: "Give url or ref, not both." }),
      console_messages: z.object({ tabId, level: z.enum(["error", "warning", "all"]).optional(), clear: z.boolean().optional() }),
      // With `id` (the one the list gave, "r12"): one request in detail, and `body` asks for the response body, which the extension refuses
      // unless the person switched JavaScript on. Without `id`: the list.
      network_requests: z.object({
        tabId,
        id: text(16).regex(/^r\d{1,9}$/).optional(),
        body: z.boolean().optional(),
        filter: text(500).min(1).optional(),
        type: text(32).regex(/^[A-Za-z][A-Za-z-]*$/).optional(),
        failed_only: z.boolean().optional()
      }),
      javascript_exec: z.object({ tabId, code: text(2e4).min(1) })
    };
    CallBody = z.object({ tool: z.string().min(1).max(32), args: z.record(z.string(), z.unknown()).optional() }).strict();
    PresenceBody = z.object({
      // The extension's random key, found again on disk to learn which browser profile this is (never a secret).
      profile_key: z.string().regex(/^[\w-]{16,100}$/).nullable().optional(),
      label: z.string().trim().min(1).max(100),
      account: z.string().trim().max(200).nullable().optional(),
      enabled: z.boolean(),
      paused: z.boolean(),
      javascript: z.boolean(),
      agents: z.array(z.object({
        agent: z.string().regex(AGENT_NAME),
        window_id: z.number().int().nullable().optional(),
        site: z.string().max(253).nullable().optional(),
        tabs: z.number().int().min(0).max(100),
        since: z.number().int().min(0)
      }).strict()).max(50)
    }).strict();
    ResultBody = z.object({
      command_id: z.string().uuid(),
      ok: z.boolean(),
      error: z.string().max(500).optional(),
      data: z.unknown().optional()
    }).strict();
    invalid = (res, issues, tool) => {
      const detail = issues?.length ? `: ${issues.map(describeIssue).join("; ")}` : "";
      res.status(400).json({ ...timon.kit.apiError("invalid_request", `Invalid arguments${tool ? ` for ${tool}` : ""}${detail}`), ...issues ? { issues: issues.map((i) => `${i.path.join(".")}: ${i.message}`) } : {} });
    };
    asText = (value) => ({ content: [{ type: "text", text: value }] });
  }
});

// src/group-routes.ts
import { randomUUID } from "node:crypto";
function registerGroupRoutes(app) {
  app.post("/api/chrome-extension/messages/group", async (req, res) => {
    const body = GroupBody.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json({ ...timon.kit.apiError("invalid_request", "invalid request"), issues: body.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
      return;
    }
    const grant = timon.chrome.extensionGrant(req);
    const viewer = timon.identity.viewerFromRequest(req);
    const visible = timon.chrome.agentsSeenBy(viewer).filter((a) => !a.ephemeral);
    const visibleProjects = timon.projects.visibleProjectSlugs(viewer);
    const targets = /* @__PURE__ */ new Map();
    for (const raw of body.data.agents) {
      const agent = timon.agents.canonicalAgentName(raw);
      const known = visible.find((a) => a.name === agent);
      if (!known) {
        res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
        return;
      }
      targets.set(agent, { agent, lead: known.role === "orchestrator" });
    }
    for (const slug of body.data.projects) {
      if (!timon.projects.listProjects().includes(slug) || visibleProjects !== null && !visibleProjects.has(slug)) {
        res.status(404).json(timon.kit.apiError("project_not_found", "project not found"));
        return;
      }
      const lead = timon.chrome.orchestratorOf(visible, slug);
      if (!lead) {
        res.status(404).json(timon.kit.apiError("project_without_orchestrator", "This project has no orchestrator to receive the message."));
        return;
      }
      targets.set(lead.name, { agent: lead.name, lead: true, project: slug, projectName: timon.projects.readMeta(slug).name || slug });
    }
    if (targets.size > timon.chrome.GROUP_MEMBERS_MAX) {
      res.status(400).json(timon.kit.apiError("group_too_large", `A message reaches at most ${timon.chrome.GROUP_MEMBERS_MAX} agents.`));
      return;
    }
    for (const target of targets.values()) {
      if (timon.identity.rejectIfAgentDenied(req, res, target.agent, "launch")) return;
    }
    const existing = /* @__PURE__ */ new Map();
    for (const target of targets.values()) {
      const id = body.data.missions?.[target.agent];
      if (!id) continue;
      const mission = timon.missions.get(timon.identity.viewerFromRequest(req), id);
      if (!mission) {
        res.status(404).json(timon.kit.apiError("mission_not_found", "mission not found"));
        return;
      }
      if (mission.agent_name !== target.agent) {
        res.status(400).json(timon.kit.apiError("mission_agent_mismatch", "This conversation belongs to another agent."));
        return;
      }
      existing.set(target.agent, mission);
    }
    if (existing.size < targets.size && !timon.identity.requestHasPermission(req, "missions:spawn")) {
      res.status(403).json(timon.kit.apiError("spawn_not_allowed", "Starting a conversation is not allowed for this account."));
      return;
    }
    const plan = timon.chrome.planTurn(body.data.message, body.data.page_context, body.data.image);
    if (!plan.ok) {
      res.status(plan.status).json(plan.body);
      return;
    }
    const roster = [...targets.values()].map((t) => ({ agent: t.agent, lead: t.lead }));
    const members = await Promise.all([...targets.values()].map(async (target) => {
      const base = { agent: target.agent, lead: target.lead, ...target.project ? { project: target.project } : {} };
      const extra = timon.chrome.groupGuidance(target.agent, roster, target.projectName);
      try {
        const mission = existing.get(target.agent);
        if (mission) {
          const turn = plan.turnFor(mission.id, timon.missions.backendOf(mission), extra);
          const outcome = await timon.missions.sendTurn(mission, { input: turn.input, images: turn.images }, timon.chrome.chromeOrigin(body.data.window_id), turn.shown, timon.identity.viewerFromRequest(req));
          if (outcome.status >= 300) {
            const failure = outcome.body;
            return { ...base, mission_id: mission.id, error: { code: typeof failure.error === "string" ? failure.error : "send_failed", message: typeof failure.message === "string" ? failure.message : "The message was not delivered." } };
          }
          timon.chrome.db.markMissionUserEngaged(mission.id);
          return { ...base, mission_id: mission.id, spawned: false };
        }
        const missionId = randomUUID();
        const first = plan.turnFor(missionId, timon.missions.backendOf({ agent_name: target.agent, backend_override: null }), extra);
        await timon.missions.spawn(target.agent, first.input, void 0, {
          missionId,
          ownerUserId: grant.user.id,
          origin: timon.chrome.chromeOrigin(body.data.window_id),
          presentation: first.shown.presentation,
          images: first.images,
          missionLabel: body.data.message.trim().slice(0, 200),
          explicitResume: null
        });
        return { ...base, mission_id: missionId, spawned: true };
      } catch (err) {
        if (err instanceof timon.missions.BackendExhaustedError) return { ...base, error: { code: "backend_exhausted", message: err.message } };
        return { ...base, error: { code: "conversation_start_failed", message: err.message.slice(0, 300) } };
      }
    }));
    const reached = members.filter((m) => m.mission_id && !m.error);
    if (reached.length === 0) {
      res.status(502).json({ ...timon.kit.apiError("group_send_failed", "No agent received the message."), members });
      return;
    }
    const groupId = body.data.group_id ?? randomUUID();
    const linked = [...members.filter((m) => m.mission_id).map((m) => ({ agent: m.agent, mission: m.mission_id }))];
    if (!timon.chrome.registerGroup(groupId, grant.user.id, linked)) {
      res.status(409).json(timon.kit.apiError("group_conflict", "This group belongs to someone else."));
      return;
    }
    res.status(members.some((m) => m.spawned) ? 201 : 200).json({
      group_id: groupId,
      members,
      page_attached: plan.attached,
      pages_attached: plan.pagesAttached,
      page_truncated: plan.truncated
    });
  });
}
var z2, MESSAGE_MAX, Name, GroupBody;
var init_group_routes = __esm({
  "src/group-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z2 } = timon.kit);
    MESSAGE_MAX = 2e4;
    Name = z2.string().min(1).max(128);
    GroupBody = z2.object({
      agents: z2.array(Name).max(timon.chrome.GROUP_MEMBERS_MAX).default([]),
      projects: z2.array(Name).max(timon.chrome.GROUP_PROJECTS_MAX).default([]),
      message: z2.string().max(MESSAGE_MAX).refine((text2) => text2.trim() !== "", "message is empty"),
      page_context: timon.chrome.pageContextsSchema.optional(),
      image: timon.chrome.imageSchema.optional(),
      /** Continues a group the panel already holds. */
      group_id: z2.string().uuid().optional(),
      /** The conversations of an earlier group message, by agent. */
      missions: z2.record(Name, z2.string().uuid()).optional(),
      /** The browser window of the panel the person typed in: the agents open their tabs there. */
      window_id: z2.number().int().min(0).optional()
    }).strict().refine((b) => b.agents.length + b.projects.length > 0, { message: "name at least one agent or project" });
  }
});

// src/pairing-routes.ts
function personOf(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  const auth = req.auth;
  if (auth.kind === "api-token" || auth.kind === "chrome-extension" || !auth.user) {
    res.status(403).json(timon.kit.apiError("extension_pairing_person_only", "Approving a pairing is a person's gesture."));
    return null;
  }
  return { id: auth.user.id };
}
function administratorOf(req, res) {
  const who = personOf(req, res);
  if (!who) return null;
  if (!req.auth?.isSuperadmin) {
    res.status(403).json(timon.kit.apiError("administrator_only", "Changing the browsers of this computer is for an administrator."));
    return null;
  }
  return who;
}
function registerPairingRoutes(app, everywhere = {}) {
  app.get("/api/chrome-extension/pages/autopair", (_req, res) => {
    res.type("html").send(timon.chrome.autopairHtml());
  });
  app.get("/api/chrome-extension/pages/install", (_req, res) => {
    res.type("html").send(timon.chrome.installHtml());
  });
  app.get("/api/chrome-extension/pages/autopair.js", (_req, res) => {
    res.type("application/javascript").send(timon.chrome.autopairScript());
  });
  app.get("/api/chrome-extension/hello", (req, res) => {
    res.json({ product: "timon", pairing: !timon.chrome.isAppRelayRequest(req) });
  });
  app.post("/api/chrome-extension/autopair/absent", (req, res) => {
    const body = AbsentBody.safeParse(req.body ?? {});
    if (!body.success) return invalid2(res);
    res.json({ ok: timon.chrome.markAutopairAbsent(body.data.code) });
  });
  app.post("/api/chrome-extension/autopair", (req, res) => {
    const keys = timon.chrome.throttleKeys(req, "chrome-extension-pair", null);
    const verdict = timon.chrome.checkThrottle(keys);
    if (!verdict.allowed) return timon.chrome.sendThrottled(res, verdict);
    const body = AutopairBody.safeParse(req.body ?? {});
    const extensionId = timon.chrome.extensionIdOfOrigin(req.headers.origin);
    if (!body.success || !extensionId) return invalid2(res);
    const refuse2 = () => {
      timon.chrome.noteAuthFailure(req, keys);
      res.status(401).json(timon.kit.apiError("invalid_code", "invalid_code"));
    };
    if (!timon.chrome.isKnownExtensionId(extensionId)) return refuse2();
    const outcome = timon.chrome.redeemAutopairCode(body.data.code, extensionId, body.data.name ?? "Chrome", body.data.profile_key, timon.chrome.folderOfProfileKey);
    if (!outcome.ok) {
      if (outcome.reason === "retry") {
        res.status(409).json(timon.kit.apiError("profile_unverified", "profile_unverified"));
        return;
      }
      return refuse2();
    }
    timon.chrome.rememberPairedProfile(outcome.row.id, outcome.browserKey, outcome.profileDir, body.data.profile_key, body.data.name ?? "Chrome");
    timon.chrome.db.insertAuditLog({ userId: outcome.row.user_id, action: "chrome_extension.autopair", target: `extension:${extensionId}`, ip: timon.chrome.auditIp(req) });
    res.status(201).json({ id: outcome.row.id, token: outcome.token, extension_id: extensionId });
  });
  app.post("/api/chrome-extension/autopair/requests", (req, res) => {
    const keys = timon.chrome.throttleKeys(req, "chrome-extension-pair", null);
    const verdict = timon.chrome.checkThrottle(keys);
    if (!verdict.allowed) return timon.chrome.sendThrottled(res, verdict);
    const body = RequestBody.safeParse(req.body ?? {});
    const extensionId = timon.chrome.extensionIdOfOrigin(req.headers.origin);
    if (!body.success || !extensionId) return invalid2(res);
    if (!timon.chrome.isKnownExtensionId(extensionId)) {
      timon.chrome.noteAuthFailure(req, keys);
      res.status(403).json(timon.kit.apiError("extension_unknown", "this extension is not Timon's"));
      return;
    }
    try {
      const made = timon.chrome.createPairRequest(extensionId, body.data.profile_key, body.data.label ?? "Chrome");
      res.status(201).json({ id: made.id, secret: made.secret, expires_at: made.expiresAt });
    } catch (err) {
      if (err instanceof timon.chrome.PairRequestLimitError) {
        res.status(429).json(timon.kit.apiError("pair_requests_limit", "Too many pairing requests are waiting. Decide them first."));
        return;
      }
      throw err;
    }
  });
  app.post("/api/chrome-extension/autopair/requests/:id/claim", (req, res) => {
    const keys = timon.chrome.throttleKeys(req, "chrome-extension-pair", null);
    const verdict = timon.chrome.checkThrottle(keys);
    if (!verdict.allowed) return timon.chrome.sendThrottled(res, verdict);
    const body = ClaimBody.safeParse(req.body ?? {});
    const extensionId = timon.chrome.extensionIdOfOrigin(req.headers.origin);
    if (!body.success || !extensionId) return invalid2(res);
    const result = timon.chrome.claimPairRequest(String(req.params.id), body.data.secret, extensionId);
    if (result.status === "gone") {
      timon.chrome.noteAuthFailure(req, keys);
      res.status(404).json(timon.kit.apiError("pair_request_not_found", "pair_request_not_found"));
      return;
    }
    if (result.status === "approved") {
      timon.chrome.db.insertAuditLog({ userId: result.row.user_id, action: "chrome_extension.autopair_claim", target: `extension:${extensionId}`, ip: timon.chrome.auditIp(req) });
      res.json({ status: "approved", id: result.row.id, token: result.token, extension_id: extensionId });
      return;
    }
    res.json({ status: result.status });
  });
  app.get("/api/chrome-extension/pair-requests", (req, res) => {
    if (!personOf(req, res)) return;
    res.json({ requests: timon.chrome.listPairRequests() });
  });
  app.post("/api/chrome-extension/pair-requests/:id", (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const body = DecideBody.safeParse(req.body ?? {});
    if (!body.success) return invalid2(res);
    const ok = timon.chrome.decidePairRequest(String(req.params.id), who.id, body.data.decision === "allow", body.data.name ?? "");
    if (!ok) {
      res.status(404).json(timon.kit.apiError("pair_request_not_found", "This request was already decided or has expired."));
      return;
    }
    timon.chrome.db.insertAuditLog({ userId: who.id, action: `chrome_extension.pair_request_${body.data.decision}`, target: `request:${String(req.params.id)}`, ip: timon.chrome.auditIp(req) });
    res.json({ ok: true });
  });
  app.get("/api/chrome-extension/everywhere", async (req, res) => {
    if (!personOf(req, res)) return;
    res.json(await timon.chrome.everywhereStatus(everywhere));
  });
  app.post("/api/chrome-extension/everywhere", async (req, res) => {
    const who = administratorOf(req, res);
    if (!who) return;
    try {
      const { watching: _watching, ...status } = await timon.chrome.connectEverywhere(who.id, everywhere);
      timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.add_everywhere", target: `browsers:${status.browsers.length}`, ip: timon.chrome.auditIp(req) });
      res.json(status);
    } catch (err) {
      if (err instanceof timon.chrome.EverywhereError) {
        res.status(409).json(err.code === "no_store_id" ? timon.kit.apiError("no_extension_source", err.message) : timon.kit.apiError("no_browser", err.message));
        return;
      }
      throw err;
    }
  });
  app.delete("/api/chrome-extension/everywhere", async (req, res) => {
    const who = administratorOf(req, res);
    if (!who) return;
    const status = await timon.chrome.disconnectEverywhere(everywhere);
    timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.remove_everywhere", target: "browsers", ip: timon.chrome.auditIp(req) });
    res.json(status);
  });
  app.get("/api/chrome-extension/profiles", async (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const page = timon.chrome.installPageUrl();
    res.json({ profiles: timon.chrome.profileSetupList(who.id), install: { store: page.store, url: page.url }, everywhere: await timon.chrome.everywhereStatus(everywhere) });
  });
  app.post("/api/chrome-extension/profiles/add", (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const body = AddProfileBody.safeParse(req.body ?? {});
    if (!body.success) return invalid2(res);
    const job = timon.chrome.addExtensionToProfile(who.id, body.data.id);
    if (!job) {
      res.status(404).json(timon.kit.apiError("profile_not_found", "This browser profile was not found on this computer."));
      return;
    }
    if (job.started) timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.add_profile", target: "profile", ip: timon.chrome.auditIp(req) });
    res.status(202).json({ started: job.started });
  });
  app.get("/api/chrome-extension/autonomy", (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const state = timon.chrome.getSharedSettings(who.id);
    res.json({ enabled: state?.settings.enabled !== false, consented_at: timon.chrome.autonomyConsent(who.id) });
  });
  app.put("/api/chrome-extension/autonomy", (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const body = AutonomyBody.safeParse(req.body ?? {});
    if (!body.success) return invalid2(res);
    try {
      const state = timon.chrome.setAutonomyByPerson(who.id, body.data.enabled, body.data.consent === true);
      timon.chrome.db.insertAuditLog({ userId: who.id, action: body.data.enabled ? "chrome_extension.autonomy_on" : "chrome_extension.autonomy_off", target: "all-profiles", ip: timon.chrome.auditIp(req) });
      res.json({ enabled: state.settings.enabled, consented_at: timon.chrome.autonomyConsent(who.id) });
    } catch (err) {
      if (err instanceof timon.chrome.ConsentRequiredError) {
        res.status(400).json(timon.kit.apiError("consent_required", "Read and accept what agents may do in Chrome first."));
        return;
      }
      throw err;
    }
  });
  app.post("/api/chrome-extension/connect-profiles", async (req, res) => {
    const who = personOf(req, res);
    if (!who) return;
    const result = await timon.chrome.openPairingPages(who.id);
    timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.connect_profiles", target: `profiles:${result.opened.length}`, ip: timon.chrome.auditIp(req) });
    res.json(result);
  });
  app.get("/api/chrome-extension/agents-settings", (req, res) => {
    const state = timon.chrome.getSharedSettings(timon.chrome.extensionGrant(req).user.id);
    res.json(state ? { rev: state.rev, settings: state.settings } : { rev: 0, settings: null });
  });
  app.put("/api/chrome-extension/agents-settings", (req, res) => {
    const body = SharedBody.safeParse(req.body ?? {});
    if (!body.success) return invalid2(res);
    const grant = timon.chrome.extensionGrant(req);
    const state = timon.chrome.putSharedSettings(grant.user.id, body.data.settings);
    timon.chrome.db.insertAuditLog({ userId: grant.user.id, action: "chrome_extension.shared_settings", target: `extension:${grant.token.extension_id}`, ip: timon.chrome.auditIp(req) });
    res.json({ rev: state.rev, settings: state.settings });
  });
}
var z3, name, profileKey, AutopairBody, RequestBody, ClaimBody, AbsentBody, DecideBody, SITE, SharedBody, invalid2, AddProfileBody, AutonomyBody;
var init_pairing_routes = __esm({
  "src/pairing-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z3 } = timon.kit);
    name = z3.string().trim().min(1).max(timon.chrome.EXTENSION_NAME_MAX).regex(/^[^\p{Cc}]+$/u);
    profileKey = z3.string().regex(/^[\w-]{16,100}$/);
    AutopairBody = z3.object({ code: z3.string().min(1).max(64), profile_key: profileKey, name: name.optional() }).strict();
    RequestBody = z3.object({ profile_key: profileKey, label: name.optional() }).strict();
    ClaimBody = z3.object({ secret: z3.string().regex(/^[0-9a-f]{48}$/) }).strict();
    AbsentBody = z3.object({ code: z3.string().min(1).max(64) }).strict();
    DecideBody = z3.object({ decision: z3.enum(["allow", "deny"]), name: name.optional() }).strict();
    SITE = /^[a-z0-9.-]{1,253}$/;
    SharedBody = z3.object({
      settings: z3.object({
        enabled: z3.boolean().optional(),
        ask: z3.boolean().optional(),
        javascript: z3.boolean().optional(),
        blocked: z3.record(z3.string().regex(SITE), z3.object({ agent: z3.string().max(64).optional(), at: z3.string().max(40).optional() }).strict()).refine((o) => Object.keys(o).length <= timon.chrome.SHARED_BLOCKED_MAX, "too many blocked sites").optional()
      }).strict()
    }).strict();
    invalid2 = (res) => {
      res.status(400).json(timon.kit.apiError("invalid_request", "invalid request"));
    };
    AddProfileBody = z3.object({ id: z3.string().regex(/^[\w-]{1,40}\|[\w .-]{1,64}$/) }).strict();
    AutonomyBody = z3.object({ enabled: z3.boolean(), consent: z3.boolean().optional() }).strict();
  }
});

// src/routes.ts
import { randomUUID as randomUUID2 } from "node:crypto";
function panelAgents(req) {
  return timon.chrome.agentsSeenBy(timon.identity.viewerFromRequest(req));
}
function managerOf(req, res) {
  if (!timon.identity.requireAuth(req, res)) return null;
  const auth = req.auth;
  if (auth.kind === "api-token" || auth.kind === "chrome-extension" || !auth.user) {
    res.status(403).json(timon.kit.apiError("extension_pairing_person_only", "Authorising an extension is a person's gesture."));
    return null;
  }
  return { id: auth.user.id, isSuperadmin: auth.isSuperadmin };
}
function clipView(row) {
  return { id: row.id, title: row.title, url: row.url, excerpt: row.excerpt, note: row.note, project: row.project, created_at: row.created_at };
}
function tokenView(row) {
  return { id: row.id, name: row.name, extension_id: row.extension_id, created_at: row.created_at, last_seen_at: row.last_seen_at, remote_origin: row.remote_origin ?? null };
}
function registerChromeExtensionRoutes(app, options = {}) {
  const synthesize = options.synthesize ?? null;
  app.post("/api/chrome-extension/authorize", (req, res) => {
    const who = managerOf(req, res);
    if (!who) return;
    const body = AuthorizeBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    const { row, token } = timon.chrome.grantExtensionToken(who.id, body.data.extension_id, body.data.name ?? "Chrome");
    timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.authorize", target: `extension:${row.extension_id}`, ip: timon.chrome.auditIp(req) });
    res.status(201).json({ ...tokenView(row), token, base_url: timon.chrome.daemonReachableUrl() });
  });
  app.post("/api/chrome-extension/codes", (req, res) => {
    const who = managerOf(req, res);
    if (!who) return;
    try {
      const { code, expiresAt } = timon.chrome.issueExtensionCode(who.id);
      res.status(201).json({ code: timon.chrome.formatExtensionCode(code), expires_at: expiresAt, base_url: timon.chrome.daemonReachableUrl() });
    } catch (err) {
      if (err instanceof timon.chrome.ExtensionCodeLimitError) {
        res.status(429).json(timon.kit.apiError("extension_codes_limit", "Too many pending codes: use one or wait for it to expire."));
        return;
      }
      throw err;
    }
  });
  app.get("/api/chrome-extension/tokens", (req, res) => {
    const who = managerOf(req, res);
    if (!who) return;
    res.json({ tokens: timon.chrome.listExtensionTokens(who.id, who.isSuperadmin).map((t) => ({ ...tokenView(t), revoked_at: t.revoked_at })) });
  });
  app.delete("/api/chrome-extension/tokens/:id", (req, res) => {
    const who = managerOf(req, res);
    if (!who) return;
    const row = timon.chrome.getExtensionToken(String(req.params.id));
    if (!row || row.user_id !== who.id && !who.isSuperadmin) {
      res.status(404).json(timon.kit.apiError("extension_token_not_found", "extension token not found"));
      return;
    }
    const revoked = timon.chrome.revokeExtensionToken(row.id);
    timon.chrome.tabs.endTokenLeases(row.id);
    timon.chrome.endTokenConnection(row.id);
    if (revoked) timon.chrome.db.insertAuditLog({ userId: who.id, action: "chrome_extension.revoke", target: row.remote_origin ? `extension:${row.extension_id} via ${row.remote_origin}` : `extension:${row.extension_id}`, ip: timon.chrome.auditIp(req) });
    res.json({ ok: true, revoked });
  });
  app.post("/api/chrome-extension/pair", (req, res) => {
    const keys = timon.chrome.throttleKeys(req, "chrome-extension-pair", null);
    const verdict = timon.chrome.checkThrottle(keys);
    if (!verdict.allowed) return timon.chrome.sendThrottled(res, verdict);
    const body = PairBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res);
    const extensionId = timon.chrome.extensionIdOfOrigin(req.headers.origin);
    if (!extensionId) return invalid3(res);
    const remoteOrigin = body.data.remote_origin === void 0 ? null : timon.chrome.remoteOriginOf(body.data.remote_origin);
    if (body.data.remote_origin !== void 0 && !remoteOrigin) {
      res.status(400).json(timon.kit.apiError("remote_requires_https", "A Chrome on another computer pairs over HTTPS only."));
      return;
    }
    if (timon.chrome.isAppRelayRequest(req) && !remoteOrigin) {
      res.status(400).json(timon.kit.apiError("remote_origin_required", "A Chrome that pairs through the app's address must say which HTTPS address it uses."));
      return;
    }
    const granted = timon.chrome.redeemExtensionCode(body.data.code, extensionId, body.data.name ?? "Chrome", Date.now(), remoteOrigin);
    if (!granted) {
      timon.chrome.noteAuthFailure(req, keys);
      res.status(401).json(timon.kit.apiError("invalid_code", "invalid_code"));
      return;
    }
    timon.chrome.db.insertAuditLog({
      userId: granted.row.user_id,
      action: remoteOrigin ? "chrome_extension.pair_remote" : "chrome_extension.pair",
      target: remoteOrigin ? `extension:${extensionId} via ${remoteOrigin}` : `extension:${extensionId}`,
      ip: timon.chrome.auditIp(req)
    });
    res.status(201).json({ ...tokenView(granted.row), token: granted.token });
  });
  app.get("/api/chrome-extension/me", (req, res) => {
    const grant = timon.chrome.extensionGrant(req);
    const { scheme, theme } = timon.chrome.db.userPrefsGet(grant.user.id);
    res.json({ user: { id: grant.user.id, name: grant.user.name }, appearance: { scheme, theme }, extension_id: grant.token.extension_id, token_id: grant.token.id });
  });
  app.get("/api/chrome-extension/projects", (req, res) => {
    const workspaces = new Map(timon.chrome.db.listWorkspaceRows().map((w) => [w.slug.toLowerCase(), w]));
    const visible = timon.projects.visibleProjectSlugs(timon.identity.viewerFromRequest(req));
    const projects = timon.projects.listProjects().filter((slug) => visible === null || visible.has(slug)).map((slug) => {
      const meta = timon.projects.readMeta(slug);
      const pole = meta.workspace ? workspaces.get(meta.workspace.toLowerCase()) : void 0;
      const workspace = pole ? { slug: pole.slug, name: pole.name || pole.slug, color: pole.color ?? timon.projects.autoColorFor(pole.name || pole.slug) } : meta.workspace ? { slug: meta.workspace, name: meta.workspace, color: timon.projects.autoColorFor(meta.workspace) } : null;
      return { slug, name: meta.name || slug, color: meta.color || timon.projects.autoColorFor(meta.name || slug), workspace };
    });
    res.json({ projects });
  });
  app.get("/api/chrome-extension/agents", (req, res) => {
    const project = typeof req.query.project === "string" ? req.query.project : null;
    const agents = panelAgents(req).filter((a) => !a.ephemeral && (project === null || a.project === project)).map((a) => ({ name: a.name, project: a.project ?? null, role: a.role ?? null, emoji: a.emoji ?? null, color: a.color ?? null, icon_url: a.icon_url ?? null, look: a.look ?? null, avatar: a.avatar ?? null }));
    res.json({ agents });
  });
  app.get("/api/chrome-extension/conversations", (req, res) => {
    const query = ConversationsQuery.safeParse(req.query);
    if (!query.success) return invalid3(res, query.error.issues);
    let agents;
    if (query.data.agent) {
      const agent = timon.agents.canonicalAgentName(query.data.agent);
      if (!panelAgents(req).some((a) => a.name === agent)) {
        res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
        return;
      }
      agents = [agent];
    } else {
      agents = panelAgents(req).filter((a) => !a.ephemeral).map((a) => a.name);
    }
    const rows = timon.chrome.conversationsOf(timon.identity.viewerFromRequest(req), query.data.limit ?? 15, agents);
    res.json({
      conversations: rows.map((m) => ({
        id: m.id,
        agent: m.agent_name,
        title: m.title ?? null,
        preview: m.mission.slice(0, 200),
        status: m.status,
        started_at: m.started_at,
        ended_at: m.ended_at
      }))
    });
  });
  app.get("/api/chrome-extension/history", (req, res) => {
    const query = StreamQuery.safeParse(req.query);
    if (!query.success) return invalid3(res, query.error.issues);
    const mission = timon.missions.get(timon.identity.viewerFromRequest(req), query.data.mission);
    if (!mission) {
      res.status(404).json(timon.kit.apiError("mission_not_found", "mission not found"));
      return;
    }
    res.json({ mission_id: mission.id, agent: mission.agent_name, messages: timon.chrome.historyOf(timon.chrome.db.listChatEvents(mission.id), HISTORY_MAX) });
  });
  app.post("/api/chrome-extension/messages", async (req, res) => {
    const body = MessageBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    const { message, page_context: page } = body.data;
    const agent = timon.agents.canonicalAgentName(body.data.agent);
    if (!panelAgents(req).some((a) => a.name === agent)) {
      res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
      return;
    }
    if (timon.identity.rejectIfAgentDenied(req, res, agent, "launch")) return;
    const plan = timon.chrome.planTurn(message, page, body.data.image, body.data.annotations ? timon.chrome.formatAnnotations(body.data.annotations) : null);
    if (!plan.ok) {
      res.status(plan.status).json(plan.body);
      return;
    }
    const { turnFor } = plan;
    const attached = plan.attached;
    if (body.data.mission_id) {
      const mission = timon.missions.get(timon.identity.viewerFromRequest(req), body.data.mission_id);
      if (!mission) {
        res.status(404).json(timon.kit.apiError("mission_not_found", "mission not found"));
        return;
      }
      if (mission.agent_name !== agent) {
        res.status(400).json(timon.kit.apiError("mission_agent_mismatch", "This conversation belongs to another agent."));
        return;
      }
      const turn = turnFor(mission.id, timon.missions.backendOf(mission));
      const outcome = await timon.missions.sendTurn(mission, { input: turn.input, images: turn.images }, timon.chrome.chromeOrigin(body.data.window_id), turn.shown, timon.identity.viewerFromRequest(req));
      if (outcome.status >= 300) {
        res.status(outcome.status).json(outcome.body);
        return;
      }
      timon.chrome.db.markMissionUserEngaged(mission.id);
      res.status(200).json({ mission_id: mission.id, spawned: false, page_attached: attached, pages_attached: plan.pagesAttached, page_truncated: plan.truncated });
      return;
    }
    if (!timon.identity.requestHasPermission(req, "missions:spawn")) {
      res.status(403).json(timon.kit.apiError("spawn_not_allowed", "Starting a conversation is not allowed for this account."));
      return;
    }
    const missionId = randomUUID2();
    const first = turnFor(missionId, timon.missions.backendOf({ agent_name: agent, backend_override: null }));
    try {
      await timon.missions.spawn(agent, first.input, void 0, {
        missionId,
        ownerUserId: timon.chrome.extensionGrant(req).user.id,
        origin: timon.chrome.chromeOrigin(body.data.window_id),
        presentation: first.shown.presentation,
        images: first.images,
        missionLabel: message.trim().slice(0, 200),
        explicitResume: null
      });
    } catch (err) {
      if (err instanceof timon.missions.BackendExhaustedError) {
        res.status(429).json({ error: err.message, code: "backend_exhausted", backend: err.backend });
        return;
      }
      res.status(500).json(timon.kit.apiError("conversation_start_failed", err.message, { detail: err.message }));
      return;
    }
    res.status(201).json({ mission_id: missionId, spawned: true, page_attached: attached, pages_attached: plan.pagesAttached, page_truncated: plan.truncated });
  });
  app.get("/api/chrome-extension/stream", (req, res) => {
    const query = StreamQuery.safeParse(req.query);
    if (!query.success) return invalid3(res, query.error.issues);
    req.params = { id: query.data.mission };
    timon.missions.stream(req, res);
    if (res.writableEnded || res.destroyed) return;
    const grant = timon.chrome.extensionGrant(req);
    const unsubscribe = timon.chrome.tabs.subscribe(grant.token.id, query.data.mission, (command) => {
      if (!res.writableEnded && !res.destroyed) res.write(`event: client-browser-command
data: ${JSON.stringify(command)}

`);
    });
    res.on("close", unsubscribe);
  });
  app.get("/api/chrome-extension/voice", (_req, res) => {
    res.json({ tts: synthesize !== null && timon.chrome.readsAloud() });
  });
  app.post("/api/chrome-extension/tts", async (req, res) => {
    const body = SpeechBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    if (!synthesize) {
      res.status(503).json(timon.kit.apiError("tts_unavailable", "This installation has no speech service."));
      return;
    }
    try {
      const wav = await synthesize(body.data.text.trim());
      res.status(200).type("audio/wav").set("cache-control", "private, max-age=3600").send(wav);
    } catch (err) {
      if (err instanceof timon.chrome.SynthesisError) {
        if (err.code === "unavailable") res.status(503).json(timon.kit.apiError("tts_unavailable", "The speech service did not answer."));
        else res.status(502).json(timon.kit.apiError("tts_failed", "The speech service did not answer."));
        return;
      }
      throw err;
    }
  });
  app.post("/api/chrome-extension/clips", (req, res) => {
    const body = ClipBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    if (body.data.project !== void 0 && !timon.projects.listProjects().includes(body.data.project)) {
      res.status(404).json(timon.kit.apiError("project_not_found", "project not found"));
      return;
    }
    try {
      const row = timon.chrome.addClip(timon.chrome.extensionGrant(req).user.id, body.data);
      res.status(201).json({ clip: clipView(row) });
    } catch (err) {
      if (err instanceof timon.chrome.ClipLimitError) {
        res.status(429).json(timon.kit.apiError("clips_limit", "Too many kept pages: delete some first."));
        return;
      }
      throw err;
    }
  });
  app.get("/api/chrome-extension/control", (req, res) => {
    const grant = timon.chrome.extensionGrant(req);
    res.json(timon.chrome.controlSnapshot(grant.user, timon.identity.viewerFromRequest(req)));
  });
  app.get("/api/chrome-extension/pending", (req, res) => {
    res.json({ cards: timon.chrome.pendingCards(timon.chrome.extensionGrant(req).user) });
  });
  app.post("/api/chrome-extension/pending/:id/answer", (req, res) => {
    const id = CardId.safeParse(req.params.id);
    const body = AnswerBody.safeParse(req.body ?? {});
    if (!id.success || !body.success) return invalid3(res, body.success ? void 0 : body.error.issues);
    const grant = timon.chrome.extensionGrant(req);
    const outcome = timon.chrome.answerCard(grant.user, id.data, body.data.decision === "deny" ? { decision: "deny" } : { decision: "allow", answers: body.data.answers });
    if (!outcome.ok) {
      const body2 = outcome.code === "card_gone" ? timon.kit.apiError("card_gone", outcome.message) : outcome.code === "card_app_only" ? timon.kit.apiError("card_app_only", outcome.message) : outcome.code === "answers_invalid" ? timon.kit.apiError("answers_invalid", outcome.message) : timon.kit.apiError("choice_not_offered", outcome.message);
      res.status(outcome.status).json(body2);
      return;
    }
    timon.chrome.db.insertAuditLog({ userId: grant.user.id, action: `chrome_extension.answer_${body.data.decision}`, target: `card:${id.data}`, ip: timon.chrome.auditIp(req) });
    res.json({ ok: true });
  });
  app.get("/api/chrome-extension/control/stream", (req, res) => {
    const user = timon.chrome.extensionGrant(req).user;
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" });
    res.write("event: ready\ndata: {}\n\n");
    let timer = null;
    const changed = (ev) => {
      if (timer || !timon.chrome.touchesControl(user, ev)) return;
      timer = setTimeout(() => {
        timer = null;
        if (!res.writableEnded) res.write("event: changed\ndata: {}\n\n");
      }, 250);
    };
    const stopListening = timon.events.on(changed);
    const ping = setInterval(() => {
      if (!res.writableEnded) res.write(": ping\n\n");
    }, 15e3);
    const untrackAccess = timon.chrome.trackExtensionStream(req, res);
    res.on("close", () => {
      stopListening();
      clearInterval(ping);
      if (timer) clearTimeout(timer);
      untrackAccess();
    });
  });
  app.post("/api/chrome-extension/tasks", (req, res) => {
    if (timon.identity.rejectIfDenied(req, res, "kanban:write")) return;
    if (!timon.kanban.boardOn()) {
      res.status(409).json(timon.kit.apiError("board_absent", "The Kanban plugin is off or uninstalled: no task or idea can be kept."));
      return;
    }
    const body = timon.chrome.TaskCaptureBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    const input = body.data;
    if (!timon.kanban.db.getProjectRow(input.project)) {
      res.status(404).json(timon.kit.apiError("project_not_found", "project not found"));
      return;
    }
    const viewer = timon.identity.viewerFromRequest(req);
    const description = timon.chrome.composeCaptureDescription(input);
    let created;
    let attach;
    if (input.idea_only) {
      const item = timon.kanban.scopedDb(viewer).insertProjectTodo({ text: input.title, project: input.project, notes: description || null, author: "user" });
      timon.kanban.publishTodoChanged(item);
      created = { kind: "idea", id: String(item.id), status: "idea" };
      attach = (data) => {
        timon.kanban.saveTodoAttachment(item.id, { name: "page.png", data, mime: "image/png" });
      };
    } else {
      let spec;
      try {
        spec = timon.kanban.readRoles(input.project.toLowerCase())[input.type];
      } catch {
      }
      const agent = timon.kanban.previewRoleAgent(input.project, timon.kanban.roleForTaskType(input.type), spec)?.agent;
      if (!agent) {
        res.status(409).json(timon.kit.apiError("no_agent_for_project", "No agent can take this kind of task in this project."));
        return;
      }
      const parsed = timon.kanban.parseTaskCreateBody({ title: input.title, description: description || void 0, agent_name: agent, type: input.type, project: input.project });
      if (!parsed.ok) return invalid3(res);
      const made = timon.kanban.createTaskFromBody(req, parsed.value);
      if (made.status >= 300) {
        res.status(made.status).json(made.json);
        return;
      }
      const task = made.json.task;
      created = { kind: "task", id: task.id, status: task.status };
      attach = (data) => {
        timon.kanban.saveTaskAttachment(task.id, { name: "page.png", data, mime: "image/png" });
      };
    }
    let screenshot = false;
    if (input.screenshot) {
      try {
        attach(input.screenshot);
        screenshot = true;
      } catch (err) {
        if (!(err instanceof timon.kanban.AttachmentError)) throw err;
      }
    }
    timon.chrome.db.insertAuditLog({ userId: timon.chrome.extensionGrant(req).user.id, action: "chrome_extension.task", target: `${created.kind}:${created.id}`, ip: timon.chrome.auditIp(req) });
    res.status(201).json({ ...created, title: input.title, project: input.project, type: input.idea_only ? null : input.type, screenshot, app_path: "/kanban" });
  });
  app.get("/api/chrome-extension/tasks", (req, res) => {
    const query = TaskStatusQuery.safeParse(req.query);
    if (!query.success) return invalid3(res, query.error.issues);
    const task = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(query.data.id);
    if (!task) {
      res.status(404).json(timon.kit.apiError("task_not_found", "task not found"));
      return;
    }
    res.json({ id: task.id, title: task.title, status: task.status, project: task.project ?? null, agent: task.agent_name });
  });
  app.get("/api/chrome-extension/clips", (req, res) => {
    const query = ClipsQuery.safeParse(req.query);
    if (!query.success) return invalid3(res, query.error.issues);
    const rows = timon.chrome.listClips(timon.chrome.extensionGrant(req).user.id, { query: query.data.q, project: query.data.project, limit: query.data.limit });
    res.json({ clips: rows.map(clipView) });
  });
  app.delete("/api/chrome-extension/clips/:id", (req, res) => {
    const id = ClipId.safeParse(req.params.id);
    if (!id.success) return invalid3(res, id.error.issues);
    if (!timon.chrome.deleteClip(timon.chrome.extensionGrant(req).user.id, id.data)) {
      res.status(404).json(timon.kit.apiError("clip_not_found", "clip not found"));
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/chrome-extension/tabs/presence", (req, res) => {
    const body = TabsPresenceBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    const mission = timon.missions.get(timon.identity.viewerFromRequest(req), body.data.mission_id);
    if (!mission) {
      res.status(404).json(timon.kit.apiError("mission_not_found", "mission not found"));
      return;
    }
    const tokenId = timon.chrome.extensionGrant(req).token.id;
    const siblings = timon.chrome.siblingsOf(mission.id);
    for (const t of body.data.tabs) {
      const holder = siblings.length ? timon.chrome.tabs.holderOfTab(tokenId, siblings, t.tab_id) : null;
      if (holder) {
        res.status(409).json(timon.kit.apiError("tab_locked", `This tab is held by ${holder.agent}.`, { holder: holder.agent }));
        return;
      }
    }
    timon.chrome.tabs.announce(
      tokenId,
      mission.id,
      mission.agent_name,
      body.data.tabs.map((t) => ({ tabId: t.tab_id, url: t.url, title: t.title }))
    );
    res.json({ ok: true, lent: body.data.tabs.length });
  });
  app.post("/api/chrome-extension/tabs/result", (req, res) => {
    const body = TabsResultBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    if (JSON.stringify(body.data.data ?? null).length > TAB_RESULT_MAX_BYTES) {
      res.status(413).json(timon.kit.apiError("result_too_large", "result too large"));
      return;
    }
    const accepted = timon.chrome.tabs.complete(timon.chrome.extensionGrant(req).token.id, body.data.command_id, {
      ok: body.data.ok,
      ...body.data.error ? { error: body.data.error } : {},
      ...body.data.data !== void 0 ? { data: body.data.data } : {}
    });
    if (!accepted) {
      res.status(404).json(timon.kit.apiError("command_not_found", "command not found"));
      return;
    }
    res.json({ ok: true });
  });
  function agentMission(req, res) {
    const auth = req.auth;
    if (!timon.identity.requireAuth(req, res)) return null;
    if (auth?.kind !== "api-token" || !auth.missionId) {
      res.status(403).json(timon.kit.apiError("chrome_tabs_agent_only", "Lent tabs are reached by the agent of the conversation."));
      return null;
    }
    if (!timon.chrome.latestTurnIsChrome(timon.chrome.db.listChatEvents(auth.missionId))) {
      res.status(403).json(timon.kit.apiError("chrome_turn_required", timon.chrome.lentTabRefusal()));
      return null;
    }
    return auth.missionId;
  }
  app.get("/api/chrome-tabs", (req, res) => {
    const missionId = agentMission(req, res);
    if (!missionId) return;
    res.json({ tabs: timon.chrome.tabs.listLent(missionId) });
  });
  app.post("/api/chrome-tabs/act", async (req, res) => {
    const missionId = agentMission(req, res);
    if (!missionId) return;
    const body = TabActBody.safeParse(req.body ?? {});
    if (!body.success) return invalid3(res, body.error.issues);
    if (!timon.chrome.tabs.isTabAction(body.data.action)) {
      res.status(400).json(timon.kit.apiError("action_not_allowed", "This action is not allowed on a lent tab."));
      return;
    }
    try {
      const result = await timon.chrome.tabs.dispatch(missionId, body.data.tab, body.data.action, body.data.args ?? {}, { timeoutMs: timon.chrome.tabs.COMMAND_TIMEOUT_MS });
      res.json(result);
    } catch (err) {
      if (err instanceof timon.chrome.tabs.TabLeaseError) {
        switch (err.code) {
          case "timeout":
            res.status(504).json(timon.kit.apiError("timeout", err.message));
            return;
          case "tab_unreachable":
            res.status(502).json(timon.kit.apiError("tab_unreachable", err.message));
            return;
          case "revoked":
            res.status(409).json(timon.kit.apiError("revoked", err.message));
            return;
          default:
            res.status(409).json(timon.kit.apiError("tab_not_lent", err.message));
            return;
        }
      }
      throw err;
    }
  });
}
var z4, MESSAGE_MAX2, CONVERSATIONS_MAX, extensionName, PairBody, AuthorizeBody, AgentName, MessageBody, ConversationsQuery, HISTORY_MAX, SpeechBody, StreamQuery, TaskStatusQuery, TabsPresenceBody, TabsResultBody, TabActBody, AnswerValue, CardId, AnswerBody, TAB_RESULT_MAX_BYTES, ClipUrl, ClipBody, ClipsQuery, ClipId, invalid3;
var init_routes = __esm({
  "src/routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z4 } = timon.kit);
    MESSAGE_MAX2 = 2e4;
    CONVERSATIONS_MAX = 30;
    extensionName = z4.string().trim().min(1).max(timon.chrome.EXTENSION_NAME_MAX).regex(/^[^\p{Cc}]+$/u);
    PairBody = z4.object({
      code: z4.string().min(1).max(64),
      name: extensionName.optional(),
      /** The HTTPS origin of a Timon on another computer this Chrome pairs through (the extension's own address for it). */
      remote_origin: z4.string().max(200).optional()
    }).strict();
    AuthorizeBody = z4.object({ extension_id: z4.string(), name: extensionName.optional() }).strict().refine((b) => timon.chrome.isValidExtensionId(b.extension_id), { message: "extension_id is not a Chrome extension id", path: ["extension_id"] });
    AgentName = z4.string().min(1).max(128);
    MessageBody = z4.object({
      agent: AgentName,
      /** Absent: a new conversation. */
      mission_id: z4.string().uuid().optional(),
      message: z4.string().max(MESSAGE_MAX2).refine((text2) => text2.trim() !== "", "message is empty"),
      page_context: timon.chrome.pageContextsSchema.optional(),
      /** The zone of the page the person drew (the lasso): one picture, PNG or JPEG. */
      image: timon.chrome.imageSchema.optional(),
      /** The points marked on the page ("Annotate"): comments and elements, to be fixed. */
      annotations: timon.chrome.AnnotationsSchema.optional(),
      /** The browser window of the panel the person typed in: the agent opens its tabs there. */
      window_id: z4.number().int().min(0).optional()
    }).strict();
    ConversationsQuery = z4.object({ agent: AgentName.optional(), limit: z4.coerce.number().int().min(1).max(CONVERSATIONS_MAX).optional() });
    HISTORY_MAX = 100;
    SpeechBody = z4.object({ text: z4.string().max(timon.chrome.SPEECH_MAX_CHARS).refine((text2) => text2.trim() !== "", "text is empty") }).strict();
    StreamQuery = z4.object({ mission: z4.string().uuid() });
    TaskStatusQuery = z4.object({ id: z4.string().uuid() });
    TabsPresenceBody = z4.object({
      mission_id: z4.string().uuid(),
      tabs: z4.array(z4.object({
        tab_id: z4.number().int().min(0),
        url: z4.string().max(2048),
        title: z4.string().max(300)
      }).strict()).max(10)
    }).strict();
    TabsResultBody = z4.object({
      command_id: z4.string().uuid(),
      ok: z4.boolean(),
      error: z4.string().max(200).optional(),
      data: z4.unknown().optional()
    }).strict();
    TabActBody = z4.object({
      tab: z4.string().min(1).max(64),
      action: z4.string().min(1).max(32),
      args: z4.record(z4.string(), z4.unknown()).optional()
    }).strict();
    AnswerValue = z4.union([
      z4.string().max(5e3),
      z4.array(z4.string().max(500)).max(8),
      z4.object({ choice: z4.string().max(500).optional(), choices: z4.array(z4.string().max(500)).max(8).optional(), text: z4.string().max(5e3) }).strict()
    ]);
    CardId = z4.string().min(1).max(128).regex(/^[A-Za-z0-9._:-]+$/);
    AnswerBody = z4.object({
      decision: z4.enum(["allow", "deny"]),
      answers: z4.record(z4.string().max(1e3), AnswerValue).optional()
    }).strict();
    TAB_RESULT_MAX_BYTES = 8 * 1024 * 1024;
    ClipUrl = z4.string().trim().max(timon.chrome.CLIP_URL_MAX).refine((u) => {
      try {
        return ["http:", "https:"].includes(new URL(u).protocol);
      } catch {
        return false;
      }
    }, "url must be an http(s) address");
    ClipBody = z4.object({
      title: z4.string().trim().min(1).max(timon.chrome.CLIP_TITLE_MAX),
      url: ClipUrl,
      excerpt: z4.string().max(timon.chrome.CLIP_EXCERPT_MAX).optional(),
      note: z4.string().trim().max(timon.chrome.CLIP_NOTE_MAX).optional(),
      project: z4.string().min(1).max(128).optional()
    }).strict();
    ClipsQuery = z4.object({
      q: z4.string().max(200).optional(),
      project: z4.string().min(1).max(128).optional(),
      limit: z4.coerce.number().int().min(1).max(200).optional()
    });
    ClipId = z4.string().uuid();
    invalid3 = (res, issues) => {
      res.status(400).json({ ...timon.kit.apiError("invalid_request", "invalid request"), ...issues ? { issues: issues.map((i) => `${i.path.join(".")}: ${i.message}`) } : {} });
    };
  }
});

// src/skills-routes.ts
function invalid4(res, issues) {
  res.status(400).json({ ...timon.kit.apiError("invalid_request", "invalid request"), ...issues ? { issues: issues.map((i) => `${i.path.join(".")}: ${i.message}`) } : {} });
}
function routineView(row) {
  const trigger = timon.triggers.parseTrigger(row);
  if (!trigger || trigger.source !== "schedule") return null;
  return { id: row.id, cron: trigger.config.cron, tz: trigger.config.tz ?? null, enabled: trigger.enabled, last_run_at: row.last_run_at, next_run_at: row.next_run_at };
}
function routinesOf(userId) {
  const out = /* @__PURE__ */ new Map();
  for (const row of timon.triggers.listTriggerRows({ source: "schedule", ownerId: userId })) {
    const trigger = timon.triggers.parseTrigger(row);
    const action = trigger?.actions.find((a) => a.type === "notify");
    const marked = action?.type === "notify" ? action.body?.split("\n").find((l) => l.startsWith(timon.chrome.ROUTINE_MARKER)) : void 0;
    if (marked) out.set(marked.slice(timon.chrome.ROUTINE_MARKER.length).trim(), routineView(row));
  }
  return out;
}
function createSkill(name2, build) {
  for (let n = 1; n <= ATTEMPTS; n++) {
    const id = timon.chrome.skillIdFor(name2, n === 1 ? "" : `-${n}`);
    try {
      timon.chrome.upsertSkill(id, build(id), { createOnly: true });
      return id;
    } catch (err) {
      if (!(err instanceof timon.chrome.SkillExistsError)) throw err;
    }
  }
  throw new timon.chrome.SkillExistsError(timon.chrome.skillIdFor(name2));
}
function missing(req, res, permission) {
  if (timon.identity.requestHasPermission(req, permission)) return false;
  res.status(403).json(timon.kit.apiError("permission_denied", `This account is not allowed to do that (${permission}).`, { permission }));
  return true;
}
function registerSkillsRoutes(app) {
  app.get("/api/chrome-extension/skills", (req, res) => {
    if (missing(req, res, "skills:manage")) return;
    const routines = routinesOf(timon.chrome.extensionGrant(req).user.id);
    const attached = timon.chrome.listSkillAttachments({ scope: "agent" });
    const skills = timon.chrome.listSkills().filter((s) => s.id.startsWith(timon.chrome.TAUGHT_SKILL_PREFIX)).map((s) => ({
      id: s.id,
      title: s.title,
      updated_at: s.updated_at,
      // Where a replay starts, for the tab a routine opens.
      start_url: /^Start at (https?:\/\/\S+)$/m.exec(timon.chrome.getSkill(s.id)?.content ?? "")?.[1] ?? null,
      agents: attached.filter((a) => a.skill === s.id && !a.exclude).map((a) => a.target),
      routine: routines.get(s.id) ?? null
    }));
    res.json({ skills });
  });
  app.post("/api/chrome-extension/skills", (req, res) => {
    const body = timon.chrome.TeachBody.safeParse(req.body ?? {});
    if (!body.success) return invalid4(res, body.error.issues);
    const b = body.data;
    if (missing(req, res, "skills:manage") || missing(req, res, "agents:manage")) return;
    if (b.routine && missing(req, res, "triggers:manage")) return;
    if (b.routine && !timon.triggers.triggersOn()) {
      res.status(409).json(timon.kit.apiError("triggers_absent", "The Triggers plugin is off or uninstalled: teach the journey without a routine."));
      return;
    }
    if (timon.chrome.secretStep(b.steps) >= 0) {
      res.status(422).json(timon.kit.apiError("secret_in_steps", "A typed value looks like a secret: make it a variable."));
      return;
    }
    if (!timon.agents.names().includes(b.agent)) {
      res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
      return;
    }
    if (timon.identity.rejectIfAgentDenied(req, res, b.agent, "edit")) return;
    const grant = timon.chrome.extensionGrant(req);
    let cron = null;
    if (b.routine) {
      cron = timon.chrome.cronOf(b.routine);
      const problem = timon.triggers.scheduleCadenceProblem(cron, b.routine.tz);
      if (problem) return invalid4(res, [{ code: "custom", path: ["routine"], message: problem }]);
      try {
        timon.triggers.nextScheduleAt({ cron, tz: b.routine.tz }, Date.now());
      } catch {
        return invalid4(res, [{ code: "custom", path: ["routine", "tz"], message: "unknown time zone" }]);
      }
    }
    let skill;
    try {
      skill = createSkill(b.name, (id) => timon.chrome.renderTaughtSkill(id, b));
    } catch (err) {
      if (err instanceof timon.chrome.SkillExistsError) {
        res.status(409).json(timon.kit.apiError("skill_exists", "A skill with this name already exists: rename the journey."));
        return;
      }
      throw err;
    }
    timon.chrome.putSkillAttachment({ skill, scope: "agent", target: b.agent, mode: "include", exclude: false });
    let routine = null;
    if (b.routine && cron) {
      const config = { cron, ...b.routine.tz ? { tz: b.routine.tz } : {} };
      const row = timon.triggers.insertTrigger({
        name: `Replay: ${b.name}`.slice(0, 120),
        slug: null,
        source: "schedule",
        enabled: true,
        config,
        filter: null,
        // Only a notification: the replay needs the person to lend the tab, so the routine never acts on its own.
        actions: [{ type: "notify", title: b.name.slice(0, 200), body: `${timon.chrome.ROUTINE_MARKER}${skill}`, level: "report" }],
        secret: null,
        ownerUserId: grant.user.id,
        createdBy: "user",
        creatorAgent: null,
        actingAgent: null,
        grants: ["notify"],
        nextRunAt: timon.triggers.nextScheduleAt(config, Date.now())
      });
      routine = routineView(row);
    }
    res.status(201).json({ skill: { id: skill, agent: b.agent, steps: b.steps.length, routine } });
  });
}
var z5, ATTEMPTS;
var init_skills_routes = __esm({
  "src/skills-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z5 } = timon.kit);
    ATTEMPTS = 20;
  }
});

// src/watch-routes.ts
function invalid5(res, issues) {
  res.status(400).json({ ...timon.kit.apiError("invalid_request", "invalid request"), ...issues ? { issues: issues.map((i) => `${i.path.join(".")}: ${i.message}`) } : {} });
}
function view(row, now = Date.now()) {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    mode: row.mode,
    target: row.target,
    selector: row.selector,
    condition: row.condition,
    value: row.cond_value,
    interval_min: row.interval_min,
    agent: row.agent,
    paused: row.paused === 1,
    created_at: row.created_at,
    next_check_at: row.next_check_at,
    last_check_at: row.last_check_at,
    last_excerpt: row.last_excerpt,
    last_number: row.last_number,
    last_met: row.last_met === null ? null : row.last_met === 1,
    last_error: row.last_error,
    // A browser-read watch is due when Chrome has not read it for an interval: the extension reads it next time it can.
    due: row.paused === 0 && row.next_check_at <= now,
    alert: { seq: row.alert_seq, pending: row.alert_seq > row.alert_acked, at: row.alert_at }
  };
}
function ownWatch(req, res) {
  const id = WatchId.safeParse(req.params.id);
  const row = id.success ? timon.chrome.getWatchOf(timon.chrome.extensionGrant(req).user.id, id.data) : void 0;
  if (!row) {
    res.status(404).json(timon.kit.apiError("watch_not_found", "watch not found"));
    return null;
  }
  return row;
}
function registerWatchRoutes(app) {
  app.get("/api/chrome-extension/watches", (req, res) => {
    res.json({ watches: timon.chrome.listWatches(timon.chrome.extensionGrant(req).user.id).map((row) => view(row)) });
  });
  app.post("/api/chrome-extension/watches", async (req, res) => {
    const body = CreateBody.safeParse(req.body ?? {});
    if (!body.success) return invalid5(res, body.error.issues);
    const b = body.data;
    const grant = timon.chrome.extensionGrant(req);
    if (b.agent) {
      if (!timon.agents.names().includes(b.agent)) {
        res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
        return;
      }
      if (!timon.identity.requestHasPermission(req, "missions:spawn")) {
        res.status(403).json(timon.kit.apiError("spawn_not_allowed", "Starting a conversation is not allowed for this account."));
        return;
      }
    }
    let first = b.reading ? { ok: true, text: b.reading.text } : null;
    if (b.mode === "daemon") {
      const read = await timon.chrome.readDaemon({ url: b.url, target: b.target, selector: b.selector ?? null });
      if (!read.ok) {
        res.status(422).json({ ...timon.kit.apiError("watch_unreadable", "this page cannot be read by Timon"), reason: read.error });
        return;
      }
      first = read;
    }
    let row;
    try {
      row = timon.chrome.insertWatch({
        userId: grant.user.id,
        name: b.name,
        url: b.url,
        mode: b.mode,
        target: b.target,
        selector: b.selector ?? null,
        condition: b.condition,
        condValue: b.value ?? null,
        intervalMin: b.interval_min,
        agent: b.agent ?? null
      });
    } catch (err) {
      if (err instanceof timon.chrome.WatchLimitError) {
        res.status(429).json(timon.kit.apiError("watches_limit", "Too many watches: delete one first."));
        return;
      }
      throw err;
    }
    if (first) await timon.chrome.settle(row, first);
    res.status(201).json({ watch: view(timon.chrome.getWatchOf(grant.user.id, row.id) ?? row) });
  });
  app.patch("/api/chrome-extension/watches/:id", (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    const body = PatchBody.safeParse(req.body ?? {});
    if (!body.success) return invalid5(res, body.error.issues);
    timon.chrome.setPaused(row.id, body.data.paused);
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)) });
  });
  app.delete("/api/chrome-extension/watches/:id", (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    timon.chrome.deleteWatch(row.id);
    res.json({ ok: true });
  });
  app.post("/api/chrome-extension/watches/:id/check", async (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    if (row.mode !== "daemon") {
      res.status(409).json(timon.kit.apiError("watch_browser_mode", "This watch is read by your own Chrome."));
      return;
    }
    if (!timon.chrome.claimWatch(row.id, Date.now())) {
      res.json({ watch: view(row) });
      return;
    }
    await timon.chrome.settle(row, await timon.chrome.readDaemon(row));
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)) });
  });
  app.get("/api/chrome-extension/watches/:id/history", (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    res.json({
      readings: timon.chrome.listReadings(row.id).map((r) => ({ at: r.at, excerpt: r.excerpt, number: r.number, triggered: r.triggered === 1, error: r.error }))
    });
  });
  app.post("/api/chrome-extension/watches/:id/reading", async (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    if (row.mode !== "browser") {
      res.status(409).json(timon.kit.apiError("watch_browser_mode", "This watch is read by Timon, not by your Chrome."));
      return;
    }
    const body = ReadingBody.safeParse(req.body ?? {});
    if (!body.success) return invalid5(res, body.error.issues);
    await timon.chrome.settle(row, "text" in body.data ? { ok: true, text: body.data.text } : { ok: false, error: body.data.error });
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)) });
  });
  app.post("/api/chrome-extension/watches/:id/ack", (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    const body = AckBody.safeParse(req.body ?? {});
    if (!body.success) return invalid5(res, body.error.issues);
    timon.chrome.ackAlert(row.id, body.data.seq);
    res.json({ ok: true });
  });
}
var z6, intervals, publicUrl, CreateBody, PatchBody, ReadingBody, AckBody, WatchId;
var init_watch_routes = __esm({
  "src/watch-routes.ts"() {
    "use strict";
    init_timon();
    ({ z: z6 } = timon.kit);
    intervals = timon.chrome.WATCH_INTERVALS;
    publicUrl = z6.string().max(2048).refine((value) => {
      try {
        const url = new URL(value);
        return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password && !!url.hostname;
      } catch {
        return false;
      }
    }, "an http(s) address without credentials");
    CreateBody = z6.object({
      name: z6.string().trim().min(1).max(120),
      url: publicUrl,
      mode: z6.enum(timon.chrome.WATCH_MODES),
      target: z6.enum(timon.chrome.WATCH_TARGETS),
      selector: z6.string().trim().min(1).max(timon.chrome.SELECTOR_MAX).optional(),
      condition: z6.enum(timon.chrome.WATCH_CONDITIONS),
      value: z6.string().trim().min(1).max(200).optional(),
      interval_min: z6.number().int().refine((n) => intervals.includes(n), "one of the offered frequencies"),
      /** `null` or absent: a notification only. */
      agent: z6.string().min(1).max(128).nullable().optional(),
      /** What the person's Chrome already read, for a browser-read watch: the baseline. */
      reading: z6.object({ text: z6.string().max(timon.chrome.TEXT_MAX) }).strict().optional()
    }).strict().superRefine((b, ctx) => {
      const need = (ok, path, message) => {
        if (!ok) ctx.addIssue({ code: "custom", path: [path], message });
      };
      need(b.target === "page" || !!b.selector, "selector", "an element or a price needs a selector");
      need(!b.selector || timon.chrome.parseSelector(b.selector) !== null, "selector", "this selector is not supported");
      need(b.condition === "change" || !!b.value, "value", "this condition needs a value");
      need(b.condition !== "below" || b.target !== "page" && Number.isFinite(Number((b.value ?? "").replace(",", "."))), "condition", "below needs a price or an element, and a number");
      need(b.mode === "browser" || b.reading === void 0, "reading", "only a browser-read watch carries a reading");
    });
    PatchBody = z6.object({ paused: z6.boolean() }).strict();
    ReadingBody = z6.union([
      z6.object({ text: z6.string().max(timon.chrome.TEXT_MAX) }).strict(),
      z6.object({ error: z6.enum(["element_not_found", "login_required", "fetch_failed", "not_html"]) }).strict()
    ]);
    AckBody = z6.object({ seq: z6.number().int().min(0) }).strict();
    WatchId = z6.string().uuid();
  }
});

// src/start.ts
var start_exports = {};
__export(start_exports, {
  start: () => start
});
function start(ctx) {
  registerChromeExtensionRoutes(timon.http.router(), { synthesize: timon.chrome.synthesizer() });
  registerGroupRoutes(timon.http.router());
  registerWatchRoutes(timon.http.router());
  registerSkillsRoutes(timon.http.router());
  registerAutonomousRoutes(timon.http.router());
  registerPairingRoutes(timon.http.router());
  timon.events.on(timon.chrome.tabs.onConversationEvent);
  ctx.effect(() => {
    const timer = setInterval(() => {
      timon.chrome.tickWatches().catch((err) => console.warn("[chrome-watch] tick failed:", err.message));
    }, WATCH_TICK_MS);
    timer.unref();
    return () => {
      clearInterval(timer);
    };
  });
}
var WATCH_TICK_MS;
var init_start = __esm({
  "src/start.ts"() {
    "use strict";
    init_autonomous_routes();
    init_group_routes();
    init_pairing_routes();
    init_routes();
    init_skills_routes();
    init_timon();
    init_watch_routes();
    WATCH_TICK_MS = 6e4;
  }
});

// src/index.ts
init_timon();
async function apply(ctx) {
  useTimon(ctx.timon);
  const { start: start2 } = await Promise.resolve().then(() => (init_start(), start_exports));
  start2(ctx);
}
export {
  apply
};
