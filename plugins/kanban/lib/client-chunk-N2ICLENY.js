import {
  PROPOSAL_BODY_LIMIT,
  branchDeleteDetails,
  branchUpdateDetails,
  conflictPushDetails,
  isPending,
  issueCloseDetails,
  publishRefusal
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import {
  safeHref
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  ExternalLink,
  LoaderCircle,
  Send
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-publish-dialog.tsx
import { createElement, Fragment, useState } from "react";
import { Textarea, useAccess } from "@timon/system";
import { Button, cn, Dialog, DialogContent, DialogDescription, DialogTitle, t, usePublishDialog } from "@timon/ui";
var ISLAND = "rounded-lg bg-foreground/[0.035]";
var CHIP = "inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[10.5px] font-medium";
var STATE_TONE = {
  pending: "bg-warning/10 text-warning",
  published: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  discarded: "bg-foreground/[0.06] text-muted-foreground",
  publishing: "bg-sky-500/15 text-sky-700 dark:text-sky-300"
};
function Row({ label, children }) {
  return /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-baseline justify-between gap-3 text-xs" }, /* @__PURE__ */ createElement("dt", { className: "shrink-0 text-muted-foreground" }, label), /* @__PURE__ */ createElement("dd", { className: "min-w-0 truncate text-right" }, children));
}
var shortSha = (sha) => sha.slice(0, 12);
function WriteDetails({ proposal }) {
  const update = branchUpdateDetails(proposal);
  if (update) {
    const branch2 = update.head_repository ? `${update.head_repository}:${update.head_ref}` : update.head_ref;
    return /* @__PURE__ */ createElement("dl", { "data-publish-update": "", className: "flex flex-col gap-2 rounded-md bg-background/60 px-3 py-2.5" }, /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.branch") }, /* @__PURE__ */ createElement("span", { title: branch2 }, branch2)), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.merges") }, t("forgePublish.update.mergesValue", { base: update.base_ref })), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.head") }, /* @__PURE__ */ createElement("span", { className: "tabular-nums", title: update.expected_head_sha }, shortSha(update.expected_head_sha))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.runs") }, t("forgePublish.update.runsValue")));
  }
  const close = issueCloseDetails(proposal);
  if (close) {
    return /* @__PURE__ */ createElement("dl", { "data-publish-close": close.reason, className: "flex flex-col gap-2 rounded-md bg-background/60 px-3 py-2.5" }, /* @__PURE__ */ createElement(Row, { label: t("forgePublish.closeIssue.as") }, t(`forgePublish.closeIssue.reason.${close.reason}`)), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.closeIssue.comment") }, t("forgePublish.closeIssue.commentValue")), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.runs") }, t("forgePublish.update.runsValue")));
  }
  const removal = branchDeleteDetails(proposal);
  if (removal) {
    return /* @__PURE__ */ createElement("dl", { "data-publish-delete-branch": "", className: "flex flex-col gap-2 rounded-md bg-background/60 px-3 py-2.5" }, /* @__PURE__ */ createElement(Row, { label: t("forgePublish.deleteBranch.branch") }, /* @__PURE__ */ createElement("span", { title: removal.branch }, removal.branch)), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.deleteBranch.head") }, /* @__PURE__ */ createElement("span", { className: "tabular-nums", title: removal.head_sha }, shortSha(removal.head_sha))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.deleteBranch.condition") }, t("forgePublish.deleteBranch.conditionValue")), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.update.runs") }, t("forgePublish.update.runsValue")));
  }
  const push = conflictPushDetails(proposal);
  if (!push) return null;
  const branch = `${push.head_repository}:${push.head_ref}`;
  return /* @__PURE__ */ createElement("dl", { "data-publish-push": "", className: "flex flex-col gap-2 rounded-md bg-background/60 px-3 py-2.5" }, /* @__PURE__ */ createElement(Row, { label: t("forgePublish.push.branch") }, /* @__PURE__ */ createElement("span", { title: branch }, branch)), push.push_host && push.push_repository && /* @__PURE__ */ createElement(Row, { label: t("forgePublish.push.to") }, /* @__PURE__ */ createElement("span", { "data-publish-push-to": "", title: push.push_url ?? void 0 }, t("forgePublish.push.toValue", { host: push.push_host, repository: push.push_repository }))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.push.commit") }, /* @__PURE__ */ createElement("span", { className: "tabular-nums", title: push.commit_sha }, shortSha(push.commit_sha))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.push.files") }, /* @__PURE__ */ createElement("span", { title: push.files.join("\n") }, t("forgePublish.push.filesValue", { count: push.files.length, base: push.base_ref }))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.push.head") }, /* @__PURE__ */ createElement("span", { className: "tabular-nums", title: push.expected_head_sha }, shortSha(push.expected_head_sha))));
}
function ProductPublishDialog() {
  const host = usePublishDialog();
  const [editing, setEditing] = useState(false);
  const publishRight = useAccess("forge:publish");
  if (!host) return null;
  const { proposal, target, repo, account, body, problem, busy, error, loading, editable } = host;
  const fresh = proposal === null;
  const open = fresh || isPending(proposal);
  const writing = open && editable && (fresh || editing);
  const kind = proposal?.kind ?? "comment";
  const hasComment = kind !== "update_branch" && kind !== "close_issue" && kind !== "delete_branch";
  const state = open || proposal.state === "draft" || proposal.state === "failed" ? "pending" : proposal.state;
  const where = t(target.type === "pull" ? "forgePublish.onPull" : "forgePublish.onIssue", { number: target.number });
  const href = safeHref(target.url);
  const canPublish = open && !loading && !problem && account !== null && busy === null && publishRight.allowed;
  const trigger = !proposal ? t("forgePublish.trigger.person") : proposal.trigger === "plugin" ? t("forgePublish.trigger.plugin", { plugin: proposal.plugin ?? "?" }) : t(`forgePublish.trigger.${proposal.trigger}`);
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (o) => {
    if (!o) host.close();
  } }, /* @__PURE__ */ createElement(DialogContent, { "data-publish-dialog": "", className: "flex max-h-[85vh] max-w-[900px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ createElement(DialogTitle, { className: "flex min-w-0 items-center gap-2 text-sm" }, /* @__PURE__ */ createElement(Send, { className: "size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement("span", { className: "truncate" }, t("forgePublish.title")), /* @__PURE__ */ createElement("span", { "data-publish-state": state, className: cn(CHIP, STATE_TONE[state]) }, t(`forgePublish.state.${state}`))), /* @__PURE__ */ createElement(DialogDescription, { className: "sr-only" }, t("forgePublish.description")), /* @__PURE__ */ createElement("div", { className: "grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_19rem]" }, /* @__PURE__ */ createElement("section", { className: cn(ISLAND, "flex min-h-0 min-w-0 flex-col gap-2 p-3"), "aria-label": where }, kind !== "comment" && proposal && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t(`forgePublish.heading.${kind}`, { where })), /* @__PURE__ */ createElement(WriteDetails, { proposal })), hasComment && /* @__PURE__ */ createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("forgePublish.commentOn", { where })), !hasComment ? null : loading ? /* @__PURE__ */ createElement("p", { className: "text-xs text-muted-foreground" }, t("landings.loading")) : writing ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    Textarea,
    {
      "data-publish-body": "",
      value: body,
      onChange: (e) => host.setBody(e.target.value),
      rows: 8,
      autoFocus: true,
      "aria-label": t("forgePublish.commentOn", { where }),
      className: "scrollbar-thin min-h-32 resize-y text-[12.5px] leading-relaxed"
    }
  ), /* @__PURE__ */ createElement("p", { className: cn("text-right text-[11px] tabular-nums", problem === "tooLong" ? "text-red-600 dark:text-red-400" : "text-muted-foreground") }, body.length, " / ", PROPOSAL_BODY_LIMIT)) : /* @__PURE__ */ createElement("div", { "data-publish-text": "", className: "scrollbar-thin max-h-[45vh] overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-background/60 px-3 py-2 text-[12.5px] leading-relaxed" }, body), proposal && proposal.trigger !== "person" && open && editable && /* @__PURE__ */ createElement("p", { className: "text-[11px] text-muted-foreground" }, t(proposal.trigger === "plugin" ? "forgePublish.preparedByPlugin" : "forgePublish.preparedHint")), problem && problem !== "empty" && writing && /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-red-600 dark:text-red-400" }, t(`forgePublish.problem.${problem}`)), proposal?.state === "failed" && proposal.error && !error && /* @__PURE__ */ createElement("p", { "data-publish-last-error": "", className: "text-[11.5px] text-red-600 dark:text-red-400" }, publishRefusal(proposal.error.code) ?? t("forgePublish.lastError", { reason: proposal.error.reason ?? proposal.error.code })), error && /* @__PURE__ */ createElement("p", { "data-publish-error": "", className: "text-[11.5px] text-red-600 dark:text-red-400" }, error)), /* @__PURE__ */ createElement("section", { className: cn(ISLAND, "flex min-w-0 flex-col gap-2 p-3"), "aria-label": t("forgePublish.whatLeaves") }, /* @__PURE__ */ createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("forgePublish.whatLeaves")), /* @__PURE__ */ createElement("dl", { className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement(Row, { label: t("forgePublish.where") }, href ? /* @__PURE__ */ createElement("a", { href, target: "_blank", rel: "noopener noreferrer", className: "text-primary underline-offset-2 hover:underline", title: `${repo ?? ""} · ${where}` }, repo ? `${repo} · ${where}` : where) : repo ? `${repo} · ${where}` : where), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.account") }, proposal?.account ?? account ?? /* @__PURE__ */ createElement("span", { "data-publish-no-account": "", className: "text-red-600 dark:text-red-400" }, loading ? "…" : t("forgePublish.noAccount"))), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.triggeredBy") }, trigger), /* @__PURE__ */ createElement(Row, { label: t("forgePublish.once") }, /* @__PURE__ */ createElement("span", { title: proposal?.key }, t("forgePublish.onceValue")))))), /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, proposal?.state === "published" && proposal.url && /* @__PURE__ */ createElement("a", { href: proposal.url, target: "_blank", rel: "noopener noreferrer", className: "mr-auto inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline" }, /* @__PURE__ */ createElement(ExternalLink, { className: "size-3.5", "aria-hidden": true }), t("forgePublish.openComment")), open ? /* @__PURE__ */ createElement(Fragment, null, fresh ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", "data-publish-cancel": "", onClick: host.close, disabled: busy !== null }, t("forgePublish.cancel")), /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", "data-publish-save": "", onClick: () => void host.save(), disabled: busy !== null || !!problem }, busy === "save" ? t("forgePublish.saving") : t("forgePublish.keep"))) : /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", "data-publish-discard": "", onClick: () => void host.discard(), disabled: busy !== null }, busy === "discard" ? t("forgePublish.discarding") : t(`forgePublish.discardKind.${kind}`)), !editable ? null : editing ? /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", "data-publish-save": "", onClick: () => {
    void host.save().then((ok) => {
      if (ok) setEditing(false);
    });
  }, disabled: busy !== null || !!problem }, busy === "save" ? t("forgePublish.saving") : t("forgePublish.save")) : /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", "data-publish-edit": "", onClick: () => setEditing(true), disabled: busy !== null || loading }, t("forgePublish.edit"))), /* @__PURE__ */ createElement(
    Button,
    {
      size: "sm",
      "data-publish-send": "",
      onClick: () => void host.publish(),
      disabled: !canPublish,
      title: account === null && !loading ? t("forgePublish.noAccount") : publishRight.denied ?? void 0
    },
    busy === "publish" ? /* @__PURE__ */ createElement(LoaderCircle, { className: "animate-spin", "aria-hidden": true }) : /* @__PURE__ */ createElement(Send, { "aria-hidden": true }),
    busy === "publish" ? t("forgePublish.publishing") : t(`forgePublish.publishKind.${kind}`)
  )) : /* @__PURE__ */ createElement(Button, { variant: "secondary", size: "sm", onClick: host.close }, t("forgePublish.close")))));
}

export {
  ProductPublishDialog
};
