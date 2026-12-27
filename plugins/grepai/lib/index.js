// src/watchers.ts
import { existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync } from "node:fs";
import { basename, join, win32 } from "node:path";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/watchers.ts
var INDEX_FILE = "index.gob";
var START_TIMEOUT_MS = 3e3;
var START_POLL_MS = 100;
function scanProcWatchers() {
  const byCwd = /* @__PURE__ */ new Map();
  let entries;
  try {
    entries = readdirSync("/proc");
  } catch {
    return byCwd;
  }
  for (const entry of entries) {
    if (!/^\d+$/.test(entry)) continue;
    let cmdline;
    try {
      cmdline = readFileSync(`/proc/${entry}/cmdline`, "utf8");
    } catch {
      continue;
    }
    const args = cmdline.split("\0").filter(Boolean);
    const [exe, sub] = args;
    if (!exe || sub !== "watch") continue;
    if ((exe.split("/").pop() ?? "") !== "grepai") continue;
    try {
      const cwd = readlinkSync(`/proc/${entry}/cwd`);
      if (!byCwd.has(cwd)) byCwd.set(cwd, Number(entry));
    } catch {
    }
  }
  return byCwd;
}
var WATCHER_CONFIRM_TTL_MS = 6e4;
var confirmations = /* @__PURE__ */ new Map();
function unitWatcherLookup(pidOf, isWatcher, opts = {}) {
  const cache = opts.cache ?? confirmations;
  const now = opts.now ?? Date.now;
  const ttlMs = opts.ttlMs ?? WATCHER_CONFIRM_TTL_MS;
  return (slug) => {
    const unit = watcherUnit(slug);
    const pid = pidOf(unit);
    if (pid === null) {
      cache.delete(unit);
      return null;
    }
    const t = now();
    const known = cache.get(unit);
    if (!opts.fresh && known?.pid === pid && t - known.at < ttlMs) return pid;
    if (isWatcher(pid) === false) {
      cache.delete(unit);
      return null;
    }
    cache.set(unit, { pid, at: t });
    return pid;
  };
}
function isGrepaiProcess(pid) {
  const host = timon.host.getHost();
  let file;
  try {
    file = host.bin("grepai");
  } catch {
    return null;
  }
  const windows = process.platform === "win32";
  const expected = windows ? win32.basename(file) : basename(file);
  if (windows && !/\.exe$/i.test(expected)) return null;
  const image = timon.host.processImage(host, pid);
  if (image === null) return null;
  return windows ? image.toLowerCase() === expected.toLowerCase() : image === expected;
}
function scanWatchers(fresh = false) {
  const services = timon.host.getHost().services;
  if (process.platform !== "linux" && services.pid) {
    return unitWatcherLookup((unit) => services.pid?.(unit) ?? null, isGrepaiProcess, { fresh });
  }
  const byCwd = scanProcWatchers();
  return (_slug, cwd) => byCwd.get(cwd) ?? null;
}
function readDesired(slug) {
  return timon.projects.readMeta(slug).grepai_watch === "off" ? "off" : "auto";
}
function writeDesired(slug, desired) {
  if (readDesired(slug) === desired) return;
  timon.projects.writeMeta(slug, { grepai_watch: desired });
}
function buildStatus(slug, watchers, now) {
  const desired = readDesired(slug);
  const resolved = timon.projects.resolveProjectCwd(slug);
  const cwd = resolved.cwd;
  if (!cwd) {
    return {
      slug,
      state: "no-cwd",
      desired,
      cwd: null,
      ...timon.projects.reportOf(resolved),
      has_grepai: false,
      pid: null,
      indexed_at: null,
      index_age_ms: null,
      index_bytes: null,
      supervision: null
    };
  }
  const pid = watchers(slug, cwd);
  const has_grepai = existsSync(join(cwd, ".grepai"));
  const indexPath = join(cwd, ".grepai", INDEX_FILE);
  let indexed_at = null;
  let index_bytes = null;
  try {
    const st = statSync(indexPath);
    indexed_at = st.mtimeMs;
    index_bytes = st.size;
  } catch {
  }
  const state = pid !== null ? "running" : indexed_at === null ? "not-indexed" : "stopped";
  return {
    slug,
    state,
    desired,
    cwd,
    ...timon.projects.reportOf(resolved),
    has_grepai,
    pid,
    indexed_at,
    index_age_ms: indexed_at === null ? null : Math.max(0, now - indexed_at),
    index_bytes,
    supervision: restartGuard.view(slug)
  };
}
function listStatuses() {
  const watchers = scanWatchers();
  const now = Date.now();
  return timon.projects.listProjects().map((slug) => buildStatus(slug, watchers, now)).sort((a, b) => a.slug.localeCompare(b.slug));
}
function getStatus(slug) {
  return buildStatus(slug, scanWatchers(), Date.now());
}
function freshStatus(slug) {
  return buildStatus(slug, scanWatchers(true), Date.now());
}
function watcherUnit(slug) {
  return `grepai-watch-${slug}`;
}
async function startWatcher(slug) {
  const current = getStatus(slug);
  if (current.state === "no-cwd") throw new Error(`project "${slug}" has no usable cwd`);
  writeDesired(slug, "auto");
  restartGuard.forget(slug);
  return launchWatcher(slug);
}
async function launchWatcher(slug) {
  const current = getStatus(slug);
  if (current.state === "no-cwd") throw new Error(`project "${slug}" has no usable cwd`);
  if (current.state === "running") return current;
  mkdirSync(timon.projects.projectDir(slug), { recursive: true });
  const services = timon.host.getHost().services;
  services.start(watcherUnit(slug), "grepai", ["watch"], current.cwd);
  const spawned = services.pid?.(watcherUnit(slug)) ?? null;
  if (spawned !== null) confirmations.set(watcherUnit(slug), { pid: spawned, at: Date.now() });
  const deadline = Date.now() + START_TIMEOUT_MS;
  let status = getStatus(slug);
  while (status.state !== "running" && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, START_POLL_MS));
    status = getStatus(slug);
  }
  return status;
}
var STOP_TIMEOUT_MS = 3e3;
var STOP_POLL_MS = 100;
function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
async function stopWatcher(slug) {
  writeDesired(slug, "off");
  restartGuard.forget(slug);
  const current = freshStatus(slug);
  if (current.pid === null) return current;
  timon.host.getHost().services.stop(watcherUnit(slug));
  if (isAlive(current.pid)) {
    try {
      process.kill(current.pid, "SIGTERM");
    } catch {
    }
  }
  const deadline = Date.now() + STOP_TIMEOUT_MS;
  while (isAlive(current.pid) && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, STOP_POLL_MS));
  }
  return getStatus(slug);
}
async function initProject(slug) {
  const current = getStatus(slug);
  if (current.state === "no-cwd") throw new Error(`project "${slug}" has no usable cwd`);
  if (!current.has_grepai) {
    const r = timon.host.getHost().exec("grepai", ["init"], { cwd: current.cwd });
    if (r.code !== 0) {
      throw new Error(`grepai init failed: ${(r.stderr || r.stdout).trim() || `code ${r.code}`}`);
    }
  }
  return startWatcher(slug);
}
async function rebuildProject(slug) {
  const current = getStatus(slug);
  if (current.state === "no-cwd") throw new Error(`project "${slug}" has no usable cwd`);
  const stopped = await stopWatcher(slug);
  if (stopped.pid !== null) {
    throw new Error("the grepai watcher did not stop; index kept to be safe");
  }
  rmSync(join(current.cwd, ".grepai"), { recursive: true, force: true });
  return initProject(slug);
}
var RESTART_POLICY = {
  baseMs: 2 * 6e4,
  capMs: 30 * 6e4,
  maxRestarts: 5,
  stableMs: 6e4
};
var RestartGuard = class {
  constructor(policy = RESTART_POLICY, now = Date.now) {
    this.policy = policy;
    this.now = now;
  }
  policy;
  now;
  records = /* @__PURE__ */ new Map();
  /** The watcher is alive: once it has lived `stableMs` since the last
   *  relaunch, its history is cleared. A watcher seen alive a few ms after
   *  its spawn proves nothing — that is how the old counter was fooled. */
  seenRunning(slug) {
    const r = this.records.get(slug);
    if (r && this.now() - r.lastStartAt >= this.policy.stableMs) this.records.delete(slug);
  }
  decide(slug, fingerprint) {
    const r = this.records.get(slug);
    if (!r) return "start";
    if (r.fingerprint !== fingerprint) {
      this.records.delete(slug);
      return "start";
    }
    if (r.gaveUp) return "gave-up";
    if (this.now() < r.retryAt) return "wait";
    if (r.restarts >= this.policy.maxRestarts) {
      r.gaveUp = true;
      return "give-up";
    }
    return "start";
  }
  /** Records an automatic relaunch and schedules the earliest next one. */
  started(slug, fingerprint) {
    const t = this.now();
    const prev = this.records.get(slug);
    const restarts = (prev?.restarts ?? 0) + 1;
    const wait = Math.min(this.policy.baseMs * 2 ** (restarts - 1), this.policy.capMs);
    this.records.set(slug, { restarts, lastStartAt: t, retryAt: t + wait, gaveUp: false, fingerprint, lastError: prev?.lastError ?? null });
  }
  noteError(slug, line) {
    const r = this.records.get(slug);
    if (r) r.lastError = line;
  }
  /** Manual start or stop, project no longer supervised: a clean slate. */
  forget(slug) {
    this.records.delete(slug);
  }
  view(slug) {
    const r = this.records.get(slug);
    if (!r) return null;
    return { restarts: r.restarts, retry_at: r.gaveUp ? null : r.retryAt, gave_up: r.gaveUp, last_error: r.lastError };
  }
};
var restartGuard = new RestartGuard();
var STAGGER_MS = 5e3;
async function reconcilePass(deps) {
  let started = 0;
  for (const w of deps.list()) {
    if (w.state === "running") {
      deps.guard.seenRunning(w.slug);
      continue;
    }
    if (w.state !== "stopped" || w.desired === "off") {
      deps.guard.forget(w.slug);
      continue;
    }
    const fingerprint = deps.fingerprint(w);
    const decision = deps.guard.decide(w.slug, fingerprint);
    if (decision === "give-up") {
      const error = deps.lastError(w.slug);
      deps.guard.noteError(w.slug, error);
      const restarts = deps.guard.view(w.slug)?.restarts ?? 0;
      deps.warn(`[grepai] watcher ${w.slug} died after each of ${restarts} restarts — automatic restart paused until a manual start or a change of the project${error ? `; last error: ${error}` : ""}`);
      continue;
    }
    if (decision !== "start") continue;
    if (started > 0) await deps.sleep(STAGGER_MS);
    if (deps.ended?.()) return;
    started++;
    deps.guard.started(w.slug, fingerprint);
    try {
      const status = await deps.launch(w.slug);
      const next = deps.guard.view(w.slug);
      const attempt = next ? ` (restart ${next.restarts}, next one not before ${new Date(next.retry_at ?? 0).toISOString()})` : "";
      if (status.state === "running") deps.log(`[grepai] watcher restarted — ${w.slug} (pid ${status.pid})${attempt}`);
      else deps.warn(`[grepai] watcher ${w.slug} did not stay up${attempt}`);
    } catch (err) {
      deps.warn(`[grepai] restart of ${w.slug} failed: ${err.message}`);
    }
  }
}
function projectFingerprint(w) {
  let config = 0;
  try {
    config = statSync(join(w.cwd ?? "", ".grepai", "config.yaml")).mtimeMs;
  } catch {
  }
  return `${w.cwd ?? ""}\0${config}`;
}
function lastErrorLine(slug) {
  const lines = tailWatcherLog(slug, 20).split("\n").map((l) => l.trim()).filter(Boolean);
  const hit = [...lines].reverse().find((l) => /error/i.test(l));
  return hit ? hit.slice(0, 300) : null;
}
var reconciling = false;
var supervising = false;
function superviseWatchers() {
  supervising = true;
  timon.upkeep.rule({
    name: "grepai-watchers",
    invariant: "Every project indexed by grepai and not disabled has a live watcher.",
    cadence: "both",
    run: reconcileWatchers
  });
  return () => {
    supervising = false;
  };
}
async function reconcileWatchers() {
  if (reconciling) return;
  reconciling = true;
  try {
    await reconcilePass({
      list: listStatuses,
      launch: launchWatcher,
      fingerprint: projectFingerprint,
      lastError: lastErrorLine,
      guard: restartGuard,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      log: (line) => console.log(line),
      warn: (line) => console.warn(line),
      ended: () => !supervising
    });
  } finally {
    reconciling = false;
  }
}
function tailWatcherLog(slug, lines = 40) {
  try {
    const r = timon.host.getHost().exec(
      "journalctl",
      ["--user", "-u", watcherUnit(slug), "-n", String(lines), "--no-pager", "-o", "cat"]
    );
    return r.code === 0 ? r.stdout.trim() : "";
  } catch {
    return "";
  }
}

