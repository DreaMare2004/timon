import {
  KanbanColumnEmpty,
  KanbanColumnHeader,
  KanbanFiltersContext
} from "/api/ui/plugin-bundles/kanban/client-chunk-LAE2LADE.js";
import {
  KanbanCardHost
} from "/api/ui/plugin-bundles/kanban/client-chunk-45RBI3XU.js";
import {
  movesTodoLanding,
  useLandingChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import {
  AnswerStepContext,
  NeedsYouCard,
  buildSeriesGraph,
  columnStatus,
  formatElapsed,
  splitBoard,
  waitsForPerson
} from "/api/ui/plugin-bundles/kanban/client-chunk-3CSFSN46.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-LAFDJLG4.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-EMF3ANAS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-YJNI4BIH.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-W42TNDDN.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  Plus,
  Route,
  Search,
  X
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/page.tsx
import { createElement as createElement5 } from "react";

// src/kanban-page.tsx
import { createElement as createElement4, Fragment, Suspense, useCallback as useCallback2, useEffect as useEffect4, useMemo as useMemo2, useRef as useRef2, useState as useState3 } from "react";
import {
  actingUser,
  agentIdentity,
  agentOptions,
  ALL_FILTER,
  boardTaskQuery,
  DEFAULT_KANBAN_FILTERS,
  filterBoardTasks,
  isFiltered,
  Link,
  machineLocalStorage,
  PluginBoundary,
  projectOptions,
  pseudoIdentity,
  readKanbanFilters,
  resolveRole,
  sharedGet,
  subscribeMissionsPermissionChanges,
  TaskFormModal,
  taskRunAgent,
  toast,
  useMe,
  useProjectMeta,
  useSlotEntries,
  withProject,
  writeKanbanFilters
} from "@timon/system";
import {
  apiErrorMessage,
  Button,
  cn as cn2,
  confirmAction,
  formatNumber,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  t as i18n2
} from "@timon/ui";

// src/board-links.tsx
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "@timon/system";
var HUMAN_STEP_PARAM = "human-step";
var TASK_PARAM = "task";
var ID = /^[0-9a-f-]{36}$/i;
function BoardLinks({ onStep, onTask }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const step = params?.get(HUMAN_STEP_PARAM) ?? null;
  const task = params?.get(TASK_PARAM) ?? null;
  useEffect(() => {
    if (step === null && task === null) return;
    if (step && ID.test(step)) onStep(step);
    if (task && ID.test(task)) onTask(task);
    const next = new URLSearchParams(params?.toString() ?? "");
    next.delete(HUMAN_STEP_PARAM);
    next.delete(TASK_PARAM);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [step, task]);
  return null;
}

// src/board-refresh.ts
import { useEffect as useEffect2, useRef } from "react";
import { sseOn } from "@timon/system";
var BOARD_POLL_MS = 3e4;
var BOARD_COALESCE_MS = 500;
var BOARD_TASK_EVENTS = ["task_started", "task_done", "task_blocked"];
var realTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle),
  every: (fn, ms) => setInterval(fn, ms),
  stopEvery: (handle) => clearInterval(handle)
};
var documentVisibility = {
  hidden: () => typeof document !== "undefined" && document.hidden,
  onChange: (fn) => {
    if (typeof document === "undefined") return () => {
    };
    document.addEventListener("visibilitychange", fn);
    return () => document.removeEventListener("visibilitychange", fn);
  }
};
function startBoardRefresh(reload, options = {}) {
  const timers = options.timers ?? realTimers;
  const visibility = options.visibility ?? documentVisibility;
  let stale = false;
  let pending = null;
  let stopped = false;
  const read = () => {
    if (stopped) return;
    if (visibility.hidden()) {
      stale = true;
      return;
    }
    stale = false;
    reload();
  };
  const soon = () => {
    if (pending !== null) return;
    pending = timers.set(() => {
      pending = null;
      read();
    }, BOARD_COALESCE_MS);
  };
  const stops = BOARD_TASK_EVENTS.map((type) => (options.on ?? sseOn)(type, soon));
  const poll = timers.every(read, BOARD_POLL_MS);
  const offVisibility = visibility.onChange(() => {
    if (stale && !visibility.hidden()) read();
  });
  return () => {
    stopped = true;
    for (const stop of stops) stop();
    timers.stopEvery(poll);
    if (pending !== null) timers.clear(pending);
    pending = null;
    offVisibility();
  };
}
function useBoardRefresh(reload, enabled) {
  const latest = useRef(reload);
  latest.current = reload;
  useEffect2(() => {
    if (!enabled) return;
    return startBoardRefresh(() => latest.current());
  }, [enabled]);
}

// src/human-step-dialog.tsx
import { createElement } from "react";
import { HumanStepSection } from "@timon/system";
import { Dialog, DialogContent, DialogDescription, DialogTitle, t } from "@timon/ui";
function HumanStepDialog({ stepId, step, onClose, onAnswered }) {
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement(DialogContent, { className: "max-h-[85dvh] max-w-lg overflow-y-auto" }, /* @__PURE__ */ createElement(DialogTitle, { className: "pr-6 text-sm" }, step?.root_title ?? step?.task_title ?? t("kanbanPipelines.humanInbox.dialogTitle")), /* @__PURE__ */ createElement(DialogDescription, { className: "sr-only" }, t("kanbanPipelines.humanInbox.dialogTitle")), /* @__PURE__ */ createElement(
    HumanStepSection,
    {
      key: stepId,
      awaiting: { id: stepId, step_id: step?.step_id ?? "", deadline_at: step?.deadline_at ?? null, can_answer: true },
      onClosed: () => {
        onClose();
        onAnswered();
      }
    }
  )));
}

