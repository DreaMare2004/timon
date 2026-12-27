import {
  Activity,
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Ellipsis,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  List,
  ListFilter,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Search,
  SquareTerminal,
  Trash2,
  X,
  t
} from "/api/ui/plugin-bundles/agents-projects/client-chunk-33LFJK6H.js";

// src/agents-grid-client.tsx
import { createElement as createElement5, useCallback, useEffect, useMemo, useRef, useState as useState4 } from "react";
import { cn as cn5, compareText as compareText2, confirmAction, Input } from "@timon/ui";
import {
  AGENTS_CHANGED_EVENT,
  AGENTS_STRUCTURE_CHANGED_EVENT,
  agentsInMission,
  commandsProblem as commandsProblem2,
  deleteWorkspaceAfterConfirm,
  dropConfirmText,
  dropDoneText,
  EMPTY_PROJECTS_ACTIVITY,
  isAsleep as isAsleep2,
  isGlobalAgent,
  machineLocalStorage,
  pendingFor,
  PoleDialog,
  projectLastActivity,
  ProjectSignalReporters,
  readProject as readProject2,
  setProjectPole,
  sharedGet,
  toast as toast2,
  useActiveAgents,
  useAgentsContentClass,
  useCan,
  usePendingCommandRequests,
  useProjectsActivity,
  useReportedProblemsOf,
  useViewSearchShortcut,
  VIEW_SEARCH_KEYSHORTCUTS
} from "@timon/system";

// src/project-card.tsx
import { createElement, Fragment, useState } from "react";
import { cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, TooltipProvider } from "@timon/ui";
import {
  AgentAvatar,
  agentIdentity,
  agentLabel,
  ATTENTION_TEXT,
  autoColor,
  BROKEN_TEXT,
  cardPrimary,
  chatHref,
  ChatLink,
  commandsProblem,
  GestureLink,
  HOST_SOURCE,
  isHttpUrl,
  lastSeenLabel,
  openTerminalWindow,
  ProjectDisc,
  ProjectEditDialog,
  ProjectSignalSlot,
  readProject,
  resolveRole,
  showsMascot,
  STATE_VISUALS,
  Tip,
  toast,
  useReportedProblems
} from "@timon/system";

// src/project-status.ts
function isArchivedProject(project) {
  return project.status?.trim().toLowerCase() === "archived";
}

// src/project-card.tsx
var AGENT_STRIP_MAX = 6;
var ONE_MARK = cn(
  "[&:has(>[data-tone=broken])>[data-tone=attention]_[data-line-picto]]:text-muted-foreground",
  "[&>[data-tone=broken]~[data-tone=broken]_[data-line-picto]]:text-muted-foreground",
  "[&>[data-tone=attention]~[data-tone=attention]_[data-line-picto]]:text-muted-foreground"
);
function cardSurface(hidden) {
  return hidden ? "bg-[var(--timon-step-1)] hover:bg-[var(--timon-step-2)]" : "bg-[var(--timon-step-2)] hover:bg-[var(--timon-step-3)]";
}
var ICON_BUTTON = "inline-flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";
function AgentFace({ agent, color }) {
  const identity = agentIdentity(agent, { color });
  if (isHttpUrl(identity.iconUrl) || showsMascot(identity) || agent.emoji?.trim()) {
    return /* @__PURE__ */ createElement(AgentAvatar, { identity, size: "sm", roleBadge: false, live: false });
  }
  const Icon = resolveRole(agent.role)?.icon ?? null;
  return /* @__PURE__ */ createElement("span", { className: "grid size-6 place-items-center rounded-[var(--avatar-radius)] bg-foreground/[0.07] text-[10px] font-semibold text-muted-foreground" }, Icon ? /* @__PURE__ */ createElement(Icon, { "aria-hidden": true, className: "size-3.5" }) : identity.fallback);
}
function AgentStrip({ agents, color }) {
  if (agents.length === 0) return null;
  const shown = agents.slice(0, AGENT_STRIP_MAX);
  const rest = agents.slice(AGENT_STRIP_MAX);
  return /* @__PURE__ */ createElement("ul", { "data-project-agents": "", className: "flex min-w-0 items-center gap-1" }, shown.map((agent) => {
    const label = agentLabel(agent);
    const role = agent.role?.trim() || null;
    const tip = role ? t("agentsGrid.card.agentTip", { name: label, role }) : label;
    return /* @__PURE__ */ createElement("li", { key: agent.name, className: "shrink-0" }, /* @__PURE__ */ createElement(Tip, { text: tip }, /* @__PURE__ */ createElement(
      ChatLink,
      {
        href: chatHref(agent.name),
        "aria-label": t("agentsGrid.openAgent", { name: label }),
        "data-project-agent": agent.name,
        draggable: false,
        className: "block rounded-[var(--avatar-radius)] outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
      },
      /* @__PURE__ */ createElement(AgentFace, { agent, color })
    )));
  }), rest.length > 0 && /* @__PURE__ */ createElement("li", { className: "shrink-0" }, /* @__PURE__ */ createElement(Tip, { text: rest.map(agentLabel).join(", ") }, /* @__PURE__ */ createElement(
    "span",
    {
      tabIndex: 0,
      "aria-label": t("agentsGrid.card.moreAgents", { count: rest.length }),
      className: "grid h-6 min-w-6 place-items-center rounded-[var(--avatar-radius)] bg-foreground/[0.06] px-1 text-[10.5px] font-medium tabular-nums text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    "+",
    rest.length
  ))));
}
function CardPrimaryAction({ problem, busy, onRun, quiet = false }) {
  const action = problem.action;
  if (!action) return null;
  const refusal = action.refusal ?? null;
  const className = cn(
    ICON_BUTTON,
    "[&_svg]:size-4 hover:bg-foreground/[0.06]",
    quiet ? "text-foreground/80" : problem.tone === "broken" ? BROKEN_TEXT : ATTENTION_TEXT,
    (busy || refusal !== null) && "cursor-not-allowed opacity-40 hover:bg-transparent"
  );
  const picto = busy ? /* @__PURE__ */ createElement(LoaderCircle, { "aria-hidden": true, className: "animate-spin" }) : problem.icon ?? /* @__PURE__ */ createElement(CircleAlert, { "aria-hidden": true });
  if (action.href && !action.run) {
    return /* @__PURE__ */ createElement(Tip, { text: action.label }, /* @__PURE__ */ createElement(GestureLink, { href: action.href, "aria-label": action.label, "data-project-primary": problem.key, className }, picto));
  }
  if (!action.run) return null;
  const run = action.run;
  return /* @__PURE__ */ createElement(Tip, { text: refusal ?? action.label }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "aria-disabled": busy || refusal !== null || void 0,
      onClick: () => {
        if (!busy && refusal === null) onRun(run);
      },
      "aria-label": refusal ? `${action.label} — ${refusal}` : action.label,
      "data-project-primary": problem.key,
      className
    },
    picto
  ));
}
function ProjectCard({
  project,
  main,
  secondaries,
  stateByAgent,
  hidden,
  onToggleHidden,
  onEdited,
  pendingCommands = 0,
  inMission = [],
  lastActivity = null,
  layout = "card",
  signals = "shown"
}) {
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const reported = useReportedProblems(project.slug);
  const now = Date.now();
  const name = project.name || project.slug;
  const color = project.color || autoColor(name);
  const commands = commandsProblem(pendingCommands, {
    icon: /* @__PURE__ */ createElement(SquareTerminal, { "aria-hidden": true }),
    action: main ? { label: t("agentsGrid.card.decideCommands", { name: agentLabel(main) }), href: chatHref(main.name) } : { label: t("agentsGrid.card.decideCommandsHere"), run: () => setEditOpen(true) }
  });
  const reading = readProject({ reported, own: [commands], lastActivity, now });
  const shown = signals === "shown";
  const primary = shown ? cardPrimary(reading) : null;
  const agents = main ? [main, ...secondaries] : secondaries;
  const lineMarked = shown && reading.problems.some((p) => p.source !== HOST_SOURCE);
  const liveStates = agents.map((a) => stateByAgent.get(a.name)).filter((s) => s === "thinking" || s === "needs_action");
  const ringState = liveStates.includes("needs_action") ? "needs_action" : liveStates.length > 0 || inMission.length > 0 ? "thinking" : null;
  function fail(message) {
    toast.error(message);
  }
  function openTerminal() {
    if (!project.cwd) return;
    if (!openTerminalWindow({ scope: { kind: "project", slug: project.slug }, cwd: project.cwd })) {
      fail(t("agentsGrid.card.terminalRefused"));
    }
  }
  async function runPrimary(run) {
    setBusy(true);
    try {
      await run();
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  function onCardClick(event) {
    const target = event.target;
    if (!event.currentTarget.contains(target)) return;
    if (target.closest('a, button, [role="menuitem"], input, textarea')) return;
    setEditOpen(true);
  }
  const row = layout === "row";
  const lastSeen = lastSeenLabel(lastActivity, now);
  const avatar = /* @__PURE__ */ createElement(ProjectDisc, { project, color, small: row }, ringState && /* @__PURE__ */ createElement(
    "span",
    {
      "data-project-ring": ringState,
      className: "pointer-events-none absolute inset-[-4px] animate-[ping_1.7s_ease-out_infinite] rounded-full opacity-70 motion-reduce:animate-none",
      style: { border: `1.5px solid ${STATE_VISUALS[ringState].colorVar}` }
    }
  ));
  const identity = /* @__PURE__ */ createElement("div", { className: cn("flex min-w-0 flex-col gap-0.5", row ? "flex-1 md:w-56 md:flex-none" : "flex-1") }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => setEditOpen(true),
      "aria-label": t("agentsGrid.card.open", { name }),
      className: "flex min-w-0 items-center gap-1.5 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ createElement("span", { className: cn("truncate font-semibold leading-tight tracking-tight", row ? "text-[13px]" : "text-[14px]") }, name),
    isArchivedProject(project) && /* @__PURE__ */ createElement("span", { className: "inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground", "data-project-archived": "" }, /* @__PURE__ */ createElement(Archive, { "aria-hidden": true, className: "size-3" }), t("agentsGrid.card.archived")),
    hidden && /* @__PURE__ */ createElement(EyeOff, { "aria-label": t("agentsGrid.card.hidden"), className: "size-3.5 shrink-0 text-muted-foreground" })
  ), /* @__PURE__ */ createElement("span", { className: "truncate text-[11.5px] tabular-nums text-muted-foreground" }, lastSeen, inMission.length > 0 && /* @__PURE__ */ createElement(Fragment, null, " · ", t("agentsGrid.card.atWork", { count: inMission.length }))));
  const actionsLabel = t("agentsGrid.card.actions", { name });
  const actions = /* @__PURE__ */ createElement("div", { className: cn("flex shrink-0 items-center", row ? "-mr-1" : "-mr-1 -mt-1") }, primary && /* @__PURE__ */ createElement(CardPrimaryAction, { problem: primary, busy, quiet: lineMarked, onRun: (run) => void runPrimary(run) }), /* @__PURE__ */ createElement(DropdownMenu, { modal: false }, /* @__PURE__ */ createElement(Tip, { text: actionsLabel }, /* @__PURE__ */ createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "aria-label": actionsLabel,
      className: cn(ICON_BUTTON, "text-muted-foreground/70 hover:bg-foreground/[0.06] hover:text-foreground data-[state=open]:text-foreground")
    },
    /* @__PURE__ */ createElement(Ellipsis, { "aria-hidden": true, className: "size-4" })
  ))), /* @__PURE__ */ createElement(DropdownMenuContent, { align: "end", className: "min-w-52" }, main && /* @__PURE__ */ createElement(DropdownMenuItem, { asChild: true }, /* @__PURE__ */ createElement(ChatLink, { href: chatHref(main.name) }, /* @__PURE__ */ createElement(MessageSquare, { "aria-hidden": true }), t("agentsGrid.openAgent", { name: agentLabel(main) }))), project.cwd && /* @__PURE__ */ createElement(DropdownMenuItem, { onSelect: openTerminal }, /* @__PURE__ */ createElement(SquareTerminal, { "aria-hidden": true }), t("agentsGrid.card.openTerminal")), /* @__PURE__ */ createElement(DropdownMenuItem, { onSelect: onToggleHidden }, hidden ? /* @__PURE__ */ createElement(Eye, { "aria-hidden": true }) : /* @__PURE__ */ createElement(EyeOff, { "aria-hidden": true }), hidden ? t("agentsGrid.showProject") : t("agentsGrid.hideProject")), /* @__PURE__ */ createElement(DropdownMenuItem, { onSelect: () => setEditOpen(true) }, /* @__PURE__ */ createElement(Pencil, { "aria-hidden": true }), t("agentsGrid.card.edit")))));
  const lines = shown ? /* @__PURE__ */ createElement(
    ProjectSignalSlot,
    {
      project: project.slug,
      mode: "card",
      asleep: reading.asleep,
      className: cn(ONE_MARK, row && "hidden w-60 shrink-0 sm:flex")
    }
  ) : null;
  const dialogs = editOpen ? /* @__PURE__ */ createElement(ProjectEditDialog, { slug: project.slug, onSaved: onEdited, onClose: () => setEditOpen(false) }) : null;
  if (row) {
    return /* @__PURE__ */ createElement(TooltipProvider, { delayDuration: 300, skipDelayDuration: 300 }, /* @__PURE__ */ createElement(
      "article",
      {
        "data-agents-context-local": true,
        "data-project-card": project.slug,
        "data-project-layout": "row",
        "data-project-signals-shown": signals,
        onClick: onCardClick,
        className: cn(
          "group relative flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-card-foreground transition-colors",
          cardSurface(hidden)
        )
      },
      avatar,
      identity,
      /* @__PURE__ */ createElement("div", { className: "hidden min-w-0 flex-1 md:flex" }, /* @__PURE__ */ createElement(AgentStrip, { agents, color })),
      lines,
      actions,
      dialogs
    ));
  }
  return /* @__PURE__ */ createElement(TooltipProvider, { delayDuration: 300, skipDelayDuration: 300 }, /* @__PURE__ */ createElement(
    "article",
    {
      "data-agents-context-local": true,
      "data-project-card": project.slug,
      "data-project-signals-shown": signals,
      onClick: onCardClick,
      className: cn(
        "group relative flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-xl p-3.5 text-card-foreground transition-colors",
        cardSurface(hidden),
        shown && "min-h-[9.5rem]"
      )
    },
    /* @__PURE__ */ createElement("div", { className: "flex items-start gap-3" }, avatar, identity, actions),
    /* @__PURE__ */ createElement(AgentStrip, { agents, color }),
    lines,
    dialogs
  ));
}

