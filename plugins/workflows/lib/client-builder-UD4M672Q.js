import {
  PackageScope
} from "/api/ui/plugin-bundles/workflows/client-chunk-JQZYQS6V.js";
import {
  CATEGORY_ORDER,
  CATEGORY_TONE,
  WorkflowCanvas,
  categoryLabel,
  defaultConfig,
  defaultLabel,
  nodeTypeDescription,
  nodeTypeLabel,
  presentationFor
} from "/api/ui/plugin-bundles/workflows/client-chunk-BWX45OKY.js";
import {
  MAX_LOOP_ITERATIONS,
  diffWorkflow,
  formatDuration,
  formatRelative,
  formatTokens,
  newNodeId,
  outPortsFor,
  parseDefinition,
  removeEdges,
  runDuration,
  safeJson,
  sameJson,
  tidyDefinition,
  updateEdge,
  updateNode
} from "/api/ui/plugin-bundles/workflows/client-chunk-77GIJ4JU.js";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Braces,
  Check,
  ChevronLeft,
  CircleAlert,
  Copy,
  ExternalLink,
  History,
  LoaderCircle,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Rocket,
  Search,
  Settings2,
  Sparkles,
  SquarePen,
  Trash2,
  Undo2,
  WandSparkles,
  X,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/builder.tsx
import { createElement as createElement6, Fragment as Fragment3, useCallback as useCallback3, useEffect as useEffect5, useMemo as useMemo5, useRef as useRef4, useState as useState6 } from "react";
import { Badge, BrowserProfileSelect as BrowserProfileSelect2, Link, RunStatusBadge, sharedGet, Sheet, SheetContent, SheetHeader, SheetTitle, Textarea as Textarea3, toast as toast3, useAgentLabels as useAgentLabels2, useBuiltInBrowser as useBuiltInBrowser2, useRouter } from "@timon/system";
import { apiErrorMessage, Button as Button3, cn as cn6, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input as Input4, Label as Label3, Switch as Switch2 } from "@timon/ui";

// src/architect-chat.tsx
import { createElement, Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConversationView, sseOn, toast } from "@timon/system";
import { Button, cn } from "@timon/ui";

// src/architect-agent.ts
async function resolveArchitectAgent(workflow, signal) {
  if (!workflow.agent_name) throw new Error("workflow has no assigned agent");
  const response = await fetch(`/api/ui/workflows/${encodeURIComponent(workflow.id)}/chat-agent`, { method: "POST", signal });
  const body = await response.json();
  if (!response.ok || body.agent !== workflow.agent_name) throw new Error("workflow agent unavailable");
  return body.agent;
}

// src/architect-chat.tsx
function DiffChips({ label, ids, tone }) {
  if (ids.length === 0) return null;
  return /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center gap-1" }, /* @__PURE__ */ createElement("span", { className: "text-[10px] text-muted-foreground" }, label), ids.map((id) => /* @__PURE__ */ createElement("span", { key: id, className: cn("rounded-md border px-1.5 py-px text-[10px]", tone) }, id)));
}
function contextFor(workflow, definition) {
  return [
    "You are the pilot agent of this workflow, answering in its canvas chat; its runs wake you and their sub-agents report to you.",
    `Workflow: "${workflow.name}" — slug \`${workflow.slug}\`, id \`${workflow.id}\`.`,
    "",
    "Read the `timon-workflow-author` skill before touching the graph — `timon skill get timon-workflow-author` prints it. It lists the node types, their ports, how edges are wired, where to place a card, and the exact contract to follow.",
    "Reread the live draft at any time with the `workflow_get` tool; the node catalogue is `workflow_node_types`.",
    "Submit changes with `workflow_propose(workflow_id, definition, rationale)` — one complete definition. Never PUT, publish or run the workflow yourself: the user reviews your diff on screen and accepts it.",
    "",
    "Draft as it stands now:",
    "```json",
    JSON.stringify(definition),
    "```"
  ].join("\n");
}
function ArchitectChat({ workflow, current, onAccept }) {
  const [proposal, setProposal] = useState(null);
  const [identity, setIdentity] = useState(null);
  const [identityError, setIdentityError] = useState(false);
  const [retry, setRetry] = useState(0);
  const newestRun = useRef(0);
  const [runMission, setRunMission] = useState();
  const agent = identity?.workflowId === workflow.id ? identity.agent : null;
  const [thread, setThread] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setIdentityError(false);
    setRunMission(void 0);
    newestRun.current = 0;
    setThread(0);
    void (async () => {
      try {
        const resolved = await resolveArchitectAgent(workflow, abort.signal);
        if (!abort.signal.aborted) setIdentity({ workflowId: workflow.id, agent: resolved });
      } catch {
        if (!abort.signal.aborted) setIdentityError(true);
      }
    })();
    return () => abort.abort();
  }, [workflow, retry]);
  useEffect(() => {
    let active = true;
    return (() => {
      const off = sseOn("workflow_run", (event) => {
        void (async () => {
          try {
            const { runId, nodeId, status } = JSON.parse(event.data);
            if (!runId || nodeId || status !== "running") return;
            const response = await fetch(`/api/ui/workflows/runs/${encodeURIComponent(runId)}`, { cache: "no-store" });
            if (!response.ok) return;
            const body = await response.json();
            if (!active || body.run?.workflow_id !== workflow.id) return;
            const context2 = JSON.parse(body.run.context);
            if (context2.coordinatorMissionId && body.run.started_at >= newestRun.current) {
              newestRun.current = body.run.started_at;
              setRunMission(context2.coordinatorMissionId);
            }
          } catch {
          }
        })();
      });
      return () => {
        active = false;
        off();
      };
    })();
  }, [workflow.id]);
  const load = useCallback(async () => {
    const response = await fetch(`/api/ui/workflows/${workflow.id}/proposals`, { cache: "no-store" });
    if (!response.ok) return;
    const value = await response.json();
    const next = [...value.proposals ?? []].sort((a, b) => b.created_at - a.created_at)[0] ?? null;
    setProposal((previous) => previous?.id === next?.id ? previous : next);
  }, [workflow.id]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => sseOn("workflow_proposal", (event) => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const payload = JSON.parse(event.data);
      if (payload.workflowId === workflow.id) void load();
    } catch {
    }
  }), [load, workflow.id]);
  const decide = useCallback(async (action) => {
    if (!proposal) return;
    const response = await fetch(`/api/ui/workflows/${workflow.id}/proposals/${proposal.id}/${action}`, { method: "POST" });
    if (!response.ok) {
      toast.error(t("workflows.architectError"));
      return;
    }
    if (action === "accept") onAccept(proposal.definition);
    setProposal(null);
  }, [onAccept, proposal, workflow.id]);
  const diff = useMemo(() => proposal ? diffWorkflow(current, proposal.definition) : null, [current, proposal]);
  const context = useMemo(() => contextFor(workflow, current), [workflow, thread]);
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 px-3 py-2" }, /* @__PURE__ */ createElement(Sparkles, { className: "size-3.5 shrink-0 text-primary" }), /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate text-[12px] font-semibold", title: agent ?? void 0 }, workflow.name), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        newestRun.current = Date.now();
        setRunMission(void 0);
        setThread((n) => n + 1);
      },
      title: t("agentChat.newConversation"),
      "aria-label": t("agentChat.newConversation"),
      className: "grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-card/70 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
    },
    /* @__PURE__ */ createElement(SquarePen, { className: "size-3.5" })
  )), proposal && diff && /* @__PURE__ */ createElement("div", { className: "shrink-0 p-3" }, /* @__PURE__ */ createElement("div", { className: "rounded-xl border border-primary/30 bg-primary/5 p-3" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-1.5 text-[12px] font-semibold" }, /* @__PURE__ */ createElement(Sparkles, { className: "size-3.5 text-primary" }), t("workflows.proposal")), proposal.rationale && /* @__PURE__ */ createElement("p", { className: "mt-1.5 text-[11.5px] leading-snug text-muted-foreground" }, proposal.rationale), /* @__PURE__ */ createElement("div", { className: "mt-2.5 space-y-1.5" }, /* @__PURE__ */ createElement(DiffChips, { label: t("workflows.nodesAdded"), ids: diff.added, tone: "border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]" }), /* @__PURE__ */ createElement(DiffChips, { label: t("workflows.nodesModified"), ids: diff.modified, tone: "border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.12)] text-[hsl(var(--warning))]" }), /* @__PURE__ */ createElement(DiffChips, { label: t("workflows.nodesRemoved"), ids: diff.removed, tone: "border-destructive/40 bg-destructive/10 text-destructive" }), diff.added.length + diff.modified.length + diff.removed.length === 0 && /* @__PURE__ */ createElement("p", { className: "text-[10.5px] text-muted-foreground" }, t("workflows.noDiff"))), /* @__PURE__ */ createElement("div", { className: "mt-3 flex gap-2" }, /* @__PURE__ */ createElement(Button, { size: "sm", className: "flex-1", onClick: () => void decide("accept") }, /* @__PURE__ */ createElement(Check, { className: "mr-1 size-3.5" }), t("workflows.accept")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "outline", className: "flex-1", onClick: () => void decide("reject") }, /* @__PURE__ */ createElement(X, { className: "mr-1 size-3.5" }), t("workflows.reject"))))), /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1" }, agent ? /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(
    ConversationView,
    {
      key: `${agent}:${workflow.id}:${runMission ?? thread}`,
      forcedAgent: agent,
      forcedMission: runMission,
      initialFresh: thread > 0,
      contextPrefix: context,
      compact: true,
      chromeComplet: true
    }
  )) : /* @__PURE__ */ createElement("div", { className: "p-4 text-sm text-muted-foreground" }, identityError ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("p", null, t(workflow.agent_name ? "workflows.chatAgentError" : "workflows.runNeedsAgent")), workflow.agent_name && /* @__PURE__ */ createElement(Button, { variant: "outline", size: "sm", className: "mt-3", onClick: () => setRetry((n) => n + 1) }, t("workflows.retryChatAgent"))) : t("common.loading"))));
}

