import {
  Background,
  BackgroundVariant,
  Handle,
  Position,
  WorkflowCanvas,
  index,
  nodeTypeLabel,
  useCanvasStyles
} from "/api/ui/plugin-bundles/workflows/client-chunk-BWX45OKY.js";
import {
  formatDuration,
  formatRelative,
  formatTokens,
  parseDefinition,
  runDuration,
  safeJson,
  sameJson,
  spansByNode
} from "/api/ui/plugin-bundles/workflows/client-chunk-77GIJ4JU.js";
import {
  ArrowLeft,
  Ban,
  BookOpen,
  Bot,
  CalendarClock,
  ChevronDown,
  ExternalLink,
  GitFork,
  Layers,
  LoaderCircle,
  MessageSquare,
  Radio,
  SquareKanban,
  TriangleAlert,
  UserCheck,
  WandSparkles,
  Wrench,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/run-page.tsx
import { createElement as createElement3, Fragment, useCallback, useEffect as useEffect2, useMemo as useMemo2, useRef, useState as useState2 } from "react";
import { Badge, Link, RunStatusBadge, SegControl, sseOn, toast, TraceTimeline } from "@timon/system";
import { Button, cn as cn3, formatDateTime } from "@timon/ui";

// src/agent-facets.tsx
import { createElement, useEffect, useMemo, useState } from "react";
import { sharedGet, useColorScheme } from "@timon/system";
import { cn } from "@timon/ui";
var HIDDEN_HANDLE = "!pointer-events-none !size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";
var FIT = { padding: 0.15 };
function FacetCard({ data }) {
  const Icon = data.icon;
  return /* @__PURE__ */ createElement("div", { className: "w-[264px] rounded-xl border border-border bg-card shadow-sm" }, /* @__PURE__ */ createElement(Handle, { type: "target", position: Position.Left, id: "in", className: HIDDEN_HANDLE }), /* @__PURE__ */ createElement(Handle, { type: "source", position: Position.Right, id: "out", className: HIDDEN_HANDLE }), /* @__PURE__ */ createElement("header", { className: "flex items-center gap-2 rounded-t-xl bg-muted/40 px-3 py-1.5" }, /* @__PURE__ */ createElement(ChevronDown, { className: "size-3 text-muted-foreground" }), /* @__PURE__ */ createElement("span", { className: "text-[12px] font-semibold" }, data.title), data.warning && /* @__PURE__ */ createElement("span", { className: "ml-auto inline-flex items-center gap-1 rounded-md border border-[hsl(var(--warning)/0.5)] bg-[hsl(var(--warning)/0.12)] px-1.5 py-px text-[10px] text-[hsl(var(--warning))]" }, /* @__PURE__ */ createElement(TriangleAlert, { className: "size-2.5" }), data.warning)), /* @__PURE__ */ createElement("div", { className: "p-2" }, data.rows.length === 0 ? /* @__PURE__ */ createElement("p", { className: "px-1 py-1.5 text-[11px] text-muted-foreground" }, data.empty) : /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-0.5 overflow-hidden rounded-md border border-border/60 bg-background/50 py-0.5" }, data.rows.map((row, index2) => /* @__PURE__ */ createElement("li", { key: index2, className: "flex items-center gap-2 px-2 py-1.5" }, /* @__PURE__ */ createElement(Icon, { className: "size-3.5 shrink-0 text-muted-foreground" }), /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("span", { className: "block truncate text-[11.5px]" }, row.text), row.sub && /* @__PURE__ */ createElement("span", { className: "block truncate text-[10px] text-muted-foreground" }, row.sub)))))));
}
function CenterCard({ data }) {
  const run = data.run;
  return /* @__PURE__ */ createElement("div", { className: "w-[300px] rounded-xl border border-primary/40 bg-card shadow-[0_8px_24px_-10px_hsl(var(--primary)/0.35)]" }, /* @__PURE__ */ createElement(Handle, { type: "target", position: Position.Left, id: "in", className: HIDDEN_HANDLE }), /* @__PURE__ */ createElement(Handle, { type: "source", position: Position.Right, id: "out", className: HIDDEN_HANDLE }), /* @__PURE__ */ createElement("header", { className: "flex items-center gap-2 rounded-t-xl bg-muted/40 px-3 py-1.5" }, /* @__PURE__ */ createElement(ChevronDown, { className: "size-3 text-muted-foreground" }), /* @__PURE__ */ createElement("span", { className: "text-[12px] font-semibold" }, t("workflows.facets.agent")), run && /* @__PURE__ */ createElement("span", { className: "ml-auto text-[10px] tabular-nums text-muted-foreground" }, run.started_at ? formatDuration((run.ended_at ?? Date.now()) - run.started_at) : "", run.tokens_in || run.tokens_out ? ` · ${formatTokens((run.tokens_in ?? 0) + (run.tokens_out ?? 0))} tok` : "")), /* @__PURE__ */ createElement("div", { className: "space-y-2 p-2" }, /* @__PURE__ */ createElement("div", { className: "rounded-md border border-border/60 bg-background/50 px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement(Bot, { className: "size-3.5 text-primary" }), /* @__PURE__ */ createElement("span", { className: "truncate text-[12.5px] font-semibold" }, data.name)), data.summary && /* @__PURE__ */ createElement("p", { className: "mt-1 text-[11px] leading-snug text-muted-foreground" }, data.summary), data.meta.length > 0 && /* @__PURE__ */ createElement("div", { className: "mt-1.5 flex flex-wrap gap-1" }, data.meta.map((item) => /* @__PURE__ */ createElement("span", { key: item, className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, item)))), /* @__PURE__ */ createElement("div", { className: "rounded-md border border-border/60 bg-background/50 px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 text-[11px] font-semibold" }, /* @__PURE__ */ createElement(ChevronDown, { className: "size-3 text-muted-foreground" }), t("workflows.facets.instructions")), /* @__PURE__ */ createElement("p", { className: "mt-1 line-clamp-5 whitespace-pre-line text-[11px] leading-snug text-muted-foreground" }, data.instructions || t("workflows.facets.noInstructions")))));
}
var NODE_TYPES = { facet: FacetCard, center: CenterCard };
var agentsCache = null;
function useAgents() {
  const [agents, setAgents] = useState(agentsCache ?? []);
  useEffect(() => {
    if (agentsCache) return;
    let cancelled = false;
    void sharedGet("/api/ui/agents").then((response) => response.ok ? response.json() : { agents: [] }).then((value) => {
      agentsCache = value.agents ?? [];
      if (!cancelled) setAgents(agentsCache);
    }).catch(() => void 0);
    return () => {
      cancelled = true;
    };
  }, []);
  return agents;
}
var strList = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
var str = (value) => typeof value === "string" ? value : "";
function estimateHeight(rows) {
  return 44 + Math.max(1, rows) * 34 + 16;
}
function buildFacets(definition, node, agents, runNodes, spans) {
  const config = node.config;
  const identity = config.identity && typeof config.identity === "object" ? config.identity : {};
  const ref = str(config.ref);
  const agent = ref ? agents.find((item) => item.name === ref) : void 0;
  const byId = new Map(definition.nodes.map((item) => [item.id, item]));
  const incoming = definition.edges.filter((edge) => edge.to === node.id).map((edge) => byId.get(edge.from)).filter((item) => !!item);
  const outgoing = definition.edges.filter((edge) => edge.from === node.id).map((edge) => ({ edge, target: byId.get(edge.to) })).filter((item) => !!item.target);
  const neighbours = [...incoming, ...outgoing.map((item) => item.target)];
  const run = runNodes.filter((row) => row.node_id === node.id).sort((a, b) => b.attempt - a.attempt)[0];
  const observedChildren = spans.filter((span) => span.kind === "spawn" && span.workflow_node_id === node.id).map((span) => span.name);
  const schedule = incoming.filter((item) => item.type === "trigger.schedule").map((item) => ({ text: item.label || item.id, sub: `cron ${str(item.config.cron)}${item.config.tz ? ` · ${str(item.config.tz)}` : ""}` }));
  const triggers = incoming.filter((item) => item.type.startsWith("trigger.") && item.type !== "trigger.schedule").map((item) => ({ text: item.label || item.id, sub: item.type === "trigger.event" ? `on ${str(item.config.kind)}${item.config.filter ? ` · ${str(item.config.filter)}` : ""}` : item.type }));
  const upstream = incoming.filter((item) => !item.type.startsWith("trigger.") && !item.type.startsWith("memory.")).map((item) => ({ text: item.label || item.id, sub: item.type }));
  const memory = neighbours.filter((item) => item.type.startsWith("memory.")).map((item) => ({ text: item.label || item.id, sub: `${item.type.slice("memory.".length)} · ${str(item.config.scope) || "global"}${item.config.query ? ` · ${str(item.config.query)}` : ""}` }));
  if (agent?.memory_scope && agent.memory_scope !== "NONE") memory.push({ text: t("workflows.facets.memoryScope"), sub: agent.memory_scope });
  const tools = [
    ...[.../* @__PURE__ */ new Set([...strList(config.allowedTools), ...strList(identity.allowedTools), ...agent?.allowed_tools ?? []])].map((tool) => ({ text: tool })),
    ...[.../* @__PURE__ */ new Set([...strList(config.mcpServers), ...strList(identity.mcpServers), ...agent?.mcp_servers ?? []])].map((server) => ({ text: server, sub: "mcp" }))
  ];
  const subAgents = [
    ...outgoing.filter((item) => item.target.type === "agent" || item.target.type === "skill").map((item) => ({ text: item.target.label || item.target.id, sub: `${item.edge.fromPort} → ${str(item.target.config.ref) || t("workflows.inline")}` })),
    ...observedChildren.map((name2) => ({ text: name2, sub: t("workflows.facets.observed") }))
  ];
  const skills = [.../* @__PURE__ */ new Set([...node.type === "skill" ? [str(config.skillId)] : [], ...strList(config.skills), ...strList(identity.skills), ...agent?.skills ?? []])].filter(Boolean).map((skill) => ({ text: skill }));
  const backend = str(config.backend) || str(identity.backend) || agent?.backend || "";
  const model = str(config.model) || str(identity.model) || agent?.model || "";
  const meta = [backend, model, config.completion === "explicit" ? "explicit" : "", typeof config.timeoutMs === "number" ? formatDuration(config.timeoutMs) : ""].filter(Boolean);
  const name = ref ? `@${ref}` : str(identity.name) || node.label || node.id;
  const missingIdentity = !ref && !str(identity.name);
  const left = [
    { title: t("workflows.facets.schedule"), icon: CalendarClock, rows: schedule, empty: t("workflows.facets.noSchedule") },
    { title: t("workflows.facets.triggers"), icon: Radio, rows: [...triggers, ...upstream], empty: t("workflows.facets.noTriggers") },
    { title: t("workflows.facets.channels"), icon: MessageSquare, rows: [{ text: "workflow", sub: t("workflows.facets.channelWorkflow") }, ...ref ? [{ text: "web", sub: t("workflows.facets.channelChat") }] : []], empty: "", warning: missingIdentity ? t("workflows.facets.setIdentity") : void 0 },
    { title: t("workflows.facets.memory"), icon: BookOpen, rows: memory, empty: t("workflows.facets.noMemory") }
  ];
  const right = [
    { title: t("workflows.facets.tools"), icon: Wrench, rows: tools, empty: t("workflows.facets.inherited") },
    { title: t("workflows.facets.subagents"), icon: GitFork, rows: subAgents, empty: t("workflows.facets.noSubagents") },
    { title: t("workflows.facets.skills"), icon: WandSparkles, rows: skills, empty: t("workflows.facets.noSkills") }
  ];
  const center = { name, summary: node.label && node.label !== name ? node.label : "", instructions: str(identity.instructions) || (ref ? t("workflows.facets.refInstructions", { agent: ref }) : ""), meta, run };
  return { left, right, center };
}
function AgentFacets({ definition, nodeId, runNodes, spans }) {
  const { scheme } = useColorScheme();
  useCanvasStyles();
  const agents = useAgents();
  const node = definition.nodes.find((item) => item.id === nodeId);
  const { nodes, edges } = useMemo(() => {
    if (!node) return { nodes: [], edges: [] };
    const facets = buildFacets(definition, node, agents, runNodes, spans);
    const nodes2 = [];
    const edges2 = [];
    const column = (items, side, x) => {
      let y = 40;
      items.forEach((item, index2) => {
        const id = `${side}-${index2}`;
        nodes2.push({ id, type: "facet", position: { x, y }, draggable: false, selectable: false, data: { ...item, side } });
        edges2.push(side === "left" ? { id: `e-${id}`, source: id, sourceHandle: "out", target: "center", targetHandle: "in", style: { stroke: "hsl(var(--muted-foreground) / 0.5)", strokeDasharray: "3 5" } } : { id: `e-${id}`, source: "center", sourceHandle: "out", target: id, targetHandle: "in", style: { stroke: "hsl(var(--muted-foreground) / 0.5)", strokeDasharray: "3 5" } });
        y += estimateHeight(item.rows.length) + 24;
      });
      return y;
    };
    const leftHeight = column(facets.left, "left", 40);
    const rightHeight = column(facets.right, "right", 820);
    nodes2.push({ id: "center", type: "center", position: { x: 400, y: Math.max(40, Math.max(leftHeight, rightHeight) / 2 - 160) }, draggable: false, selectable: false, data: facets.center });
    return { nodes: nodes2, edges: edges2 };
  }, [agents, definition, node, runNodes, spans]);
  if (!node) return /* @__PURE__ */ createElement("div", { className: "p-6 text-sm text-muted-foreground" }, t("workflows.noAgentNode"));
  return /* @__PURE__ */ createElement("div", { className: cn("wf-canvas h-full w-full") }, /* @__PURE__ */ createElement(index, { colorMode: scheme, nodes, edges, nodeTypes: NODE_TYPES, fitView: true, fitViewOptions: FIT, nodesDraggable: false, nodesConnectable: false, elementsSelectable: false, zoomOnDoubleClick: false, minZoom: 0.3, maxZoom: 1.6 }, /* @__PURE__ */ createElement(Background, { variant: BackgroundVariant.Dots, gap: 18, size: 1.2, color: "hsl(var(--muted-foreground) / 0.35)" })));
}

// src/pipeline-run-card.tsx
import { createElement as createElement2 } from "react";
import { BoardLink } from "@timon/system";
import { cn as cn2 } from "@timon/ui";
function pipelineRunViews(definition, nodes) {
  const views = [];
  for (const node of definition.nodes) {
    if (node.type !== "kanban.pipeline") continue;
    const row = nodes.filter((item) => item.node_id === node.id).sort((a, b) => b.attempt - a.attempt)[0];
    if (!row || row.status === "pending" || row.status === "skipped") continue;
    const output = safeJson(row.output) ?? {};
    const state = row.status === "cancelled" ? "cancelled" : output.outcome === "done" ? "done" : output.outcome === "failed" || row.status === "error" ? "failed" : "running";
    views.push({
      nodeId: node.id,
      label: node.label || node.id,
      taskId: typeof output.taskId === "string" ? output.taskId : null,
      pipeline: typeof output.pipeline === "string" ? output.pipeline : String(node.config.pipeline ?? ""),
      state,
      reason: typeof output.reason === "string" ? output.reason : null,
      mergedSha: typeof output.mergedSha === "string" ? output.mergedSha : null
    });
  }
  return views;
}
var TONE = {
  running: "text-[hsl(var(--info))]",
  done: "text-[hsl(var(--success))]",
  failed: "text-destructive",
  cancelled: "text-muted-foreground"
};
function PipelineRunCards({ views }) {
  if (views.length === 0) return null;
  return /* @__PURE__ */ createElement2("div", { className: "space-y-2 px-2 pb-2" }, views.map((view) => /* @__PURE__ */ createElement2("div", { key: view.nodeId, className: "rounded-xl bg-muted/50 p-3", "data-pipeline-run": view.state }, /* @__PURE__ */ createElement2("div", { className: "flex items-center gap-1.5 text-[11px] font-semibold" }, /* @__PURE__ */ createElement2(SquareKanban, { className: "size-3.5 text-primary", "aria-hidden": true }), view.label), /* @__PURE__ */ createElement2("p", { className: cn2("mt-1 text-[12px] font-medium", TONE[view.state]) }, t(`workflows.pipelineRun.state.${view.state}`)), view.reason && /* @__PURE__ */ createElement2("p", { className: "mt-0.5 text-[11px] text-muted-foreground" }, t(`workflows.pipelineRun.reason.${view.reason}`)), view.state === "cancelled" && view.taskId && /* @__PURE__ */ createElement2("p", { className: "mt-0.5 text-[11px] text-muted-foreground" }, t("workflows.pipelineRun.cancelledHint")), view.mergedSha && /* @__PURE__ */ createElement2("p", { className: "mt-0.5 text-[11px] tabular-nums text-muted-foreground" }, t("workflows.pipelineRun.merged", { sha: view.mergedSha.slice(0, 10) })), view.taskId && /* @__PURE__ */ createElement2(BoardLink, { href: `/kanban?task=${encodeURIComponent(view.taskId)}`, className: "mt-1.5 inline-block text-[11px] text-primary hover:underline" }, t("workflows.pipelineRun.openTask")))));
}

// src/run-page.tsx
var ACTIVE = /* @__PURE__ */ new Set(["pending", "running", "waiting"]);
function useRun(runId) {
  const [detail, setDetail] = useState2(null);
  const [status, setStatus] = useState2("loading");
  const currentGate = useRef({ runId, busy: false, again: false, shown: false });
  if (currentGate.current.runId !== runId) currentGate.current = { runId, busy: false, again: false, shown: false };
  const load = useCallback(async () => {
    const gate = currentGate.current;
    if (gate.runId !== runId) return;
    if (gate.busy) {
      gate.again = true;
      return;
    }
    gate.busy = true;
    try {
      do {
        gate.again = false;
        try {
          const response = await fetch(`/api/ui/workflows/runs/${encodeURIComponent(runId)}`, { cache: "no-store" });
          if (currentGate.current !== gate) return;
          if (!response.ok) {
            if (!gate.shown || response.status === 404) setStatus("missing");
            continue;
          }
          const value = await response.json();
          if (currentGate.current !== gate) return;
          const base = `/api/ui/workflows/runs/${encodeURIComponent(runId)}/spans/`;
          value.spans = value.spans.map((span) => ({ ...span, payload_url: `${base}${encodeURIComponent(span.id)}` }));
          setDetail((previous) => previous && sameJson(previous, value) ? previous : value);
          setStatus("ready");
          gate.shown = true;
        } catch {
          if (currentGate.current === gate && !gate.shown) setStatus("missing");
        }
      } while (gate.again && currentGate.current === gate);
    } finally {
      gate.busy = false;
    }
  }, [runId]);
  useEffect2(() => {
    void load();
  }, [load]);
  useEffect2(() => sseOn("workflow_run", (event) => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const payload = JSON.parse(event.data);
      if (payload.runId === runId) void load();
    } catch {
    }
  }), [load, runId]);
  const active = detail ? ACTIVE.has(detail.run.status) : true;
  useEffect2(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 1e4);
    const onVisible = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, load]);
  return { detail, status, reload: load };
}
function HumanCard({ runId, node, question, options, onAnswered }) {
  const [busy, setBusy] = useState2(null);
  const answer = async (value) => {
    setBusy(value);
    try {
      const response = await fetch(`/api/ui/human/${runId}/answer`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ node_id: node.node_id, answer: value }) });
      if (!response.ok) toast.error(t("workflows.human.stale"));
      onAnswered();
    } finally {
      setBusy(null);
    }
  };
  const choices = options.length > 0 ? options : ["approved", "rejected"];
  return /* @__PURE__ */ createElement3("div", { className: "m-2 rounded-xl border border-[hsl(var(--warning)/0.5)] bg-[hsl(var(--warning)/0.08)] p-3" }, /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1.5 text-[11px] font-semibold text-[hsl(var(--warning))]" }, /* @__PURE__ */ createElement3(UserCheck, { className: "size-3.5" }), t("workflows.human.title")), /* @__PURE__ */ createElement3("p", { className: "mt-1.5 text-[12px] leading-snug" }, question), /* @__PURE__ */ createElement3("div", { className: "mt-2.5 flex flex-wrap gap-1.5" }, choices.map((choice) => /* @__PURE__ */ createElement3(Button, { key: choice, size: "sm", variant: choice === "rejected" ? "outline" : "default", className: "h-7 text-[11px]", disabled: busy !== null, onClick: () => void answer(choice) }, busy === choice && /* @__PURE__ */ createElement3(LoaderCircle, { className: "mr-1 size-3 animate-spin" }), choice))));
}
function WorkflowRunPage({ slug, runId }) {
  const { detail, status, reload } = useRun(runId);
  const [nodeTypes, setNodeTypes] = useState2([]);
  const [selection, setSelection] = useState2(null);
  const [mode, setMode] = useState2("graph");
  const [agentNodeId, setAgentNodeId] = useState2(null);
  const [confirmCancel, setConfirmCancel] = useState2(false);
  const [, setTick] = useState2(0);
  useEffect2(() => {
    void fetch("/api/ui/workflows/node-types", { cache: "no-store" }).then((response) => response.ok ? response.json() : { nodeTypes: [] }).then((value) => setNodeTypes(value.nodeTypes ?? [])).catch(() => void 0);
  }, []);
  const active = detail ? ACTIVE.has(detail.run.status) : false;
  useEffect2(() => {
    if (!active) return;
    const id = window.setInterval(() => setTick((value) => value + 1), 1e3);
    return () => window.clearInterval(id);
  }, [active]);
  const definition = useMemo2(() => detail?.definition ? parseDefinition(detail.definition) : null, [detail?.definition]);
  const onSelect = useCallback((next) => setSelection((current) => sameJson(current, next) ? current : next), []);
  const agentNodes = useMemo2(() => definition?.nodes.filter((node) => node.type === "agent" || node.type === "skill") ?? [], [definition]);
  const focusedAgent = agentNodeId ?? (selection?.kind === "node" && agentNodes.some((node) => node.id === selection.id) ? selection.id : agentNodes[0]?.id ?? null);
  const groups = useMemo2(() => {
    if (!detail || !definition) return [];
    const latest = /* @__PURE__ */ new Map();
    for (const row of detail.nodes) {
      const current = latest.get(row.node_id);
      if (!current || current.attempt < row.attempt) latest.set(row.node_id, row);
    }
    const { byNode, orphan } = spansByNode(detail.spans);
    const forNode = (id) => {
      const spans = byNode.get(id) ?? [];
      const rich = spans.filter((span) => span.kind !== "node");
      return rich.length > 0 ? rich : spans;
    };
    if (selection?.kind === "node") {
      const node = definition.nodes.find((item) => item.id === selection.id);
      return [{ key: selection.id, title: node?.label || selection.id, status: latest.get(selection.id)?.status, spans: forNode(selection.id) }];
    }
    const result = definition.nodes.map((node) => ({ key: node.id, title: `${node.label || node.id} · ${nodeTypeLabel(node.type)}`, status: latest.get(node.id)?.status, spans: forNode(node.id) })).filter((group) => group.spans.length > 0);
    if (orphan.length) result.push({ key: "__run", title: t("workflows.wholeRun"), spans: orphan });
    return result;
  }, [definition, detail, selection]);
  const waitingHuman = useMemo2(() => {
    if (!detail || !definition) return null;
    const row = detail.nodes.find((item) => item.status === "waiting" && definition.nodes.find((node2) => node2.id === item.node_id)?.type === "human");
    if (!row) return null;
    const payload = safeJson(row.output);
    const node = definition.nodes.find((item) => item.id === row.node_id);
    return { row, question: payload?.question ?? String(node?.config.question ?? ""), options: Array.isArray(payload?.options) ? payload.options : [] };
  }, [definition, detail]);
  const pipelineRuns = useMemo2(() => detail && definition ? pipelineRunViews(definition, detail.nodes) : [], [definition, detail]);
  const cancel = useCallback(async () => {
    const response = await fetch(`/api/ui/workflows/runs/${runId}/cancel`, { method: "POST" });
    if (!response.ok) toast.error(t("workflows.cancelError"));
    setConfirmCancel(false);
    void reload();
  }, [reload, runId]);
  if (status === "loading") return /* @__PURE__ */ createElement3("div", { className: "p-6 text-sm text-muted-foreground" }, t("common.loading"));
  if (status === "missing" || !detail || !definition) {
    return /* @__PURE__ */ createElement3("div", { className: "p-6 text-sm text-muted-foreground" }, /* @__PURE__ */ createElement3("p", null, t("workflows.runNotFound")), /* @__PURE__ */ createElement3(Link, { href: `/workflows/${encodeURIComponent(slug)}`, className: "mt-3 inline-block text-primary underline" }, t("workflows.backToBuilder")));
  }
  const { run, workflow } = detail;
  const slugValue = slug || workflow?.slug || "";
  const trigger = safeJson(run.trigger);
  const tokens = (run.tokens_in ?? 0) + (run.tokens_out ?? 0);
  const selectedLabel = selection?.kind === "node" ? definition.nodes.find((node) => node.id === selection.id)?.label ?? selection.id : null;
  return /* @__PURE__ */ createElement3("main", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement3("header", { className: "flex h-12 shrink-0 items-center gap-2 bg-card px-3" }, /* @__PURE__ */ createElement3(Link, { href: `/workflows/${encodeURIComponent(slugValue)}`, className: "inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground" }, /* @__PURE__ */ createElement3(ArrowLeft, { className: "size-3.5" }), workflow?.name ?? slug), /* @__PURE__ */ createElement3("span", { className: "text-muted-foreground/40" }, "/"), /* @__PURE__ */ createElement3("h1", { className: "text-[13px] font-semibold" }, t("workflows.run"), " ", /* @__PURE__ */ createElement3("span", { className: "tabular-nums text-muted-foreground" }, run.id.slice(0, 8))), /* @__PURE__ */ createElement3(RunStatusBadge, { status: run.status, className: "ml-1" }), /* @__PURE__ */ createElement3(Badge, { variant: "outline", className: "h-5 text-[10px] font-medium tabular-nums text-muted-foreground" }, "v", run.version, definition.draft ? ` · ${t("workflows.draft")}` : ""), trigger?.kind && /* @__PURE__ */ createElement3("span", { className: "rounded bg-muted px-1.5 py-px text-[10px] text-muted-foreground" }, trigger.kind), /* @__PURE__ */ createElement3("div", { className: "ml-auto flex items-center gap-3 text-[11px] tabular-nums text-muted-foreground" }, /* @__PURE__ */ createElement3("span", { title: formatDateTime(run.started_at) }, formatRelative(run.started_at)), /* @__PURE__ */ createElement3("span", null, formatDuration(runDuration(run))), /* @__PURE__ */ createElement3("span", null, t("workflows.builder.tokens", { n: formatTokens(tokens) })), run.cost_usd ? /* @__PURE__ */ createElement3("span", null, "$", run.cost_usd.toFixed(3)) : null, run.error && /* @__PURE__ */ createElement3("span", { className: "max-w-[24ch] truncate text-destructive", title: run.error }, run.error)), active && (confirmCancel ? /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1" }, pipelineRuns.some((view) => view.state === "running") && /* @__PURE__ */ createElement3("span", { className: "max-w-[32ch] text-[10.5px] leading-tight text-muted-foreground" }, t("workflows.pipelineRun.cancelKeepsChain")), /* @__PURE__ */ createElement3(Button, { size: "sm", variant: "destructive", className: "h-7", onClick: () => void cancel() }, t("workflows.cancelConfirm")), /* @__PURE__ */ createElement3(Button, { size: "sm", variant: "ghost", className: "h-7", onClick: () => setConfirmCancel(false) }, t("common.cancel"))) : /* @__PURE__ */ createElement3(Button, { size: "sm", variant: "outline", className: "h-7", onClick: () => setConfirmCancel(true) }, /* @__PURE__ */ createElement3(Ban, { className: "mr-1 size-3.5" }), t("workflows.cancelRun"))), /* @__PURE__ */ createElement3(Link, { href: `/workflows/${encodeURIComponent(slugValue)}`, className: "inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground" }, /* @__PURE__ */ createElement3(ExternalLink, { className: "size-3.5" }), t("workflows.openInBuilder"))), /* @__PURE__ */ createElement3("div", { className: "grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)]" }, /* @__PURE__ */ createElement3("aside", { className: "flex min-h-0 flex-col bg-card" }, /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-2 px-4 py-2.5" }, /* @__PURE__ */ createElement3("h2", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.trace")), /* @__PURE__ */ createElement3("span", { className: "ml-auto truncate text-[11px] text-muted-foreground" }, selectedLabel ?? t("workflows.wholeRun")), selection && /* @__PURE__ */ createElement3("button", { type: "button", onClick: () => setSelection(null), className: "text-[10.5px] text-primary hover:underline" }, t("workflows.wholeRun"))), waitingHuman && /* @__PURE__ */ createElement3(HumanCard, { runId: run.id, node: waitingHuman.row, question: waitingHuman.question, options: waitingHuman.options, onAnswered: () => void reload() }), /* @__PURE__ */ createElement3(PipelineRunCards, { views: pipelineRuns }), /* @__PURE__ */ createElement3(
    TraceTimeline,
    {
      groups,
      emptyLabel: active ? t("workflows.traceWaiting") : t("workflows.noSpans"),
      notice: detail.spans_truncated ? t("workflows.runSpansTruncated", { shown: detail.spans.length, total: detail.spans_total ?? detail.spans.length }) : void 0
    }
  )), /* @__PURE__ */ createElement3("section", { className: "relative min-h-0 bg-background" }, mode === "graph" ? /* @__PURE__ */ createElement3(WorkflowCanvas, { definition, nodeTypes, runNodes: detail.nodes, readOnly: true, selection, onSelect }, /* @__PURE__ */ createElement3(SegControl, { value: mode, items: [{ value: "graph", label: t("workflows.mode.graph") }, { value: "agent", label: t("workflows.mode.agent") }], onChange: setMode, className: "bg-card" })) : /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("div", { className: "absolute right-3 top-3 z-10 flex items-center gap-2" }, agentNodes.length > 1 && /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1 rounded-md border border-border bg-card p-0.5" }, agentNodes.map((node) => /* @__PURE__ */ createElement3("button", { key: node.id, type: "button", onClick: () => setAgentNodeId(node.id), className: cn3("rounded px-2 py-1 text-[11px]", focusedAgent === node.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground") }, node.label || node.id))), /* @__PURE__ */ createElement3(SegControl, { value: mode, items: [{ value: "graph", label: t("workflows.mode.graph") }, { value: "agent", label: t("workflows.mode.agent") }], onChange: setMode, className: "bg-card" })), focusedAgent ? /* @__PURE__ */ createElement3(AgentFacets, { definition, nodeId: focusedAgent, runNodes: detail.nodes, spans: detail.spans }) : /* @__PURE__ */ createElement3("div", { className: "flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground" }, /* @__PURE__ */ createElement3(Layers, { className: "size-6" }), t("workflows.noAgentNode"))))));
}
export {
  WorkflowRunPage
};
