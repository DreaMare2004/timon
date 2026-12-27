import {
  ProposalChip,
  useForgeProposals
} from "/api/ui/plugin-bundles/kanban/client-chunk-LAFDJLG4.js";
import {
  AuthorBadge,
  MetaBadge,
  ProgressBadge,
  TodoLandingSlot,
  TodoOriginChips,
  UrgencyBadge,
  linkIssue,
  todoAuthorLabel,
  todoHasOrigin,
  todoIssues,
  useTodoLandingReplaced
} from "/api/ui/plugin-bundles/kanban/client-chunk-EMF3ANAS.js";
import {
  openForgeProposal
} from "/api/ui/plugin-bundles/kanban/client-chunk-YJNI4BIH.js";
import {
  isPending
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import {
  safeHref
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  CircleCheck,
  Clock,
  GitMerge,
  Hourglass,
  Link2,
  Network,
  Paperclip,
  RotateCcw,
  Send,
  ShieldAlert,
  Shuffle,
  Square,
  SquareArrowOutUpRight,
  Trash2,
  UserRound
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-kanban-card.tsx
import { createElement as createElement10 } from "react";
import { useKanbanCard } from "@timon/ui";

// src/kanban-task-card.tsx
import { createElement as createElement5, Fragment as Fragment4, useContext } from "react";
import {
  ActiveAgentAvatar,
  AgentAvatar,
  approvalPill,
  blockedForLine,
  canMarkMerged,
  chatHref,
  ChatLink,
  ClampedText,
  daemonMessageText,
  dispatchWaitLine,
  effectiveProgress,
  formatRunningFor,
  formatScheduled,
  interruptionLabel,
  parseDeps as parseDeps2,
  pendingPermissionLine,
  priorityTone,
  RoleBadge,
  StatusLabel,
  taskRunAgent,
  unblocksCount,
  useAgentLabels as useAgentLabels2,
  waitingOnCount
} from "@timon/system";
import { BoardCard as BoardCard2, cn as cn4, formatDateTime as formatDateTime2, t as i18n4 } from "@timon/ui";

// src/kanban-columns.ts
var BOARD_STATUSES = ["PENDING", "IN_PROGRESS", "DONE", "BLOCKED"];
function columnStatus(status) {
  return BOARD_STATUSES.includes(status) ? status : "DONE";
}
function groupByColumn(tasks) {
  const byCol = { PENDING: [], IN_PROGRESS: [], DONE: [], BLOCKED: [] };
  for (const t4 of tasks) byCol[columnStatus(t4.status)].push(t4);
  return byCol;
}
function waitsForPerson(task) {
  return !!task.awaiting_approval || !!task.awaiting_person && task.status === "PENDING";
}
function splitBoard(loaded, shown, steps) {
  const kept = new Set(shown.map((t4) => t4.id));
  const known = new Set(loaded.map((t4) => t4.id));
  const waiting = loaded.filter((t4) => waitsForPerson(t4) && (kept.has(t4.id) || !!t4.awaiting_person?.can_answer || !!t4.awaiting_approval?.can_resolve));
  const ranked = [
    ...waiting.map((task) => ({
      entry: { kind: "task", task },
      deadline: task.awaiting_person?.deadline_at ?? Number.POSITIVE_INFINITY,
      since: task.awaiting_approval?.requested_at ?? task.created_at
    })),
    ...steps.filter((s) => !known.has(s.task_id)).map((step) => ({
      entry: { kind: "step", step },
      deadline: step.deadline_at ?? Number.POSITIVE_INFINITY,
      since: step.opened_at
    }))
  ];
  ranked.sort((a, b) => a.deadline === b.deadline ? a.since - b.since : a.deadline - b.deadline);
  return {
    needsYou: ranked.map((r) => r.entry),
    byColumn: groupByColumn(shown.filter((t4) => !waitsForPerson(t4)))
  };
}

// src/needs-you-card.tsx
import { createContext, createElement, Fragment } from "react";
import { BoardCard, Button, cn, formatDateTime, t } from "@timon/ui";
var AnswerStepContext = createContext(null);
function NeedsYouCard({ title, step, who, deadlineAt, onOpen, onAnswer, ...rest }) {
  return /* @__PURE__ */ createElement(
    BoardCard,
    {
      ...rest,
      "data-needs-you-card": "",
      onOpen,
      title: /* @__PURE__ */ createElement("span", { "data-card-title": "" }, title),
      context: /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("span", { className: "break-words text-[12px] text-muted-foreground" }, t("kanbanPipelines.needsYou.step", { step })), /* @__PURE__ */ createElement("span", { className: cn("flex items-start gap-1.5 text-[11.5px]", onAnswer ? "font-medium text-warning" : "text-muted-foreground") }, /* @__PURE__ */ createElement(UserRound, { className: "mt-px size-3.5 flex-none", "aria-hidden": true }), /* @__PURE__ */ createElement("span", { className: "min-w-0 break-words" }, who, deadlineAt !== null && /* @__PURE__ */ createElement("span", { className: "font-normal tabular-nums" }, " · ", t("kanbanPipelines.boardCard.personDeadline", { date: formatDateTime(deadlineAt, { dateStyle: "short", timeStyle: "short" }) })))), onAnswer && /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", "data-needs-you-answer": "", onClick: onAnswer, className: "mt-1 h-8 w-full" }, t("kanbanPipelines.needsYou.answer")))
    }
  );
}

// src/series-graph.ts
function parseDeps(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => typeof x === "string" && x.length > 0);
  } catch {
    return [];
  }
}
function hasSeriesGraph(task) {
  return typeof task.series_id === "string" && task.series_id.trim().length > 0;
}
var FOLDABLE_TYPES = /* @__PURE__ */ new Set(["review", "merge", "doc"]);
function codeAncestors(start, members, depsOf) {
  const found = /* @__PURE__ */ new Set();
  const seen = /* @__PURE__ */ new Set([start]);
  const queue = [...depsOf.get(start) ?? []];
  while (queue.length > 0) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const task = members.get(id);
    if (!task) continue;
    if (task.type === "code") {
      found.add(id);
      continue;
    }
    if (!FOLDABLE_TYPES.has(task.type ?? "")) continue;
    queue.push(...depsOf.get(id) ?? []);
  }
  return found;
}
function foldChain(members, depsOf) {
  const hostOf = /* @__PURE__ */ new Map();
  for (const [id, task] of members) {
    if (!FOLDABLE_TYPES.has(task.type ?? "")) continue;
    const hosts = codeAncestors(id, members, depsOf);
    if (hosts.size !== 1) continue;
    const host = [...hosts][0];
    if (host !== void 0 && host !== id) hostOf.set(id, host);
  }
  return hostOf;
}
function rankNodes(ids, edges) {
  const indegree = new Map(ids.map((id) => [id, 0]));
  const outgoing = new Map(ids.map((id) => [id, []]));
  for (const e of edges) {
    outgoing.get(e.from)?.push(e.to);
    indegree.set(e.to, (indegree.get(e.to) ?? 0) + 1);
  }
  const rank = /* @__PURE__ */ new Map();
  let wave = ids.filter((id) => (indegree.get(id) ?? 0) === 0);
  let depth = 0;
  while (wave.length > 0) {
    for (const id of wave) rank.set(id, depth);
    const next = [];
    for (const id of wave) {
      for (const to of outgoing.get(id) ?? []) {
        const left = (indegree.get(to) ?? 0) - 1;
        indegree.set(to, left);
        if (left === 0 && !rank.has(to)) next.push(to);
      }
    }
    depth += 1;
    wave = next;
  }
  const cycleIds = ids.filter((id) => !rank.has(id));
  for (const id of cycleIds) rank.set(id, depth);
  return { rank, cycleIds };
}
function propagateBlocked(ids, edges, isBlocked) {
  const outgoing = new Map(ids.map((id) => [id, []]));
  for (const e of edges) outgoing.get(e.from)?.push(e.to);
  const held = /* @__PURE__ */ new Set();
  const queue = ids.filter(isBlocked).flatMap((id) => outgoing.get(id) ?? []);
  while (queue.length > 0) {
    const id = queue.shift();
    if (held.has(id)) continue;
    held.add(id);
    queue.push(...outgoing.get(id) ?? []);
  }
  return held;
}
function buildSeriesGraph(tasks, opts) {
  const memberList = tasks.filter((t4) => t4.series_id === opts.seriesId);
  const members = new Map(memberList.map((t4) => [t4.id, t4]));
  const inputOrder = new Map(memberList.map((t4, i) => [t4.id, i]));
  const depsOf = /* @__PURE__ */ new Map();
  let ignoredDeps = 0;
  for (const task of memberList) {
    const kept = [];
    for (const dep of parseDeps(task.deps)) {
      if (members.has(dep)) kept.push(dep);
      else ignoredDeps += 1;
    }
    depsOf.set(task.id, kept);
  }
  const hostOf = foldChain(members, depsOf);
  const representative = (id) => hostOf.get(id) ?? id;
  const nodeIds = memberList.map((t4) => t4.id).filter((id) => !hostOf.has(id));
  const seenEdge = /* @__PURE__ */ new Set();
  const edges = [];
  for (const [id, deps] of depsOf) {
    const to = representative(id);
    for (const dep of deps) {
      const from = representative(dep);
      if (from === to) continue;
      const key = `${from} ${to}`;
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      edges.push({ from, to });
    }
  }
  const { rank, cycleIds } = rankNodes(nodeIds, edges);
  const satellitesOf = /* @__PURE__ */ new Map();
  for (const [id, host] of hostOf) {
    const task = members.get(id);
    if (!task) continue;
    const list = satellitesOf.get(host) ?? [];
    list.push(task);
    satellitesOf.set(host, list);
  }
  for (const list of satellitesOf.values()) {
    list.sort((a, b) => (inputOrder.get(a.id) ?? 0) - (inputOrder.get(b.id) ?? 0));
  }
  const blockedIds = new Set(
    nodeIds.filter((id) => {
      if (members.get(id)?.status === "BLOCKED") return true;
      return (satellitesOf.get(id) ?? []).some((s) => s.status === "BLOCKED");
    })
  );
  const held = propagateBlocked(nodeIds, edges, (id) => blockedIds.has(id));
  const rawFocus = opts.focusId ?? null;
  const focusHost = rawFocus && members.has(rawFocus) ? representative(rawFocus) : null;
  const nodes = nodeIds.map((id) => ({
    id,
    task: members.get(id),
    rank: rank.get(id) ?? 0,
    order: 0,
    satellites: satellitesOf.get(id) ?? [],
    blockedUpstream: held.has(id) && !blockedIds.has(id),
    focused: focusHost === id,
    focusedSatelliteId: focusHost === id && rawFocus !== id ? rawFocus : null,
    inCycle: cycleIds.includes(id)
  }));
  const maxRank = nodes.reduce((m, n) => Math.max(m, n.rank), 0);
  const ranks = Array.from(
    { length: nodes.length > 0 ? maxRank + 1 : 0 },
    () => []
  );
  for (const n of nodes) ranks[n.rank]?.push(n);
  for (const column of ranks) {
    column.sort((a, b) => (inputOrder.get(a.id) ?? 0) - (inputOrder.get(b.id) ?? 0));
    column.forEach((n, i) => {
      n.order = i;
    });
  }
  return {
    nodes,
    edges,
    ranks,
    hasCycle: cycleIds.length > 0,
    cycleIds,
    ignoredDeps,
    focusId: rawFocus
  };
}
function formatElapsed(sinceMs, nowMs) {
  const delta = Math.max(0, nowMs - sinceMs);
  const minutes = Math.floor(delta / 6e4);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
  return `${Math.floor(hours / 24)}d`;
}

