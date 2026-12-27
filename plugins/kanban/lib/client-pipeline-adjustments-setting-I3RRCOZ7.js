import {
  onProjectDefaultChanged,
  readList,
  storedDefault
} from "/api/ui/plugin-bundles/kanban/client-chunk-D2DWIV7R.js";
import {
  AddProof,
  AgentFields,
  AssigneeField,
  Canvas,
  ContractFields,
  DeadlineField,
  HumanInstructionsField,
  IssueLines,
  PassWhenField,
  ProofRow,
  RepositoryField,
  defaultRepositoryOf,
  listKanbanPipelines,
  listPipelineAdjustments,
  orderPipelines,
  pipelineName,
  proofText,
  resetPipelineAdjustment,
  runnerText,
  savePipelineAdjustment,
  setPassWhen,
  setRepository,
  stepTitle
} from "/api/ui/plugin-bundles/kanban/client-chunk-CBQQWC4J.js";
import {
  Scope
} from "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";
import {
  RotateCcw
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/pipeline-adjustments-setting.tsx
import { createElement, Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  InspectorSelect,
  useCan
} from "@timon/system";
import { Button, cn, Dialog, DialogContent, DialogDescription, DialogTitle, t, useProjectSettings } from "@timon/ui";

// src/pipeline-adjustment-model.ts
import { REPOSITORY_KIND } from "@timon/system";
var ADJUSTABLE_STEP_FIELDS = [
  "instructions",
  "output",
  "proof",
  "passWhen",
  "repository",
  "maxIterations",
  "maxVisits",
  "backend",
  "model",
  "fallbackBackend",
  "fallbackModel",
  "onFail",
  "config",
  "assignee",
  "deadlineHours"
];
function sameJson(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}
function adjustedStep(step, patch) {
  if (!patch || !Object.keys(patch).length) return step;
  const out = { ...step };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = structuredClone(value);
  }
  const next = out;
  if (step.agentType !== void 0 && next.repository) next.kind = REPOSITORY_KIND[next.repository];
  return next;
}
function adjustedPipeline(pipeline, steps) {
  return { ...pipeline, steps: pipeline.steps.map((s) => adjustedStep(s, steps[s.id])) };
}
function patchOf(base, edited) {
  const patch = {};
  const b = base;
  const e = edited;
  for (const key of ADJUSTABLE_STEP_FIELDS) {
    if (sameJson(b[key], e[key])) continue;
    patch[key] = e[key] === void 0 ? null : structuredClone(e[key]);
  }
  return patch;
}
function withStepPatch(steps, stepId, patch) {
  const next = { ...steps };
  if (Object.keys(patch).length) next[stepId] = patch;
  else delete next[stepId];
  return next;
}
function resetField(steps, stepId, field) {
  const { [field]: _gone, ...rest } = steps[stepId] ?? {};
  return withStepPatch(steps, stepId, rest);
}
function adjustedFields(steps, stepId) {
  const patch = steps[stepId] ?? {};
  return ADJUSTABLE_STEP_FIELDS.filter((f) => f in patch);
}
function adjustedStepIds(steps) {
  return new Set(Object.entries(steps).filter(([, p]) => Object.keys(p).length > 0).map(([id]) => id));
}
function fieldValueText(step, field) {
  const value = step[field];
  if (value === void 0 || value === null || value === "") return null;
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (field === "output") return Object.keys(value).join(", ") || null;
  if (field === "proof") return value.map((p) => p.id).join(", ") || null;
  if (field === "passWhen") return value.rule;
  return JSON.stringify(value);
}
function placeAdjustmentIssues(issues, steps) {
  return issues.map((issue) => {
    const [head, id, ...rest] = issue.path;
    const index = head === "steps" && typeof id === "string" ? steps.findIndex((s) => s.id === id) : -1;
    return index >= 0 ? { ...issue, path: ["steps", index, ...rest] } : issue;
  });
}

