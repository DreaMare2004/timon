// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/preference.ts
var TELEMETRY_ENV = "TIMON_TELEMETRY";
var YES = /* @__PURE__ */ new Set(["1", "true", "on", "yes"]);
var NO = /* @__PURE__ */ new Set(["0", "false", "off", "no"]);
function parseToggle(raw) {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw === 1 ? true : raw === 0 ? false : null;
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase();
  if (YES.has(value)) return true;
  if (NO.has(value)) return false;
  return null;
}
function decide(raw, source) {
  const parsed = parseToggle(raw);
  return parsed === null ? { enabled: false, source, malformed: true } : { enabled: parsed, source, malformed: false };
}
function resolvePreference(sources = {}) {
  const env = sources.env ?? process.env;
  const fromEnv = env[TELEMETRY_ENV];
  if (fromEnv !== void 0 && fromEnv !== "") return decide(fromEnv, "env");
  let fromConfig;
  try {
    fromConfig = (sources.configValue ?? timon.telemetry.configuredPreference)();
  } catch {
    return { enabled: false, source: "config", malformed: true };
  }
  if (fromConfig !== void 0) return decide(fromConfig, "config");
  let stored;
  try {
    stored = (sources.stored ?? timon.telemetry.storedPreference)();
  } catch {
    return { enabled: false, source: "settings", malformed: true };
  }
  if (stored !== null) return decide(stored, "settings");
  return { enabled: true, source: "default", malformed: false };
}
function preferenceEditable(pref) {
  return pref.source === "settings" || pref.source === "default";
}
function writePreference(enabled) {
  timon.telemetry.storePreference(enabled);
}

// src/runtime.ts
import { cpus, totalmem } from "node:os";

// src/features.ts
var FEATURE_ROUTES = {
  "POST /api/agents": "agent.create",
  "DELETE /api/agents/:name": "agent.delete",
  "POST /api/agents/:name/rename": "agent.rename",
  "PATCH /api/agents/:name/config": "agent.configure",
  "POST /api/projects": "project.create",
  "POST /api/projects/demo": "project.demo_create",
  "DELETE /api/projects/:slug": "project.delete",
  "POST /api/routines": "routine.create",
  "DELETE /api/routines/:id": "routine.delete",
  "POST /api/workflows": "workflow.create",
  "POST /api/workflows/:id/publish": "workflow.publish",
  "POST /api/workflows/:id/run": "workflow.run",
  "DELETE /api/workflows/:id": "workflow.delete",
  "POST /api/triggers": "trigger.create",
  "POST /api/pipelines": "pipeline.create",
  "POST /api/pipelines/:id/run": "pipeline.run",
  "POST /api/skills": "skill.create",
  "POST /api/skills/:id/import": "skill.import",
  "POST /api/mcp": "mcp_server.add",
  "DELETE /api/mcp/:id": "mcp_server.remove",
  "POST /api/secrets": "secret.create",
  "POST /api/memory/rules": "memory_rule.create",
  // No core route answers `POST /api/users`, `/api/invitations` or
  // `/api/groups` any more: the account provider plugin serves them under its
  // own paths. The keys stay because `feature` is a closed list of the event
  // contract, which past events and the dashboards are keyed on; the account
  // limit is reported from the provider's refusal (bus `account_limit_reached`).
  "POST /api/users": "account.create",
  "POST /api/invitations": "account.invite",
  "POST /api/teams": "team.create",
  "POST /api/groups": "group.create",
  "POST /api/islands/arrangements": "islands.save",
  "POST /api/license/activate": "license.activate",
  "PUT /api/license": "license.activate",
  "POST /api/license/deactivate": "license.deactivate",
  "POST /api/backup/enable": "backup.enable",
  "POST /api/dreams/run": "dreams.run",
  "POST /api/missions/:id/fork": "mission.fork",
  "POST /api/missions/:id/interrupt": "mission.interrupt",
  "POST /api/missions/:id/voice-transcript": "voice.transcript"
};
var FEATURES = [...new Set(Object.values(FEATURE_ROUTES))];
function featureOf(method, template) {
  if (!template) return null;
  const key = `${method.toUpperCase()} ${template}`;
  return Object.hasOwn(FEATURE_ROUTES, key) ? FEATURE_ROUTES[key] : null;
}
var API_AREAS = [
  "admin",
  "agent-look",
  "agent-roles",
  "agent-trash",
  "agents",
  "app",
  "appearance",
  "audit-log",
  "auth",
  "backends",
  "backup",
  "bots",
  "browser",
  "call",
  "capabilities",
  "chat",
  "chrome-agent",
  "chrome-extension",
  "chrome-tabs",
  "company",
  "computer",
  "devices",
  "docker",
  "doctor",
  "dreams",
  "elicitations",
  "events",
  "files",
  "forge",
  "git",
  "git-remote",
  "global-instructions",
  "google",
  "gpt-live",
  "graph",
  "grepai",
  "groups",
  "health",
  "host",
  "human",
  "integrations",
  "invitations",
  "islands",
  "kanban",
  "layout",
  "license",
  "machines",
  "marketplace",
  "mcp",
  "mcp-apps",
  "memory",
  "messages",
  "mission-titles",
  "missions",
  "native-browser",
  "nav",
  "navigate",
  "notifications",
  "onboarding",
  "orchestrator",
  "partners",
  "permissions",
  "pipelines",
  "plugin-connections",
  "plugins",
  "prefs",
  "project-todo",
  "projects",
  "push",
  "remote-access",
  "roles",
  "routines",
  "secrets",
  "series",
  "settings",
  "setup",
  "skill-attachments",
  "skill-weights",
  "skills",
  "standalone-apps",
  "stats",
  "stop",
  "stream",
  "subagents",
  "tasks",
  "teams",
  "telemetry",
  "terminal",
  "todo-outcomes",
  "trace",
  "triggers",
  "ui-documents",
  "update",
  "updates",
  "uploads",
  "usage",
  "users",
  "vault",
  "video-factory",
  "webui-access",
  "widgets",
  "workflows",
  "workspaces",
  "other"
];
function apiAreaOf(template) {
  const match = template ? /^\/api\/([a-z][a-z0-9-]*)/.exec(template) : null;
  if (!match) return null;
  return API_AREAS.includes(match[1]) ? match[1] : "other";
}
var ACTORS = ["person", "agent", "cli", "other"];
var PRODUCT_ERROR_CODES = [
  "user_limit",
  "single_superadmin_required",
  "free_account_restricted",
  "plugin_composition_fixed",
  "license_required",
  "free_incompatible",
  "local_free",
  "transfer_pending",
  "client_upgrade_required"
];
var SERVER_CAUSES = [
  "upstream_rate_limited",
  "upstream_unauthorized",
  "upstream_error",
  "timeout",
  "network",
  "db_locked",
  "disk_full",
  "permission_denied",
  "cli_missing",
  "not_signed_in"
];
var FAILURE_CODES = [
  "none",
  ...PRODUCT_ERROR_CODES,
  "invalid",
  "unauthenticated",
  "forbidden",
  "not_found",
  "conflict",
  "too_large",
  "rate_limited",
  ...SERVER_CAUSES,
  "server_error",
  "other"
];
function failureCodeOf(status, errorCode) {
  if (status < 400) return "none";
  if (errorCode && PRODUCT_ERROR_CODES.includes(errorCode)) return errorCode;
  if (status >= 500) return "server_error";
  switch (status) {
    case 400:
    case 422:
      return "invalid";
    case 401:
      return "unauthenticated";
    case 403:
      return "forbidden";
    case 404:
      return "not_found";
    case 409:
      return "conflict";
    case 413:
      return "too_large";
    case 429:
      return "rate_limited";
    default:
      return "other";
  }
}
var CAUSE_PATTERNS = [
  ["db_locked", /SQLITE_BUSY|SQLITE_LOCKED|database is locked/i],
  ["disk_full", /ENOSPC|no space left/i],
  ["permission_denied", /EACCES|EPERM|permission denied|operation not permitted/i],
  ["cli_missing", /spawn \S+ ENOENT|command not found|not found in PATH|binary not found|is not installed/i],
  ["not_signed_in", /not signed in|signed out|session (?:expired|rejected)|\/login\b/i],
  ["timeout", /ETIMEDOUT|ESOCKETTIMEDOUT|TimeoutError|AbortError|timed? ?out\b/i],
  ["network", /ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|fetch failed|socket hang up/i]
];
var UPSTREAM_STATUS = /(?:^|[\s(:\/])([45]\d{2})(?=$|[\s),;:.])/;
function causeOf(status, errorCode, errorText, systemCode) {
  const coded = failureCodeOf(status, errorCode);
  if (status < 500 || coded !== "server_error") return { cause: coded };
  const text = `${systemCode ?? ""} ${errorText ?? ""}`;
  for (const [cause, pattern] of CAUSE_PATTERNS) if (pattern.test(text)) return { cause };
  const upstream = UPSTREAM_STATUS.exec(errorText ?? "");
  if (upstream) {
    const code = Number(upstream[1]);
    const cause = code === 429 ? "upstream_rate_limited" : code === 401 || code === 403 ? "upstream_unauthorized" : "upstream_error";
    return { cause, upstreamStatus: code };
  }
  return { cause: "server_error" };
}
var PAGE_SECTIONS = [
  "home",
  "activate",
  "activity",
  "agents",
  "agents-grid",
  "apps",
  "bots",
  "brain",
  "capabilities",
  "chat",
  "confirm-email",
  "dashboard",
  "dreams",
  "edit",
  "events",
  "groups",
  "invite",
  "islands",
  "kanban",
  "license",
  "login",
  "mcp",
  "memory",
  "messages",
  "missions",
  "multichat",
  "notifications",
  "oauth",
  "onboarding",
  "pipelines",
  "plugins",
  "profile",
  "projects",
  "remote",
  "roles",
  "secrets",
  "settings",
  "setup",
  "skills",
  "standalone",
  "terminal",
  "trace",
  "users",
  "verify-email",
  "workflows",
  "plugin"
];
function pageSectionOf(path) {
  const first = /^\/([a-z][a-z0-9-]*)?/.exec(path)?.[1];
  if (first === void 0) return /^\/(?:[?#]|$)/.test(path) ? "home" : "plugin";
  return PAGE_SECTIONS.includes(first) && first !== "home" && first !== "plugin" ? first : "plugin";
}
var ENTRY_POINTS = ["license_page", "users", "settings", "banner", "other"];
var UPGRADE_ACTIONS = ["plans_viewed", "buy_opened", "account_limit_reached"];
var INSTALL_AGES = ["0", "1", "2-7", "8-30", "31-90", "gt90"];
function installAgeOf(firstDay, today) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(firstDay)) / 864e5));
  if (!Number.isFinite(days) || days === 0) return "0";
  if (days === 1) return "1";
  if (days <= 7) return "2-7";
  if (days <= 30) return "8-30";
  if (days <= 90) return "31-90";
  return "gt90";
}
function installAgeDaysOf(createdAt, at) {
  const day = (ms) => Math.floor(ms / 864e5);
  return Math.max(0, day(at) - day(createdAt));
}
var PREVIOUS_EXITS = ["first", "clean", "error", "unknown"];
var WAIT_BUCKETS = ["lt10s", "10s-1m", "1-10m", "10-60m", "gt1h"];
function waitBucketOf(ms) {
  if (ms < 1e4) return "lt10s";
  if (ms < 6e4) return "10s-1m";
  if (ms < 6e5) return "1-10m";
  if (ms < 36e5) return "10-60m";
  return "gt1h";
}
var DURATION_BUCKETS = ["lt1m", "1-10m", "10-60m", "1-6h", "6-24h", "gt24h"];
function durationBucketOf(ms) {
  if (ms < 6e4) return "lt1m";
  if (ms < 6e5) return "1-10m";
  if (ms < 36e5) return "10-60m";
  if (ms < 6 * 36e5) return "1-6h";
  if (ms < 24 * 36e5) return "6-24h";
  return "gt24h";
}
var LOAD_BUCKETS = ["lt1s", "1-3s", "3-10s", "gt10s"];
var MILESTONES = [
  "first_agent_created",
  "first_project",
  "first_turn_completed",
  "first_routine",
  "first_workflow",
  "first_task_done"
];
var FEATURE_MILESTONES = {
  "agent.create": "first_agent_created",
  "project.create": "first_project",
  "routine.create": "first_routine",
  "workflow.create": "first_workflow"
};
var INTERNAL_CHANNELS = /* @__PURE__ */ new Set([
  "agent",
  "wake",
  "routine",
  "task",
  "dispatcher",
  "kanban",
  "recovery",
  "workflow",
  "trigger",
  "webhook",
  "system",
  "librarian",
  "setup"
]);
function messageChannelOf(sourceChannel) {
  if (sourceChannel === null || sourceChannel === "chat" || sourceChannel === "fork") return "app";
  if (INTERNAL_CHANNELS.has(sourceChannel) || sourceChannel.startsWith("plugin:")) return null;
  return "external";
}
var RAM_CLASSES = ["lt8", "8-16", "16-32", "32-64", "gte64"];
var CPU_CLASSES = ["1-2", "3-4", "5-8", "9-16", "gt16"];
function ramClassOf(bytes) {
  const gib = bytes / 1024 ** 3;
  if (gib < 7) return "lt8";
  if (gib < 15) return "8-16";
  if (gib < 31) return "16-32";
  if (gib < 62) return "32-64";
  return "gte64";
}
function cpuClassOf(cores) {
  if (cores <= 2) return "1-2";
  if (cores <= 4) return "3-4";
  if (cores <= 8) return "5-8";
  if (cores <= 16) return "9-16";
  return "gt16";
}

