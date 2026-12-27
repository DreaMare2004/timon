import {
  t
} from "/api/ui/plugin-bundles/browser-embedded/client-chunk-DJUSDZ67.js";

// src/pilot-settings.tsx
import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { ModelPickerPopover, pickLabel, SegmentedChoice, toast } from "@timon/system";
import { apiErrorMessage, useBackendCatalog } from "@timon/ui";
var ENDPOINT = "/api/ui/native-browser/pilot-model";
function pilotMode(value) {
  return typeof value === "string" ? value : "model";
}
function pilotModelFilter(backends) {
  return (backend, model) => backends.some((b) => b.id === backend.id && b.models.some((m) => m.slug === model.slug));
}
function pilotStatus(value, backends, picking, modelLabel) {
  if (picking) return t("pilot.statusPicking");
  if (value === "off") return t("pilot.statusOff");
  if (value === "inherit") return t("pilot.statusInherit");
  const backend = backends.find((b) => b.id === value.backend);
  const model = backend?.models.find((m) => m.slug === value.model);
  if (!backend || !model) return t("pilot.statusUnavailable", { model: value.model });
  return t("pilot.statusModel", { provider: backend.label, model: modelLabel ?? model.label });
}
function catalogLabel(catalog, value) {
  if (typeof value !== "object") return void 0;
  const listed = catalog.backends.some((b) => b.id === value.backend && b.models.some((m) => m.slug === value.model));
  return listed ? pickLabel(catalog, value) : void 0;
}
function BrowserPilotSettings() {
  const [view, setView] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(false);
  const catalog = useBackendCatalog(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch(ENDPOINT, { cache: "no-store", credentials: "same-origin" });
      if (!r.ok) {
        setFailed(true);
        return;
      }
      setView(await r.json());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const backends = view?.backends;
  const filter = useMemo(() => pilotModelFilter(backends ?? []), [backends]);
  const save = async (value) => {
    if (!view) return;
    const previous = view;
    setView({ ...view, value });
    setSaving(true);
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value })
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) {
        toast.error(apiErrorMessage(body, t("pilot.saveError")));
        setView(previous);
        return;
      }
      setView(body);
    } catch {
      toast.error(t("pilot.saveError"));
      setView(previous);
    } finally {
      setSaving(false);
    }
  };
  if (failed) return null;
  if (!view) return /* @__PURE__ */ createElement("p", { role: "status", className: "py-4 text-[12px] text-muted-foreground" }, t("pilot.loading"));
  const mode = picking ? "model" : pilotMode(view.value);
  const title = t("pilot.title");
  const choices = [
    { id: "off", label: t("pilot.off") },
    { id: "inherit", label: t("pilot.inherit") },
    { id: "model", label: t("pilot.model") }
  ];
  const onMode = (next) => {
    if (next === "model") {
      setPicking(true);
      setOpen(true);
      return;
    }
    setPicking(false);
    setOpen(false);
    void save(next);
  };
  return /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8", "aria-label": title, "aria-busy": saving, "data-browser-pilot": "" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("span", { className: "text-[13px] font-medium leading-snug" }, title), /* @__PURE__ */ createElement("p", { className: "mt-1 max-w-[65ch] text-[12px] leading-relaxed text-muted-foreground" }, t("pilot.description")), view.value !== "off" && /* @__PURE__ */ createElement("p", { className: "mt-1 text-[11px] text-muted-foreground/80" }, t("pilot.defaultValue", { value: t("pilot.off") }))), /* @__PURE__ */ createElement("div", { className: "flex shrink-0 flex-col items-end gap-2 [&_[data-option]]:whitespace-nowrap" }, /* @__PURE__ */ createElement(SegmentedChoice, { name: "browser-pilot", label: title, options: choices, value: mode, disabled: saving, onChoose: onMode }), mode === "model" && /* @__PURE__ */ createElement(
    ModelPickerPopover,
    {
      value: typeof view.value === "object" ? view.value : null,
      onChange: (pick) => {
        if (!pick) return;
        setPicking(false);
        void save({ backend: pick.backend, model: pick.model });
      },
      filter,
      disabled: saving,
      open,
      onOpenChange: (next) => {
        setOpen(next);
        if (!next) setPicking(false);
      },
      label: t("pilot.pickerLabel"),
      triggerClassName: "w-64 max-w-full"
    }
  ), /* @__PURE__ */ createElement("p", { role: "status", className: "max-w-[40ch] text-right text-[11.5px] leading-snug text-muted-foreground" }, pilotStatus(view.value, view.backends, picking, catalogLabel(catalog, view.value)))));
}
export {
  BrowserPilotSettings,
  pilotMode,
  pilotModelFilter,
  pilotStatus
};
