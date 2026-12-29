// src/landing-api.ts
import { refusalText } from "@timon/system";
import { apiErrorMessage } from "@timon/ui";
var REPAIR_KINDS = ["conflict", "checks", "comments"];
var NO_LINKS = { todos: [], issues: [], series_id: null, pilot_mission_id: null };
var CHECKS_REFRESH_MS = 6e4;
async function answer(res, pick) {
  const body = await res.json().catch(() => null);
  return res.ok ? { ok: true, value: pick(body) } : { ok: false, message: apiErrorMessage(body, { status: res.status }) };
}
function failure() {
  return { ok: false, message: apiErrorMessage(null) };
}
var BASE = "/api/ui/kanban/landings";
async function listLandings(project, fetchImpl = fetch) {
  const query = project ? `?project=${encodeURIComponent(project)}` : "";
  try {
    return await answer(await fetchImpl(`${BASE}${query}`, { cache: "no-store" }), (b) => b.landings ?? []);
  } catch {
    return failure();
  }
}
async function getLanding(id, fetchImpl = fetch) {
  try {
    const out = await answer(await fetchImpl(`${BASE}/${encodeURIComponent(id)}`, { cache: "no-store" }), (b) => b.landing);
    return out.ok && !out.value ? failure() : out;
  } catch {
    return failure();
  }
}
async function refreshLandingChecks(id, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/checks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}"
    });
    return await answer(res, (b) => b.landing);
  } catch {
    return failure();
  }
}
async function requestLandingRepair(id, kind, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/repairs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind })
    });
    return await answer(res, (b) => b.landing);
  } catch {
    return failure();
  }
}
async function landJob(id, request = {}, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/land`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request)
    });
    const body = await res.json().catch(() => null);
    const b = body ?? {};
    if (res.ok) {
      return {
        ok: true,
        outcome: b.outcome === "pull_request" ? "pull_request" : "merged",
        already: b.already === true,
        pr_url: typeof b.pr_url === "string" ? b.pr_url : null,
        updated: typeof b.updated === "object" && b.updated !== null,
        landing: b.landing ?? null
      };
    }
    return {
      ok: false,
      code: typeof b.code === "string" ? b.code : null,
      message: refusalText(body) ?? apiErrorMessage(body, { status: res.status }),
      files: Array.isArray(b.files) ? b.files.filter((f) => typeof f === "string") : []
    };
  } catch {
    return { ok: false, code: null, message: apiErrorMessage(null), files: [] };
  }
}
function landsInPlace(landing) {
  return landing.remote === "";
}
function waitingTodos(landing) {
  return (landing.links?.todos ?? []).filter((todo) => todo.status !== "done").length;
}
async function previewLanding(id, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/preview`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}"
    });
    return await answer(res, (b) => b);
  } catch {
    return failure();
  }
}
function landingsToRefresh(landings) {
  return landings.filter((l) => l.state === "open" && (l.checks === null || l.checks_running));
}
function diffLineKind(line) {
  if (line.startsWith("@@")) return "hunk";
  if (line.startsWith("+++") || line.startsWith("---") || line.startsWith("diff --git") || line.startsWith("index ") || line.startsWith("new file") || line.startsWith("deleted file") || line.startsWith("Binary files") || line.startsWith("similarity") || line.startsWith("old mode") || line.startsWith("new mode")) return "meta";
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "del";
  return "context";
}
function patchBody(patch) {
  const lines = patch.split("\n");
  const first = lines.findIndex((l) => l.startsWith("@@") || l.startsWith("Binary files"));
  return first === -1 ? lines : lines.slice(first);
}
var LANDING_GROUPS = ["attention", "review", "progress", "kept", "landed"];
var LANDED_WINDOW_MS = 7 * 24 * 60 * 60 * 1e3;
function landingGroup(landing, now) {
  const recent = now - landing.updated_at <= LANDED_WINDOW_MS;
  switch (landing.state) {
    case "branch":
      return landing.kept ? "kept" : "progress";
    case "merged":
      return recent ? "landed" : null;
    // A kept job's ideas still wait for it: it stays until it is landed.
    case "closed":
      return recent || landing.kept === true ? "attention" : null;
    case "open": {
      const checks = landing.checks;
      const failing = !!checks && checks.counts.fail > 0;
      const conflict = landing.conflict === true || checks?.mergeable === "conflicting";
      return failing || conflict || checks?.review === "changes_requested" ? "attention" : "review";
    }
  }
}
function groupLandings(landings, now) {
  const byGroup = /* @__PURE__ */ new Map();
  for (const landing of landings) {
    const group = landingGroup(landing, now);
    if (!group) continue;
    byGroup.set(group, [...byGroup.get(group) ?? [], landing]);
  }
  return LANDING_GROUPS.filter((group) => byGroup.has(group)).map((group) => ({ group, landings: byGroup.get(group).sort((a, b) => b.updated_at - a.updated_at) }));
}
function canRepair(landing) {
  const r = landing.repairs;
  return !!r && landing.state === "open" && r.running === null && r.used < r.max;
}
function repairsNeeded(landing) {
  const needs = landing.state === "open" ? landing.repairs?.needs ?? [] : [];
  return REPAIR_KINDS.filter((k) => needs.includes(k));
}
function mainRepair(landing) {
  return canRepair(landing) ? repairsNeeded(landing)[0] ?? null : null;
}
function repairsSpent(landing) {
  const r = landing.repairs;
  return !!r && r.running === null && r.used >= r.max && repairsNeeded(landing).length > 0;
}
function landable(landing) {
  return landing.kept === true && (landing.state === "branch" || landing.state === "closed");
}
function pushable(landing) {
  return landing.state === "open" && (landing.ahead ?? 0) > 0;
}
var KEPT_REFRESH_MS = 6e4;
function followsKept(landings) {
  return landings.some((l) => landable(l) || l.state === "open");
}
function landingAction(landing) {
  if (landable(landing)) return "land";
  if (mainRepair(landing)) return "repair";
  if (pushable(landing)) return "push";
  return (landing.state === "merged" || landing.state === "closed") && landing.pr_url ? "openPr" : "preview";
}
function findLanding(landings, branch) {
  return [...landings].filter((l) => l.branch === branch).sort((a, b) => b.updated_at - a.updated_at)[0] ?? null;
}

export {
  NO_LINKS,
  CHECKS_REFRESH_MS,
  listLandings,
  getLanding,
  refreshLandingChecks,
  requestLandingRepair,
  landJob,
  landsInPlace,
  waitingTodos,
  previewLanding,
  landingsToRefresh,
  diffLineKind,
  patchBody,
  groupLandings,
  canRepair,
  repairsNeeded,
  mainRepair,
  repairsSpent,
  landable,
  pushable,
  KEPT_REFRESH_MS,
  followsKept,
  landingAction,
  findLanding
};
