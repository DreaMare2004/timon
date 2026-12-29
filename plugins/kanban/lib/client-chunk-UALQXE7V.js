import {
  NO_LINKS,
  diffLineKind,
  landJob,
  landsInPlace,
  mainRepair,
  patchBody,
  previewLanding,
  repairsSpent,
  requestLandingRepair
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import {
  safeHref
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  ArrowUpToLine,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDot,
  CircleMinus,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  GitPullRequestArrow,
  LoaderCircle,
  MessageSquare,
  MessageSquareText,
  RefreshCw,
  Wrench
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/landing-preview-dialog.tsx
import { createElement as createElement3, Fragment, useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger, WidgetButton, widgetButtonClass } from "@timon/system";
import { cn as cn2, Dialog, DialogContent, DialogDescription, DialogTitle, Input, t as t3, useJobDialog } from "@timon/ui";

// src/landing-land.tsx
import { createElement } from "react";
import { toast } from "@timon/system";
import { confirmAction, t } from "@timon/ui";
function landLabel(landing) {
  if (landsInPlace(landing)) return t("landings.land.merge", { target: landing.target });
  return t(landing.state === "closed" ? "landings.land.reopenPr" : "landings.land.openPr");
}
function LandIcon({ landing, busy = false, className = "size-3.5" }) {
  if (busy) return /* @__PURE__ */ createElement(LoaderCircle, { className: `${className} animate-spin`, "aria-hidden": true });
  const Icon = landsInPlace(landing) ? GitMerge : GitPullRequestArrow;
  return /* @__PURE__ */ createElement(Icon, { className, "aria-hidden": true });
}
function pushLabel() {
  return t("landings.land.push");
}
function PushIcon({ busy = false, className = "size-3.5" }) {
  if (busy) return /* @__PURE__ */ createElement(LoaderCircle, { className: `${className} animate-spin`, "aria-hidden": true });
  return /* @__PURE__ */ createElement(ArrowUpToLine, { className, "aria-hidden": true });
}
function landBlocked(landing, denied) {
  if (denied) return denied;
  const running = landing.under_way ?? 0;
  return running > 0 ? t("landings.land.underWay", { count: running }) : null;
}
function titleFromBranch(branch) {
  const slug = branch.slice(branch.indexOf("/") + 1).replace(/[-_]+/g, " ").trim();
  return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : branch;
}
function prTitle(landing) {
  return landing.pr_title?.trim() || titleFromBranch(landing.branch);
}
function landRefusal(landing, out) {
  if (out.code === "landing_conflict" && out.files.length > 0) {
    return t("landings.land.conflict", { target: landing.target, files: out.files.join(", ") });
  }
  return out.message;
}
async function askLand(landing, commits, request = {}, opts = {}) {
  const local = landsInPlace(landing);
  const vars = { branch: landing.branch, target: landing.target };
  const sent = local || request.title?.trim() ? request : { ...request, title: prTitle(landing) };
  const lines = [];
  if (!local && sent.title) lines.push(t("landings.land.prTitle", { title: sent.title }));
  if (commits !== null) lines.push(t("landings.land.commits", { count: commits, target: landing.target }));
  if (!local && opts.editHint) lines.push(t("landings.land.editTitle", { preview: t("landings.preview") }));
  const confirmTitle = local ? "landings.land.confirmMerge" : landing.state === "closed" ? "landings.land.confirmReopen" : "landings.land.confirmPr";
  const yes = await confirmAction({
    title: t(confirmTitle, vars),
    ...lines.length > 0 ? { description: lines.join("\n") } : {},
    confirmLabel: landLabel(landing)
  });
  if (!yes) return null;
  const out = await landJob(landing.id, sent);
  if (!out.ok) {
    toast.error(t(local ? "landings.land.notMerged" : "landings.land.notOpened"), { description: landRefusal(landing, out) });
    return null;
  }
  if (out.outcome === "merged") toast.success(t("landings.land.merged", vars));
  else toast.success(t("landings.land.prOpened"), out.pr_url ? { description: out.pr_url } : void 0);
  return out.landing;
}
async function askPush(landing) {
  const yes = await confirmAction({
    title: t("landings.land.confirmPush", { branch: landing.branch }),
    description: t("landings.land.pushCommits", { count: landing.ahead ?? 0 }),
    confirmLabel: pushLabel()
  });
  if (!yes) return null;
  const out = await landJob(landing.id);
  if (!out.ok) {
    toast.error(t("landings.land.notPushed"), { description: out.message });
    return null;
  }
  toast.success(t(out.updated ? "landings.land.pushed" : "landings.land.nothingToPush"));
  return out.landing;
}

// src/landing-repair.tsx
import { createElement as createElement2 } from "react";
import { toast as toast2 } from "@timon/system";
import { cn, t as t2 } from "@timon/ui";
var ICONS = { checks: Wrench, comments: MessageSquareText, conflict: GitMerge };
function RepairIcon({ kind, className = "size-3.5" }) {
  const Icon = ICONS[kind];
  return /* @__PURE__ */ createElement2(Icon, { className, "aria-hidden": true });
}
function repairLabel(kind) {
  return t2(`landings.repair.${kind}`);
}
function repairHint(kind, landing) {
  return t2(`landings.repair.hint.${kind}`, { target: landing.target });
}
async function askRepair(landing, kind) {
  const out = await requestLandingRepair(landing.id, kind);
  if (!out.ok) {
    toast2.error(t2("landings.repair.notStarted"), { description: out.message });
    return null;
  }
  toast2.success(t2("landings.repair.started"), { description: repairLabel(kind) });
  return out.value;
}
var CHIP = "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-medium tabular-nums";
function RepairChip({ landing }) {
  const r = landing.repairs;
  if (!r || r.used === 0 || landing.state !== "open") return null;
  const counts = { used: r.used, max: r.max };
  if (r.running) {
    const title = t2("landings.repair.runningTitle", { kind: repairLabel(r.running.kind), ...counts });
    return /* @__PURE__ */ createElement2("span", { "data-repair-chip": "running", title, className: cn(CHIP, "bg-warning/10 text-warning") }, /* @__PURE__ */ createElement2(LoaderCircle, { className: "size-3 animate-spin [animation-duration:2s]", "aria-hidden": true }), t2("landings.repair.running", counts));
  }
  const spent = repairsSpent(landing);
  return /* @__PURE__ */ createElement2(
    "span",
    {
      "data-repair-chip": spent ? "spent" : "used",
      title: spent ? t2("landings.repair.spentTitle", counts) : r.last ? t2(`landings.repair.last.${r.last.state}`) : void 0,
      className: cn(CHIP, spent ? "bg-red-500/15 text-red-700 dark:text-red-300" : "bg-foreground/[0.06] text-muted-foreground")
    },
    /* @__PURE__ */ createElement2(Wrench, { className: "size-3", "aria-hidden": true }),
    t2("landings.repair.counter", counts)
  );
}

// src/landing-preview-dialog.tsx
var DIFF_LINE_CLASS = {
  add: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  del: "bg-red-500/10 text-red-800 dark:text-red-200",
  hunk: "text-sky-700 dark:text-sky-300",
  meta: "text-muted-foreground",
  context: "text-foreground/85"
};
var NOTE = "rounded-md bg-warning/10 px-2.5 py-1.5 text-[11.5px] text-warning";
var ISLAND = "rounded-lg bg-foreground/[0.035]";
function FileDiff({ file, open, onToggle }) {
  return /* @__PURE__ */ createElement3("li", { className: ISLAND }, /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      onClick: onToggle,
      "aria-expanded": open,
      className: "flex w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-foreground/[0.04]"
    },
    /* @__PURE__ */ createElement3(ChevronRight, { className: cn2("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-90") }),
    /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate font-mono text-[11.5px]", title: file.path }, file.path),
    file.binary ? /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground" }, t3("landings.previewDialog.binary")) : /* @__PURE__ */ createElement3("span", { className: "shrink-0 text-[11px] tabular-nums" }, /* @__PURE__ */ createElement3("span", { className: "text-emerald-700 dark:text-emerald-300" }, "+", file.additions ?? 0), " ", /* @__PURE__ */ createElement3("span", { className: "text-red-700 dark:text-red-300" }, "−", file.deletions ?? 0))
  ), open && /* @__PURE__ */ createElement3("div", { className: "px-2 pb-2" }, file.patch === null ? /* @__PURE__ */ createElement3("p", { className: "px-1 text-[11.5px] text-muted-foreground" }, t3("landings.previewDialog.noPatch")) : (
    // code-font: a diff
    /* @__PURE__ */ createElement3("pre", { className: "scrollbar-thin overflow-x-auto rounded-md bg-background/70 py-1.5 font-mono text-[11px] leading-[1.5]" }, /* @__PURE__ */ createElement3("div", { className: "w-max min-w-full" }, patchBody(file.patch).map((line, i) => /* @__PURE__ */ createElement3("div", { key: i, className: cn2("whitespace-pre px-2", DIFF_LINE_CLASS[diffLineKind(line)]), "data-kind": diffLineKind(line) }, line || " "))))
  ), file.patch_truncated && /* @__PURE__ */ createElement3("p", { className: "mt-1.5 px-1 text-[11px] text-muted-foreground" }, t3("landings.previewDialog.fileCut"))));
}
function PrecheckRow({ check }) {
  const Icon = check.skipped ? CircleMinus : check.ok ? CircleCheck : CircleAlert;
  const tone = check.skipped ? "text-muted-foreground" : check.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
  return /* @__PURE__ */ createElement3("li", { className: cn2(ISLAND, "flex items-start gap-2 px-2.5 py-2"), "data-check": check.name, "data-ok": check.ok }, /* @__PURE__ */ createElement3(Icon, { className: cn2("mt-0.5 size-3.5 shrink-0", tone), "aria-hidden": true }), /* @__PURE__ */ createElement3("div", { className: "min-w-0" }, /* @__PURE__ */ createElement3("p", { className: "text-xs font-medium" }, t3(`landings.precheck.${check.name}`), check.skipped && /* @__PURE__ */ createElement3("span", { className: "ml-1.5 font-normal text-muted-foreground" }, t3("landings.previewDialog.skipped"))), /* @__PURE__ */ createElement3("p", { className: "break-words text-[11.5px] text-muted-foreground" }, check.detail)));
}
function Verdict({ preview }) {
  const p = preview.prechecks;
  if (!p.ran) return /* @__PURE__ */ createElement3("p", { className: "text-[11.5px] text-muted-foreground" }, t3("landings.previewDialog.prechecksNotRun", { reason: p.reason }));
  const refused = p.checks.filter((c) => !c.ok).length;
  return p.ready ? /* @__PURE__ */ createElement3("p", { className: "text-xs font-medium text-emerald-700 dark:text-emerald-300" }, t3("landings.previewDialog.ready")) : /* @__PURE__ */ createElement3("p", { className: "text-xs font-medium text-red-700 dark:text-red-300" }, t3("landings.previewDialog.refused", { count: refused }));
}
function ProductJobDialog() {
  const host = useJobDialog();
  if (!host) return null;
  return /* @__PURE__ */ createElement3(JobDialogBody, { host });
}
var CHIP2 = "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-medium tabular-nums";
function LinkRow({ label, children }) {
  return /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 items-baseline justify-between gap-3 text-xs" }, /* @__PURE__ */ createElement3("dt", { className: "shrink-0 text-muted-foreground" }, label), /* @__PURE__ */ createElement3("dd", { className: "flex min-w-0 flex-wrap items-center justify-end gap-1 text-right" }, children));
}
function IssueLink({ issue, prRepo }) {
  const same = prRepo !== null && prRepo.toLowerCase() === issue.repo.toLowerCase();
  const text = same ? `#${issue.number}` : `${issue.repo}#${issue.number}`;
  const href = safeHref(issue.url);
  const label = issue.closes ? t3("landings.links.issueCloses", { ref: `${issue.repo}#${issue.number}` }) : `${issue.repo}#${issue.number}`;
  const body = /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3(CircleDot, { className: "size-3", "aria-hidden": true }), text, issue.closes && /* @__PURE__ */ createElement3("span", { className: "font-normal opacity-80" }, "· ", t3("landings.links.closes")));
  const tone = "bg-foreground/[0.06] text-foreground/85";
  return href ? /* @__PURE__ */ createElement3(
    "a",
    {
      href,
      target: "_blank",
      rel: "noopener noreferrer",
      "data-job-issue": issue.number,
      title: label,
      "aria-label": label,
      className: cn2(CHIP2, tone, "underline-offset-2 hover:underline")
    },
    body
  ) : /* @__PURE__ */ createElement3("span", { "data-job-issue": issue.number, title: label, className: cn2(CHIP2, tone) }, body);
}
var PR_REPO = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/\d+$/;
function JobLinksIsland({ landing, openTodo, openMission }) {
  const links = landing.links ?? NO_LINKS;
  const prRepo = landing.pr_url ? PR_REPO.exec(landing.pr_url)?.[1] ?? null : null;
  return /* @__PURE__ */ createElement3("section", { "data-job-links": "", "aria-label": t3("landings.links.title"), className: cn2(ISLAND, "flex flex-col gap-2 px-3 py-2.5") }, /* @__PURE__ */ createElement3("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t3("landings.links.title")), /* @__PURE__ */ createElement3("dl", { className: "flex flex-col gap-2" }, links.todos.length > 0 && /* @__PURE__ */ createElement3(LinkRow, { label: t3("landings.links.todo", { count: links.todos.length }) }, links.todos.map((todo) => openTodo ? /* @__PURE__ */ createElement3(
    "button",
    {
      key: todo.id,
      type: "button",
      "data-job-todo": todo.id,
      onClick: () => openTodo(todo.id),
      title: todo.text,
      className: "min-w-0 max-w-full truncate rounded-sm text-right text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    todo.text
  ) : /* @__PURE__ */ createElement3("span", { key: todo.id, "data-job-todo": todo.id, title: todo.text, className: "min-w-0 max-w-full truncate" }, todo.text))), links.issues.length > 0 && /* @__PURE__ */ createElement3(LinkRow, { label: t3("landings.links.issue", { count: links.issues.length }) }, links.issues.map((issue) => /* @__PURE__ */ createElement3(IssueLink, { key: `${issue.repo}#${issue.number}`, issue, prRepo }))), links.pilot_mission_id && /* @__PURE__ */ createElement3(LinkRow, { label: t3("landings.links.job") }, /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-job-pilot": links.pilot_mission_id,
      onClick: () => openMission(links.pilot_mission_id),
      className: cn2(CHIP2, "bg-foreground/[0.06] text-foreground/85 hover:bg-foreground/[0.1]")
    },
    /* @__PURE__ */ createElement3(MessageSquare, { className: "size-3", "aria-hidden": true }),
    t3("landings.links.openMission")
  )), /* @__PURE__ */ createElement3(LinkRow, { label: t3("landings.links.branch") }, /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate", title: `${landing.branch} → ${landing.remote}/${landing.target}` }, landing.branch, " → ", landing.target))));
}
var CHECK_TONE = {
  fail: "bg-red-500/15 text-red-700 dark:text-red-300",
  pass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  pending: "bg-warning/10 text-warning",
  skipped: "bg-foreground/[0.06] text-muted-foreground"
};
function JobChecksIsland({ landing }) {
  const items = [...landing.checks?.items ?? []].sort((a, b) => (a.status === "fail" ? 0 : 1) - (b.status === "fail" ? 0 : 1));
  const r = landing.repairs;
  return /* @__PURE__ */ createElement3("section", { "data-job-checks": "", "aria-label": t3("landings.checksIsland.title"), className: cn2(ISLAND, "flex flex-col gap-2 px-3 py-2.5") }, /* @__PURE__ */ createElement3("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t3("landings.checksIsland.title")), landing.checks === null && /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t3("landings.checksIsland.none")), landing.checks?.unreadable?.includes("statusCheckRollup") && /* @__PURE__ */ createElement3("p", { "data-checks-unreadable": "", className: "text-xs text-muted-foreground" }, t3("landings.checks.unreadable")), /* @__PURE__ */ createElement3("dl", { className: "flex flex-col gap-2" }, items.map((check) => {
    const href = safeHref(check.url);
    return /* @__PURE__ */ createElement3(LinkRow, { key: check.name, label: check.name }, /* @__PURE__ */ createElement3("span", { "data-check-status": check.status, className: cn2(CHIP2, CHECK_TONE[check.status]) }, href ? /* @__PURE__ */ createElement3("a", { href, target: "_blank", rel: "noopener noreferrer", className: "underline-offset-2 hover:underline" }, t3(`landings.checksIsland.status.${check.status}`)) : t3(`landings.checksIsland.status.${check.status}`)));
  }), r && /* @__PURE__ */ createElement3("div", { "data-repair-counter": "", className: "flex min-w-0 items-baseline justify-between gap-3 text-xs" }, /* @__PURE__ */ createElement3("dt", { className: "shrink-0 text-muted-foreground" }, t3("landings.repair.counterLabel")), /* @__PURE__ */ createElement3("dd", { className: "tabular-nums", title: r.last ? t3(`landings.repair.last.${r.last.state}`) : void 0 }, r.used, " / ", r.max))), r?.running && /* @__PURE__ */ createElement3("p", { "data-repair-running": "", className: "flex items-center gap-1.5 text-xs text-warning" }, /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin [animation-duration:2s]", "aria-hidden": true }), t3("landings.repair.underWay", { kind: repairLabel(r.running.kind) })), !r?.running && r?.last?.state === "failed" && r.last.error && // The daemon's own wording: why the last repair was not pushed.
  /* @__PURE__ */ createElement3("p", { className: "break-words text-[11.5px] text-muted-foreground" }, t3("landings.repair.last.failed"), " · ", r.last.error));
}
function JobLandFoot({ host, commits }) {
  const { landing, busy, land, landBlocked: blocked } = host;
  const local = landsInPlace(landing);
  const [title, setTitle] = useState(() => prTitle(landing));
  if (!land) return null;
  const label = landLabel(landing);
  const missingTitle = !local && !title.trim();
  return /* @__PURE__ */ createElement3("div", { "data-job-land-foot": "", className: "flex flex-wrap items-center justify-end gap-2" }, !local && /* @__PURE__ */ createElement3(
    Input,
    {
      "data-job-land-title": "",
      value: title,
      onChange: (e) => setTitle(e.target.value),
      maxLength: 256,
      "aria-label": t3("landings.land.titleLabel"),
      placeholder: t3("landings.land.titleLabel"),
      className: "h-7 min-w-0 flex-1 text-xs"
    }
  ), /* @__PURE__ */ createElement3("span", { title: blocked ?? void 0, className: "shrink-0" }, /* @__PURE__ */ createElement3(
    WidgetButton,
    {
      primary: true,
      "data-job-land": "",
      onClick: () => {
        void land(local ? {} : { title: title.trim() }, commits);
      },
      disabled: busy !== null || blocked !== null || missingTitle,
      "aria-busy": busy === "land" || void 0,
      icon: /* @__PURE__ */ createElement3(LandIcon, { landing, busy: busy === "land" }),
      label
    }
  )));
}
function JobDialogFoot({ host }) {
  const { landing, busy } = host;
  const kind = mainRepair(landing);
  return /* @__PURE__ */ createElement3("div", { "data-job-foot": "", className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ createElement3(
    WidgetButton,
    {
      "data-job-refresh": "",
      onClick: () => {
        void host.refresh();
      },
      disabled: busy !== null,
      icon: /* @__PURE__ */ createElement3(RefreshCw, { className: cn2("size-3.5", busy === "refresh" && "animate-spin") }),
      label: t3("landings.reload")
    }
  ), kind && /* @__PURE__ */ createElement3(
    WidgetButton,
    {
      primary: true,
      "data-job-repair": kind,
      onClick: () => {
        void host.repair(kind);
      },
      disabled: busy !== null,
      title: repairHint(kind, landing),
      icon: busy === kind ? /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement3(RepairIcon, { kind }),
      label: repairLabel(kind)
    }
  ), !kind && repairsSpent(landing) && landing.pr_url && /* @__PURE__ */ createElement3(
    "a",
    {
      href: landing.pr_url,
      target: "_blank",
      rel: "noopener noreferrer",
      "data-job-take-over": "",
      title: t3("landings.repair.takeOverTitle"),
      className: widgetButtonClass({ primary: true })
    },
    /* @__PURE__ */ createElement3(ExternalLink, { className: "size-3.5", "aria-hidden": true }),
    t3("landings.repair.takeOver")
  ));
}
function JobDialogBody({ host }) {
  const { landing, close: onClose, openTodo, openMission } = host;
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(/* @__PURE__ */ new Set());
  useEffect(() => {
    let alive = true;
    void previewLanding(landing.id).then((out) => {
      if (!alive) return;
      if (!out.ok) {
        setError(out.message);
        return;
      }
      setPreview(out.value);
      if (out.value.files.length <= 3) setOpen(new Set(out.value.files.map((f) => f.path)));
    });
    return () => {
      alive = false;
    };
  }, [landing.id]);
  const toggle = (path) => setOpen((s) => {
    const n = new Set(s);
    if (n.has(path)) n.delete(path);
    else n.add(path);
    return n;
  });
  const target = `${landing.remote}/${landing.target}`;
  return /* @__PURE__ */ createElement3(Dialog, { open: true, onOpenChange: (o) => {
    if (!o) onClose();
  } }, /* @__PURE__ */ createElement3(DialogContent, { className: "flex max-h-[85vh] max-w-[900px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ createElement3(DialogTitle, { className: "flex min-w-0 items-center gap-2 text-sm" }, /* @__PURE__ */ createElement3(GitPullRequest, { className: "size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate", title: landing.pr_title ?? landing.branch }, landing.pr_title || landing.branch), landing.pr_number !== null && /* @__PURE__ */ createElement3("span", { className: cn2(CHIP2, "bg-foreground/[0.06] text-muted-foreground") }, t3("landings.state.open", { number: landing.pr_number })), !landing.pr_title && /* @__PURE__ */ createElement3("span", { className: "shrink-0 font-normal text-muted-foreground" }, t3("landings.into", { target })), landing.pr_url && /* @__PURE__ */ createElement3(
    "a",
    {
      href: landing.pr_url,
      target: "_blank",
      rel: "noopener noreferrer",
      "data-landing-forge": "",
      title: t3("landings.openPr"),
      "aria-label": t3("landings.openPr"),
      className: cn2(widgetButtonClass({ iconOnly: true }), "ml-auto mr-6 shrink-0")
    },
    /* @__PURE__ */ createElement3(ExternalLink, { className: "size-3.5" })
  )), /* @__PURE__ */ createElement3(DialogDescription, { className: "sr-only" }, t3("landings.previewDialog.description")), /* @__PURE__ */ createElement3("div", { className: "grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_17rem]" }, /* @__PURE__ */ createElement3("div", { className: cn2(ISLAND, "flex min-h-0 min-w-0 flex-col gap-2 p-2.5") }, error && /* @__PURE__ */ createElement3("p", { className: "text-xs text-red-600 dark:text-red-400" }, error), !preview && !error && /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t3("landings.loading")), preview && /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] tabular-nums text-muted-foreground" }, /* @__PURE__ */ createElement3("span", null, t3("landings.previewDialog.summary", { commits: preview.commit_count, files: preview.totals.files })), /* @__PURE__ */ createElement3("span", null, /* @__PURE__ */ createElement3("span", { className: "text-emerald-700 dark:text-emerald-300" }, "+", preview.totals.additions), " ", /* @__PURE__ */ createElement3("span", { className: "text-red-700 dark:text-red-300" }, "−", preview.totals.deletions)), /* @__PURE__ */ createElement3("span", { className: cn2(preview.conflict.state === "conflicting" && "font-medium text-red-700 dark:text-red-300") }, t3(`landings.previewDialog.conflict.${preview.conflict.state}`, { target })), /* @__PURE__ */ createElement3("span", { className: "ml-auto" }, /* @__PURE__ */ createElement3(Verdict, { preview }))), preview.problem && /* @__PURE__ */ createElement3("p", { className: NOTE }, preview.problem), preview.conflict.files.length > 0 && /* @__PURE__ */ createElement3("p", { className: NOTE }, t3("landings.previewDialog.conflictFiles", { files: preview.conflict.files.join(", ") })), /* @__PURE__ */ createElement3(Tabs, { defaultValue: "changes", className: "flex min-h-0 flex-1 flex-col gap-2" }, /* @__PURE__ */ createElement3(TabsList, { className: "h-8 self-start" }, /* @__PURE__ */ createElement3(TabsTrigger, { value: "changes", className: "text-xs" }, t3("landings.previewDialog.tabChanges")), /* @__PURE__ */ createElement3(TabsTrigger, { value: "commits", className: "text-xs" }, t3("landings.previewDialog.tabCommits")), /* @__PURE__ */ createElement3(TabsTrigger, { value: "checks", className: "text-xs" }, t3("landings.previewDialog.tabChecks"))), /* @__PURE__ */ createElement3(TabsContent, { value: "changes", className: "scrollbar-thin mt-0 min-h-0 flex-1 overflow-y-auto" }, preview.files.length === 0 && !preview.problem && /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t3("landings.previewDialog.nothing", { target })), /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-1.5" }, preview.files.map((file) => /* @__PURE__ */ createElement3(FileDiff, { key: file.path, file, open: open.has(file.path), onToggle: () => toggle(file.path) }))), (preview.files_truncated || preview.patch_truncated) && /* @__PURE__ */ createElement3("p", { className: cn2(NOTE, "mt-2") }, preview.files_truncated ? t3("landings.previewDialog.filesCut", { shown: preview.files.length, total: preview.totals.files }) : t3("landings.previewDialog.patchCut"))), /* @__PURE__ */ createElement3(TabsContent, { value: "commits", className: "scrollbar-thin mt-0 min-h-0 flex-1 overflow-y-auto" }, /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-1" }, preview.commits.map((c) => /* @__PURE__ */ createElement3("li", { key: c.sha, className: cn2(ISLAND, "flex min-w-0 items-baseline gap-2 px-2.5 py-1.5") }, /* @__PURE__ */ createElement3("span", { className: "shrink-0 font-mono text-[11px] text-muted-foreground" }, c.short), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate text-xs", title: c.subject }, c.subject), /* @__PURE__ */ createElement3("span", { className: "shrink-0 text-[11px] text-muted-foreground" }, c.author)))), preview.commits_truncated && /* @__PURE__ */ createElement3("p", { className: cn2(NOTE, "mt-2") }, t3("landings.previewDialog.commitsCut", { shown: preview.commits.length, total: preview.commit_count }))), /* @__PURE__ */ createElement3(TabsContent, { value: "checks", className: "scrollbar-thin mt-0 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto data-[state=inactive]:hidden" }, preview.pull_request && /* @__PURE__ */ createElement3("div", { className: cn2(ISLAND, "px-2.5 py-2") }, /* @__PURE__ */ createElement3("p", { className: "text-xs font-medium" }, preview.pull_request.title), preview.pull_request.body && /* @__PURE__ */ createElement3("p", { className: "mt-1 whitespace-pre-wrap break-words text-[11.5px] text-muted-foreground" }, preview.pull_request.body)), preview.prechecks.ran ? /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-1" }, preview.prechecks.checks.map((c) => /* @__PURE__ */ createElement3(PrecheckRow, { key: c.name, check: c }))) : /* @__PURE__ */ createElement3(Verdict, { preview }))))), /* @__PURE__ */ createElement3("div", { className: "flex min-h-0 flex-col gap-3 md:overflow-y-auto" }, /* @__PURE__ */ createElement3(JobLinksIsland, { landing, openTodo, openMission }), landing.state === "open" && /* @__PURE__ */ createElement3(JobChecksIsland, { landing }))), landing.state === "open" && /* @__PURE__ */ createElement3(JobDialogFoot, { host }), host.land && /* @__PURE__ */ createElement3(JobLandFoot, { host, commits: preview && !preview.problem ? preview.commit_count : null })));
}

export {
  landLabel,
  LandIcon,
  pushLabel,
  PushIcon,
  landBlocked,
  askLand,
  askPush,
  RepairIcon,
  repairLabel,
  askRepair,
  RepairChip,
  DIFF_LINE_CLASS,
  ProductJobDialog,
  JobLinksIsland,
  JobChecksIsland
};
