import {
  LocalLandingEmpty,
  landsLocally,
  useLandingMode
} from "/api/ui/plugin-bundles/kanban/client-chunk-EUA3D2SS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-FHWO3QYH.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-2DJRN5I4.js";
import {
  JobLinksMenuItems
} from "/api/ui/plugin-bundles/kanban/client-chunk-XCT667DP.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";
import {
  PublishDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-XCQNBKGX.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-N2ICLENY.js";
import {
  JobDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-7NBBS6YU.js";
import {
  LandIcon,
  PushIcon,
  RepairChip,
  RepairIcon,
  askLand,
  askPush,
  askRepair,
  landBlocked,
  landLabel,
  pushLabel,
  repairLabel
} from "/api/ui/plugin-bundles/kanban/client-chunk-UALQXE7V.js";
import {
  inProject,
  useLandingChanges,
  useLandingFallbackPoll
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import {
  ProposalChip,
  useForgeProposals
} from "/api/ui/plugin-bundles/kanban/client-chunk-LAFDJLG4.js";
import {
  proposalsForLanding,
  waitingCount
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import {
  CHECKS_REFRESH_MS,
  KEPT_REFRESH_MS,
  canRepair,
  followsKept,
  groupLandings,
  landingAction,
  landingsToRefresh,
  listLandings,
  mainRepair,
  previewLanding,
  pushable,
  refreshLandingChecks,
  repairsNeeded,
  waitingTodos
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  ArrowUpToLine,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  Ellipsis,
  ExternalLink,
  Eye,
  GitCommitHorizontal,
  GitPullRequest,
  ListTodo,
  LoaderCircle,
  RefreshCw
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/landing-widget.tsx
import { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dropdown, StackProjectPicker, useAccess, useStackProject, WidgetButton, widgetButtonClass } from "@timon/system";
import {
  cn,
  formatDateTime,
  formatRelativeTime,
  HUD_SURFACE,
  NativeViewCover,
  t,
  Tile,
  useTodoOpener,
  useWidgetAttention,
  useWidgetCount,
  useWidgetInFront,
  useWidgetMenu
} from "@timon/ui";
var BADGE = "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-medium tabular-nums";
var TONE = {
  neutral: "bg-foreground/[0.06] text-muted-foreground",
  good: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  bad: "bg-red-500/15 text-red-700 dark:text-red-300",
  busy: "bg-warning/10 text-warning",
  info: "bg-sky-500/15 text-sky-700 dark:text-sky-300"
};
var MENU_ITEM = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[disabled]:opacity-40 data-[highlighted]:bg-accent";
function StateBadge({ landing }) {
  if (landing.state === "open") return /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.neutral) }, t("landings.state.open", { number: landing.pr_number ?? 0 }));
  if (landing.state === "merged") return /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.good) }, t(landing.landed ? "landings.state.landed" : "landings.state.merged"));
  if (landing.state === "closed") return /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.bad) }, t("landings.state.closed"));
  if (landing.kept) {
    const named = keptTitle(landing) !== landing.branch;
    return /* @__PURE__ */ createElement("span", { "data-landing-kept": "", className: cn(BADGE, TONE.info, "min-w-0 max-w-full"), title: t("landings.state.keptOn", { branch: landing.branch }) }, /* @__PURE__ */ createElement("span", { className: "truncate" }, named ? t("landings.state.keptOn", { branch: landing.branch }) : t("landings.state.kept")));
  }
  return /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.neutral) }, t("landings.state.branch"));
}
function keptTitle(landing) {
  return landing.links?.todos[0]?.text || landing.branch;
}
function KeptBadges({ landing }) {
  if (!landing.kept) return null;
  const waiting = waitingTodos(landing);
  const last = landing.last_merge;
  return /* @__PURE__ */ createElement(Fragment, null, waiting > 0 && /* @__PURE__ */ createElement("span", { "data-landing-waiting": waiting, className: cn(BADGE, TONE.neutral), title: t("landings.kept.waiting", { count: waiting }) }, /* @__PURE__ */ createElement(ListTodo, { className: "size-3", "aria-hidden": true }), waiting), last && /* @__PURE__ */ createElement(
    "span",
    {
      "data-landing-last-merge": "",
      className: cn(BADGE, TONE.neutral),
      title: t("landings.kept.lastMergeTitle", { branch: landing.branch, sha: last.sha.slice(0, 7), date: formatDateTime(last.at) })
    },
    /* @__PURE__ */ createElement(GitCommitHorizontal, { className: "size-3", "aria-hidden": true }),
    formatRelativeTime(last.at)
  ));
}
function AheadBadge({ landing }) {
  const ahead = landing.ahead ?? 0;
  if (landing.state !== "open" || ahead <= 0) return null;
  const label = t("landings.ahead", { count: ahead });
  return /* @__PURE__ */ createElement("span", { "data-landing-ahead": ahead, className: cn(BADGE, TONE.neutral), title: label }, /* @__PURE__ */ createElement(ArrowUpToLine, { className: "size-3", "aria-label": label }), ahead);
}
function ChecksBadges({ landing }) {
  const checks = landing.checks;
  if (!checks || landing.state !== "open") return null;
  const { pass, fail, pending } = checks.counts;
  return /* @__PURE__ */ createElement(Fragment, null, checks.unreadable?.includes("statusCheckRollup") && /* @__PURE__ */ createElement("span", { "data-landing-checks-unreadable": "", className: cn(BADGE, TONE.neutral), title: t("landings.checks.unreadable") }, /* @__PURE__ */ createElement(CircleHelp, { className: "size-3", "aria-label": t("landings.checks.unreadable") })), fail > 0 && /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.bad), title: t("landings.checks.fail", { count: fail }) }, /* @__PURE__ */ createElement(CircleAlert, { className: "size-3", "aria-hidden": true }), fail), pending > 0 && /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.busy), title: t("landings.checks.pending", { count: pending }) }, /* @__PURE__ */ createElement(CircleDashed, { className: "size-3 animate-spin [animation-duration:3s]", "aria-hidden": true }), pending), pass > 0 && fail === 0 && /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.good), title: t("landings.checks.pass", { count: pass }) }, /* @__PURE__ */ createElement(CircleCheck, { className: "size-3", "aria-hidden": true }), pass), checks.draft && /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.neutral) }, t("landings.draft")), checks.review && checks.review !== "review_required" && /* @__PURE__ */ createElement("span", { className: cn(BADGE, checks.review === "approved" ? TONE.good : TONE.busy) }, t(`landings.review.${checks.review}`)));
}
function openPr(landing) {
  if (landing.pr_url) window.open(landing.pr_url, "_blank", "noopener,noreferrer");
}
function LandAction({ landing, busy, blocked, onLand }) {
  const label = landLabel(landing);
  return /* @__PURE__ */ createElement("span", { title: blocked ?? label, "data-landing-land-reason": blocked ? "" : void 0, className: "shrink-0" }, /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-landing-action": "land",
      onClick: onLand,
      disabled: busy || blocked !== null,
      "aria-busy": busy || void 0,
      "aria-label": blocked ? `${label} · ${blocked}` : label,
      icon: /* @__PURE__ */ createElement(LandIcon, { landing, busy })
    }
  ));
}
function PushAction({ landing, busy, blocked, onPush }) {
  const label = t("landings.land.pushTitle", { count: landing.ahead ?? 0 });
  return /* @__PURE__ */ createElement("span", { title: blocked ?? label, "data-landing-land-reason": blocked ? "" : void 0, className: "shrink-0" }, /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-landing-action": "push",
      onClick: onPush,
      disabled: busy || blocked !== null,
      "aria-busy": busy || void 0,
      "aria-label": blocked ? `${label} · ${blocked}` : label,
      icon: /* @__PURE__ */ createElement(PushIcon, { busy })
    }
  ));
}
function MainAction({ landing, repairing, landBusy, landBlock, onPreview, onRepair, onLand }) {
  const action = landingAction(landing);
  if (action === "land") return /* @__PURE__ */ createElement(LandAction, { landing, busy: landBusy, blocked: landBlock, onLand });
  if (action === "push") return /* @__PURE__ */ createElement(PushAction, { landing, busy: landBusy, blocked: landBlock, onPush: onLand });
  const kind = mainRepair(landing);
  if (action === "repair" && kind) {
    const label2 = repairLabel(kind);
    return /* @__PURE__ */ createElement(
      WidgetButton,
      {
        "data-landing-action": "repair",
        "data-repair-kind": kind,
        onClick: () => onRepair(kind),
        disabled: repairing,
        "aria-busy": repairing || void 0,
        title: label2,
        "aria-label": label2,
        icon: repairing ? /* @__PURE__ */ createElement(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement(RepairIcon, { kind })
      }
    );
  }
  const label = action === "openPr" ? t("landings.openPr") : t("landings.preview");
  return /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-landing-action": action,
      onClick: action === "openPr" ? () => openPr(landing) : onPreview,
      title: label,
      "aria-label": label,
      icon: action === "openPr" ? /* @__PURE__ */ createElement(ExternalLink, { className: "size-3.5" }) : /* @__PURE__ */ createElement(Eye, { className: "size-3.5" })
    }
  );
}
function LandingRow({
  landing,
  proposals,
  onPreview,
  onRefresh,
  onRepair,
  onLand,
  onOpenTodo,
  onOpenProposal,
  refreshing,
  repairing,
  landBusy,
  landDenied
}) {
  const title = landing.pr_title || (landing.kept ? keptTitle(landing) : landing.branch);
  const action = landingAction(landing);
  const main = mainRepair(landing);
  const otherRepairs = repairsNeeded(landing).filter((k) => k !== main || action !== "repair");
  const pushInMenu = pushable(landing) && action !== "push";
  const landBlock = landBlocked(landing, landDenied);
  const repairOpen = canRepair(landing) && !repairing;
  return /* @__PURE__ */ createElement("li", { "data-landing": landing.id, className: "flex items-center gap-1 rounded-lg bg-muted/30 py-2 pl-2.5 pr-1 transition-colors hover:bg-muted/50" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "line-clamp-2 break-words text-[12.5px] font-medium leading-snug text-foreground", title }, title), /* @__PURE__ */ createElement("div", { className: "mt-1 flex min-w-0 flex-wrap items-center gap-1 text-[11px] text-muted-foreground" }, landing.pr_title && /* @__PURE__ */ createElement("span", { className: "min-w-0 max-w-full truncate", title: landing.branch }, landing.branch), /* @__PURE__ */ createElement(StateBadge, { landing }), landing.conflict === true && /* @__PURE__ */ createElement("span", { className: cn(BADGE, TONE.busy) }, t("landings.conflict")), /* @__PURE__ */ createElement(ChecksBadges, { landing }), /* @__PURE__ */ createElement(KeptBadges, { landing }), /* @__PURE__ */ createElement(AheadBadge, { landing }), /* @__PURE__ */ createElement(RepairChip, { landing }), /* @__PURE__ */ createElement(ProposalChip, { proposals, onOpen: onOpenProposal }))), /* @__PURE__ */ createElement(
    MainAction,
    {
      landing,
      repairing,
      landBusy,
      landBlock,
      onPreview,
      onRepair,
      onLand
    }
  ), /* @__PURE__ */ createElement(Dropdown.Root, { modal: false }, /* @__PURE__ */ createElement(Dropdown.Trigger, { asChild: true }, /* @__PURE__ */ createElement("button", { type: "button", title: t("landings.more"), "aria-label": t("landings.more"), className: widgetButtonClass({ iconOnly: true }) }, /* @__PURE__ */ createElement(Ellipsis, { className: "size-3.5" }))), /* @__PURE__ */ createElement(Dropdown.Portal, null, /* @__PURE__ */ createElement(Dropdown.Content, { sideOffset: 6, align: "end", className: "z-50 min-w-48 rounded-lg border border-border bg-popover p-1 text-xs text-popover-foreground shadow-elev-2" }, /* @__PURE__ */ createElement(NativeViewCover, null), otherRepairs.map((kind) => /* @__PURE__ */ createElement(Dropdown.Item, { key: kind, "data-repair-menu": kind, disabled: !repairOpen, onSelect: () => onRepair(kind), className: MENU_ITEM }, /* @__PURE__ */ createElement(RepairIcon, { kind }), repairLabel(kind))), pushInMenu && /* @__PURE__ */ createElement(Dropdown.Item, { "data-landing-menu": "push", disabled: landBusy || landBlock !== null, onSelect: onLand, className: MENU_ITEM }, /* @__PURE__ */ createElement(PushIcon, null), pushLabel()), action !== "preview" && /* @__PURE__ */ createElement(Dropdown.Item, { onSelect: onPreview, className: MENU_ITEM }, /* @__PURE__ */ createElement(Eye, { className: "size-3.5" }), t("landings.preview")), landing.pr_url && action !== "openPr" && /* @__PURE__ */ createElement(Dropdown.Item, { onSelect: () => openPr(landing), className: MENU_ITEM }, /* @__PURE__ */ createElement(GitPullRequest, { className: "size-3.5" }), t("landings.openPr")), /* @__PURE__ */ createElement(JobLinksMenuItems, { links: landing.links, onOpenTodo, itemClassName: MENU_ITEM }), /* @__PURE__ */ createElement(Dropdown.Item, { disabled: landing.state !== "open" || refreshing, onSelect: onRefresh, className: MENU_ITEM }, /* @__PURE__ */ createElement(RefreshCw, { className: cn("size-3.5", refreshing && "animate-spin") }), t("landings.refresh"))))));
}
function GroupTitle({ group, count }) {
  return /* @__PURE__ */ createElement("h3", { "data-landing-group": group, className: "flex items-center gap-1.5 px-1 pb-0.5 pt-1.5 text-[11px] font-medium text-muted-foreground" }, t(`landings.groups.${group}`), /* @__PURE__ */ createElement("span", { className: "tabular-nums opacity-70" }, count));
}
function LandingWidget({ handle, className }) {
  const stack = useStackProject();
  const project = stack.slug;
  const [landings, setLandings] = useState(null);
  const [error, setError] = useState(null);
  const [previewed, setPreviewed] = useState(null);
  const [refreshing, setRefreshing] = useState(/* @__PURE__ */ new Set());
  const [repairing, setRepairing] = useState(/* @__PURE__ */ new Set());
  const [landingIds, setLandingIds] = useState(/* @__PURE__ */ new Set());
  const manage = useAccess("projects:manage");
  const current = useRef([]);
  const { openTodo, todoModal } = useTodoOpener();
  const [publishing, setPublishing] = useState(null);
  const landingMode = useLandingMode(project);
  const merge = useCallback((fresh) => {
    setLandings((list) => (list ?? []).map((l) => l.id === fresh.id ? fresh : l));
    current.current = current.current.map((l) => l.id === fresh.id ? fresh : l);
  }, []);
  const refreshChecks = useCallback(async (targets) => {
    for (const landing of targets) {
      setRefreshing((s) => new Set(s).add(landing.id));
      const out = await refreshLandingChecks(landing.id);
      setRefreshing((s) => {
        const n = new Set(s);
        n.delete(landing.id);
        return n;
      });
      if (out.ok) merge(out.value);
    }
  }, [merge]);
  const repair = useCallback(async (landing, kind) => {
    setRepairing((s) => new Set(s).add(landing.id));
    const fresh = await askRepair(landing, kind);
    setRepairing((s) => {
      const n = new Set(s);
      n.delete(landing.id);
      return n;
    });
    if (fresh) merge(fresh);
  }, [merge]);
  const land = useCallback(async (job) => {
    setLandingIds((s) => new Set(s).add(job.id));
    try {
      let fresh;
      if (pushable(job)) {
        fresh = await askPush(job);
      } else {
        const preview = await previewLanding(job.id);
        fresh = await askLand(job, preview.ok ? preview.value.commit_count : null, {}, { editHint: true });
      }
      if (fresh) merge(fresh);
    } finally {
      setLandingIds((s) => {
        const n = new Set(s);
        n.delete(job.id);
        return n;
      });
    }
  }, [merge]);
  const lastRead = useRef(0);
  const readList = useCallback(async () => {
    const read = ++lastRead.current;
    const out = await listLandings(project);
    if (read !== lastRead.current) return null;
    if (!out.ok) {
      setError(out.message);
      return null;
    }
    setError(null);
    setLandings(out.value);
    current.current = out.value;
    return out.value;
  }, [project]);
  const load = useCallback(async () => {
    const list = await readList();
    if (list) await refreshChecks(landingsToRefresh(list));
  }, [readList, refreshChecks]);
  useEffect(() => {
    void load();
  }, [load]);
  useLandingChanges(() => {
    void readList().then((list) => {
      if (list) void refreshChecks(list.filter((l) => l.state === "open" && l.checks === null));
    });
  }, inProject(project), project);
  useLandingFallbackPoll(() => {
    void load();
  });
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (followsKept(current.current)) void readList();
    }, KEPT_REFRESH_MS);
    return () => clearInterval(timer);
  }, [readList]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      const due = current.current.filter((l) => l.state === "open" && l.checks_running);
      if (due.length > 0) void refreshChecks(due);
    }, CHECKS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [refreshChecks]);
  const closePreview = useCallback(() => setPreviewed(null), []);
  const proposalProjects = useMemo(
    () => project ? [project] : (landings ?? []).map((l) => l.project).filter((p) => !!p),
    [project, landings]
  );
  const proposals = useForgeProposals(proposalProjects);
  const groups = landings ? groupLandings(landings, Date.now()) : [];
  const shown = groups.reduce((n, g) => n + g.landings.length, 0);
  const countOnTab = useWidgetCount(landings === null ? null : shown);
  const waiting = waitingCount(groups.flatMap((g) => g.landings.map((landing) => proposalsForLanding(proposals.pending, landing))));
  useWidgetAttention(waiting > 0 ? t("forgePublish.tabWaiting", { count: waiting }) : null);
  const reloadInMenu = useWidgetMenu(useMemo(() => [{
    key: "reload",
    label: t("landings.reload"),
    icon: /* @__PURE__ */ createElement(RefreshCw, { className: "size-3.5" }),
    onSelect: () => {
      void load();
    }
  }], [load]));
  const inFront = useWidgetInFront();
  const wasInFront = useRef(inFront);
  useEffect(() => {
    if (inFront && !wasInFront.current) void load();
    wasInFront.current = inFront;
  }, [inFront, load]);
  return /* @__PURE__ */ createElement(
    Tile,
    {
      title: t("landings.title"),
      subtitle: shown > 0 && !countOnTab ? shown : void 0,
      className: cn(HUD_SURFACE, className),
      bodyClassName: "px-1.5 pb-3 pt-1",
      actions: /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(StackProjectPicker, { project: stack, none: t("landings.allProjects"), label: t("landings.selectProject") }), !reloadInMenu && /* @__PURE__ */ createElement(WidgetButton, { onClick: () => {
        void load();
      }, title: t("landings.reload"), "aria-label": t("landings.reload"), icon: /* @__PURE__ */ createElement(RefreshCw, { className: "size-3.5" }) }), handle)
    },
    error && /* @__PURE__ */ createElement("p", { className: "px-1 text-xs text-red-600 dark:text-red-400" }, error),
    landings === null && !error && /* @__PURE__ */ createElement("p", { className: "px-1 text-xs text-muted-foreground" }, t("landings.loading")),
    landings !== null && shown === 0 && (project && landsLocally(landingMode) ? /* @__PURE__ */ createElement(LocalLandingEmpty, { project }) : /* @__PURE__ */ createElement("p", { className: "px-1 text-xs text-muted-foreground" }, t("landings.empty"))),
    groups.map(({ group, landings: members }) => /* @__PURE__ */ createElement("section", { key: group, className: "flex flex-col gap-1", "aria-label": t(`landings.groups.${group}`) }, /* @__PURE__ */ createElement(GroupTitle, { group, count: members.length }), /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-1" }, members.map((landing) => /* @__PURE__ */ createElement(
      LandingRow,
      {
        key: landing.id,
        landing,
        refreshing: refreshing.has(landing.id),
        repairing: repairing.has(landing.id),
        landBusy: landingIds.has(landing.id),
        landDenied: manage.denied,
        onLand: () => {
          void land(landing);
        },
        onPreview: () => setPreviewed(landing),
        onRefresh: () => {
          void refreshChecks([landing]);
        },
        onRepair: (kind) => {
          void repair(landing, kind);
        },
        onOpenTodo: openTodo,
        proposals: proposalsForLanding(proposals.pending, landing),
        onOpenProposal: setPublishing
      }
    ))))),
    previewed && /* @__PURE__ */ createElement(JobDialog, { landing: previewed, onClose: closePreview, openTodo, onChange: merge }),
    todoModal,
    publishing && /* @__PURE__ */ createElement(
      PublishDialog,
      {
        key: publishing.id,
        project: publishing.project,
        proposal: publishing,
        onClose: () => setPublishing(null),
        onChange: proposals.reload
      }
    )
  );
}
export {
  LandingWidget
};