// src/events.ts
var EVENT_SCHEMA_VERSION = 7;
var ANONYMOUS_EVENTS = /* @__PURE__ */ new Set(["plugin_installed", "plugin_uninstalled"]);
var CATALOG_PLUGIN_ID = /^[a-z0-9-]{3,40}$/;
var knownBackends = null;
function isProductBackend(id) {
  if (!knownBackends) {
    try {
      knownBackends = new Set(timon.telemetry.builtinProviderIds());
    } catch {
      return false;
    }
  }
  return knownBackends.has(id);
}
var BACKEND_ID = /^[a-z][a-z0-9-]{0,31}$/;
var ORIGINS = ["user", "task", "routine", "trigger", "agent", "workflow", "plugin", "system", "other"];
var NATIVE_TOOLS = [
  // Claude Code
  "Agent",
  "Bash",
  "BashOutput",
  "Edit",
  "ExitPlanMode",
  "Glob",
  "Grep",
  "KillShell",
  "LS",
  "MultiEdit",
  "NotebookEdit",
  "Read",
  "Skill",
  "Task",
  "TodoWrite",
  "ToolSearch",
  "WebFetch",
  "WebSearch",
  "Write",
  // Codex and the ACP family
  "apply_patch",
  "exec_command",
  "list_dir",
  "read_file",
  "shell",
  "update_plan",
  "view_image",
  "web_search",
  "write_stdin"
];
var NATIVE_TOOL_SET = new Set(NATIVE_TOOLS);
var TIMON_MCP_SERVERS = /* @__PURE__ */ new Set(["timon", "timon_ask", "timon-browser"]);
var MCP_TOOL = /^mcp__([a-z_-]{1,32})__([a-z][a-z0-9_]{1,48})$/;
var TASK_TYPES = ["code", "review", "merge", "research", "doc", "chore", "other"];
var TASK_PIPELINES = ["full", "code-self", "code-group", "none", "other"];
var TASK_STATUSES = ["todo", "pending", "in_progress", "done", "blocked", "failed", "cancelled", "other"];
var LICENSE_REASONS = [
  "none",
  "missing",
  "invalid",
  "expired",
  "revoked",
  "deactivated",
  "build_expired",
  "beta_ended",
  "other"
];
var MISSION_END_REASONS = ["none", "rate_limit", "killed", "timeout", "crash", "other"];
var BROWSER_KINDS = ["recording", "annotation"];
var SEMVER = /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9A-Za-z.]{1,24})?$/;
var MODEL_SLUG = /^[a-z0-9][a-z0-9._:-]{0,63}$/i;
var PLUGIN_ID = /^@?[a-z0-9][a-z0-9._/-]{0,63}$/;
var SAFE_STRING = /^[A-Za-z0-9._:@/-]{1,64}$/;
function buildSchemas() {
  const { z } = timon.kit;
  const {
    ONBOARDING_ACCOUNT_VIA,
    ONBOARDING_CODE_FAILURES,
    ONBOARDING_LLM_CHOICES,
    ONBOARDING_LLM_CONNECTIONS,
    ONBOARDING_LLM_FAILURES,
    ONBOARDING_SCREEN_ACTIONS,
    ONBOARDING_SCREENS,
    ONBOARDING_STEP_ACTIONS,
    ONBOARDING_STEPS,
    USAGE_KINDS
  } = timon.telemetry.onboarding;
  const count = z.number().int().min(0).max(1e12);
  const version = z.string().regex(SEMVER);
  const model = z.string().regex(MODEL_SLUG);
  const pluginRef = z.string().regex(PLUGIN_ID);
  const backend = z.string().regex(BACKEND_ID);
  const origin = z.enum(ORIGINS);
  const usageKind = z.enum(USAGE_KINDS);
  const globals = z.object({
    surface: z.enum(["daemon", "desktop", "web"]),
    app_version: version,
    platform: z.enum(["linux", "darwin", "win32", "other"]),
    arch: z.enum(["x64", "arm64", "ia32", "arm", "other"]),
    event_schema_version: z.literal(EVENT_SCHEMA_VERSION),
    license_tier: z.string().regex(/^[a-z][a-z0-9_-]{0,31}$/),
    /** `package`: the installed app; `source`: a daemon run from a checkout of the public code. */
    build: z.enum(["package", "source"]),
    /** Rank of the account behind the event (1 = the first one created), never its id. */
    account_slot: z.number().int().min(1).max(1e4).optional(),
    /** Days since this installation's first event, as a cohort. */
    install_age: z.enum(INSTALL_AGES).optional()
  }).strict();
  const events = {
    app_started: z.object({
      mode: z.enum(["host", "docker"]),
      daemon_mode: z.enum(["embedded", "service", "process"]),
      edition: z.enum(["expert", "lite"]),
      /** How the previous run ended: `error` = non-zero exit, `unknown` = no exit recorded (killed, power loss). */
      previous_exit: z.enum(PREVIOUS_EXITS).optional(),
      boot_ms: z.number().int().min(0).max(36e5).optional()
    }).strict(),
    app_updated: z.object({ from_version: version, to_version: version }).strict(),
    desktop_app_opened: z.object({ desktop_version: version.optional() }).strict(),
    onboarding_step: z.object({
      step: z.enum(ONBOARDING_STEPS),
      action: z.enum(ONBOARDING_STEP_ACTIONS),
      usage_kind: usageKind.optional(),
      /** v6, `code_sent`: a resend rather than the first code. */
      resend: z.boolean().optional(),
      /** v6, `code_failed`: the error code the route answered. */
      reason: z.enum(ONBOARDING_CODE_FAILURES).optional(),
      /** v6, `account / completed`: confirmed by code, made from the terminal, or with no code asked. */
      via: z.enum(ONBOARDING_ACCOUNT_VIA).optional()
    }).strict(),
    /**
     * v6: a screen of the web app's onboarding shown or left. On "Choose your
     * LLM", how the person went on: the choice, the first product backend found
     * ready, and whether one was. Never a key, a URL or a path.
     */
    onboarding_screen: z.object({
      screen: z.enum(ONBOARDING_SCREENS),
      action: z.enum(ONBOARDING_SCREEN_ACTIONS),
      llm_choice: z.enum(ONBOARDING_LLM_CHOICES).optional(),
      backend: backend.optional(),
      connection: z.enum(ONBOARDING_LLM_CONNECTIONS).optional(),
      failure_code: z.enum(ONBOARDING_LLM_FAILURES).optional()
    }).strict(),
    /** An account answered, or changed, who it uses Timon for. The agency offer's address never comes here. */
    usage_kind_set: z.object({ usage_kind: usageKind }).strict(),
    mission_spawned: z.object({ backend, model, origin, child: z.boolean() }).strict(),
    mission_ended: z.object({
      origin,
      status: z.enum(["completed", "failed", "terminated"]),
      reason: z.enum(MISSION_END_REASONS)
    }).strict(),
    turn_started: z.object({ backend, model, origin, channel: z.enum(["app", "external"]).optional() }).strict(),
    turn_completed: z.object({
      backend,
      model,
      origin,
      status: z.enum(["completed", "failed", "cancelled", "interrupted"]),
      duration_ms: z.number().int().min(0).max(30 * 24 * 36e5),
      /** Whole UTC days from the identity's creation to this turn; absent when the creation is unknown. */
      install_age_days: z.number().int().min(0).max(36500).optional()
    }).strict(),
    token_usage: z.object({
      backend,
      model,
      origin,
      input_tokens: count.optional(),
      output_tokens: count.optional(),
      cache_read_tokens: count.optional(),
      reasoning_tokens: count.optional()
    }).strict(),
    tool_used: z.object({ backend, tool: z.string().regex(/^(?:[A-Za-z][A-Za-z0-9_]{0,40}|mcp__[a-z_-]{1,32}__[a-z][a-z0-9_]{1,48}|other)$/), count: z.number().int().min(1).max(1e4) }).strict(),
    task_action: z.object({
      action: z.enum(["created", "status_changed", "deleted"]),
      type: z.enum(TASK_TYPES),
      pipeline: z.enum(TASK_PIPELINES),
      status: z.enum(TASK_STATUSES)
    }).strict(),
    plugin_action: z.object({
      action: z.enum(["install", "remove", "enable", "disable"]),
      plugin: pluginRef,
      source: z.enum(["bundled", "builtin", "third_party"])
    }).strict(),
    /**
     * v7: a plugin the marketplace signed appeared in, or left, the gallery.
     * Its id and version are public (the signed catalog index lists them);
     * a package installed from a file or a folder never reaches these events.
     */
    plugin_installed: z.object({ id: z.string().regex(CATALOG_PLUGIN_ID), version }).strict(),
    plugin_uninstalled: z.object({ id: z.string().regex(CATALOG_PLUGIN_ID), version }).strict(),
    license_action: z.object({
      action: z.enum(["activated", "expired", "refreshed"]),
      reason: z.enum(LICENSE_REASONS)
    }).strict(),
    browser_action: z.object({
      kind: z.enum(BROWSER_KINDS),
      action: z.string().regex(/^[a-z][a-z_]{0,31}$/)
    }).strict(),
    app_opened: z.object({ setup_completed: z.boolean(), load: z.enum(LOAD_BUCKETS).optional() }).strict(),
    ui_error: z.object({ section: z.enum(PAGE_SECTIONS) }).strict(),
    quota_reached: z.object({
      backend,
      window: z.enum(["five_hour", "seven_day", "other"]),
      kind: z.enum(["rate_limit", "exhausted"])
    }).strict(),
    /**
     * An actor moved to its fallback backend. Both sides are product backends or
     * `other`; the same value twice is a move to another account of that provider.
     */
    fallback_used: z.object({ from_backend: backend, to_backend: backend }).strict(),
    user_prompt_answered: z.object({
      kind: z.enum(["question", "kanban_plan", "permission"]),
      decision: z.enum(["allow", "deny", "paste", "expired"]),
      resolved_by: z.enum(["user", "system", "other"]),
      wait: z.enum(WAIT_BUCKETS),
      tool: z.string().regex(/^(?:[A-Za-z][A-Za-z0-9_]{0,40}|mcp__[a-z_-]{1,32}__[a-z][a-z0-9_]{1,48}|other)$/).optional()
    }).strict(),
    task_completed: z.object({
      type: z.enum(TASK_TYPES),
      pipeline: z.enum(TASK_PIPELINES),
      duration: z.enum(DURATION_BUCKETS),
      verdict: z.enum(["pass", "changes_requested", "unknown", "none"]),
      merged: z.boolean()
    }).strict(),
    milestone_reached: z.object({ milestone: z.enum(MILESTONES) }).strict(),
    page_viewed: z.object({ section: z.enum(PAGE_SECTIONS) }).strict(),
    /**
     * OpenPanel's own page view, sent beside each `page_viewed`: its overview
     * counts pages and sessions from this name and its `__path`. The path is the
     * section and nothing else, never the page's real address.
     */
    screen_view: z.object({ section: z.enum(PAGE_SECTIONS), __path: z.string().max(64) }).strict().refine((v) => v.__path === `/${v.section}`, { message: "__path is the section" }),
    feature_used: z.object({
      feature: z.enum(FEATURES),
      actor: z.enum(ACTORS),
      result: z.enum(["success", "failure"]),
      failure_code: z.enum(FAILURE_CODES)
    }).strict(),
    operation_failed: z.object({
      area: z.enum(API_AREAS),
      feature: z.enum([...FEATURES, "other"]),
      cause_code: z.enum(FAILURE_CODES),
      /** The HTTP status an external service answered, when the error carried one. */
      upstream_status: z.number().int().min(400).max(599).optional()
    }).strict(),
    installation_snapshot: z.object({
      agents: count.optional(),
      projects: count.optional(),
      routines: count.optional(),
      routines_enabled: count.optional(),
      workflows: count.optional(),
      mcp_servers: count.optional(),
      skills: count.optional(),
      accounts: count.optional(),
      teams: count.optional(),
      bundled_plugins_active: count.optional(),
      third_party_plugins: count.optional(),
      backends: z.array(backend).max(32).optional(),
      ram_class: z.enum(RAM_CLASSES),
      cpu_class: z.enum(CPU_CLASSES),
      usage_kind: usageKind.optional()
    }).strict(),
    upgrade_action: z.object({
      action: z.enum(UPGRADE_ACTIONS),
      entry_point: z.enum(ENTRY_POINTS)
    }).strict(),
    telemetry_preference_changed: z.object({
      enabled: z.boolean(),
      source: z.enum(["settings", "config"])
    }).strict()
  };
  return { events, globals };
}
var built = null;
var schemas = () => built ??= buildSchemas();
var eventSchemas = () => schemas().events;
function stringsAreSafe(value) {
  return Object.values(value).every((v) => (Array.isArray(v) ? v : [v]).every((item) => typeof item !== "string" || SAFE_STRING.test(item)));
}
function validateEvent(name, props) {
  const catalogue = eventSchemas();
  if (!Object.hasOwn(catalogue, name)) return null;
  const parsed = catalogue[name].safeParse(props);
  if (!parsed.success) return null;
  const data = parsed.data;
  return stringsAreSafe(data) ? data : null;
}
function validateGlobals(props) {
  const parsed = schemas().globals.safeParse(props);
  if (!parsed.success) return null;
  return stringsAreSafe(parsed.data) ? parsed.data : null;
}
function backendValue(id) {
  const base = timon.telemetry.baseBackendId(id);
  return base && BACKEND_ID.test(base) && isProductBackend(base) ? base : "other";
}
function modelValue(backendId, slug, isCatalogModel) {
  if (!slug) return "default";
  if (backendValue(backendId) === "other" || !MODEL_SLUG.test(slug)) return "other";
  try {
    return isCatalogModel(timon.telemetry.baseBackendId(backendId), slug) ? slug : "other";
  } catch {
    return "other";
  }
}
function toolValue(name) {
  if (typeof name !== "string") return "other";
  if (NATIVE_TOOL_SET.has(name)) return name;
  const mcp = MCP_TOOL.exec(name);
  if (mcp && TIMON_MCP_SERVERS.has(mcp[1])) return name;
  return "other";
}
function originValue(row) {
  const channel = row.source_channel;
  if (row.routine_id || channel === "routine") return "routine";
  if (channel === "trigger" || channel === "webhook") return "trigger";
  if (row.workflow_run_id || channel === "workflow") return "workflow";
  if (row.task_id || channel === "dispatcher" || channel === "kanban" || channel === "recovery") return "task";
  if (channel === "agent" || channel === "wake" || row.parent_mission_id) return "agent";
  if (channel === null || channel === "chat" || channel === "fork") return "user";
  if (channel.startsWith("plugin:")) return "plugin";
  if (channel === "system" || channel === "librarian" || channel === "setup") return "system";
  return "other";
}
function closed(list, value) {
  const v = typeof value === "string" ? value.toLowerCase() : "";
  return list.includes(v) ? v : "other";
}
var taskTypeValue = (v) => closed(TASK_TYPES, v);
var taskPipelineValue = (v) => v === null || v === void 0 ? "none" : closed(TASK_PIPELINES, v);
var taskStatusValue = (v) => closed(TASK_STATUSES, v);
function licenseReasonValue(reason) {
  if (reason === null) return "none";
  if (reason.startsWith("invalid")) return "invalid";
  return LICENSE_REASONS.includes(reason) ? reason : "other";
}
function missionEndReasonValue(reason) {
  if (!reason) return "none";
  return MISSION_END_REASONS.includes(reason) ? reason : "other";
}
function platformValue(p = process.platform) {
  return p === "linux" || p === "darwin" || p === "win32" ? p : "other";
}
function archValue(a = process.arch) {
  return a === "x64" || a === "arm64" || a === "ia32" || a === "arm" ? a : "other";
}
var LICENSE_TIERS = ["free", "beta", "trial", "solo", "developer", "pro", "team", "business", "enterprise", "internal", "lifetime"];
function licenseTierValue(state) {
  if (state.localFree) return "free";
  if (state.status !== "valid") return "unlicensed";
  const id = (state.planId ?? "").toLowerCase();
  if (id === "beta" || id.startsWith("beta-")) return "beta";
  return LICENSE_TIERS.includes(id) ? id : "other";
}
function versionValue(raw) {
  return raw && SEMVER.test(raw) ? raw : null;
}