// src/workspace.tsx
import { createElement as createElement2, useEffect as useEffect2, useRef as useRef2, useState as useState2 } from "react";
import { useStoredLayout, useWorkspaceLayout, workspaceRowHandover } from "@timon/system";
import { cn as cn2 } from "@timon/ui";
var DEFAULT_WIDTH = 320;
var MIN_WIDTH = 280;
function WorkflowWorkspace({ children, chat, open }) {
  const workspace = useWorkspaceLayout();
  const { raw, update, ready } = useStoredLayout(
    workspace.key ? `${workspace.key}.workflow-chat` : null,
    workspaceRowHandover(workspace.previousKey, "workflow-chat"),
    { cancelQueuedOnUnmount: true }
  );
  const container = useRef2(null);
  const drag = useRef2(null);
  const [available, setAvailable] = useState2(0);
  const [dragging, setDragging] = useState2(false);
  useEffect2(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setAvailable(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const stored = raw && typeof raw === "object" && "width" in raw ? raw.width : DEFAULT_WIDTH;
  const preferred = typeof stored === "number" && Number.isFinite(stored) ? stored : DEFAULT_WIDTH;
  const overlay = available > 0 && available < 928;
  const maxWidth = available > 0 ? Math.max(0, Math.min(800, overlay ? available : available - 608)) : DEFAULT_WIDTH;
  const minWidth = Math.min(MIN_WIDTH, maxWidth);
  const clamp = (value) => Math.round(Math.max(minWidth, Math.min(maxWidth, value)));
  const width = clamp(preferred);
  const setWidth = (value, persist = true) => {
    const next = clamp(value);
    void update((row) => ({ ...row && typeof row === "object" ? row : {}, width: next }), persist);
  };
  useEffect2(() => {
    drag.current = null;
    setDragging(false);
  }, [open, workspace.key]);
  return /* @__PURE__ */ createElement2("div", { ref: container, className: "relative grid min-h-0 min-w-0 flex-1", style: { gridTemplateColumns: `288px minmax(0,1fr) ${open && !overlay ? `${width}px` : "0px"}` } }, children, open && /* @__PURE__ */ createElement2("aside", { id: "workflow-chat-panel", className: cn2("relative min-h-0 min-w-0 bg-card", overlay && "absolute inset-y-0 right-0 z-20"), style: { width } }, /* @__PURE__ */ createElement2(
    "div",
    {
      role: "separator",
      "aria-orientation": "vertical",
      "aria-label": t("workflows.resizeChat"),
      "aria-controls": "workflow-chat-panel",
      "aria-valuemin": minWidth,
      "aria-valuemax": maxWidth,
      "aria-valuenow": width,
      "aria-disabled": !ready,
      tabIndex: ready ? 0 : -1,
      className: cn2("absolute inset-y-0 -left-1 z-10 w-2 touch-none cursor-col-resize outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-px hover:after:bg-primary focus-visible:after:bg-primary", dragging && "after:bg-primary"),
      onPointerDown: (event) => {
        if (!ready || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, width };
        setDragging(true);
      },
      onPointerMove: (event) => {
        const start = drag.current;
        if (start?.pointer === event.pointerId) setWidth(start.width + start.x - event.clientX, false);
      },
      onPointerUp: (event) => {
        const start = drag.current;
        if (start?.pointer !== event.pointerId) return;
        setWidth(start.width + start.x - event.clientX);
        drag.current = null;
        setDragging(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      },
      onLostPointerCapture: () => {
        if (drag.current) setWidth(drag.current.width);
        drag.current = null;
        setDragging(false);
      },
      onKeyDown: (event) => {
        if (!ready) return;
        const step = event.shiftKey ? 50 : 10;
        const next = { ArrowLeft: width + step, ArrowRight: width - step, Home: minWidth, End: maxWidth }[event.key];
        if (next === void 0) return;
        event.preventDefault();
        setWidth(next);
      },
      onDoubleClick: () => setWidth(DEFAULT_WIDTH)
    }
  ), /* @__PURE__ */ createElement2("div", { className: "h-full min-h-0 overflow-hidden" }, chat)));
}

// src/palette.tsx
import { createElement as createElement3, useMemo as useMemo2, useState as useState3 } from "react";
import { cn as cn3, Input } from "@timon/ui";
function NodePalette({ nodeTypes, onAdd }) {
  const [query, setQuery] = useState3("");
  const groups = useMemo2(() => {
    const needle = query.trim().toLowerCase();
    const byCategory = /* @__PURE__ */ new Map();
    for (const item of nodeTypes) {
      const haystack = `${item.type} ${nodeTypeLabel(item.type)} ${nodeTypeDescription(item.type)}`.toLowerCase();
      if (needle && !haystack.includes(needle)) continue;
      const category = presentationFor(item.type).category;
      byCategory.set(category, [...byCategory.get(category) ?? [], item]);
    }
    return CATEGORY_ORDER.filter((category) => byCategory.has(category)).map((category) => ({ category, items: byCategory.get(category) }));
  }, [nodeTypes, query]);
  return /* @__PURE__ */ createElement3("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement3("div", { className: "relative px-3 pb-2 pt-3" }, /* @__PURE__ */ createElement3(Search, { className: "pointer-events-none absolute left-5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ createElement3(Input, { value: query, onChange: (event) => setQuery(event.target.value), placeholder: t("workflows.palette.search"), className: "h-8 pl-8 text-xs" })), /* @__PURE__ */ createElement3("p", { className: "px-4 pb-2 text-[10.5px] text-muted-foreground/80" }, t("workflows.palette.hint")), /* @__PURE__ */ createElement3("div", { className: "min-h-0 flex-1 overflow-auto px-2 pb-3" }, groups.length === 0 && /* @__PURE__ */ createElement3("p", { className: "px-2 py-6 text-center text-xs text-muted-foreground" }, t("workflows.palette.noMatch")), groups.map(({ category, items }) => /* @__PURE__ */ createElement3("section", { key: category, className: "mb-3" }, /* @__PURE__ */ createElement3("h3", { className: "px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, categoryLabel(category)), /* @__PURE__ */ createElement3("ul", { className: "space-y-0.5" }, items.map((item) => {
    const pres = presentationFor(item.type);
    const Icon = pres.icon;
    const tone = CATEGORY_TONE[pres.category];
    return /* @__PURE__ */ createElement3("li", { key: item.type }, /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        draggable: true,
        onDragStart: (event) => {
          event.dataTransfer.setData("application/timon-node", item.type);
          event.dataTransfer.effectAllowed = "move";
        },
        onClick: () => onAdd(item.type),
        className: cn3("group flex w-full cursor-grab items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted active:cursor-grabbing")
      },
      /* @__PURE__ */ createElement3("span", { className: "flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70", style: { background: `color-mix(in srgb, ${tone} 14%, transparent)` } }, /* @__PURE__ */ createElement3(Icon, { className: "size-3.5", style: { color: tone } })),
      /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement3("span", { className: "block truncate text-[12.5px] font-medium" }, nodeTypeLabel(item.type)), /* @__PURE__ */ createElement3("span", { className: "block truncate text-[10.5px] text-muted-foreground" }, nodeTypeDescription(item.type) || item.type)),
      /* @__PURE__ */ createElement3(Plus, { className: "size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" })
    ));
  }))))));
}

// src/node-settings.tsx
import { createElement as createElement5, Fragment as Fragment2, useCallback as useCallback2, useEffect as useEffect4, useMemo as useMemo4, useState as useState5 } from "react";
import { BrowserProfileSelect, ModelPickerPopover, pickableServers, SegControl, taskModelPick, Textarea as Textarea2, thinkingBarFor as thinkingBarFor2, toast as toast2, useAgentLabels, useBuiltInBrowser } from "@timon/system";
import { Button as Button2, cn as cn5, Input as Input3, Label as Label2, Switch, useBackendCatalog } from "@timon/ui";

// src/node-model.ts
import { thinkingBarFor, thinkingValues } from "@timon/system";
function nodeModelPatch(catalog, effort, next) {
  if (!next) return { backend: void 0, model: void 0, reasoningEffort: void 0 };
  const kept = typeof effort === "string" && thinkingValues(thinkingBarFor(catalog, next.backend, next.model)).includes(effort);
  return { backend: next.backend, model: next.model, reasoningEffort: kept ? effort : void 0 };
}

// src/pipeline-block-settings.tsx
import { createElement as createElement4, useEffect as useEffect3, useMemo as useMemo3, useRef as useRef3, useState as useState4 } from "react";
import { pipelineOptionName, pipelineRefusal, planPipelineOptions, Textarea, useBoardOn, useProjects } from "@timon/system";
import { cn as cn4, Input as Input2, Label } from "@timon/ui";

// src/pipeline-block-model.ts
import { machineSessionStorage } from "@timon/system";
function pipelinesPageHref(opts) {
  const params = new URLSearchParams();
  if (opts.pipeline) params.set("pipeline", opts.pipeline);
  if (opts.project) params.set("project", opts.project);
  params.set("return", opts.returnTo);
  return `/kanban/pipelines?${params.toString()}`;
}
function workflowNodeHref(slug, nodeId) {
  return `/workflows/${encodeURIComponent(slug)}?node=${encodeURIComponent(nodeId)}`;
}
function nodeOfSearch(search) {
  return new URLSearchParams(search).get("node") || null;
}
var STORE_KEY = "timon.workflows.pipelineReturn";
function sessionStore() {
  return machineSessionStorage();
}
function rememberPipelineReturn(value, store = sessionStore(), now = Date.now()) {
  try {
    store?.setItem(STORE_KEY, JSON.stringify({ ...value, at: now }));
  } catch {
  }
}
var RETURN_TTL_MS = 60 * 60 * 1e3;
function takePipelineReturn(workflowId, nodeId, store = sessionStore(), now = Date.now()) {
  let value = null;
  try {
    const raw = store?.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.workflowId === workflowId && parsed.nodeId === nodeId && Array.isArray(parsed.known) && typeof parsed.at === "number") {
      value = { workflowId, nodeId, known: parsed.known.filter((id) => typeof id === "string"), at: parsed.at };
      store?.removeItem(STORE_KEY);
    }
  } catch {
    return null;
  }
  return value && now - value.at <= RETURN_TTL_MS ? value : null;
}
function pipelineCreatedSince(known, listed) {
  const fresh = listed.filter((p) => !p.builtin && !known.includes(p.id));
  fresh.sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0));
  return fresh[0]?.id ?? null;
}

