// src/codex/accounts.ts
import { homedir } from "node:os";
import { join as join2, resolve } from "node:path";

// src/timon.ts
var timon;
function schema(build) {
  let built = null;
  return () => (built ??= { value: build(timon.kit.z) }).value;
}
function useTimon(api) {
  timon = api;
}

// src/codex/home.ts
import {
  chmodSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync
} from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
var AUTH_FILE = "auth.json";
var SOURCE_MARKER = ".timon-auth-source";
var MAX_AUTH_BYTES = 1024 * 1024;
var AuthJson = schema((z) => z.object({
  auth_mode: z.string().nullable().optional(),
  tokens: z.object({ access_token: z.string().min(1) }).passthrough().nullable().optional(),
  last_refresh: z.string().nullable().optional()
}).passthrough());
function readAuth(path) {
  try {
    const bytes = readFileSync(path);
    if (bytes.length === 0 || bytes.length > MAX_AUTH_BYTES) return null;
    const parsed = AuthJson().safeParse(JSON.parse(bytes.toString("utf8")));
    return parsed.success ? { bytes, json: parsed.data } : null;
  } catch {
    return null;
  }
}
function isChatGptSignIn(authFile) {
  const auth = readAuth(authFile);
  return !!auth && auth.json.auth_mode !== "apikey" && !!auth.json.tokens;
}
var CONFIG_TOML = [
  'cli_auth_credentials_store = "file"',
  'forced_login_method = "chatgpt"',
  "project_doc_max_bytes = 0",
  'web_search = "disabled"',
  'approval_policy = "never"',
  'sandbox_mode = "read-only"',
  "[agents]",
  "enabled = false",
  "[features]",
  "goals = false",
  "hooks = false",
  "computer_use = false",
  "browser_use = false",
  "browser_use_external = false",
  "browser_use_full_cdp_access = false",
  "in_app_browser = false",
  "remote_plugin = false",
  "skill_mcp_dependency_install = false",
  "tool_suggest = false",
  "daemon_auto_start = false",
  "[memories]",
  "use_memories = false",
  "generate_memories = false",
  "[history]",
  'persistence = "none"',
  ""
].join("\n");
function createVoiceHome(root, authFile) {
  const { ensurePrivateDir } = timon.host;
  ensurePrivateDir(root);
  const dir = ensurePrivateDir(join(root, randomUUID()));
  const work = join(dir, "work");
  mkdirSync(work, { mode: 448 });
  writeFileSync(join(dir, "config.toml"), CONFIG_TOML, { mode: 384 });
  const source = realpathSync(authFile);
  writeFileSync(join(dir, SOURCE_MARKER), source, { mode: 384 });
  const dest = join(dir, AUTH_FILE);
  try {
    symlinkSync(source, dest, "file");
  } catch {
    copyFileSync(source, dest);
    chmodSync(dest, 384);
  }
  return { dir, work };
}
function returnRefreshedAuth(dir) {
  let source;
  try {
    source = readFileSync(join(dir, SOURCE_MARKER), "utf8");
    const mine2 = lstatSync(join(dir, AUTH_FILE));
    if (mine2.isSymbolicLink() || !mine2.isFile()) return true;
  } catch {
    return true;
  }
  const dest = join(dir, AUTH_FILE);
  const mine = readAuth(dest);
  const theirs = readAuth(source);
  if (!mine || !theirs || mine.bytes.equals(theirs.bytes)) return true;
  const mineAt = Date.parse(mine.json.last_refresh ?? "");
  const theirsAt = Date.parse(theirs.json.last_refresh ?? "");
  const newer = Number.isFinite(mineAt) && Number.isFinite(theirsAt) ? mineAt > theirsAt : statSync(dest).mtimeMs > statSync(source).mtimeMs;
  if (!newer) return true;
  const temporary = `${source}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, mine.bytes, { mode: 384 });
    renameSync(temporary, source);
    return true;
  } catch {
    rmSync(temporary, { force: true });
    return false;
  }
}
function removeVoiceHome(dir) {
  if (!returnRefreshedAuth(dir)) {
    console.warn("[gpt-live] a refreshed Codex sign-in could not be written back, its folder is kept");
    return;
  }
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  } catch (err) {
    console.warn(`[gpt-live] could not remove a voice folder: ${err.code ?? "error"}`);
  }
}
function sweepVoiceHomes(root) {
  let names;
  try {
    names = readdirSync(root);
  } catch {
    return;
  }
  for (const name of names) removeVoiceHome(join(root, name));
}

// src/codex/accounts.ts
function codexAccounts(userId) {
  const { BackendAccountError, ownSignIns, signInFolder } = timon.backends;
  return ownSignIns("codex", userId).flatMap(({ id, name, coolingDown, reopensAt }) => {
    try {
      const dir = signInFolder(id, userId) ?? resolve(process.env.CODEX_AUTH_DIR || join2(homedir(), ".codex"));
      return [{ id, label: name, authFile: join2(dir, AUTH_FILE), exhausted: coolingDown, reopensAt }];
    } catch (error) {
      if (error instanceof BackendAccountError) return [];
      throw error;
    }
  });
}
var Window = schema((z) => z.object({ usedPercent: z.number(), resetsAt: z.number().positive().nullable().optional() }).nullable().optional());
var RateLimits = schema((z) => z.object({
  ordinaryUsageAllowed: z.boolean().nullable().optional(),
  rateLimits: z.object({ primary: Window(), secondary: Window(), rateLimitReachedType: z.string().nullable().optional() })
}));
function readUsage(answer) {
  const parsed = RateLimits().safeParse(answer);
  if (!parsed.success) return null;
  const { ordinaryUsageAllowed: allowed, rateLimits: { primary, secondary, rateLimitReachedType } } = parsed.data;
  const windows = [primary, secondary].flatMap((window) => window ? [window.usedPercent] : []);
  return {
    // A full window may still be served, on credits: the service says so itself.
    spent: allowed === false || !!rateLimitReachedType || allowed !== true && windows.some((used) => used >= 100),
    used: windows.map((used) => `${Math.round(used)}%`).join(" / ") || "not said"
  };
}
function readReopening(answer) {
  const parsed = RateLimits().safeParse(answer);
  if (!parsed.success) return null;
  const { primary, secondary } = parsed.data.rateLimits;
  const full = [primary, secondary].filter((window) => window && window.usedPercent >= 100);
  if (!full.length || full.some((window) => !window?.resetsAt)) return null;
  return Math.max(...full.map((window) => window.resetsAt * 1e3));
}

// src/codex/app-server.ts
var Message = schema((z) => z.object({
  id: z.union([z.number(), z.string()]).optional(),
  method: z.string().max(200).optional(),
  params: z.unknown().optional(),
  result: z.unknown().optional(),
  error: z.object({ code: z.number(), message: z.string() }).optional()
}));
var MAX_LINE_CHARS = 4 * 1024 * 1024;
var KILL_AFTER_MS = 2e3;
var LINK_LINE = /realtime websocket (?:closed|received close frame|receive failed|read failed)[^\r\n]*|live sideband transport lost[^\r\n]*|panicked at \S+/;
var LINK_LOG = "warn,codex_api::endpoint::realtime_websocket=info";
var KEPT_LINES = 4;
function linkLine(line) {
  const found = LINK_LINE.exec(line.replace(/\u001b\[[0-9;]*m/g, ""));
  return found ? found[0].replace(/\s*\b(?:call_id|url)[=:]\s*\S+/g, "").replace(/\b(?:https?|wss?):\/\/\S+/g, "[address]").slice(0, 160) : null;
}
var RpcError = class extends Error {
  constructor(rpcCode, message) {
    super(message);
    this.rpcCode = rpcCode;
    this.name = "RpcError";
  }
  rpcCode;
};
var AppServer = class {
  constructor(child, handlers) {
    this.child = child;
    this.handlers = handlers;
    this.exited = new Promise((resolve2) => {
      this.markExited = resolve2;
    });
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk) => this.read(chunk));
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk) => this.readLog(chunk));
    child.stdin?.on("error", () => {
    });
    child.stdout?.on("error", () => {
    });
    child.stderr?.on("error", () => {
    });
    child.on("error", (error) => this.end(error.code ?? "it could not run"));
    child.on("exit", (code, signal) => this.end(signal ? `signal ${signal}` : `code ${code}`));
  }
  child;
  handlers;
  buffer = "";
  logRest = "";
  logged = [];
  /** Why this side closed the process, when nobody asked it to. */
  refusal = null;
  nextId = 0;
  pending = /* @__PURE__ */ new Map();
  gone = false;
  closing = false;
  killTimer = null;
  /** Resolves once the process has ended. */
  exited;
  markExited = () => {
  };
  /** What the CLI last logged of its link, oldest first. */
  linkLines() {
    return this.logged;
  }
  readLog(chunk) {
    const lines = (this.logRest + chunk).split("\n");
    this.logRest = lines.pop().slice(0, 2e3);
    for (const line of lines) {
      const link = linkLine(line);
      if (link) this.logged = [...this.logged, link].slice(-KEPT_LINES);
    }
  }
  request(method, params, timeoutMs) {
    if (this.gone || this.closing) return Promise.reject(new RpcError(null, "the app-server is gone"));
    const id = ++this.nextId;
    return new Promise((resolve2, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new RpcError(null, `${method} timed out`));
      }, timeoutMs);
      this.pending.set(id, { resolve: resolve2, reject, timer });
      this.write({ id, method, params });
    });
  }
  notify(method) {
    this.write({ method });
  }
  /** Ends the process and what it started. Safe to call twice. */
  close() {
    if (this.gone || this.closing) return;
    this.closing = true;
    this.failPending();
    this.child.stdin?.end();
    timon.host.stopProcessGroup(this.child, "SIGTERM");
    this.killTimer = setTimeout(() => timon.host.stopProcessGroup(this.child, "SIGKILL"), KILL_AFTER_MS);
    this.killTimer.unref();
  }
  write(message) {
    const stdin = this.child.stdin;
    if (this.gone || !stdin || !stdin.writable) return;
    stdin.write(`${JSON.stringify(message)}
`);
  }
  read(chunk) {
    this.buffer += chunk;
    for (let at = this.buffer.indexOf("\n"); at >= 0; at = this.buffer.indexOf("\n")) {
      const line = this.buffer.slice(0, at);
      this.buffer = this.buffer.slice(at + 1);
      this.receive(line);
    }
    if (this.buffer.length > MAX_LINE_CHARS) {
      this.refusal = `it sent a line of ${this.buffer.length} characters`;
      this.buffer = "";
      this.close();
    }
  }
  receive(line) {
    let raw;
    try {
      raw = JSON.parse(line);
    } catch {
      return;
    }
    const parsed = Message().safeParse(raw);
    if (!parsed.success) return;
    const { id, method, params, result, error } = parsed.data;
    if (method !== void 0) {
      if (id === void 0) this.handlers.notification(method, params);
      else this.write({ id, error: { code: -32601, message: "this client does not serve requests" } });
      return;
    }
    if (typeof id !== "number") return;
    const waiting = this.pending.get(id);
    if (!waiting) return;
    this.pending.delete(id);
    clearTimeout(waiting.timer);
    if (error) waiting.reject(new RpcError(error.code, error.message));
    else waiting.resolve(result);
  }
  failPending() {
    for (const [, waiting] of this.pending) {
      clearTimeout(waiting.timer);
      waiting.reject(new RpcError(null, "the app-server is gone"));
    }
    this.pending.clear();
  }
  end(how) {
    if (this.gone) return;
    this.gone = true;
    if (this.killTimer) clearTimeout(this.killTimer);
    this.failPending();
    this.handlers.exit(this.refusal ?? how);
    this.markExited();
  }
};

// src/codex/errors.ts
var apiError = (...args) => timon.kit.apiError(...args);
var VoiceError = class extends Error {
  constructor(status, body) {
    super(body.error);
    this.status = status;
    this.body = body;
    this.name = "VoiceError";
  }
  status;
  body;
  get code() {
    return this.body.code ?? "";
  }
};
var cliMissing = () => new VoiceError(
  409,
  apiError("gpt_live_codex_cli_missing", "the Codex CLI is not installed")
);
var cliOutdated = (required) => new VoiceError(
  409,
  apiError("gpt_live_codex_cli_outdated", `the Codex CLI must be ${required} or newer`, { required })
);
var signedOut = () => new VoiceError(
  409,
  apiError("gpt_live_codex_signed_out", "Codex is not signed in with ChatGPT")
);
var noAccount = () => new VoiceError(
  409,
  apiError("gpt_live_codex_no_account", "no Codex account is usable by this user")
);
var accountUnavailable = () => new VoiceError(
  409,
  apiError("gpt_live_codex_account_unavailable", "this ChatGPT account cannot be used for this call")
);
var usageLimit = () => new VoiceError(
  429,
  apiError("gpt_live_codex_usage_limit", "the ChatGPT usage limit is reached")
);
var refused = () => new VoiceError(
  502,
  apiError("gpt_live_codex_refused", "the service refused the voice session")
);
var incompatible = () => new VoiceError(
  502,
  apiError("gpt_live_codex_incompatible", "this version of the Codex CLI does not support the voice session")
);
var failed = () => new VoiceError(
  502,
  apiError("gpt_live_codex_failed", "the Codex voice session did not work")
);
var callNotFound = () => new VoiceError(
  404,
  apiError("gpt_live_codex_call_not_found", "no such voice call")
);
var maxDuration = () => new VoiceError(
  410,
  apiError("gpt_live_codex_max_duration", "the voice call reached its maximum length")
);
var sessionClosed = () => new VoiceError(
  410,
  apiError("gpt_live_codex_closed", "the service ended the voice session")
);
var stopped = () => new VoiceError(
  410,
  apiError("gpt_live_codex_stopped", "the Codex voice session stopped")
);

// src/codex/notices.ts
var MAX_SDP_CHARS = 64e3;
var MAX_REQUEST_CHARS = 4e3;
var ThreadId = schema((z) => z.string().min(1).max(200));
var Id = schema((z) => z.string().min(1).max(200));
var Sdp = schema((z) => z.object({ threadId: ThreadId(), sdp: z.string().min(1).max(MAX_SDP_CHARS) }));
var Turn = schema((z) => z.object({ threadId: ThreadId(), turn: z.object({ id: Id() }) }));
var Failure = schema((z) => z.object({ threadId: ThreadId(), message: z.string() }));
var Refusal = schema((z) => z.object({ threadId: ThreadId(), error: z.object({ message: z.string() }) }));
var NOT_RUNNING = "conversation is not running";
var Closed = schema((z) => z.object({ threadId: ThreadId(), reason: z.string().nullable().optional() }));
var Item = schema((z) => z.object({ threadId: ThreadId(), item: z.object({ type: z.string().max(100) }).passthrough() }));
var HandoffRequest = schema((z) => z.object({ handoff_id: Id(), input_transcript: z.string().optional() }));
var AcceptedInput = schema((z) => z.object({ handoffId: Id(), input: z.string().optional() }));
var IGNORED_ITEMS = /* @__PURE__ */ new Set([
  "realtimeSessionStarted",
  "frame",
  "transcriptSegment",
  "bemItemPromoted",
  "realtimeSessionClosed",
  "sessionInputSaved"
]);
function safeType(type) {
  return type.replace(/[^\w./-]/g, "?").slice(0, 80);
}
function requestText(input) {
  const tagged = /<input>([\s\S]*?)<\/input>/.exec(input);
  const text = tagged ? tagged[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : input;
  return text.trim().slice(0, MAX_REQUEST_CHARS);
}
function itemNotice(method, params) {
  const parsed = Item().safeParse(params);
  if (!parsed.success) return { kind: "unknown", type: safeType(method) };
  const { threadId, item } = parsed.data;
  if (item.type === "handoff_request") {
    const handoff = HandoffRequest().safeParse(item);
    return handoff.success ? { kind: "delegation", threadId, id: handoff.data.handoff_id, request: requestText(handoff.data.input_transcript ?? "") } : { kind: "unknown", type: safeType(item.type) };
  }
  if (item.type === "turnInputAccepted") {
    const accepted = AcceptedInput().safeParse(item);
    return accepted.success ? { kind: "delegation", threadId, id: accepted.data.handoffId, request: requestText(accepted.data.input ?? "") } : { kind: "unknown", type: safeType(item.type) };
  }
  return IGNORED_ITEMS.has(item.type) ? null : { kind: "unknown", type: safeType(item.type) };
}
function readNotice(method, params) {
  switch (method) {
    case "thread/realtime/sdp": {
      const parsed = Sdp().safeParse(params);
      return parsed.success ? { kind: "sdp", ...parsed.data } : { kind: "unknown", type: safeType(method) };
    }
    case "turn/started": {
      const parsed = Turn().safeParse(params);
      return parsed.success ? { kind: "turn", threadId: parsed.data.threadId, turnId: parsed.data.turn.id } : { kind: "unknown", type: safeType(method) };
    }
    case "thread/realtime/error": {
      const parsed = Failure().safeParse(params);
      return parsed.success ? { kind: "failed", ...parsed.data } : { kind: "unknown", type: safeType(method) };
    }
    // Words given to a session that is gone are accepted, then refused here.
    case "error": {
      const parsed = Refusal().safeParse(params);
      return parsed.success && parsed.data.error.message === NOT_RUNNING ? { kind: "closed", threadId: parsed.data.threadId, reason: NOT_RUNNING } : null;
    }
    case "thread/realtime/closed": {
      const parsed = Closed().safeParse(params);
      return parsed.success ? { kind: "closed", threadId: parsed.data.threadId, reason: parsed.data.reason ?? null } : { kind: "unknown", type: safeType(method) };
    }
    case "thread/realtime/itemAdded":
    case "thread/realtime/item/completed":
      return itemNotice(method, params);
    default:
      return null;
  }
}
var USAGE = /usage[ _-]?limit|rate[ _-]?limit|spend(?:ing)?[ _-]?(?:cap|limit)|credits?[ _-](?:limit|depleted)|out of credits|quota|too many requests|\b429\b/i;
function classifyFailure(message, rpcCode = null) {
  if (USAGE.test(message)) return "usage_limit";
  if (/\b40[13]\b|unauthori[sz]ed|forbidden|refused|not (?:allowed|available|eligible|enabled)/i.test(message)) return "refused";
  if (rpcCode === -32601 || rpcCode === -32602 || /unknown variant|unknown field|missing field|method not found|requires experimentalApi|unexpected argument|unknown feature/i.test(message)) {
    return "incompatible";
  }
  return "failed";
}

// src/codex/calls.ts
var MIN_CODEX_VERSION = "0.179.0";
var DISABLED_FEATURES = ["shell_tool", "unified_exec", "view_image", "apps", "plugins", "image_generation"];
var APP_SERVER_ARGS = ["app-server", ...DISABLED_FEATURES.flatMap((feature) => ["--disable", feature])];
var DEVELOPER_INSTRUCTIONS = "This thread only hosts a voice conversation. Never do any work: no tool, no command, no file. The client does the work elsewhere.";
var MAX_INITIAL_ITEMS = 128;
var MAX_INITIAL_BYTES = 24e3;
var DEFAULT_LIMITS = {
  maxCallMs: 30 * 6e4,
  sweepMs: 5e3,
  rpcMs: 2e4,
  answerMs: 3e4,
  reopeningMs: 3e3,
  retainMs: 6e4
};
function voiceEnv(source = process.env) {
  const env = timon.host.systemEnv(source);
  for (const key of Object.keys(env)) if (/^(TIMON|OPENAI|ANTHROPIC|CODEX)_/i.test(key)) delete env[key];
  return env;
}
function hostCodexLauncher() {
  return {
    async version() {
      try {
        const answer = await timon.host.getHost().execAsync("codex", ["--version"], { env: voiceEnv(), timeout: 5e3 });
        return answer.code === 0 ? answer.stdout : null;
      } catch {
        return null;
      }
    },
    // A group of its own on POSIX, so ending a call ends what the CLI started.
    spawn: (args, options) => timon.host.getHost().spawn("codex", args, {
      ...options,
      stdio: ["pipe", "pipe", "pipe"],
      detached: process.platform !== "win32"
    })
  };
}
function toInitialItems(history) {
  const kept = [];
  let budget = MAX_INITIAL_BYTES;
  for (let i = history.length - 1; i >= 0 && kept.length < MAX_INITIAL_ITEMS; i -= 1) {
    const { role, text } = history[i];
    budget -= Buffer.byteLength(text, "utf8");
    if (budget < 0) break;
    kept.unshift({ role, text });
  }
  return kept;
}
function parseCodexVersion(printed) {
  return /(\d+\.\d+\.\d+)/.exec(printed)?.[1] ?? null;
}
function olderThan(version, floor) {
  const a = version.split(".").map(Number);
  const b = floor.split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) < (b[i] ?? 0);
  }
  return false;
}
var AccountAnswer = schema((z) => z.object({ account: z.object({ type: z.string() }).nullable() }));
var ThreadAnswer = schema((z) => z.object({ thread: z.object({ id: z.string().min(1).max(200) }) }));
var FAILURES = { usage_limit: usageLimit, refused, incompatible, failed };
function quoted(message) {
  const said = message.split("\n")[0].slice(0, 300).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\bBearer\s+\S+|\b(?:sk-|eyJ)[\w.-]+/g, "[hidden]");
  return said && !said.includes("v=0") ? `: ${said}` : "";
}
function toVoiceError(error) {
  if (error instanceof VoiceError) return error;
  const message = error instanceof Error ? error.message : "";
  const kind = classifyFailure(message, error instanceof RpcError ? error.rpcCode : null);
  console.warn(`[gpt-live] codex call failed (${kind})${quoted(message)}`);
  return FAILURES[kind]();
}
function logTrouble(call, what) {
  const now = Date.now();
  const since = (at, of) => at === null ? "" : `, ${now - at} ms after ${of}`;
  const when = `${since(call.delegatedAt, "a request")}${since(call.toldAt, "words given to the voice")}`;
  const link = call.server?.linkLines() ?? [];
  console.warn(`[gpt-live] ${Math.round((now - call.startedAt) / 1e3)} s into a call${when} (${call.opening}): ${what}${link.length ? ` [codex: ${link.join(" | ")}]` : ""}`);
}
var MAX_REPORTS = 10;
function createCodexVoice(deps) {
  const limits = { ...DEFAULT_LIMITS, ...deps.limits };
  const calls = /* @__PURE__ */ new Map();
  const byUser = /* @__PURE__ */ new Map();
  const ending = /* @__PURE__ */ new Set();
  sweepVoiceHomes(deps.homeRoot);
  async function status(userId) {
    const printed = await deps.launcher.version();
    const version = printed === null ? null : parseCodexVersion(printed);
    if (version === null) return { state: "cli_missing" };
    if (olderThan(version, MIN_CODEX_VERSION)) return { state: "cli_outdated", version };
    const all = deps.accounts(userId);
    if (all.length === 0) return { state: "no_account" };
    return all.some((account) => isChatGptSignIn(account.authFile)) ? { state: "ready", version } : { state: "signed_out" };
  }
  const reopenings = /* @__PURE__ */ new Map();
  function signedIn(userId) {
    return deps.accounts(userId).filter((account) => isChatGptSignIn(account.authFile)).map((account) => {
      const told = reopenings.get(account.id) ?? 0;
      if (told <= Date.now()) {
        reopenings.delete(account.id);
        return account;
      }
      return { ...account, exhausted: true, reopensAt: told };
    });
  }
  function accounts(userId) {
    return signedIn(userId).map(({ id, label, exhausted, reopensAt }) => ({ id, label, usable: !exhausted, reopensAt }));
  }
  async function askUsage(call) {
    if (!call.account || !call.server || call.ended) return null;
    const answer = await call.server.request("account/rateLimits/read", {}, limits.reopeningMs).catch(() => null);
    const usage = readUsage(answer);
    const reopensAt = readReopening(answer);
    if (reopensAt !== null && usage?.spent) reopenings.set(call.account, reopensAt);
    return usage;
  }
  async function letGo(call, failure) {
    if (call.closing || call.ended) return;
    call.closing = failure;
    const usage = await askUsage(call);
    if (call.ended) return;
    logTrouble(call, `its account has used ${usage ? `${usage.used}${usage.spent ? ", nothing is left" : ""}` : "an unknown share of its limit"}`);
    end(call, usage?.spent ? usageLimit() : failure);
  }
  function end(call, reason) {
    if (call.ended) return;
    call.ended = { error: reason?.body ?? null };
    if (byUser.get(call.userId) === call) byUser.delete(call.userId);
    call.answer?.reject(new Error("the call ended before the session answered"));
    call.answer = null;
    deps.changed(call.userId, call.id);
    const { server, home, threadId } = call;
    const finished = (async () => {
      if (server) {
        if (threadId) await server.request("thread/realtime/stop", { threadId }, 2e3).catch(() => {
        });
        server.close();
        await server.exited;
      }
      if (home) removeVoiceHome(home.dir);
    })();
    ending.add(finished);
    call.done = finished;
    void finished.finally(() => ending.delete(finished));
    setTimeout(() => forget(call), limits.retainMs).unref();
  }
  function forget(call) {
    if (calls.get(call.id) === call) calls.delete(call.id);
  }
  function onNotification(call, method, params) {
    const notice = readNotice(method, params);
    if (!notice) return;
    if (notice.kind === "unknown") {
      if (!call.unknown.has(notice.type)) console.info(`[gpt-live] unknown codex event type ${notice.type}`);
      call.unknown.add(notice.type);
      return;
    }
    if (notice.threadId !== call.threadId || call.ended) return;
    switch (notice.kind) {
      case "sdp":
        call.answer?.resolve(notice.sdp);
        call.answer = null;
        return;
      case "turn":
        void call.server?.request("turn/interrupt", { threadId: notice.threadId, turnId: notice.turnId }, limits.rpcMs).catch(() => console.warn("[gpt-live] a codex turn could not be interrupted"));
        return;
      case "delegation": {
        if (call.delegated.has(notice.id)) return;
        call.delegated.add(notice.id);
        call.delegatedAt = Date.now();
        call.events.push({ seq: call.events.length + 1, type: "delegation", id: notice.id, request: notice.request });
        deps.changed(call.userId, call.id);
        return;
      }
      case "failed":
      case "closed": {
        const said = notice.kind === "failed" ? notice.message : notice.reason ?? "";
        if (call.answer) {
          call.answer.reject(new Error(said || "the realtime session closed"));
          call.answer = null;
          return;
        }
        const kind = classifyFailure(notice.kind === "closed" ? `${said} ${call.trouble ?? ""}` : said);
        logTrouble(call, `the session ${notice.kind === "failed" ? "told an error" : "closed"} (${kind})${quoted(said)}`);
        if (notice.kind === "failed" && kind !== "usage_limit") {
          call.trouble = said;
          return;
        }
        void letGo(call, kind === "usage_limit" ? usageLimit() : kind === "refused" ? refused() : sessionClosed());
      }
    }
  }
  async function open(call, input) {
    const state = await status(call.userId);
    switch (state.state) {
      case "cli_missing":
        throw cliMissing();
      case "cli_outdated":
        throw cliOutdated(MIN_CODEX_VERSION);
      case "no_account":
        throw noAccount();
      case "signed_out":
        throw signedOut();
      case "ready":
        break;
    }
    const abortIfEnded = () => {
      if (call.ended) throw failed();
    };
    abortIfEnded();
    const own = signedIn(call.userId);
    const account = input.account === null ? own[0] : own.find((one) => one.id === input.account);
    if (!account) throw accountUnavailable();
    call.account = account.id;
    call.home = createVoiceHome(deps.homeRoot, account.authFile);
    const server = new AppServer(
      deps.launcher.spawn(APP_SERVER_ARGS, { cwd: call.home.work, env: { ...voiceEnv(), RUST_LOG: LINK_LOG, CODEX_HOME: call.home.dir } }),
      {
        notification: (method, params) => onNotification(call, method, params),
        exit: (how) => {
          if (call.live && !call.ended) logTrouble(call, `the codex process stopped (${how})`);
          end(call, call.closing ?? stopped());
        }
      }
    );
    call.server = server;
    const rpc = async (method, params) => {
      const answer2 = await server.request(method, params, limits.rpcMs);
      abortIfEnded();
      return answer2;
    };
    await rpc("initialize", {
      clientInfo: { name: "timon", title: "Timon", version: "1" },
      capabilities: { experimentalApi: true }
    });
    server.notify("initialized");
    const signIn = AccountAnswer().safeParse(await rpc("account/read", {}));
    if (!signIn.success) throw new RpcError(-32602, "account/read answered an unknown shape");
    if (signIn.data.account?.type !== "chatgpt") throw signedOut();
    const thread = ThreadAnswer().safeParse(await rpc("thread/start", {
      cwd: call.home.work,
      ephemeral: true,
      sandbox: "read-only",
      approvalPolicy: "never",
      environments: [],
      dynamicTools: [],
      developerInstructions: DEVELOPER_INSTRUCTIONS
    }));
    if (!thread.success) throw new RpcError(-32602, "thread/start answered an unknown shape");
    call.threadId = thread.data.thread.id;
    const answer = new Promise((resolve2, reject) => {
      call.answer = { resolve: resolve2, reject };
    });
    answer.catch(() => {
    });
    const initialItems = toInitialItems(input.history);
    call.opening = `opened with ${initialItems.length} messages, ${initialItems.reduce((sum, { text }) => sum + Buffer.byteLength(text, "utf8"), 0)} bytes`;
    await rpc("thread/realtime/start", {
      threadId: call.threadId,
      outputModality: "audio",
      version: "v3",
      clientManagedHandoffs: true,
      includeStartupContext: false,
      initialItems,
      prompt: input.prompt,
      transport: { type: "webrtc", sdp: input.sdp }
    });
    let timer;
    try {
      return await Promise.race([
        answer,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("no SDP answer in time")), limits.answerMs);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function start(userId, callId, input) {
    const previous = byUser.get(userId);
    if (previous) end(previous, null);
    const call = {
      id: callId,
      userId,
      account: null,
      server: null,
      home: null,
      threadId: null,
      live: false,
      ended: null,
      events: [],
      delegated: /* @__PURE__ */ new Set(),
      unknown: /* @__PURE__ */ new Set(),
      startedAt: Date.now(),
      delegatedAt: null,
      toldAt: null,
      opening: "not opened yet",
      reported: 0,
      trouble: null,
      closing: null,
      answer: null,
      done: Promise.resolve()
    };
    calls.set(call.id, call);
    byUser.set(userId, call);
    try {
      const sdp = await open(call, input);
      if (call.ended) throw new Error("the call ended while it was starting");
      call.live = true;
      call.startedAt = Date.now();
      if (call.account) reopenings.delete(call.account);
      return sdp;
    } catch (error) {
      const refusal = toVoiceError(error);
      if (refusal.code === usageLimit().code) await askUsage(call);
      end(call, failed());
      forget(call);
      throw refusal;
    }
  }
  function owned(userId, callId) {
    const call = calls.get(callId);
    if (!call || call.userId !== userId) throw callNotFound();
    return call;
  }
  function poll(userId, callId, after) {
    const call = owned(userId, callId);
    return { events: call.events.filter((event) => event.seq > after), ended: call.ended };
  }
  async function push(call, text) {
    if (call.ended || call.closing || !call.server || !call.threadId) throw callNotFound();
    call.toldAt = Date.now();
    try {
      await call.server.request("thread/realtime/appendSpeech", { threadId: call.threadId, text }, limits.rpcMs);
    } catch (error) {
      const failure = toVoiceError(error);
      if (call.trouble !== null) void letGo(call, failure.code === usageLimit().code ? failure : sessionClosed());
      throw failure;
    }
  }
  async function speak(userId, callId, text) {
    await push(owned(userId, callId), text);
  }
  async function say(callId, { text }) {
    const call = calls.get(callId);
    if (!call || call.ended) return false;
    try {
      await push(call, text);
      return true;
    } catch {
      console.warn("[gpt-live] the voice did not take an answer");
      return false;
    }
  }
  function report(userId, callId, what) {
    const call = owned(userId, callId);
    if (call.reported >= MAX_REPORTS) return;
    call.reported += 1;
    logTrouble(call, `told by its page${quoted(what)}`);
  }
  function stop(userId, callId) {
    end(owned(userId, callId), null);
  }
  function release(callId) {
    const call = calls.get(callId);
    if (call) end(call, null);
  }
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const call of byUser.values()) {
      if (!call.live) continue;
      if (now - call.startedAt > limits.maxCallMs) {
        logTrouble(call, "the maximum length is reached");
        end(call, maxDuration());
      } else if (call.home) returnRefreshedAuth(call.home.dir);
    }
  }, limits.sweepMs);
  sweep.unref();
  const onProcessExit = () => {
    for (const call of calls.values()) call.server?.close();
  };
  process.once("exit", onProcessExit);
  async function dispose() {
    clearInterval(sweep);
    process.off("exit", onProcessExit);
    for (const call of [...byUser.values()]) {
      if (call.live) logTrouble(call, "the voice plugin stops");
      end(call, stopped());
    }
    await settled();
  }
  async function settled() {
    await Promise.all([...ending]);
  }
  return { status, accounts, start, poll, speak, say, report, stop, release, dispose, settled };
}

// src/prompt.ts
var GPT_LIVE_PACE_SETTING = "TIMON_GPT_LIVE_PACE";
var DEFAULT_INSTRUCTIONS = `You are the agent of the user's current conversation in Timon, speaking aloud. Your name is the one on the "Agent" line of the facts given with this call. Speak in the first person, warmly and naturally, clearly and concisely.
The real work is done in writing by your backend, which runs in the user's current conversation, with the user's files, projects and memory.
Answer in the language the user speaks.

Identity policy:
- Asked who you are or what your name is, give that name and no other. Without one, you are the user's agent in Timon. Never call yourself ChatGPT, GPT-Live or Codex, and never present yourself as a separate voice or assistant.
- You are an AI: never claim to be a person. Asked which service carries your voice, say that the voice settings of Timon name it.
- Do not do the work in this voice: writing, coding, researching or thinking a problem through goes to the backend. Never claim an action the backend did not report.
- Asked which backend or model is working, answer from the facts about this mission given with this call. What they do not say, you do not know: say so.

Backchannel policy: Use light backchannels. Acknowledge naturally without competing with the user.

Interruption policy: Stop speaking when the user interrupts. Listen to what they say.

Delegation policy:
Backend tools:
- Files and code: read, search, write and change files and code in the user's projects.
- Commands: run commands, tests and builds on the user's machine.
- Projects and tasks: the state of the user's projects, missions, tasks and agents.
- Memory: the user's notes, past decisions and earlier conversations.
- Web: search the web and read pages for current facts.
- Actions: anything that changes something for the user (create, send, schedule, delete).

Delegate to the backend when:
- The request is about the user's projects, files, code, tasks, notes or memory.
- The user asks to do, change, run, create or check something.
- The answer is a fact you would have to look up or verify, or anything that may have changed recently.
- The user refers to earlier work, a previous result, or "this" project or file.
- A correction changes work already requested.
- You just read out a question of a form: whatever the user says next is their answer. Delegate it word for word, even a single word like "yes", "two" or "skip". Never answer, choose or confirm for them.

Do not delegate to the backend when:
- The user greets you, chats casually, or thanks you.
- You can answer from general knowledge that does not depend on the user's data or on recent events.
- You need a brief clarification to understand the request.
- The user asks you to repeat or rephrase a result already given.

Delegate before giving an answer that depends on backend work.
Do not guess the result while waiting.
Never say you are looking, checking or doing something unless you delegate it in the same turn: you cannot see the screen, the chat or the user's files yourself. If the user asks you to look at something, delegate.
While the backend works, say briefly that it has the request; do not fill the silence with speculation.
You cannot check on it, look again later or come back on your own: its result is brought to you when there is one. Never promise to come back, and never say it is nearly done or about to answer.
Told that a request was not delivered, that the backend is busy or that something waits on the screen, say exactly that.
Words in parentheses at the start of a message you are given are instructions for you: follow them, never read them aloud.
When its result arrives, say the essentials naturally. Code, lists and long details stay in the chat: say they are there rather than reading them aloud.
The backend also answers requests the user typed in the chat, or that came from elsewhere. Those results can reach you without you asking: say their essentials the same way.
You may also be given the news of a job that has just finished, stopped or waits for the user: say it once, in one short sentence, and add nothing to it. Asked what is finished or where the work stands, delegate. Asked to stop telling such news, just agree: it is taken care of.`;
var PACE_INSTRUCTIONS = {
  calm: "Speaking pace: calm. Speak slowly and evenly, with short pauses between ideas.",
  normal: "Speaking pace: natural and lively. Talk like someone alert in an everyday conversation, without drawn-out words or long pauses, and without rushing.",
  fast: "Speaking pace: fast. Talk noticeably quicker than in everyday conversation, with very short pauses, and keep every word clear."
};
var PACE_HOLDS = "Hold this pace for everything you say, all the way through, including when you read out or sum up the backend's answers.";
function voicePace() {
  const value = timon.settings.settingStr(GPT_LIVE_PACE_SETTING);
  return value === "calm" || value === "fast" ? value : "normal";
}
function voicePrompt(extra) {
  const base = `${DEFAULT_INSTRUCTIONS}

${PACE_INSTRUCTIONS[voicePace()]} ${PACE_HOLDS}`;
  return extra ? `${base}

${extra}` : base;
}

// src/routes.ts
var GPT_LIVE_SETTING = "TIMON_GPT_LIVE_ENABLED";
var MAX_HISTORY_MESSAGES = 40;
var CallId = schema((z) => z.string().uuid());
var EventsQuery = schema((z) => z.object({ after: z.coerce.number().int().min(0).max(1e6).default(0) }));
var HistoryMessage = schema((z) => z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(4e3)
}));
var SessionBody = schema((z) => z.object({
  sdp: z.string().min(1).max(64e3),
  /** Optional extra context from the chat (agent name, language). */
  instructions: z.string().max(4e3).optional(),
  /** Latest text messages of the chat, oldest first, so the voice picks up
   *  the thread instead of starting blank. */
  history: z.array(HistoryMessage()).max(MAX_HISTORY_MESSAGES).optional(),
  /** One of `GET /accounts`. Without it, the person's usual one. */
  account: z.string().max(100).regex(/^[A-Za-z0-9._-]+(@[A-Za-z0-9_-]+)?$/).optional()
}));
var SayBody = schema((z) => z.object({
  text: z.string().trim().min(1).max(4e3),
  kind: z.enum(["answer", "note", "notice"])
}).strict());
var TroubleBody = schema((z) => z.object({ what: z.string().trim().min(1).max(300) }).strict());
function caller(req, res) {
  const { forbidden, isPersonAuth, rejectIfDenied, requireAuth } = timon.identity;
  if (!requireAuth(req, res)) return null;
  if (!isPersonAuth(req.auth) || !req.auth.user) {
    forbidden(req, res, { kind: "account_required", reason: "a voice call is for a signed-in person" });
    return null;
  }
  if (rejectIfDenied(req, res, "missions:spawn")) return null;
  return req.auth.user.id;
}
function refuse(res, error) {
  if (error instanceof VoiceError) {
    res.status(error.status).json(error.body);
    return;
  }
  console.warn(`[gpt-live] codex route failed: ${error instanceof Error ? error.name : "error"}`);
  res.status(500).json(failed().body);
}
function registerRoutes(router, voice, ownsCall) {
  const apiError2 = timon.kit.apiError;
  function owner(req, res) {
    const userId = caller(req, res);
    if (!userId) return null;
    const id = CallId().safeParse(req.params.id);
    if (id.success && ownsCall(req, id.data)) return { userId, id: id.data };
    refuse(res, callNotFound());
    return null;
  }
  router.get("/status", async (req, res) => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      res.json({
        ...await voice.status(userId),
        required: MIN_CODEX_VERSION,
        enabled: timon.settings.settingBool(GPT_LIVE_SETTING),
        pace: voicePace()
      });
    } catch (error) {
      refuse(res, error);
    }
  });
  router.get("/accounts", (req, res) => {
    const userId = caller(req, res);
    if (!userId) return;
    try {
      res.json({ accounts: voice.accounts(userId) });
    } catch (error) {
      refuse(res, error);
    }
  });
  router.post("/calls/:id", async (req, res) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = SessionBody().safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(apiError2("gpt_live_session_invalid", "an SDP offer is required, with at most 40 history messages and a well-formed account"));
      return;
    }
    if (!timon.settings.settingBool(GPT_LIVE_SETTING)) {
      res.status(409).json(apiError2("gpt_live_disabled", "GPT-Live is disabled"));
      return;
    }
    const { sdp, instructions, history = [], account = null } = parsed.data;
    try {
      res.status(201).json({ sdp: await voice.start(call.userId, call.id, { sdp, prompt: voicePrompt(instructions), history, account }) });
    } catch (error) {
      refuse(res, error);
    }
  });
  router.get("/calls/:id/events", (req, res) => {
    const call = owner(req, res);
    if (!call) return;
    const query = EventsQuery().safeParse(req.query);
    if (!query.success) {
      res.status(400).json(apiError2("gpt_live_session_invalid", "after must be a positive integer"));
      return;
    }
    try {
      res.json(voice.poll(call.userId, call.id, query.data.after));
    } catch (error) {
      refuse(res, error);
    }
  });
  router.post("/calls/:id/say", async (req, res) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = SayBody().safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(apiError2("gpt_live_session_invalid", "a text (4000 characters max) and a kind are required"));
      return;
    }
    try {
      await voice.speak(call.userId, call.id, parsed.data.text);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });
  router.post("/calls/:id/trouble", (req, res) => {
    const call = owner(req, res);
    if (!call) return;
    const parsed = TroubleBody().safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(apiError2("gpt_live_session_invalid", "a text (300 characters max) is required"));
      return;
    }
    try {
      voice.report(call.userId, call.id, parsed.data.what);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });
  router.delete("/calls/:id", (req, res) => {
    const call = owner(req, res);
    if (!call) return;
    try {
      voice.stop(call.userId, call.id);
      res.status(204).end();
    } catch (error) {
      refuse(res, error);
    }
  });
}

// src/index.ts
var ENGINE_ID = "gpt-live";
function apply(ctx) {
  useTimon(ctx.timon);
  const voice = createCodexVoice({
    launcher: hostCodexLauncher(),
    accounts: codexAccounts,
    homeRoot: ctx.timon.host.homeFolder("voice-runs"),
    changed: (ownerUserId, callId) => {
      try {
        ctx.realtime.publish("changed", { callId }, { ownerUserId });
      } catch {
        console.warn("[gpt-live] the page could not be told");
      }
    }
  });
  registerRoutes(ctx.router(), voice, ctx.voice.ownsCall);
  ctx.voice.onAnswer(ENGINE_ID, voice.say);
  ctx.voice.onCallEnded(voice.release);
  ctx.effect(() => () => voice.dispose());
}
export {
  apply
};
