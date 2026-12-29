import {
  findLanding,
  getLanding,
  listLandings
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import {
  safeHref
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-todo-landing.tsx
import { createElement, Fragment, lazy, Suspense, useState } from "react";
import { toast } from "@timon/system";
import { cn, t, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, useTodoItem } from "@timon/ui";
var JobDialog = lazy(() => import("/api/ui/plugin-bundles/kanban/client-job-dialog-HWEYCCIG.js").then((m) => ({ default: m.JobDialog })));
var stop = (e) => {
  e.stopPropagation();
};
var CHIP = "inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[10.5px] font-medium leading-4";
var LANDING_CLASS = {
  branch: "border-transparent bg-foreground/[0.06] text-muted-foreground",
  pending: "border-transparent bg-warning/10 text-warning",
  open: "border-transparent bg-emerald-500/[0.12] text-emerald-700 dark:text-emerald-400",
  merged: "border-transparent bg-violet-500/[0.12] text-violet-700 dark:text-violet-300",
  closed: "border-transparent bg-rose-500/[0.12] text-rose-700 dark:text-rose-300"
};
var LANDING_ICON = {
  branch: GitBranch,
  pending: GitPullRequestDraft,
  open: GitPullRequest,
  merged: GitMerge,
  closed: GitPullRequestClosed
};
function landingLabel(job) {
  const number = job.prNumber;
  switch (job.state) {
    case "branch":
      return t("projectTodo.landing.branch");
    case "pending":
      return t("projectTodo.landing.pending");
    case "open":
      return number === null ? t("projectTodo.landing.openNoNumber") : t("projectTodo.landing.open", { number });
    case "merged":
      return number === null ? t("projectTodo.landing.mergedNoNumber") : t("projectTodo.landing.merged", { number });
    case "closed":
      return number === null ? t("projectTodo.landing.closedNoNumber") : t("projectTodo.landing.closed", { number });
  }
}
var TIP = "rounded-md bg-popover px-2 py-1 text-[11.5px] text-popover-foreground shadow-elev-2";
function TodoLandingBadge({ landing, project = null }) {
  const [opened, setOpened] = useState(null);
  const [busy, setBusy] = useState(false);
  const Icon = LANDING_ICON[landing.state];
  const label = landingLabel(landing);
  const several = landing.jobs.length > 1;
  const detail = landing.jobs.map((job) => `${job.branch}: ${landingLabel(job)}`);
  const accessible = several ? `${label} · ${detail.join(" · ")}` : `${label} · ${landing.branch}`;
  const open = async () => {
    setBusy(true);
    const byId = landing.jobId ? await getLanding(landing.jobId) : null;
    const out = byId?.ok ? null : await listLandings(project);
    setBusy(false);
    if (byId?.ok) {
      setOpened(byId.value);
      return;
    }
    if (!out) return;
    const found = out.ok ? findLanding(out.value, landing.branch) : null;
    if (found) {
      setOpened(found);
      return;
    }
    const href = safeHref(landing.prUrl);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
    else toast.error(out.ok ? t("projectTodo.landing.notFound") : out.message);
  };
  const chip = /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "data-todo-landing": landing.state,
      "aria-label": `${accessible} · ${t("projectTodo.landing.openJob")}`,
      "aria-busy": busy || void 0,
      onClick: (e) => {
        e.stopPropagation();
        if (!busy) void open();
      },
      className: cn(CHIP, LANDING_CLASS[landing.state], "cursor-pointer underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")
    },
    /* @__PURE__ */ createElement(Icon, { className: "size-3", "aria-hidden": true }),
    /* @__PURE__ */ createElement("span", { className: "tabular-nums" }, label),
    several && /* @__PURE__ */ createElement("span", { className: "tabular-nums opacity-70" }, "+", landing.jobs.length - 1)
  );
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(TooltipProvider, { delayDuration: 300, skipDelayDuration: 300 }, /* @__PURE__ */ createElement(Tooltip, null, /* @__PURE__ */ createElement(TooltipTrigger, { asChild: true }, chip), /* @__PURE__ */ createElement(TooltipContent, { side: "top", sideOffset: 4, className: TIP }, several ? /* @__PURE__ */ createElement("ul", { "data-todo-landing-jobs": landing.jobs.length, className: "flex flex-col gap-0.5" }, landing.jobs.map((job, i) => /* @__PURE__ */ createElement("li", { key: `${job.branch}:${i}` }, detail[i]))) : landing.branch))), opened && /* @__PURE__ */ createElement("span", { className: "contents", onClick: stop, onPointerDown: stop, onMouseDown: stop, onKeyDown: stop }, /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(JobDialog, { landing: opened, onClose: () => setOpened(null) }))));
}
function ProductTodoLanding() {
  const item = useTodoItem();
  return item?.landing ? /* @__PURE__ */ createElement(TodoLandingBadge, { landing: item.landing, project: item.project }) : null;
}

export {
  landingLabel,
  TodoLandingBadge,
  ProductTodoLanding
};