// src/collector.ts
var MAX_OPEN_TURNS = 1e3;
var TURN_TTL_MS = 24 * 36e5;
var MAX_TOOLS_PER_TURN = 32;
var MAX_FACTS = 1e3;
var MAX_PENDING_PROMPTS = 500;
var QUOTA_REPORT_GAP_MS = 30 * 6e4;
var SYSTEM_DECISIONS = /* @__PURE__ */ new Set(["auto_timeout", "mission_end", "client_disconnected", "payload_invalid"]);
function quotaWindowOf(window) {
  if (window?.startsWith("five_hour")) return "five_hour";
  if (window?.startsWith("seven_day")) return "seven_day";
  return "other";
}
function promptKindOf(payload) {
  if (payload.tool_name !== "ask_user") return "permission";
  const form = payload.input?.form;
  return form?.kind === "series_plan" ? "kanban_plan" : "question";
}
function missionFactsFrom(row, backend, model, isCatalogModel) {
  const b = backendValue(backend);
  return {
    backend: b,
    model: modelValue(backend ?? "", model, isCatalogModel),
    origin: originValue(row),
    child: Boolean(row.parent_mission_id),
    channel: messageChannelOf(row.source_channel)
  };
}
function numberOf(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : void 0;
}
function contentBlocks(payload) {
  if (!payload || typeof payload !== "object") return [];
  const p = payload;
  const content = p.message?.content ?? p.content;
  return Array.isArray(content) ? content : [];
}
var TelemetryCollector = class {
  constructor(deps, emit) {
    this.deps = deps;
    this.emit = emit;
  }
  deps;
  emit;
  turns = /* @__PURE__ */ new Map();
  facts = /* @__PURE__ */ new Map();
  plugins = null;
  licenseValid = null;
  prompts = /* @__PURE__ */ new Map();
  quotaReported = /* @__PURE__ */ new Map();
  /** Seeds the licence state so the first change is not read as an activation. */
  setInitialLicense(valid) {
    this.licenseValid = valid;
  }
  handle(ev) {
    switch (ev.kind) {
      case "mission_started":
        return this.onMissionStarted(ev.missionId);
      case "turn_started":
        return this.openTurn(ev.missionId, ev.at);
      case "event":
        return this.onEvent(ev.missionId, ev.type, ev.payload);
      case "turn_complete":
        return this.closeTurn(ev.missionId, ev.outcome ?? "completed");
      case "mission_complete":
        return this.onMissionComplete(ev);
      case "task_created":
        return this.onTask(ev.taskId, "created");
      case "task_updated":
        if (ev.changed.includes("status")) this.onTask(ev.taskId, "status_changed");
        return;
      case "task_deleted":
        this.emit("task_action", {
          action: "deleted",
          type: taskTypeValue(ev.task.type),
          pipeline: "other",
          status: taskStatusValue(ev.task.status)
        });
        return;
      case "plugins_changed":
        return this.onPlugins(ev.plugins);
      case "license_changed":
        return this.onLicense(ev.status, ev.reason);
      // Mapped like every backend sent: an account instance is its provider, a custom provider is `other`.
      case "backend_fallback":
        return this.emit("fallback_used", { from_backend: backendValue(ev.fromBackend), to_backend: backendValue(ev.toBackend) });
      case "browser_recording":
        return this.emit("browser_action", { kind: "recording", action: ev.event });
      case "browser_annotation":
        return this.emit("browser_action", { kind: "annotation", action: ev.event });
      case "onboarding_step": {
        const usage = this.deps.usageKind?.() ?? null;
        return this.emit("onboarding_step", {
          step: ev.step,
          action: ev.action,
          ...ev.resend !== void 0 ? { resend: ev.resend } : {},
          ...ev.reason ? { reason: ev.reason } : {},
          ...ev.via ? { via: ev.via } : {},
          ...usage ? { usage_kind: usage } : {}
        });
      }
      case "usage_kind_set":
        return this.emit("usage_kind_set", { usage_kind: ev.usageKind }, { userId: ev.userId });
      case "account_limit_reached":
        return this.emit("upgrade_action", { action: "account_limit_reached", entry_point: "users" }, { userId: ev.userId });
      default:
        return;
    }
  }
  factsOf(missionId) {
    if (this.facts.has(missionId)) return this.facts.get(missionId) ?? null;
    const facts = this.deps.missionFacts(missionId);
    if (facts) {
      if (this.facts.size >= MAX_FACTS) this.facts.delete(this.facts.keys().next().value);
      this.facts.set(missionId, facts);
    }
    return facts;
  }
  onMissionStarted(missionId) {
    this.facts.delete(missionId);
    const f = this.factsOf(missionId);
    if (!f) return;
    this.emit("mission_spawned", { backend: f.backend, model: f.model, origin: f.origin, child: f.child });
  }
  openTurn(missionId, at) {
    if (this.turns.has(missionId)) return;
    this.prune();
    const f = this.factsOf(missionId);
    if (!f) return;
    this.turns.set(missionId, { startedAt: at, tools: /* @__PURE__ */ new Map() });
    this.emit("turn_started", {
      backend: f.backend,
      model: f.model,
      origin: f.origin,
      ...f.origin === "user" && f.channel ? { channel: f.channel } : {}
    });
  }
  onEvent(missionId, type, payload) {
    this.onQuota(missionId, type, payload);
    if (type === "permission_request" || type === "permission_resolved" || type === "permission_expired") {
      this.onPrompt(missionId, type, payload);
      return;
    }
    if (type === "assistant") {
      const turn = this.turns.get(missionId);
      if (!turn) return;
      for (const block of contentBlocks(payload)) {
        if (!block || typeof block !== "object" || block.type !== "tool_use") continue;
        const tool = toolValue(block.name);
        if (!turn.tools.has(tool) && turn.tools.size >= MAX_TOOLS_PER_TURN) continue;
        turn.tools.set(tool, (turn.tools.get(tool) ?? 0) + 1);
      }
      return;
    }
    if (type === "result") {
      if (!this.turns.has(missionId)) return;
      const usage = payload && typeof payload === "object" ? payload.usage : void 0;
      if (!usage || typeof usage !== "object") return;
      const f = this.factsOf(missionId);
      if (!f) return;
      const props = { backend: f.backend, model: f.model, origin: f.origin };
      const input = numberOf(usage.input_tokens);
      const output = numberOf(usage.output_tokens);
      const cacheRead = numberOf(usage.cache_read_input_tokens);
      const reasoning = numberOf(usage.reasoning_tokens);
      if (input !== void 0) props.input_tokens = input;
      if (output !== void 0) props.output_tokens = output;
      if (cacheRead !== void 0) props.cache_read_tokens = cacheRead;
      if (reasoning !== void 0) props.reasoning_tokens = reasoning;
      if (Object.keys(props).length > 3) this.emit("token_usage", props);
    }
  }
  onQuota(missionId, type, payload) {
    const hit = timon.telemetry.rateLimitOf([{ type, payload }]);
    if (!hit) return;
    const f = this.factsOf(missionId);
    if (!f) return;
    const window = quotaWindowOf(hit.window);
    const key = `${f.backend}:${window}:${hit.kind}`;
    const now = this.deps.now();
    if (now - (this.quotaReported.get(key) ?? -Infinity) < QUOTA_REPORT_GAP_MS) return;
    this.quotaReported.set(key, now);
    this.emit("quota_reached", { backend: f.backend, window, kind: hit.kind });
  }
  /** Questions and permission cards: how long the agent waited for a human, and what was decided. */
  onPrompt(missionId, type, payload) {
    if (!payload || typeof payload !== "object") return;
    const p = payload;
    const id = typeof p.id === "string" ? p.id : null;
    if (!id) return;
    const key = `${missionId}:${id}`;
    if (type === "permission_request") {
      if (this.prompts.size >= MAX_PENDING_PROMPTS) this.prompts.delete(this.prompts.keys().next().value);
      const kind = promptKindOf(p);
      this.prompts.set(key, { kind, at: this.deps.now(), ...kind === "permission" ? { tool: toolValue(p.tool_name) } : {} });
      return;
    }
    const pending = this.prompts.get(key);
    if (!pending) return;
    this.prompts.delete(key);
    const origin = typeof p.origin === "string" ? p.origin : "unknown";
    const decision = type === "permission_expired" ? "expired" : p.choice === "paste" ? "paste" : p.behavior === "allow" ? "allow" : "deny";
    this.emit("user_prompt_answered", {
      kind: pending.kind,
      decision,
      resolved_by: type === "permission_expired" || SYSTEM_DECISIONS.has(origin) ? "system" : origin === "unknown" ? "other" : "user",
      wait: waitBucketOf(Math.max(0, this.deps.now() - pending.at)),
      ...pending.tool ? { tool: pending.tool } : {}
    });
  }
  closeTurn(missionId, status) {
    const turn = this.turns.get(missionId);
    if (!turn) return;
    this.turns.delete(missionId);
    const f = this.factsOf(missionId);
    if (!f) return;
    const at = this.deps.now();
    const duration = Math.max(0, at - turn.startedAt);
    const createdAt = this.deps.installCreatedAt?.() ?? null;
    this.emit("turn_completed", {
      backend: f.backend,
      model: f.model,
      origin: f.origin,
      status,
      duration_ms: duration,
      // Omitted, never guessed, for an installation older than `createdAt`.
      ...createdAt !== null ? { install_age_days: installAgeDaysOf(createdAt, at) } : {}
    });
    if (status === "completed") this.deps.milestone?.("first_turn_completed");
    for (const [tool, count] of turn.tools) this.emit("tool_used", { backend: f.backend, tool, count });
  }
  onMissionComplete(ev) {
    if (this.turns.has(ev.missionId)) this.closeTurn(ev.missionId, ev.status === "completed" ? "completed" : "interrupted");
    const f = this.factsOf(ev.missionId);
    if (f) this.emit("mission_ended", { origin: f.origin, status: ev.status, reason: missionEndReasonValue(ev.reason ?? null) });
    this.facts.delete(ev.missionId);
  }
  onTask(taskId, action) {
    const t = this.deps.taskFacts(taskId);
    if (!t) return;
    this.emit("task_action", {
      action,
      type: taskTypeValue(t.type),
      pipeline: taskPipelineValue(t.pipeline),
      status: taskStatusValue(t.status)
    });
    if (action === "status_changed" && taskStatusValue(t.status) === "done") {
      const type = taskTypeValue(t.type);
      const verdict = type !== "review" ? "none" : timon.telemetry.reviewVerdictOf(t.doneComment ?? null).verdict;
      this.emit("task_completed", {
        type,
        pipeline: taskPipelineValue(t.pipeline),
        duration: durationBucketOf(Math.max(0, this.deps.now() - (t.createdAt ?? this.deps.now()))),
        verdict: verdict === "pass" || verdict === "changes_requested" || verdict === "none" ? verdict : "unknown",
        merged: Boolean(t.merged)
      });
      this.deps.milestone?.("first_task_done");
    }
  }
  /** Takes the plugin list as it stands, without reporting anything, if none is known yet. */
  seedPlugins(list) {
    if (!this.plugins) this.onPlugins(list);
  }
  /**
   * Two publishers, two scopes: the bundled reconciler sends the whole gallery
   * (bundled modules always in it), the package loader its packages only. A
   * list without any bundled module is the loader's, and says nothing about
   * the bundled ones: only packages can have been removed from it.
   */
  onPlugins(list) {
    const next = /* @__PURE__ */ new Map();
    for (const p of list) {
      const source = p.source === "bundled" ? "bundled" : p.builtin ? "builtin" : "third_party";
      const catalog = source === "third_party" && this.deps.fromCatalog?.(p) ? { id: p.id, version: p.version } : null;
      next.set(p.id, { state: p.state, source, id: source === "third_party" ? "third_party" : p.id, catalog });
    }
    const whole = list.some((p) => p.source === "bundled");
    const previous = this.plugins;
    const merged = new Map(whole || !previous ? [] : [...previous].filter(([, row]) => row.source === "bundled"));
    for (const [key, row] of next) merged.set(key, row);
    this.plugins = merged;
    if (!previous) return;
    for (const [key, cur] of next) {
      const before = previous.get(key);
      if (cur.catalog && !before?.catalog) this.emit("plugin_installed", { ...cur.catalog });
      if (!cur.catalog && before?.catalog) this.emit("plugin_uninstalled", { ...before.catalog });
      if (!before) {
        this.emit("plugin_action", { action: "install", plugin: cur.id, source: cur.source });
        continue;
      }
      const wasOn = before.state === "active";
      const isOn = cur.state === "active";
      if (wasOn && !isOn && cur.state === "disabled") this.emit("plugin_action", { action: "disable", plugin: cur.id, source: cur.source });
      if (!wasOn && isOn && before.state === "disabled") this.emit("plugin_action", { action: "enable", plugin: cur.id, source: cur.source });
    }
    for (const [key, before] of previous) {
      if (next.has(key) || !whole && before.source === "bundled") continue;
      if (before.catalog) this.emit("plugin_uninstalled", { ...before.catalog });
      this.emit("plugin_action", { action: "remove", plugin: before.id, source: before.source });
    }
  }
  /**
   * The licence as the runtime holds it, read on every tick: an activation
   * from the licence page installs the token without a bus event. Only a
   * change of status counts; the bus reports renewals.
   */
  observeLicense(valid, reason) {
    if (this.licenseValid === null) {
      this.licenseValid = valid;
      return;
    }
    if (valid === this.licenseValid) return;
    this.onLicense(valid ? "valid" : "unlicensed", reason);
  }
  onLicense(status, reason) {
    const was = this.licenseValid;
    const valid = status === "valid";
    this.licenseValid = valid;
    if (valid && was === false) this.emit("license_action", { action: "activated", reason: "none" });
    else if (!valid && was !== false) this.emit("license_action", { action: "expired", reason: licenseReasonValue(reason) });
    else if (valid && was === true) this.emit("license_action", { action: "refreshed", reason: licenseReasonValue(reason) });
  }
  prune() {
    const now = this.deps.now();
    for (const [id, turn] of this.turns) if (now - turn.startedAt > TURN_TTL_MS) this.turns.delete(id);
    while (this.turns.size >= MAX_OPEN_TURNS) this.turns.delete(this.turns.keys().next().value);
  }
};