// src/pipeline-block-settings.tsx
var INPUT = "h-8 text-xs [@media_(pointer:coarse)]:text-[16px]";
var SELECT = "h-8 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]";
var str = (value) => typeof value === "string" ? value : "";
function Field({ label, hint, children }) {
  return /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4(Label, { className: "text-[11px] font-medium text-muted-foreground" }, label), children, hint && /* @__PURE__ */ createElement4("p", { className: "text-[10px] leading-snug text-muted-foreground/70" }, hint));
}
function usePipelines(project) {
  const [listed, setListed] = useState4(null);
  useEffect3(() => {
    let cancelled = false;
    setListed(null);
    const query = project ? `?project=${encodeURIComponent(project)}` : "";
    void fetch(`/api/ui/kanban/pipelines${query}`, { cache: "no-store" }).then((response) => response.ok ? response.json() : { pipelines: [] }).then((value) => {
      if (!cancelled) setListed(Array.isArray(value.pipelines) ? value.pipelines : []);
    }).catch(() => {
      if (!cancelled) setListed([]);
    });
    return () => {
      cancelled = true;
    };
  }, [project]);
  return listed;
}
function PipelineBlockSettings({ workflow, node, onChange }) {
  const config = node.config;
  const workflowId = workflow.id;
  const nodeId = node.id;
  const project = str(config.project);
  const pipeline = str(config.pipeline);
  const projects = useProjects();
  const listed = usePipelines(project);
  const options = useMemo3(() => planPipelineOptions(listed ?? []), [listed]);
  const chosen = options.find((option) => option.id === pipeline);
  const set = (patch) => {
    const next = { ...config, ...patch };
    for (const [key, value] of Object.entries(patch)) if (value === void 0 || value === "") delete next[key];
    onChange(next);
  };
  const latest = useRef3({ config, onChange });
  latest.current = { config, onChange };
  useEffect3(() => {
    if (!listed) return;
    const errand = takePipelineReturn(workflowId, nodeId);
    if (!errand) return;
    const created = pipelineCreatedSince(errand.known, listed);
    const { config: current, onChange: change } = latest.current;
    if (created && created !== current.pipeline) change({ ...current, pipeline: created });
  }, [listed, workflowId, nodeId]);
  const boardOn = useBoardOn();
  const returnTo = workflowNodeHref(workflow.slug, node.id);
  const leaveToCreate = () => rememberPipelineReturn({ workflowId: workflow.id, nodeId: node.id, known: (listed ?? []).map((p) => p.id) });
  return /* @__PURE__ */ createElement4("div", { className: "space-y-3" }, /* @__PURE__ */ createElement4(Field, { label: t("workflows.fields.project") }, /* @__PURE__ */ createElement4("select", { className: SELECT, value: project, onChange: (event) => set({ project: event.target.value }) }, /* @__PURE__ */ createElement4("option", { value: "" }, "—"), projects.map((item) => /* @__PURE__ */ createElement4("option", { key: item.slug, value: item.slug }, item.name || item.slug)), project && !projects.some((item) => item.slug === project) && /* @__PURE__ */ createElement4("option", { value: project }, project))), /* @__PURE__ */ createElement4(Field, { label: t("workflows.pipelineBlock.pipeline"), hint: project ? void 0 : t("workflows.pipelineBlock.pickProject") }, /* @__PURE__ */ createElement4("select", { className: SELECT, value: pipeline, onChange: (event) => set({ pipeline: event.target.value }), disabled: !listed }, /* @__PURE__ */ createElement4("option", { value: "" }, listed ? "—" : t("common.loading")), options.map((option) => {
    const reason = pipelineRefusal(option);
    return /* @__PURE__ */ createElement4("option", { key: option.id, value: option.id, disabled: !!reason && option.id !== pipeline }, reason ? t("workflows.pipelineBlock.optionUnavailable", { name: pipelineOptionName(option), reason }) : pipelineOptionName(option));
  }), pipeline && listed && !chosen && /* @__PURE__ */ createElement4("option", { value: pipeline }, t("workflows.pipelineBlock.missing", { id: pipeline }))), chosen && pipelineRefusal(chosen) && /* @__PURE__ */ createElement4("p", { className: "text-[10.5px] leading-snug text-destructive", "data-pipeline-unavailable": "" }, pipelineRefusal(chosen)), pipeline && listed && !chosen && /* @__PURE__ */ createElement4("p", { className: "text-[10.5px] leading-snug text-destructive" }, t("workflows.pipelineBlock.missingHint"))), boardOn && /* @__PURE__ */ createElement4("div", { className: "flex flex-wrap gap-x-3 gap-y-1" }, chosen && /* @__PURE__ */ createElement4("a", { href: pipelinesPageHref({ pipeline: chosen.id, project, returnTo }), className: "inline-flex items-center gap-1 text-[11px] text-primary hover:underline", "data-pipeline-open": "" }, /* @__PURE__ */ createElement4(ExternalLink, { className: "size-3", "aria-hidden": true }), t("workflows.pipelineBlock.open")), /* @__PURE__ */ createElement4("a", { href: pipelinesPageHref({ project, returnTo }), onClick: leaveToCreate, className: "inline-flex items-center gap-1 text-[11px] text-primary hover:underline", "data-pipeline-new": "" }, /* @__PURE__ */ createElement4(Plus, { className: "size-3", "aria-hidden": true }), t("workflows.pipelineBlock.new"))), /* @__PURE__ */ createElement4(Field, { label: t("workflows.fields.title"), hint: t("workflows.pipelineBlock.titleHint") }, /* @__PURE__ */ createElement4(Input2, { value: str(config.title), placeholder: "{{input.text}}", onChange: (event) => set({ title: event.target.value }), className: INPUT })), /* @__PURE__ */ createElement4(Field, { label: t("workflows.fields.description") }, /* @__PURE__ */ createElement4(Textarea, { value: str(config.description), onChange: (event) => set({ description: event.target.value }), className: "min-h-[88px] text-xs [@media_(pointer:coarse)]:text-[16px]" })), /* @__PURE__ */ createElement4(Field, { label: t("workflows.pipelineBlock.base"), hint: t("workflows.pipelineBlock.baseHint") }, /* @__PURE__ */ createElement4(Input2, { value: str(config.base), placeholder: "main", onChange: (event) => set({ base: event.target.value.trim() }), className: cn4(INPUT, "font-mono") })), /* @__PURE__ */ createElement4("p", { className: "text-[10.5px] leading-snug text-muted-foreground/80" }, t("workflows.pipelineBlock.explain")));
}

