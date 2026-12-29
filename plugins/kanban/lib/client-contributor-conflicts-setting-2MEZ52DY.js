import {
  readContributorConflicts,
  writeContributorConflicts
} from "/api/ui/plugin-bundles/kanban/client-chunk-E5FJKOHE.js";
import {
  onIntegrationChanged
} from "/api/ui/plugin-bundles/kanban/client-chunk-2DJRN5I4.js";
import {
  Scope
} from "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";

// src/contributor-conflicts-setting.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { Button, cn, Dialog, DialogContent, DialogDescription, DialogTitle, t, useProjectSettings } from "@timon/ui";
var MODES = ["ask", "resolve"];
function ModeDialog({ project, current, onClose, onSaved }) {
  const [mode, setMode] = useState(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const save = async () => {
    if (mode === current) {
      onClose();
      return;
    }
    setSaving(true);
    setError(null);
    const out = await writeContributorConflicts(project, mode);
    setSaving(false);
    if (out.ok) onSaved(out.value);
    else setError(out.message);
  };
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement(DialogContent, { "data-contributor-conflicts-dialog": "", className: "max-w-[460px]" }, /* @__PURE__ */ createElement(DialogTitle, { className: "text-sm" }, t("contributorConflicts.dialogTitle", { project })), /* @__PURE__ */ createElement(DialogDescription, { className: "sr-only" }, t("contributorConflicts.title")), /* @__PURE__ */ createElement("div", { role: "radiogroup", "aria-label": t("contributorConflicts.title"), className: "flex flex-col gap-1.5" }, MODES.map((m) => /* @__PURE__ */ createElement(
    "button",
    {
      key: m,
      type: "button",
      role: "radio",
      "aria-checked": mode === m,
      "data-contributor-conflicts-mode": m,
      onClick: () => setMode(m),
      className: cn(
        "flex flex-col items-start gap-0.5 rounded-lg px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        mode === m ? "bg-primary/10 text-foreground" : "bg-muted/40 text-foreground hover:bg-muted/70"
      )
    },
    /* @__PURE__ */ createElement("span", { className: "text-[12.5px] font-medium" }, t(`contributorConflicts.mode.${m}`)),
    /* @__PURE__ */ createElement("span", { className: "text-[11.5px] text-muted-foreground" }, t(`contributorConflicts.hint.${m}`))
  ))), error && /* @__PURE__ */ createElement("p", { "data-contributor-conflicts-error": "", className: "text-[11.5px] text-red-600 dark:text-red-400" }, error), /* @__PURE__ */ createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement(Button, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("contributorConflicts.cancel")), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", onClick: () => {
    void save();
  }, disabled: saving }, /* @__PURE__ */ createElement("span", { "data-contributor-conflicts-save": "" }, saving ? t("contributorConflicts.saving") : t("contributorConflicts.save"))))));
}
function ContributorConflictsSetting() {
  const settings = useProjectSettings();
  const project = settings?.project ?? null;
  const [mode, setMode] = useState(null);
  const [editing, setEditing] = useState(false);
  const reload = useCallback(async () => {
    if (!project) {
      setMode(null);
      return;
    }
    const out = await readContributorConflicts(project);
    setMode(out.ok ? out.value : null);
  }, [project]);
  useEffect(() => {
    void reload();
  }, [reload]);
  useEffect(() => project ? onIntegrationChanged(project, () => {
    void reload();
  }) : void 0, [project, reload]);
  if (!project || mode === null) return null;
  return /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement("div", { "data-contributor-conflicts": project, className: "flex min-w-0 items-center gap-2 rounded-md px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "text-[12.5px] font-medium text-foreground" }, t("contributorConflicts.title")), /* @__PURE__ */ createElement("div", { "data-contributor-conflicts-status": mode, className: "truncate text-[11px] text-muted-foreground" }, t(`contributorConflicts.mode.${mode}`))), /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", size: "sm", onClick: () => setEditing(true), className: "shrink-0" }, /* @__PURE__ */ createElement("span", { "data-contributor-conflicts-configure": "" }, t("contributorConflicts.configure"))), editing && /* @__PURE__ */ createElement(
    ModeDialog,
    {
      project,
      current: mode,
      onClose: () => setEditing(false),
      onSaved: (next) => {
        setMode(next);
        setEditing(false);
      }
    }
  )));
}
export {
  ContributorConflictsSetting
};