// src/project-sections.ts
var SLEEP_AFTER_MS = 30 * 24 * 60 * 60 * 1e3;
var UNSORTED_SECTION = ":unsorted";
var FOLD_STORAGE_KEY = "timon.agents-grid.folded";
function parseFoldChoices(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const choices = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "boolean") choices[key] = value;
    }
    return choices;
  } catch {
    return {};
  }
}
function withFoldChoice(choices, key, folded) {
  return { ...choices, [key]: folded };
}
function sectionFolded({ key, resting, searching, alone, choices }) {
  if (searching || alone) return false;
  return choices[key] ?? resting;
}
function isAsleep(at, now) {
  return !(at > 0) || now - at > SLEEP_AFTER_MS;
}
function workspaceOfProjects(workspaces, projects) {
  const of = /* @__PURE__ */ new Map();
  for (const ws of workspaces) {
    for (const slug of ws.projects) {
      const key = slug.toLowerCase();
      if (!of.has(key)) of.set(key, ws.slug);
    }
  }
  for (const project of projects) {
    const key = project.slug.toLowerCase();
    const tag = project.workspace?.trim();
    if (of.has(key) || !tag) continue;
    const ws = workspaces.find((candidate) => candidate.name === tag || candidate.slug === tag);
    if (ws) of.set(key, ws.slug);
  }
  return of;
}
function buildProjectSections(groups, workspaces, { now, searching }) {
  const of = workspaceOfProjects(workspaces, groups.map((g) => g.project));
  const members = /* @__PURE__ */ new Map();
  for (const g of groups) {
    const key = of.get(g.project.slug.toLowerCase()) ?? UNSORTED_SECTION;
    const list = members.get(key);
    if (list) list.push(g);
    else members.set(key, [g]);
  }
  const split = (key, workspace) => {
    const list = members.get(key) ?? [];
    if (searching) return { key, workspace, awake: list, sleeping: [] };
    return {
      key,
      workspace,
      awake: list.filter((g) => !isAsleep(g.at, now)),
      sleeping: list.filter((g) => isAsleep(g.at, now))
    };
  };
  const sections = [];
  const resting = [];
  for (const ws of workspaces) {
    const section = split(ws.slug, ws);
    const size = section.awake.length + section.sleeping.length;
    if (searching && size === 0) continue;
    if (!searching && size > 0 && section.awake.length === 0) resting.push(section);
    else sections.push(section);
  }
  const unsorted = split(UNSORTED_SECTION, null);
  const hasUnsorted = unsorted.awake.length + unsorted.sleeping.length > 0;
  return { sections, resting, unsorted: hasUnsorted ? unsorted : null };
}

