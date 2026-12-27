import {
  CloudUpload,
  ExternalLink,
  GitBranch,
  GitRemoteCreateDialog,
  RefreshCw,
  Upload
} from "/api/ui/plugin-bundles/git/client-chunk-RG7VUJLS.js";
import {
  t
} from "/api/ui/plugin-bundles/git/client-chunk-6O7PQ5T2.js";

// src/git-line.tsx
import { Fragment, createElement, useEffect, useState } from "react";
import { responseErrorText, setGitRemote, toast, useAccess, useGit } from "@timon/system";
import { BrandMark, ProjectSignalAction, ProjectSignalLine, useProjectSignal } from "@timon/ui";

// src/git-readings.ts
function folderText(git) {
  const path = git.cwd_path ?? "";
  switch (git.cwd_error) {
    case "missing":
      return t("line.folderMissing", { path });
    case "denied":
      return t("line.folderDenied", { path, code: git.cwd_code ?? "" });
    case "not-a-directory":
      return t("line.folderNotDirectory", { path });
    default:
      return t("line.noFolder");
  }
}
function gitDetail(git) {
  if (!git) return "…";
  if (git.state === "no-cwd") return folderText(git);
  if (git.state === "not-a-repo") return t("line.notRepository");
  if (git.state === "no-remote") {
    return git.has_commits ? t("line.unpublishedLocalOnly") : t("line.unpublishedNoCommits");
  }
  const pending = git.ahead ?? 0;
  const namedRemote = git.remote_name && (git.remote_count > 1 || git.remote_name !== "origin") ? git.remote_name : null;
  return [
    git.branch ?? "—",
    pending > 0 ? t("line.pendingPush", { count: pending }) : t("line.upToDate", { age: "" }),
    namedRemote,
    git.dirty ? t("line.uncommitted", { count: git.dirty }) : null
  ].filter(Boolean).join(" · ");
}
function gitTone(git) {
  if (!git || git.state === "not-a-repo") return "neutral";
  if (git.state === "no-cwd") return git.cwd_error ? "attention" : "neutral";
  if (git.state === "no-remote") return git.has_commits ? "broken" : "neutral";
  return (git.ahead ?? 0) > 0 ? "attention" : "ok";
}
function gitLineText(git) {
  if (git.state === "no-cwd") return folderText(git);
  const dirty = git.dirty ? t("line.uncommitted", { count: git.dirty }) : null;
  if (git.state === "no-remote") {
    return [git.branch, git.has_commits ? t("line.unpublished") : t("line.unpublishedNoCommits"), dirty].filter(Boolean).join(" · ");
  }
  const ahead = git.ahead ?? 0;
  return [git.branch ?? "—", ahead > 0 ? `↑${ahead}` : t("line.upToDate", { age: "" }), dirty].filter(Boolean).join(" · ");
}
function hasRemote(git) {
  return git?.state === "ahead" || git?.state === "synced" || git?.state === "no-upstream";
}
function gitProblems(git, gestures) {
  const problems = [];
  if (!git) return problems;
  const ahead = git.ahead ?? 0;
  if (hasRemote(git) && ahead > 0) {
    problems.push({
      kind: "push",
      tone: "attention",
      count: ahead,
      order: 20,
      icon: gestures.icons.push,
      label: t("line.problem.push", { count: ahead }),
      action: { label: t("line.push", { count: ahead }), run: gestures.push, refusal: gestures.pushRefusal },
      groupLabel: (projects, total) => `${t("line.projectsToPush", { count: projects })} · ${t("line.commitsAcross", { count: total })}`
    });
  }
  if (git.state === "no-remote" && git.has_commits) {
    problems.push({
      kind: "unpublished",
      tone: "broken",
      order: 40,
      icon: gestures.icons.publish,
      label: t("line.problem.unpublished"),
      action: { label: t("line.createAndPush"), run: gestures.publish, refusal: gestures.publishRefusal },
      groupLabel: (projects) => t("line.projectsUnpublished", { count: projects })
    });
  }
  return problems;
}

