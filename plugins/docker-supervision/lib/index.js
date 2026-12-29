// src/docker.ts
import { existsSync } from "node:fs";
import { sep } from "node:path";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/docker.ts
var INSPECT_TIMEOUT_MS = 5e3;
var ACTION_TIMEOUT_MS = 12e4;
var SCAN_TTL_MS = 1500;
var NON_WEB_PORTS = /* @__PURE__ */ new Set([1025, 1110, 3306, 5432, 6379, 11211, 27017, 33060]);
function run(cmd, args, timeout) {
  try {
    const host = timon.host.getHost();
    const r = host.containers && cmd === "docker" ? host.containers.cli(args, timeout) : host.exec(cmd, args, { timeout });
    return {
      ok: r.code === 0,
      out: r.stdout.trim(),
      err: r.stderr.trim()
    };
  } catch (err) {
    return { ok: false, out: "", err: err.message };
  }
}
var INSPECT_TMPL = [
  '{"id":{{json .Id}}',
  '"name":{{json .Name}}',
  '"state":{{json .State.Status}}',
  '"health":{{json (index .State "Health")}}',
  '"started":{{json .State.StartedAt}}',
  '"labels":{{json .Config.Labels}}',
  '"ports":{{json .NetworkSettings.Ports}}}'
].join(",");
var cache = null;
function scanContainers() {
  const now = Date.now();
  if (cache && now - cache.at < SCAN_TTL_MS) return cache.containers;
  const store = (containers) => {
    cache = { at: now, containers };
    return containers;
  };
  const ids = run("docker", ["ps", "-a", "--format", "{{.ID}}"], INSPECT_TIMEOUT_MS);
  if (!ids.ok) return store(null);
  const list = ids.out.split("\n").map((s) => s.trim()).filter(Boolean);
  if (!list.length) return store([]);
  const inspected = run(
    "docker",
    ["inspect", "--format", INSPECT_TMPL, ...list],
    INSPECT_TIMEOUT_MS
  );
  const out = [];
  for (const line of inspected.out.split("\n")) {
    if (!line.startsWith("{")) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
    }
  }
  if (!out.length && !inspected.ok) return store(null);
  return store(out);
}
function stripTrailingSlash(cwd) {
  return cwd.replace(/\/+$/, "") || cwd;
}
function belongsTo(c, cwd) {
  const dir = c.labels?.["com.docker.compose.project.working_dir"];
  if (!dir) return false;
  return dir === cwd || dir.startsWith(cwd + sep);
}
function hostsFromRule(rule) {
  const out = [];
  const re = /Host\(([^)]*)\)/g;
  let m;
  while ((m = re.exec(rule)) !== null) {
    for (const raw of (m[1] ?? "").split(",")) {
      const host = raw.trim().replace(/^[`'"]|[`'"]$/g, "");
      if (host) out.push(host);
    }
  }
  return out;
}
function urlScore(url) {
  const https = url.startsWith("https://");
  const host = url.replace(/^https?:\/\//, "").split("/")[0] ?? "";
  const depth = (host.match(/\./g) ?? []).length;
  const base = url.includes(".localhost") ? https ? 100 : 90 : url.startsWith("http://localhost:") ? 50 : url.includes(".ts.net") ? 20 : https ? 40 : 30;
  return base - depth;
}
function bestUrl(urls) {
  let best = null;
  for (const u of urls) if (!best || urlScore(u) > urlScore(best)) best = u;
  return best;
}
function traefikUrls(labels) {
  const routers = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(labels)) {
    const m = /^traefik\.http\.routers\.([^.]+)\.(rule|tls|entrypoints)$/.exec(key);
    if (!m) continue;
    const name = m[1] ?? "";
    const field = m[2];
    const entry = routers.get(name) ?? { hosts: [], tls: false };
    if (field === "rule") entry.hosts.push(...hostsFromRule(value));
    else if (field === "tls" && value === "true") entry.tls = true;
    else if (field === "entrypoints" && /websecure/.test(value)) entry.tls = true;
    routers.set(name, entry);
  }
  const urls = [];
  for (const { hosts, tls } of routers.values()) {
    for (const host of hosts) urls.push(`${tls ? "https" : "http"}://${host}`);
  }
  return urls;
}
function portInfo(ports) {
  const labelsOut = [];
  const urls = [];
  for (const [priv, bindings] of Object.entries(ports ?? {})) {
    if (!bindings?.length) continue;
    const privPort = Number(priv.split("/")[0]);
    for (const b of bindings) {
      if (!b.HostPort) continue;
      const label = `${b.HostPort}→${privPort}`;
      if (!labelsOut.includes(label)) labelsOut.push(label);
      if (!NON_WEB_PORTS.has(privPort)) urls.push(`http://localhost:${b.HostPort}`);
    }
  }
  return { labels: labelsOut, urls };
}
function toContainer(c, slug) {
  const labels = c.labels ?? {};
  const { labels: ports, urls: portUrls } = portInfo(c.ports);
  const started = Date.parse(c.started);
  const service = labels["com.docker.compose.service"] ?? null;
  return {
    id: c.id.slice(0, 12),
    name: c.name.replace(/^\//, ""),
    service,
    state: c.state,
    health: c.health?.Status ?? null,
    // Docker writes a zero date (`0001-01-01…`) as long as the container has
    // never started: it parses without an error but means nothing.
    started_at: Number.isFinite(started) && started > 0 ? started : null,
    url: bestUrl([...traefikUrls(labels), ...portUrls]),
    ports,
    building: isBuilding(slug, service ?? void 0),
    build_error: getBuildError(slug, service ?? void 0)
  };
}
function buildStatus(slug, containers) {
  const resolved = timon.projects.resolveProjectCwd(slug);
  const cwd = resolved.cwd ? stripTrailingSlash(resolved.cwd) : null;
  const empty = {
    slug,
    cwd,
    ...timon.projects.reportOf(resolved),
    project: null,
    containers: [],
    url: null,
    building: false,
    build_error: null
  };
  if (!cwd) return { ...empty, cwd: null, state: "no-cwd" };
  if (containers === null) return { ...empty, state: "no-docker" };
  const mine = containers.filter((c) => belongsTo(c, cwd)).map((c) => toContainer(c, slug));
  if (!mine.length) return { ...empty, state: "none" };
  mine.sort((a, b) => (a.service ?? a.name).localeCompare(b.service ?? b.name));
  const up = mine.filter((c) => c.state === "running").length;
  const state = up === 0 ? "stopped" : up === mine.length ? "running" : "partial";
  const project = containers.find((c) => belongsTo(c, cwd))?.labels?.["com.docker.compose.project"] ?? null;
  return {
    slug,
    state,
    cwd,
    ...timon.projects.reportOf(resolved),
    project,
    containers: mine,
    building: isBuilding(slug) || mine.some((c) => c.building),
    build_error: getBuildError(slug),
    // A URL only makes sense if something listens on it: Traefik does not route
    // to a stopped container, a dead link is worth less than no link.
    url: bestUrl(mine.filter((c) => c.state === "running").map((c) => c.url ?? "").filter(Boolean))
  };
}
function composeArgs(cwd, project) {
  if (!cwd || !project) return null;
  const raw = scanContainers();
  const owner = raw?.find((c) => belongsTo(c, cwd));
  const files = (owner?.labels?.["com.docker.compose.project.config_files"] ?? "").split(",").map((f) => f.trim()).filter((f) => f && existsSync(f));
  if (!files.length) return null;
  const args = ["compose"];
  for (const f of files) args.push("-f", f);
  args.push("-p", project);
  return args;
}
function getStatus(slug) {
  return buildStatus(slug, scanContainers());
}
function listStatuses() {
  const containers = scanContainers();
  return timon.projects.listProjects().map((slug) => buildStatus(slug, containers)).sort((a, b) => a.slug.localeCompare(b.slug));
}
function isDockerAction(v) {
  return v === "start" || v === "stop" || v === "restart";
}
var builds = /* @__PURE__ */ new Map();
var buildErrors = /* @__PURE__ */ new Map();
var BUILD_ERROR_TTL_MS = 2e4;
function buildKey(slug, service) {
  return service ? `${slug}:${service}` : slug;
}
function isBuilding(slug, service) {
  return builds.has(buildKey(slug, service)) || !service && [...builds.keys()].some((k) => k.startsWith(`${slug}:`));
}
function getBuildError(slug, service) {
  return buildErrors.get(buildKey(slug, service)) ?? null;
}
function setBuildError(key, message) {
  buildErrors.set(key, message);
  setTimeout(() => buildErrors.delete(key), BUILD_ERROR_TTL_MS);
}
function rebuild(slug, target) {
  const status = getStatus(slug);
  if (status.state === "no-cwd") throw new Error(`project has no usable working directory${status.cwd_error ? ` (${status.cwd_error})` : ""}`);
  if (status.state === "no-docker") throw new Error("docker injoignable");
  if (!status.containers.length) throw new Error("no container for this project");
  let service;
  if (target) {
    const found = status.containers.find((c) => c.id === target || c.name === target);
    if (!found) throw new Error(`unknown container for this project: ${target}`);
    if (!found.service) throw new Error("container outside compose: cannot rebuild");
    service = found.service;
  }
  const key = buildKey(slug, service);
  if (builds.has(key)) throw new Error("a rebuild is already running");
  const composePrefix = composeArgs(status.cwd, status.project);
  if (!composePrefix) throw new Error("no compose files found for this project");
  const args = [...composePrefix, "up", "-d", "--build"];
  if (service) args.push(service);
  builds.set(key, { startedAt: Date.now() });
  buildErrors.delete(key);
  cache = null;
  const child = timon.host.getHost().spawn("docker", args, { stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    stderr += chunk.toString();
    if (stderr.length > 4e3) stderr = stderr.slice(-4e3);
  });
  child.on("exit", (code) => {
    builds.delete(key);
    cache = null;
    if (code !== 0) setBuildError(key, stderr.trim().split("\n").slice(-10).join("\n") || `docker exited with code ${code}`);
  });
  child.on("error", (err) => {
    builds.delete(key);
    cache = null;
    setBuildError(key, err.message);
  });
}
function act(slug, action, target) {
  const status = getStatus(slug);
  if (status.state === "no-cwd") throw new Error(`project has no usable working directory${status.cwd_error ? ` (${status.cwd_error})` : ""}`);
  if (status.state === "no-docker") throw new Error("docker injoignable");
  if (!status.containers.length) throw new Error("no container for this project");
  const compose = composeArgs(status.cwd, status.project);
  let args;
  let service = null;
  if (target) {
    const found = status.containers.find((c) => c.id === target || c.name === target);
    if (!found) throw new Error(`unknown container for this project: ${target}`);
    args = [action, found.id];
    service = found.service;
  } else {
    args = compose ? [...compose, action] : [
      action,
      ...status.containers.map((c) => c.id)
    ];
  }
  const r = run("docker", args, ACTION_TIMEOUT_MS);
  cache = null;
  if (!r.ok) {
    const network = action === "stop" ? null : missingNetwork(r.err);
    if (network) return recreateOnCurrentNetworks(slug, network, compose, target ? service : null, Boolean(target));
    throw new Error(r.err || `docker ${action} failed`);
  }
  return getStatus(slug);
}
function missingNetwork(stderr) {
  const m = /network\s+["']?([^\s"']+)["']?\s+not found/i.exec(stderr);
  return m?.[1] ?? null;
}
function recreateOnCurrentNetworks(slug, network, compose, service, targeted) {
  const gone = `Docker network "${network}" no longer exists: these containers were created on it and cannot start until they are recreated.`;
  if (!compose || targeted && !service) {
    throw new Error(`${gone} Run \`docker compose up -d\` in the project directory to recreate them on the current networks.`);
  }
  const up = run("docker", [...compose, "up", "-d", ...service ? [service] : []], ACTION_TIMEOUT_MS);
  cache = null;
  if (!up.ok) {
    throw new Error(`${gone} Recreating them with \`docker compose up -d\` failed too: ${up.err || "unknown error"}. Check the networks declared in the compose file, then click Rebuild.`);
  }
  return getStatus(slug);
}

// src/routes.ts
var READ_DOCKER = ["projects:manage", "widget:docker-supervision", "plugin:docker-supervision", "plugin:@timon/docker-supervision", "page:/agents"];
function registerRoutes(app) {
  const { rejectIfDenied, rejectUnlessAny, viewerFromRequest } = timon.identity;
  const { apiError } = timon.kit;
  app.get("/api/docker", (req, res) => {
    if (rejectUnlessAny(req, res, READ_DOCKER)) return;
    const visible = timon.projects.visibleProjectSlugs(viewerFromRequest(req));
    try {
      res.json({ services: listStatuses().filter((s) => visible === null || visible.has(s.slug)) });
    } catch (err) {
      res.status(500).json(apiError("docker_status_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/docker/:slug", (req, res) => {
    if (rejectUnlessAny(req, res, READ_DOCKER)) return;
    try {
      res.json({ docker: getStatus(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("docker_status_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/docker/:slug/rebuild", (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    const body = req.body ?? {};
    const target = typeof body.container === "string" && body.container ? body.container : void 0;
    try {
      rebuild(req.params.slug, target);
      res.json({ started: true });
    } catch (err) {
      res.status(400).json(apiError("docker_rebuild_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/docker/:slug/:action", (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    const { action } = req.params;
    if (!isDockerAction(action)) {
      res.status(400).json(apiError("docker_action_invalid", "action must be start|stop|restart"));
      return;
    }
    const body = req.body ?? {};
    const target = typeof body.container === "string" && body.container ? body.container : void 0;
    try {
      res.json({ docker: act(req.params.slug, action, target) });
    } catch (err) {
      res.status(400).json(apiError("docker_action_failed", err.message, { detail: err.message }));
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
