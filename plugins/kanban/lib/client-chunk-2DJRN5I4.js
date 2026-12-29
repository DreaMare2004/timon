// src/project-integration-api.ts
import { refusalText } from "@timon/system";
import { apiErrorMessage } from "@timon/ui";
var base = (project) => `/api/ui/projects/${encodeURIComponent(project)}/integration`;
var json = (method, body) => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
});
async function call(url, init, pick, fetchImpl) {
  try {
    const res = await fetchImpl(url, init ?? { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, message: refusalText(body) ?? apiErrorMessage(body, { status: res.status }) };
    const value = pick(body);
    return value === void 0 ? { ok: false, message: apiErrorMessage(null) } : { ok: true, value };
  } catch {
    return { ok: false, message: apiErrorMessage(null) };
  }
}
var str = (v) => typeof v === "string" && v ? v : null;
function readOf(body) {
  const b = body;
  const i = b?.integration;
  if (!i || typeof i !== "object") return void 0;
  return {
    integration: {
      mode: i.mode === "pr" ? "pr" : "local",
      remote: str(i.remote) ?? "origin",
      target: str(i.target) ?? "main",
      forge: str(i.forge) ?? "github",
      account: str(i.account),
      gh_config_dir: str(i.gh_config_dir),
      branch_prefix: str(i.branch_prefix) ?? "feat/",
      remote_url: str(i.remote_url),
      ...typeof i.contributor_conflicts === "string" ? { contributor_conflicts: i.contributor_conflicts } : {}
    },
    configured: b?.configured === true,
    ...typeof b?.invalid === "string" ? { invalid: b.invalid } : {}
  };
}
function readIntegration(project, fetchImpl = fetch) {
  return call(base(project), void 0, readOf, fetchImpl);
}
function readLandingMode(project, fetchImpl = fetch) {
  return call(`${base(project)}/mode`, void 0, (body) => {
    const b = body;
    if (!b || b.mode !== "local" && b.mode !== "pr") return void 0;
    return {
      mode: b.mode,
      configured: b.configured === true,
      valid: b.valid !== false,
      ...typeof b.forgeReady === "boolean" ? { forgeReady: b.forgeReady } : {}
    };
  }, fetchImpl);
}
function saveIntegration(project, patch, fetchImpl = fetch) {
  return call(base(project), json("PUT", patch), readOf, fetchImpl);
}
function resetIntegration(project, fetchImpl = fetch) {
  return call(base(project), { method: "DELETE" }, readOf, fetchImpl);
}
var GH_CODES = ["gh_missing", "gh_failed", "timed_out", "unexpected_answer"];
function checkIntegration(project, draft, fetchImpl = fetch) {
  return call(`${base(project)}/check`, json("POST", draft ?? {}), (body) => {
    const b = body;
    if (!b || typeof b.ok !== "boolean") return void 0;
    const code = GH_CODES.find((c) => c === b.code) ?? null;
    return { ok: b.ok, login: str(b.login), expected: str(b.expected), code, reason: str(b.reason) };
  }, fetchImpl);
}
function listRemotes(project, fetchImpl = fetch) {
  return call(`/api/ui/git-remote/${encodeURIComponent(project)}/remotes`, void 0, (body) => {
    const remotes = body?.remotes;
    if (!Array.isArray(remotes)) return void 0;
    return remotes.filter((r) => !!r && typeof r.name === "string");
  }, fetchImpl);
}
var CHANGED = "timon:project-integration-changed";
function announceIntegrationChanged(project) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: { project } }));
}
function onIntegrationChanged(project, onChange) {
  if (typeof window === "undefined") return () => void 0;
  const listener = (e) => {
    if (e.detail?.project === project) onChange();
  };
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

export {
  readIntegration,
  readLandingMode,
  saveIntegration,
  resetIntegration,
  checkIntegration,
  listRemotes,
  announceIntegrationChanged,
  onIntegrationChanged
};
