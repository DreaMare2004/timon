import {
  t
} from "/api/ui/plugin-bundles/dreams/client-chunk-KNVMG3DH.js";

// src/page.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { Badge, responseErrorMessage, Textarea, toast } from "@timon/system";
import { apiErrorMessage, Button, cn, formatRelativeTime } from "@timon/ui";
var TAB_LABELS = {
  active: "ui.tabActive",
  accepted: "ui.tabAccepted",
  snoozed: "ui.tabSnoozed",
  rejected: "ui.tabRejected"
};
var KIND = {
  improve: { icon: "🔧", label: "ui.improve", cls: "border-l-sky-500" },
  opportunity: { icon: "💡", label: "ui.opportunity", cls: "border-l-amber-500" }
};
function DreamsPage() {
  const [tab, setTab] = useState("active");
  const [dreams, setDreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(null);
  const [showInstr, setShowInstr] = useState(false);
  const [instr, setInstr] = useState("");
  const [savingInstr, setSavingInstr] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [togglingEnabled, setTogglingEnabled] = useState(false);
  const openInstr = useCallback(async () => {
    setShowInstr(true);
    try {
      const r = await fetch("/api/ui/dreams/instructions", { cache: "no-store" });
      const j = await r.json();
      setInstr(j.text ?? "");
    } catch {
      toast.error(t("ui.loadInstrError"));
    }
  }, []);
  const saveInstr = useCallback(async () => {
    setSavingInstr(true);
    try {
      const r = await fetch("/api/ui/dreams/instructions", {
        method: "PUT",
        headers: { "content-type": "text/plain; charset=utf-8" },
        body: instr
      });
      if (!r.ok) throw new Error(await responseErrorMessage(r));
      toast.success(t("ui.instrSaved"));
      setShowInstr(false);
    } catch (e) {
      toast.error(String(e.message || e).slice(0, 120));
    } finally {
      setSavingInstr(false);
    }
  }, [instr]);
  const load = useCallback(async (wanted) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/ui/dreams?status=${wanted}`, { cache: "no-store" });
      const j = await r.json();
      setDreams(j.dreams ?? []);
    } catch {
      toast.error(t("ui.loadError"));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load(tab);
  }, [tab, load]);
  const decide = useCallback(async (id, status, snooze_days) => {
    setBusy(id);
    try {
      const r = await fetch(`/api/ui/dreams/${id}/decide`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, snooze_days })
      });
      if (!r.ok) throw new Error(await responseErrorMessage(r));
      const label = status === "accepted" ? t("ui.kept") : status === "rejected" ? t("ui.rejected") : t("ui.snoozed");
      toast.success(t("ui.dreamStatus", { label }));
      setDreams((d) => d.filter((x) => x.id !== id));
    } catch (e) {
      toast.error(String(e.message || e).slice(0, 100));
    } finally {
      setBusy(null);
    }
  }, []);
  const runNow = useCallback(async () => {
    setRunning(true);
    toast(t("ui.dreamingToast"));
    try {
      const r = await fetch("/api/ui/dreams/run", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(apiErrorMessage(j, t("ui.failed")));
      toast.success(t("ui.dreamDone", { improve: j.improve ?? 0, opportunity: j.opportunity ?? 0 }));
      if (tab === "active") void load("active");
    } catch (e) {
      toast.error(String(e.message || e).slice(0, 120));
    } finally {
      setRunning(false);
    }
  }, [tab, load]);
  useEffect(() => {
    fetch("/api/ui/dreams/config", { cache: "no-store" }).then((r) => r.json()).then((j) => setEnabled(j.enabled !== false)).catch(() => {
    });
  }, []);
  const toggleEnabled = useCallback(async () => {
    const next = !enabled;
    setTogglingEnabled(true);
    try {
      const r = await fetch("/api/ui/dreams/config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: next })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(apiErrorMessage(j, t("ui.failed")));
      setEnabled(j.enabled !== false);
      toast.success(next ? t("ui.dreamingEnabled") : t("ui.dreamingDisabled"));
    } catch (e) {
      toast.error(String(e.message || e).slice(0, 120));
    } finally {
      setTogglingEnabled(false);
    }
  }, [enabled]);
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0 flex-col bg-background" }, /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 bg-background px-4 py-2.5" }, /* @__PURE__ */ createElement("h1", { className: "mr-2 text-sm font-semibold" }, "🌙 ", t("heading")), /* @__PURE__ */ createElement("div", { className: "inline-flex gap-0.5 rounded-md border border-border bg-muted/30 p-0.5" }, ["active", "accepted", "snoozed", "rejected"].map((id) => /* @__PURE__ */ createElement(
    "button",
    {
      key: id,
      onClick: () => setTab(id),
      className: cn(
        "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
        tab === id ? "bg-field-page shadow-sm" : "text-muted-foreground hover:text-foreground"
      )
    },
    t(TAB_LABELS[id])
  ))), /* @__PURE__ */ createElement("div", { className: "ml-auto flex items-center gap-2" }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: toggleEnabled,
      disabled: togglingEnabled,
      title: enabled ? t("ui.toggleOnTitle") : t("ui.toggleOffTitle"),
      className: cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-50",
        enabled ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/15" : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
      )
    },
    /* @__PURE__ */ createElement("span", { className: cn("size-1.5 rounded-full", enabled ? "bg-emerald-400" : "bg-muted-foreground/50") }),
    enabled ? t("ui.dreamingOn") : t("ui.dreamingOff")
  ), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "outline", onClick: () => showInstr ? setShowInstr(false) : void openInstr() }, "⚙️ ", t("ui.instructions")), /* @__PURE__ */ createElement(Button, { size: "sm", onClick: runNow, disabled: running, className: "font-semibold" }, running ? t("ui.dreaming") : t("ui.dreamNow")))), showInstr && /* @__PURE__ */ createElement("div", { className: "bg-muted/20 px-4 py-3" }, /* @__PURE__ */ createElement("div", { className: "mx-auto max-w-3xl" }, /* @__PURE__ */ createElement("p", { className: "mb-2 text-[12px] text-muted-foreground" }, t("ui.instrHelp1"), " ", /* @__PURE__ */ createElement("code", null, "## General"), " / ", /* @__PURE__ */ createElement("code", null, "## Improvements"), " / ", /* @__PURE__ */ createElement("code", null, "## Opportunities"), ". ", t("ui.instrHelp2")), /* @__PURE__ */ createElement(
    Textarea,
    {
      value: instr,
      onChange: (e) => setInstr(e.target.value),
      rows: 12,
      className: "font-mono text-[12px]",
      placeholder: t("loading")
    }
  ), /* @__PURE__ */ createElement("div", { className: "mt-2 flex items-center gap-2" }, /* @__PURE__ */ createElement(Button, { size: "sm", onClick: saveInstr, disabled: savingInstr, className: "font-semibold" }, savingInstr ? t("ui.saving") : t("save")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "ghost", onClick: () => setShowInstr(false) }, t("close"))))), /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1 overflow-auto" }, /* @__PURE__ */ createElement("div", { className: "mx-auto max-w-3xl px-4 py-5" }, tab === "active" && /* @__PURE__ */ createElement("p", { className: "mb-4 text-[12px] text-muted-foreground" }, t("ui.activeHelp")), loading ? /* @__PURE__ */ createElement("p", { className: "text-[13px] text-muted-foreground" }, t("loading")) : dreams.length === 0 ? /* @__PURE__ */ createElement("p", { className: "text-[13px] text-muted-foreground" }, tab === "active" ? t("ui.noneActive") : t("ui.nothingHere")) : /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-3" }, dreams.map((d) => {
    const k = KIND[d.kind];
    const sources = (() => {
      try {
        return JSON.parse(d.sources || "[]");
      } catch {
        return [];
      }
    })();
    return /* @__PURE__ */ createElement("div", { key: d.id, className: cn("rounded-md border border-l-4 bg-card p-3.5 shadow-sm", k.cls) }, /* @__PURE__ */ createElement("div", { className: "mb-1.5 flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement(Badge, { variant: "outline", className: "text-[10px]" }, k.icon, " ", t(k.label)), d.project && /* @__PURE__ */ createElement(Badge, { variant: "secondary", className: "text-[10px]" }, d.project), d.effort && /* @__PURE__ */ createElement(Badge, { variant: "outline", className: "text-[10px]" }, t("ui.effort"), " ", d.effort), d.conviction != null && /* @__PURE__ */ createElement("span", { className: "text-[10px] text-muted-foreground" }, t("ui.conviction"), " ", d.conviction, "/100"), /* @__PURE__ */ createElement("span", { className: "ml-auto text-[10px] text-muted-foreground" }, formatRelativeTime(d.created_at))), /* @__PURE__ */ createElement("h3", { className: "text-[14px] font-semibold leading-snug" }, d.title), /* @__PURE__ */ createElement("p", { className: "mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90" }, d.body), d.rationale && /* @__PURE__ */ createElement("p", { className: "mt-1.5 text-[12px] italic text-muted-foreground" }, "→ ", d.rationale), sources.length > 0 && /* @__PURE__ */ createElement("div", { className: "mt-2 flex flex-wrap gap-2" }, sources.map((u, i) => /* @__PURE__ */ createElement("a", { key: i, href: u, target: "_blank", rel: "noreferrer", className: "text-[11px] text-sky-500 underline underline-offset-2 hover:text-sky-400" }, t("ui.source"), " ", i + 1))), tab === "active" && /* @__PURE__ */ createElement("div", { className: "mt-3 flex items-center gap-2" }, /* @__PURE__ */ createElement(Button, { size: "sm", variant: "default", disabled: busy === d.id, onClick: () => decide(d.id, "accepted") }, t("ui.keep")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "outline", disabled: busy === d.id, onClick: () => decide(d.id, "snoozed", 14) }, t("ui.snooze")), /* @__PURE__ */ createElement(Button, { size: "sm", variant: "ghost", disabled: busy === d.id, onClick: () => decide(d.id, "rejected"), className: "text-muted-foreground" }, t("ui.reject"))));
  })))));
}
export {
  DreamsPage as default
};
