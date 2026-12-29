import {
  PackageScope
} from "/api/ui/plugin-bundles/workflows/client-chunk-JQZYQS6V.js";
import {
  EMPTY_DEFINITION,
  formatRelative
} from "/api/ui/plugin-bundles/workflows/client-chunk-77GIJ4JU.js";
import {
  Bot,
  ChevronRight,
  Plus,
  Workflow,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/page.tsx
import { createElement, Fragment, useCallback, useEffect, useState } from "react";
import { Link, RunStatusBadge, sharedGet, toast, useAgentLabels, useRouter } from "@timon/system";
import { apiErrorMessage, Button, cn, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label } from "@timon/ui";
var SLUG_RE = /^[a-z0-9._-]{1,64}$/;
function slugify(value) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}
async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
function WorkflowCard({ workflow }) {
  const last = workflow.last_run ?? null;
  return /* @__PURE__ */ createElement(Link, { href: `/workflows/${encodeURIComponent(workflow.slug)}`, className: "group flex flex-col rounded-2xl border border-border bg-card p-4 shadow-elev-1 transition-colors hover:border-primary/50" }, /* @__PURE__ */ createElement("div", { className: "flex items-start gap-3" }, /* @__PURE__ */ createElement("span", { className: "flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary" }, /* @__PURE__ */ createElement(Workflow, { className: "size-4" })), /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement("h2", { className: "truncate text-[14px] font-semibold" }, workflow.name), /* @__PURE__ */ createElement("span", { className: cn("size-1.5 shrink-0 rounded-full", workflow.enabled === 1 ? "bg-[hsl(var(--success))]" : "bg-muted-foreground/40"), title: workflow.enabled === 1 ? t("workflows.enabled") : t("workflows.disabled") })), /* @__PURE__ */ createElement("p", { className: "mt-0.5 line-clamp-2 text-[12px] text-muted-foreground" }, workflow.description || /* @__PURE__ */ createElement("span", null, workflow.slug))), /* @__PURE__ */ createElement(ChevronRight, { className: "size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" })), /* @__PURE__ */ createElement("div", { className: "mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement(Bot, { className: "size-3.5 shrink-0" }), /* @__PURE__ */ createElement("span", { className: cn("truncate", !workflow.agent_name && "text-destructive") }, workflow.agent_name ?? t("workflows.noAgent"))), /* @__PURE__ */ createElement("div", { className: "mt-2 flex items-center gap-2 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement("span", { className: "rounded-md border border-border px-1.5 py-px text-[10px] tabular-nums" }, workflow.published_version ? `v${workflow.published_version}` : t("workflows.draftOnly")), last ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(RunStatusBadge, { status: last.status }), /* @__PURE__ */ createElement("span", null, formatRelative(last.started_at))) : /* @__PURE__ */ createElement("span", null, t("workflows.neverRun")), /* @__PURE__ */ createElement("span", { className: "ml-auto" }, t("workflows.runCount", { n: workflow.run_count ?? 0 }))));
}
function WorkflowsPage() {
  const labelOf = useAgentLabels();
  const router = useRouter();
  const [workflows, setWorkflows] = useState(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [agents, setAgents] = useState([]);
  const [agent, setAgent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    void (async () => {
      const response = await fetch("/api/ui/workflows", { cache: "no-store" });
      const value = await readJson(response);
      setWorkflows(Array.isArray(value.workflows) ? value.workflows : []);
    })();
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!open) return;
    void (async () => {
      const response = await sharedGet("/api/ui/agents");
      const value = await readJson(response);
      const list = Array.isArray(value.agents) ? value.agents.filter((item) => typeof item.name === "string") : [];
      setAgents(list);
      setAgent((current) => current || list[0]?.name || "");
    })();
  }, [open]);
  function resetDialog() {
    setName("");
    setSlug("");
    setSlugTouched(false);
    setAgent("");
    setError(null);
    setSaving(false);
  }
  async function create(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const nextSlug = slugify(slugTouched ? slug : trimmedName);
    if (!trimmedName || !SLUG_RE.test(nextSlug)) {
      setError(t("workflows.slugHint"));
      return;
    }
    if (!agent) {
      setError(t("workflows.agentRequired"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/ui/workflows", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: nextSlug, name: trimmedName, agent_name: agent, draft: EMPTY_DEFINITION }) });
      const payload = await readJson(response);
      const created = payload.workflow;
      if (!response.ok || !created || typeof created.slug !== "string") throw new Error(apiErrorMessage(payload, t("workflows.createError")));
      setOpen(false);
      resetDialog();
      router.push(`/workflows/${encodeURIComponent(created.slug)}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t("workflows.createError");
      setError(message);
      toast.error(message);
      setSaving(false);
    }
  }
  return /* @__PURE__ */ createElement("main", { className: "mx-auto max-w-6xl p-6" }, /* @__PURE__ */ createElement("div", { className: "mb-6 flex items-center justify-between gap-4" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("h1", { className: "text-xl font-semibold" }, t("workflows.title")), /* @__PURE__ */ createElement("p", { className: "text-sm text-muted-foreground" }, t("workflows.description"))), /* @__PURE__ */ createElement(Button, { onClick: () => {
    resetDialog();
    setOpen(true);
  } }, /* @__PURE__ */ createElement(Plus, { className: "mr-1 size-4" }), t("workflows.new"))), workflows === null && /* @__PURE__ */ createElement("p", { className: "text-sm text-muted-foreground" }, t("common.loading")), workflows && workflows.length === 0 && /* @__PURE__ */ createElement("div", { className: "flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center" }, /* @__PURE__ */ createElement("span", { className: "flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary" }, /* @__PURE__ */ createElement(Workflow, { className: "size-6" })), /* @__PURE__ */ createElement("h2", { className: "mt-4 text-sm font-semibold" }, t("workflows.emptyTitle")), /* @__PURE__ */ createElement("p", { className: "mt-1 max-w-md text-xs text-muted-foreground" }, t("workflows.emptyHint")), /* @__PURE__ */ createElement(Button, { className: "mt-5", size: "sm", onClick: () => {
    resetDialog();
    setOpen(true);
  } }, /* @__PURE__ */ createElement(Plus, { className: "mr-1 size-4" }), t("workflows.new"))), workflows && workflows.length > 0 && /* @__PURE__ */ createElement("div", { className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" }, workflows.map((workflow) => /* @__PURE__ */ createElement(WorkflowCard, { key: workflow.id, workflow }))), /* @__PURE__ */ createElement(Dialog, { open, onOpenChange: (next) => {
    setOpen(next);
    if (!next) resetDialog();
  } }, /* @__PURE__ */ createElement(DialogContent, { className: "sm:max-w-md" }, /* @__PURE__ */ createElement(PackageScope, null, /* @__PURE__ */ createElement("form", { onSubmit: (event) => {
    void create(event);
  } }, /* @__PURE__ */ createElement(DialogHeader, null, /* @__PURE__ */ createElement(DialogTitle, null, t("workflows.createTitle"))), /* @__PURE__ */ createElement("div", { className: "space-y-4 py-4" }, /* @__PURE__ */ createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement(Label, { htmlFor: "workflow-name" }, t("workflows.name")), /* @__PURE__ */ createElement(Input, { id: "workflow-name", value: name, autoFocus: true, disabled: saving, onChange: (event) => {
    const next = event.target.value;
    setName(next);
    if (!slugTouched) setSlug(slugify(next));
  } })), /* @__PURE__ */ createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement(Label, { htmlFor: "workflow-slug" }, t("workflows.slug")), /* @__PURE__ */ createElement(Input, { id: "workflow-slug", value: slug, disabled: saving, onChange: (event) => {
    setSlugTouched(true);
    setSlug(event.target.value);
  } }), /* @__PURE__ */ createElement("p", { className: "text-xs text-muted-foreground" }, t("workflows.slugHint"))), /* @__PURE__ */ createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ createElement(Label, { htmlFor: "workflow-agent" }, t("workflows.agent")), /* @__PURE__ */ createElement("select", { id: "workflow-agent", value: agent, disabled: saving, onChange: (event) => setAgent(event.target.value), className: "h-9 w-full rounded-md border border-input bg-field-page px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]" }, agents.length === 0 && /* @__PURE__ */ createElement("option", { value: "" }, t("workflows.noCatalogue")), agents.map((item) => /* @__PURE__ */ createElement("option", { key: item.name, value: item.name }, labelOf(item.name)))), /* @__PURE__ */ createElement("p", { className: "text-xs text-muted-foreground" }, t("workflows.agentHint"))), error && /* @__PURE__ */ createElement("p", { className: "text-sm text-destructive" }, error)), /* @__PURE__ */ createElement(DialogFooter, null, /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", onClick: () => setOpen(false), disabled: saving }, t("common.cancel")), /* @__PURE__ */ createElement(Button, { type: "submit", disabled: saving || name.trim().length === 0 || !agent }, saving ? t("workflows.creating") : t("workflows.create"))))))));
}
export {
  WorkflowsPage
};