// src/kanban-delete.ts
import { t as t2 } from "@timon/ui";
var conflictKeys = {
  task_state: "kanbanDelete.state",
  task_dependents: "kanbanDelete.dependents",
  task_chain: "kanbanDelete.chain",
  task_mission: "kanbanDelete.mission",
  task_worktree: "kanbanDelete.worktree",
  task_pipeline: "kanbanDelete.pipeline"
};
function readBlockers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((b) => {
    if (!b || typeof b !== "object") return [];
    const { id, title } = b;
    return typeof id === "string" ? [{ id, title: typeof title === "string" ? title : "" }] : [];
  });
}
async function deleteKanbanTask(id, opts = {}) {
  try {
    const query = opts.chain ? "?chain=1" : "";
    const response = await fetch(`/api/ui/tasks/${encodeURIComponent(id)}${query}`, { method: "DELETE" });
    const body = await response.json().catch(() => null);
    const field = (name) => body && typeof body === "object" && name in body ? body[name] : void 0;
    if (response.ok) {
      const deleted = field("deleted");
      const count = Array.isArray(deleted) ? deleted.length : 1;
      return { ok: true, message: count > 1 ? t2("kanbanDelete.chainSuccess", { count }) : t2("kanbanDelete.success") };
    }
    const code = typeof field("code") === "string" ? field("code") : "";
    let key = "kanbanDelete.failed";
    if (response.status === 401) key = "kanbanDelete.unauthorized";
    else if (response.status === 403) key = "kanbanDelete.forbidden";
    else if (response.status === 404) key = "kanbanDelete.notFound";
    else if (response.status === 409 && Object.hasOwn(conflictKeys, code)) key = conflictKeys[code];
    if (response.status !== 409) return { ok: false, message: t2(key) };
    const chainSize = typeof field("chain_size") === "number" ? field("chain_size") : void 0;
    let message = t2(key, { count: chainSize ?? 0 });
    const at = field("task_id");
    if (typeof at === "string" && at !== id) message = t2("kanbanDelete.chainMember", { id: at.slice(0, 8), reason: message });
    const blockers = readBlockers(field("blockers"));
    if (blockers.length > 0 && code !== "task_chain") {
      const list = blockers.slice(0, 5).map((b) => `#${b.id.slice(0, 8)}${b.title ? ` ${b.title}` : ""}`).join(", ");
      message += ` ${t2("kanbanDelete.blockers", { list: blockers.length > 5 ? `${list}, +${blockers.length - 5}` : list })}`;
    }
    const hidden = field("hidden_blockers");
    if (typeof hidden === "number" && hidden > 0) message += ` ${t2("kanbanDelete.hiddenBlockers", { count: hidden })}`;
    return { ok: false, message, ...code === "task_chain" && chainSize ? { chainSize } : {} };
  } catch {
    return { ok: false, message: t2("kanbanDelete.network") };
  }
}

// src/kanban-grid.ts
var KANBAN_NATIVE_COLUMNS = 4;
var GRID_CLASS = Object.freeze({
  4: "md:grid-cols-4",
  5: "md:grid-cols-5",
  6: "md:grid-cols-6",
  7: "md:grid-cols-7",
  8: "md:grid-cols-8"
});
var MAX_COLUMNS = 8;
function kanbanGridClass(extra) {
  const total = Math.min(KANBAN_NATIVE_COLUMNS + Math.max(0, extra), MAX_COLUMNS);
  return GRID_CLASS[total] ?? "md:grid-cols-4";
}

// src/mark-merged-dialog.tsx
import { createElement as createElement2 } from "react";
import { MarkMergedSection } from "@timon/system";
import { Dialog as Dialog2, DialogContent as DialogContent2, DialogDescription as DialogDescription2, DialogTitle as DialogTitle2, t as i18n } from "@timon/ui";
function MarkMergedDialog({ task, onClose, onMerged }) {
  return /* @__PURE__ */ createElement2(Dialog2, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement2(DialogContent2, { className: "max-w-md" }, /* @__PURE__ */ createElement2(DialogTitle2, { className: "text-sm" }, task.title), /* @__PURE__ */ createElement2(DialogDescription2, { className: "sr-only" }, i18n("taskForm.markMerged.title")), /* @__PURE__ */ createElement2(MarkMergedSection, { taskId: task.id, done: true, onMerged: () => {
    onMerged();
    onClose();
  } })));
}