// src/task-links-badge.tsx
import { createElement as createElement2, Fragment as Fragment2, useId, useState } from "react";
import { cn as cn2, t as i18n } from "@timon/ui";
function TaskLinksBadge({ label, header, links, byId, tone = "muted" }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "aria-expanded": open,
      "aria-controls": listId,
      title: header,
      onClick: (e) => {
        e.stopPropagation();
        setOpen((v) => !v);
      },
      className: "group inline-flex min-h-6 min-w-6 items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
    },
    /* @__PURE__ */ createElement2(
      "span",
      {
        className: cn2(
          "tabular-nums transition-colors",
          tone === "plain" ? "text-[12px] text-muted-foreground group-hover:text-primary" : "rounded border px-1 text-[10px] group-hover:border-primary/50",
          tone === "chain" && "border-warning/40 bg-warning/10 text-warning",
          tone === "muted" && "border-border bg-muted/30 text-muted-foreground/70 group-hover:text-primary"
        )
      },
      label
    )
  ), open && // `order-last basis-full` puts the list on its own line under the
  // badge row, whichever badge opened it.
  /* @__PURE__ */ createElement2(
    "div",
    {
      id: listId,
      role: "region",
      "aria-label": header,
      onClick: (e) => e.stopPropagation(),
      className: "order-last basis-full cursor-default rounded-md bg-muted/40 px-2 py-1.5 text-[11px] leading-snug"
    },
    /* @__PURE__ */ createElement2("div", { className: "mb-1 text-muted-foreground" }, header),
    /* @__PURE__ */ createElement2("ul", { className: "space-y-0.5" }, links.map((link) => {
      const task = byId.get(link.id);
      return /* @__PURE__ */ createElement2("li", { key: link.id, className: "break-words" }, /* @__PURE__ */ createElement2("span", { className: "tabular-nums text-muted-foreground/70" }, "#", link.id.slice(0, 8)), " ", task ? /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2("span", { className: "text-foreground/90" }, task.title), " ", /* @__PURE__ */ createElement2("span", { className: "text-muted-foreground/70" }, "(", task.status, ")")) : /* @__PURE__ */ createElement2("span", { className: "text-muted-foreground/70" }, i18n("kanbanPage.notOnBoard")), link.kind === "chain" && /* @__PURE__ */ createElement2("span", { className: "text-warning" }, " · ", i18n("kanbanPage.chainLink")));
    }))
  ));
}