// src/routes.ts
var READ_GREPAI = ["projects:manage", "widget:grepai", "plugin:grepai", "plugin:@timon/grepai", "page:/agents"];
function registerRoutes(app) {
  const { rejectIfDenied, rejectUnlessAny, viewerFromRequest } = timon.identity;
  const { apiError } = timon.kit;
  app.get("/api/grepai", (req, res) => {
    if (rejectUnlessAny(req, res, READ_GREPAI)) return;
    const visible = timon.projects.visibleProjectSlugs(viewerFromRequest(req));
    try {
      res.json({ watchers: listStatuses().filter((w) => visible === null || visible.has(w.slug)) });
    } catch (err) {
      res.status(500).json(apiError("grepai_status_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/grepai/:slug", (req, res) => {
    if (rejectUnlessAny(req, res, READ_GREPAI)) return;
    try {
      res.json({ watcher: getStatus(req.params.slug), log: tailWatcherLog(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("grepai_status_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/grepai/:slug/start", async (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      res.json({ watcher: await startWatcher(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("grepai_start_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/grepai/:slug/init", async (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      res.json({ watcher: await initProject(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("grepai_init_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/grepai/:slug/rebuild", async (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      res.json({ watcher: await rebuildProject(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("grepai_rebuild_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/grepai/:slug/stop", async (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      res.json({ watcher: await stopWatcher(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("grepai_stop_failed", err.message, { detail: err.message }));
    }
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.effect(superviseWatchers);
}
export {
  apply
};