// src/todo-band.ts
import { compareText } from "@timon/ui";
function compareBoxes(a, b) {
  return (a.problem.tone === b.problem.tone ? 0 : a.problem.tone === "broken" ? -1 : 1) || a.problem.order - b.problem.order || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}
function buildTodoBand(entries) {
  const boxes = /* @__PURE__ */ new Map();
  for (const { slug, problems } of entries) {
    for (const problem of problems) {
      const box = boxes.get(problem.key);
      if (box) {
        box.slugs.push(slug);
        box.total += problem.count;
      } else {
        boxes.set(problem.key, { key: problem.key, slugs: [slug], total: problem.count, problem });
      }
    }
  }
  return [...boxes.values()].sort(compareBoxes);
}
var BAND_MAX_COLUMNS = 6;
function bandColumns(boxes) {
  return Math.max(1, Math.min(boxes, BAND_MAX_COLUMNS));
}
function boxText(box) {
  return box.problem.groupLabel?.(box.slugs.length, box.total) ?? box.problem.label;
}
function bulkActionOf(box, projects) {
  const bulk = box.problem.bulk;
  if (!bulk) return null;
  if (bulk.run) return { kind: "run", label: bulk.label(projects) };
  if (bulk.href) return { kind: "open", href: bulk.href, label: bulk.label(projects) };
  return null;
}
async function runBulk(slugs, step, onProgress) {
  const failures = [];
  let done = 0;
  onProgress({ total: slugs.length, done, failures: [], running: true });
  for (const slug of slugs) {
    try {
      await step(slug);
    } catch (e) {
      failures.push({ slug, error: e instanceof Error ? e.message : String(e) });
    }
    done += 1;
    onProgress({ total: slugs.length, done, failures: [...failures], running: done < slugs.length });
  }
  const last = { total: slugs.length, done, failures, running: false };
  onProgress(last);
  return last;
}
var SORT_MODES = ["activity", "urgency", "name"];
var LAYOUTS = ["cards", "list"];
var SIGNALS_MODES = ["shown", "hidden"];
var SORT_STORAGE_KEY = "timon.agents-grid.sort";
var LAYOUT_STORAGE_KEY = "timon.agents-grid.layout";
var SIGNALS_STORAGE_KEY = "timon.agents-grid.signals";
function parseSortMode(raw) {
  return SORT_MODES.includes(raw ?? "") ? raw : "activity";
}
function parseLayout(raw) {
  return LAYOUTS.includes(raw ?? "") ? raw : "cards";
}
function parseSignals(raw) {
  return SIGNALS_MODES.includes(raw ?? "") ? raw : "hidden";
}
var HEALTH_RANK = { alert: 3, warn: 2, ok: 1, idle: 0 };
function byActivity(a, b) {
  return b.rank - a.rank || b.at - a.at || compareText(a.name, b.name);
}
function compareProjects(mode, a, b) {
  if (mode === "name") return compareText(a.name, b.name) || byActivity(a, b);
  if (mode === "urgency") {
    return HEALTH_RANK[b.reading.health] - HEALTH_RANK[a.reading.health] || b.reading.problems.length - a.reading.problems.length || byActivity(a, b);
  }
  return byActivity(a, b);
}

// src/todo-band-view.tsx
import { createElement as createElement2 } from "react";
import {
  Button,
  cn as cn2,
  DropdownMenu as DropdownMenu2,
  DropdownMenuContent as DropdownMenuContent2,
  DropdownMenuItem as DropdownMenuItem2,
  DropdownMenuTrigger as DropdownMenuTrigger2,
  Tooltip,
  TooltipContent,
  TooltipProvider as TooltipProvider2,
  TooltipTrigger
} from "@timon/ui";
import { isExternalHref, Link, MENU_FOLLOWS } from "@timon/system";
var ATTENTION_TINT = "text-warning";
var BROKEN_TINT = "text-red-600 dark:text-red-400/90";
function TodoBand({ boxes, active, onToggle }) {
  if (boxes.length === 0) return null;
  return /* @__PURE__ */ createElement2("section", { "aria-labelledby": "todo-band", className: "flex flex-col gap-2", "data-todo-band": true }, /* @__PURE__ */ createElement2("h2", { id: "todo-band", className: "px-1 text-[12px] font-medium text-muted-foreground" }, t("agentsGrid.band.title")), /* @__PURE__ */ createElement2(
    "div",
    {
      style: { "--band-cols": bandColumns(boxes.length) },
      className: "grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr))] lg:[grid-template-columns:repeat(var(--band-cols),minmax(0,1fr))]"
    },
    boxes.map((box) => {
      const on = active === box.key;
      const broken = box.problem.tone === "broken";
      const label = boxText(box);
      return /* @__PURE__ */ createElement2(Tip2, { key: box.key, label: on ? t("agentsGrid.band.showAll") : t("agentsGrid.band.filter", { label }) }, /* @__PURE__ */ createElement2(
        "button",
        {
          type: "button",
          "data-todo-box": box.key,
          "aria-pressed": on,
          onClick: () => onToggle(box),
          className: cn2(
            "flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 text-left outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring",
            // On the page like a section: its first step, the next on hover and pressed.
            on ? "bg-[var(--timon-step-2)] ring-2 ring-ring/60" : "bg-[var(--timon-step-1)] hover:bg-[var(--timon-step-2)]"
          )
        },
        /* @__PURE__ */ createElement2(
          "span",
          {
            className: cn2(
              "grid size-7 shrink-0 place-items-center rounded-lg bg-foreground/[0.05] [&_svg]:size-4",
              broken ? BROKEN_TINT : ATTENTION_TINT
            )
          },
          box.problem.icon ?? /* @__PURE__ */ createElement2(CircleAlert, { "aria-hidden": true })
        ),
        /* @__PURE__ */ createElement2("span", { className: "flex min-w-0 flex-col" }, /* @__PURE__ */ createElement2("span", { className: "text-[18px] font-semibold leading-tight tabular-nums" }, box.slugs.length), /* @__PURE__ */ createElement2("span", { className: "line-clamp-2 text-[12px] leading-tight text-muted-foreground" }, label))
      ));
    })
  ));
}
function FilterBar({ box, shown, pending, progress, nameOf, onRun, onClear }) {
  const action = box ? bulkActionOf(box, pending) : null;
  const running = progress?.running === true;
  let control = null;
  if (action?.kind === "run") {
    control = /* @__PURE__ */ createElement2(Button, { size: "sm", className: "h-8 gap-1.5", disabled: running || pending === 0, onClick: onRun, "data-todo-bulk": box?.key }, running && /* @__PURE__ */ createElement2(LoaderCircle, { "aria-hidden": true, className: "size-3.5 animate-spin" }), running ? t("agentsGrid.band.bulk.running", { done: progress?.done ?? 0, total: progress?.total ?? 0 }) : action.label);
  } else if (action?.kind === "open") {
    control = /* @__PURE__ */ createElement2(Button, { asChild: true, size: "sm", className: "h-8" }, isExternalHref(action.href) ? /* @__PURE__ */ createElement2("a", { href: action.href, target: "_blank", rel: "noreferrer" }, action.label) : /* @__PURE__ */ createElement2(Link, { href: action.href, prefetch: false }, action.label));
  }
  const finished = progress && !progress.running ? progress : null;
  const succeeded = finished ? finished.done - finished.failures.length : 0;
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1.5 rounded-xl bg-[var(--timon-step-1)] px-3 py-2", "data-todo-filter": box?.key ?? "", role: "region", "aria-label": t("agentsGrid.band.filterBar") }, /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-[12.5px]" }, t("agentsGrid.band.showing", { count: shown })), finished && /* @__PURE__ */ createElement2("span", { role: "status", className: "text-[12px] tabular-nums text-muted-foreground" }, finished.failures.length > 0 ? t("agentsGrid.band.bulk.doneWithFailures", { done: succeeded, failed: finished.failures.length }) : t("agentsGrid.band.bulk.done", { count: succeeded })), box && action === null && /* @__PURE__ */ createElement2("span", { className: "text-[12px] text-muted-foreground" }, t("agentsGrid.band.bulk.oneByOne")), control, /* @__PURE__ */ createElement2(Button, { variant: "ghost", size: "sm", className: "h-8 gap-1.5 text-muted-foreground", onClick: onClear }, /* @__PURE__ */ createElement2(X, { "aria-hidden": true, className: "size-3.5" }), t("agentsGrid.band.showAll"))), progress && progress.failures.length > 0 && /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-0.5 text-[12px] text-red-600 dark:text-red-400" }, progress.failures.map((f) => /* @__PURE__ */ createElement2("li", { key: f.slug, className: "truncate", title: f.error }, /* @__PURE__ */ createElement2("span", { className: "font-medium" }, nameOf(f.slug)), " — ", f.error))));
}
function Segments({ label, options, value, onChange }) {
  return /* @__PURE__ */ createElement2("div", { role: "group", "aria-label": label, className: "flex items-center gap-0.5 rounded-lg bg-[var(--timon-step-1)] p-0.5" }, options.map((option) => {
    const on = option.key === value;
    const button = /* @__PURE__ */ createElement2(
      "button",
      {
        key: option.key,
        type: "button",
        "aria-pressed": on,
        "aria-label": option.icon ? option.label : void 0,
        onClick: () => onChange(option.key),
        className: cn2(
          "inline-flex h-7 items-center justify-center gap-1 rounded-md text-[11.5px] font-medium outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring",
          option.icon ? "w-7" : "px-2",
          on ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
        )
      },
      option.icon ?? option.label
    );
    return option.icon ? /* @__PURE__ */ createElement2(Tip2, { key: option.key, label: option.label }, button) : button;
  }));
}
function Tip2({ label, children }) {
  return /* @__PURE__ */ createElement2(TooltipProvider2, { delayDuration: 300 }, /* @__PURE__ */ createElement2(Tooltip, null, /* @__PURE__ */ createElement2(TooltipTrigger, { asChild: true }, children), /* @__PURE__ */ createElement2(TooltipContent, { side: "bottom" }, label)));
}
var SORT_LABEL = {
  activity: () => t("agentsGrid.band.sort.activity"),
  urgency: () => t("agentsGrid.band.sort.urgency"),
  name: () => t("agentsGrid.band.sort.name")
};
function SortMenu({ value, onChange }) {
  const current = t("agentsGrid.band.sort.current", { mode: SORT_LABEL[value]() });
  return /* @__PURE__ */ createElement2("div", { className: "flex items-center rounded-lg bg-[var(--timon-step-1)] p-0.5" }, /* @__PURE__ */ createElement2(DropdownMenu2, { modal: false }, /* @__PURE__ */ createElement2(Tip2, { label: current }, /* @__PURE__ */ createElement2(DropdownMenuTrigger2, { asChild: true }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "aria-label": current,
      "data-sort-menu": value,
      className: "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors motion-reduce:transition-none hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-foreground/[0.08] data-[state=open]:text-foreground"
    },
    /* @__PURE__ */ createElement2(ListFilter, { "aria-hidden": true, className: "size-3.5" })
  ))), /* @__PURE__ */ createElement2(DropdownMenuContent2, { align: "end", className: "min-w-40", "aria-label": t("agentsGrid.band.sort.label") }, SORT_MODES.map((mode) => {
    const on = mode === value;
    return /* @__PURE__ */ createElement2(
      DropdownMenuItem2,
      {
        key: mode,
        role: "menuitemradio",
        "aria-checked": on,
        "data-sort-mode": mode,
        onSelect: () => onChange(mode)
      },
      /* @__PURE__ */ createElement2(Check, { "aria-hidden": true, className: MENU_FOLLOWS, style: on ? void 0 : { visibility: "hidden" } }),
      SORT_LABEL[mode]()
    );
  }))));
}
function SignalsToggle({ value, onChange }) {
  const shown = value === "shown";
  const label = shown ? t("agentsGrid.band.signals.hide") : t("agentsGrid.band.signals.show");
  return /* @__PURE__ */ createElement2("div", { className: "flex items-center rounded-lg bg-[var(--timon-step-1)] p-0.5" }, /* @__PURE__ */ createElement2(Tip2, { label }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "aria-pressed": shown,
      "aria-label": t("agentsGrid.band.signals.label"),
      onClick: () => onChange(shown ? "hidden" : "shown"),
      "data-signals-toggle": value,
      className: cn2(
        "inline-flex size-7 items-center justify-center rounded-md outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring",
        shown ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
      )
    },
    /* @__PURE__ */ createElement2(Activity, { "aria-hidden": true, className: "size-3.5" })
  )));
}
var LAYOUT_OPTION = {
  cards: () => ({ label: t("agentsGrid.band.layout.cards"), icon: /* @__PURE__ */ createElement2(LayoutGrid, { "aria-hidden": true, className: "size-3.5" }) }),
  list: () => ({ label: t("agentsGrid.band.layout.list"), icon: /* @__PURE__ */ createElement2(List, { "aria-hidden": true, className: "size-3.5" }) })
};
function LayoutToggle({ value, onChange }) {
  return /* @__PURE__ */ createElement2(
    Segments,
    {
      label: t("agentsGrid.band.layout.label"),
      options: LAYOUTS.map((key) => ({ key, ...LAYOUT_OPTION[key]() })),
      value,
      onChange
    }
  );
}

