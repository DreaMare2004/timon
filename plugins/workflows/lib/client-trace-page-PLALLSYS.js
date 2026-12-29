import {
  formatDuration,
  formatRelative,
  formatTokens
} from "/api/ui/plugin-bundles/workflows/client-chunk-77GIJ4JU.js";
import {
  ArrowLeft,
  Bot,
  ExternalLink,
  ListChecks,
  Send,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/trace-page.tsx
import { createElement, Fragment, useEffect, useMemo, useState } from "react";
import { ChatLink, chatMissionHref, Link, MissionSpansTimeline, RunStatusBadge, TraceTimeline, useAgentLabels } from "@timon/system";
import { cn } from "@timon/ui";
var TRACE_SPAN_LIMIT = 500;
function Kpi({ label, value, tone }) {
  return /* @__PURE__ */ createElement("div", { className: "rounded-lg border border-border bg-card px-3 py-2" }, /* @__PURE__ */ createElement("div", { className: "text-[10px] uppercase tracking-[0.12em] text-muted-foreground" }, label), /* @__PURE__ */ createElement("div", { className: cn("mt-0.5 text-[14px] font-semibold tabular-nums", tone) }, value));
}
function MissionTree({ missions, selected, onSelect }) {
  const labelOf = useAgentLabels();
  const children = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    const ids = new Set(missions.map((mission) => mission.id));
    for (const mission of missions) {
      const parent = mission.parent_mission_id && ids.has(mission.parent_mission_id) ? mission.parent_mission_id : null;
      map.set(parent, [...map.get(parent) ?? [], mission]);
    }
    return map;
  }, [missions]);
  const render = (parent, depth) => (children.get(parent) ?? []).sort((a, b) => a.started_at - b.started_at).map((mission) => /* @__PURE__ */ createElement("li", { key: mission.id }, /* @__PURE__ */ createElement("button", { type: "button", onClick: () => onSelect(selected === mission.id ? null : mission.id), className: cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted", selected === mission.id && "bg-muted"), style: { paddingLeft: 8 + depth * 14 } }, /* @__PURE__ */ createElement(Bot, { className: "size-3.5 shrink-0 text-primary" }), /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("span", { className: "block truncate text-[11.5px] font-medium" }, labelOf(mission.agent_name)), /* @__PURE__ */ createElement("span", { className: "block truncate text-[10px] text-muted-foreground" }, mission.mission?.slice(0, 80) || mission.id)), /* @__PURE__ */ createElement(RunStatusBadge, { status: mission.status === "done" ? "completed" : mission.status }), /* @__PURE__ */ createElement(ChatLink, { href: chatMissionHref(mission.id), onClick: (event) => event.stopPropagation(), className: "text-muted-foreground hover:text-primary" }, /* @__PURE__ */ createElement(ExternalLink, { className: "size-3" }))), children.has(mission.id) && /* @__PURE__ */ createElement("ul", null, render(mission.id, depth + 1))));
  return /* @__PURE__ */ createElement("ul", { className: "space-y-0.5" }, render(null, 0));
}
function TracePage({ traceId }) {
  const labelOf = useAgentLabels();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/ui/trace/${encodeURIComponent(traceId)}?span_limit=${TRACE_SPAN_LIMIT}&payload=0`, { cache: "no-store" }).then(async (response) => {
      if (cancelled) return;
      if (!response.ok) {
        setStatus("missing");
        return;
      }
      setData(await response.json());
      setStatus("ready");
    }).catch(() => {
      if (!cancelled) setStatus("missing");
    });
    return () => {
      cancelled = true;
    };
  }, [traceId]);
  const groups = useMemo(() => {
    if (!data) return [];
    const missions = selected ? data.missions.filter((mission) => mission.id === selected) : data.missions;
    return missions.map((mission) => ({ key: mission.id, title: `${labelOf(mission.agent_name)} · ${mission.id.slice(0, 8)}`, status: mission.status === "done" ? "ok" : mission.status === "failed" ? "error" : mission.status, spans: data.spans.filter((span) => span.mission_id === mission.id) })).filter((group) => group.spans.length > 0);
  }, [data, selected, labelOf]);
  if (status === "loading") return /* @__PURE__ */ createElement("div", { className: "p-6 text-sm text-muted-foreground" }, t("common.loading"));
  if (status === "missing" || !data) return /* @__PURE__ */ createElement("div", { className: "p-6 text-sm text-muted-foreground" }, /* @__PURE__ */ createElement("p", null, t("workflows.traceNotFound")), /* @__PURE__ */ createElement(Link, { href: "/missions", className: "mt-3 inline-block text-primary underline" }, t("workflows.backToMissions")));
  const workflowRun = data.missions.find((mission) => mission.workflow_run_id)?.workflow_run_id ?? null;
  const a = data.aggregates;
  return /* @__PURE__ */ createElement("main", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement("header", { className: "flex h-12 shrink-0 items-center gap-2 bg-card px-3" }, /* @__PURE__ */ createElement(Link, { href: "/missions", className: "inline-flex items-center gap-1 text-[12.5px] text-muted-foreground hover:text-foreground" }, /* @__PURE__ */ createElement(ArrowLeft, { className: "size-3.5" }), t("workflows.backToMissions")), /* @__PURE__ */ createElement("span", { className: "text-muted-foreground/40" }, "/"), /* @__PURE__ */ createElement("h1", { className: "text-[13px] font-semibold" }, t("workflows.trace"), " ", /* @__PURE__ */ createElement("span", { className: "tabular-nums text-muted-foreground" }, data.trace_id.slice(0, 8))), workflowRun && /* @__PURE__ */ createElement(Link, { href: `/workflows/runs/${workflowRun}`, className: "ml-2 inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[10.5px] text-muted-foreground hover:text-foreground" }, /* @__PURE__ */ createElement(ExternalLink, { className: "size-3" }), t("workflows.openRun"))), /* @__PURE__ */ createElement("div", { className: "grid min-h-0 flex-1 grid-cols-[400px_minmax(0,1fr)]" }, /* @__PURE__ */ createElement("aside", { className: "flex min-h-0 flex-col overflow-auto bg-card p-3" }, /* @__PURE__ */ createElement("div", { className: "grid grid-cols-3 gap-2" }, /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.missions"), value: String(a.missions) }), /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.tools"), value: String(a.tools) }), /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.errors"), value: String(a.errors), tone: a.errors > 0 ? "text-destructive" : void 0 }), /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.duration"), value: formatDuration(a.duration_ms) }), /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.tokens"), value: formatTokens(a.tokens_in + a.tokens_out) }), /* @__PURE__ */ createElement(Kpi, { label: t("workflows.kpi.cost"), value: `$${a.cost_usd.toFixed(3)}` })), /* @__PURE__ */ createElement("h2", { className: "mb-1 mt-4 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, /* @__PURE__ */ createElement(Bot, { className: "size-3" }), t("workflows.kpi.missions")), /* @__PURE__ */ createElement(MissionTree, { missions: data.missions, selected, onSelect: setSelected }), data.tasks.length > 0 && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("h2", { className: "mb-1 mt-4 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, /* @__PURE__ */ createElement(ListChecks, { className: "size-3" }), t("workflows.tasks")), /* @__PURE__ */ createElement("ul", { className: "space-y-0.5" }, data.tasks.map((task) => /* @__PURE__ */ createElement("li", { key: task.id, className: "flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px]" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate" }, task.title), task.type && /* @__PURE__ */ createElement("span", { className: "rounded bg-muted px-1 text-[10px] text-muted-foreground" }, task.type), /* @__PURE__ */ createElement("span", { className: "text-[10px] text-muted-foreground" }, task.status))))), data.agent_messages.length > 0 && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("h2", { className: "mb-1 mt-4 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, /* @__PURE__ */ createElement(Send, { className: "size-3" }), t("workflows.messages")), /* @__PURE__ */ createElement("ul", { className: "space-y-0.5" }, data.agent_messages.map((message) => /* @__PURE__ */ createElement("li", { key: String(message.id), className: "rounded-md px-2 py-1.5 text-[11px]" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-1 text-[10px] text-muted-foreground" }, /* @__PURE__ */ createElement("span", null, message.from_agent), "→", /* @__PURE__ */ createElement("span", null, message.to_agent), /* @__PURE__ */ createElement("span", { className: "ml-auto" }, formatRelative(message.created_at))), /* @__PURE__ */ createElement("p", { className: "mt-0.5 line-clamp-2 text-muted-foreground" }, message.body ?? message.content ?? "")))))), /* @__PURE__ */ createElement("section", { className: "flex min-h-0 flex-col" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 px-4 py-2.5" }, /* @__PURE__ */ createElement("h2", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("workflows.trace")), /* @__PURE__ */ createElement("span", { className: "ml-auto text-[11px] text-muted-foreground" }, selected ? data.missions.find((mission) => mission.id === selected)?.agent_name : t("workflows.allMissions")), selected && /* @__PURE__ */ createElement("button", { type: "button", onClick: () => setSelected(null), className: "text-[10.5px] text-primary hover:underline" }, t("workflows.allMissions"))), selected ? /* @__PURE__ */ createElement(MissionSpansTimeline, { key: selected, missionId: selected, live: false, filterable: true }) : /* @__PURE__ */ createElement(TraceTimeline, { groups, notice: data.spans_truncated ? t("workflows.spansTruncated", { shown: data.spans.length, total: data.spans_total }) : data.spans_pruned ? t("workflows.tracePruned", { count: data.spans_pruned }) : void 0 }))));
}
export {
  TracePage
};