// src/pipeline-adjustments-setting.tsx
var NO_EXTENSIONS = { kinds: [], proofs: [] };
var NO_AGENTS = Object.freeze(/* @__PURE__ */ Object.create(null));
var noop = () => {
};
function editorOver(pipeline, stepId, select, readOnly, saving, issues, edit) {
  return {
    pipelines: [pipeline],
    loading: false,
    error: null,
    selected: pipeline,
    select: noop,
    selectedStepId: stepId,
    selectStep: select,
    project: null,
    agents: NO_AGENTS,
    extensions: NO_EXTENSIONS,
    canEdit: !readOnly,
    readOnly,
    reload: async () => {
    },
    dirty: false,
    dirtyIds: [],
    edit,
    save: async () => false,
    discard: noop,
    resolveConflict: async () => false,
    create: noop,
    duplicate: async () => false,
    remove: async () => false,
    saving,
    conflict: false,
    writeError: null,
    issues
  };
}
function AdjustedLine({ field, base, onReset, readOnly }) {
  const value = fieldValueText(base, field);
  return /* @__PURE__ */ createElement("li", { "data-adjusted-field": field, className: "flex items-center gap-2 rounded-md bg-primary/10 px-2.5 py-1.5 text-[12px]" }, /* @__PURE__ */ createElement("span", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ createElement("span", { className: "font-medium" }, t(`kanbanPipelines.adjust.field.${field}`)), /* @__PURE__ */ createElement("span", { className: "truncate text-[11.5px] text-muted-foreground" }, value === null ? t("kanbanPipelines.adjust.pipelineNone") : t("kanbanPipelines.adjust.pipelineValue", { value }))), !readOnly && /* @__PURE__ */ createElement(
    Button,
    {
      type: "button",
      size: "sm",
      variant: "ghost",
      "data-adjusted-reset": field,
      onClick: onReset,
      "aria-label": t("kanbanPipelines.adjust.resetField", { field: t(`kanbanPipelines.adjust.field.${field}`) })
    },
    /* @__PURE__ */ createElement(RotateCcw, { "aria-hidden": true }),
    t("kanbanPipelines.adjust.reset")
  ));
}
function AdjustmentInspector({ editor, pipeline, base, steps, onSteps, readOnly }) {
  const step = pipeline.steps.find((s) => s.id === editor.selectedStepId) ?? pipeline.steps[0];
  const baseStep = base.steps.find((s) => s.id === step?.id);
  if (!step || !baseStep) return null;
  const changed = adjustedFields(steps, step.id);
  const patch = (next) => editor.edit({ name: pipeline.name, steps: pipeline.steps.map((s) => s.id === step.id ? next : s) });
  const issuesOf = (...prefixes) => editor.issues.filter((i) => i.path[0] === "steps" && pipeline.steps[i.path[1]]?.id === step.id && prefixes.some((p) => String(i.path[2]) === p));
  const chain = step.scope === "part" && step.createdBy === "daemon";
  const ruled = (id) => step.agentType !== void 0 && (id === "review_verdict" || id === "approved_by_human");
  return /* @__PURE__ */ createElement(
    "aside",
    {
      "data-adjustment-inspector": step.id,
      "aria-label": t("kanbanPipelines.inspector.label"),
      className: "flex w-full flex-none flex-col gap-4 rounded-xl bg-card p-3 pane-wide:w-80 pane-wide:overflow-y-auto pane-wide:p-4"
    },
    /* @__PURE__ */ createElement("fieldset", { disabled: editor.saving, className: "contents" }, /* @__PURE__ */ createElement("header", { className: "flex flex-col gap-0.5" }, /* @__PURE__ */ createElement("span", { className: "text-[14px] font-semibold" }, stepTitle(step)), /* @__PURE__ */ createElement("span", { "data-adjust-runner": true, className: "text-[11.5px] text-muted-foreground" }, step.kind === "human" ? t("kanbanPipelines.agentType.person") : runnerText(step, NO_AGENTS)), /* @__PURE__ */ createElement("span", { className: "text-[11.5px] text-muted-foreground/80" }, t("kanbanPipelines.adjust.fixed"))), changed.length > 0 && /* @__PURE__ */ createElement("ul", { "data-adjusted-fields": true, className: "m-0 flex list-none flex-col gap-1 p-0" }, changed.map((field) => /* @__PURE__ */ createElement(AdjustedLine, { key: field, field, base: baseStep, readOnly, onReset: () => onSteps(resetField(steps, step.id, field)) }))), !chain ? /* @__PURE__ */ createElement("p", { className: "m-0 text-[12px] text-muted-foreground" }, t("kanbanPipelines.adjust.notAdjustable")) : /* @__PURE__ */ createElement(Fragment, null, step.agentType !== void 0 && /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
      RepositoryField,
      {
        value: step.repository ?? defaultRepositoryOf(step.agentType),
        issues: issuesOf("repository", "kind"),
        onChange: (r) => patch(setRepository(step, r))
      }
    ), /* @__PURE__ */ createElement(PassWhenField, { step, issues: issuesOf("passWhen"), onChange: (p) => patch(setPassWhen(step, p)) })), step.kind === "human" ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(AssigneeField, { editor, pipeline, step }), /* @__PURE__ */ createElement(DeadlineField, { editor, pipeline, step }), /* @__PURE__ */ createElement(HumanInstructionsField, { editor, pipeline, step })) : /* @__PURE__ */ createElement(AgentFields, { editor, pipeline, step }), /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t("kanbanPipelines.inspector.handsOver")), /* @__PURE__ */ createElement(ContractFields, { editor, pipeline, step })), /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t("kanbanPipelines.leavesWhen")), step.proof.map((proof, i) => {
      const { key, vars } = proofText(proof);
      const body = /* @__PURE__ */ createElement("span", { className: "font-medium" }, t(key, vars));
      return ruled(proof.id) || readOnly ? /* @__PURE__ */ createElement("p", { key: `${i}:${proof.id}`, "data-proof": proof.id, className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, body) : /* @__PURE__ */ createElement("div", { key: `${i}:${proof.id}`, "data-proof": proof.id, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement(
        ProofRow,
        {
          editor,
          pipeline,
          step,
          index: i,
          otherwise: t("kanbanPipelines.library.otherwise"),
          issues: issuesOf("proof")
        },
        body
      ));
    }), !readOnly && /* @__PURE__ */ createElement(AddProof, { editor, pipeline, step }))))
  );
}
function AdjustmentsDialog({ project, pipelines, stored, canWrite, onClose, onSaved }) {
  const [pipelineId, setPipelineId] = useState(() => pipelines.find((p) => stored.has(p.id))?.id ?? pipelines[0]?.id ?? "");
  const base = pipelines.find((p) => p.id === pipelineId) ?? null;
  const [steps, setSteps] = useState(() => stored.get(pipelineId) ?? {});
  const [stepId, setStepId] = useState(() => base?.steps[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [issues, setIssues] = useState([]);
  const dirty = JSON.stringify(steps) !== JSON.stringify(stored.get(pipelineId) ?? {});
  const readOnly = !canWrite;
  const pick = (id) => {
    setPipelineId(id);
    setSteps(stored.get(id) ?? {});
    setStepId(pipelines.find((p) => p.id === id)?.steps[0]?.id ?? "");
    setError(null);
    setIssues([]);
  };
  const shown = useMemo(() => base ? adjustedPipeline(base, steps) : null, [base, steps]);
  const editor = useMemo(() => {
    if (!shown || !base) return null;
    return editorOver(shown, stepId, setStepId, readOnly, saving, placeAdjustmentIssues(issues, shown.steps), ({ steps: next }) => {
      if (readOnly) return;
      const edited = next.find((s) => s.id === stepId);
      const original = base.steps.find((s) => s.id === stepId);
      if (edited && original) setSteps((all) => withStepPatch(all, stepId, patchOf(original, edited)));
    });
  }, [shown, base, stepId, readOnly, saving, issues]);
  const canvasEditor = useMemo(() => editor ? { ...editor, readOnly: true, canEdit: false } : null, [editor]);
  const save = async () => {
    if (!base || readOnly || saving) return;
    setSaving(true);
    try {
      const written = await savePipelineAdjustment(project, base.id, steps);
      if (!written.ok) {
        setError(written.error);
        setIssues(written.issues);
        return;
      }
      setError(null);
      setIssues([]);
      setSteps(written.steps);
      onSaved(base.id, written.steps);
    } finally {
      setSaving(false);
    }
  };
  const resetAll = async () => {
    if (!base || readOnly || saving) return;
    setSaving(true);
    try {
      const gone = await resetPipelineAdjustment(project, base.id);
      if (!gone.ok) {
        setError(gone.error);
        return;
      }
      setError(null);
      setIssues([]);
      setSteps({});
      onSaved(base.id, {});
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement(
    DialogContent,
    {
      "data-pipeline-adjustments-dialog": project,
      className: "flex max-h-[90vh] w-[min(1100px,95vw)] max-w-none flex-col gap-3 overflow-hidden p-3 [container-type:inline-size] sm:p-6"
    },
    /* @__PURE__ */ createElement(DialogTitle, null, t("kanbanPipelines.adjust.title")),
    /* @__PURE__ */ createElement(DialogDescription, null, t("kanbanPipelines.adjust.description", { project })),
    !pipelines.length ? /* @__PURE__ */ createElement("p", { className: "m-0 text-[12.5px] text-muted-foreground" }, t("kanbanPipelines.adjust.none")) : /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement(
      InspectorSelect,
      {
        "data-adjust-pipeline": true,
        "aria-label": t("kanbanPipelines.adjust.pipeline"),
        value: pipelineId,
        className: cn("w-64 max-w-full"),
        disabled: saving,
        onChange: (e) => pick(e.target.value)
      },
      pipelines.map((p) => /* @__PURE__ */ createElement("option", { key: p.id, value: p.id }, stored.has(p.id) ? t("kanbanPipelines.adjust.pipelineAdjusted", { name: p.name }) : p.name))
    ), readOnly && /* @__PURE__ */ createElement("span", { className: "text-[11.5px] text-muted-foreground" }, t("kanbanPipelines.adjust.noRight"))), error && /* @__PURE__ */ createElement("p", { role: "alert", "data-adjust-error": true, className: "m-0 rounded-lg bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive" }, error), /* @__PURE__ */ createElement(IssueLines, { issues: issues.filter((i) => i.path[0] !== "steps") }), shown && editor && canvasEditor && /* @__PURE__ */ createElement("div", { className: "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl bg-muted/40 p-1.5 pane-wide:flex-row pane-wide:overflow-hidden pane-wide:p-3" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-none pane-wide:flex-1 pane-wide:overflow-auto" }, /* @__PURE__ */ createElement(Canvas, { pipeline: shown, editor: canvasEditor, adjusted: adjustedStepIds(steps) })), /* @__PURE__ */ createElement(AdjustmentInspector, { editor, pipeline: shown, base, steps, onSteps: setSteps, readOnly }))),
    /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, canWrite && stored.has(pipelineId) && /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "ghost", "data-adjust-reset-all": true, disabled: saving, onClick: () => void resetAll(), className: "mr-auto" }, t("kanbanPipelines.adjust.resetAll")), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "ghost", onClick: onClose }, t("kanbanPipelines.adjust.close")), canWrite && /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", "data-adjust-save": true, disabled: !dirty || saving, onClick: () => void save() }, t(saving ? "kanbanPipelines.edit.saving" : "kanbanPipelines.edit.save")))
  ));
}
function PipelineAdjustmentsSetting() {
  const settings = useProjectSettings();
  const project = settings?.project ?? null;
  const canPipelines = useCan("kanban-pipelines:manage") === true;
  const canProjects = useCan("projects:manage") === true;
  const canWrite = canPipelines && canProjects;
  const [pipelines, setPipelines] = useState(null);
  const [stored, setStored] = useState(/* @__PURE__ */ new Map());
  const [projectDefault, setProjectDefault] = useState(null);
  const [open, setOpen] = useState(false);
  const reload = useCallback(async () => {
    if (!project) return;
    const [listed, adjustments, seen] = await Promise.all([listKanbanPipelines(), listPipelineAdjustments(project), readList(project)]);
    setPipelines(listed.ok ? orderPipelines(listed.value).mine : []);
    setStored(adjustments.ok ? new Map([...adjustments.value].map(([id2, a]) => [id2, a.steps])) : /* @__PURE__ */ new Map());
    const id = storedDefault(seen?.projectDefault ?? null);
    setProjectDefault(id ? seen?.pipelines.find((p) => p.id === id) ?? null : null);
  }, [project]);
  useEffect(() => {
    void reload();
  }, [reload]);
  useEffect(() => onProjectDefaultChanged((changed) => {
    if (changed === project) void reload();
  }), [project, reload]);
  if (!project || pipelines === null) return null;
  const count = [...stored.keys()].filter((id) => pipelines.some((p) => p.id === id)).length;
  const defaultAdjusted = !!projectDefault && stored.has(projectDefault.id) && pipelines.some((p) => p.id === projectDefault.id);
  const parts = projectDefault ? [t(defaultAdjusted ? "kanbanPipelines.adjust.rowDefaultAdjusted" : "kanbanPipelines.adjust.rowDefaultAsWritten", { name: pipelineName(projectDefault) })] : [];
  if (count > (defaultAdjusted ? 1 : 0)) parts.push(t("kanbanPipelines.adjust.rowAdjusted", { count }));
  if (!parts.length) parts.push(t("kanbanPipelines.adjust.rowNone"));
  return /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement("div", { "data-pipeline-adjustments": project, className: "flex min-w-0 items-center gap-2 rounded-md px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "text-[12.5px] font-medium text-foreground" }, t("kanbanPipelines.adjust.rowTitle")), /* @__PURE__ */ createElement(
    "div",
    {
      "data-pipeline-adjustments-status": count,
      "data-pipeline-adjustments-default": projectDefault ? String(defaultAdjusted) : void 0,
      className: "truncate text-[11px] text-muted-foreground"
    },
    parts.join(" · ")
  ), /* @__PURE__ */ createElement(
    "a",
    {
      href: `/kanban/pipelines?project=${encodeURIComponent(project)}`,
      "data-pipeline-adjustments-page": true,
      className: "text-[11px] font-medium text-primary hover:underline"
    },
    t("kanbanPipelines.adjust.openPage")
  )), /* @__PURE__ */ createElement(Button, { type: "button", variant: "outline", size: "sm", "data-pipeline-adjustments-open": true, onClick: () => setOpen(true), className: "shrink-0" }, t("kanbanPipelines.adjust.open")), open && /* @__PURE__ */ createElement(
    AdjustmentsDialog,
    {
      project,
      pipelines,
      stored,
      canWrite,
      onClose: () => setOpen(false),
      onSaved: (id, steps) => setStored((all) => {
        const next = new Map(all);
        if (Object.keys(steps).length) next.set(id, steps);
        else next.delete(id);
        return next;
      })
    }
  )));
}
export {
  PipelineAdjustmentsSetting
};
