import {
  fallbackLabel,
  handOff,
  handoffHref,
  isExpired,
  parseKanbanProposal,
  pipelineDiff,
  proposedPipelineView,
  templateDiff
} from "/api/ui/plugin-bundles/kanban/client-chunk-O7QAUVME.js";
import {
  AssigneeName,
  Canvas,
  agentTypeLabel,
  defaultRepositoryOf,
  modelText,
  proofText,
  runnerText,
  stepTitle,
  templateBody,
  visitBudget
} from "/api/ui/plugin-bundles/kanban/client-chunk-CBQQWC4J.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/kanban-proposal-kind.tsx
import { createElement as createElement2 } from "react";
import { scopedToPackage } from "@timon/system";
import { t as t2 } from "@timon/ui";

// src/kanban-proposal-preview.tsx
import { createElement, Fragment } from "react";
import { isDaemonRunKind, isPluginStepKind } from "@timon/system";
import { t } from "@timon/ui";
var noop = () => {
};
var NO_EXTENSIONS = { kinds: [], proofs: [] };
function readOnlyEditor(pipeline) {
  return {
    pipelines: [pipeline],
    loading: false,
    error: null,
    selected: pipeline,
    select: noop,
    selectedStepId: null,
    selectStep: noop,
    project: null,
    agents: {},
    extensions: NO_EXTENSIONS,
    canEdit: false,
    readOnly: true,
    reload: async () => {
    },
    dirty: false,
    dirtyIds: [],
    edit: noop,
    save: async () => false,
    discard: noop,
    resolveConflict: async () => false,
    create: noop,
    duplicate: async () => false,
    remove: async () => false,
    saving: false,
    conflict: false,
    writeError: null,
    issues: []
  };
}
function Block({ title, children }) {
  return /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement("h4", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, title), children);
}
function Line({ children, ...data }) {
  return /* @__PURE__ */ createElement("p", { ...data, className: "m-0 rounded-md bg-muted/50 px-2.5 py-1.5 text-[12px] [overflow-wrap:anywhere]" }, children);
}
function fieldText(field) {
  return field.type === "enum" ? t("kanbanPipelines.fieldType.enumOf", { values: field.values.join(" · ") }) : t(`kanbanPipelines.fieldType.${field.type}`);
}
function Fallback({ choice }) {
  const label = fallbackLabel(choice);
  return label ? /* @__PURE__ */ createElement("span", { "data-proposal-fallback": true }, " · ", t(label.key, label.vars)) : null;
}
function Expired({ proposal }) {
  return isExpired(proposal) ? /* @__PURE__ */ createElement("p", { "data-proposal-expired": true, className: "m-0 text-[11.5px] text-muted-foreground" }, t("kanbanPipelines.proposal.expired")) : null;
}
function PipelineChanges({ proposal }) {
  if (proposal.op !== "update" || !proposal.before) return null;
  const diff = pipelineDiff(proposal.before, proposal.proposed);
  const lines = [];
  if (diff.renamed) lines.push({ key: "renamed", text: t("kanbanPipelines.proposal.renamed", { from: proposal.before.name }) });
  if (diff.added.length) lines.push({ key: "added", text: t("kanbanPipelines.proposal.added", { steps: diff.added.join(", ") }) });
  if (diff.removed.length) lines.push({ key: "removed", text: t("kanbanPipelines.proposal.removed", { steps: diff.removed.join(", ") }) });
  if (diff.changed.length) lines.push({ key: "changed", text: t("kanbanPipelines.proposal.changed", { steps: diff.changed.join(", ") }) });
  if (diff.landing) lines.push({ key: "landing", text: t("kanbanPipelines.proposal.landingChanged") });
  if (!diff.added.length && !diff.removed.length && !diff.changed.length) lines.push({ key: "same", text: t("kanbanPipelines.proposal.stepsUnchanged") });
  return /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.proposal.changes", { version: proposal.baseVersion ?? proposal.before.version }) }, lines.map((line) => /* @__PURE__ */ createElement(Line, { key: line.key, "data-proposal-diff": line.key }, line.text)));
}
function runsText(step) {
  if (step.kind === "human") return /* @__PURE__ */ createElement(AssigneeName, { assignee: step.assignee, card: true });
  if (isPluginStepKind(step.kind) || isDaemonRunKind(step.kind)) return t("kanbanPipelines.runnerDaemon");
  return runnerText(step, {});
}
function PipelineProposalPreview({ proposal }) {
  const pipeline = proposedPipelineView(proposal);
  return /* @__PURE__ */ createElement("div", { "data-kanban-proposal": "pipeline", className: "flex min-w-0 flex-col gap-3 text-[13px]" }, /* @__PURE__ */ createElement(PipelineChanges, { proposal }), /* @__PURE__ */ createElement("div", { "data-proposal-canvas": true, className: "max-h-[440px] overflow-auto rounded-lg bg-muted/30 [container-type:inline-size]" }, /* @__PURE__ */ createElement(Canvas, { pipeline, editor: readOnlyEditor(pipeline) })), /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.proposal.steps") }, pipeline.steps.map((step) => {
    const agentRun = step.kind !== "human" && !isDaemonRunKind(step.kind);
    return /* @__PURE__ */ createElement(Line, { key: step.id, "data-proposal-step": step.id }, /* @__PURE__ */ createElement("span", { className: "font-medium" }, stepTitle(step)), " · ", runsText(step), agentRun && /* @__PURE__ */ createElement(Fragment, null, " · ", t("kanbanPipelines.proposal.models", { models: modelText(step) })), agentRun && /* @__PURE__ */ createElement(Fallback, { choice: step }), step.scope === "part" && /* @__PURE__ */ createElement(Fragment, null, " · ", t("kanbanPipelines.badge.visits", { max: visitBudget(step) })));
  })), proposal.remoteSteps.length > 0 && /* @__PURE__ */ createElement("p", { "data-proposal-remote": true, className: "m-0 rounded-md bg-[hsl(var(--warning)/0.12)] px-2.5 py-1.5 text-[12px]" }, t("kanbanPipelines.proposal.remoteWrites", { steps: proposal.remoteSteps.join(", ") })), /* @__PURE__ */ createElement(Expired, { proposal }));
}
function TemplateProposalPreview({ proposal }) {
  const tpl = proposal.proposed;
  const human = tpl.executor === "human";
  const changed = proposal.op === "update" && proposal.before ? templateDiff(proposal.before, tpl) : null;
  const fields = Object.entries(tpl.output ?? {});
  const models = [tpl.backend, tpl.model].filter(Boolean).join(" · ") || t("kanbanPipelines.inspector.modelFromAgent");
  return /* @__PURE__ */ createElement("div", { "data-kanban-proposal": "step", className: "flex min-w-0 flex-col gap-3 text-[13px]" }, changed && /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.proposal.changes", { version: proposal.baseVersion ?? proposal.before?.version ?? 0 }) }, /* @__PURE__ */ createElement(Line, { "data-proposal-diff": "fields" }, changed.length ? t("kanbanPipelines.proposal.fieldsChanged", { fields: changed.join(", ") }) : t("kanbanPipelines.proposal.fieldsUnchanged"))), /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.agentType.label") }, /* @__PURE__ */ createElement(Line, { "data-proposal-runs": tpl.executor }, human ? /* @__PURE__ */ createElement(AssigneeName, { assignee: tpl.assignee, card: true }) : /* @__PURE__ */ createElement(Fragment, null, tpl.agentType !== void 0 && tpl.kind === void 0 ? /* @__PURE__ */ createElement(Fragment, null, agentTypeLabel(tpl.agentType), " · ", t(`kanbanPipelines.repository.option.${tpl.repository ?? defaultRepositoryOf(tpl.agentType)}`)) : /* @__PURE__ */ createElement(Fragment, null, t(`kanbanPipelines.kind.${tpl.kind ?? "code"}`), " · ", runnerText({ role: tpl.runner?.role ?? tpl.kind ?? "code", agent: tpl.runner?.agent }, {})), " · ", t("kanbanPipelines.proposal.models", { models }), /* @__PURE__ */ createElement(Fallback, { choice: tpl })))), tpl.instructions && /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.inspector.instructions") }, /* @__PURE__ */ createElement("p", { className: "m-0 line-clamp-6 whitespace-pre-wrap rounded-md bg-muted/50 px-2.5 py-1.5 text-[12px] text-muted-foreground" }, tpl.instructions)), /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.inspector.handsOver") }, fields.length ? fields.map(([name, field]) => /* @__PURE__ */ createElement(Line, { key: name, "data-output-field": name }, /* @__PURE__ */ createElement("span", { className: "font-medium" }, name), " · ", fieldText(field))) : /* @__PURE__ */ createElement("p", { className: "m-0 text-[12px] text-muted-foreground" }, t("kanbanPipelines.inspector.handsOverEmpty"))), /* @__PURE__ */ createElement(Block, { title: t("kanbanPipelines.leavesWhen") }, tpl.proof.length ? tpl.proof.map((proof, i) => {
    const { key, vars } = proofText(proof);
    return /* @__PURE__ */ createElement(Line, { key: i, "data-proof": proof.id }, t(key, vars));
  }) : /* @__PURE__ */ createElement("p", { className: "m-0 text-[12px] text-muted-foreground" }, t("kanbanPipelines.inspector.noProof"))), /* @__PURE__ */ createElement(Expired, { proposal }));
}