// src/node-settings.tsx
var CRON_PRESETS = [
  { key: "hourly", expr: "0 * * * *" },
  { key: "daily", expr: "0 9 * * *" },
  { key: "night", expr: "0 2 * * *" },
  { key: "weekly", expr: "0 9 * * 1" },
  { key: "monthly", expr: "0 9 1 * *" }
];
var INPUT2 = "h-8 text-xs";
var SELECT2 = "h-8 w-full rounded-md border border-input bg-field-page px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]";
function Field2({ label, hint, children }) {
  return /* @__PURE__ */ createElement5("div", { className: "space-y-1" }, /* @__PURE__ */ createElement5(Label2, { className: "text-[11px] font-medium text-muted-foreground" }, label), children, hint && /* @__PURE__ */ createElement5("p", { className: "text-[10px] leading-snug text-muted-foreground/70" }, hint));
}
var FIELD_HINTS = {
  input: "workflows.inputHint",
  routes: "workflows.routesHint",
  completion: "workflows.completionHint",
  headers: "workflows.headersHint",
  allowPrivateNetwork: "workflows.allowPrivateNetworkHint"
};
function fieldLabel(key) {
  const label = t(`workflows.fields.${key}`);
  return label === `workflows.fields.${key}` ? key : label;
}
function FieldInput({ spec, value, onChange }) {
  const [jsonText, setJsonText] = useState5(() => value === void 0 ? "" : JSON.stringify(value, null, 2));
  const [jsonError, setJsonError] = useState5(false);
  useEffect4(() => {
    if (spec.kind !== "json") return;
    const next = value === void 0 ? "" : JSON.stringify(value, null, 2);
    setJsonText((current) => {
      try {
        return JSON.stringify(JSON.parse(current)) === JSON.stringify(value) ? current : next;
      } catch {
        return current;
      }
    });
  }, [spec.kind, value]);
  switch (spec.kind) {
    case "textarea":
      return /* @__PURE__ */ createElement5(Textarea2, { value: typeof value === "string" ? value : "", placeholder: spec.placeholder, onChange: (event) => onChange(event.target.value), className: "min-h-[88px] text-xs" });
    case "number":
      return /* @__PURE__ */ createElement5(Input3, { type: "number", value: typeof value === "number" ? value : "", onChange: (event) => onChange(event.target.value === "" ? void 0 : Number(event.target.value)), className: INPUT2 });
    case "select":
      return /* @__PURE__ */ createElement5("select", { className: SELECT2, value: typeof value === "string" ? value : "", onChange: (event) => onChange(event.target.value || void 0) }, /* @__PURE__ */ createElement5("option", { value: "" }, "—"), spec.options.map((option) => /* @__PURE__ */ createElement5("option", { key: option.value, value: option.value }, option.label)));
    case "boolean":
      return /* @__PURE__ */ createElement5(Switch, { checked: value === true, onCheckedChange: (checked) => onChange(checked || void 0), "aria-label": fieldLabel(spec.key) });
    case "list":
      return /* @__PURE__ */ createElement5(Input3, { value: Array.isArray(value) ? value.join(", ") : "", placeholder: spec.placeholder, onChange: (event) => onChange(event.target.value.split(",").map((item) => item.trim()).filter(Boolean)), className: cn5(INPUT2, "font-mono") });
    case "cron":
      return /* @__PURE__ */ createElement5("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement5(Input3, { value: typeof value === "string" ? value : "", placeholder: "0 9 * * 1", onChange: (event) => onChange(event.target.value), className: cn5(INPUT2, "font-mono") }), /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap gap-1" }, CRON_PRESETS.map((preset) => /* @__PURE__ */ createElement5("button", { key: preset.key, type: "button", onClick: () => onChange(preset.expr), className: cn5("rounded-md border px-1.5 py-0.5 text-[10px] transition-colors", value === preset.expr ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted") }, t(`workflows.cron.${preset.key}`)))));
    case "json":
      return /* @__PURE__ */ createElement5("div", { className: "space-y-1" }, /* @__PURE__ */ createElement5(
        Textarea2,
        {
          value: jsonText,
          placeholder: spec.placeholder,
          className: cn5("min-h-[72px] font-mono text-[11px]", jsonError && "border-destructive"),
          onChange: (event) => {
            setJsonText(event.target.value);
            try {
              onChange(event.target.value.trim() ? JSON.parse(event.target.value) : void 0);
              setJsonError(false);
            } catch {
              setJsonError(true);
            }
          }
        }
      ), jsonError && /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-destructive" }, t("workflows.invalidJson")));
    default:
      return /* @__PURE__ */ createElement5(Input3, { value: typeof value === "string" ? value : "", placeholder: spec.placeholder, onChange: (event) => onChange(event.target.value), className: cn5(INPUT2, spec.mono && "font-mono") });
  }
}
function ChipSelect({ options, value, onChange, empty }) {
  const [filter, setFilter] = useState5("");
  const visible = useMemo4(() => options.filter((option) => !filter || option.id.toLowerCase().includes(filter.toLowerCase()) || (option.label ?? "").toLowerCase().includes(filter.toLowerCase())), [filter, options]);
  if (options.length === 0) return /* @__PURE__ */ createElement5("p", { className: "text-[10.5px] text-muted-foreground/70" }, empty);
  return /* @__PURE__ */ createElement5("div", { className: "space-y-1.5" }, options.length > 12 && /* @__PURE__ */ createElement5(Input3, { value: filter, onChange: (event) => setFilter(event.target.value), placeholder: t("workflows.filter"), className: "h-7 text-[11px]" }), /* @__PURE__ */ createElement5("div", { className: "flex max-h-32 flex-wrap gap-1 overflow-auto" }, visible.map((option) => {
    const on = value.includes(option.id);
    return /* @__PURE__ */ createElement5("button", { key: option.id, type: "button", onClick: () => onChange(on ? value.filter((item) => item !== option.id) : [...value, option.id]), className: cn5("max-w-full truncate rounded-md border px-1.5 py-0.5 text-[10px] transition-colors", on ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"), title: option.label ?? option.id }, option.id);
  })));
}
var cataloguesCache = null;
function useCatalogues() {
  const [value, setValue] = useState5(cataloguesCache ?? { agents: [], skills: [], mcp: [] });
  useEffect4(() => {
    if (cataloguesCache) return;
    let cancelled = false;
    void (async () => {
      const read = async (url) => {
        try {
          const response = await fetch(url, { cache: "no-store" });
          return response.ok ? await response.json() : {};
        } catch {
          return {};
        }
      };
      const [agents, skills, mcp] = await Promise.all([read("/api/ui/agents"), read("/api/ui/skills"), read("/api/ui/mcp")]);
      const next = {
        agents: Array.isArray(agents.agents) ? agents.agents : [],
        skills: Array.isArray(skills.skills) ? skills.skills : [],
        mcp: Array.isArray(mcp.servers) ? mcp.servers : [],
        accountConnectors: mcp.account_connectors
      };
      cataloguesCache = next;
      if (!cancelled) setValue(next);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return value;
}
function AgentIdentity({ config, onChange }) {
  const builtInBrowser = useBuiltInBrowser();
  const labelOf = useAgentLabels();
  const catalog = useBackendCatalog();
  const catalogues = useCatalogues();
  const identity = config.identity && typeof config.identity === "object" ? config.identity : {};
  const mode = typeof config.ref === "string" && config.ref ? "ref" : config.identity ? "inline" : "ref";
  const backend = typeof config.backend === "string" && config.backend ? config.backend : "";
  const model = typeof config.model === "string" ? config.model : "";
  const pick = taskModelPick(catalog, backend, model);
  const thinkingBar = thinkingBarFor2(catalog, backend || catalog.defaultBackend, model);
  const set = useCallback2((patch) => onChange({ ...config, ...patch }), [config, onChange]);
  const setIdentity = useCallback2((patch) => onChange({ ...config, identity: { ...identity, ...patch } }), [config, identity, onChange]);
  const strList = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  return /* @__PURE__ */ createElement5("div", { className: "space-y-3" }, /* @__PURE__ */ createElement5(
    SegControl,
    {
      className: "w-full",
      value: mode,
      items: [{ value: "ref", label: t("workflows.identityRef") }, { value: "inline", label: t("workflows.identityInline") }],
      onChange: (next) => {
        if (next === "ref") {
          const rest = { ...config };
          delete rest.identity;
          onChange({ ...rest, ref: typeof config.ref === "string" && config.ref ? config.ref : catalogues.agents[0]?.name ?? "" });
        } else {
          const rest = { ...config };
          delete rest.ref;
          onChange({ ...rest, identity: { name: "", instructions: "", ...identity } });
        }
      }
    }
  ), mode === "ref" ? /* @__PURE__ */ createElement5(Field2, { label: t("workflows.agentRef"), hint: t("workflows.agentRefHint") }, /* @__PURE__ */ createElement5("select", { className: SELECT2, value: typeof config.ref === "string" ? config.ref : "", onChange: (event) => set({ ref: event.target.value }) }, /* @__PURE__ */ createElement5("option", { value: "" }, "—"), catalogues.agents.map((agent) => /* @__PURE__ */ createElement5("option", { key: agent.name, value: agent.name }, labelOf(agent.name))))) : /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5(Field2, { label: t("workflows.fields.name") }, /* @__PURE__ */ createElement5(Input3, { value: typeof identity.name === "string" ? identity.name : "", onChange: (event) => setIdentity({ name: event.target.value }), className: INPUT2 })), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.instructions"), hint: t("workflows.instructionsHint") }, /* @__PURE__ */ createElement5(Textarea2, { value: typeof identity.instructions === "string" ? identity.instructions : "", onChange: (event) => setIdentity({ instructions: event.target.value }), className: "min-h-[120px] text-xs" })), /* @__PURE__ */ createElement5("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ createElement5(Field2, { label: t("workflows.fields.project") }, /* @__PURE__ */ createElement5(Input3, { value: typeof identity.project === "string" ? identity.project : "", onChange: (event) => setIdentity({ project: event.target.value || void 0 }), className: INPUT2 })), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.fields.cwd") }, /* @__PURE__ */ createElement5(Input3, { value: typeof identity.cwd === "string" ? identity.cwd : "", onChange: (event) => setIdentity({ cwd: event.target.value || void 0 }), className: cn5(INPUT2, "font-mono") })))), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.model") }, /* @__PURE__ */ createElement5(
    ModelPickerPopover,
    {
      value: pick,
      onChange: (next) => set(nodeModelPatch(catalog, config.reasoningEffort, next)),
      target: mode === "ref" ? { agent: typeof config.ref === "string" ? config.ref : null, project: catalogues.agents.find((a) => a.name === config.ref)?.project } : { project: typeof identity.project === "string" ? identity.project : null },
      inherit: { label: t("workflows.inherit"), hint: t(mode === "ref" ? "workflows.modelInheritRef" : "workflows.modelInheritPilot") },
      label: t("workflows.model"),
      triggerClassName: "w-full"
    }
  )), thinkingBar && /* @__PURE__ */ createElement5(Field2, { label: t("workflows.reasoning") }, /* @__PURE__ */ createElement5("select", { className: SELECT2, value: typeof config.reasoningEffort === "string" ? config.reasoningEffort : "", onChange: (event) => set({ reasoningEffort: event.target.value || void 0 }) }, /* @__PURE__ */ createElement5("option", { value: "" }, t("workflows.inherit")), thinkingBar.stops.map((stop) => /* @__PURE__ */ createElement5("option", { key: stop.value, value: stop.value }, stop.label)))), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.permissionMode") }, /* @__PURE__ */ createElement5(Input3, { value: typeof config.permissionMode === "string" ? config.permissionMode : "", placeholder: t("workflows.inherit"), onChange: (event) => set({ permissionMode: event.target.value || void 0 }), className: INPUT2 })), builtInBrowser && /* @__PURE__ */ createElement5(Field2, { label: t("browserPanel.native.profile") }, /* @__PURE__ */ createElement5(BrowserProfileSelect, { value: config.browserProfileId === null ? null : typeof config.browserProfileId === "string" ? config.browserProfileId : void 0, onChange: (browserProfileId) => set({ browserProfileId }) })), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.skills") }, /* @__PURE__ */ createElement5(ChipSelect, { options: catalogues.skills.map((skill) => ({ id: skill.id, label: skill.name })), value: strList(config.skills), onChange: (skills) => set({ skills }), empty: t("workflows.noCatalogue") })), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.mcpServers") }, /* @__PURE__ */ createElement5(ChipSelect, { options: pickableServers({ servers: catalogues.mcp, account_connectors: catalogues.accountConnectors }, strList(config.mcpServers)).map((server) => ({ id: server.id, label: server.name })), value: strList(config.mcpServers), onChange: (mcpServers) => set({ mcpServers }), empty: t("workflows.noCatalogue") })), /* @__PURE__ */ createElement5(Field2, { label: t("workflows.allowedTools"), hint: t("workflows.allowedToolsHint") }, /* @__PURE__ */ createElement5(Input3, { value: strList(config.allowedTools).join(", "), placeholder: "Read, Bash, mcp__notes__*", onChange: (event) => set({ allowedTools: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) }), className: cn5(INPUT2, "font-mono") })));
}
var NATIVE_ENTRY_TYPES = ["trigger.manual", "trigger.schedule", "trigger.webhook", "trigger.event"];
var FACADE_TYPES = ["trigger.schedule", "trigger.webhook", "trigger.event"];
var NATIVE_TAB = { schedule: "routines", webhook: "webhooks", event: "events" };
function NativeTriggers({ native }) {
  if (!native.length) {
    return /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.nativeNone"), " ", /* @__PURE__ */ createElement5("a", { href: "/triggers", className: "underline" }, t("workflows.nativeOpen")));
  }
  return /* @__PURE__ */ createElement5("div", { className: "space-y-1" }, /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground" }, t("workflows.nativeStartedBy")), /* @__PURE__ */ createElement5("ul", { className: "space-y-0.5" }, native.map((item) => /* @__PURE__ */ createElement5("li", { key: item.trigger_id, className: "flex items-center gap-1.5 text-[11px]" }, /* @__PURE__ */ createElement5("a", { href: `/triggers?tab=${NATIVE_TAB[item.source] ?? "routines"}`, className: "min-w-0 flex-1 truncate font-medium hover:underline" }, item.name), /* @__PURE__ */ createElement5("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, item.source), !item.enabled && /* @__PURE__ */ createElement5("span", { className: "text-[10px] text-muted-foreground" }, t("workflows.nativeDisabled"))))));
}
function copyText(value) {
  void navigator.clipboard?.writeText(value);
  toast2.success(t("workflows.copied"));
}
function FacadeTriggerState({ trigger }) {
  const [secret, setSecret] = useState5(null);
  useEffect4(() => {
    setSecret(null);
  }, [trigger?.trigger_id]);
  if (!trigger) return /* @__PURE__ */ createElement5("p", { className: "rounded-md border border-dashed border-border px-2 py-1.5 text-[10.5px] text-muted-foreground" }, t("workflows.triggerNotArmed"));
  const rotate = async () => {
    const response = await fetch(`/api/ui/triggers/${encodeURIComponent(trigger.trigger_id)}/secret`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    const value = await response.json().catch(() => ({}));
    if (!response.ok || typeof value.secret !== "string") {
      toast2.error(t("workflows.secretError"));
      return;
    }
    setSecret(value.secret);
  };
  return /* @__PURE__ */ createElement5("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement5("div", { className: "flex items-center gap-1.5 text-[11px]" }, /* @__PURE__ */ createElement5("a", { href: `/triggers?tab=${NATIVE_TAB[trigger.source] ?? "routines"}`, className: "min-w-0 flex-1 truncate font-medium hover:underline" }, trigger.name), /* @__PURE__ */ createElement5("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, trigger.source), !trigger.enabled && /* @__PURE__ */ createElement5("span", { className: "text-[10px] text-muted-foreground" }, t("workflows.nativeDisabled"))), trigger.url && /* @__PURE__ */ createElement5("div", { className: "flex items-center gap-1" }, /* @__PURE__ */ createElement5("code", { className: "min-w-0 flex-1 truncate rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px]" }, trigger.url), /* @__PURE__ */ createElement5(Button2, { variant: "ghost", size: "sm", className: "h-7 px-2", title: t("workflows.copied"), onClick: () => copyText(new URL(trigger.url, window.location.origin).href) }, /* @__PURE__ */ createElement5(Copy, { className: "size-3.5" })), trigger.has_secret && /* @__PURE__ */ createElement5(Button2, { variant: "ghost", size: "sm", className: "h-7 px-2", title: t("workflows.regenerateSecret"), onClick: () => void rotate() }, /* @__PURE__ */ createElement5(RefreshCw, { className: "size-3.5" }))), secret && /* @__PURE__ */ createElement5("div", { className: "space-y-1 rounded-md bg-[hsl(var(--warning)/0.12)] p-2" }, /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground" }, t("workflows.secretShownOnce")), /* @__PURE__ */ createElement5("div", { className: "flex items-center gap-1" }, /* @__PURE__ */ createElement5("code", { className: "min-w-0 flex-1 truncate rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px]" }, secret), /* @__PURE__ */ createElement5(Button2, { variant: "ghost", size: "sm", className: "h-7 px-2", onClick: () => copyText(secret) }, /* @__PURE__ */ createElement5(Copy, { className: "size-3.5" })))), trigger.url && /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.webhookHint")), /* @__PURE__ */ createElement5("dl", { className: "grid grid-cols-2 gap-1 text-[11px]" }, trigger.source === "schedule" && /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5("dt", { className: "text-muted-foreground" }, t("workflows.nextRun")), /* @__PURE__ */ createElement5("dd", { className: "tabular-nums" }, trigger.next_run_at ? formatRelative(trigger.next_run_at) : "—")), /* @__PURE__ */ createElement5("dt", { className: "text-muted-foreground" }, t("workflows.lastRun")), /* @__PURE__ */ createElement5("dd", { className: "tabular-nums" }, trigger.last_run_at ? formatRelative(trigger.last_run_at) : "—")), /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.triggerNativeHint")));
}
function TriggerState({ workflow, node }) {
  const [trigger, setTrigger] = useState5(null);
  const [native, setNative] = useState5([]);
  const load = useCallback2(async () => {
    try {
      const response = await fetch(`/api/ui/workflows/${workflow.id}/triggers`, { cache: "no-store" });
      if (!response.ok) return;
      const value = await response.json();
      const own = value.triggers?.find((item) => item.node_id === node.id) ?? null;
      setTrigger(own);
      setNative((value.native ?? []).filter((item) => item.node_id === node.id && item.trigger_id !== own?.trigger_id));
    } catch {
    }
  }, [node.id, workflow.id]);
  useEffect4(() => {
    void load();
  }, [load, workflow.published_version, workflow.enabled]);
  return /* @__PURE__ */ createElement5("div", { className: "space-y-2" }, FACADE_TYPES.includes(node.type) && /* @__PURE__ */ createElement5(FacadeTriggerState, { trigger }), NATIVE_ENTRY_TYPES.includes(node.type) && /* @__PURE__ */ createElement5(NativeTriggers, { native }));
}
function EdgeRow({ edge, definition, direction, onChange, onFocus }) {
  const other = definition.nodes.find((node) => node.id === (direction === "in" ? edge.from : edge.to));
  return /* @__PURE__ */ createElement5("div", { className: "rounded-md border border-border/70 bg-background/40 px-2 py-1.5" }, /* @__PURE__ */ createElement5("div", { className: "flex items-center gap-1.5 text-[11px]" }, direction === "out" && /* @__PURE__ */ createElement5("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, edge.fromPort), /* @__PURE__ */ createElement5(ArrowRight, { className: "size-3 text-muted-foreground" }), /* @__PURE__ */ createElement5("button", { type: "button", className: "min-w-0 flex-1 truncate text-left font-medium hover:underline", onClick: () => onFocus(other?.id ?? "") }, other?.label || other?.id || "?"), direction === "in" && /* @__PURE__ */ createElement5("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, edge.fromPort), /* @__PURE__ */ createElement5("button", { type: "button", className: "text-muted-foreground hover:text-destructive", onClick: () => onChange(removeEdges(definition, [edge.id])), title: t("workflows.removeEdge") }, /* @__PURE__ */ createElement5(Trash2, { className: "size-3" }))), /* @__PURE__ */ createElement5(Input3, { value: edge.condition ?? "", placeholder: t("workflows.conditionPlaceholder"), onChange: (event) => onChange(updateEdge(definition, edge.id, { condition: event.target.value || null })), className: "mt-1 h-6 font-mono text-[10px]" }));
}
function NodeSettings({ workflow, definition, node, nodeTypes, onChange, onBack, onFocusNode }) {
  const pres = presentationFor(node.type);
  const Icon = pres.icon;
  const tone = CATEGORY_TONE[pres.category];
  const spec = nodeTypes.find((item) => item.type === node.type);
  const ports = outPortsFor(node, spec);
  const incoming = definition.edges.filter((edge) => edge.to === node.id);
  const outgoing = definition.edges.filter((edge) => edge.from === node.id);
  const setConfig = useCallback2((config) => onChange(updateNode(definition, node.id, { config })), [definition, node.id, onChange]);
  const setField = useCallback2((key, value) => {
    const config = { ...node.config };
    if (value === void 0 || value === "") delete config[key];
    else config[key] = value;
    setConfig(config);
  }, [node.config, setConfig]);
  const isAgent = node.type === "agent" || node.type === "skill";
  const isTrigger = node.type.startsWith("trigger.");
  return /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5("header", { className: "flex items-center gap-2 px-3 py-2" }, /* @__PURE__ */ createElement5(Button2, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0", onClick: onBack, title: t("workflows.add") }, /* @__PURE__ */ createElement5(ChevronLeft, { className: "size-4" })), /* @__PURE__ */ createElement5("span", { className: "flex size-6 items-center justify-center rounded-md", style: { background: `color-mix(in srgb, ${tone} 18%, transparent)` } }, /* @__PURE__ */ createElement5(Icon, { className: "size-3.5", style: { color: tone } })), /* @__PURE__ */ createElement5("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement5("div", { className: "truncate text-[12.5px] font-semibold" }, nodeTypeLabel(node.type)), /* @__PURE__ */ createElement5("div", { className: "truncate font-mono text-[10px] text-muted-foreground" }, node.id)), /* @__PURE__ */ createElement5(Button2, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0 text-muted-foreground hover:text-destructive", onClick: () => onChange({ ...definition, nodes: definition.nodes.filter((item) => item.id !== node.id), edges: definition.edges.filter((edge) => edge.from !== node.id && edge.to !== node.id) }), title: t("workflows.deleteNode") }, /* @__PURE__ */ createElement5(Trash2, { className: "size-3.5" }))), /* @__PURE__ */ createElement5("div", { className: "min-h-0 flex-1 space-y-4 overflow-auto px-3 py-3" }, /* @__PURE__ */ createElement5(Field2, { label: t("workflows.label") }, /* @__PURE__ */ createElement5(Input3, { value: node.label ?? "", onChange: (event) => onChange(updateNode(definition, node.id, { label: event.target.value })), className: INPUT2 })), isAgent && /* @__PURE__ */ createElement5(AgentIdentity, { config: node.config, onChange: setConfig }), node.type === "kanban.pipeline" && /* @__PURE__ */ createElement5(PipelineBlockSettings, { workflow, node, onChange: setConfig }), pres.fields.length > 0 && /* @__PURE__ */ createElement5("div", { className: "space-y-3" }, isAgent && /* @__PURE__ */ createElement5("h4", { className: "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.execution")), pres.fields.map((field) => /* @__PURE__ */ createElement5(Field2, { key: field.key, label: fieldLabel(field.key), hint: FIELD_HINTS[field.key] ? t(FIELD_HINTS[field.key]) : void 0 }, /* @__PURE__ */ createElement5(FieldInput, { spec: field, value: node.config[field.key], onChange: (value) => setField(field.key, value) })))), isTrigger && /* @__PURE__ */ createElement5("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement5("h4", { className: "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.triggerState")), /* @__PURE__ */ createElement5(TriggerState, { workflow, node })), /* @__PURE__ */ createElement5("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement5("h4", { className: "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.connections")), incoming.length === 0 && outgoing.length === 0 && /* @__PURE__ */ createElement5("p", { className: "text-[10.5px] text-muted-foreground/70" }, t("workflows.noConnections")), incoming.length > 0 && /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground" }, t("workflows.incoming")), incoming.map((edge) => /* @__PURE__ */ createElement5(EdgeRow, { key: edge.id, edge, definition, direction: "in", onChange, onFocus: onFocusNode })), outgoing.length > 0 && /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground" }, t("workflows.outgoing")), outgoing.map((edge) => /* @__PURE__ */ createElement5(EdgeRow, { key: edge.id, edge, definition, direction: "out", onChange, onFocus: onFocusNode })), ports.length > 0 && /* @__PURE__ */ createElement5("p", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.ports"), ": ", /* @__PURE__ */ createElement5("span", null, ports.join(" · "))))));
}