// src/series-graph-dialog.tsx
import { createElement as createElement3, useMemo, useState } from "react";
import { DialogPanel, RoleBadge, taskRunView, useAgentLabels } from "@timon/system";
import { BrandMark, cn, Dialog as Dialog3, DialogClose, DialogOverlay, DialogPortal, DialogTitle as DialogTitle3, NativeViewCover, t as t3, useBackendCatalog } from "@timon/ui";
var NODE_W = 208;
var NODE_H = 96;
var GAP_X = 72;
var GAP_Y = 22;
var PAD = 28;
var STATUS_TONE = {
  PENDING: "border-border bg-secondary/50",
  IN_PROGRESS: "border-primary/50 bg-primary/[0.07]",
  DONE: "border-[hsl(var(--success)/0.45)] bg-[hsl(var(--success)/0.06)]",
  BLOCKED: "border-destructive/60 bg-destructive/[0.08]"
};
var STATUS_DOT = {
  PENDING: "bg-muted-foreground/60",
  IN_PROGRESS: "bg-primary",
  DONE: "bg-[hsl(var(--success))]",
  BLOCKED: "bg-destructive"
};
function edgeStroke(blocked) {
  return blocked ? "hsl(var(--destructive) / 0.55)" : "hsl(var(--muted-foreground) / 0.35)";
}
function nodeX(rank) {
  return PAD + rank * (NODE_W + GAP_X);
}
function nodeY(order) {
  return PAD + order * (NODE_H + GAP_Y);
}
function SatellitePill({
  task,
  highlighted,
  onOpen
}) {
  return /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      title: `${task.type ?? "task"} · ${task.status} · ${task.title}`,
      onClick: (e) => {
        e.stopPropagation();
        onOpen();
      },
      className: cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 tabular-nums text-[9.5px] text-muted-foreground transition-colors hover:text-foreground",
        STATUS_TONE[task.status],
        highlighted && "ring-2 ring-primary ring-offset-1 ring-offset-background"
      )
    },
    /* @__PURE__ */ createElement3("span", { className: cn("size-1.5 rounded-full", STATUS_DOT[task.status]) }),
    task.type ?? "task"
  );
}
function GraphNodeBox({
  node,
  now,
  catalog,
  onOpen
}) {
  const labelOf = useAgentLabels();
  const [expanded, setExpanded] = useState(false);
  const task = node.task;
  const iteration = task.iteration ?? 1;
  const elapsed = task.status === "IN_PROGRESS" && typeof task.updated_at === "number" ? formatElapsed(task.updated_at, now) : null;
  const run = taskRunView(catalog, task);
  return /* @__PURE__ */ createElement3(
    "div",
    {
      className: "absolute",
      style: { left: nodeX(node.rank), top: nodeY(node.order), width: NODE_W }
    },
    /* @__PURE__ */ createElement3(
      "div",
      {
        role: "button",
        tabIndex: 0,
        onClick: () => onOpen(task),
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") onOpen(task);
        },
        title: `${task.id.slice(0, 8)} · ${run.title}`,
        className: cn(
          "flex cursor-pointer flex-col gap-1.5 rounded-lg border px-2.5 py-2 transition-colors hover:border-muted-foreground/50",
          STATUS_TONE[task.status],
          // Held downstream of a blocked task: attenuated, because it is not
          // late by its own doing and reading it as a problem is a mistake.
          node.blockedUpstream && "opacity-45",
          node.inCycle && "border-warning/70",
          node.focused && "ring-2 ring-primary ring-offset-2 ring-offset-background"
        ),
        style: { height: NODE_H }
      },
      /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement3("span", { className: cn("size-2 flex-none rounded-sm", STATUS_DOT[task.status]) }), task.type && /* @__PURE__ */ createElement3(RoleBadge, { role: task.type, size: "xs", uppercase: false }), iteration > 1 && /* @__PURE__ */ createElement3("span", { className: "rounded border border-warning/40 bg-warning/10 px-1 tabular-nums text-[9.5px] text-warning" }, t3("seriesGraph.iteration", { n: iteration })), node.focused && /* @__PURE__ */ createElement3("span", { className: "ml-auto text-[9px] uppercase tracking-wide text-primary" }, t3("seriesGraph.origin"))),
      /* @__PURE__ */ createElement3("div", { className: "line-clamp-2 text-[11.5px] font-medium leading-snug" }, task.title),
      /* @__PURE__ */ createElement3(
        "div",
        {
          "data-task-runner": run.agent,
          className: cn(
            "mt-auto flex min-w-0 items-center gap-1.5 tabular-nums text-[9.5px]",
            task.status === "IN_PROGRESS" ? "text-muted-foreground/80" : "text-muted-foreground/55"
          )
        },
        /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate" }, labelOf(run.agent)),
        run.model && /* @__PURE__ */ createElement3("span", { className: "inline-flex min-w-0 shrink items-center gap-1", "data-task-model": run.model }, !run.mark.empty && /* @__PURE__ */ createElement3(
          BrandMark,
          {
            icon: run.mark.icon,
            brand: run.mark.brand,
            slug: run.mark.slug,
            fallbackIcon: run.mark.fallbackIcon,
            fallbackBrand: run.mark.fallbackBrand,
            className: "size-2.5 flex-none"
          }
        ), /* @__PURE__ */ createElement3("span", { className: "truncate" }, run.model)),
        elapsed && /* @__PURE__ */ createElement3("span", { className: "ml-auto flex-none text-primary" }, elapsed)
      )
    ),
    node.satellites.length > 0 && /* @__PURE__ */ createElement3("div", { className: "mt-1 flex flex-wrap items-center gap-1" }, (expanded ? node.satellites : node.satellites.slice(0, 3)).map((s) => /* @__PURE__ */ createElement3(
      SatellitePill,
      {
        key: s.id,
        task: s,
        highlighted: node.focusedSatelliteId === s.id,
        onOpen: () => onOpen(s)
      }
    )), !expanded && node.satellites.length > 3 && /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        onClick: () => setExpanded(true),
        className: "rounded-full border border-border px-1.5 py-0.5 tabular-nums text-[9.5px] text-muted-foreground hover:text-foreground"
      },
      "+",
      node.satellites.length - 3
    ))
  );
}
function SeriesGraphDialog({
  open,
  onOpenChange,
  tasks,
  seriesId,
  focusId,
  onOpenTask
}) {
  const now = Date.now();
  const catalog = useBackendCatalog();
  const graph = useMemo(
    () => buildSeriesGraph(tasks, { seriesId, focusId }),
    [tasks, seriesId, focusId]
  );
  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph]
  );
  const width = PAD * 2 + Math.max(1, graph.ranks.length) * (NODE_W + GAP_X) - GAP_X;
  const rows = graph.ranks.reduce((m, col) => Math.max(m, col.length), 1);
  const height = PAD * 2 + rows * (NODE_H + GAP_Y) + 24;
  return /* @__PURE__ */ createElement3(Dialog3, { open, onOpenChange }, /* @__PURE__ */ createElement3(DialogPortal, null, /* @__PURE__ */ createElement3(DialogOverlay, null), /* @__PURE__ */ createElement3(
    DialogPanel,
    {
      className: "timon-below-window-band fixed inset-0 left-0 top-0 z-50 flex h-screen w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 border-0 bg-background p-0 duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "aria-describedby": void 0
    },
    /* @__PURE__ */ createElement3(NativeViewCover, null),
    /* @__PURE__ */ createElement3("header", { className: "flex flex-wrap items-center gap-2 py-2.5 pl-[calc(1rem+var(--timon-window-lights-w,0px))] pr-4" }, /* @__PURE__ */ createElement3(DialogTitle3, { className: "m-0 text-[14px] font-semibold" }, t3("seriesGraph.title")), /* @__PURE__ */ createElement3("span", { className: "rounded border border-border bg-muted/40 px-1.5 text-[11px] text-muted-foreground" }, seriesId.slice(0, 8)), /* @__PURE__ */ createElement3("span", { className: "tabular-nums text-[11px] text-muted-foreground/70" }, t3("seriesGraph.summary", {
      tasks: graph.nodes.length,
      waves: graph.ranks.length
    })), /* @__PURE__ */ createElement3("div", { className: "flex-1" }), /* @__PURE__ */ createElement3(
      DialogClose,
      {
        className: "rounded-md border border-border p-1 text-muted-foreground transition-colors hover:text-foreground",
        "aria-label": t3("seriesGraph.close")
      },
      /* @__PURE__ */ createElement3(X, { className: "size-4" })
    )),
    (graph.hasCycle || graph.ignoredDeps > 0) && /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-3 bg-warning/10 px-4 py-1.5 text-[11.5px] text-warning" }, graph.hasCycle && /* @__PURE__ */ createElement3("span", null, t3("seriesGraph.cycleWarning", { count: graph.cycleIds.length })), graph.ignoredDeps > 0 && /* @__PURE__ */ createElement3("span", null, t3("seriesGraph.ignoredDeps", { count: graph.ignoredDeps }))),
    /* @__PURE__ */ createElement3("div", { className: "min-h-0 flex-1 overflow-auto" }, graph.nodes.length === 0 ? /* @__PURE__ */ createElement3("div", { className: "p-8 text-center text-[12.5px] text-muted-foreground" }, t3("seriesGraph.empty")) : /* @__PURE__ */ createElement3("div", { className: "relative", style: { width, height } }, /* @__PURE__ */ createElement3("svg", { width, height, className: "absolute inset-0" }, graph.edges.map((e) => {
      const from = nodeById.get(e.from);
      const to = nodeById.get(e.to);
      if (!from || !to) return null;
      const x1 = nodeX(from.rank) + NODE_W;
      const y1 = nodeY(from.order) + NODE_H / 2;
      const x2 = nodeX(to.rank);
      const y2 = nodeY(to.order) + NODE_H / 2;
      const mid = (x1 + x2) / 2;
      const blocked = from.task.status === "BLOCKED";
      return /* @__PURE__ */ createElement3(
        "path",
        {
          key: `${e.from}->${e.to}`,
          d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`,
          fill: "none",
          stroke: edgeStroke(blocked),
          strokeWidth: blocked ? 1.75 : 1.25,
          strokeDasharray: to.rank <= from.rank ? "4 3" : void 0
        }
      );
    })), graph.nodes.map((n) => /* @__PURE__ */ createElement3(GraphNodeBox, { key: n.id, node: n, now, catalog, onOpen: onOpenTask })))),
    /* @__PURE__ */ createElement3("footer", { className: "flex flex-wrap items-center gap-3 bg-muted/30 px-4 py-1.5 text-[10.5px] text-muted-foreground/80" }, ["PENDING", "IN_PROGRESS", "DONE", "BLOCKED"].map((s) => /* @__PURE__ */ createElement3("span", { key: s, className: "inline-flex items-center gap-1.5" }, /* @__PURE__ */ createElement3("span", { className: cn("size-2 rounded-sm", STATUS_DOT[s]) }), s)), /* @__PURE__ */ createElement3("span", { className: "inline-flex items-center gap-1.5 opacity-45" }, /* @__PURE__ */ createElement3("span", { className: "size-2 rounded-sm bg-muted-foreground/60" }), t3("seriesGraph.legendHeld")), /* @__PURE__ */ createElement3("span", { className: "ml-auto" }, t3("seriesGraph.legendColumns")))
  )));
}

// src/use-human-steps.ts
import { useCallback, useEffect as useEffect3, useState as useState2 } from "react";
import { listHumanSteps } from "@timon/system";
var POLL_MS = 15e3;
function inboxSteps(steps, userId) {
  if (!userId) return [];
  return steps.filter((s) => s.open && s.assignee_user_id === userId);
}
function useHumanSteps() {
  const [steps, setSteps] = useState2([]);
  const reread = useCallback(async () => {
    const listed = await listHumanSteps();
    if (listed) setSteps(listed);
  }, []);
  useEffect3(() => {
    void reread();
    const id = setInterval(() => {
      void reread();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [reread]);
  return { steps, reread };
}

// src/kanban-page.tsx
var COLUMNS = [
  { key: "PENDING", labelKey: "kanbanPage.columns.pending", emptyKey: "kanbanPage.columns.pendingEmpty", dot: "bg-warning", tint: "--warning" },
  { key: "IN_PROGRESS", labelKey: "kanbanPage.columns.inProgress", emptyKey: "kanbanPage.columns.inProgressEmpty", dot: "bg-info", tint: "--info" },
  { key: "DONE", labelKey: "kanbanPage.columns.done", emptyKey: "kanbanPage.columns.doneEmpty", dot: "bg-success", tint: "--success" },
  { key: "BLOCKED", labelKey: "kanbanPage.columns.blocked", emptyKey: "kanbanPage.columns.blockedEmpty", dot: "bg-destructive", tint: "--destructive" }
];
function columnWash(token) {
  return { backgroundImage: `radial-gradient(120% 70% at 0% 0%, hsl(var(${token}) / 0.13), transparent 70%)` };
}
var DONE_PAGE_SIZE = 20;
function storage() {
  try {
    return machineLocalStorage();
  } catch {
    return null;
  }
}
function KanbanClient({ defaultAgent }) {
  const [tasks, setTasks] = useState3([]);
  const [agents, setAgents] = useState3([]);
  const [filters, setFilters] = useState3(DEFAULT_KANBAN_FILTERS);
  const [filtersReady, setFiltersReady] = useState3(false);
  const [showNew, setShowNew] = useState3(false);
  const [editTask, setEditTask] = useState3(null);
  const [mergeTask, setMergeTask] = useState3(null);
  const [dragId, setDragId] = useState3(null);
  const [doneLimit, setDoneLimit] = useState3(DONE_PAGE_SIZE);
  const [doneTotal, setDoneTotal] = useState3(null);
  const [graphView, setGraphView] = useState3(null);
  const dragOver = useRef2(null);
  const colonnesPlugins = useSlotEntries("kanban.column");
  const [agentStateByMission, setAgentStateByMission] = useState3(/* @__PURE__ */ new Map());
  const { steps: humanSteps, reread: rereadHumanSteps } = useHumanSteps();
  const viewerId = actingUser(useMe())?.id ?? null;
  const [answeringStep, setAnsweringStep] = useState3(null);
  useEffect4(() => {
    setFilters(readKanbanFilters(storage()));
    setFiltersReady(true);
  }, []);
  const [qDraft, setQDraft] = useState3("");
  useEffect4(() => {
    setQDraft(filters.q);
  }, [filters.q]);
  useEffect4(() => {
    if (qDraft === filters.q) return;
    const timer = setTimeout(() => changeFilters({ ...filters, q: qDraft }), 250);
    return () => clearTimeout(timer);
  }, [qDraft, filters]);
  function changeFilters(next) {
    setFilters(next);
    writeKanbanFilters(storage(), next);
  }
  const taskQuery = boardTaskQuery(doneLimit, filters);
  const currentQuery = useRef2(taskQuery);
  currentQuery.current = taskQuery;
  const fetchData = useCallback2(async () => {
    try {
      const [tr, ar, actR] = await Promise.all([
        fetch(`/api/ui/tasks?${taskQuery}`, { cache: "no-store" }).then(
          (r) => r.ok ? r.json() : { tasks: [] }
        ),
        sharedGet("/api/ui/agents").then(
          (r) => r.ok ? r.json() : { agents: [] }
        ),
        fetch("/api/ui/agents/active", { cache: "no-store" }).then(
          (r) => r.ok ? r.json() : { agents: [] }
        )
      ]);
      if (currentQuery.current !== taskQuery) return;
      setTasks(tr.tasks || []);
      setDoneTotal(typeof tr.done_total === "number" ? tr.done_total : null);
      setAgents(ar.agents || []);
      const stateMap = /* @__PURE__ */ new Map();
      for (const a of actR.agents ?? []) {
        if (a.mission_id) stateMap.set(a.mission_id, a.state);
      }
      setAgentStateByMission(stateMap);
    } catch {
    }
  }, [taskQuery]);
  useEffect4(() => {
    if (!filtersReady) return;
    fetchData();
  }, [fetchData, filtersReady]);
  const latestFetch = useRef2(fetchData);
  latestFetch.current = fetchData;
  useBoardRefresh(() => {
    void latestFetch.current();
  }, filtersReady);
  const runningMissions = useRef2(/* @__PURE__ */ new Set());
  runningMissions.current = new Set(tasks.flatMap((t4) => t4.status === "IN_PROGRESS" && t4.mission_id ? [t4.mission_id] : []));
  useEffect4(() => subscribeMissionsPermissionChanges(
    () => runningMissions.current,
    () => {
      void latestFetch.current();
    }
  ), []);
  const todoKey = useMemo2(
    () => Array.from(new Set(tasks.map((t4) => t4.todo_id).filter((id) => typeof id === "number"))).sort((x, y) => x - y).join(","),
    [tasks]
  );
  const [todos, setTodos] = useState3(/* @__PURE__ */ new Map());
  const [todoReads, setTodoReads] = useState3(0);
  useLandingChanges(() => setTodoReads((n) => n + 1), movesTodoLanding);
  useEffect4(() => {
    if (!todoKey) return;
    let off = false;
    const ids = todoKey.split(",").slice(0, 1e3).join(",");
    fetch(`/api/ui/project-todo?status=all&ids=${ids}&limit=1000`, { cache: "no-store" }).then((r) => r.ok ? r.json() : { items: [] }).then((j) => {
      if (!off) setTodos(new Map((j.items ?? []).map((item) => [item.id, item])));
    }).catch(() => {
    });
    return () => {
      off = true;
    };
  }, [todoKey, todoReads]);
  const projectMeta = useProjectMeta();
  const projectByAgent = new Map(agents.map((a) => [a.name, a.project ?? null]));
  const taskById = new Map(tasks.map((t4) => [t4.id, t4]));
  const identities = useMemo2(() => {
    const byName = /* @__PURE__ */ new Map();
    for (const a of agents) {
      byName.set(a.name, {
        identity: agentIdentity(a, a.project ? projectMeta.get(a.project) ?? null : null),
        role: a.role ? resolveRole(a.role)?.label ?? a.role : null
      });
    }
    return byName;
  }, [agents, projectMeta]);
  const now = Date.now();
  const filtered = filterBoardTasks(tasks, filters, projectByAgent);
  const { needsYou, byColumn: byCol } = splitBoard(tasks, filtered, inboxSteps(humanSteps, viewerId));
  const doneApart = filtered.filter((t4) => waitsForPerson(t4) && columnStatus(t4.status) === "DONE").length;
  for (const k of Object.keys(byCol)) {
    if (k === "DONE") {
      byCol[k].sort((a, b) => b.updated_at - a.updated_at);
    } else {
      byCol[k].sort((a, b) => {
        const sa = a.scheduled_at ?? Number.POSITIVE_INFINITY;
        const sb = b.scheduled_at ?? Number.POSITIVE_INFINITY;
        if (sa !== sb) return sa - sb;
        if (a.priority !== b.priority) return b.priority - a.priority;
        return a.created_at - b.created_at;
      });
    }
  }
  function openTask(task) {
    void openEditor(task.id);
  }
  async function openEditor(id) {
    const r = await fetch(`/api/ui/tasks/${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null);
    const body = r?.ok ? await r.json().catch(() => null) : null;
    if (body?.task) setEditTask(body.task);
    else toast.error(i18n2("kanbanPage.openFailed"));
  }
  async function stopMission(missionId) {
    if (!await confirmAction({ title: i18n2("kanbanPage.card.stopConfirm"), confirmLabel: i18n2("confirmDialog.stop"), destructive: true })) return;
    const r = await fetch(`/api/ui/missions/${encodeURIComponent(missionId)}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok) fetchData();
    else toast.error(i18n2("kanbanPage.card.stopFailed", { status: r?.status ?? 0 }));
  }
  async function deleteTask(id) {
    if (!await confirmAction({ title: i18n2("kanbanDelete.confirm"), confirmLabel: i18n2("confirmDialog.delete"), destructive: true })) return false;
    let result = await deleteKanbanTask(id);
    if (!result.ok && result.chainSize) {
      if (!await confirmAction({ title: i18n2("kanbanDelete.chainConfirm", { count: result.chainSize }), confirmLabel: i18n2("confirmDialog.delete"), destructive: true })) return false;
      result = await deleteKanbanTask(id, { chain: true });
    }
    if (result.ok) {
      toast.success(result.message);
      fetchData();
    } else toast.error(result.message, { duration: 1e4 });
    return result.ok;
  }
  async function moveTask(id, newStatus) {
    const r = await fetch(`/api/ui/tasks/${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    if (r.ok) {
      fetchData();
      return;
    }
    const body = await r.json().catch(() => null);
    toast.error(apiErrorMessage(body, i18n2("kanbanPage.moveFailed", { status: r.status })), { duration: 1e4 });
  }
  function onDragStart(id) {
    setDragId(id);
  }
  function onDragEnd() {
    setDragId(null);
    dragOver.current = null;
  }
  function onDragOverCol(status) {
    dragOver.current = status;
  }
  async function onDropCol(status) {
    if (dragId && status !== "IN_PROGRESS") {
      await moveTask(dragId, status);
    } else if (dragId && status === "IN_PROGRESS") {
      toast(i18n2("kanbanPage.inProgressManaged"));
    }
    setDragId(null);
    dragOver.current = null;
  }
  function taskCard(t4) {
    const runAgent = taskRunAgent(t4);
    const known = identities.get(runAgent);
    return /* @__PURE__ */ createElement4(
      KanbanCardHost,
      {
        key: t4.id,
        value: {
          kind: "task",
          density: "card",
          task: t4,
          board: taskById,
          now,
          agent: known?.identity ?? pseudoIdentity(runAgent),
          agentRole: known?.role ?? null,
          todo: typeof t4.todo_id === "number" ? todos.get(t4.todo_id) ?? null : null,
          needsAction: !!t4.mission_id && agentStateByMission.get(t4.mission_id) === "needs_action",
          dragging: dragId === t4.id,
          // What the vault sees at spawn: the agent's project, not `task.project`.
          modelTarget: { agent: runAgent, project: projectByAgent.get(runAgent) },
          // A running task stays in its column: the product card makes the same
          // call. One that waits for a person moves only with their answer.
          drag: { draggable: t4.status !== "IN_PROGRESS" && !waitsForPerson(t4), onDragStart: () => onDragStart(t4.id), onDragEnd },
          open: () => openTask(t4),
          stop: () => {
            if (t4.mission_id) void stopMission(t4.mission_id);
          },
          markMerged: () => setMergeTask(t4),
          openGraph: (focusId) => {
            if (t4.series_id) setGraphView({ seriesId: t4.series_id, focusId });
          },
          refresh: fetchData
        }
      }
    );
  }
  const controlClass = "flex h-9 items-center gap-2 rounded-lg bg-field-ink/[0.06] px-2.5";
  const triggerClass = "h-8 border-0 bg-transparent px-1 text-[13px] shadow-none focus:ring-0 focus:ring-offset-0";
  return /* @__PURE__ */ createElement4(Fragment, null, showNew && /* @__PURE__ */ createElement4(
    TaskFormModal,
    {
      agents,
      defaultAgent,
      onSaved: fetchData,
      onClose: () => setShowNew(false)
    }
  ), mergeTask && /* @__PURE__ */ createElement4(MarkMergedDialog, { task: mergeTask, onClose: () => setMergeTask(null), onMerged: () => {
    void fetchData();
  } }), graphView && /* @__PURE__ */ createElement4(
    SeriesGraphDialog,
    {
      open: true,
      onOpenChange: (o) => {
        if (!o) setGraphView(null);
      },
      tasks,
      seriesId: graphView.seriesId,
      focusId: graphView.focusId,
      onOpenTask: (task) => {
        setGraphView(null);
        openTask(task);
      }
    }
  ), /* @__PURE__ */ createElement4(Suspense, { fallback: null }, /* @__PURE__ */ createElement4(BoardLinks, { onStep: setAnsweringStep, onTask: (id) => {
    void openEditor(id);
  } })), answeringStep && /* @__PURE__ */ createElement4(
    HumanStepDialog,
    {
      stepId: answeringStep,
      step: humanSteps.find((s) => s.id === answeringStep) ?? null,
      onClose: () => setAnsweringStep(null),
      onAnswered: () => {
        void rereadHumanSteps();
        void fetchData();
      }
    }
  ), editTask && /* @__PURE__ */ createElement4(
    TaskFormModal,
    {
      key: editTask.id,
      agents,
      task: editTask,
      onSaved: fetchData,
      onDelete: () => deleteTask(editTask.id),
      onClose: () => setEditTask(null)
    }
  ), /* @__PURE__ */ createElement4("header", { className: "flex flex-wrap items-center gap-3 pb-3" }, /* @__PURE__ */ createElement4("h1", { className: "m-0 mr-1 text-[22px] font-semibold -tracking-[0.01em]" }, i18n2("kanbanPage.title")), /* @__PURE__ */ createElement4("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement4("label", { className: controlClass }, /* @__PURE__ */ createElement4("span", { className: "text-[12px] text-muted-foreground" }, i18n2("kanbanPage.filterProject")), /* @__PURE__ */ createElement4(
    Select,
    {
      value: filters.project,
      onValueChange: (project) => changeFilters(withProject(filters, project, agents))
    },
    /* @__PURE__ */ createElement4(SelectTrigger, { "aria-label": i18n2("kanbanPage.filterProject"), className: triggerClass }, /* @__PURE__ */ createElement4(SelectValue, null)),
    /* @__PURE__ */ createElement4(SelectContent, null, /* @__PURE__ */ createElement4(SelectItem, { value: ALL_FILTER }, i18n2("kanbanPage.filterAll")), projectOptions(agents, tasks, filters).map((slug) => /* @__PURE__ */ createElement4(SelectItem, { key: slug, value: slug }, projectMeta.get(slug)?.name || slug)))
  )), /* @__PURE__ */ createElement4("label", { className: controlClass }, /* @__PURE__ */ createElement4("span", { className: "text-[12px] text-muted-foreground" }, i18n2("kanbanPage.filterAgent")), /* @__PURE__ */ createElement4(Select, { value: filters.agent, onValueChange: (agent) => changeFilters({ ...filters, agent }) }, /* @__PURE__ */ createElement4(SelectTrigger, { "aria-label": i18n2("kanbanPage.filterAgent"), className: triggerClass }, /* @__PURE__ */ createElement4(SelectValue, null)), /* @__PURE__ */ createElement4(SelectContent, null, /* @__PURE__ */ createElement4(SelectItem, { value: ALL_FILTER }, i18n2("kanbanPage.filterAll")), agentOptions(agents, filters).map((name) => /* @__PURE__ */ createElement4(SelectItem, { key: name, value: name }, identities.get(name)?.identity.label ?? name))))), /* @__PURE__ */ createElement4("label", { className: controlClass }, /* @__PURE__ */ createElement4(Search, { className: "size-3.5 flex-none text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement4(
    "input",
    {
      type: "search",
      value: qDraft,
      onChange: (e) => setQDraft(e.target.value),
      placeholder: i18n2("kanbanPage.filterSearchPlaceholder"),
      "aria-label": i18n2("kanbanPage.filterSearch"),
      className: "h-8 w-48 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70 [@media_(pointer:coarse)]:text-[16px]"
    }
  )), isFiltered(filters) && /* @__PURE__ */ createElement4(
    Button,
    {
      variant: "ghost",
      size: "sm",
      onClick: () => changeFilters(DEFAULT_KANBAN_FILTERS),
      className: "h-9 px-2.5 text-[12.5px] text-muted-foreground"
    },
    i18n2("kanbanPage.resetFilters")
  )), /* @__PURE__ */ createElement4("div", { className: "ml-auto flex items-center gap-3" }, /* @__PURE__ */ createElement4(Button, { asChild: true, variant: "ghost", size: "sm", className: "h-9 gap-1.5 px-3 text-[13px]" }, /* @__PURE__ */ createElement4(Link, { href: filters.project === ALL_FILTER ? "/kanban/pipelines" : `/kanban/pipelines?project=${encodeURIComponent(filters.project)}` }, /* @__PURE__ */ createElement4(Route, { className: "size-4", "aria-hidden": true }), i18n2("kanbanPage.pipelines"))), /* @__PURE__ */ createElement4(Button, { size: "sm", onClick: () => setShowNew(true), className: "h-9 gap-1.5 px-4 text-[13px] font-semibold" }, /* @__PURE__ */ createElement4(Plus, { className: "size-4", "aria-hidden": true }), i18n2("kanbanPage.newTask")))), /* @__PURE__ */ createElement4(
    "div",
    {
      className: cn2(
        "timon-island-backdrop flex min-h-0 flex-1 gap-[var(--timon-island-gap)] overflow-x-auto overflow-y-hidden rounded-[var(--timon-island-radius)] p-[var(--timon-island-gap)] [-webkit-overflow-scrolling:touch] md:grid md:overflow-hidden",
        kanbanGridClass(colonnesPlugins.length + (needsYou.length > 0 ? 1 : 0))
      )
    },
    /* @__PURE__ */ createElement4(KanbanFiltersContext.Provider, { value: filters }, colonnesPlugins.map(({ id, pluginId, Component }) => /* @__PURE__ */ createElement4("div", { key: id, className: "flex w-[82vw] flex-none flex-col overflow-hidden md:w-auto" }, /* @__PURE__ */ createElement4(PluginBoundary, { pluginId }, /* @__PURE__ */ createElement4(Component, null))))),
    needsYou.length > 0 && /* @__PURE__ */ createElement4(
      "section",
      {
        "data-needs-you": "",
        "aria-label": i18n2("kanbanPipelines.needsYou.column"),
        className: "timon-island order-first flex w-[82vw] flex-none flex-col md:order-none md:w-auto",
        style: columnWash("--primary")
      },
      /* @__PURE__ */ createElement4(KanbanColumnHeader, { label: i18n2("kanbanPipelines.needsYou.column"), count: formatNumber(needsYou.length), dotClass: "bg-primary" }),
      /* @__PURE__ */ createElement4("div", { className: "flex flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden p-2 pb-6" }, /* @__PURE__ */ createElement4(AnswerStepContext.Provider, { value: setAnsweringStep }, needsYou.map((entry) => {
        if (entry.kind === "task") return taskCard(entry.task);
        const { step } = entry;
        const answer = () => setAnsweringStep(step.id);
        return /* @__PURE__ */ createElement4(
          NeedsYouCard,
          {
            key: step.id,
            "data-needs-you-step": step.id,
            title: step.root_title ?? step.task_title ?? step.step_id,
            step: step.step_id,
            who: i18n2("kanbanPipelines.boardCard.personYours"),
            deadlineAt: step.deadline_at,
            onOpen: answer,
            onAnswer: answer
          }
        );
      })))
    ),
    COLUMNS.map((col) => {
      const allCards = byCol[col.key];
      const cards = col.key === "DONE" ? allCards.slice(0, doneLimit) : allCards;
      const doneCount = doneTotal === null ? allCards.length : Math.max(0, doneTotal - doneApart);
      const doneHidden = col.key === "DONE" ? doneCount - cards.length : 0;
      const label = i18n2(col.labelKey);
      return /* @__PURE__ */ createElement4(
        "section",
        {
          key: col.key,
          "aria-label": label,
          className: cn2(
            "timon-island flex w-[82vw] flex-none flex-col transition-shadow md:w-auto",
            dragId && col.key !== "IN_PROGRESS" && "ring-2 ring-inset ring-primary/40"
          ),
          style: columnWash(col.tint),
          onDragOver: (e) => {
            e.preventDefault();
            onDragOverCol(col.key);
          },
          onDrop: () => onDropCol(col.key)
        },
        /* @__PURE__ */ createElement4(
          KanbanColumnHeader,
          {
            label,
            count: formatNumber(col.key === "DONE" ? doneCount : cards.length),
            dotClass: col.dot,
            pulse: col.key === "IN_PROGRESS" && cards.length > 0
          }
        ),
        /* @__PURE__ */ createElement4("div", { className: "flex flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden p-2 pb-6 [mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)]" }, allCards.length === 0 ? /* @__PURE__ */ createElement4(KanbanColumnEmpty, null, i18n2(col.emptyKey)) : cards.map(taskCard), doneHidden > 0 && /* @__PURE__ */ createElement4(
          "button",
          {
            type: "button",
            onClick: () => setDoneLimit((l) => l + DONE_PAGE_SIZE),
            className: "w-full rounded-lg px-2 py-2 text-left text-[12.5px] tabular-nums text-primary transition-colors hover:bg-muted/50"
          },
          i18n2("kanbanPage.moreTasks", { count: doneHidden })
        ))
      );
    })
  ));
}

// src/page.tsx
function KanbanPage() {
  return /* @__PURE__ */ createElement5("div", { className: "relative z-[1] flex h-full min-h-0 flex-col px-6 pb-4 pt-3" }, /* @__PURE__ */ createElement5(KanbanClient, null));
}
export {
  KanbanPage
};