// src/git-line.tsx
async function runGitAction(slug, action, body = {}) {
  const response = await fetch(`/api/ui/git-remote/${encodeURIComponent(slug)}/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(responseErrorText(j, `HTTP ${response.status}`));
  if (j.git) setGitRemote(slug, j.git);
}
function silent(git) {
  return !git || git.state === "not-a-repo" || git.state === "no-cwd" && !git.cwd_error;
}
function GitSignalLine() {
  const signal = useProjectSignal();
  const slug = signal?.project ?? null;
  const { data } = useGit("remote", slug);
  const git = data ?? null;
  const manage = useAccess("projects:manage");
  const [busy, setBusy] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [createError, setCreateError] = useState(null);
  async function act(action, body) {
    if (!slug) return false;
    setBusy(action);
    if (action === "create-remote") setCreateError(null);
    try {
      await runGitAction(slug, action, body);
      return true;
    } catch (e) {
      if (action === "create-remote") setCreateError(e.message);
      else toast.error(e.message);
      return false;
    } finally {
      setBusy(null);
    }
  }
  const openPublish = () => {
    setCreateError(null);
    setPublishing(true);
  };
  const pushRefusal = manage.denied ?? null;
  const publishRefusal = manage.denied ?? (!git?.gh_available ? t("line.ghMissing") : !git?.has_commits ? t("line.noCommit") : null);
  const problems = gitProblems(git, {
    push: () => act("push"),
    publish: openPublish,
    pushRefusal,
    publishRefusal,
    icons: { push: /* @__PURE__ */ createElement(Upload, { "aria-hidden": true }), publish: /* @__PURE__ */ createElement(CloudUpload, { "aria-hidden": true }) }
  });
  const report = signal?.report;
  useEffect(() => {
    report?.(problems);
  });
  if (!signal || silent(git) || !git) return null;
  const remote = hasRemote(git);
  const ahead = git.ahead ?? 0;
  const github = /github\.com/.test(git.remote ?? "");
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    ProjectSignalLine,
    {
      icon: github ? /* @__PURE__ */ createElement(BrandMark, { brand: "github" }) : /* @__PURE__ */ createElement(GitBranch, { "aria-hidden": true }),
      label: t("line.label"),
      text: gitLineText(git),
      detail: gitDetail(git),
      tone: gitTone(git)
    },
    remote && ahead > 0 && /* @__PURE__ */ createElement(
      ProjectSignalAction,
      {
        label: pushRefusal ?? t("line.push", { count: ahead }),
        tone: "attention",
        disabled: pushRefusal !== null,
        busy: busy === "push",
        onClick: () => void act("push")
      },
      /* @__PURE__ */ createElement(Upload, { "aria-hidden": true })
    ),
    remote && /* @__PURE__ */ createElement(
      ProjectSignalAction,
      {
        label: pushRefusal ?? t("line.fetch"),
        disabled: pushRefusal !== null,
        busy: busy === "fetch",
        onClick: () => void act("fetch")
      },
      /* @__PURE__ */ createElement(RefreshCw, { "aria-hidden": true })
    ),
    git.state === "no-remote" && git.has_commits && /* @__PURE__ */ createElement(
      ProjectSignalAction,
      {
        label: publishRefusal ?? t("line.createAndPush"),
        tone: "broken",
        disabled: publishRefusal !== null,
        busy: busy === "create-remote",
        onClick: openPublish
      },
      /* @__PURE__ */ createElement(CloudUpload, { "aria-hidden": true })
    ),
    git.remote_web && /* @__PURE__ */ createElement(ProjectSignalAction, { label: t("line.open"), href: git.remote_web }, /* @__PURE__ */ createElement(ExternalLink, { "aria-hidden": true }))
  ), /* @__PURE__ */ createElement(
    GitRemoteCreateDialog,
    {
      open: publishing,
      onOpenChange: setPublishing,
      defaultName: git.default_repo_name ?? signal.project,
      branch: git.branch,
      commits: git.ahead,
      ghAccount: git.gh_account,
      busy: busy === "create-remote",
      error: createError,
      onSubmit: async (options) => {
        if (await act("create-remote", options)) setPublishing(false);
      }
    }
  ));
}
export {
  GitSignalLine
};