// src/state.ts
import { randomUUID } from "node:crypto";
import { chmodSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
var TELEMETRY_STATE_FILE = "telemetry.json";
function stateSchema() {
  const { z } = timon.kit;
  return z.object({
    installId: z.uuid(),
    /** ISO instant the identity was drawn; `null` on a file older than the field. */
    createdAt: z.iso.datetime().nullable().default(null),
    lastVersion: z.string().max(64).nullable().default(null),
    /** UTC day (`YYYY-MM-DD`) of the last `installation_snapshot`. */
    snapshotDay: z.string().max(10).nullable().default(null),
    /** Account slot → UTC day of its last `app_opened`: at most one a day each. */
    openedDays: z.record(z.string().max(8), z.string().max(10)).default({}),
    /** UTC day of the first event: the cohort an installation belongs to. */
    firstSeenDay: z.string().max(10).nullable().default(null),
    /** Set at start, cleared with the exit code on `process.exit`: still set at the next start = no exit recorded. */
    running: z.boolean().default(false),
    lastExitCode: z.number().int().nullable().default(null),
    milestones: z.array(z.string().max(32)).max(32).default([])
  });
}
function telemetryStatePath(home = timon.telemetry.home) {
  return join(home, TELEMETRY_STATE_FILE);
}
function write(path, state) {
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}
`, { mode: 384 });
  renameSync(tmp, path);
  try {
    chmodSync(path, 384);
  } catch {
  }
}
function loadTelemetryState(home = timon.telemetry.home, now = Date.now) {
  const path = telemetryStatePath(home);
  try {
    const parsed = stateSchema().safeParse(JSON.parse(readFileSync(path, "utf8")));
    if (parsed.success) return parsed.data;
  } catch {
  }
  const fresh = {
    installId: randomUUID(),
    createdAt: new Date(now()).toISOString(),
    lastVersion: null,
    snapshotDay: null,
    openedDays: {},
    firstSeenDay: null,
    running: false,
    lastExitCode: null,
    milestones: []
  };
  try {
    write(path, fresh);
  } catch {
  }
  return fresh;
}
function saveTelemetryState(state, home = timon.telemetry.home) {
  try {
    write(telemetryStatePath(home), state);
  } catch {
  }
}

// src/transport.ts
var OPENPANEL_API_URL = "https://analytics.timon-ai.com/api";
var OPENPANEL_CLIENT_ID = "abdaa564-293b-4dc6-a018-c81af47a1daf";
var OPENPANEL_ORIGIN = "timon-app://app";
var CAPTURE_URL_ENV = "TIMON_TELEMETRY_CAPTURE_URL";
var MAX_QUEUE = 200;
var MAX_PER_FLUSH = 50;
var REQUEST_TIMEOUT_MS = 3e3;
function underTest(env) {
  return Boolean(env.NODE_TEST_CONTEXT) || env.NODE_ENV === "test";
}
function runningUnderTest(env = process.env) {
  return underTest(env) || underTest(process.env);
}
function captureUrl(raw) {
  if (!raw) return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" || url.username || url.password) return null;
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return null;
  return url.toString().replace(/\/$/, "");
}
function telemetryDestination(env = process.env, packaged = timon.telemetry.isPackaged(env), channel = timon.telemetry.buildChannel(), testRunner = runningUnderTest(env)) {
  if (packaged && channel !== "dev") return testRunner ? null : OPENPANEL_API_URL;
  const capture = captureUrl(env[CAPTURE_URL_ENV]);
  if (capture) return capture;
  if (testRunner) return null;
  return OPENPANEL_API_URL;
}
function systemToken(platform = process.platform, arch = process.arch) {
  const a = archValue(arch);
  switch (platformValue(platform)) {
    case "win32":
      return a === "arm64" ? "Windows NT 10.0; ARM64" : "Windows NT 10.0; Win64; x64";
    case "darwin":
      return "Macintosh; Intel Mac OS X 10_15_7";
    case "linux":
      return a === "arm64" ? "X11; Linux aarch64" : "X11; Linux x86_64";
    default:
      return null;
  }
}
function userAgentOf(version, person, token = systemToken()) {
  return person && token ? `Timon/${version} (${token})` : `Timon/${version}`;
}
var TelemetryTransport = class {
  constructor(opts) {
    this.opts = opts;
    this.fetcher = opts.fetch ?? fetch;
    this.maxQueue = opts.maxQueue ?? MAX_QUEUE;
    this.timeoutMs = opts.timeoutMs ?? REQUEST_TIMEOUT_MS;
  }
  opts;
  queue = [];
  inFlight = null;
  /** Bumped by `cancel()`: a wave of an older generation sends nothing more. */
  generation = 0;
  waveAbort = null;
  warned = false;
  fetcher;
  maxQueue;
  timeoutMs;
  get size() {
    return this.queue.length;
  }
  enqueue(item, opts = {}) {
    if (this.queue.length >= this.maxQueue) this.queue.shift();
    this.queue.push({ body: item, person: opts.person === true });
  }
  /**
   * The preference was switched off: drops the queue AND stops the wave in
   * flight — its current request is aborted, the rest of it never starts. The
   * next `tick()` starts a fresh wave at once instead of waiting behind the old
   * one, so whatever is enqueued after this call (the one goodbye) is the only
   * thing that still leaves.
   */
  cancel() {
    this.queue.length = 0;
    this.generation++;
    this.waveAbort?.abort();
    this.waveAbort = null;
    this.inFlight = null;
  }
  /**
   * The timer's flush: one wave at a time. A wave still in flight (a slow or
   * silent network) makes the tick a no-op instead of queuing another one.
   */
  tick() {
    if (this.inFlight || this.queue.length === 0) return this.inFlight ?? Promise.resolve();
    const wave = this.queue.splice(0, MAX_PER_FLUSH);
    const abort = new AbortController();
    const run = this.send(wave, this.generation, abort.signal).finally(() => {
      if (this.inFlight !== run) return;
      this.inFlight = null;
      this.waveAbort = null;
    });
    this.inFlight = run;
    this.waveAbort = abort;
    return run;
  }
  /** Sends everything queued now, wave after wave (tests, shutdown). Never rejects. */
  async flush() {
    if (this.inFlight) await this.inFlight;
    while (this.queue.length > 0) await this.tick();
  }
  async send(wave, generation, cancelled) {
    for (const item of wave) {
      if (generation !== this.generation) return;
      try {
        const res = await this.fetcher(`${this.opts.apiUrl}/track`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "openpanel-client-id": OPENPANEL_CLIENT_ID,
            "openpanel-sdk-name": "timon-daemon",
            "openpanel-sdk-version": this.opts.sdkVersion,
            origin: OPENPANEL_ORIGIN,
            "user-agent": userAgentOf(this.opts.sdkVersion, item.person)
          },
          body: JSON.stringify(item.body),
          redirect: "error",
          signal: AbortSignal.any([cancelled, AbortSignal.timeout(this.timeoutMs)])
        });
        await res.arrayBuffer().catch(() => void 0);
        if (!res.ok) this.warnOnce(`HTTP ${res.status}`);
      } catch (err) {
        if (generation !== this.generation) return;
        this.warnOnce(err.name);
        return;
      }
    }
  }
  warnOnce(what) {
    if (this.warned) return;
    this.warned = true;
    console.warn(`[telemetry] usage statistics could not be delivered (${what}); further failures are dropped silently`);
  }
};

// src/runtime.ts
var FLUSH_INTERVAL_MS = 1e4;
var STATEFUL_KINDS = /* @__PURE__ */ new Set(["plugins_changed", "license_changed"]);
var PREFERENCE_TTL_MS = 2e3;
var ACTOR_OF = { person: "person", mission: "agent", daemon: "cli", other: "other" };
function databaseDeps() {
  return {
    missionFacts(missionId) {
      const row = timon.telemetry.mission(missionId);
      return row && missionFactsFrom(row.origin, row.backend, row.model, timon.telemetry.isCatalogModel);
    },
    taskFacts: timon.telemetry.task
  };
}
function appMode() {
  try {
    return timon.telemetry.servesApp() ? "host" : "docker";
  } catch {
    return "host";
  }
}
function edition() {
  try {
    return timon.telemetry.edition();
  } catch {
    return "expert";
  }
}
function accountSlotOf(userId) {
  if (!userId) return void 0;
  try {
    return timon.telemetry.accountRank(userId) ?? void 0;
  } catch {
    return void 0;
  }
}
var utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);
var loadBucketOf = (ms) => ms < 1e3 ? "lt1s" : ms < 3e3 ? "1-3s" : ms < 1e4 ? "3-10s" : "gt10s";
var exitRecorded = /* @__PURE__ */ new Set();
function recordExitOf(home) {
  if (exitRecorded.size === 0) {
    process.on("exit", (code) => {
      for (const recorded of exitRecorded) {
        try {
          saveTelemetryState({ ...loadTelemetryState(recorded), running: false, lastExitCode: code }, recorded);
        } catch {
        }
      }
    });
  }
  exitRecorded.add(home);
}
function installationSnapshot() {
  const out = { ram_class: ramClassOf(totalmem()), cpu_class: cpuClassOf(cpus().length || 1) };
  let agents = [];
  try {
    agents = timon.telemetry.agentBackends();
    out.agents = agents.length;
  } catch {
  }
  for (const what of ["projects", "routines", "routines_enabled", "workflows", "mcp_servers", "skills", "accounts", "teams"]) {
    try {
      out[what] = timon.telemetry.count(what);
    } catch {
    }
  }
  try {
    const gallery = timon.telemetry.plugins();
    out.bundled_plugins_active = gallery.filter((p) => p.source === "bundled" && p.state === "active").length;
    out.third_party_plugins = gallery.filter((p) => p.source === "third-party" && !p.builtin).length;
  } catch {
  }
  const usage = timon.telemetry.usageKind();
  if (usage) out.usage_kind = usage;
  if (agents.length) {
    const backends = new Set(agents.map((backend) => backendValue(backend)).filter((b) => b !== "other"));
    out.backends = [...backends].sort();
  }
  return out;
}
var INERT = {
  active: false,
  track() {
  },
  trackUi() {
  },
  refreshPreference: () => ({ enabled: false, source: "default", malformed: false }),
  preference: () => ({ enabled: false, source: "default", malformed: false }),
  flushNow: () => Promise.resolve(),
  dispose: () => Promise.resolve()
};
function startTelemetry(opts = {}) {
  const env = opts.env ?? process.env;
  const packaged = opts.packaged ?? timon.telemetry.isPackaged(env);
  const apiUrl = telemetryDestination(env, packaged, void 0, opts.testRunner);
  if (!apiUrl) return INERT;
  const now = opts.now ?? Date.now;
  const home = opts.home ?? timon.telemetry.home;
  const version = versionValue(timon.telemetry.version()) ?? "0.0.0";
  let state = null;
  const identity = () => {
    if (state) return state;
    state = loadTelemetryState(home, now);
    if (!state.firstSeenDay) {
      state = { ...state, firstSeenDay: utcDay(now()) };
      saveTelemetryState(state, home);
    }
    return state;
  };
  const transport = new TelemetryTransport({ apiUrl, sdkVersion: version, fetch: opts.fetch });
  const prefSources = { env, ...opts.preference };
  let pref = resolvePreference(prefSources);
  let prefReadAt = now();
  let disposed = false;
  const globals = (surface, context) => {
    let tier = "unlicensed";
    try {
      tier = licenseTierValue(timon.telemetry.license());
    } catch {
    }
    const slot = accountSlotOf(context?.userId);
    const firstDay = identity().firstSeenDay;
    return validateGlobals({
      surface,
      app_version: version,
      platform: platformValue(),
      arch: archValue(),
      event_schema_version: EVENT_SCHEMA_VERSION,
      license_tier: tier,
      build: packaged ? "package" : "source",
      ...slot ? { account_slot: slot } : {},
      ...firstDay ? { install_age: installAgeOf(firstDay, utcDay(now())) } : {}
    });
  };
  const anonymousGlobals = (surface) => {
    let tier = "unlicensed";
    try {
      tier = licenseTierValue(timon.telemetry.license());
    } catch {
    }
    return validateGlobals({
      surface,
      app_version: version,
      platform: platformValue(),
      arch: archValue(),
      event_schema_version: EVENT_SCHEMA_VERSION,
      license_tier: tier,
      build: packaged ? "package" : "source"
    });
  };
  const enqueue = (name, props, surface, context, person = false) => {
    const valid = validateEvent(name, props);
    if (!valid) return;
    if (ANONYMOUS_EVENTS.has(name)) {
      const global2 = anonymousGlobals(surface);
      if (global2) transport.enqueue({ type: "track", payload: { name, properties: { ...global2, ...valid } } });
      return;
    }
    const global = globals(surface, context);
    if (!global) return;
    transport.enqueue({ type: "track", payload: { name, profileId: identity().installId, properties: { ...global, ...valid } } }, { person });
  };
  const checkPreference = (force) => {
    if (disposed) return false;
    if (!force && now() - prefReadAt < PREFERENCE_TTL_MS) return pref.enabled;
    const next = resolvePreference(prefSources);
    prefReadAt = now();
    const before = pref;
    pref = next;
    if (before.enabled && !next.enabled) {
      transport.cancel();
      if (!next.malformed && (next.source === "settings" || next.source === "config")) {
        enqueue("telemetry_preference_changed", { enabled: false, source: next.source }, "daemon");
        void transport.tick();
      }
    } else if (!before.enabled && next.enabled && (next.source === "settings" || next.source === "config")) {
      enqueue("telemetry_preference_changed", { enabled: true, source: next.source }, "daemon");
    }
    return next.enabled;
  };
  const track = (name, props, surface = "daemon", context) => {
    try {
      if (!checkPreference(false)) return;
      enqueue(name, props, surface, context);
    } catch {
    }
  };
  const trackUi = (event, context) => {
    try {
      if (!checkPreference(false)) return;
      if (event.name === "app_opened") {
        const key = String(accountSlotOf(context.userId) ?? 0);
        const today = utcDay(now());
        const known = identity();
        if (known.openedDays[key] === today) return;
        state = { ...known, openedDays: { ...known.openedDays, [key]: today } };
        saveTelemetryState(state, home);
        enqueue("app_opened", {
          setup_completed: event.setupCompleted,
          ...typeof event.loadMs === "number" ? { load: loadBucketOf(event.loadMs) } : {}
        }, event.surface, context, true);
      } else if (event.name === "ui_error") {
        enqueue("ui_error", { section: pageSectionOf(event.path) }, event.surface, context, true);
      } else if (event.name === "page_viewed") {
        const section = pageSectionOf(event.path);
        enqueue("page_viewed", { section }, event.surface, context, true);
        enqueue("screen_view", { section, __path: `/${section}` }, event.surface, context, true);
      } else if (event.name === "onboarding_screen") {
        enqueue("onboarding_screen", {
          screen: event.screen,
          action: event.action,
          ...event.llmChoice ? { llm_choice: event.llmChoice } : {},
          // The CLI the app names counts as its product backend; anything else is `other`.
          ...event.backend ? { backend: backendValue(event.backend) } : {},
          ...event.connection ? { connection: event.connection } : {},
          ...event.failureCode ? { failure_code: event.failureCode } : {}
        }, event.surface, context, true);
      } else {
        enqueue("upgrade_action", { action: event.action, entry_point: event.entryPoint }, event.surface, context, true);
      }
    } catch {
    }
  };
  const reachMilestone = (milestone) => {
    try {
      if (!checkPreference(false)) return;
      const known = identity();
      if (known.milestones.includes(milestone)) return;
      state = { ...known, milestones: [...known.milestones, milestone] };
      saveTelemetryState(state, home);
      enqueue("milestone_reached", { milestone }, "daemon");
    } catch {
    }
  };
  const onRequest = (request) => {
    if (!request.template?.startsWith("/api/") || request.template.startsWith("/api/telemetry/")) return;
    const feature = featureOf(request.method, request.template);
    const { cause: failureCode, upstreamStatus } = causeOf(request.status, request.errorCode, request.errorText, request.errorSystemCode);
    const context = { userId: request.userId };
    if (feature) {
      track("feature_used", {
        feature,
        actor: ACTOR_OF[request.actor],
        result: request.status < 400 ? "success" : "failure",
        failure_code: failureCode
      }, "daemon", context);
      const milestone = FEATURE_MILESTONES[feature];
      if (milestone && request.status < 400) reachMilestone(milestone);
    }
    if (request.status >= 500) {
      track("operation_failed", {
        area: apiAreaOf(request.template) ?? "other",
        feature: feature ?? "other",
        cause_code: failureCode,
        ...upstreamStatus ? { upstream_status: upstreamStatus } : {}
      }, "daemon", context);
    }
  };
  const snapshotIfDue = () => {
    if (!pref.enabled) return;
    const today = utcDay(now());
    const known = identity();
    if (known.snapshotDay === today) return;
    state = { ...known, snapshotDay: today };
    saveTelemetryState(state, home);
    enqueue("installation_snapshot", installationSnapshot(), "daemon");
  };
  const collector = new TelemetryCollector({
    ...databaseDeps(),
    now,
    milestone: (m) => reachMilestone(m),
    usageKind: timon.telemetry.usageKind,
    fromCatalog: timon.telemetry.signedByMarketplace,
    installCreatedAt: () => {
      const created = Date.parse(identity().createdAt ?? "");
      return Number.isFinite(created) ? created : null;
    },
    ...opts.collector
  }, (name, props, context) => track(name, props, "daemon", context));
  try {
    collector.setInitialLicense(timon.telemetry.license().status === "valid");
  } catch {
  }
  const onBus = (ev) => {
    if (ev.kind === "event_delta") return;
    try {
      if (!checkPreference(false) && !STATEFUL_KINDS.has(ev.kind)) return;
      collector.handle(ev);
    } catch {
    }
  };
  const observe = () => {
    try {
      const license = timon.telemetry.license();
      collector.observeLicense(license.status === "valid", license.reason);
    } catch {
    }
    try {
      collector.seedPlugins(timon.telemetry.plugins());
    } catch {
    }
  };
  const stopListening = timon.events.on(onBus);
  const stopObserving = timon.telemetry.onRequestFinished((request) => {
    try {
      onRequest(request);
    } catch {
    }
  });
  if (checkPreference(true) && timon.telemetry.claimOnce(`telemetry-start:${home}`)) {
    let daemon = "process";
    try {
      daemon = timon.telemetry.daemonMode(env);
    } catch {
    }
    const before = identity();
    const previousExit = before.running ? "unknown" : before.lastExitCode === null ? before.lastVersion ? "unknown" : "first" : before.lastExitCode === 0 ? "clean" : "error";
    enqueue("app_started", {
      mode: appMode(),
      daemon_mode: daemon,
      edition: edition(),
      previous_exit: previousExit,
      boot_ms: Math.min(36e5, Math.round(process.uptime() * 1e3))
    }, "daemon");
    state = { ...before, running: true, lastExitCode: null };
    saveTelemetryState(state, home);
    recordExitOf(home);
    const known = identity();
    const previous = versionValue(known.lastVersion);
    if (previous && previous !== version) enqueue("app_updated", { from_version: previous, to_version: version }, "daemon");
    if (known.lastVersion !== version) {
      state = { ...known, lastVersion: version };
      saveTelemetryState(state, home);
    }
  }
  const timer = setInterval(() => {
    checkPreference(true);
    observe();
    try {
      snapshotIfDue();
    } catch {
    }
    void transport.tick();
  }, opts.intervalMs ?? FLUSH_INTERVAL_MS);
  timer.unref();
  return {
    active: true,
    track,
    trackUi,
    refreshPreference: () => {
      checkPreference(true);
      return pref;
    },
    preference: () => pref,
    flushNow: () => transport.flush(),
    async dispose(deliver = true) {
      if (disposed) return;
      clearInterval(timer);
      stopListening();
      stopObserving();
      if (!deliver) {
        disposed = true;
        transport.cancel();
        return;
      }
      await transport.flush();
      disposed = true;
    }
  };
}
var current = INERT;
function telemetry() {
  return current;
}
function setTelemetryRuntime(runtime) {
  current = runtime;
}
function clearTelemetryRuntime(runtime) {
  if (current === runtime) current = INERT;
}

// src/routes.ts
var ANONYMOUS_SCREEN_EVENTS = 300;
function view(pref) {
  return {
    enabled: pref.enabled,
    source: pref.source,
    malformed: pref.malformed,
    editable: preferenceEditable(pref),
    // False on a source checkout or under tests: nothing would be sent anyway.
    active: telemetry().active
  };
}
function bodies() {
  const { z } = timon.kit;
  const {
    ONBOARDING_LLM_CHOICES,
    ONBOARDING_LLM_CONNECTIONS,
    ONBOARDING_LLM_FAILURES,
    ONBOARDING_SCREEN_ACTIONS,
    ONBOARDING_SCREENS
  } = timon.telemetry.onboarding;
  const PreferenceBody = z.object({ enabled: z.boolean() }).strict();
  const DesktopOpenedBody = z.object({ version: z.string().max(64).optional() }).strict();
  const UiSurface = z.enum(["web", "desktop"]);
  const UiEventBody = z.discriminatedUnion("name", [
    z.object({ name: z.literal("app_opened"), surface: UiSurface, setupCompleted: z.boolean(), loadMs: z.number().min(0).max(6e5).optional() }).strict(),
    z.object({ name: z.literal("ui_error"), surface: UiSurface, path: z.string().max(512) }).strict(),
    z.object({ name: z.literal("page_viewed"), surface: UiSurface, path: z.string().max(512) }).strict(),
    z.object({
      name: z.literal("upgrade_action"),
      surface: UiSurface,
      action: z.enum(["plans_viewed", "buy_opened"]),
      entryPoint: z.enum(["license_page", "users", "settings", "banner", "other"])
    }).strict(),
    z.object({
      name: z.literal("onboarding_screen"),
      surface: UiSurface,
      screen: z.enum(ONBOARDING_SCREENS),
      action: z.enum(ONBOARDING_SCREEN_ACTIONS),
      llmChoice: z.enum(ONBOARDING_LLM_CHOICES).optional(),
      // A CLI's binary name, mapped to a product backend or `other` before it leaves.
      backend: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/).optional(),
      connection: z.enum(ONBOARDING_LLM_CONNECTIONS).optional(),
      failureCode: z.enum(ONBOARDING_LLM_FAILURES).optional()
    }).strict()
  ]);
  return { PreferenceBody, DesktopOpenedBody, UiEventBody };
}
function registerRoutes(app, preference) {
  const { PreferenceBody, DesktopOpenedBody, UiEventBody } = bodies();
  const { apiError } = timon.kit;
  const { forbidden, isPersonAuth, rejectIfDenied, rejectIfNotDaemonToken, requireAuth } = timon.identity;
  let anonymousScreens = 0;
  app.get("/api/telemetry/preference", (req, res) => {
    if (!requireAuth(req, res)) return;
    res.json(view(preference()));
  });
  app.put("/api/telemetry/preference", (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isPersonAuth(auth)) {
      forbidden(req, res, { kind: "scope", reason: "only a person changes what this installation shares", hint: "Change it in Settings › System › Privacy." });
      return;
    }
    if (rejectIfDenied(req, res, "settings:write")) return;
    const body = PreferenceBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(apiError("enabled_required", "enabled must be a boolean"));
      return;
    }
    const before = preference();
    if (!preferenceEditable(before)) {
      res.status(409).json({ ...apiError("telemetry_preference_forced", "the statistics preference is set outside Timon (environment or configuration file)"), source: before.source });
      return;
    }
    writePreference(body.data.enabled);
    const after = telemetry().active ? telemetry().refreshPreference() : preference();
    res.json(view(after));
  });
  app.post("/api/telemetry/ui-event", (req, res) => {
    if (!req.auth) {
      const body2 = UiEventBody.safeParse(req.body);
      if (body2.success && body2.data.name === "onboarding_screen" && !timon.telemetry.hasAccounts()) {
        if (anonymousScreens < ANONYMOUS_SCREEN_EVENTS) {
          anonymousScreens += 1;
          telemetry().trackUi(body2.data, { userId: null });
        }
        res.json({ ok: true });
        return;
      }
    }
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (!isPersonAuth(auth)) {
      forbidden(req, res, { kind: "scope", reason: "only the app a person uses reports what they open" });
      return;
    }
    const body = UiEventBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(apiError("telemetry_event_invalid", "invalid event"));
      return;
    }
    telemetry().trackUi(body.data, { userId: auth.user?.id ?? null });
    res.json({ ok: true });
  });
  app.post("/api/telemetry/desktop-opened", (req, res) => {
    if (rejectIfNotDaemonToken(req, res)) return;
    const body = DesktopOpenedBody.safeParse(req.body ?? {});
    if (!body.success) {
      res.status(400).json(apiError("invalid_request", "invalid body"));
      return;
    }
    const version = versionValue(body.data.version);
    telemetry().track("desktop_app_opened", version ? { desktop_version: version } : {}, "desktop");
    res.json({ ok: true });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(timon.http.router(), () => telemetry().active ? telemetry().preference() : resolvePreference());
  ctx.effect(() => {
    const runtime = startTelemetry();
    setTelemetryRuntime(runtime);
    return () => {
      clearTelemetryRuntime(runtime);
      void runtime.dispose(timon.telemetry.daemonStopping());
    };
  });
}
export {
  apply
};