// src/workspace-bar.tsx
import { createElement as createElement4, useState as useState3 } from "react";
import { cn as cn4 } from "@timon/ui";

// src/workspace-section.tsx
import { createElement as createElement3, useId, useState as useState2 } from "react";
import {
  Button as Button2,
  cn as cn3,
  DropdownMenu as DropdownMenu3,
  DropdownMenuContent as DropdownMenuContent3,
  DropdownMenuItem as DropdownMenuItem3,
  DropdownMenuTrigger as DropdownMenuTrigger3,
  Tooltip as Tooltip2,
  TooltipContent as TooltipContent2,
  TooltipProvider as TooltipProvider3,
  TooltipTrigger as TooltipTrigger2
} from "@timon/ui";
import {
  accentVars,
  AgentAvatar as AgentAvatar2,
  agentIdentity as agentIdentity2,
  agentLabel as agentLabel2,
  autoColor as autoColor2,
  defaultLookFor,
  isIconUrl,
  WorkspaceMenuSlot
} from "@timon/system";
var PROJECT_DRAG_TYPE = "application/x-timon-project";
function draggedProject(event) {
  return Array.from(event.dataTransfer.types).includes(PROJECT_DRAG_TYPE);
}
function startProjectDrag(event, slug) {
  event.dataTransfer.setData(PROJECT_DRAG_TYPE, slug);
  event.dataTransfer.setData("text/plain", slug);
  event.dataTransfer.effectAllowed = "move";
}
function MissionCurve({ perDay }) {
  if (perDay.length < 2) return null;
  const total = perDay.reduce((sum, n) => sum + n, 0);
  const max = Math.max(1, ...perDay);
  const w = 56;
  const h = 18;
  const step = w / (perDay.length - 1);
  const y = (n) => h - 2 - n / max * (h - 4);
  const points = perDay.map((n, i) => `${(i * step).toFixed(1)},${y(n).toFixed(1)}`).join(" ");
  const label = t("projectSections.curve", { count: total });
  return /* @__PURE__ */ createElement3("svg", { role: "img", "aria-label": label, width: w, height: h, viewBox: `0 0 ${w} ${h}`, className: "shrink-0 overflow-visible text-muted-foreground" }, /* @__PURE__ */ createElement3("title", null, label), /* @__PURE__ */ createElement3("polyline", { points, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinejoin: "round", strokeLinecap: "round" }), /* @__PURE__ */ createElement3("circle", { cx: w, cy: y(perDay[perDay.length - 1] ?? 0), r: 2, fill: "currentColor" }));
}
function MiniProjectFace({ project }) {
  const color = project.color || autoColor2(project.name || project.slug);
  return /* @__PURE__ */ createElement3(
    "span",
    {
      "aria-hidden": true,
      style: accentVars(color),
      className: "grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--accent-soft)] text-[10px] font-semibold uppercase text-[var(--accent)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-dark)]"
    },
    isIconUrl(project.icon) ? /* @__PURE__ */ createElement3("img", { src: project.icon, alt: "", className: "size-full object-cover" }) : project.icon ? /* @__PURE__ */ createElement3("span", { className: "text-[13px] leading-none" }, project.icon) : (project.name || project.slug).slice(0, 2)
  );
}
function WorkspaceDot({ workspace }) {
  if (!workspace) return /* @__PURE__ */ createElement3(Archive, { "aria-hidden": true, className: "size-4 shrink-0 text-muted-foreground" });
  return /* @__PURE__ */ createElement3(
    "span",
    {
      "aria-hidden": true,
      className: "size-3 shrink-0 rounded-full ring-1 ring-foreground/20",
      style: { backgroundColor: workspace.color || "hsl(var(--primary))" }
    }
  );
}
function FoldCaret({ fold }) {
  const label = fold.folded ? t("projectSections.expand") : t("projectSections.collapse");
  return /* @__PURE__ */ createElement3(TooltipProvider3, { delayDuration: 300 }, /* @__PURE__ */ createElement3(Tooltip2, null, /* @__PURE__ */ createElement3(TooltipTrigger2, { asChild: true }, /* @__PURE__ */ createElement3(
    Button2,
    {
      type: "button",
      variant: "ghost",
      size: "icon",
      "aria-label": label,
      "aria-expanded": !fold.folded,
      "aria-controls": fold.folded ? void 0 : fold.controls,
      onClick: fold.onToggle,
      className: "size-8 text-muted-foreground hover:text-foreground"
    },
    fold.folded ? /* @__PURE__ */ createElement3(ChevronDown, { "aria-hidden": true, className: "size-4" }) : /* @__PURE__ */ createElement3(ChevronUp, { "aria-hidden": true, className: "size-4" })
  )), /* @__PURE__ */ createElement3(TooltipContent2, { side: "bottom" }, label)));
}
var HEADER_CONTROLS = 'button, a, input, select, textarea, label, [role="menuitem"], [role="menu"], [role="dialog"]';
function headerClickFolds(header, target, selection) {
  if (!(target instanceof Element) || !header.contains(target)) return false;
  if (target.closest(HEADER_CONTROLS)) return false;
  return selection.length === 0;
}
function SectionHeader({ section, stats, projectCount, projectsBySlug, canManage, onEdit, onDelete, fold }) {
  const workspace = section.workspace;
  const name = workspace?.name ?? t("projectSections.unsorted");
  const lead = stats.lead;
  const onClick = fold ? (event) => {
    if (headerClickFolds(event.currentTarget, event.target, window.getSelection()?.toString() ?? "")) fold.onToggle();
  } : void 0;
  return (
    // The negative margins keep the header where it was; the padding gives its hover room.
    /* @__PURE__ */ createElement3(
      "header",
      {
        "data-section-header": "",
        onClick,
        className: cn3(
          "-mx-1.5 -my-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-2.5 py-1",
          fold && "cursor-pointer transition-colors hover:bg-[var(--timon-step-2)] motion-reduce:transition-none"
        )
      },
      /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-auto" }, /* @__PURE__ */ createElement3(WorkspaceDot, { workspace }), /* @__PURE__ */ createElement3("h2", { className: "min-w-0 truncate text-[15px] font-semibold leading-tight" }, name), /* @__PURE__ */ createElement3("div", { className: "ml-auto flex shrink-0 items-center gap-1 sm:hidden" }, /* @__PURE__ */ createElement3(HeaderActions, { workspace, name, canManage, onEdit, onDelete }), fold && /* @__PURE__ */ createElement3(FoldCaret, { fold }))),
      /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] tabular-nums text-muted-foreground" }, /* @__PURE__ */ createElement3("span", null, t("projectSections.counts", { projects: projectCount, agents: stats.agents })), stats.working > 0 && /* @__PURE__ */ createElement3("span", { className: "inline-flex items-center gap-1.5 text-foreground" }, /* @__PURE__ */ createElement3("span", { "aria-hidden": true, className: "relative grid size-2 place-items-center" }, /* @__PURE__ */ createElement3("span", { className: "absolute inset-0 animate-ping rounded-full bg-foreground/30 motion-reduce:animate-none" }), /* @__PURE__ */ createElement3("span", { className: "size-2 rounded-full bg-foreground/60" })), t("projectSections.working", { count: stats.working })), lead && /* @__PURE__ */ createElement3("span", { className: "inline-flex min-w-0 items-center gap-1.5", title: t("projectSections.lead", { name: agentLabel2(lead) }) }, /* @__PURE__ */ createElement3(
        AgentAvatar2,
        {
          identity: agentIdentity2(
            { ...lead, look: lead.look ?? defaultLookFor(lead.role ?? "") },
            projectsBySlug.get(lead.project?.toLowerCase() ?? "")
          ),
          size: "sm",
          live: false,
          roleBadge: false
        }
      ), /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate" }, agentLabel2(lead)))),
      /* @__PURE__ */ createElement3("div", { className: "ml-auto flex shrink-0 items-center gap-1" }, /* @__PURE__ */ createElement3(MissionCurve, { perDay: stats.missionsPerDay }), /* @__PURE__ */ createElement3("div", { className: "hidden items-center gap-1 sm:flex" }, /* @__PURE__ */ createElement3(HeaderActions, { workspace, name, canManage, onEdit, onDelete }), fold && /* @__PURE__ */ createElement3(FoldCaret, { fold })))
    )
  );
}
function HeaderActions({ workspace, name, canManage, onEdit, onDelete }) {
  if (!workspace || !canManage) return null;
  return /* @__PURE__ */ createElement3(DropdownMenu3, { modal: false }, /* @__PURE__ */ createElement3(DropdownMenuTrigger3, { asChild: true }, /* @__PURE__ */ createElement3(
    Button2,
    {
      type: "button",
      variant: "ghost",
      size: "icon",
      title: t("agentsViews.workspaceActions", { name }),
      "aria-label": t("agentsViews.workspaceActions", { name }),
      className: "size-8 text-muted-foreground hover:text-foreground"
    },
    /* @__PURE__ */ createElement3(Ellipsis, { "aria-hidden": true, className: "size-4" })
  )), /* @__PURE__ */ createElement3(DropdownMenuContent3, { align: "end" }, /* @__PURE__ */ createElement3(DropdownMenuItem3, { onSelect: () => onEdit(workspace) }, /* @__PURE__ */ createElement3(Pencil, { "aria-hidden": true }), t("projectSections.edit")), /* @__PURE__ */ createElement3(WorkspaceMenuSlot, { pole: workspace, focused: false, canManage }), /* @__PURE__ */ createElement3(DropdownMenuItem3, { variant: "destructive", onSelect: () => onDelete(workspace) }, /* @__PURE__ */ createElement3(Trash2, { "aria-hidden": true }), t("confirmDialog.delete"))));
}
function WorkspaceSection({ section, stats, projectsBySlug, canManage, onEdit, onDelete, onDropProject, renderCard, resting = false, folded = false, onToggleFold, layout = "cards" }) {
  const [unfolded, setUnfolded] = useState2(resting);
  const [over, setOver] = useState2(false);
  const bodyId = useId();
  const projectCount = section.awake.length + section.sleeping.length;
  const name = section.workspace?.name ?? t("projectSections.unsorted");
  const list = layout === "list";
  const cards = unfolded || list ? [...section.awake, ...section.sleeping] : section.awake;
  const fold = onToggleFold ? { folded, onToggle: onToggleFold, controls: bodyId } : null;
  const accept = (event) => {
    if (!canManage || !draggedProject(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (!over) setOver(true);
  };
  return /* @__PURE__ */ createElement3(
    "section",
    {
      "aria-label": name,
      "data-project-section": section.key,
      onDragEnter: accept,
      onDragOver: accept,
      onDragLeave: (event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setOver(false);
      },
      onDrop: (event) => {
        setOver(false);
        if (!canManage || !draggedProject(event)) return;
        event.preventDefault();
        const slug = event.dataTransfer.getData(PROJECT_DRAG_TYPE);
        if (slug) onDropProject(slug, section);
      },
      className: cn3(
        "flex flex-col gap-3 rounded-2xl bg-[var(--timon-step-1)] p-3 transition-[box-shadow,opacity] motion-reduce:transition-none",
        // Folded at the end of the page, a resting workspace steps back until pointed at.
        resting && folded && "opacity-70 focus-within:opacity-100 hover:opacity-100",
        over && "ring-2 ring-primary/50"
      )
    },
    /* @__PURE__ */ createElement3(
      SectionHeader,
      {
        section,
        stats,
        projectCount,
        projectsBySlug,
        canManage,
        onEdit,
        onDelete,
        fold
      }
    ),
    !folded && /* @__PURE__ */ createElement3("div", { id: bodyId, className: "flex flex-col gap-3" }, cards.length > 0 && /* @__PURE__ */ createElement3("div", { className: list ? "flex flex-col gap-1.5" : "grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr))]" }, cards.map((g) => renderCard(g))), projectCount === 0 && /* @__PURE__ */ createElement3("p", { className: "rounded-xl bg-[var(--timon-step-2)] px-4 py-5 text-center text-[12.5px] text-muted-foreground" }, canManage ? t("projectSections.emptyDrop") : t("projectSections.empty")), section.sleeping.length > 0 && !list && /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap items-center gap-1.5 px-1" }, !unfolded && section.sleeping.map((g) => /* @__PURE__ */ createElement3(
      "button",
      {
        key: g.project.slug,
        type: "button",
        draggable: canManage,
        onDragStart: (event) => startProjectDrag(event, g.project.slug),
        onClick: () => setUnfolded(true),
        title: t("projectSections.asleepSince"),
        className: "inline-flex max-w-[14rem] items-center gap-1.5 rounded-full bg-[var(--timon-step-2)] py-1 pl-1 pr-3 text-[12px] text-muted-foreground transition-colors hover:bg-[var(--timon-step-3)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      },
      /* @__PURE__ */ createElement3(MiniProjectFace, { project: g.project }),
      /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate" }, g.project.name || g.project.slug)
    )), /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        "aria-expanded": unfolded,
        onClick: () => setUnfolded((v) => !v),
        className: "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      },
      /* @__PURE__ */ createElement3(ChevronDown, { "aria-hidden": true, className: cn3("size-3.5 transition-transform motion-reduce:transition-none", unfolded && "rotate-180") }),
      unfolded ? t("projectSections.fold", { count: section.sleeping.length }) : t("projectSections.show", { count: section.sleeping.length })
    )))
  );
}

