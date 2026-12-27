// src/forge-proposals-api.ts
import { apiErrorMessage, parseApiError, t } from "@timon/ui";
var PROPOSAL_BODY_LIMIT = 8e3;
function bodyProblem(body) {
  if (body.trim().length === 0) return "empty";
  if (body.length > PROPOSAL_BODY_LIMIT) return "tooLong";
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(body)) return "control";
  if (body.includes("<!-- timon-proposal:")) return "marker";
  return null;
}
function isEditable(p) {
  return p.editable ?? p.kind === "comment";
}
var text = (v) => typeof v === "string" && v.length > 0;
function branchUpdateDetails(p) {
  const d = p.kind === "update_branch" ? p.details : null;
  if (!d || !text(d.expected_head_sha) || !text(d.base_ref) || !text(d.head_ref)) return null;
  return {
    expected_head_sha: d.expected_head_sha,
    base_ref: d.base_ref,
    head_ref: d.head_ref,
    head_repository: text(d.head_repository) ? d.head_repository : null
  };
}
function issueCloseDetails(p) {
  const d = p.kind === "close_issue" ? p.details : null;
  return d && (d.reason === "not_planned" || d.reason === "duplicate") ? { reason: d.reason } : null;
}
function branchDeleteDetails(p) {
  const d = p.kind === "delete_branch" ? p.details : null;
  return d && text(d.branch) && text(d.head_sha) ? { branch: d.branch, head_sha: d.head_sha } : null;
}
function conflictPushDetails(p) {
  const d = p.kind === "conflict_push" ? p.details : null;
  if (!d || !text(d.commit_sha) || !text(d.expected_head_sha) || !text(d.head_repository) || !text(d.head_ref) || !text(d.base_ref)) return null;
  const files = Array.isArray(d.files) ? d.files.filter(text) : [];
  return {
    commit_sha: d.commit_sha,
    expected_head_sha: d.expected_head_sha,
    head_repository: d.head_repository,
    head_ref: d.head_ref,
    base_ref: d.base_ref,
    files,
    push_host: text(d.push_host) ? d.push_host : null,
    push_repository: text(d.push_repository) ? d.push_repository : null,
    push_url: text(d.push_url) ? d.push_url : null
  };
}
function isPending(p) {
  return p.state === "draft" || p.state === "failed";
}
var base = (project) => `/api/ui/projects/${encodeURIComponent(project)}/forge-proposals`;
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
function listProposals(project, fetchImpl = fetch) {
  return call(base(project), void 0, (b) => b?.proposals ?? [], fetchImpl);
}
function getProposal(project, id, fetchImpl = fetch) {
  return call(`${base(project)}/${encodeURIComponent(id)}`, void 0, proposalOf, fetchImpl);
}
function createProposal(project, target, body, fetchImpl = fetch) {
  return call(base(project), json("POST", { kind: "comment", target, body }), proposalOf, fetchImpl);
}
function editProposal(project, id, body, fetchImpl = fetch) {
  return call(`${base(project)}/${encodeURIComponent(id)}`, json("PATCH", { body }), proposalOf, fetchImpl);
}
function publishRefusal(code) {
  return code === "forge_conflict_changed" ? t("forgePublish.conflictChanged") : null;
}
function publishProposal(project, id, body, fetchImpl = fetch) {
  return call(`${base(project)}/${encodeURIComponent(id)}/publish`, json("POST", { body }), proposalOf, fetchImpl, publishRefusal);
}
function discardProposal(project, id, fetchImpl = fetch) {
  return call(`${base(project)}/${encodeURIComponent(id)}/discard`, json("POST", {}), proposalOf, fetchImpl);
}
async function projectAccount(project, fetchImpl = fetch) {
  const out = await call(
    `/api/ui/projects/${encodeURIComponent(project)}/integration`,
    void 0,
    (b) => ({ account: b?.integration?.account ?? null }),
    fetchImpl
  );
  return out.ok ? out.value.account : null;
}
var same = (a, b) => a.toLowerCase() === b.toLowerCase();
var PR_REPO = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/\d+$/;
function proposalsForLanding(proposals, landing) {
  const repo = landing.pr_url ? PR_REPO.exec(landing.pr_url)?.[1] ?? null : null;
  const issues = landing.links?.issues ?? [];
  return proposals.filter((p) => isPending(p) && p.project === landing.project && (p.target.type === "pull" ? landing.pr_number === p.target.number && repo !== null && same(repo, p.repo) : issues.some((i) => i.number === p.target.number && same(i.repo, p.repo))));
}
function proposalsForPull(proposals, repo, pull) {
  const issues = pull.links?.issues ?? [];
  return proposals.filter((p) => isPending(p) && same(p.repo, repo) && (p.target.type === "pull" ? p.target.number === pull.number : issues.some((i) => i.number === p.target.number && same(i.repo, p.repo))));
}
function waitingCount(rows) {
  return new Set(rows.flatMap((row) => row.map((p) => p.id))).size;
}

export {
  PROPOSAL_BODY_LIMIT,
  bodyProblem,
  isEditable,
  branchUpdateDetails,
  issueCloseDetails,
  branchDeleteDetails,
  conflictPushDetails,
  isPending,
  listProposals,
  getProposal,
  createProposal,
  editProposal,
  publishRefusal,
  publishProposal,
  discardProposal,
  projectAccount,
  proposalsForLanding,
  proposalsForPull,
  waitingCount
};
