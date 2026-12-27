// src/kanban-proposal-model.ts
function isRecord(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function definition(value) {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string" || !Array.isArray(value.steps)) return null;
  if (!value.steps.every((s) => isRecord(s) && typeof s.id === "string" && typeof s.kind === "string")) return null;
  return value;
}
function template(value) {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") return null;
  if (value.executor !== "agent" && value.executor !== "human") return null;
  return { output: {}, proof: [], capabilities: [], description: "", instructions: "", ...value };
}
function parseKanbanProposal(raw) {
  if (!isRecord(raw)) return null;
  const op = raw.op === "create" ? "create" : raw.op === "update" ? "update" : null;
  if (!op || typeof raw.expiresAt !== "number") return null;
  const common = {
    op,
    id: typeof raw.id === "string" ? raw.id : null,
    baseVersion: typeof raw.baseVersion === "number" ? raw.baseVersion : null,
    baseCreatedAt: typeof raw.baseCreatedAt === "number" ? raw.baseCreatedAt : null,
    rationale: typeof raw.rationale === "string" ? raw.rationale : "",
    expiresAt: raw.expiresAt
  };
  if (raw.target === "pipeline") {
    const proposed = definition(raw.proposed);
    if (!proposed) return null;
    const remoteSteps = Array.isArray(raw.remoteSteps) ? raw.remoteSteps.filter((s) => typeof s === "string") : [];
    return { target: "pipeline", ...common, proposed, before: definition(raw.before), remoteSteps };
  }
  if (raw.target === "step") {
    const proposed = template(raw.proposed);
    if (!proposed) return null;
    return { target: "step", ...common, proposed, before: template(raw.before) };
  }
  return null;
}
function isExpired(proposal, now = Date.now()) {
  return now > proposal.expiresAt;
}
function proposedPipelineView(proposal) {
  return {
    id: proposal.proposed.id,
    name: proposal.proposed.name,
    version: proposal.proposed.version,
    builtin: false,
    steps: proposal.proposed.steps,
    owner_user_id: null,
    created_at: null,
    updated_at: null,
    ...proposal.proposed.landing ? { landing: proposal.proposed.landing } : {}
  };
}
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function pipelineDiff(before, after) {
  const old = new Map(before.steps.map((s) => [s.id, s]));
  const next = new Map(after.steps.map((s) => [s.id, s]));
  return {
    renamed: before.name !== after.name,
    landing: !same(before.landing ?? null, after.landing ?? null),
    added: after.steps.filter((s) => !old.has(s.id)).map((s) => s.id),
    removed: before.steps.filter((s) => !next.has(s.id)).map((s) => s.id),
    changed: after.steps.filter((s) => old.has(s.id) && !same(old.get(s.id), s)).map((s) => s.id)
  };
}
var TEMPLATE_FIELDS = [
  "name",
  "icon",
  "description",
  "executor",
  "kind",
  "runner",
  "assignee",
  "instructions",
  "backend",
  "model",
  "fallbackBackend",
  "fallbackModel",
  "output",
  "proof",
  "capabilities"
];
function templateDiff(before, after) {
  return TEMPLATE_FIELDS.filter((key) => !same(before[key], after[key]));
}
function fallbackLabel(choice) {
  if (choice.fallbackBackend === "none") return { key: "kanbanPipelines.proposal.fallbackNone" };
  if (!choice.fallbackBackend && !choice.fallbackModel) return null;
  return { key: "kanbanPipelines.proposal.fallback", vars: { models: [choice.fallbackBackend, choice.fallbackModel].filter(Boolean).join(" · ") } };
}
function baseReplaced(next, stored) {
  return next.baseCreatedAt != null && stored.created_at !== next.baseCreatedAt;
}

// src/proposal-handoff.ts
var pending = null;
var listeners = /* @__PURE__ */ new Set();
function handOff(next) {
  pending = structuredClone(next);
  for (const listener of listeners) listener();
}
function takeHandoff(target) {
  if (!pending || pending.target !== target) return null;
  const taken = pending;
  pending = null;
  return taken;
}
function subscribeHandoff(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function handoffHref(next) {
  if (next.target === "step") return "/kanban/pipelines?tab=steps";
  return `/kanban/pipelines?pipeline=${encodeURIComponent(next.id ?? ":new")}`;
}

export {
  parseKanbanProposal,
  isExpired,
  proposedPipelineView,
  pipelineDiff,
  templateDiff,
  fallbackLabel,
  baseReplaced,
  handOff,
  takeHandoff,
  subscribeHandoff,
  handoffHref
};