// src/builder.tsx
async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
function useWorkflow(slug) {
  const [workflow, setWorkflow] = useState6(null);
  const [nodeTypes, setNodeTypes] = useState6([]);
  const [status, setStatus] = useState6("loading");
  useEffect5(() => {
    if (!slug) {
      setWorkflow(null);
      setStatus("missing");
      return;
    }
    let cancelled = false;
    void (async () => {
      setStatus("loading");
      try {
        const [wfRes, typesRes] = await Promise.all([
          fetch(`/api/ui/workflows/${encodeURIComponent(slug)}`, { cache: "no-store" }),
          fetch("/api/ui/workflows/node-types", { cache: "no-store" })
        ]);
        const body = await readJson(wfRes);
        const registry = await readJson(typesRes);
        if (cancelled) return;
        const found = body.workflow && typeof body.workflow === "object" ? body.workflow : null;
        setWorkflow(found);
        setNodeTypes(Array.isArray(registry.nodeTypes) ? registry.nodeTypes : []);
        setStatus(wfRes.status === 404 ? "missing" : !wfRes.ok || !found ? "error" : "ready");
      } catch {
        if (!cancelled) {
          setWorkflow(null);
          setStatus("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);
  return { workflow, nodeTypes, setWorkflow, status };
}
function SaveIndicator({ state, error }) {
  if (state === "idle") return null;
  const map = {
    dirty: { icon: /* @__PURE__ */ createElement6("span", { className: "size-1.5 rounded-full bg-[hsl(var(--warning))]" }), label: t("workflows.save.dirty"), className: "text-muted-foreground" },
    saving: { icon: /* @__PURE__ */ createElement6(LoaderCircle, { className: "size-3 animate-spin" }), label: t("workflows.save.saving"), className: "text-muted-foreground" },
    saved: { icon: /* @__PURE__ */ createElement6(Check, { className: "size-3" }), label: t("workflows.save.saved"), className: "text-[hsl(var(--success))]" },
    error: { icon: /* @__PURE__ */ createElement6(CircleAlert, { className: "size-3" }), label: t("workflows.save.error"), className: "text-destructive" }
  };
  const item = map[state];
  return /* @__PURE__ */ createElement6("span", { className: cn6("inline-flex items-center gap-1 text-[10.5px]", item.className), title: state === "error" ? error ?? void 0 : void 0 }, item.icon, item.label);
}
function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}
function EdgeSettings({ definition, edgeId, onChange, onBack }) {
  const edge = definition.edges.find((item) => item.id === edgeId);
  if (!edge) return null;
  const from = definition.nodes.find((node) => node.id === edge.from);
  const to = definition.nodes.find((node) => node.id === edge.to);
  return /* @__PURE__ */ createElement6("div", { className: "space-y-3 px-3 py-3" }, /* @__PURE__ */ createElement6("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0", onClick: onBack }, /* @__PURE__ */ createElement6(ArrowLeft, { className: "size-4" })), /* @__PURE__ */ createElement6("div", { className: "min-w-0 flex-1 text-[12.5px] font-semibold" }, t("workflows.edge")), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0 text-muted-foreground hover:text-destructive", onClick: () => {
    onChange(removeEdges(definition, [edge.id]));
    onBack();
  } }, /* @__PURE__ */ createElement6(Trash2, { className: "size-3.5" }))), /* @__PURE__ */ createElement6("div", { className: "rounded-md border border-border/70 bg-background/40 px-2 py-1.5 text-[11px]" }, /* @__PURE__ */ createElement6("span", { className: "font-medium" }, from?.label || from?.id), /* @__PURE__ */ createElement6("span", { className: "mx-1 rounded bg-muted px-1 text-[10px] text-muted-foreground" }, edge.fromPort), "→ ", /* @__PURE__ */ createElement6("span", { className: "font-medium" }, to?.label || to?.id)), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-[11px] font-medium text-muted-foreground" }, t("workflows.condition")), /* @__PURE__ */ createElement6(Input4, { value: edge.condition ?? "", placeholder: t("workflows.conditionPlaceholder"), onChange: (event) => onChange(updateEdge(definition, edge.id, { condition: event.target.value || null })), className: "h-8 font-mono text-xs" }), /* @__PURE__ */ createElement6("p", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.conditionHint"))), /* @__PURE__ */ createElement6("div", { className: "flex items-center justify-between rounded-md border border-border/70 px-2 py-1.5" }, /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("div", { className: "text-[11px] font-medium" }, t("workflows.loopEdge")), /* @__PURE__ */ createElement6("div", { className: "text-[10px] text-muted-foreground/70" }, t("workflows.loopHint"))), /* @__PURE__ */ createElement6(Switch2, { checked: !!edge.loop, onCheckedChange: (loop) => onChange(updateEdge(definition, edge.id, { loop, maxIterations: loop ? edge.maxIterations ?? 3 : void 0 })) })), edge.loop && /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-[11px] font-medium text-muted-foreground" }, t("workflows.maxIterations")), /* @__PURE__ */ createElement6(Input4, { type: "number", min: 1, max: MAX_LOOP_ITERATIONS, value: edge.maxIterations ?? 3, onChange: (event) => onChange(updateEdge(definition, edge.id, { maxIterations: Math.min(MAX_LOOP_ITERATIONS, Math.max(1, Number(event.target.value) || 1)) })), className: "h-8 text-xs" })));
}
var VARIABLE_TYPES = ["string", "number", "boolean", "json"];
function parseDefault(type, raw) {
  if (raw === "") return void 0;
  if (type === "number") return Number(raw);
  if (type === "boolean") return raw === "true";
  if (type === "json") {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}
function VariablesDialog({ open, definition, onChange, onClose }) {
  const variables = definition.variables;
  const set = (next) => onChange({ ...definition, variables: next });
  return /* @__PURE__ */ createElement6(Dialog, { open, onOpenChange: (next) => {
    if (!next) onClose();
  } }, /* @__PURE__ */ createElement6(DialogContent, { className: "sm:max-w-lg" }, /* @__PURE__ */ createElement6(PackageScope, null, /* @__PURE__ */ createElement6(DialogHeader, null, /* @__PURE__ */ createElement6(DialogTitle, null, t("workflows.variables"))), /* @__PURE__ */ createElement6("p", { className: "text-xs text-muted-foreground" }, t("workflows.variablesHint")), /* @__PURE__ */ createElement6("div", { className: "space-y-2" }, variables.length === 0 && /* @__PURE__ */ createElement6("p", { className: "rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground" }, t("workflows.noVariables")), variables.map((variable, index) => /* @__PURE__ */ createElement6("div", { key: index, className: "grid grid-cols-[1fr_92px_1fr_28px] items-center gap-2" }, /* @__PURE__ */ createElement6(Input4, { value: variable.name, placeholder: t("workflows.builder.variableName"), className: "h-8 font-mono text-xs", onChange: (event) => set(variables.map((item, i) => i === index ? { ...item, name: event.target.value } : item)) }), /* @__PURE__ */ createElement6("select", { className: "h-8 rounded-md border border-input bg-field-page px-2 text-xs [@media_(pointer:coarse)]:text-[16px]", value: variable.type, onChange: (event) => set(variables.map((item, i) => i === index ? { ...item, type: event.target.value } : item)) }, VARIABLE_TYPES.map((type) => /* @__PURE__ */ createElement6("option", { key: type, value: type }, type))), /* @__PURE__ */ createElement6(Input4, { value: variable.default === void 0 ? "" : typeof variable.default === "string" ? variable.default : JSON.stringify(variable.default), placeholder: t("workflows.fields.default"), className: "h-8 font-mono text-xs", onChange: (event) => set(variables.map((item, i) => i === index ? { ...item, default: parseDefault(item.type, event.target.value) } : item)) }), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-7 w-7 p-0 text-muted-foreground hover:text-destructive", onClick: () => set(variables.filter((_, i) => i !== index)) }, /* @__PURE__ */ createElement6(X, { className: "size-3.5" }))))), /* @__PURE__ */ createElement6(DialogFooter, { className: "sm:justify-between" }, /* @__PURE__ */ createElement6(Button3, { variant: "outline", size: "sm", onClick: () => set([...variables, { name: `var${variables.length + 1}`, type: "string" }]) }, t("workflows.addVariable")), /* @__PURE__ */ createElement6(Button3, { size: "sm", onClick: onClose }, t("common.close"))))));
}
function SettingsDialog({ open, workflow, definition, onChange, onWorkflow, onClose, onDelete }) {
  const labelOf = useAgentLabels2();
  const builtInBrowser = useBuiltInBrowser2();
  const [name, setName] = useState6(workflow.name);
  const [description, setDescription] = useState6(workflow.description ?? "");
  const [agent, setAgent] = useState6(workflow.agent_name ?? "");
  const [agents, setAgents] = useState6([]);
  useEffect5(() => {
    if (open) {
      setName(workflow.name);
      setDescription(workflow.description ?? "");
      setAgent(workflow.agent_name ?? "");
    }
  }, [open, workflow.agent_name, workflow.description, workflow.name]);
  useEffect5(() => {
    if (!open) return;
    void sharedGet("/api/ui/agents").then(readJson).then((value) => {
      setAgents(Array.isArray(value.agents) ? value.agents.filter((item) => typeof item.name === "string") : []);
    }).catch(() => setAgents([]));
  }, [open]);
  const settings = definition.settings;
  const setSetting = (key, value) => {
    const next = { ...settings };
    if (value === void 0 || value === "") delete next[key];
    else next[key] = value;
    onChange({ ...definition, settings: next });
  };
  const save = async () => {
    const trimmed = name.trim();
    const agentChanged = agent !== "" && agent !== (workflow.agent_name ?? "");
    if (trimmed !== workflow.name || (description || null) !== workflow.description || agentChanged) {
      const response = await fetch(`/api/ui/workflows/${workflow.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: trimmed || workflow.name, description, ...agentChanged ? { agent_name: agent } : {} }) });
      const value = await readJson(response);
      if (response.ok && value.workflow) onWorkflow({ ...workflow, ...value.workflow });
      else {
        toast3.error(apiErrorMessage(value, t(agentChanged ? "workflows.agentSaveError" : "workflows.save.error")));
        return;
      }
    }
    onClose();
  };
  return /* @__PURE__ */ createElement6(Dialog, { open, onOpenChange: (next) => {
    if (!next) onClose();
  } }, /* @__PURE__ */ createElement6(DialogContent, { className: "sm:max-w-lg" }, /* @__PURE__ */ createElement6(PackageScope, null, /* @__PURE__ */ createElement6(DialogHeader, null, /* @__PURE__ */ createElement6(DialogTitle, null, t("workflows.settings"))), /* @__PURE__ */ createElement6("div", { className: "space-y-3" }, /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.name")), /* @__PURE__ */ createElement6(Input4, { value: name, onChange: (event) => setName(event.target.value), className: "h-8 text-xs" })), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.fields.description")), /* @__PURE__ */ createElement6(Textarea3, { value: description, onChange: (event) => setDescription(event.target.value), className: "min-h-[64px] text-xs" })), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.agent")), /* @__PURE__ */ createElement6("select", { className: cn6("h-8 w-full rounded-md border border-input bg-field-page px-2 text-xs [@media_(pointer:coarse)]:text-[16px]", !agent && "border-destructive"), value: agent, onChange: (event) => setAgent(event.target.value) }, !agent && /* @__PURE__ */ createElement6("option", { value: "" }, t("workflows.noAgent")), agents.map((item) => /* @__PURE__ */ createElement6("option", { key: item.name, value: item.name }, labelOf(item.name)))), /* @__PURE__ */ createElement6("p", { className: "text-[10.5px] text-muted-foreground/80" }, t("workflows.agentHint"))), /* @__PURE__ */ createElement6("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.settingsKeys.maxParallel")), /* @__PURE__ */ createElement6(Input4, { type: "number", min: 1, value: settings.maxParallel ?? 3, onChange: (event) => setSetting("maxParallel", Math.max(1, Number(event.target.value) || 1)), className: "h-8 text-xs" })), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.settingsKeys.onError")), /* @__PURE__ */ createElement6("select", { className: "h-8 w-full rounded-md border border-input bg-field-page px-2 text-xs [@media_(pointer:coarse)]:text-[16px]", value: settings.onError ?? "fail", onChange: (event) => setSetting("onError", event.target.value) }, /* @__PURE__ */ createElement6("option", { value: "fail" }, t("workflows.builder.onError.fail")), /* @__PURE__ */ createElement6("option", { value: "continue" }, t("workflows.builder.onError.continue")))), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.settingsKeys.overlap")), /* @__PURE__ */ createElement6("select", { className: "h-8 w-full rounded-md border border-input bg-field-page px-2 text-xs [@media_(pointer:coarse)]:text-[16px]", value: settings.overlap ?? "skip", onChange: (event) => setSetting("overlap", event.target.value) }, /* @__PURE__ */ createElement6("option", { value: "skip" }, t("workflows.builder.overlap.skip")), /* @__PURE__ */ createElement6("option", { value: "queue" }, t("workflows.builder.overlap.queue")), /* @__PURE__ */ createElement6("option", { value: "parallel" }, t("workflows.builder.overlap.parallel")))), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.settingsKeys.timeoutMs")), /* @__PURE__ */ createElement6(Input4, { type: "number", min: 0, value: settings.timeoutMs ?? "", onChange: (event) => setSetting("timeoutMs", event.target.value === "" ? void 0 : Number(event.target.value)), className: "h-8 text-xs" })), /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("workflows.settingsKeys.maxCostUsd")), /* @__PURE__ */ createElement6(Input4, { type: "number", min: 0, step: "0.01", value: settings.maxCostUsd ?? "", onChange: (event) => setSetting("maxCostUsd", event.target.value === "" ? void 0 : Number(event.target.value)), className: "h-8 text-xs" }))), builtInBrowser && /* @__PURE__ */ createElement6("div", { className: "space-y-1" }, /* @__PURE__ */ createElement6(Label3, { className: "text-xs" }, t("browserPanel.native.profile")), /* @__PURE__ */ createElement6(BrowserProfileSelect2, { value: settings.browserProfileId, onChange: (value) => setSetting("browserProfileId", value) })), /* @__PURE__ */ createElement6("p", { className: "text-[10.5px] text-muted-foreground/80" }, t("workflows.settingsHint"))), /* @__PURE__ */ createElement6(DialogFooter, { className: "sm:justify-between" }, /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "text-destructive hover:text-destructive", onClick: onDelete }, /* @__PURE__ */ createElement6(Trash2, { className: "mr-1 size-3.5" }), t("workflows.deleteWorkflow")), /* @__PURE__ */ createElement6("div", { className: "flex gap-2" }, /* @__PURE__ */ createElement6(Button3, { variant: "outline", size: "sm", onClick: onClose }, t("common.cancel")), /* @__PURE__ */ createElement6(Button3, { size: "sm", onClick: () => void save() }, t("common.save")))))));
}
function RunsSheet({ open, workflow, slug, onClose, onRun }) {
  const [runs, setRuns] = useState6([]);
  const [loading, setLoading] = useState6(false);
  useEffect5(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void fetch(`/api/ui/workflows/${workflow.id}/runs`, { cache: "no-store" }).then(readJson).then((value) => {
      if (!cancelled) setRuns(Array.isArray(value.runs) ? value.runs : []);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, workflow.id]);
  return /* @__PURE__ */ createElement6(Sheet, { open, onOpenChange: (next) => {
    if (!next) onClose();
  } }, /* @__PURE__ */ createElement6(SheetContent, { className: "flex flex-col gap-0 p-0", style: { width: 420, maxWidth: "100vw" } }, /* @__PURE__ */ createElement6(PackageScope, null, /* @__PURE__ */ createElement6(SheetHeader, { className: "px-4 py-3" }, /* @__PURE__ */ createElement6("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ createElement6(SheetTitle, { className: "text-sm" }, t("workflows.runs")), /* @__PURE__ */ createElement6(Button3, { size: "sm", disabled: !workflow.published_version || !workflow.agent_name, title: !workflow.agent_name ? t("workflows.runNeedsAgent") : !workflow.published_version ? t("workflows.runNeedsPublish") : void 0, onClick: onRun }, /* @__PURE__ */ createElement6(Play, { className: "mr-1 size-3.5" }), workflow.published_version ? t("workflows.runVersion", { n: workflow.published_version }) : t("workflows.neverPublished")))), /* @__PURE__ */ createElement6("div", { className: "min-h-0 flex-1 overflow-auto p-3" }, loading && runs.length === 0 && /* @__PURE__ */ createElement6("p", { className: "p-4 text-center text-xs text-muted-foreground" }, t("common.loading")), !loading && runs.length === 0 && /* @__PURE__ */ createElement6("p", { className: "rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground" }, t("workflows.noRuns")), /* @__PURE__ */ createElement6("ul", { className: "space-y-1.5" }, runs.map((run) => {
    const trigger = safeJson(run.trigger);
    return /* @__PURE__ */ createElement6("li", { key: run.id }, /* @__PURE__ */ createElement6(Link, { href: `/workflows/${slug}/runs/${run.id}`, className: "block rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-primary/50" }, /* @__PURE__ */ createElement6("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement6(RunStatusBadge, { status: run.status }), /* @__PURE__ */ createElement6("span", { className: "text-[10px] tabular-nums text-muted-foreground" }, "v", run.version), trigger?.kind && /* @__PURE__ */ createElement6("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, trigger.kind), /* @__PURE__ */ createElement6("span", { className: "ml-auto text-[10.5px] text-muted-foreground" }, formatRelative(run.started_at))), /* @__PURE__ */ createElement6("div", { className: "mt-1 flex gap-3 text-[10px] tabular-nums text-muted-foreground" }, /* @__PURE__ */ createElement6("span", null, formatDuration(runDuration(run))), /* @__PURE__ */ createElement6("span", null, t("workflows.builder.tokens", { n: formatTokens((run.tokens_in ?? 0) + (run.tokens_out ?? 0)) })), run.cost_usd ? /* @__PURE__ */ createElement6("span", null, "$", run.cost_usd.toFixed(3)) : null, run.error && /* @__PURE__ */ createElement6("span", { className: "truncate text-destructive" }, run.error))));
  }))))));
}
function WorkflowBuilder({ slug }) {
  const router = useRouter();
  const { workflow, nodeTypes, setWorkflow, status } = useWorkflow(slug);
  const [definition, setDefinition] = useState6(null);
  const [selection, setSelection] = useState6(null);
  const [saveState, setSaveState] = useState6("idle");
  const [saveError, setSaveError] = useState6(null);
  const [fitKey, setFitKey] = useState6(0);
  const [rightOpen, setRightOpen] = useState6(true);
  const [dialog, setDialog] = useState6(null);
  const [runsOpen, setRunsOpen] = useState6(false);
  const [busy, setBusy] = useState6(null);
  const [issues, setIssues] = useState6(null);
  const history = useRef4([]);
  const future = useRef4([]);
  const loaded = useRef4(false);
  const dirty = useRef4(false);
  const lastError = useRef4(null);
  const latest = useRef4(null);
  latest.current = definition;
  useEffect5(() => {
    if (!workflow || loaded.current) return;
    const parsed = parseDefinition(workflow.draft);
    setDefinition(parsed);
    const asked = nodeOfSearch(window.location.search);
    if (asked && parsed.nodes.some((node) => node.id === asked)) setSelection({ kind: "node", id: asked });
    loaded.current = true;
    setFitKey((key) => key + 1);
  }, [workflow]);
  const update = useCallback3((next) => {
    const previous = latest.current;
    if (!previous || sameJson(previous, next)) return;
    history.current.push(previous);
    if (history.current.length > 100) history.current.shift();
    future.current = [];
    dirty.current = true;
    setDefinition(next);
    setSaveState("dirty");
    setIssues(null);
  }, []);
  const saveNow = useCallback3(async () => {
    const current = latest.current;
    if (!workflow || !current || !dirty.current) return true;
    setSaveState("saving");
    try {
      const response = await fetch(`/api/ui/workflows/${workflow.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ draft: current }) });
      const value = await readJson(response);
      if (!response.ok) throw new Error(apiErrorMessage(value, t("workflows.save.error")));
      dirty.current = false;
      setSaveState("saved");
      setSaveError(null);
      lastError.current = null;
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : t("workflows.save.error");
      setSaveState("error");
      setSaveError(message);
      if (lastError.current !== message) toast3.error(message);
      lastError.current = message;
      return false;
    }
  }, [workflow]);
  useEffect5(() => {
    if (!definition || !dirty.current) return;
    const timer = setTimeout(() => {
      void saveNow();
    }, 600);
    return () => clearTimeout(timer);
  }, [definition, saveNow]);
  const undo = useCallback3(() => {
    const current = latest.current;
    const previous = history.current.pop();
    if (!current || !previous) return;
    future.current.push(current);
    dirty.current = true;
    setDefinition(previous);
    setSaveState("dirty");
  }, []);
  const redo = useCallback3(() => {
    const current = latest.current;
    const next = future.current.pop();
    if (!current || !next) return;
    history.current.push(current);
    dirty.current = true;
    setDefinition(next);
    setSaveState("dirty");
  }, []);
  useEffect5(() => {
    const onKey = (event) => {
      if (isTypingTarget(event.target)) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [redo, undo]);
  const addNode = useCallback3((type, position) => {
    const current = latest.current;
    if (!current) return;
    const id = newNodeId(type, current);
    const anchor = current.nodes.find((node) => selection?.kind === "node" && node.id === selection.id) ?? current.nodes[current.nodes.length - 1];
    const spot = position ?? { x: (anchor?.position?.x ?? 40) + 320, y: anchor?.position?.y ?? 160 };
    update({ ...current, nodes: [...current.nodes, { id, type, label: defaultLabel(type), position: spot, config: defaultConfig(type) }] });
    setSelection({ kind: "node", id });
  }, [selection, update]);
  const publish = useCallback3(async () => {
    if (!workflow) return;
    setBusy("publish");
    try {
      if (!await saveNow()) return;
      const response = await fetch(`/api/ui/workflows/${workflow.id}/publish`, { method: "POST" });
      const value = await readJson(response);
      if (!response.ok) {
        setIssues(Array.isArray(value.issues) ? value.issues : null);
        toast3.error(apiErrorMessage(value, t("workflows.publishError")));
        return;
      }
      setIssues(null);
      const version = typeof value.version === "number" ? value.version : (workflow.published_version ?? 0) + 1;
      setWorkflow({ ...workflow, published_version: version });
      toast3.success(t("workflows.published", { n: version }));
    } finally {
      setBusy(null);
    }
  }, [saveNow, setWorkflow, workflow]);
  const run = useCallback3(async (draft) => {
    if (!workflow) return;
    setBusy("run");
    try {
      if (draft && !await saveNow()) return;
      const response = await fetch(`/api/ui/workflows/${workflow.id}/run`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ draft }) });
      const value = await readJson(response);
      const created = value.run;
      if (!response.ok || !created?.id) {
        setIssues(Array.isArray(value.issues) ? value.issues : null);
        toast3.error(apiErrorMessage(value, t("workflows.runError")));
        return;
      }
      setIssues(null);
      router.push(`/workflows/${encodeURIComponent(slug)}/runs/${created.id}`);
    } finally {
      setBusy(null);
    }
  }, [router, saveNow, slug, workflow]);
  const setEnabled = useCallback3(async (enabled) => {
    if (!workflow) return;
    setWorkflow({ ...workflow, enabled: enabled ? 1 : 0 });
    const response = await fetch(`/api/ui/workflows/${workflow.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ enabled }) });
    if (!response.ok) {
      setWorkflow({ ...workflow });
      toast3.error(t("workflows.save.error"));
    }
  }, [setWorkflow, workflow]);
  const remove = useCallback3(async () => {
    if (!workflow) return;
    const response = await fetch(`/api/ui/workflows/${workflow.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast3.error(t("workflows.deleteError"));
      return;
    }
    router.push("/workflows");
  }, [router, workflow]);
  const onSelect = useCallback3((next) => setSelection((current) => sameJson(current, next) ? current : next), []);
  const clearSelection = useCallback3(() => setSelection(null), []);
  const focusNode = useCallback3((id) => {
    if (id) setSelection({ kind: "node", id });
  }, []);
  const tidy = useCallback3(() => {
    const current = latest.current;
    if (current) {
      update(tidyDefinition(current));
      setFitKey((key) => key + 1);
    }
  }, [update]);
  const selectedNode = useMemo5(() => selection?.kind === "node" ? definition?.nodes.find((node) => node.id === selection.id) ?? null : null, [definition, selection]);
  const issueByNode = useMemo5(() => {
    if (!issues) return void 0;
    const map = {};
    for (const issue of issues) if (issue.nodeId) map[issue.nodeId] = map[issue.nodeId] ? `${map[issue.nodeId]} · ${issue.message}` : issue.message;
    return map;
  }, [issues]);
  if (status === "loading" || workflow && !definition) return /* @__PURE__ */ createElement6("div", { className: "p-6 text-sm text-muted-foreground" }, t("common.loading"));
  if (status !== "ready" || !workflow || !definition) {
    return /* @__PURE__ */ createElement6("div", { className: "p-6 text-sm text-muted-foreground" }, /* @__PURE__ */ createElement6("p", null, t("workflows.notFound")), /* @__PURE__ */ createElement6(Link, { href: "/workflows", className: "mt-3 inline-block text-primary underline" }, t("workflows.backToList")));
  }
  return /* @__PURE__ */ createElement6("main", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement6("header", { className: "flex h-12 shrink-0 items-center gap-2 bg-card px-3" }, /* @__PURE__ */ createElement6(Link, { href: "/workflows", className: "inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground" }, /* @__PURE__ */ createElement6(ArrowLeft, { className: "size-3.5" }), t("workflows.title")), /* @__PURE__ */ createElement6("span", { className: "text-muted-foreground/40" }, "/"), /* @__PURE__ */ createElement6("h1", { className: "max-w-[28ch] truncate text-[13px] font-semibold" }, workflow.name), /* @__PURE__ */ createElement6(Badge, { variant: "outline", className: "h-5 text-[10px] font-medium tabular-nums text-muted-foreground" }, workflow.published_version ? `v${workflow.published_version}` : t("workflows.draftOnly")), /* @__PURE__ */ createElement6("button", { type: "button", onClick: () => setDialog("settings"), title: t("workflows.agentHint"), className: cn6("inline-flex h-5 max-w-[22ch] items-center gap-1 rounded-md px-1.5 text-[11px] hover:bg-muted", workflow.agent_name ? "text-muted-foreground" : "text-destructive") }, /* @__PURE__ */ createElement6(Bot, { className: "size-3 shrink-0" }), /* @__PURE__ */ createElement6("span", { className: "truncate" }, workflow.agent_name ?? t("workflows.noAgent"))), /* @__PURE__ */ createElement6(SaveIndicator, { state: saveState, error: saveError }), /* @__PURE__ */ createElement6("div", { className: "ml-auto flex items-center gap-0.5" }, /* @__PURE__ */ createElement6("label", { className: "mr-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement6(Switch2, { checked: workflow.enabled === 1, onCheckedChange: (next) => void setEnabled(next), className: "scale-90" }), t("workflows.enabled")), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8 w-8 p-0", onClick: undo, title: t("workflows.builder.undo") }, /* @__PURE__ */ createElement6(Undo2, { className: "size-4" })), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8 w-8 p-0", onClick: redo, title: t("workflows.builder.redo") }, /* @__PURE__ */ createElement6(Redo2, { className: "size-4" })), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8", onClick: tidy }, /* @__PURE__ */ createElement6(WandSparkles, { className: "mr-1 size-3.5" }), t("workflows.tidy")), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8", onClick: () => setDialog("variables") }, /* @__PURE__ */ createElement6(Braces, { className: "mr-1 size-3.5" }), t("workflows.variables"), definition.variables.length > 0 && /* @__PURE__ */ createElement6("span", { className: "ml-1 rounded bg-muted px-1 text-[10px] tabular-nums" }, definition.variables.length)), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8", onClick: () => setDialog("settings") }, /* @__PURE__ */ createElement6(Settings2, { className: "mr-1 size-3.5" }), t("workflows.settings")), /* @__PURE__ */ createElement6(Button3, { variant: "ghost", size: "sm", className: "h-8", onClick: () => setRunsOpen(true) }, /* @__PURE__ */ createElement6(History, { className: "mr-1 size-3.5" }), t("workflows.runs")), /* @__PURE__ */ createElement6(Button3, { variant: "secondary", size: "sm", className: "ml-2 h-8", disabled: busy !== null || !workflow.agent_name, title: !workflow.agent_name ? t("workflows.runNeedsAgent") : void 0, onClick: () => void run(true) }, /* @__PURE__ */ createElement6(Play, { className: "mr-1 size-3.5" }), t("workflows.runDraft")), /* @__PURE__ */ createElement6(Button3, { size: "sm", className: "h-8", disabled: busy !== null, onClick: () => void publish() }, busy === "publish" ? /* @__PURE__ */ createElement6(LoaderCircle, { className: "mr-1 size-3.5 animate-spin" }) : /* @__PURE__ */ createElement6(Rocket, { className: "mr-1 size-3.5" }), t("workflows.publish")), /* @__PURE__ */ createElement6(Button3, { variant: rightOpen ? "secondary" : "ghost", size: "sm", className: "ml-1 h-8 w-8 p-0", onClick: () => setRightOpen((open) => !open), title: t("workflows.buildWithAi") }, /* @__PURE__ */ createElement6(Sparkles, { className: "size-4" })))), issues && issues.length > 0 && /* @__PURE__ */ createElement6("div", { className: "shrink-0 bg-destructive/10 px-3 py-2 text-[11.5px] text-destructive" }, /* @__PURE__ */ createElement6("p", { className: "font-medium" }, t("workflows.issuesTitle"), " ", /* @__PURE__ */ createElement6("span", { className: "font-normal text-destructive/80" }, t("workflows.issuesHint"))), /* @__PURE__ */ createElement6("ul", { className: "mt-1 flex flex-wrap gap-x-4 gap-y-0.5" }, issues.map((issue, index) => /* @__PURE__ */ createElement6("li", { key: index }, issue.nodeId ? /* @__PURE__ */ createElement6("button", { type: "button", className: "underline-offset-2 hover:underline", onClick: () => focusNode(issue.nodeId) }, issue.message) : /* @__PURE__ */ createElement6("span", null, issue.message))))), /* @__PURE__ */ createElement6(WorkflowWorkspace, { open: rightOpen, chat: /* @__PURE__ */ createElement6(ArchitectChat, { workflow, current: definition, onAccept: (next) => {
    update(next);
    setFitKey((key) => key + 1);
  } }) }, /* @__PURE__ */ createElement6("aside", { className: "flex min-h-0 min-w-0 flex-col overflow-hidden bg-card" }, selectedNode ? /* @__PURE__ */ createElement6(NodeSettings, { workflow, definition, node: selectedNode, nodeTypes, onChange: update, onBack: clearSelection, onFocusNode: focusNode }) : selection?.kind === "edge" ? /* @__PURE__ */ createElement6(EdgeSettings, { definition, edgeId: selection.id, onChange: update, onBack: clearSelection }) : /* @__PURE__ */ createElement6(Fragment3, null, /* @__PURE__ */ createElement6("div", { className: "flex items-center gap-2 px-4 py-2.5" }, /* @__PURE__ */ createElement6("h2", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.add")), /* @__PURE__ */ createElement6("span", { className: "ml-auto text-[10px] tabular-nums text-muted-foreground/70" }, t("workflows.nodeCount", { n: definition.nodes.length }))), /* @__PURE__ */ createElement6(NodePalette, { nodeTypes, onAdd: addNode }))), /* @__PURE__ */ createElement6("section", { className: "min-h-0 bg-background" }, /* @__PURE__ */ createElement6(WorkflowCanvas, { definition, nodeTypes, selection, issues: issueByNode, fitKey, onChange: update, onSelect, onAddNode: addNode }))), /* @__PURE__ */ createElement6(VariablesDialog, { open: dialog === "variables", definition, onChange: update, onClose: () => setDialog(null) }), /* @__PURE__ */ createElement6(SettingsDialog, { open: dialog === "settings", workflow, definition, onChange: update, onWorkflow: setWorkflow, onClose: () => setDialog(null), onDelete: () => setDialog("delete") }), /* @__PURE__ */ createElement6(Dialog, { open: dialog === "delete", onOpenChange: (next) => {
    if (!next) setDialog(null);
  } }, /* @__PURE__ */ createElement6(DialogContent, { className: "sm:max-w-md" }, /* @__PURE__ */ createElement6(PackageScope, null, /* @__PURE__ */ createElement6(DialogHeader, null, /* @__PURE__ */ createElement6(DialogTitle, null, t("workflows.deleteWorkflow"))), /* @__PURE__ */ createElement6("p", { className: "text-sm text-muted-foreground" }, t("workflows.deleteConfirm", { name: workflow.name })), /* @__PURE__ */ createElement6(DialogFooter, null, /* @__PURE__ */ createElement6(Button3, { variant: "outline", size: "sm", onClick: () => setDialog(null) }, t("common.cancel")), /* @__PURE__ */ createElement6(Button3, { variant: "destructive", size: "sm", onClick: () => void remove() }, /* @__PURE__ */ createElement6(Trash2, { className: "mr-1 size-3.5" }), t("workflows.deleteWorkflow")))))), /* @__PURE__ */ createElement6(RunsSheet, { open: runsOpen, workflow, slug, onClose: () => setRunsOpen(false), onRun: () => {
    setRunsOpen(false);
    void run(false);
  } }));
}
export {
  WorkflowBuilder,
  useWorkflow
};