// src/kanban-proposal-kind.tsx
function KanbanProposalPreview({ payload }) {
  const proposal = parseKanbanProposal(payload);
  if (!proposal) return /* @__PURE__ */ createElement2("p", { className: "text-[12.5px] text-muted-foreground" }, t2("layoutProposal.unknownKind"));
  return proposal.target === "pipeline" ? /* @__PURE__ */ createElement2(PipelineProposalPreview, { proposal }) : /* @__PURE__ */ createElement2(TemplateProposalPreview, { proposal });
}
function kanbanProposalTitle(payload) {
  const p = parseKanbanProposal(payload);
  if (!p) return null;
  const key = `kanbanPipelines.proposal.title.${p.target}.${p.op}`;
  return t2(key, { name: p.proposed.name });
}
function handoffOf(p) {
  const baseCreatedAt = p.op === "update" ? p.baseCreatedAt : null;
  if (p.target === "pipeline") {
    return {
      target: "pipeline",
      id: p.op === "update" ? p.id : null,
      version: p.baseVersion ?? p.proposed.version,
      baseCreatedAt,
      name: p.proposed.name,
      steps: p.proposed.steps,
      ...p.proposed.landing ? { landing: p.proposed.landing } : {}
    };
  }
  return { target: "step", id: p.op === "update" ? p.id : null, version: p.op === "update" ? p.baseVersion : null, baseCreatedAt, body: templateBody(p.proposed) };
}
async function applyKanbanProposal() {
  return { ok: true, missing: [] };
}
var KANBAN_PROPOSAL_RENDERER = {
  Preview: scopedToPackage("kanban", KanbanProposalPreview),
  apply: applyKanbanProposal,
  applyLabelOf: (payload) => parseKanbanProposal(payload)?.op === "update" ? "kanbanPipelines.proposal.apply" : "kanbanPipelines.proposal.create",
  titleOf: kanbanProposalTitle,
  secondary: {
    label: "kanbanPipelines.proposal.openInEditor",
    run: (payload, navigate) => {
      const p = parseKanbanProposal(payload);
      if (!p) return;
      const next = handoffOf(p);
      handOff(next);
      navigate(handoffHref(next));
    }
  },
  labels: {
    badge: "kanbanPipelines.proposal.badge",
    applied: "kanbanPipelines.proposal.applied",
    stateApplied: "kanbanPipelines.proposal.stateApplied",
    dismiss: "kanbanPipelines.proposal.dismiss",
    stale: "kanbanPipelines.proposal.stale",
    forbidden: "kanbanPipelines.proposal.forbidden"
  }
};
export {
  KANBAN_PROPOSAL_RENDERER,
  handoffOf,
  kanbanProposalTitle
};