// src/task-params-badge.tsx
import { createElement as createElement3, Fragment as Fragment3, useState as useState2 } from "react";
import {
  backendShortName,
  canEditTaskModel,
  ModelPickerPopover,
  saveTaskModel,
  shortModelName,
  taskModelMark,
  taskModelPick,
  toast,
  withTaskModel
} from "@timon/system";
import { BrandMark, cn as cn3, t as i18n2, useBackendCatalog } from "@timon/ui";
var CHIP_CLASS = "inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted/60 px-1.5 py-0.5 tabular-nums text-[11px] text-muted-foreground";
function TaskParamsBadge({ task: stored, onSaved, target }) {
  const catalog = useBackendCatalog();
  const [open, setOpen] = useState2(false);
  const [optimistic, setOptimistic] = useState2(null);
  const task = optimistic ? withTaskModel(stored, optimistic.pick) : stored;
  const editable = canEditTaskModel(stored.status);
  async function choose(pick) {
    setOptimistic({ pick });
    const result = await saveTaskModel(stored.id, pick);
    if (result.ok) await onSaved?.();
    else toast.error(i18n2("kanbanPage.modelSaveFailed", { error: result.error }));
    setOptimistic(null);
  }
  const parseList = (raw) => {
    if (!raw) return [];
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j) ? j.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  };
  const skills = parseList(task.extra_skills);
  const mcps = parseList(task.extra_mcp_servers);
  const tools = parseList(task.extra_allowed_tools);
  const backend = backendShortName(catalog, task.effective_backend ?? "");
  const model = task.effective_model ?? task.model_override ?? null;
  const mode = task.permission_mode_override;
  const shortModel = model ? shortModelName(model) : null;
  const extrasCount = (mode ? 1 : 0) + skills.length + mcps.length + tools.length;
  const mark = taskModelMark(catalog, task);
  const summary = /* @__PURE__ */ createElement3(Fragment3, null, mark.empty ? /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground" }, i18n2("kanbanPage.card.modelInherited")) : /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(
    BrandMark,
    {
      icon: mark.icon,
      brand: mark.brand,
      slug: mark.slug,
      fallbackIcon: mark.fallbackIcon,
      fallbackBrand: mark.fallbackBrand,
      className: "size-3.5"
    }
  ), /* @__PURE__ */ createElement3("span", { className: cn3("min-w-0 truncate", mark.inherited ? "text-muted-foreground" : "text-foreground/90") }, shortModel ?? backend)), extrasCount > 0 && /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/70" }, "+", extrasCount), editable && /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/40", "aria-hidden": true }, "▾"));
  const details = /* @__PURE__ */ createElement3(
    "span",
    {
      role: "tooltip",
      className: cn3(
        "invisible absolute left-0 top-[calc(100%+4px)] z-20 w-[220px] rounded-md border border-border bg-popover px-2.5 py-2 text-left tabular-nums text-[10.5px] text-foreground/80 shadow-xl opacity-0 transition-opacity",
        !open && "group-hover/params:visible group-hover/params:opacity-100 group-focus-within/params:visible group-focus-within/params:opacity-100"
      )
    },
    /* @__PURE__ */ createElement3("div", { className: "mb-1" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.backend")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, backend)),
    /* @__PURE__ */ createElement3("div", { className: "mb-1" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.model")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, model ?? i18n2("kanbanPage.defaultModel", { backend }))),
    mark.inherited && /* @__PURE__ */ createElement3("div", { className: "mb-1 text-muted-foreground/80" }, i18n2("kanbanPage.card.modelInheritedHint")),
    mode && /* @__PURE__ */ createElement3("div", { className: "mb-1" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.permission")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, mode)),
    skills.length > 0 && /* @__PURE__ */ createElement3("div", { className: "mb-1" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.skills")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, skills.join(", "))),
    mcps.length > 0 && /* @__PURE__ */ createElement3("div", { className: "mb-1" }, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.mcp")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, mcps.join(", "))),
    tools.length > 0 && /* @__PURE__ */ createElement3("div", null, /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/60" }, i18n2("kanbanPage.paramsTip.tools")), " ", /* @__PURE__ */ createElement3("span", { className: "text-foreground" }, tools.join(", ")))
  );
  if (!editable) {
    return /* @__PURE__ */ createElement3("span", { className: CHIP_CLASS, "data-task-params": "read-only" }, summary);
  }
  return (
    // The card opens on click: nothing here may reach it, the panel included
    // (portalled, but React events still bubble up the component tree).
    /* @__PURE__ */ createElement3(
      "span",
      {
        className: "group/params relative inline-flex",
        "data-task-params": "editable",
        onClick: (e) => e.stopPropagation()
      },
      /* @__PURE__ */ createElement3(
        ModelPickerPopover,
        {
          value: taskModelPick(catalog, task.backend_override, task.model_override),
          onChange: (pick) => {
            void choose(pick);
          },
          target,
          inherit: { label: i18n2("taskForm.modelInherit"), hint: i18n2("taskForm.modelInheritHint") },
          align: "start",
          open,
          onOpenChange: setOpen,
          disabled: optimistic !== null,
          renderTrigger: (trigger) => /* @__PURE__ */ createElement3(
            "button",
            {
              type: "button",
              ...trigger,
              "aria-label": i18n2("kanbanPage.modelChange", { model: [backend, model].filter(Boolean).join(" / ") }),
              className: cn3(CHIP_CLASS, "cursor-pointer transition-colors hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-70")
            },
            summary
          )
        }
      ),
      details
    )
  );
}

// src/task-runner-badge.tsx
import { createElement as createElement4 } from "react";
import { runByTitle, useAgentLabels } from "@timon/system";
import { t as i18n3 } from "@timon/ui";
function TaskRunnerBadge({ named, runBy }) {
  const labelOf = useAgentLabels();
  const title = runByTitle(labelOf(named), { ...runBy, agent: labelOf(runBy.agent) });
  return /* @__PURE__ */ createElement4(
    "span",
    {
      title,
      "aria-label": title,
      "data-task-runner": runBy.agent,
      "data-task-runner-planned": runBy.planned ? "" : void 0,
      className: "inline-flex max-w-[180px] items-center gap-1 text-[11px] text-muted-foreground"
    },
    /* @__PURE__ */ createElement4(Shuffle, { className: "size-3 flex-none", "aria-hidden": true }),
    /* @__PURE__ */ createElement4("span", { className: "truncate" }, i18n3("kanbanPage.runBy.assigned", { named: labelOf(named) }))
  );
}

// src/kanban-task-card.tsx
var PRIORITY_CLASS = {
  low: "text-muted-foreground/70",
  normal: "text-muted-foreground",
  high: "rounded bg-warning/10 px-1.5 font-semibold text-warning",
  urgent: "rounded bg-destructive/10 px-1.5 font-semibold text-destructive"
};
var ICON_BUTTON = "grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
function CardText({ text, resetKey, className, children }) {
  return /* @__PURE__ */ createElement5(
    ClampedText,
    {
      text,
      resetKey,
      clampClass: "line-clamp-3",
      likelyOverflows: text.split("\n").length > 3 || text.length > 135,
      className: cn4("whitespace-pre-wrap break-words", className),
      expandedClassName: "max-h-48 overflow-y-auto"
    },
    children
  );
}
function KanbanTaskCard({
  task: t4,
  byId,
  now,
  agent,
  agentRole,
  todo,
  needsAction,
  dragging,
  modelTarget,
  onOpen,
  onStop,
  onMarkMerged,
  onOpenGraph,
  onSaved,
  onDragStart,
  onDragEnd
}) {
  const labelOf = useAgentLabels2();
  const answerStep = useContext(AnswerStepContext);
  if (waitsForPerson(t4)) {
    const person2 = t4.awaiting_person ?? null;
    const approval = t4.awaiting_approval ?? null;
    const canAnswer = approval ? approval.can_resolve : !!person2?.can_answer;
    return /* @__PURE__ */ createElement5(
      NeedsYouCard,
      {
        "data-task-card": t4.id,
        "data-awaiting-person": person2?.id,
        "data-awaiting-approval": approval?.id,
        title: (approval?.root_title ?? person2?.root_title) || t4.title,
        step: approval?.step_id ?? person2?.step_id ?? "",
        who: approval ? approvalPill(approval) : i18n4(person2?.can_answer ? "kanbanPipelines.boardCard.personYours" : "kanbanPipelines.boardCard.personOther"),
        deadlineAt: approval ? null : person2?.deadline_at ?? null,
        onOpen,
        onAnswer: !canAnswer ? null : !approval && person2 && answerStep ? () => answerStep(person2.id) : onOpen
      }
    );
  }
  const running = t4.status === "IN_PROGRESS";
  const deps = parseDeps2(t4.deps);
  const waits = waitingOnCount(deps, byId);
  const dependents = t4.dependents ?? [];
  const unblocks = unblocksCount(dependents, byId);
  const chain = dependents.filter((l) => l.kind === "chain").length;
  const attachments = t4.attachment_count ?? 0;
  const tone = priorityTone(t4.priority);
  const subtitle = [
    agentRole,
    running && t4.started_at ? formatRunningFor(t4.started_at, now) : null
  ].filter(Boolean).join(" · ");
  const scheduled = t4.scheduled_at ? formatScheduled(t4.scheduled_at) : null;
  const showsMission = !!t4.mission_id && (running || t4.status === "DONE" || t4.status === "BLOCKED");
  const waiting = running && t4.pending_permission ? pendingPermissionLine(t4.pending_permission, now) : null;
  const held = t4.status === "PENDING" && t4.dispatch_wait ? dispatchWaitLine(t4.dispatch_wait, now) : null;
  const identity = /* @__PURE__ */ createElement5(Fragment4, null, running ? /* @__PURE__ */ createElement5(
    ActiveAgentAvatar,
    {
      identity: agent,
      state: needsAction || waiting ? "needs_action" : "thinking",
      label: i18n4("kanbanPage.card.running")
    }
  ) : /* @__PURE__ */ createElement5(AgentAvatar, { identity: agent }), /* @__PURE__ */ createElement5("span", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5("span", { className: "truncate text-[13px] font-semibold" }, labelOf(taskRunAgent(t4))), subtitle && /* @__PURE__ */ createElement5("span", { className: "truncate text-[12px] tabular-nums text-muted-foreground" }, subtitle)), /* @__PURE__ */ createElement5(TaskParamsBadge, { task: t4, onSaved, target: modelTarget }));
  const badges = /* @__PURE__ */ createElement5(Fragment4, null, t4.type && /* @__PURE__ */ createElement5(RoleBadge, { role: t4.type, size: "sm", uppercase: false }), /* @__PURE__ */ createElement5("span", { "data-task-status": t4.status, className: "text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement5(StatusLabel, { status: t4.status })), t4.run_by && /* @__PURE__ */ createElement5(TaskRunnerBadge, { named: t4.agent_name, runBy: t4.run_by }), todo && /* @__PURE__ */ createElement5(Fragment4, null, /* @__PURE__ */ createElement5(MetaBadge, { title: i18n4("kanbanPage.card.todoLink") }, "#", todo.id), todo.urgency && /* @__PURE__ */ createElement5(UrgencyBadge, { value: todo.urgency }), effectiveProgress(todo.progress) !== "todo" && /* @__PURE__ */ createElement5(ProgressBadge, { value: effectiveProgress(todo.progress) })));
  const interrupted = t4.interrupted_reason ? interruptionLabel(t4.interrupted_reason) : null;
  const blocked = t4.blocked_reason ? daemonMessageText(t4.blocked_reason_code, t4.blocked_reason) : null;
  const validation = running && needsAction && !waiting;
  const person = t4.awaiting_person ?? null;
  const context = waiting || held || validation || person || t4.interrupted_reason || t4.blocked_reason ? /* @__PURE__ */ createElement5(Fragment4, null, person && // A person's step: no agent picks it up; its assignee answers its form
  // from the task, which the card opens.
  /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      "data-awaiting-person": person.id,
      "data-can-answer": person.can_answer ? "true" : void 0,
      onClick: (e) => {
        e.stopPropagation();
        onOpen();
      },
      className: cn4(
        "flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] font-semibold",
        person.can_answer ? "bg-warning/10 text-warning hover:bg-warning/20" : "bg-muted text-muted-foreground hover:bg-muted/80"
      )
    },
    /* @__PURE__ */ createElement5(UserRound, { className: "size-3.5 flex-none", "aria-hidden": true }),
    /* @__PURE__ */ createElement5("span", { className: "min-w-0 truncate" }, person.can_answer ? i18n4("kanbanPipelines.boardCard.personYours") : i18n4("kanbanPipelines.boardCard.personOther"), person.deadline_at !== null && /* @__PURE__ */ createElement5("span", { className: "font-normal" }, " · ", i18n4("kanbanPipelines.boardCard.personDeadline", { date: formatDateTime2(person.deadline_at, { dateStyle: "short", timeStyle: "short" }) })))
  ), held && /* @__PURE__ */ createElement5(
    "div",
    {
      "data-dispatch-wait": t4.dispatch_wait?.code,
      title: held.title,
      className: "flex min-w-0 items-start gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
    },
    /* @__PURE__ */ createElement5(Hourglass, { className: "mt-px size-3.5 flex-none", "aria-hidden": true }),
    /* @__PURE__ */ createElement5("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5 tabular-nums" }, /* @__PURE__ */ createElement5(CardText, { text: held.title, resetKey: t4.dispatch_wait?.code }, /* @__PURE__ */ createElement5("span", { className: "font-medium text-foreground" }, held.label), /* @__PURE__ */ createElement5("span", { className: "whitespace-nowrap" }, " · ", held.since)))
  ), waiting && /* @__PURE__ */ createElement5(
    "div",
    {
      "data-pending-permission": t4.pending_permission?.tool_name,
      title: waiting.title,
      className: "flex min-w-0 items-start gap-1 rounded-md bg-warning/10 px-1.5 py-0.5 text-[11px] text-warning"
    },
    /* @__PURE__ */ createElement5(ShieldAlert, { className: "mt-px size-3.5 flex-none animate-pulse", "aria-hidden": true }),
    /* @__PURE__ */ createElement5("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5 tabular-nums" }, /* @__PURE__ */ createElement5(CardText, { text: waiting.title, resetKey: t4.pending_permission?.tool_name }, /* @__PURE__ */ createElement5("span", { className: "font-semibold" }, waiting.label), waiting.deadline && /* @__PURE__ */ createElement5("span", { className: "whitespace-nowrap text-muted-foreground" }, " · ", waiting.deadline)))
  ), validation && /* @__PURE__ */ createElement5("div", { className: "flex animate-pulse items-center gap-1 rounded-md bg-warning/10 px-1.5 py-0.5 text-[11px] font-semibold text-warning" }, /* @__PURE__ */ createElement5("span", { "aria-hidden": true }, "⚠"), /* @__PURE__ */ createElement5("span", null, i18n4("kanbanPage.validationRequired"))), interrupted && /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-warning" }, /* @__PURE__ */ createElement5("span", { className: "rounded bg-warning/15 px-1.5 py-0.5 text-[10px] uppercase tabular-nums" }, t4.interrupted_reason), /* @__PURE__ */ createElement5("div", { className: "flex min-w-0 flex-1 basis-40 flex-col gap-0.5" }, /* @__PURE__ */ createElement5(CardText, { text: interrupted, className: "text-muted-foreground" }))), blocked && /* @__PURE__ */ createElement5("div", { "data-blocked-reason": "", className: "flex flex-col gap-1 rounded bg-destructive/10 px-2 py-1 text-[11.5px] text-destructive" }, /* @__PURE__ */ createElement5(CardText, { text: blocked }))) : null;
  const blockedFor = blockedForLine(t4, now);
  const meta = blockedFor || scheduled || waits > 0 || unblocks > 0 || attachments > 0 ? /* @__PURE__ */ createElement5(Fragment4, null, blockedFor && /* @__PURE__ */ createElement5("span", { "data-blocked-for": "", className: "whitespace-nowrap tabular-nums" }, blockedFor), scheduled && /* @__PURE__ */ createElement5("span", { className: "inline-flex items-center gap-1.5 whitespace-nowrap" }, /* @__PURE__ */ createElement5(Clock, { className: "size-3.5 flex-none text-primary", "aria-hidden": true }), /* @__PURE__ */ createElement5("span", null, i18n4("kanbanPage.card.scheduled")), /* @__PURE__ */ createElement5("span", { className: "font-medium text-foreground" }, scheduled.date, " · ", scheduled.time)), waits > 0 && /* @__PURE__ */ createElement5(
    TaskLinksBadge,
    {
      tone: "plain",
      label: i18n4("kanbanPage.card.waits", { count: waits }),
      header: i18n4("kanbanPage.depsTitle"),
      links: deps.map((id) => ({ id })),
      byId
    }
  ), unblocks > 0 && /* @__PURE__ */ createElement5(
    TaskLinksBadge,
    {
      tone: chain > 0 ? "chain" : "plain",
      label: i18n4("kanbanPage.card.unblocks", { count: unblocks }),
      header: i18n4("kanbanPage.dependentsTitle"),
      links: dependents,
      byId
    }
  ), attachments > 0 && /* @__PURE__ */ createElement5(
    "span",
    {
      className: "inline-flex items-center gap-1",
      title: i18n4("kanbanPage.card.attachments", { count: attachments }),
      "aria-label": i18n4("kanbanPage.card.attachments", { count: attachments })
    },
    /* @__PURE__ */ createElement5(Paperclip, { className: "size-3.5", "aria-hidden": true }),
    attachments
  )) : null;
  const graph = !!t4.series_id && hasSeriesGraph(t4);
  const merge = t4.status === "DONE" && canMarkMerged(t4);
  const stoppable = running && !!t4.mission_id;
  const actions = graph || merge || showsMission || stoppable ? /* @__PURE__ */ createElement5(Fragment4, null, graph && /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      title: i18n4("seriesGraph.openGraph"),
      "aria-label": i18n4("seriesGraph.openGraph"),
      onClick: () => onOpenGraph(t4.id),
      className: ICON_BUTTON
    },
    /* @__PURE__ */ createElement5(Network, { className: "size-3.5", "aria-hidden": true })
  ), merge && /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      title: i18n4("taskForm.markMerged.title"),
      "aria-label": i18n4("taskForm.markMerged.cardAction"),
      onClick: onMarkMerged,
      className: ICON_BUTTON
    },
    /* @__PURE__ */ createElement5(GitMerge, { className: "size-3.5", "aria-hidden": true })
  ), showsMission && t4.mission_id && /* @__PURE__ */ createElement5(
    ChatLink,
    {
      href: chatHref(taskRunAgent(t4), t4.mission_id),
      title: i18n4("kanbanPage.card.openMission"),
      "aria-label": i18n4("kanbanPage.card.openMission"),
      className: ICON_BUTTON
    },
    /* @__PURE__ */ createElement5(SquareArrowOutUpRight, { className: "size-3.5", "aria-hidden": true })
  ), stoppable && /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      title: i18n4("kanbanPage.card.stop"),
      "aria-label": i18n4("kanbanPage.card.stop"),
      onClick: onStop,
      className: cn4(ICON_BUTTON, "text-destructive hover:bg-destructive/10 hover:text-destructive")
    },
    /* @__PURE__ */ createElement5(Square, { className: "size-3 fill-current", "aria-hidden": true })
  )) : null;
  return /* @__PURE__ */ createElement5(
    BoardCard2,
    {
      "data-task-card": t4.id,
      draggable: !running,
      onDragStart,
      onDragEnd,
      onOpen,
      tone: running ? "running" : t4.status === "BLOCKED" ? "blocked" : "default",
      dragging,
      className: cn4((t4.status === "PENDING" || t4.status === "BLOCKED") && "active:cursor-grabbing"),
      identity,
      corner: /* @__PURE__ */ createElement5(
        "span",
        {
          className: cn4("text-[11.5px] tabular-nums", PRIORITY_CLASS[tone]),
          title: i18n4("kanbanPage.card.priority", { priority: t4.priority })
        },
        "P",
        t4.priority
      ),
      title: /* @__PURE__ */ createElement5("span", { "data-card-title": "" }, t4.title),
      badges,
      context,
      meta,
      actions
    }
  );
}

// src/kanban-todo-card.tsx
import { createElement as createElement9, Fragment as Fragment7 } from "react";
import { BoardCard as BoardCard4 } from "@timon/ui";

// src/project-todo-row.tsx
import { createElement as createElement8, Fragment as Fragment6 } from "react";
import { BoardCard as BoardCard3 } from "@timon/ui";

// src/todo-card-parts.tsx
import { createElement as createElement7, Fragment as Fragment5 } from "react";
import { effectiveProgress as effectiveProgress2, TODO_BADGE_SLOT, TodoBadgeSlot, useSlotEntries } from "@timon/system";
import { cn as cn5, formatDate, formatDateTime as formatDateTime3, t as t2, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@timon/ui";

// src/todo-proposal-chip.tsx
import { createElement as createElement6, useMemo } from "react";
var PR_URL = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)$/;
var same = (a, b) => a.toLowerCase() === b.toLowerCase();
function todoPulls(item) {
  const jobs = item.landing ? [item.landing, ...item.landing.jobs] : [];
  return jobs.flatMap((job) => {
    const m = job.prUrl ? PR_URL.exec(job.prUrl) : null;
    return m && job.prNumber !== null && Number(m[2]) === job.prNumber ? [{ repo: m[1], number: job.prNumber }] : [];
  });
}
function proposalsForTodo(pending, item) {
  if (!item.project) return [];
  const issues = todoIssues(item);
  const pulls = todoPulls(item);
  return pending.filter((p) => isPending(p) && p.project === item.project && (p.target.type === "issue" ? issues.some((i) => i.number === p.target.number && same(i.repo, p.repo)) : pulls.some((pr) => pr.number === p.target.number && same(pr.repo, p.repo))));
}
function mayWait(item) {
  return !!item.project && (todoIssues(item).length > 0 || todoPulls(item).length > 0);
}
function useTodoProposals(item) {
  const projects = useMemo(() => mayWait(item) && item.project ? [item.project] : [], [item]);
  const { pending } = useForgeProposals(projects);
  return useMemo(() => proposalsForTodo(pending, item), [pending, item]);
}
function TodoProposalChip({ proposals }) {
  return /* @__PURE__ */ createElement6(ProposalChip, { proposals, onOpen: (p) => openForgeProposal(p.project, p.id) });
}

// src/todo-card-parts.tsx
var TODO_ICON_BUTTON = "grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
function todoAuthor(item) {
  if (!item.author || item.links?.some((link) => link.provider === item.author)) return null;
  return todoAuthorLabel(item.author);
}
function useTodoHasBadges(item) {
  const plugins = useSlotEntries(TODO_BADGE_SLOT).length > 0;
  const landing = useTodoLandingReplaced() || !!item.landing;
  const waiting = useTodoProposals(item).length > 0;
  return !!item.urgency || effectiveProgress2(item.progress) !== "todo" || plugins || landing || todoHasOrigin(item) || waiting;
}
function TodoBadges({ item }) {
  const progress = effectiveProgress2(item.progress);
  const proposals = useTodoProposals(item);
  return /* @__PURE__ */ createElement7(Fragment5, null, item.urgency && /* @__PURE__ */ createElement7(UrgencyBadge, { value: item.urgency }), progress !== "todo" && /* @__PURE__ */ createElement7(ProgressBadge, { value: progress }), /* @__PURE__ */ createElement7(TodoOriginChips, { item }), /* @__PURE__ */ createElement7(TodoProposalChip, { proposals }), /* @__PURE__ */ createElement7(TodoLandingSlot, { item }), /* @__PURE__ */ createElement7(TodoBadgeSlot, { item }));
}
function TodoAttachmentCount({ item }) {
  const count = item.attachment_count ?? 0;
  if (count <= 0) return null;
  const label = t2("kanbanPage.card.attachments", { count });
  return /* @__PURE__ */ createElement7("span", { "data-todo-attachments": count, className: "inline-flex items-center gap-1 tabular-nums", title: label, "aria-label": label }, /* @__PURE__ */ createElement7(Paperclip, { className: "size-3.5", "aria-hidden": true }), count);
}
function TodoMeta({ item }) {
  const links = (item.links ?? []).filter((link) => !linkIssue(link));
  const moved = item.status === "done" && item.done_at ? item.done_at : item.updated_at;
  return /* @__PURE__ */ createElement7(Fragment5, null, /* @__PURE__ */ createElement7("span", { title: formatDateTime3(moved, { dateStyle: "medium", timeStyle: "short" }) }, formatDate(moved, { day: "numeric", month: "short" })), /* @__PURE__ */ createElement7(TodoAttachmentCount, { item }), links.map((link) => {
    const href = safeHref(link.url);
    const text = link.label || link.provider;
    const title = `${link.provider} · ${link.ref}`;
    return href ? /* @__PURE__ */ createElement7(
      "a",
      {
        key: `${link.provider}:${link.ref}`,
        href,
        target: "_blank",
        rel: "noopener noreferrer",
        title,
        className: "inline-flex min-w-0 max-w-[10rem] items-center gap-1 text-primary underline-offset-2 hover:underline"
      },
      /* @__PURE__ */ createElement7(Link2, { className: "size-3.5 flex-none", "aria-hidden": true }),
      /* @__PURE__ */ createElement7("span", { className: "truncate" }, text)
    ) : /* @__PURE__ */ createElement7("span", { key: `${link.provider}:${link.ref}`, title, className: "inline-flex min-w-0 max-w-[10rem] items-center gap-1" }, /* @__PURE__ */ createElement7(Link2, { className: "size-3.5 flex-none", "aria-hidden": true }), /* @__PURE__ */ createElement7("span", { className: "truncate" }, text));
  }));
}
function todoHasActions(card, toggle = true) {
  return !!(toggle && card.toggleDone || card.handoff || card.remove);
}
var TODO_TIP = "rounded-md bg-popover px-2 py-1 text-[11.5px] font-medium text-popover-foreground shadow-elev-2";
function TodoIconButton({ label, onClick, className, children }) {
  return /* @__PURE__ */ createElement7(Tooltip, null, /* @__PURE__ */ createElement7(TooltipTrigger, { asChild: true }, /* @__PURE__ */ createElement7("button", { type: "button", onClick, "aria-label": label, className: cn5(TODO_ICON_BUTTON, className) }, children)), /* @__PURE__ */ createElement7(TooltipContent, { side: "top", sideOffset: 4, className: TODO_TIP }, label));
}
function TodoActions({ card, toggle = true, className }) {
  const done = card.item.status === "done";
  const tick = toggle ? card.toggleDone : null;
  if (!todoHasActions(card, toggle)) return null;
  return /* @__PURE__ */ createElement7(TooltipProvider, { delayDuration: 300, skipDelayDuration: 300 }, tick && /* @__PURE__ */ createElement7(
    TodoIconButton,
    {
      label: done ? t2("projectTodo.reopen") : t2("projectTodo.markDone"),
      onClick: tick,
      className: cn5(!done && "hover:bg-primary/10 hover:text-primary", className)
    },
    done ? /* @__PURE__ */ createElement7(RotateCcw, { className: "size-3.5", "aria-hidden": true }) : /* @__PURE__ */ createElement7(CircleCheck, { className: "size-3.5", "aria-hidden": true })
  ), card.handoff && /* @__PURE__ */ createElement7(TodoIconButton, { label: t2("projectTodo.detail.handoff"), onClick: card.handoff, className }, /* @__PURE__ */ createElement7(Send, { className: "size-3.5", "aria-hidden": true })), card.remove && /* @__PURE__ */ createElement7(
    TodoIconButton,
    {
      label: t2("projectTodo.delete"),
      onClick: card.remove,
      className: cn5("hover:bg-destructive/10 hover:text-destructive", className)
    },
    /* @__PURE__ */ createElement7(Trash2, { className: "size-3.5", "aria-hidden": true })
  ));
}

// src/project-todo-row.tsx
function TodoRow({ card }) {
  const { item, show } = card;
  const done = item.status === "done";
  const hasBadges = useTodoHasBadges(item);
  const project = show.project && item.project;
  const author = show.author && item.author;
  const files = (item.attachment_count ?? 0) > 0;
  return /* @__PURE__ */ createElement8(
    BoardCard3,
    {
      as: "li",
      density: "row",
      "data-todo-card": item.id,
      corner: show.id ? `#${item.id}` : void 0,
      title: item.text,
      badges: hasBadges || project || author || files ? /* @__PURE__ */ createElement8(Fragment6, null, hasBadges && /* @__PURE__ */ createElement8(TodoBadges, { item }), project && /* @__PURE__ */ createElement8("span", null, project), author && /* @__PURE__ */ createElement8(AuthorBadge, { author, links: item.links }), files && /* @__PURE__ */ createElement8(TodoAttachmentCount, { item })) : void 0,
      actions: todoHasActions(card) ? /* @__PURE__ */ createElement8(
        TodoActions,
        {
          card,
          className: "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        }
      ) : void 0,
      muted: done,
      onOpen: card.open
    }
  );
}

// src/kanban-todo-card.tsx
function KanbanTodoCard({ card }) {
  const hasBadges = useTodoHasBadges(card.item);
  if (card.density === "row") return /* @__PURE__ */ createElement9(TodoRow, { card });
  const { item, show } = card;
  const author = show.author ? todoAuthor(item) : null;
  const project = show.project ? item.project : null;
  const [lead, sub] = author ? [author, project] : [project, null];
  return /* @__PURE__ */ createElement9(
    BoardCard4,
    {
      "data-todo-card": item.id,
      identity: lead && // One quiet line ("You · acme-web"): on two lines the metadata made
      // every card open with a header taller than its title.
      /* @__PURE__ */ createElement9("span", { className: "flex min-w-0 items-baseline gap-1.5 text-[12px] text-muted-foreground" }, /* @__PURE__ */ createElement9("span", { className: "truncate font-medium" }, lead), sub && /* @__PURE__ */ createElement9(Fragment7, null, /* @__PURE__ */ createElement9("span", { "aria-hidden": true }, "·"), /* @__PURE__ */ createElement9("span", { className: "truncate" }, sub))),
      corner: show.id ? `#${item.id}` : void 0,
      title: item.text,
      badges: hasBadges ? /* @__PURE__ */ createElement9(TodoBadges, { item }) : void 0,
      meta: /* @__PURE__ */ createElement9(TodoMeta, { item }),
      actions: todoHasActions(card) ? /* @__PURE__ */ createElement9(TodoActions, { card, className: "opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-60" }) : void 0,
      muted: item.status === "done",
      onOpen: card.open
    }
  );
}

// src/product-kanban-card.tsx
function ProductKanbanCard() {
  const card = useKanbanCard();
  if (!card) return null;
  if (card.kind === "task") {
    return /* @__PURE__ */ createElement10(
      KanbanTaskCard,
      {
        task: card.task,
        byId: card.board,
        now: card.now,
        agent: card.agent,
        agentRole: card.agentRole,
        todo: card.todo,
        needsAction: card.needsAction,
        dragging: card.dragging,
        modelTarget: card.modelTarget,
        onOpen: card.open,
        onStop: card.stop,
        onMarkMerged: card.markMerged,
        onOpenGraph: card.openGraph,
        onSaved: card.refresh,
        onDragStart: card.drag.onDragStart,
        onDragEnd: card.drag.onDragEnd
      }
    );
  }
  return /* @__PURE__ */ createElement10(KanbanTodoCard, { card });
}

export {
  columnStatus,
  waitsForPerson,
  splitBoard,
  AnswerStepContext,
  NeedsYouCard,
  buildSeriesGraph,
  formatElapsed,
  ProductKanbanCard
};