// src/workspace-bar.tsx
var ENTRY = "flex min-w-0 shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring lg:shrink";
var ENTRY_OFF = "bg-[var(--timon-step-1)] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground lg:bg-transparent";
var ENTRY_ON = "bg-foreground/[0.08] font-medium text-foreground";
function Entry({ label, count, on, dimmed = false, onSelect, onDropProject, children }) {
  const [over, setOver] = useState3(false);
  const accept = (event) => {
    if (!onDropProject || !draggedProject(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (!over) setOver(true);
  };
  return /* @__PURE__ */ createElement4("li", { className: "flex shrink-0 lg:shrink" }, /* @__PURE__ */ createElement4(
    "button",
    {
      type: "button",
      "aria-pressed": on,
      onClick: onSelect,
      onDragEnter: accept,
      onDragOver: accept,
      onDragLeave: () => setOver(false),
      onDrop: (event) => {
        setOver(false);
        if (!onDropProject || !draggedProject(event)) return;
        event.preventDefault();
        const slug = event.dataTransfer.getData(PROJECT_DRAG_TYPE);
        if (slug) onDropProject(slug);
      },
      className: cn4(ENTRY, "w-full", on ? ENTRY_ON : ENTRY_OFF, dimmed && !on && "opacity-60", over && "ring-2 ring-primary/40")
    },
    children,
    /* @__PURE__ */ createElement4("span", { className: "min-w-0 truncate" }, label),
    /* @__PURE__ */ createElement4("span", { className: "ml-auto shrink-0 pl-1 text-[11.5px] tabular-nums text-muted-foreground" }, count)
  ));
}
function WorkspaceBar({ entries, total, choice, onChoose, canManage, onDropProject, className }) {
  return /* @__PURE__ */ createElement4("nav", { "aria-label": t("agentsGrid.workspaceBar.label"), className, "data-workspace-bar": true }, /* @__PURE__ */ createElement4("ul", { className: "flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden" }, /* @__PURE__ */ createElement4(Entry, { label: t("agentsGrid.workspaceBar.all"), count: total, on: choice === null, onSelect: () => onChoose(null) }, /* @__PURE__ */ createElement4(Layers, { "aria-hidden": true, className: "size-3.5 shrink-0" })), entries.map((entry) => {
    const workspace = entry.section.workspace;
    return /* @__PURE__ */ createElement4(
      Entry,
      {
        key: entry.key,
        label: workspace?.name ?? t("projectSections.unsorted"),
        count: entry.count,
        on: choice === entry.key,
        dimmed: entry.resting,
        onSelect: () => onChoose(choice === entry.key ? null : entry.key),
        onDropProject: canManage ? (slug) => onDropProject(slug, entry.section) : void 0
      },
      /* @__PURE__ */ createElement4(WorkspaceDot, { workspace })
    );
  })));
}

// src/workspace-filter.ts
var WORKSPACE_STORAGE_KEY = "timon.agents-grid.workspace";
function workspaceBarEntries(all) {
  const entry = (section, resting) => ({
    key: section.key,
    section,
    count: section.awake.length + section.sleeping.length,
    resting
  });
  return [
    ...all.sections.map((section) => entry(section, false)),
    ...all.resting.map((section) => entry(section, true)),
    ...all.unsorted ? [entry(all.unsorted, false)] : []
  ];
}
function resolveWorkspaceChoice(stored, entries) {
  if (!stored) return null;
  return entries.some((e) => e.key === stored) ? stored : null;
}
function inWorkspace(choice, workspaces, projects) {
  if (choice === null) return () => true;
  const of = workspaceOfProjects(workspaces, projects);
  return (slug) => (of.get(slug.toLowerCase()) ?? UNSORTED_SECTION) === choice;
}
function chosenSection(laid, choice) {
  const awake = [...laid.sections, ...laid.unsorted ? [laid.unsorted] : []].find((s) => s.key === choice);
  if (awake) return { section: awake, resting: false };
  const resting = laid.resting.find((s) => s.key === choice);
  return resting ? { section: resting, resting: true } : null;
}

// src/agents-grid-client.tsx
var CORE_POLL_MS = 15e3;
var ROLE_ORDER = ["coder", "reviewer", "merger", "ops", "librarian", "research"];
function roleRank(a) {
  const key = (a.role ?? "").toLowerCase();
  const i = ROLE_ORDER.indexOf(key);
  return i === -1 ? ROLE_ORDER.length : i;
}
var STATE_RANK = {
  needs_action: 3,
  thinking: 2,
  done: 1,
  idle: 0
};
function isMainAgent(a) {
  return a.role === "orchestrator";
}
function isFlaggedOrchestrator(a) {
  return a.orchestrator === true && a.ephemeral !== true;
}
var HIDDEN_LS = "timon.agents-grid.hidden";
var SHOW_ARCHIVED_LS = "timon.agents-grid.show-archived";
function loadHidden() {
  try {
    const raw = machineLocalStorage()?.getItem(HIDDEN_LS);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
var CLOCK_MS = 6e4;
function readStored(key) {
  try {
    return machineLocalStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}
function writeStored(key, value) {
  try {
    machineLocalStorage()?.setItem(key, value);
  } catch {
  }
}
function AgentsGridClient() {
  const contentClass = useAgentsContentClass();
  const [projects, setProjects] = useState4([]);
  const [agents, setAgents] = useState4([]);
  const [poles, setPoles] = useState4([]);
  const [query, setQuery] = useState4("");
  const [poleDialog, setPoleDialog] = useState4(null);
  const [now, setNow] = useState4(() => Date.now());
  const canManage = useCan("projects:manage") === true;
  const [loading, setLoading] = useState4(true);
  const [hidden, setHidden] = useState4(() => /* @__PURE__ */ new Set());
  const [showHidden, setShowHidden] = useState4(false);
  const [showArchived, setShowArchived] = useState4(false);
  const [sortMode, setSortMode] = useState4("activity");
  const [layout, setLayout] = useState4("cards");
  const [signals, setSignals] = useState4("hidden");
  const [workspaceChoice, setWorkspaceChoice] = useState4(null);
  const [folds, setFolds] = useState4({});
  const [focus, setFocus] = useState4(null);
  const [bulk, setBulk] = useState4(null);
  const focusRef = useRef(null);
  focusRef.current = focus;
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  useViewSearchShortcut({
    anchor: rootRef,
    field: searchRef,
    onSearch: () => {
      searchRef.current?.focus();
      searchRef.current?.select();
    }
  });
  useEffect(() => setHidden(loadHidden()), []);
  useEffect(() => {
    setShowArchived(readStored(SHOW_ARCHIVED_LS) === "1");
    setSortMode(parseSortMode(readStored(SORT_STORAGE_KEY)));
    setLayout(parseLayout(readStored(LAYOUT_STORAGE_KEY)));
    setSignals(parseSignals(readStored(SIGNALS_STORAGE_KEY)));
    setWorkspaceChoice(readStored(WORKSPACE_STORAGE_KEY) || null);
    setFolds(parseFoldChoices(readStored(FOLD_STORAGE_KEY)));
  }, []);
  const toggleArchived = useCallback(() => {
    setShowArchived((prev) => {
      writeStored(SHOW_ARCHIVED_LS, prev ? "0" : "1");
      return !prev;
    });
  }, []);
  const chooseFold = useCallback((key, folded) => {
    setFolds((prev) => {
      const next = withFoldChoice(prev, key, folded);
      writeStored(FOLD_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const chooseSort = useCallback((mode) => {
    setSortMode(mode);
    writeStored(SORT_STORAGE_KEY, mode);
  }, []);
  const chooseLayout = useCallback((next) => {
    setLayout(next);
    writeStored(LAYOUT_STORAGE_KEY, next);
  }, []);
  const chooseSignals = useCallback((next) => {
    setSignals(next);
    writeStored(SIGNALS_STORAGE_KEY, next);
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_MS);
    return () => clearInterval(timer);
  }, []);
  const toggleHidden = useCallback((slug) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      try {
        machineLocalStorage()?.setItem(HIDDEN_LS, JSON.stringify([...next]));
      } catch {
      }
      return next;
    });
  }, []);
  const active = useActiveAgents();
  const projectsActivity = useProjectsActivity() ?? EMPTY_PROJECTS_ACTIVITY;
  const pendingCommands = usePendingCommandRequests();
  const stateByAgent = useMemo(() => {
    const m = /* @__PURE__ */ new Map();
    for (const a of active) m.set(a.name, a.state);
    return m;
  }, [active]);
  const loadCore = useCallback(async () => {
    try {
      const [pr, ar, wr] = await Promise.all([
        fetch("/api/ui/projects", { cache: "no-store" }),
        sharedGet("/api/ui/agents"),
        fetch("/api/ui/workspaces", { cache: "no-store" })
      ]);
      if (pr.ok) {
        const j = await pr.json();
        setProjects(j.projects ?? []);
      }
      if (ar.ok) {
        const j = await ar.json();
        setAgents(j.agents ?? []);
      }
      if (wr.ok) {
        const j = await wr.json();
        setPoles(j.workspaces ?? []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const reload = () => {
      void loadCore();
    };
    reload();
    const timer = setInterval(reload, CORE_POLL_MS);
    window.addEventListener(AGENTS_CHANGED_EVENT, reload);
    window.addEventListener(AGENTS_STRUCTURE_CHANGED_EVENT, reload);
    return () => {
      clearInterval(timer);
      window.removeEventListener(AGENTS_CHANGED_EVENT, reload);
      window.removeEventListener(AGENTS_STRUCTURE_CHANGED_EVENT, reload);
    };
  }, [loadCore]);
  const groups = useMemo(() => {
    const bySlug = /* @__PURE__ */ new Map();
    for (const p of projects) bySlug.set(p.slug.toLowerCase(), p);
    const agentsBySlug = /* @__PURE__ */ new Map();
    for (const a of agents) {
      if (isGlobalAgent(a.name)) continue;
      const slug = a.project?.toLowerCase() ?? null;
      if (!slug) continue;
      if (!bySlug.has(slug)) bySlug.set(slug, { slug });
      const list = agentsBySlug.get(slug);
      if (list) list.push(a);
      else agentsBySlug.set(slug, [a]);
    }
    const built = [];
    for (const [slug, project] of bySlug) {
      const list = agentsBySlug.get(slug) ?? [];
      const main = list.find(isMainAgent) ?? list.find(isFlaggedOrchestrator) ?? null;
      const secondaries = list.filter((a) => a !== main).sort((a, b) => roleRank(a) - roleRank(b) || compareText2(a.name, b.name));
      const rank = list.reduce((best, a) => {
        const s = stateByAgent.get(a.name);
        return s ? Math.max(best, STATE_RANK[s]) : best;
      }, 0);
      built.push({
        project,
        main,
        secondaries,
        rank,
        at: projectLastActivity(projectsActivity, project) ?? 0
      });
    }
    return built;
  }, [projects, agents, projectsActivity, stateByAgent]);
  const slugs = useMemo(() => groups.map((g) => g.project.slug), [groups]);
  const reported = useReportedProblemsOf(slugs);
  const readings = useMemo(() => {
    const m = /* @__PURE__ */ new Map();
    for (const g of groups) {
      const slug = g.project.slug;
      m.set(slug, readProject2({
        reported: reported.get(slug) ?? [],
        own: [commandsProblem2(pendingFor(pendingCommands, slug))],
        lastActivity: g.at || null,
        now
      }));
    }
    return m;
  }, [groups, reported, pendingCommands, now]);
  const reporters = useMemo(
    () => groups.map((g) => ({ slug: g.project.slug, asleep: isAsleep2(g.at || null, now) })),
    [groups, now]
  );
  const sorted = useMemo(() => {
    const sortable = (g) => ({
      name: g.project.name || g.project.slug,
      rank: g.rank,
      at: g.at,
      reading: readings.get(g.project.slug) ?? { health: "ok", problems: [] }
    });
    return [...groups].sort((a, b) => compareProjects(sortMode, sortable(a), sortable(b)));
  }, [groups, readings, sortMode]);
  const listed = useMemo(
    () => sorted.filter((g) => (showHidden || !hidden.has(g.project.slug)) && (showArchived || !isArchivedProject(g.project))),
    [sorted, hidden, showHidden, showArchived]
  );
  const barEntries = useMemo(
    () => workspaceBarEntries(buildProjectSections(listed, poles, { now, searching: false })),
    [listed, poles, now]
  );
  const workspace = loading ? workspaceChoice : resolveWorkspaceChoice(workspaceChoice, barEntries);
  const inChosen = useMemo(
    () => inWorkspace(workspace, poles, listed.map((g) => g.project)),
    [workspace, poles, listed]
  );
  const boxes = useMemo(
    () => buildTodoBand(listed.filter((g) => inChosen(g.project.slug)).map((g) => ({ slug: g.project.slug, problems: readings.get(g.project.slug)?.problems ?? [] }))),
    [listed, inChosen, readings]
  );
  const searching = query.trim() !== "" || focus !== null;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((g) => {
      if (focus && !focus.slugs.has(g.project.slug)) return false;
      if (!showHidden && hidden.has(g.project.slug)) return false;
      if (!showArchived && isArchivedProject(g.project)) return false;
      if (!q) return true;
      return g.project.slug.toLowerCase().includes(q) || (g.project.name ?? "").toLowerCase().includes(q) || (g.project.workspace ?? "").toLowerCase().includes(q);
    });
  }, [sorted, query, hidden, showHidden, showArchived, focus]);
  const laid = useMemo(
    () => buildProjectSections(visible, poles, { now, searching }),
    [visible, poles, now, searching]
  );
  const chosen = workspace === null ? null : chosenSection(laid, workspace);
  const { sections, resting, unsorted } = laid;
  const nothingShown = workspace === null ? sections.length === 0 && resting.length === 0 && unsorted === null : chosen === null;
  const projectsBySlug = useMemo(() => {
    const m = /* @__PURE__ */ new Map();
    for (const p of projects) m.set(p.slug.toLowerCase(), p);
    return m;
  }, [projects]);
  const statsOf = useCallback((section) => {
    const names = /* @__PURE__ */ new Set();
    for (const g of [...section.awake, ...section.sleeping]) {
      if (g.main) names.add(g.main.name);
      for (const a of g.secondaries) names.add(a.name);
    }
    const leadName = section.workspace?.lead_agent ?? null;
    const lead = leadName ? agents.find((a) => a.name === leadName) ?? null : null;
    if (lead) names.add(lead.name);
    const inMission = new Set(Object.values(projectsActivity?.inMission ?? {}).flat());
    let working = 0;
    for (const name of names) {
      if (inMission.has(name) || stateByAgent.get(name) === "thinking") working += 1;
    }
    const slug = section.workspace?.slug;
    return {
      agents: names.size,
      working,
      lead,
      missionsPerDay: slug ? projectsActivity?.workspaces[slug]?.missionsPerDay ?? [] : []
    };
  }, [agents, projectsActivity, stateByAgent]);
  const moveProject = useCallback(async (slug, target) => {
    const group = groups.find((g) => g.project.slug === slug);
    if (!group) return;
    const from = poles.find((p) => p.projects.some((s) => s.toLowerCase() === slug.toLowerCase())) ?? poles.find((p) => p.name === group.project.workspace) ?? null;
    const to = target.workspace;
    if ((from?.slug ?? null) === (to?.slug ?? null)) return;
    const label = (key) => key.toLowerCase() === slug.toLowerCase() ? group.project.name || group.project.slug : key;
    const plan = {
      kind: "moveProject",
      agent: group.main?.name ?? "",
      project: slug,
      pole: { slug: to?.slug ?? "", name: to?.name ?? t("agentsPage.confirmNoPole") },
      clearReportsTo: false
    };
    const yes = await confirmAction({
      title: dropConfirmText(plan, { reportsTo: null, projectPole: from?.name ?? null, project: slug }, label),
      confirmLabel: t("agentsPage.confirmApply")
    });
    if (!yes) return;
    const error = await setProjectPole(slug, to?.name ?? null);
    void loadCore();
    if (error) {
      toast2.error(t("agentsPage.actionFailed", { error }));
      return;
    }
    toast2.success(to ? dropDoneText(plan, label) : t("agentsPage.removedProject", { project: label(slug) }), {
      action: {
        label: t("agentsPage.undo"),
        onClick: () => {
          void setProjectPole(slug, from?.name ?? null).then((failed) => {
            void loadCore();
            if (failed) toast2.error(t("agentsPage.actionFailed", { error: failed }));
            else toast2(t("agentsPage.undone"));
          });
        }
      }
    });
  }, [groups, poles, loadCore]);
  const removeWorkspace = useCallback(async (pole) => {
    if (await deleteWorkspaceAfterConfirm(pole)) void loadCore();
  }, [loadCore]);
  const hiddenCount = useMemo(
    () => groups.filter((g) => hidden.has(g.project.slug)).length,
    [groups, hidden]
  );
  const archivedCount = useMemo(() => groups.filter((g) => isArchivedProject(g.project)).length, [groups]);
  const toggleFocus = useCallback((box) => {
    setFocus((prev) => prev?.key === box.key ? null : { key: box.key, slugs: new Set(box.slugs) });
    setBulk((prev) => prev?.progress.running ? prev : null);
  }, []);
  const clearFocus = useCallback(() => {
    setFocus(null);
    setBulk((prev) => prev?.progress.running ? prev : null);
  }, []);
  const chooseWorkspace = useCallback((key) => {
    setWorkspaceChoice(key);
    writeStored(WORKSPACE_STORAGE_KEY, key ?? "");
    clearFocus();
  }, [clearFocus]);
  const nameOf = useCallback(
    (slug) => projectsBySlug.get(slug.toLowerCase())?.name || slug,
    [projectsBySlug]
  );
  const focusBox = useMemo(() => focus ? boxes.find((b) => b.key === focus.key) ?? null : null, [focus, boxes]);
  const focusPending = useMemo(
    () => focus && focusBox ? focusBox.slugs.filter((slug) => focus.slugs.has(slug)) : [],
    [focus, focusBox]
  );
  const runStep = useCallback(async (key, slug) => {
    const problem = readings.get(slug)?.problems.find((p) => p.key === key);
    if (!problem?.bulk?.run) return;
    await problem.bulk.run();
  }, [readings]);
  const runFocusAction = useCallback(() => {
    if (!focus || !focusBox?.problem.bulk?.run || bulk?.progress.running || focusPending.length === 0) return;
    const key = focus.key;
    void runBulk(focusPending, (slug) => runStep(key, slug), (progress) => setBulk({ key, progress })).then((result) => {
      if (result.failures.length > 0 && focusRef.current?.key !== key) {
        toast2.error(t("agentsGrid.band.bulk.doneWithFailures", { done: result.done - result.failures.length, failed: result.failures.length }));
      }
    });
  }, [focus, focusBox, focusPending, bulk, runStep]);
  const renderCard = (g) => /* @__PURE__ */ createElement5(
    "div",
    {
      key: g.project.slug,
      draggable: canManage,
      onDragStart: (event) => startProjectDrag(event, g.project.slug),
      className: "min-w-0"
    },
    /* @__PURE__ */ createElement5(
      ProjectCard,
      {
        project: g.project,
        main: g.main,
        secondaries: g.secondaries,
        stateByAgent,
        hidden: hidden.has(g.project.slug),
        onToggleHidden: () => toggleHidden(g.project.slug),
        onEdited: () => void loadCore(),
        pendingCommands: pendingFor(pendingCommands, g.project.slug),
        inMission: agentsInMission(projectsActivity, g.project.slug),
        lastActivity: g.at || null,
        layout: layout === "list" ? "row" : "card",
        signals
      }
    )
  );
  const renderSection = (section, { resting: resting2 = false, alone = false } = {}) => {
    const folded = sectionFolded({ key: section.key, resting: resting2, searching, alone, choices: folds });
    return /* @__PURE__ */ createElement5(
      WorkspaceSection,
      {
        key: section.key,
        section,
        stats: statsOf(section),
        projectsBySlug,
        canManage,
        onEdit: setPoleDialog,
        onDelete: (pole) => void removeWorkspace(pole),
        onDropProject: (slug, target) => void moveProject(slug, target),
        renderCard,
        resting: resting2,
        folded,
        onToggleFold: searching || alone ? void 0 : () => chooseFold(section.key, !folded),
        layout
      }
    );
  };
  return (
    // `h-full`: the route's height, the viewport's alone, an island's in the workspace (§1).
    /* @__PURE__ */ createElement5("div", { ref: rootRef, className: "relative z-[1] h-full overflow-hidden" }, /* @__PURE__ */ createElement5("div", { className: cn5(contentClass, "absolute inset-0 overflow-y-auto overflow-x-hidden pb-24 lg:[container-type:size]") }, /* @__PURE__ */ createElement5("div", { className: "mx-auto flex w-full max-w-[1240px] flex-col gap-4" }, /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap items-center justify-end gap-1.5", "data-projects-toolbar": true }, /* @__PURE__ */ createElement5("div", { className: "relative w-full sm:w-[240px]" }, /* @__PURE__ */ createElement5(Search, { "aria-hidden": true, className: "pointer-events-none absolute left-2.5 top-1/2 z-[1] size-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ createElement5(
      Input,
      {
        ref: searchRef,
        "aria-keyshortcuts": VIEW_SEARCH_KEYSHORTCUTS,
        value: query,
        onChange: (e) => setQuery(e.target.value),
        placeholder: t("agentsGrid.filterProject"),
        "aria-label": t("agentsGrid.filterProject"),
        className: "h-8 border-border/60 bg-[var(--timon-step-1)] pl-8 text-[12.5px]"
      }
    )), /* @__PURE__ */ createElement5(SortMenu, { value: sortMode, onChange: chooseSort }), /* @__PURE__ */ createElement5(SignalsToggle, { value: signals, onChange: chooseSignals }), /* @__PURE__ */ createElement5(LayoutToggle, { value: layout, onChange: chooseLayout }), archivedCount > 0 && /* @__PURE__ */ createElement5(
      "button",
      {
        type: "button",
        onClick: toggleArchived,
        "aria-pressed": showArchived,
        title: showArchived ? t("agentsGrid.hideArchivedProjects") : t("agentsGrid.showArchivedProjects"),
        className: cn5(
          "inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[10px] transition-colors",
          showArchived ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 bg-[var(--timon-step-1)] text-muted-foreground hover:text-foreground"
        )
      },
      /* @__PURE__ */ createElement5(Archive, { className: "size-3.5" }),
      t("agentsGrid.archivedProjects", { count: archivedCount })
    ), hiddenCount > 0 && /* @__PURE__ */ createElement5(
      "button",
      {
        type: "button",
        onClick: () => setShowHidden((v) => !v),
        title: showHidden ? t("agentsGrid.hideHiddenProjects") : t("agentsGrid.showHiddenProjects"),
        className: cn5(
          "inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[10px] transition-colors",
          showHidden ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 bg-[var(--timon-step-1)] text-muted-foreground hover:text-foreground"
        )
      },
      /* @__PURE__ */ createElement5(EyeOff, { className: "size-3.5" }),
      t("agentsGrid.hiddenProjects", { count: hiddenCount })
    )), /* @__PURE__ */ createElement5(TodoBand, { boxes, active: focus?.key ?? null, onToggle: toggleFocus }), focus && /* @__PURE__ */ createElement5(
      FilterBar,
      {
        box: focusBox,
        shown: visible.filter((g) => inChosen(g.project.slug)).length,
        pending: focusPending.length,
        progress: bulk?.key === focus.key ? bulk.progress : null,
        nameOf,
        onRun: runFocusAction,
        onClear: clearFocus
      }
    ), /* @__PURE__ */ createElement5("div", { className: "flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6" }, /* @__PURE__ */ createElement5(
      WorkspaceBar,
      {
        entries: barEntries,
        total: listed.length,
        choice: workspace,
        onChoose: chooseWorkspace,
        canManage,
        onDropProject: (slug, target) => void moveProject(slug, target),
        className: "min-w-0 lg:sticky lg:top-0 lg:max-h-[100cqh] lg:w-48 lg:shrink-0 lg:overflow-y-auto xl:w-52"
      }
    ), /* @__PURE__ */ createElement5("div", { className: "flex min-w-0 flex-1 flex-col gap-4" }, nothingShown ? /* @__PURE__ */ createElement5("p", { className: "rounded-xl bg-[var(--timon-step-1)] p-10 text-center text-[12.5px] text-muted-foreground" }, loading ? t("agentsGrid.loading") : t("agentsGrid.noMatchingProject")) : chosen ? /* @__PURE__ */ createElement5("div", { className: "flex flex-col gap-4" }, renderSection(chosen.section, { resting: chosen.resting, alone: true })) : /* @__PURE__ */ createElement5("div", { className: "flex flex-col gap-4" }, sections.map((section) => renderSection(section)), resting.map((section) => renderSection(section, { resting: true })), unsorted && renderSection(unsorted)))))), /* @__PURE__ */ createElement5(ProjectSignalReporters, { projects: reporters }), poleDialog && /* @__PURE__ */ createElement5(
      PoleDialog,
      {
        pole: poleDialog,
        agents: agents.map((a) => a.name),
        onClose: () => setPoleDialog(null),
        onSaved: () => void loadCore()
      }
    ))
  );
}
export {
  AgentsGridClient
};
