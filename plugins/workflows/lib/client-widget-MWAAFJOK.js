import {
  formatDuration,
  formatRelative,
  runDuration,
  sameJson
} from "/api/ui/plugin-bundles/workflows/client-chunk-77GIJ4JU.js";
import {
  Workflow,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/widget.tsx
import { createElement, Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Link, RunStatusBadge, sseOn } from "@timon/system";
import { Tile } from "@timon/ui";
function WorkflowRunsWidget({ handle, className }) {
  const [runs, setRuns] = useState(null);
  const timer = useRef(null);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/ui/workflows/runs?limit=8", { cache: "no-store" });
      if (!response.ok) {
        setRuns([]);
        return;
      }
      const value = await response.json();
      setRuns((previous) => previous && sameJson(previous, value.runs ?? []) ? previous : value.runs ?? []);
    } catch {
      setRuns([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => sseOn("workflow_run", () => {
    if (typeof document !== "undefined" && document.hidden) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void load();
    }, 400);
  }), [load]);
  return /* @__PURE__ */ createElement(Tile, { title: t("workflows.widget.title"), actions: /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(Link, { prefetch: false, href: "/workflows", className: "text-[10.5px] text-muted-foreground hover:text-foreground" }, t("workflows.widget.all")), handle), className, bodyClassName: "p-2" }, runs === null && /* @__PURE__ */ createElement("p", { className: "px-2 py-3 text-[11px] text-muted-foreground" }, t("common.loading")), runs && runs.length === 0 && /* @__PURE__ */ createElement("div", { className: "flex flex-col items-center gap-1.5 px-2 py-5 text-center text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement(Workflow, { className: "size-4" }), t("workflows.widget.empty")), runs && runs.length > 0 && /* @__PURE__ */ createElement("ul", { className: "space-y-0.5" }, runs.map((run) => /* @__PURE__ */ createElement("li", { key: run.id }, /* @__PURE__ */ createElement(Link, { prefetch: false, href: `/workflows/${encodeURIComponent(run.workflow?.slug ?? "")}/runs/${run.id}`, className: "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-muted" }, /* @__PURE__ */ createElement(RunStatusBadge, { status: run.status }), /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate text-[11.5px] font-medium" }, run.workflow?.name ?? run.workflow_id), /* @__PURE__ */ createElement("span", { className: "text-[10px] tabular-nums text-muted-foreground" }, formatDuration(runDuration(run))), /* @__PURE__ */ createElement("span", { className: "text-[10px] text-muted-foreground" }, formatRelative(run.started_at)))))));
}
export {
  WorkflowRunsWidget
};
