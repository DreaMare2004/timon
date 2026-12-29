// src/forge-branch-api.ts
import { apiErrorMessage, parseApiError, t } from "@timon/ui";
var pulls = (project) => `/api/ui/projects/${encodeURIComponent(project)}/pull-requests`;
var conflicts = (project) => `/api/ui/projects/${encodeURIComponent(project)}/forge-conflicts`;
async function call(url, init, pick, fetchImpl, wording) {
  try {
    const res = await fetchImpl(url, init ?? { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, message: wording?.(parseApiError(body)?.code ?? null) ?? apiErrorMessage(body, { status: res.status }) };
    const value = pick(body);
    return value === void 0 || value === null ? { ok: false, message: apiErrorMessage(null) } : { ok: true, value };
  } catch {
    return { ok: false, message: apiErrorMessage(null) };
  }
}
var json = (method, body) => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
});
var proposalOf = (b) => b?.proposal;
var conflictOf = (b) => b?.conflict;
function proposeBranchUpdate(project, number, fetchImpl = fetch) {
  return call(`${pulls(project)}/${number}/update-branch`, json("POST", {}), proposalOf, fetchImpl);
}
function proposeAskContributor(project, number, fetchImpl = fetch) {
  return call(`${pulls(project)}/${number}/conflict/ask`, json("POST", {}), proposalOf, fetchImpl);
}
function prepareConflict(project, number, fetchImpl = fetch) {
  return call(`${pulls(project)}/${number}/conflict`, json("POST", {}), conflictOf, fetchImpl);
}
function getConflict(project, id, fetchImpl = fetch) {
  return call(`${conflicts(project)}/${encodeURIComponent(id)}`, void 0, (b) => {
    const body = b;
    return body?.conflict ? { conflict: body.conflict, diff: body.diff ?? null } : void 0;
  }, fetchImpl);
}
function resolveFile(project, id, path, resolution, fetchImpl = fetch) {
  return call(`${conflicts(project)}/${encodeURIComponent(id)}/files`, json("PUT", { path, ...resolution }), conflictOf, fetchImpl);
}
function suggestResolution(project, id, path, fetchImpl = fetch) {
  return call(`${conflicts(project)}/${encodeURIComponent(id)}/suggest`, json("POST", { path }), (b) => {
    const text = b?.text;
    return typeof text === "string" ? text : void 0;
  }, fetchImpl);
}
function proposeResolution(project, id, fetchImpl = fetch) {
  return call(`${conflicts(project)}/${encodeURIComponent(id)}/propose`, json("POST", {}), (b) => {
    const body = b;
    return body?.conflict && body.proposal && body.diff ? { conflict: body.conflict, proposal: body.proposal, diff: body.diff } : void 0;
  }, fetchImpl);
}
function discardConflict(project, id, fetchImpl = fetch) {
  return call(`${conflicts(project)}/${encodeURIComponent(id)}/discard`, json("POST", {}), (b) => b?.state, fetchImpl);
}
async function readContributorConflicts(project, fetchImpl = fetch) {
  const out = await call(`/api/ui/projects/${encodeURIComponent(project)}/integration`, void 0, (b) => {
    const i = b?.integration;
    if (!i) return void 0;
    if (i.mode !== "pr" || i.forge !== void 0 && i.forge !== "github") return { value: null };
    return { value: i.contributor_conflicts === "resolve" ? "resolve" : "ask" };
  }, fetchImpl);
  return out.ok ? { ok: true, value: out.value.value } : out;
}
function contributorConflictsRefusal(code) {
  return code === "person_required" ? t("contributorConflicts.personRequired") : null;
}
async function writeContributorConflicts(project, mode, fetchImpl = fetch) {
  return call(`/api/ui/projects/${encodeURIComponent(project)}/integration`, json("PUT", { contributor_conflicts: mode }), (b) => {
    const v = b?.integration?.contributor_conflicts;
    return v === "resolve" || v === "ask" ? v : void 0;
  }, fetchImpl, contributorConflictsRefusal);
}

export {
  proposeBranchUpdate,
  proposeAskContributor,
  prepareConflict,
  getConflict,
  resolveFile,
  suggestResolution,
  proposeResolution,
  discardConflict,
  readContributorConflicts,
  writeContributorConflicts
};
