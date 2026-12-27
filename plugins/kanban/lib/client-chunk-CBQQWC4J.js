import {
  BookOpen,
  Bug,
  ChevronDown,
  CodeXml,
  Copy,
  Ellipsis,
  FileText,
  Flag,
  GitMerge,
  GitPullRequest,
  ListChecks,
  Lock,
  Plus,
  Puzzle,
  Replace,
  Rocket,
  SearchCheck,
  Shapes,
  ShieldCheck,
  Trash2,
  User,
  UserCheck
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-pipeline-editor.tsx
import {
  createElement as createElement3,
  Fragment as Fragment3,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef as useRef3,
  useState as useState4,
  useSyncExternalStore
} from "react";
import {
  hasKey as hasKey2,
  HumanStepForm,
  isDaemonRunKind as isDaemonRunKind2,
  isGithubStepKind as isGithubStepKind2,
  isPluginProofId,
  isPluginStepKind as isPluginStepKind3,
  LANDING_CHOICES,
  landingChoice,
  landingOf,
  landingView
} from "@timon/system";
import { AnchoredPopover as AnchoredPopover2, Button as Button2, cn as cn3, confirmAction, formatDate, Input as Input2, t as t3, usePipelineEditor } from "@timon/ui";

// src/list-pane.tsx
import { createElement, Fragment, useId, useRef, useState } from "react";
import { cn, t } from "@timon/ui";
function ListPane({ label, current, icon, dirty, children }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const id = useId();
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  const onKeyDown = (e) => {
    if (open && e.key === "Escape") close();
  };
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    "button",
    {
      ref: toggle,
      type: "button",
      "data-list-toggle": true,
      "aria-expanded": open,
      "aria-controls": id,
      onClick: () => setOpen((o) => !o),
      onKeyDown,
      className: "timon-island flex w-full flex-none items-center gap-2.5 px-3 py-2.5 text-left pane-wide:hidden"
    },
    icon,
    /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 text-[13px] font-semibold [overflow-wrap:anywhere]" }, /* @__PURE__ */ createElement("span", { className: "sr-only" }, label, ": "), current),
    dirty && /* @__PURE__ */ createElement("span", { title: t("kanbanPipelines.edit.unsaved"), className: "size-2 flex-none rounded-full bg-warning" }, /* @__PURE__ */ createElement("span", { className: "sr-only" }, t("kanbanPipelines.edit.unsaved"))),
    /* @__PURE__ */ createElement(ChevronDown, { className: cn("size-4 flex-none text-muted-foreground transition-transform", open && "rotate-180"), "aria-hidden": true })
  ), /* @__PURE__ */ createElement(
    "nav",
    {
      id,
      "aria-label": label,
      onKeyDown,
      onClick: (e) => {
        if (open && e.target.closest("button")) close();
      },
      className: cn("timon-island w-full flex-none flex-col gap-4 p-3 pane-wide:flex pane-wide:w-64 pane-wide:overflow-y-auto", open ? "flex" : "hidden")
    },
    children
  ));
}

// src/pipeline-edit-model.ts
import {
  GITHUB_STEP_KINDS,
  isGithubStepKind,
  isPluginStepKind,
  REPOSITORY_KIND as REPOSITORY_KIND2,
  savedLanding
} from "@timon/system";

// src/agent-type-model.ts
import {
  REPOSITORY_KIND,
  repositoryOfKind
} from "@timon/system";
var BUILTIN_AGENT_TYPES = ["coder", "reviewer", "merger", "librarian", "ops", "research"];
function agentTypeOfPost(post) {
  return POST_TYPES.get(post) ?? post;
}
var POST_TYPES = /* @__PURE__ */ new Map([
  ["code", "coder"],
  ["review", "reviewer"],
  ["merge", "merger"],
  ["chore", "ops"],
  ["doc", "librarian"]
]);
function defaultRepositoryOf(agentType) {
  if (agentType === "coder") return "writes_worktree";
  if (agentType === "reviewer") return "reads_worktree";
  if (agentType === "merger") return "merges_branch";
  return "none";
}
function agentTypeDefaults(agentType) {
  const repository = defaultRepositoryOf(agentType);
  if (agentType === "reviewer") {
    return {
      repository,
      passWhen: { rule: "decision", field: "verdict", passing: ["pass"] },
      output: { verdict: { type: "enum", values: ["pass", "changes_requested"], required: true } }
    };
  }
  if (repository === "merges_branch") return { repository, passWhen: { rule: "contract" }, output: { merged_sha: { type: "git_sha", required: true } } };
  return { repository, passWhen: { rule: "contract" }, output: {} };
}
function decidesOutcome(step) {
  if (step.agentType !== void 0) return step.proof.some((p) => p.id === "review_verdict");
  return step.kind === "review";
}
function passWhenProof(passWhen) {
  if (passWhen.rule === "approved_by_human") return { id: "approved_by_human" };
  if (passWhen.rule === "decision") {
    return {
      id: "review_verdict",
      field: passWhen.field,
      equals: passWhen.passing[0] ?? "",
      ...passWhen.passing.length > 1 ? { passing: [...passWhen.passing] } : {}
    };
  }
  return null;
}
function passWhenOf(step) {
  if (step.passWhen) return step.passWhen;
  if (step.proof.some((p) => p.id === "approved_by_human")) return { rule: "approved_by_human" };
  const verdict = step.proof.find((p) => p.id === "review_verdict");
  if (verdict && verdict.id === "review_verdict") return { rule: "decision", field: verdict.field, passing: verdict.passing ?? [verdict.equals] };
  return { rule: "contract" };
}
function decisionFields(step) {
  return Object.entries(step.output).filter(([, f]) => f.type === "enum").map(([name]) => name);
}
function decisionOn(step, field, kept = []) {
  const f = step.output[field];
  if (!f || f.type !== "enum" || !f.values.length) return null;
  const passing = kept.filter((v) => f.values.includes(v));
  return { rule: "decision", field, passing: passing.length ? passing : [f.values[0]] };
}
function setPassWhen(step, passWhen) {
  const proof = step.proof.filter((p) => p.id !== "review_verdict" && p.id !== "approved_by_human");
  const compiled = passWhenProof(passWhen);
  return { ...step, passWhen, proof: compiled ? [...proof, compiled] : proof };
}
function setRepository(step, repository) {
  let next = { ...step, repository, kind: REPOSITORY_KIND[repository] };
  if (repository === "merges_branch") {
    const field = Object.entries(step.output).find(([, f]) => f.type === "git_sha")?.[0] ?? "merged_sha";
    if (!step.output[field]) next = { ...next, output: { ...next.output, [field]: { type: "git_sha", required: true } } };
    if (!next.proof.some((p) => p.id === "merged_sha")) next = { ...next, proof: [...next.proof, { id: "merged_sha", field }] };
  } else {
    next = { ...next, proof: next.proof.filter((p) => p.id !== "merged_sha") };
  }
  return next;
}
function setAgentType(step, agentType, prefill = false) {
  const { role: _role, agent: _agent, ...rest } = step;
  let next = { ...rest, agentType };
  if (prefill || !step.repository) {
    const defaults = agentTypeDefaults(agentType);
    const repository = prefill ? defaults.repository : repositoryOfKind(step.kind) ?? defaults.repository;
    if (prefill) {
      const output = { ...next.output };
      for (const [name, field] of Object.entries(defaults.output)) if (!output[name]) output[name] = field;
      next = { ...next, output };
    }
    next = setRepository(next, repository);
    next = setPassWhen(next, prefill ? defaults.passWhen : passWhenOf(step));
  }
  return next;
}
var AGENT_FIELDS = ["role", "agent", "agentType", "repository", "passWhen", "backend", "model", "fallbackBackend", "fallbackModel"];
function toPersonStep(step) {
  const next = { ...step, kind: "human" };
  for (const key of AGENT_FIELDS) delete next[key];
  const verdict = step.proof.find((p) => p.id === "review_verdict");
  next.proof = verdict ? [verdict] : [];
  if (!verdict && next.on.fail) {
    const { fail: _fail, ...on } = next.on;
    next.on = on;
  }
  return next;
}
function toAgentStep(step, agentType) {
  const { assignee: _assignee, deadlineHours: _deadline, ...rest } = step;
  return setAgentType({ ...rest, kind: "code", proof: step.proof.filter((p) => p.id !== "review_verdict") }, agentType, true);
}
function canChooseAgentType(step) {
  return step.scope === "part" && step.createdBy === "daemon" && step.template === void 0 && repositoryOfKind(step.kind) !== void 0;
}
function shownAgentType(step, agentRoles) {
  if (step.agentType) return { agentType: step.agentType, legacy: null };
  if (step.agent) return { agentType: agentRoles(step.agent) ?? null, legacy: "agent" };
  return { agentType: agentTypeOfPost(step.role ?? step.kind), legacy: "post" };
}

// src/pipeline-edit-model.ts
var STEP_KIND_ORDER = ["code", "review", "merge", "doc"];
var FIELD_TYPES = [
  "text",
  "markdown",
  "enum",
  "list",
  "boolean",
  "number",
  "git_sha",
  "url",
  "file_list",
  "link_list"
];
var MAX_INSTRUCTIONS_LENGTH = 8e3;
var MAX_ITERATIONS = { min: 1, max: 10 };
var MAX_OUTPUT_FIELDS = 20;
var MAX_PROOFS = 8;
var SLUG = /^[a-z][a-z0-9_-]{0,39}$/;
var ENUM_VALUE = /^[a-z][a-z0-9_]{0,39}$/;
function partLine(steps) {
  return steps.filter((s) => s.scope === "part");
}
function uniqueStepId(base, steps) {
  const taken = new Set(steps.map((s) => s.id));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}
function defaultStep(kind, steps) {
  const base = {
    id: uniqueStepId(kind, steps),
    kind,
    role: kind,
    instructions: "",
    output: {},
    proof: [],
    on: {},
    maxIterations: 3,
    terminal: false,
    scope: "part",
    createdBy: "daemon"
  };
  switch (kind) {
    case "code":
    case "doc":
    case "chore":
      return { ...base, output: { summary: { type: "markdown", required: false } } };
    case "review": {
      const code = partLine(steps).find((s) => s.kind === "code");
      return {
        ...base,
        output: {
          verdict: { type: "enum", values: ["pass", "changes_requested"], required: true },
          findings: { type: "list", required: false }
        },
        proof: [{ id: "review_verdict", field: "verdict", equals: "pass" }],
        // The repair loop, as in `full`: the only fail the daemon runs.
        on: code ? { fail: code.id } : {}
      };
    }
    case "merge":
      return {
        ...base,
        output: { merged_sha: { type: "git_sha", required: true } },
        proof: [{ id: "merged_sha", field: "merged_sha" }]
      };
    default:
      return githubStep(kind, steps);
  }
}
function githubStep(kind, steps) {
  const { role: _role, ...base } = {
    id: uniqueStepId(kind.replace(/_/g, "-"), steps),
    kind,
    instructions: "",
    output: {},
    proof: [],
    on: {},
    maxIterations: 3,
    terminal: false,
    scope: "job",
    createdBy: "daemon"
  };
  switch (kind) {
    case "open_pr":
      return { ...base, role: "merge", createdBy: "pilot" };
    case "wait_checks":
      return { ...base, proof: [{ id: "checks_green" }] };
    case "wait_remote_review":
      return base;
    case "wait_remote_merge":
      return { ...base, proof: [{ id: "pr_merged" }] };
  }
}
function insertableKinds(steps, afterId) {
  const line = partLine(steps).filter((s) => s.createdBy === "daemon");
  const at = line.findIndex((s) => s.id === afterId);
  if (at < 0 || line[at].kind === "doc") return [];
  const last = at === line.length - 1;
  return STEP_KIND_ORDER.filter((k) => k !== "doc" || last);
}
function insertBuiltStep(steps, afterId, step) {
  const kind = step.kind;
  const index = steps.findIndex((s) => s.id === afterId);
  const after = steps[index];
  if (!after || after.scope !== "part") return { steps: [...steps, step], id: step.id };
  const onward = after.on.pass;
  const onwardIsDoc = onward !== void 0 && steps.find((s) => s.id === onward)?.kind === "doc";
  const leadsOn = onward !== void 0 && (kind !== "doc" || onwardIsDoc);
  const takesTerminal = after.terminal && (onward === void 0 || onwardIsDoc) && kind !== "doc";
  const inserted = {
    ...step,
    on: leadsOn ? { ...step.on, pass: onward } : step.on,
    terminal: takesTerminal
  };
  const next = steps.map((s) => s.id === after.id ? { ...s, on: { ...s.on, pass: inserted.id }, terminal: takesTerminal ? false : s.terminal } : s);
  next.splice(index + 1, 0, inserted);
  return { steps: next, id: inserted.id };
}
function humanStep(steps) {
  return {
    id: uniqueStepId("sign-off", steps),
    kind: "human",
    instructions: "",
    output: {
      decision: { type: "enum", values: ["approve", "changes_requested"], required: true },
      comment: { type: "markdown", required: false }
    },
    proof: [{ id: "review_verdict", field: "decision", equals: "approve" }],
    on: {},
    maxIterations: 3,
    terminal: false,
    scope: "part",
    createdBy: "daemon"
  };
}
function templateKindOf(template) {
  if (template.executor === "human") return "human";
  if (template.kind) return template.kind;
  return template.agentType !== void 0 ? REPOSITORY_KIND2[template.repository ?? defaultRepositoryOf(template.agentType)] : void 0;
}
function templateStep(template, steps) {
  const kind = templateKindOf(template);
  if (!kind) return null;
  const base = SLUG.test(template.id) ? template.id : "step";
  const step = {
    id: uniqueStepId(base, steps),
    kind,
    template: `${template.id}@${template.version}`,
    instructions: "",
    output: structuredClone(template.output),
    proof: structuredClone(template.proof),
    on: {},
    maxIterations: 3,
    terminal: false,
    scope: "part",
    createdBy: "daemon"
  };
  if (kind === "human") {
    if (template.assignee !== void 0) step.assignee = structuredClone(template.assignee);
  } else if (template.kind === void 0 && template.agentType !== void 0) {
    step.agentType = template.agentType;
    step.repository = template.repository ?? defaultRepositoryOf(template.agentType);
    step.passWhen = passWhenOf({ passWhen: template.passWhen, proof: template.proof });
    if (kind === "review") {
      const code = partLine(steps).find((s) => s.kind === "code");
      if (code && decidesOutcome(step)) step.on = { fail: code.id };
    }
  } else {
    step.role = template.runner?.role ?? kind;
    if (template.runner?.agent) step.agent = template.runner.agent;
    if (kind === "review") {
      const code = partLine(steps).find((s) => s.kind === "code");
      if (code) step.on = { fail: code.id };
    }
  }
  for (const key of ["backend", "model", "fallbackBackend", "fallbackModel"]) {
    if (template[key] !== void 0) step[key] = template[key];
  }
  return step;
}
function setAssignee(step, assignee) {
  const { assignee: _old, ...rest } = step;
  if (assignee === void 0) return rest;
  if (assignee === "owner") return step.template !== void 0 ? { ...rest, assignee } : rest;
  return { ...rest, assignee };
}
var MAX_DEADLINE_HOURS = 24 * 90;
function setDeadline(steps, id, hours) {
  return steps.map((step) => {
    if (step.id !== id) return step;
    const { deadlineHours: _old, ...rest } = step;
    if (hours === void 0) return setTransition(rest, "timeout", void 0);
    const deadlineHours = Math.min(MAX_DEADLINE_HOURS, Math.max(1, Math.round(hours)));
    if (step.on.timeout !== void 0) return { ...rest, deadlineHours };
    const line = partLine(steps);
    const at = line.findIndex((s) => s.id === id);
    const to = line[at + 1] ?? line.find((s) => s.id !== id);
    return setTransition({ ...rest, deadlineHours }, "timeout", to?.id);
  });
}
function canRemoveStep(steps, id) {
  return steps.some((s) => s.id === id);
}
function removeStep(steps, id) {
  if (!canRemoveStep(steps, id)) return [...steps];
  const gone = steps.find((s) => s.id === id);
  const opens = gone.kind === "open_pr";
  const left = steps.filter((s) => s.id !== id && !(opens && isGithubStepKind(s.kind)));
  const onward = gone.on.pass !== void 0 && left.some((s) => s.id === gone.on.pass) ? gone.on.pass : void 0;
  const closed = left.map((step) => {
    if (step.on.pass !== id && step.on.fail !== id && step.on.timeout !== id) return step;
    const on = {};
    for (const event of TRANSITION_EVENTS) {
      const to = step.on[event];
      if (to === void 0) continue;
      if (to !== id) on[event] = to;
      else if (event !== "fail" && onward !== void 0 && onward !== step.id && (step.kind !== "doc" || kindOf(left, onward) === "doc")) on[event] = onward;
    }
    return { ...step, on };
  });
  if (!gone.terminal || gone.scope !== "part") return closed;
  const heir = closed.find((s) => s.scope === "part" && steps.find((o) => o.id === s.id)?.on.pass === id && s.kind !== "doc") ?? [...partLine(closed)].reverse().find((s) => s.kind !== "doc");
  return closed.map((s) => s.id === heir?.id ? { ...s, terminal: true } : s);
}
function kindOf(steps, id) {
  return steps.find((s) => s.id === id)?.kind;
}
function updateStep(steps, id, patch) {
  return steps.map((s) => s.id === id ? patch(s) : s);
}
function transitionTargets(steps, id) {
  const line = partLine(steps);
  return line.some((s) => s.id === id) ? line.filter((s) => s.id !== id) : [];
}
function failTargets(steps, id) {
  const targets = transitionTargets(steps, id);
  return steps.find((s) => s.id === id)?.kind === "review" ? targets.filter((s) => s.kind !== "merge") : targets;
}
function isEarlier(steps, id, target) {
  const line = partLine(steps);
  const to = line.findIndex((s) => s.id === target);
  return to >= 0 && to < line.findIndex((s) => s.id === id);
}
function setTransition(step, event, to) {
  const { [event]: _old, ...on } = step.on;
  return { ...step, on: to ? { ...on, [event]: to } : on };
}
function setMaxVisits(step, visits) {
  const { maxVisits: _old, ...rest } = step;
  return visits === void 0 ? rest : { ...rest, maxVisits: Math.min(MAX_VISITS, Math.max(1, Math.round(visits))) };
}
var MAX_VISITS = 10;
function setStepModel(step, pick) {
  const { backend: _b, model: _m, ...rest } = step;
  if (!pick) return rest;
  return { ...rest, backend: pick.backend, ...pick.model ? { model: pick.model } : {} };
}
function setStepFallback(step, pick) {
  const { fallbackBackend: _b, fallbackModel: _m, ...rest } = step;
  if (pick === null) return rest;
  if (pick === "none") return { ...rest, fallbackBackend: "none" };
  return { ...rest, fallbackBackend: pick.backend, ...pick.model ? { fallbackModel: pick.model } : {} };
}
function fieldOfType(type, previous) {
  const required = previous?.required ?? true;
  if (type === "enum") return { type, values: previous?.type === "enum" ? previous.values : ["yes", "no"], required };
  return { type, required };
}
function uniqueFieldName(step) {
  if (!step.output.field) return "field";
  for (let n = 2; ; n++) if (!step.output[`field_${n}`]) return `field_${n}`;
}
function canRenameField(step, from, name) {
  return from === name || !Object.prototype.hasOwnProperty.call(step.output, name);
}
function detachedFromTemplate(step) {
  if (step.template === void 0 && step.capabilities === void 0) return step;
  const { template: _template, capabilities: _capabilities, ...rest } = step;
  return rest;
}
function inheritedContractOf(template) {
  const output = template.output && typeof template.output === "object" && !Array.isArray(template.output) ? template.output : {};
  const models = {};
  for (const key of ["backend", "model", "fallbackBackend", "fallbackModel"]) {
    const value = template[key];
    if (typeof value === "string" && value) models[key] = value;
  }
  return { fields: Object.keys(output), proofs: Array.isArray(template.proof) ? template.proof.length : 0, models };
}
function resetStepModel(step, inherited) {
  if (step.template === void 0) return setStepModel(step, null);
  if (!inherited) return step;
  const { backend, model } = inherited.models;
  return setStepModel(step, backend ? { backend, model: model ?? "" } : null);
}
function resetStepFallback(step, inherited) {
  if (step.template === void 0) return setStepFallback(step, null);
  if (!inherited) return step;
  const { fallbackBackend, fallbackModel } = inherited.models;
  if (fallbackBackend === "none") return setStepFallback(step, "none");
  return setStepFallback(step, fallbackBackend ? { backend: fallbackBackend, model: fallbackModel ?? "" } : null);
}
function setStepNeverSwitch(step, never, inherited) {
  if (never) return setStepFallback(step, "none");
  if (step.template === void 0) return setStepFallback(step, null);
  if (!inherited || inherited.models.fallbackBackend === "none") return step;
  return resetStepFallback(step, inherited);
}
function fallbackNeverLocked(step, inherited) {
  if (step.template === void 0 || step.fallbackBackend !== "none") return false;
  return !inherited || inherited.models.fallbackBackend === "none";
}
function modelFromTemplate(step, inherited) {
  if (step.template === void 0 || !inherited?.models.backend) return false;
  return step.backend === inherited.models.backend && (step.model ?? "") === (inherited.models.model ?? "");
}
function fallbackFromTemplate(step, inherited) {
  if (step.template === void 0 || !inherited?.models.fallbackBackend) return false;
  return step.fallbackBackend === inherited.models.fallbackBackend && (step.fallbackModel ?? "") === (inherited.models.fallbackModel ?? "");
}
function isInheritedField(step, name, inherited) {
  if (step.template === void 0 || !Object.prototype.hasOwnProperty.call(step.output, name)) return false;
  return !inherited || inherited.fields.includes(name);
}
function isInheritedProof(step, index, inherited) {
  if (step.template === void 0 || index >= step.proof.length) return false;
  return !inherited || index < inherited.proofs;
}
function canonicalJson(value) {
  return JSON.stringify(value, (_key, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : v);
}
function setOutputField(step, name, field, from, inherited) {
  const source = from ?? name;
  if (!canRenameField(step, source, name)) return step;
  const exists = Object.prototype.hasOwnProperty.call(step.output, source);
  if (exists && source === name && canonicalJson(step.output[source]) === canonicalJson(field)) return step;
  if (exists && isInheritedField(step, source, inherited)) return step;
  const output = {};
  let placed = false;
  for (const [key, value] of Object.entries(step.output)) {
    if (key === source) {
      output[name] = field;
      placed = true;
    } else if (key !== name) output[key] = value;
  }
  if (!placed) output[name] = field;
  const proof = source === name ? step.proof : step.proof.map((p) => "field" in p && p.field === source ? { ...p, field: name } : p);
  return { ...step, output, proof };
}
function removeOutputField(step, name, inherited) {
  if (isInheritedField(step, name, inherited)) return step;
  const { [name]: _gone, ...output } = step.output;
  return { ...step, output };
}
function parseEnumValues(text) {
  return text.split(",").map((v) => v.trim()).filter(Boolean);
}
var PROOF_FIELD_TYPE = { review_verdict: "enum", merged_sha: "git_sha" };
function proofFields(step, id) {
  return Object.entries(step.output).filter(([, f]) => f.type === PROOF_FIELD_TYPE[id]).map(([name]) => name);
}
function newProof(step, id) {
  const field = proofFields(step, id)[0];
  if (!field) return null;
  if (id === "merged_sha") return { id, field };
  const values = step.output[field]?.type === "enum" ? step.output[field].values : [];
  return { id, field, equals: values.includes("pass") ? "pass" : values[0] ?? "" };
}
var APPROVAL_PROOF = "approved_by_human";
function canAddApproval(step) {
  return step.scope === "part" && !step.proof.some((p) => p.id === APPROVAL_PROOF);
}
function setProof(step, index, proof, inherited) {
  if (index < step.proof.length) {
    if (canonicalJson(step.proof[index]) === canonicalJson(proof)) return step;
    if (isInheritedProof(step, index, inherited)) return step;
  }
  const list = [...step.proof];
  if (index >= list.length) list.push(proof);
  else list[index] = proof;
  return { ...step, proof: list };
}
function removeProof(step, index, inherited) {
  if (isInheritedProof(step, index, inherited)) return step;
  return { ...step, proof: step.proof.filter((_, i) => i !== index) };
}
function definitionBody(pipeline) {
  const steps = pipeline.steps.map((step) => {
    if (step.capabilities === void 0) return step;
    const { capabilities: _capabilities, ...rest } = step;
    return rest;
  });
  const landing = savedLanding(pipeline);
  return { name: pipeline.name.trim(), steps, ...landing ? { landing } : {} };
}
function hasChanges(saved, draft) {
  if (!saved) return true;
  return JSON.stringify(definitionBody(saved)) !== JSON.stringify(definitionBody(draft));
}
var NEW_PIPELINE_ID = ":new";
function newPipelineDraft(name) {
  return {
    id: NEW_PIPELINE_ID,
    name,
    version: 0,
    builtin: false,
    steps: [],
    owner_user_id: null,
    created_at: null,
    updated_at: null
  };
}
function insertFirstStep(step) {
  return { steps: [{ ...step, on: {}, terminal: step.kind !== "doc" }], id: step.id };
}
function replaceableKinds(steps, id) {
  const line = partLine(steps).filter((s) => s.createdBy === "daemon");
  const at = line.findIndex((s) => s.id === id);
  if (at < 0) return [];
  const docFits = line.length > 1 && at === line.length - 1;
  return STEP_KIND_ORDER.filter((k) => k !== "doc" || docFits);
}
function eventsOf(step) {
  if (step.kind === "human") {
    return [
      "pass",
      ...step.proof.some((p) => p.id === "review_verdict") ? ["fail"] : [],
      ...step.deadlineHours !== void 0 ? ["timeout"] : []
    ];
  }
  return decidesOutcome(step) || step.proof.some((p) => p.id === APPROVAL_PROOF) ? ["pass", "fail"] : ["pass"];
}
function replaceStep(steps, id, replacement) {
  const old = steps.find((s) => s.id === id);
  if (!old || old.scope !== "part") return { steps: [...steps], removed: [] };
  const { deadlineHours: _deadline, maxVisits: _visits, ...taken } = replacement;
  const placed = {
    ...taken,
    id,
    scope: old.scope,
    createdBy: old.createdBy,
    maxIterations: old.maxIterations,
    on: {},
    terminal: old.terminal && replacement.kind !== "doc"
  };
  if (old.maxVisits !== void 0) placed.maxVisits = old.maxVisits;
  if (placed.kind === "human" && old.deadlineHours !== void 0) placed.deadlineHours = old.deadlineHours;
  const carried = eventsOf(placed);
  for (const event of TRANSITION_EVENTS) {
    const to = old.on[event];
    if (to === void 0 || !carried.includes(event)) continue;
    if (event !== "fail" && placed.kind === "doc" && kindOf(steps, to) !== "doc") continue;
    if (event === "fail" && placed.kind === "review" && kindOf(steps, to) === "merge") continue;
    placed.on[event] = to;
  }
  const repair = replacement.on.fail;
  if (carried.includes("fail") && placed.on.fail === void 0 && repair !== void 0 && repair !== id && steps.some((s) => s.id === repair)) {
    placed.on.fail = repair;
  }
  let next = steps.map((s) => {
    if (s.id === id) return placed;
    const dropFail = s.on.fail === id && s.kind === "review" && placed.kind === "merge";
    const dropOn = s.kind === "doc" && placed.kind !== "doc";
    if (!dropFail && !(dropOn && (s.on.pass === id || s.on.timeout === id))) return s;
    const kept = { ...s.on };
    if (dropFail) delete kept.fail;
    if (dropOn && kept.pass === id) delete kept.pass;
    if (dropOn && kept.timeout === id) delete kept.timeout;
    return { ...s, on: kept };
  });
  if (old.terminal && !placed.terminal) {
    const heir = next.find((s) => s.on.pass === id && s.kind !== "doc" && s.scope === "part") ?? [...partLine(next)].reverse().find((s) => s.kind !== "doc");
    next = next.map((s) => s.id === heir?.id ? { ...s, terminal: true } : s);
  }
  const removed = [];
  for (const was of steps) {
    const now = next.find((s) => s.id === was.id);
    for (const event of TRANSITION_EVENTS) {
      const to = was.on[event];
      if (to && now?.on[event] !== to) removed.push({ step: was.id, event, to });
    }
  }
  return { steps: next, removed };
}
function issueStep(issue, steps) {
  if (issue.path[0] !== "steps" || typeof issue.path[1] !== "number") return null;
  return issue.step ?? steps[issue.path[1]]?.id ?? null;
}
function issueField(issue) {
  return issue.path[0] === "steps" && typeof issue.path[1] === "number" ? issue.path.slice(2).join(".") : issue.path.join(".");
}
function stepIssues(issues, steps, id, prefixes) {
  return issues.filter((issue) => {
    if (issueStep(issue, steps) !== id) return false;
    if (!prefixes) return true;
    const field = issueField(issue);
    return prefixes.some((p) => field === p || field.startsWith(`${p}.`));
  });
}
function pipelineIssues(issues, steps) {
  return issues.filter((issue) => issueStep(issue, steps) === null);
}
function readIssues(body) {
  const raw = body && typeof body === "object" ? body.issues : void 0;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { path, message, step } = item;
    if (!Array.isArray(path) || typeof message !== "string") continue;
    const clean = path.filter((p) => typeof p === "string" || typeof p === "number");
    out.push(typeof step === "string" ? { path: clean, message, step } : { path: clean, message });
  }
  return out;
}
function insertableGithubKinds(steps) {
  const present = new Set(steps.map((s) => s.kind));
  if (!present.has("open_pr")) return ["open_pr"];
  return GITHUB_STEP_KINDS.filter((k) => !present.has(k));
}
function insertGithubStep(steps, kind) {
  const step = githubStep(kind, steps);
  const rank = GITHUB_STEP_KINDS.indexOf(kind);
  const after = steps.findIndex((s) => isGithubStepKind(s.kind) && GITHUB_STEP_KINDS.indexOf(s.kind) > rank);
  const next = [...steps];
  next.splice(after < 0 ? next.length : after, 0, step);
  return { steps: next, id: step.id };
}
function setOnFail(step, mode) {
  const { onFail: _gone, ...rest } = step;
  return mode === "repair" ? { ...rest, onFail: "repair" } : rest;
}
function setPublicationApproval(step, on) {
  const others = step.proof.filter((p) => p.id !== APPROVAL_PROOF);
  return { ...step, proof: on ? [{ id: APPROVAL_PROOF }, ...others] : others };
}
function writesRemotely(step, extensions) {
  return step.kind === "open_pr" || isPluginStepKind(step.kind) && extensions?.kinds.some((k) => k.kind === step.kind && k.writes_remote) === true;
}
function writesOnForge(pipeline, extensions) {
  return pipeline.steps.some((s) => writesRemotely(s, extensions));
}
function needsRemoteWriteConfirmation(saved, draft, extensions) {
  const remote = draft.steps.filter((s) => writesRemotely(s, extensions));
  if (remote.length === 0) return false;
  if (!saved?.remoteWrites) return true;
  const covered = saved.remoteWrites.steps ?? saved.steps.filter((s) => s.kind === "open_pr").map((s) => s.id);
  const before = new Map(saved.steps.map((s) => [s.id, JSON.stringify(s)]));
  return !remote.every((s) => covered.includes(s.id) && before.get(s.id) === JSON.stringify(s));
}
function contractOf(fields) {
  const out = {};
  for (const [name, field] of Object.entries(fields)) {
    out[name] = field.type === "enum" ? { type: "enum", values: [...field.values ?? []], required: field.required } : { type: field.type, required: field.required };
  }
  return out;
}
function pluginStep(view, steps) {
  const local = view.kind.slice(view.kind.indexOf(":") + 1).replace(/_/g, "-");
  return {
    id: uniqueStepId(SLUG.test(local) ? local : "plugin-step", steps),
    kind: view.kind,
    instructions: "",
    output: contractOf(view.output_fields),
    proof: view.proofs.map((p) => ({ id: p.id, field: p.field })),
    on: {},
    maxIterations: 3,
    terminal: false,
    scope: "job",
    createdBy: "daemon",
    config: {}
  };
}
function insertableJobKinds(steps, extensions) {
  const hasPlugin = steps.some((s) => isPluginStepKind(s.kind));
  const hasGithub = steps.some((s) => isGithubStepKind(s.kind));
  return {
    github: hasPlugin ? [] : insertableGithubKinds(steps),
    plugins: hasGithub ? [] : extensions.kinds
  };
}
function insertPluginStep(steps, view) {
  const step = pluginStep(view, steps);
  return { steps: [...steps, step], id: step.id };
}
function setStepConfig(step, name, value) {
  const config = { ...step.config ?? {} };
  const empty = value === void 0 || value === "" || Array.isArray(value) && value.length === 0;
  if (empty) delete config[name];
  else config[name] = value;
  return { ...step, config };
}
function pluginKindOf(step, extensions) {
  return isPluginStepKind(step.kind) ? extensions.kinds.find((k) => k.kind === step.kind) : void 0;
}
var TRANSITION_EVENTS = ["pass", "fail", "timeout"];

// src/pipeline-editor-model.ts
import {
  isDaemonRunKind,
  isPluginStepKind as isPluginStepKind2,
  STEP_KIND_BEHAVIOURS
} from "@timon/system";
function canvasLayout(pipeline) {
  return {
    stack: pipeline.steps.filter((s) => s.scope === "part"),
    job: pipeline.steps.filter((s) => s.scope === "job")
  };
}
function canvasArrows(pipeline) {
  const { stack } = canvasLayout(pipeline);
  const index = new Map(stack.map((s, i) => [s.id, i]));
  const arrows = [];
  stack.forEach((step, i) => {
    for (const event of ["pass", "fail", "timeout"]) {
      const to = step.on[event];
      if (!to || !index.has(to)) continue;
      const back = index.get(to) < i;
      let arrow;
      if (event === "fail" && back) arrow = { from: step.id, to, kind: "loop", adjacent: false, max: step.maxIterations };
      else if (back) arrow = { from: step.id, to, kind: event, adjacent: false, max: step.maxIterations, back: true };
      else arrow = { from: step.id, to, kind: event, adjacent: event === "pass" && index.get(to) === i + 1 };
      arrows.push(transitionRuns(pipeline, step, event) ? arrow : { ...arrow, declared: true });
    }
  });
  return arrows;
}
function goesBack(pipeline, step, event) {
  const target = step.on[event];
  if (!target) return false;
  const to = pipeline.steps.findIndex((s) => s.id === target);
  return to >= 0 && to < pipeline.steps.indexOf(step);
}
function failGoesBack(pipeline, step) {
  return goesBack(pipeline, step, "fail");
}
function humanFails(step) {
  return step.kind === "human" && step.proof.some((p) => p.id === "review_verdict");
}
function transitionRuns(_pipeline, step, outcome2) {
  const target = step.on[outcome2];
  if (!target) return false;
  if (outcome2 === "pass") return true;
  if (outcome2 === "timeout") return step.kind === "human" && step.deadlineHours !== void 0;
  return decidesOutcome(step) || hasApproval(step) || humanFails(step);
}
function stepEvents(step) {
  if (step.kind === "human") return ["pass", ...humanFails(step) ? ["fail"] : [], ...step.deadlineHours !== void 0 ? ["timeout"] : []];
  return decidesOutcome(step) || hasApproval(step) ? ["pass", "fail"] : ["pass"];
}
function visitBudget(step) {
  return Math.min(step.maxVisits ?? MAX_VISITS, MAX_VISITS);
}
function stepsInLoops(pipeline) {
  const part = pipeline.steps.filter((s) => s.scope === "part");
  const ids = new Set(part.map((s) => s.id));
  const edges = new Map(part.map((s) => [s.id, stepEvents(s).map((e) => s.on[e]).filter((t4) => !!t4 && ids.has(t4))]));
  const looped = /* @__PURE__ */ new Set();
  for (const start of part) {
    const seen = /* @__PURE__ */ new Set();
    const queue = [...edges.get(start.id) ?? []];
    while (queue.length) {
      const at = queue.shift();
      if (at === start.id) {
        looped.add(start.id);
        break;
      }
      if (seen.has(at)) continue;
      seen.add(at);
      queue.push(...edges.get(at) ?? []);
    }
  }
  return looped;
}
function hasApproval(step) {
  return step.proof.some((p) => p.id === "approved_by_human");
}
function approvalOtherwise(pipeline, step) {
  const target = step.on.fail ? pipeline.steps.find((s) => s.id === step.on.fail) : void 0;
  if (!target) return "waits";
  return failGoesBack(pipeline, step) ? "loop" : "forward";
}
function proofOtherwise(pipeline, step) {
  if (!decidesOutcome(step) && !humanFails(step)) return "block";
  if (!step.on.fail) return "end";
  if (!transitionRuns(pipeline, step, "fail")) return "declared";
  return failGoesBack(pipeline, step) ? "loop" : "forward";
}
function passTarget(pipeline, step) {
  return step.on.pass ? pipeline.steps.find((s) => s.id === step.on.pass) ?? null : null;
}
function stepBehaviours(step) {
  if (isPluginStepKind2(step.kind)) return ["plugin_runs_once_parts_complete", "plugin_holds_dependents"];
  const own = [...STEP_KIND_BEHAVIOURS[step.kind] ?? []];
  return step.scope === "job" && !isDaemonRunKind(step.kind) ? ["waits_for_every_part", ...own] : own;
}
function proofText(proof) {
  switch (proof.id) {
    case "review_verdict":
      return { key: "kanbanPipelines.proof.review_verdict", vars: { field: proof.field, value: (proof.passing ?? [proof.equals]).join(" / ") } };
    case "merged_sha":
      return { key: "kanbanPipelines.proof.merged_sha", vars: { field: proof.field } };
    case "approved_by_human":
      return { key: "kanbanPipelines.proof.approved_by_human", vars: {} };
    case "checks_green":
      return { key: "kanbanPipelines.proof.checks_green", vars: {} };
    case "pr_merged":
      return { key: "kanbanPipelines.proof.pr_merged", vars: {} };
    default:
      return { key: "kanbanPipelines.proof.plugin", vars: { proof: proof.id, field: proof.field } };
  }
}
function leavesWhen(step) {
  const lines = step.proof.map(proofText);
  const own = {
    open_pr: "kanbanPipelines.proof.pr_opened",
    wait_checks: "kanbanPipelines.proof.checks_green",
    wait_remote_review: "kanbanPipelines.proof.remote_review_approved",
    wait_remote_merge: "kanbanPipelines.proof.pr_merged"
  };
  const key = own[step.kind];
  if (key && !lines.some((l) => l.key === key)) lines.push({ key, vars: {} });
  return lines;
}
function chainSummary(pipeline) {
  const { stack, job } = canvasLayout(pipeline);
  return { part: stack.map((s) => s.kind), job: job.map((s) => s.kind) };
}
function hasOwnInstructions(step) {
  return step.instructions.trim().length > 0;
}
function orderPipelines(pipelines) {
  return {
    builtin: pipelines.filter((p) => p.builtin),
    mine: pipelines.filter((p) => !p.builtin).sort((a, b) => a.name.localeCompare(b.name))
  };
}

// src/pipeline-step-editing.tsx
import { createElement as createElement2, Fragment as Fragment2, useEffect as useEffect2, useId as useId2, useRef as useRef2, useState as useState3 } from "react";
import {
  hasKey,
  INSPECTOR_FIELD,
  InspectorSelect,
  ModelPickerPopover,
  STEP_REPOSITORY,
  Textarea,
  useAgents
} from "@timon/system";
import { AnchoredPopover, Button, cn as cn2, Input, t as t2 } from "@timon/ui";

// src/new-step-type.ts
var pending = null;
var outcome = null;
var listeners = /* @__PURE__ */ new Set();
function emit() {
  for (const listener of listeners) listener();
}
function subscribeNewStepType(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function startNewStepType(request) {
  pending = { ...request };
  outcome = null;
  emit();
}
function newStepTypePending() {
  return pending;
}
function finishNewStepType(template) {
  if (!pending) return;
  outcome = { ...pending, template };
  pending = null;
  emit();
}
function hasNewStepTypeOutcome() {
  return outcome !== null;
}
function takeNewStepTypeOutcome() {
  const taken = outcome;
  outcome = null;
  return taken;
}

// src/pipeline-api.ts
import {
  responseErrorMessage
} from "@timon/system";
import { apiErrorMessage } from "@timon/ui";
import { listKanbanPipelines } from "@timon/system";
var BASE = "/api/ui/kanban/pipelines";
var TEMPLATE_REF = /^([a-z][a-z0-9_-]{0,39})@([1-9][0-9]{0,8})$/;
var inheritedCache = /* @__PURE__ */ new Map();
function readInheritedContract(ref) {
  const match = TEMPLATE_REF.exec(ref);
  if (!match) return Promise.resolve(null);
  const cached = inheritedCache.get(ref);
  if (cached) return cached;
  const read = (async () => {
    try {
      const res = await fetch(`/api/ui/kanban/steps/${encodeURIComponent(match[1])}?version=${match[2]}`, { cache: "no-store" });
      if (!res.ok) return null;
      const body = await res.json();
      return body.template ? inheritedContractOf(body.template) : null;
    } catch {
      return null;
    }
  })();
  void read.then((value) => {
    if (value === null) inheritedCache.delete(ref);
  });
  inheritedCache.set(ref, read);
  return read;
}
async function readProjectRoleAgents(project) {
  try {
    const res = await fetch(`/api/ui/projects/${encodeURIComponent(project)}/roles`, { cache: "no-store" });
    if (!res.ok) return {};
    const body = await res.json();
    const out = /* @__PURE__ */ Object.create(null);
    for (const [role, preview] of Object.entries(body.resolved ?? {})) {
      if (typeof preview?.agent === "string" && preview.agent) out[role] = preview.agent;
    }
    return out;
  } catch {
    return {};
  }
}
async function write(url, method, body) {
  try {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      const json2 = await res.json();
      if (json2.pipeline) return { ok: true, value: json2.pipeline };
      return { ok: false, error: apiErrorMessage(json2, { status: res.status }), status: res.status, conflict: false, issues: [] };
    }
    const json = await res.json().catch(() => null);
    return {
      ok: false,
      error: apiErrorMessage(json, { status: res.status }),
      status: res.status,
      conflict: method === "PATCH" && res.status === 409,
      issues: res.status === 400 ? readIssues(json) : []
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), status: 0, conflict: false, issues: [] };
  }
}
function createKanbanPipeline(body) {
  return write(BASE, "POST", body);
}
function updateKanbanPipeline(id, body) {
  return write(`${BASE}/${encodeURIComponent(id)}`, "PATCH", body);
}
function duplicateKanbanPipeline(id, body = {}) {
  return write(`${BASE}/${encodeURIComponent(id)}/duplicate`, "POST", body);
}
async function deleteKanbanPipeline(id) {
  try {
    const res = await fetch(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return { ok: false, error: await responseErrorMessage(res) };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
var adjustmentsUrl = (project) => `/api/ui/kanban/projects/${encodeURIComponent(project)}/pipeline-adjustments`;
async function listPipelineAdjustments(project) {
  try {
    const res = await fetch(adjustmentsUrl(project), { cache: "no-store" });
    if (!res.ok) return { ok: false, error: await responseErrorMessage(res) };
    const body = await res.json();
    const out = /* @__PURE__ */ new Map();
    for (const item of Array.isArray(body.adjustments) ? body.adjustments : []) {
      const a = item;
      if (typeof a.pipeline_id !== "string" || !a.steps || typeof a.steps !== "object") continue;
      out.set(a.pipeline_id, { pipeline_id: a.pipeline_id, steps: a.steps, issues: readIssues(item) });
    }
    return { ok: true, value: out };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
async function savePipelineAdjustment(project, pipelineId, steps) {
  try {
    const res = await fetch(`${adjustmentsUrl(project)}/${encodeURIComponent(pipelineId)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ steps })
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: apiErrorMessage(json, { status: res.status }), issues: res.status === 400 ? readIssues(json) : [] };
    const stored = json?.adjustment?.steps;
    return { ok: true, steps: stored ?? steps };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), issues: [] };
  }
}
async function resetPipelineAdjustment(project, pipelineId) {
  try {
    const res = await fetch(`${adjustmentsUrl(project)}/${encodeURIComponent(pipelineId)}`, { method: "DELETE" });
    if (!res.ok) return { ok: false, error: await responseErrorMessage(res) };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
async function readPipelineExtensions() {
  try {
    const res = await fetch("/api/ui/kanban/pipeline-extensions", { cache: "no-store" });
    if (!res.ok) return { kinds: [], proofs: [] };
    const body = await res.json();
    return { kinds: Array.isArray(body.kinds) ? body.kinds : [], proofs: Array.isArray(body.proofs) ? body.proofs : [] };
  } catch {
    return { kinds: [], proofs: [] };
  }
}

// src/replace-notice.ts
var notice = null;
var listeners2 = /* @__PURE__ */ new Set();
function subscribeReplaceNotice(listener) {
  listeners2.add(listener);
  return () => {
    listeners2.delete(listener);
  };
}
function setReplaceNotice(pipelineId, stepId, steps, removed) {
  notice = removed.length ? { pipelineId, stepId, after: JSON.stringify(steps), removed } : null;
  for (const listener of listeners2) listener();
}
function currentReplaceNotice() {
  return notice;
}
function replaceNoticeFor(current, pipelineId, stepId, steps) {
  return current && current.pipelineId === pipelineId && current.stepId === stepId && current.after === JSON.stringify(steps) ? current.removed : [];
}

// src/step-icons.ts
var STEP_ICONS = {
  code: CodeXml,
  "search-check": SearchCheck,
  "git-merge": GitMerge,
  "book-open": BookOpen,
  user: User,
  "shield-check": ShieldCheck,
  "file-text": FileText,
  bug: Bug,
  rocket: Rocket
};
function templateIcon(tpl) {
  if (tpl.icon && STEP_ICONS[tpl.icon]) return STEP_ICONS[tpl.icon];
  if (tpl.executor === "human") return User;
  if (tpl.kind) return { code: CodeXml, review: SearchCheck, merge: GitMerge, doc: BookOpen, chore: Shapes }[tpl.kind];
  const repository = tpl.repository ?? (tpl.agentType ? defaultRepositoryOf(tpl.agentType) : "writes_worktree");
  return { none: Shapes, reads_worktree: SearchCheck, writes_worktree: CodeXml, merges_branch: GitMerge }[repository];
}

// src/step-library-api.ts
import { useEffect, useState as useState2 } from "react";
import {
  responseErrorMessage as responseErrorMessage2
} from "@timon/system";
import { apiErrorMessage as apiErrorMessage2 } from "@timon/ui";
var RESETTABLE_TEMPLATE_FIELDS = [
  "icon",
  "description",
  "runner",
  "assignee",
  "instructions",
  "backend",
  "model",
  "fallbackBackend",
  "fallbackModel"
];
var BASE2 = "/api/ui/kanban/steps";
async function listStepTemplates() {
  try {
    const res = await fetch(BASE2, { cache: "no-store" });
    if (!res.ok) return { ok: false, error: await responseErrorMessage2(res) };
    const body = await res.json();
    return { ok: true, value: Array.isArray(body.templates) ? body.templates : [] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
async function write2(url, method, body) {
  try {
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      const template = json?.template;
      if (template) return { ok: true, value: template };
    }
    return {
      ok: false,
      error: apiErrorMessage2(json, { status: res.status }),
      status: res.status,
      conflict: method === "PATCH" && res.status === 409,
      issues: res.status === 400 ? readIssues(json) : []
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), status: 0, conflict: false, issues: [] };
  }
}
function createStepTemplate(body) {
  return write2(BASE2, "POST", body);
}
function updateStepTemplate(stored, draft, expectedCreatedAt) {
  const reset = RESETTABLE_TEMPLATE_FIELDS.filter((key) => stored[key] !== void 0 && draft[key] === void 0);
  return write2(`${BASE2}/${encodeURIComponent(stored.id)}`, "PATCH", {
    ...draft,
    version: stored.version,
    ...reset.length ? { reset } : {},
    ...expectedCreatedAt !== void 0 ? { expectedCreatedAt } : {}
  });
}
function duplicateStepTemplate(id, body = {}) {
  return write2(`${BASE2}/${encodeURIComponent(id)}/duplicate`, "POST", body);
}
async function deleteStepTemplate(id) {
  try {
    const res = await fetch(`${BASE2}/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return { ok: false, error: await responseErrorMessage2(res) };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
function templateBody(t4) {
  const body = {
    name: t4.name,
    description: t4.description,
    executor: t4.executor,
    instructions: t4.instructions,
    output: t4.output,
    proof: t4.proof
  };
  for (const key of ["icon", "agentType", "repository", "passWhen", "kind", "runner", "assignee", "backend", "model", "fallbackBackend", "fallbackModel"]) {
    if (t4[key] !== void 0) body[key] = t4[key];
  }
  return body;
}
function templateChanged(stored, draft) {
  return JSON.stringify(templateBody(stored)) !== JSON.stringify(templateBody(draft));
}
function useStepLibrary(active) {
  const [templates, setTemplates] = useState2([]);
  useEffect(() => {
    if (!active) return;
    let live = true;
    void listStepTemplates().then((read) => {
      if (live && read.ok) setTemplates(read.value);
    });
    return () => {
      live = false;
    };
  }, [active]);
  return templates;
}

// src/pipeline-step-editing.tsx
function useStepPatch(editor, pipeline) {
  return (id, patch) => editor.edit({ name: pipeline.name, steps: updateStep(pipeline.steps, id, patch) });
}
function useInheritedContract(ref) {
  const [read, setRead] = useState3(null);
  useEffect2(() => {
    if (!ref) return;
    let live = true;
    void readInheritedContract(ref).then((value) => {
      if (live) setRead({ ref, value });
    });
    return () => {
      live = false;
    };
  }, [ref]);
  return ref && read?.ref === ref ? read.value : null;
}
function TemplateLink({ template, onDetach }) {
  return /* @__PURE__ */ createElement2("div", { "data-step-template": template, className: "flex flex-col gap-1 rounded-lg bg-muted/50 px-2.5 py-2" }, /* @__PURE__ */ createElement2("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.templateLinked", { template })), /* @__PURE__ */ createElement2(Button, { type: "button", variant: "ghost", size: "sm", "data-step-template-detach": true, className: "self-start", onClick: onDetach }, t2("kanbanPipelines.edit.templateDetach")));
}
function IssueLines({ issues }) {
  if (!issues.length) return null;
  return /* @__PURE__ */ createElement2("ul", { "data-step-issues": true, className: "m-0 flex list-none flex-col gap-0.5 p-0" }, issues.map((issue, i) => /* @__PURE__ */ createElement2("li", { key: i, role: "alert", className: "rounded-md bg-destructive/10 px-2 py-1 text-[11.5px] text-destructive" }, issue.message)));
}
function InsertEntry({ icon: Icon, name, hint, onClick, data }) {
  return /* @__PURE__ */ createElement2("button", { type: "button", ...data, onClick, className: "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted" }, /* @__PURE__ */ createElement2(Icon, { className: "size-4 flex-none text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { className: "flex min-w-0 flex-col" }, /* @__PURE__ */ createElement2("span", { className: "truncate text-[13px]" }, name), hint && /* @__PURE__ */ createElement2("span", { className: "truncate text-[11.5px] text-muted-foreground" }, hint)));
}
var kindChoice = (kind) => (steps) => {
  const step = defaultStep(kind, steps);
  return kind === "doc" ? step : setAgentType(step, agentTypeOfPost(kind));
};
function StepChoices({ open, title, kinds, kindLabel: kindLabel2, onPick, onCreateType }) {
  const library = useStepLibrary(open).filter((tpl) => !tpl.builtin);
  const fits = (template) => {
    const kind = templateKindOf(template);
    return kind === "human" || kind !== void 0 && (kind !== "doc" || kinds.includes("doc"));
  };
  return /* @__PURE__ */ createElement2("div", { className: "flex max-h-[60vh] flex-col gap-1 overflow-y-auto p-2" }, /* @__PURE__ */ createElement2("p", { className: "m-0 px-2 pb-1 text-[11.5px] text-muted-foreground" }, title), kinds.map((kind) => /* @__PURE__ */ createElement2(
    InsertEntry,
    {
      key: kind,
      data: { "data-insert-kind": kind },
      onClick: () => onPick(kindChoice(kind)),
      icon: templateIcon({ executor: "agent", kind }),
      name: kindLabel2(kind)
    }
  )), /* @__PURE__ */ createElement2(
    InsertEntry,
    {
      data: { "data-insert-kind": "human" },
      onClick: () => onPick(humanStep),
      icon: templateIcon({ executor: "human" }),
      name: kindLabel2("human"),
      hint: t2("kanbanPipelines.edit.insertPersonHint")
    }
  ), library.some(fits) && /* @__PURE__ */ createElement2("p", { className: "m-0 px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t2("kanbanPipelines.edit.fromLibrary")), library.filter(fits).map((template) => /* @__PURE__ */ createElement2(
    InsertEntry,
    {
      key: template.id,
      data: { "data-insert-template": `${template.id}@${template.version}` },
      onClick: () => onPick((steps) => templateStep(template, steps)),
      icon: templateIcon(template),
      name: template.name,
      hint: template.description || void 0
    }
  )), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-insert-new-type": true,
      onClick: onCreateType,
      className: "mt-1 flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] font-medium text-primary hover:bg-primary/10"
    },
    /* @__PURE__ */ createElement2(Plus, { className: "size-4 flex-none", "aria-hidden": true }),
    t2("kanbanPipelines.edit.newStepType")
  ));
}
function InsertStepButton({
  editor,
  pipeline,
  afterId,
  kindLabel: kindLabel2
}) {
  const [open, setOpen] = useState3(false);
  const anchor = useRef2(null);
  const kinds = insertableKinds(pipeline.steps, afterId);
  if (editor.readOnly || !kinds.length) return null;
  const pick = (choice) => {
    const step = choice(pipeline.steps);
    if (!step) return;
    const next = insertBuiltStep(pipeline.steps, afterId, step);
    editor.edit({ name: pipeline.name, steps: next.steps });
    editor.selectStep(next.id);
    setOpen(false);
  };
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "button",
    {
      ref: anchor,
      type: "button",
      "data-insert-after": afterId,
      "aria-label": t2("kanbanPipelines.edit.insertAfter", { step: afterId }),
      "aria-expanded": open,
      disabled: editor.saving,
      onClick: () => setOpen((o) => !o),
      className: "grid size-6 place-items-center rounded-full bg-card text-muted-foreground shadow-sm ring-1 ring-success/50 transition-colors hover:bg-primary hover:text-primary-foreground"
    },
    /* @__PURE__ */ createElement2(Plus, { className: "size-3.5", "aria-hidden": true })
  ), /* @__PURE__ */ createElement2(
    AnchoredPopover,
    {
      open,
      onClose: () => setOpen(false),
      anchorRef: anchor,
      align: "start",
      width: 260,
      label: t2("kanbanPipelines.edit.insertTitle")
    },
    /* @__PURE__ */ createElement2(
      StepChoices,
      {
        open,
        title: t2("kanbanPipelines.edit.insertTitle"),
        kinds,
        kindLabel: kindLabel2,
        onPick: pick,
        onCreateType: () => {
          setOpen(false);
          startNewStepType({ pipelineId: pipeline.id, afterId });
        }
      }
    )
  ));
}
function FirstStepButton({ editor, pipeline, kindLabel: kindLabel2 }) {
  const [open, setOpen] = useState3(false);
  const anchor = useRef2(null);
  if (editor.readOnly) return null;
  const pick = (choice) => {
    const step = choice([]);
    if (!step) return;
    const next = insertFirstStep(step);
    editor.edit({ name: pipeline.name, steps: next.steps });
    editor.selectStep(next.id);
    setOpen(false);
  };
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    Button,
    {
      ref: anchor,
      type: "button",
      variant: "outline",
      size: "sm",
      "data-add-first-step": true,
      "aria-expanded": open,
      disabled: editor.saving,
      onClick: () => setOpen((o) => !o)
    },
    /* @__PURE__ */ createElement2(Plus, { "aria-hidden": true }),
    t2("kanbanPipelines.edit.addFirstStep")
  ), /* @__PURE__ */ createElement2(
    AnchoredPopover,
    {
      open,
      onClose: () => setOpen(false),
      anchorRef: anchor,
      align: "start",
      width: 260,
      label: t2("kanbanPipelines.edit.insertTitle")
    },
    /* @__PURE__ */ createElement2(
      StepChoices,
      {
        open,
        title: t2("kanbanPipelines.edit.insertTitle"),
        kinds: STEP_KIND_ORDER.filter((k) => k !== "doc"),
        kindLabel: kindLabel2,
        onPick: pick,
        onCreateType: () => {
          setOpen(false);
          startNewStepType({ pipelineId: pipeline.id, afterId: "" });
        }
      }
    )
  ));
}
function ReplaceStepList({ editor, pipeline, step, kindLabel: kindLabel2, open, onDone }) {
  const pick = (choice) => {
    const built = choice(pipeline.steps.filter((s) => s.id !== step.id));
    if (!built) return;
    const next = replaceStep(pipeline.steps, step.id, built);
    editor.edit({ name: pipeline.name, steps: next.steps });
    editor.selectStep(step.id);
    setReplaceNotice(pipeline.id, step.id, next.steps, next.removed);
    onDone();
  };
  return /* @__PURE__ */ createElement2(
    StepChoices,
    {
      open,
      title: t2("kanbanPipelines.replace.title", { step: step.id }),
      kinds: replaceableKinds(pipeline.steps, step.id),
      kindLabel: kindLabel2,
      onPick: pick,
      onCreateType: () => {
        onDone();
        startNewStepType({ pipelineId: pipeline.id, afterId: step.id, replace: true });
      }
    }
  );
}
function canReplaceStep(editor, step) {
  return !editor.readOnly && step.scope === "part" && step.createdBy === "daemon";
}
function replaceRemovalText(removal, editedId) {
  return removal.step === editedId ? t2(`kanbanPipelines.replace.removed.${removal.event}`, { step: removal.to }) : t2(`kanbanPipelines.replace.removed.${removal.event}From`, { from: removal.step, step: removal.to });
}
function modelTrigger(props, { label, value, inherit, issue }) {
  return /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      ...props,
      title: label,
      className: cn2(
        INSPECTOR_FIELD,
        "flex flex-1 items-center gap-1.5 pl-2 pr-2.5 text-left hover:bg-muted disabled:opacity-60",
        issue && "ring-1 ring-destructive"
      )
    },
    /* @__PURE__ */ createElement2("span", { className: cn2("min-w-0 flex-1 truncate", !value && "text-muted-foreground") }, value ?? inherit),
    /* @__PURE__ */ createElement2(ChevronDown, { className: "size-3.5 flex-none text-muted-foreground", "aria-hidden": true })
  );
}
function Labelled({ label, children, aside }) {
  return /* @__PURE__ */ createElement2("label", { "data-labelled": true, className: "flex flex-col gap-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", { className: "font-medium" }, label), /* @__PURE__ */ createElement2("span", { className: "flex w-full min-w-0 [&>*]:w-full [&>*]:min-w-0 [&>*]:flex-1" }, children), aside != null && aside !== "" && /* @__PURE__ */ createElement2("span", { "data-labelled-aside": true, className: "text-[11.5px] text-muted-foreground" }, aside));
}
var rolesRead = null;
function readAgentRoles() {
  if (rolesRead) return rolesRead;
  const read = fetch("/api/ui/agent-roles", { cache: "no-store" }).then((res) => res.ok ? res.json() : { roles: void 0 }).then((body) => (Array.isArray(body.roles) ? body.roles : []).flatMap((r) => {
    const role = r;
    if (typeof role.id !== "string" || role.id === "orchestrator") return [];
    return [{ id: role.id, label: typeof role.label === "string" && role.label ? role.label : role.id }];
  })).catch(() => []);
  rolesRead = read;
  void read.then((list) => {
    if (!list.length && rolesRead === read) rolesRead = null;
  });
  return read;
}
function useAgentRoles() {
  const [roles, setRoles] = useState3(null);
  useEffect2(() => {
    let live = true;
    void readAgentRoles().then((list) => {
      if (live) setRoles(list);
    });
    return () => {
      live = false;
    };
  }, []);
  return roles?.length ? roles : BUILTIN_AGENT_TYPES.map((id) => ({ id, label: id }));
}
function agentTypeLabel(id, roles = []) {
  const key = `kanbanPipelines.agentType.role.${id}`;
  if (BUILTIN_AGENT_TYPES.includes(id) && hasKey(key)) return t2(key);
  return roles.find((r) => r.id === id)?.label ?? id;
}
var PERSON = ":person";
function RunnerField({ value, allowPerson, onChange, issues = [], legacy }) {
  const roles = useAgentRoles();
  const known = value === null || value === PERSON || roles.some((r) => r.id === value);
  const aside = value === PERSON ? t2("kanbanPipelines.agentType.personHint") : value ? t2("kanbanPipelines.agentType.hint", { type: agentTypeLabel(value, roles) }) : null;
  return /* @__PURE__ */ createElement2("div", { "data-edit-runner": true, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.agentType.label"), aside }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-agent-type": true,
      value: value ?? "",
      className: cn2(issues.length && "ring-1 ring-destructive"),
      onChange: (e) => {
        if (e.target.value) onChange(e.target.value);
      }
    },
    value === null && /* @__PURE__ */ createElement2("option", { value: "" }, t2("kanbanPipelines.agentType.choose")),
    !known && /* @__PURE__ */ createElement2("option", { value }, value),
    roles.map((r) => /* @__PURE__ */ createElement2("option", { key: r.id, value: r.id }, agentTypeLabel(r.id, roles))),
    allowPerson && /* @__PURE__ */ createElement2("option", { value: PERSON }, t2("kanbanPipelines.agentType.person"))
  )), /* @__PURE__ */ createElement2("a", { href: "/agents", "data-agent-types-link": true, className: "self-start text-[11.5px] font-medium text-primary hover:underline" }, t2("kanbanPipelines.agentType.manage")), legacy, /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function LegacyRunner({ step, agentType, onConvert }) {
  const roles = useAgentRoles();
  const said = step.agent ? t2("kanbanPipelines.agentType.legacyAgent", { agent: step.agent }) : t2("kanbanPipelines.agentType.legacyPost", { role: step.role ?? step.kind });
  return /* @__PURE__ */ createElement2("div", { "data-legacy-runner": step.agent ? "agent" : "post", className: "flex flex-col gap-1 rounded-md bg-muted/50 px-2.5 py-2 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2("span", null, said), onConvert && agentType && /* @__PURE__ */ createElement2(Button, { type: "button", size: "sm", variant: "ghost", "data-legacy-convert": true, className: "self-start", onClick: onConvert }, t2("kanbanPipelines.agentType.convert", { type: agentTypeLabel(agentType, roles) })));
}
function RepositoryField({ value, onChange, issues = [] }) {
  return /* @__PURE__ */ createElement2("div", { "data-edit-repository-field": true, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.repository.label"), aside: t2(`kanbanPipelines.repository.help.${value}`) }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-repository": true,
      value,
      className: cn2(issues.length && "ring-1 ring-destructive"),
      onChange: (e) => onChange(e.target.value)
    },
    STEP_REPOSITORY.map((r) => /* @__PURE__ */ createElement2("option", { key: r, value: r }, t2(`kanbanPipelines.repository.option.${r}`)))
  )), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function PassWhenField({ step, onChange, issues = [] }) {
  const pass = passWhenOf(step);
  const enums = decisionFields(step);
  const values = pass.rule === "decision" ? step.output[pass.field]?.type === "enum" ? step.output[pass.field].values : [] : [];
  const pick = (rule) => {
    if (rule === "contract") onChange({ rule: "contract" });
    else if (rule === "approved_by_human") onChange({ rule: "approved_by_human" });
    else if (enums[0]) {
      const next = decisionOn(step, enums[0]);
      if (next) onChange(next);
    }
  };
  return /* @__PURE__ */ createElement2("div", { "data-edit-pass-when-field": true, className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.passWhen.label"), aside: t2(`kanbanPipelines.passWhen.help.${pass.rule}`) }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-pass-when": true,
      value: pass.rule,
      className: cn2(issues.length && "ring-1 ring-destructive"),
      onChange: (e) => pick(e.target.value)
    },
    /* @__PURE__ */ createElement2("option", { value: "contract" }, t2("kanbanPipelines.passWhen.option.contract")),
    /* @__PURE__ */ createElement2("option", { value: "decision", disabled: !enums.length && pass.rule !== "decision" }, t2(enums.length || pass.rule === "decision" ? "kanbanPipelines.passWhen.option.decision" : "kanbanPipelines.passWhen.option.decisionNeedsField")),
    /* @__PURE__ */ createElement2("option", { value: "approved_by_human" }, t2("kanbanPipelines.passWhen.option.approved_by_human"))
  )), pass.rule === "decision" && /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.passWhen.field") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-pass-field": true,
      value: pass.field,
      onChange: (e) => {
        const next = decisionOn(step, e.target.value, pass.passing);
        if (next) onChange(next);
      }
    },
    !enums.includes(pass.field) && /* @__PURE__ */ createElement2("option", { value: pass.field }, pass.field),
    enums.map((name) => /* @__PURE__ */ createElement2("option", { key: name, value: name }, name))
  )), values.length > 0 && /* @__PURE__ */ createElement2("fieldset", { "data-edit-passing": true, className: "m-0 flex flex-col gap-1 border-0 p-0 text-[12px]" }, /* @__PURE__ */ createElement2("legend", { className: "pb-1 font-medium" }, t2("kanbanPipelines.passWhen.passing")), values.map((v) => {
    const on = pass.passing.includes(v);
    return /* @__PURE__ */ createElement2("label", { key: v, className: "flex items-center gap-2" }, /* @__PURE__ */ createElement2(
      "input",
      {
        type: "checkbox",
        "data-edit-passing-value": v,
        checked: on,
        disabled: on && pass.passing.length === 1,
        onChange: (e) => onChange({
          rule: "decision",
          field: pass.field,
          passing: e.target.checked ? values.filter((x) => x === v || pass.passing.includes(x)) : pass.passing.filter((x) => x !== v)
        })
      }
    ), v);
  }))), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function StepRunnerFields({ editor, pipeline, step, readOnlyText }) {
  const patch = useStepPatch(editor, pipeline);
  const agents = useAgents();
  const issuesOf = (...prefixes) => stepIssues(editor.issues, pipeline.steps, step.id, prefixes);
  const person = step.kind === "human";
  const free = step.scope === "part" && step.createdBy === "daemon" && step.template === void 0;
  if (editor.readOnly || !(canChooseAgentType(step) || person && free)) {
    return /* @__PURE__ */ createElement2("div", { "data-runner-readonly": true, className: "flex flex-col gap-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", { className: "font-medium" }, t2("kanbanPipelines.agentType.label")), /* @__PURE__ */ createElement2("span", { className: "text-muted-foreground" }, readOnlyText));
  }
  const roleOf = (name) => agents.find((a) => a.name.toLowerCase() === name.toLowerCase())?.role ?? void 0;
  const shown = person ? { agentType: PERSON, legacy: null } : shownAgentType(step, roleOf);
  const change = (next) => patch(step.id, (s) => {
    if (next === PERSON) return s.kind === "human" ? s : toPersonStep(s);
    if (s.kind === "human") return toAgentStep(s, next);
    return setAgentType(s, next);
  });
  return /* @__PURE__ */ createElement2("div", { "data-edit-agent-type-fields": true, className: "flex flex-col gap-3" }, /* @__PURE__ */ createElement2(
    RunnerField,
    {
      value: shown.agentType,
      allowPerson: true,
      onChange: change,
      issues: issuesOf("agentType", "role", "agent"),
      legacy: shown.legacy ? /* @__PURE__ */ createElement2(LegacyRunner, { step, agentType: shown.agentType, onConvert: () => shown.agentType && change(shown.agentType) }) : void 0
    }
  ), step.agentType !== void 0 && /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    RepositoryField,
    {
      value: step.repository ?? defaultRepositoryOf(step.agentType),
      issues: issuesOf("repository", "kind"),
      onChange: (r) => patch(step.id, (s) => setRepository(s, r))
    }
  ), /* @__PURE__ */ createElement2(PassWhenField, { step, issues: issuesOf("passWhen"), onChange: (p) => patch(step.id, (s) => setPassWhen(s, p)) })));
}
function AgentFields({
  editor,
  pipeline,
  step
}) {
  const patch = useStepPatch(editor, pipeline);
  const instructionsId = useId2();
  const issuesOf = (...prefixes) => stepIssues(editor.issues, pipeline.steps, step.id, prefixes);
  const modelIssues = issuesOf("backend", "model");
  const fallbackIssues = issuesOf("fallbackBackend", "fallbackModel");
  const instructionIssues = issuesOf("instructions");
  const model = step.backend ? { backend: step.backend, model: step.model ?? "" } : null;
  const fallback = step.fallbackBackend && step.fallbackBackend !== "none" ? { backend: step.fallbackBackend, model: step.fallbackModel ?? "" } : null;
  const never = step.fallbackBackend === "none";
  const inherited = useInheritedContract(step.template);
  const linked = step.template !== void 0;
  const templateModel = linked && !!inherited?.models.backend;
  const templateFallback = linked && !!inherited?.models.fallbackBackend;
  const neverLocked = fallbackNeverLocked(step, inherited);
  const fromTemplate = t2("kanbanPipelines.edit.modelFromTemplate");
  const inherit = t2("kanbanPipelines.inspector.modelFromAgent");
  const primaryInherit = templateModel ? { label: fromTemplate, hint: t2("kanbanPipelines.edit.modelFromTemplateHint") } : { label: inherit, hint: t2("kanbanPipelines.edit.modelFromAgentHint") };
  const fallbackInherit = templateFallback ? { label: fromTemplate, hint: t2("kanbanPipelines.edit.modelFromTemplateHint") } : { label: inherit };
  const modelAside = modelFromTemplate(step, inherited) ? t2("kanbanPipelines.edit.modelIsTemplate") : null;
  const fallbackAside = fallbackFromTemplate(step, inherited) ? t2("kanbanPipelines.edit.modelIsTemplate") : null;
  return /* @__PURE__ */ createElement2("div", { "data-edit-agent": true, className: "flex flex-col gap-3" }, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.inspector.models"), aside: modelAside }, /* @__PURE__ */ createElement2("span", { "data-edit-model": true, className: "flex min-w-0 flex-1 justify-end" }, /* @__PURE__ */ createElement2(
    ModelPickerPopover,
    {
      value: model,
      onChange: (pick) => patch(step.id, (s) => pick ? setStepModel(s, pick) : resetStepModel(s, inherited)),
      inherit: primaryInherit,
      label: t2("kanbanPipelines.inspector.models"),
      allowCustomSlug: true,
      renderTrigger: (props) => modelTrigger(props, {
        label: t2("kanbanPipelines.inspector.models"),
        value: model ? [model.backend, model.model].filter(Boolean).join(" · ") : null,
        inherit,
        issue: modelIssues.length > 0
      })
    }
  ))), /* @__PURE__ */ createElement2(IssueLines, { issues: modelIssues }), /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.inspector.fallback"), aside: fallbackAside }, /* @__PURE__ */ createElement2("span", { "data-edit-fallback": true, className: "flex min-w-0 flex-1 justify-end" }, /* @__PURE__ */ createElement2(
    ModelPickerPopover,
    {
      value: fallback,
      disabled: never && !neverLocked,
      onChange: (pick) => patch(step.id, (s) => pick ? setStepFallback(s, pick) : resetStepFallback(s, inherited)),
      inherit: fallbackInherit,
      label: t2("kanbanPipelines.inspector.fallback"),
      allowCustomSlug: true,
      renderTrigger: (props) => modelTrigger(props, {
        label: t2("kanbanPipelines.inspector.fallback"),
        value: never ? t2("kanbanPipelines.inspector.fallbackNone") : fallback ? [fallback.backend, fallback.model].filter(Boolean).join(" · ") : null,
        inherit,
        issue: fallbackIssues.length > 0
      })
    }
  ))), /* @__PURE__ */ createElement2("label", { className: "flex items-center gap-2 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2(
    "input",
    {
      type: "checkbox",
      "data-edit-fallback-never": true,
      checked: never,
      disabled: neverLocked,
      onChange: (e) => patch(step.id, (s) => setStepNeverSwitch(s, e.target.checked, inherited))
    }
  ), t2("kanbanPipelines.edit.fallbackNever")), neverLocked && /* @__PURE__ */ createElement2("p", { "data-fallback-never-locked": true, className: "m-0 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.fallbackNeverTemplate")), templateModel && /* @__PURE__ */ createElement2("p", { "data-model-detach-hint": true, className: "m-0 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.modelAgentNeedsDetach")), /* @__PURE__ */ createElement2(IssueLines, { issues: fallbackIssues }), /* @__PURE__ */ createElement2("label", { htmlFor: instructionsId, className: "pt-1 text-[12px] font-medium" }, t2("kanbanPipelines.inspector.instructions")), /* @__PURE__ */ createElement2(
    Textarea,
    {
      id: instructionsId,
      "data-edit-instructions": true,
      value: step.instructions,
      maxLength: MAX_INSTRUCTIONS_LENGTH,
      rows: 5,
      placeholder: t2("kanbanPipelines.inspector.noInstructionsHint"),
      onChange: (e) => patch(step.id, (s) => ({ ...s, instructions: e.target.value })),
      className: cn2("text-[12.5px] md:text-[12.5px]", instructionIssues.length && "ring-1 ring-destructive")
    }
  ), /* @__PURE__ */ createElement2("span", { className: "self-end text-[11px] text-muted-foreground" }, t2("kanbanPipelines.edit.instructionsCount", { count: step.instructions.length, max: MAX_INSTRUCTIONS_LENGTH })), /* @__PURE__ */ createElement2(IssueLines, { issues: instructionIssues }));
}
var peopleRead = null;
function readPeople() {
  if (peopleRead) return peopleRead;
  const read = fetch("/api/ui/users/directory", { cache: "no-store" }).then((res) => res.ok ? res.json() : { users: void 0 }).then((body) => Array.isArray(body.users) ? body.users : []).catch(() => []);
  peopleRead = read;
  void read.then((list) => {
    if (!list.length && peopleRead === read) peopleRead = null;
  });
  return read;
}
function usePeople() {
  const [people, setPeople] = useState3(null);
  useEffect2(() => {
    let live = true;
    void readPeople().then((list) => {
      if (live) setPeople(list);
    });
    return () => {
      live = false;
    };
  }, []);
  return people;
}
function assigneeText(assignee, people) {
  if (assignee === void 0 || assignee === "owner") return t2("kanbanPipelines.human.owner");
  const named = people?.find((p) => p.id === assignee.user);
  return t2("kanbanPipelines.human.named", { name: named?.name || assignee.user });
}
function AssigneeField({ editor, pipeline, step }) {
  const patch = useStepPatch(editor, pipeline);
  const people = usePeople();
  const named = step.assignee !== void 0 && step.assignee !== "owner" ? step.assignee.user : null;
  const [typed, setTyped] = useState3(named ?? "");
  const issues = stepIssues(editor.issues, pipeline.steps, step.id, ["assignee"]);
  const directory = people !== null && people.length > 0;
  return /* @__PURE__ */ createElement2("div", { "data-edit-assignee": true, className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2(
    Labelled,
    {
      label: t2("kanbanPipelines.human.assignee"),
      aside: named === null ? t2("kanbanPipelines.human.ownerHint") : t2("kanbanPipelines.human.namedHint")
    },
    /* @__PURE__ */ createElement2(
      InspectorSelect,
      {
        "data-edit-assignee-choice": true,
        value: named === null ? "owner" : "user",
        className: cn2(issues.length && "ring-1 ring-destructive"),
        onChange: (e) => patch(step.id, (s) => e.target.value === "owner" ? setAssignee(s, "owner") : setAssignee(s, { user: named ?? (directory ? people[0].id : typed.trim() || "account") }))
      },
      /* @__PURE__ */ createElement2("option", { value: "owner" }, t2("kanbanPipelines.human.owner")),
      /* @__PURE__ */ createElement2("option", { value: "user" }, t2("kanbanPipelines.human.someone"))
    )
  ), named !== null && (directory ? /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.human.person") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-assignee-user": true,
      value: named,
      onChange: (e) => patch(step.id, (s) => setAssignee(s, { user: e.target.value }))
    },
    !people.some((p) => p.id === named) && /* @__PURE__ */ createElement2("option", { value: named }, named),
    people.map((p) => /* @__PURE__ */ createElement2("option", { key: p.id, value: p.id }, p.name || p.id))
  )) : /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.human.accountId"), aside: t2("kanbanPipelines.human.accountIdHint") }, /* @__PURE__ */ createElement2(
    Input,
    {
      "data-edit-assignee-user": true,
      value: typed,
      maxLength: 200,
      onChange: (e) => setTyped(e.target.value),
      onBlur: () => {
        if (typed.trim()) patch(step.id, (s) => setAssignee(s, { user: typed.trim() }));
        else setTyped(named);
      },
      className: "h-8 text-[12.5px] md:text-[12.5px]"
    }
  ))), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function DeadlineField({ editor, pipeline, step }) {
  const issues = stepIssues(editor.issues, pipeline.steps, step.id, ["deadlineHours"]);
  return /* @__PURE__ */ createElement2("div", { "data-edit-deadline": true, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(
    Labelled,
    {
      label: t2("kanbanPipelines.human.deadline"),
      aside: step.deadlineHours === void 0 ? t2("kanbanPipelines.human.noDeadline") : t2("kanbanPipelines.human.deadlineHint")
    },
    /* @__PURE__ */ createElement2(
      Input,
      {
        type: "number",
        "data-edit-deadline-hours": true,
        min: 1,
        max: MAX_DEADLINE_HOURS,
        value: step.deadlineHours ?? "",
        placeholder: t2("kanbanPipelines.human.deadlinePlaceholder"),
        onChange: (e) => {
          const raw = e.target.value.trim();
          const n = Number(raw);
          if (raw === "") editor.edit({ name: pipeline.name, steps: setDeadline(pipeline.steps, step.id, void 0) });
          else if (Number.isFinite(n) && n > 0) editor.edit({ name: pipeline.name, steps: setDeadline(pipeline.steps, step.id, n) });
        },
        className: cn2("h-8 text-[12.5px] md:text-[12.5px]", issues.length && "ring-1 ring-destructive")
      }
    )
  ), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function HumanInstructionsField({ editor, pipeline, step }) {
  const patch = useStepPatch(editor, pipeline);
  const id = useId2();
  const issues = stepIssues(editor.issues, pipeline.steps, step.id, ["instructions"]);
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("label", { htmlFor: id, className: "text-[12px] font-medium" }, t2("kanbanPipelines.human.instructions")), /* @__PURE__ */ createElement2(
    Textarea,
    {
      id,
      "data-edit-instructions": true,
      value: step.instructions,
      maxLength: MAX_INSTRUCTIONS_LENGTH,
      rows: 4,
      placeholder: t2("kanbanPipelines.human.instructionsHint"),
      onChange: (e) => patch(step.id, (s) => ({ ...s, instructions: e.target.value })),
      className: cn2("text-[12.5px] md:text-[12.5px]", issues.length && "ring-1 ring-destructive")
    }
  ), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function GivenFieldRow({ name, field, template, issues }) {
  const type = t2(`kanbanPipelines.fieldType.${field.type === "enum" ? "enum" : field.type}`);
  return /* @__PURE__ */ createElement2("div", { "data-output-field": name, "data-output-field-given": true, className: cn2("flex flex-col gap-0.5 rounded-lg bg-muted/50 px-2.5 py-2", issues.length && "ring-1 ring-destructive") }, /* @__PURE__ */ createElement2("span", { className: "truncate text-[12px] font-medium" }, name), /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, [type, field.type === "enum" ? field.values.join(", ") : null, field.required ? t2("kanbanPipelines.inspector.required") : null].filter(Boolean).join(" · ")), /* @__PURE__ */ createElement2("span", { className: "text-[11px] text-muted-foreground" }, t2("kanbanPipelines.edit.templateGiven", { template })), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function FieldRow({
  name,
  field,
  taken,
  onChange,
  onRemove,
  issues
}) {
  const [typedName, setTypedName] = useState3(name);
  const [typedValues, setTypedValues] = useState3(field.type === "enum" ? field.values.join(", ") : "");
  const nameTaken = typedName !== name && taken.includes(typedName);
  const nameValid = SLUG.test(typedName) && !nameTaken;
  const values = parseEnumValues(typedValues);
  const valuesValid = values.length > 0 && values.every((v) => ENUM_VALUE.test(v)) && new Set(values).size === values.length;
  return /* @__PURE__ */ createElement2("div", { "data-output-field": name, className: cn2("flex flex-col gap-1.5 rounded-lg bg-muted/50 px-2.5 py-2", issues.length && "ring-1 ring-destructive") }, /* @__PURE__ */ createElement2("div", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-[12px] font-medium" }, name), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-edit-field-remove": true,
      "aria-label": t2("kanbanPipelines.edit.fieldRemove", { field: name }),
      onClick: onRemove,
      className: "grid size-7 flex-none place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
    },
    /* @__PURE__ */ createElement2(Trash2, { className: "size-3.5", "aria-hidden": true })
  )), /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.fieldName") }, /* @__PURE__ */ createElement2(
    Input,
    {
      "data-edit-field-name": true,
      value: typedName,
      "aria-invalid": !nameValid,
      onChange: (e) => setTypedName(e.target.value),
      onBlur: () => {
        if (nameValid && typedName !== name) onChange(typedName, field);
        else setTypedName(name);
      },
      className: cn2("h-8 text-[12.5px] md:text-[12.5px]", !nameValid && "ring-1 ring-destructive")
    }
  )), /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.fieldType") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-field-type": true,
      value: field.type,
      onChange: (e) => {
        const next = fieldOfType(e.target.value, field);
        if (next.type === "enum") setTypedValues(next.values.join(", "));
        onChange(name, next);
      }
    },
    FIELD_TYPES.map((type) => /* @__PURE__ */ createElement2("option", { key: type, value: type }, t2(`kanbanPipelines.fieldType.${type === "enum" ? "enum" : type}`)))
  )), nameTaken && /* @__PURE__ */ createElement2("p", { "data-field-name-taken": true, className: "m-0 text-[11.5px] text-destructive" }, t2("kanbanPipelines.edit.fieldNameTaken", { field: typedName })), field.type === "enum" && /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.fieldValues") }, /* @__PURE__ */ createElement2(
    Input,
    {
      "data-edit-field-values": true,
      placeholder: t2("kanbanPipelines.edit.fieldValuesHint"),
      value: typedValues,
      "aria-invalid": !valuesValid,
      onChange: (e) => setTypedValues(e.target.value),
      onBlur: () => {
        if (valuesValid) onChange(name, { ...field, values });
      },
      className: cn2("h-8 text-[12.5px] md:text-[12.5px]", !valuesValid && "ring-1 ring-destructive")
    }
  )), /* @__PURE__ */ createElement2("label", { className: "flex items-center gap-2 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2(
    "input",
    {
      type: "checkbox",
      "data-edit-field-required": true,
      checked: field.required,
      onChange: (e) => onChange(name, { ...field, required: e.target.checked })
    }
  ), t2("kanbanPipelines.inspector.required")), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function ContractFields({
  editor,
  pipeline,
  step
}) {
  const patch = useStepPatch(editor, pipeline);
  const inherited = useInheritedContract(step.template);
  const fields = Object.entries(step.output);
  const all = stepIssues(editor.issues, pipeline.steps, step.id, ["output"]);
  const ofField = (name) => all.filter((i) => i.path[3] === name);
  const loose = all.filter((i) => !fields.some(([name]) => i.path[3] === name));
  return /* @__PURE__ */ createElement2("div", { "data-edit-contract": true, className: "flex flex-col gap-1.5" }, step.template !== void 0 && /* @__PURE__ */ createElement2(TemplateLink, { template: step.template, onDetach: () => patch(step.id, detachedFromTemplate) }), fields.map(([name, field]) => step.template !== void 0 && isInheritedField(step, name, inherited) ? /* @__PURE__ */ createElement2(GivenFieldRow, { key: name, name, field, template: step.template, issues: ofField(name) }) : /* @__PURE__ */ createElement2(
    FieldRow,
    {
      key: name,
      name,
      field,
      issues: ofField(name),
      taken: fields.map(([other]) => other).filter((other) => other !== name),
      onChange: (next, value) => patch(step.id, (s) => setOutputField(s, next, value, name, inherited)),
      onRemove: () => patch(step.id, (s) => removeOutputField(s, name, inherited))
    }
  )), !fields.length && /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12px] text-muted-foreground" }, t2("kanbanPipelines.inspector.handsOverEmpty")), /* @__PURE__ */ createElement2(IssueLines, { issues: loose }), fields.length < MAX_OUTPUT_FIELDS && /* @__PURE__ */ createElement2(
    Button,
    {
      type: "button",
      variant: "ghost",
      size: "sm",
      "data-edit-field-add": true,
      className: "self-start",
      onClick: () => patch(step.id, (s) => setOutputField(s, uniqueFieldName(s), { type: "text", required: true }))
    },
    /* @__PURE__ */ createElement2(Plus, { "aria-hidden": true }),
    t2("kanbanPipelines.edit.fieldAdd")
  ));
}
function ProofPopover({
  step,
  proof,
  otherwise,
  anchor,
  open,
  onClose,
  onValidate,
  onRemove,
  given,
  onDetach
}) {
  const [draft, setDraft] = useState3(proof);
  const enumValues = (field) => {
    const f = step.output[field];
    return f?.type === "enum" ? f.values : [];
  };
  const values = draft.id === "review_verdict" ? enumValues(draft.field) : [];
  const approval = draft.id === "approved_by_human";
  return /* @__PURE__ */ createElement2(
    AnchoredPopover,
    {
      open,
      onClose,
      anchorRef: anchor,
      align: "start",
      width: 300,
      label: t2(`kanbanPipelines.proofKind.${draft.id}`)
    },
    /* @__PURE__ */ createElement2("div", { "data-proof-popover": draft.id, className: "flex flex-col gap-3 p-3 text-[12.5px]" }, /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-0.5" }, /* @__PURE__ */ createElement2("span", { className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t2("kanbanPipelines.edit.proofChecks")), /* @__PURE__ */ createElement2("span", { className: "font-medium" }, t2(`kanbanPipelines.proofKind.${draft.id}`)), /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, t2(`kanbanPipelines.proofHelp.${draft.id}`))), !("field" in draft) ? /* @__PURE__ */ createElement2("div", { "data-proof-approvers": true, className: "flex flex-col gap-0.5" }, /* @__PURE__ */ createElement2("span", { className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t2("kanbanPipelines.edit.approvalWho")), /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.approvalWhoText"))) : /* @__PURE__ */ createElement2(ProofFieldSelect, { step, draft, enumValues, onChange: setDraft, disabled: given !== void 0 }), draft.id === "review_verdict" && /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.proofEquals") }, /* @__PURE__ */ createElement2(
      InspectorSelect,
      {
        "data-proof-equals": true,
        value: draft.equals,
        disabled: given !== void 0,
        onChange: (e) => setDraft({ ...draft, equals: e.target.value })
      },
      !values.includes(draft.equals) && /* @__PURE__ */ createElement2("option", { value: draft.equals }, draft.equals),
      values.map((v) => /* @__PURE__ */ createElement2("option", { key: v, value: v }, v))
    )), /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-0.5 rounded-md bg-muted/50 px-2.5 py-2" }, /* @__PURE__ */ createElement2("span", { className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t2(approval ? "kanbanPipelines.edit.approvalOtherwise" : "kanbanPipelines.edit.proofOtherwise")), /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, otherwise)), given !== void 0 ? /* @__PURE__ */ createElement2("div", { "data-proof-given": true, className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.templateGiven", { template: given })), /* @__PURE__ */ createElement2(Button, { type: "button", variant: "ghost", size: "sm", "data-proof-detach": true, className: "self-start", onClick: onDetach }, t2("kanbanPipelines.edit.templateDetach"))) : /* @__PURE__ */ createElement2("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ createElement2(
      Button,
      {
        type: "button",
        variant: "ghost",
        size: "sm",
        "data-proof-remove": true,
        onClick: onRemove,
        className: "text-destructive hover:bg-destructive/10 hover:text-destructive"
      },
      /* @__PURE__ */ createElement2(Trash2, { "aria-hidden": true }),
      t2("kanbanPipelines.edit.proofRemove")
    ), /* @__PURE__ */ createElement2(Button, { type: "button", size: "sm", "data-proof-validate": true, onClick: () => onValidate(draft) }, t2("kanbanPipelines.edit.proofValidate"))))
  );
}
function ProofFieldSelect({
  step,
  draft,
  enumValues,
  onChange,
  disabled
}) {
  const fields = draft.id === "review_verdict" || draft.id === "merged_sha" ? proofFields(step, draft.id) : [];
  return /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.proofField") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-proof-field": true,
      value: draft.field,
      disabled,
      onChange: (e) => onChange(draft.id === "review_verdict" ? { ...draft, field: e.target.value, equals: enumValues(e.target.value).includes(draft.equals) ? draft.equals : enumValues(e.target.value)[0] ?? "" } : { ...draft, field: e.target.value })
    },
    !fields.includes(draft.field) && /* @__PURE__ */ createElement2("option", { value: draft.field }, draft.field),
    fields.map((f) => /* @__PURE__ */ createElement2("option", { key: f, value: f }, f))
  ));
}
function ProofRow({
  editor,
  pipeline,
  step,
  index,
  children,
  otherwise,
  issues
}) {
  const patch = useStepPatch(editor, pipeline);
  const anchor = useRef2(null);
  const [open, setOpen] = useState3(false);
  const inherited = useInheritedContract(step.template);
  const proof = step.proof[index];
  const given = step.template !== void 0 && isInheritedProof(step, index, inherited) ? step.template : void 0;
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "button",
    {
      ref: anchor,
      type: "button",
      "data-proof-open": proof.id,
      "aria-expanded": open,
      onClick: () => setOpen((o) => !o),
      className: cn2(
        "flex w-full flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-left text-[12px] hover:bg-muted",
        issues.length && "ring-1 ring-destructive"
      )
    },
    children
  ), open && /* @__PURE__ */ createElement2(
    ProofPopover,
    {
      step,
      proof,
      otherwise,
      anchor,
      open,
      onClose: () => setOpen(false),
      given,
      onDetach: () => patch(step.id, detachedFromTemplate),
      onValidate: (next) => {
        patch(step.id, (s) => setProof(s, index, next, inherited));
        setOpen(false);
      },
      onRemove: () => {
        patch(step.id, (s) => removeProof(s, index, inherited));
        setOpen(false);
      }
    }
  ), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function AddProof({ editor, pipeline, step }) {
  const patch = useStepPatch(editor, pipeline);
  const human = step.kind === "human";
  const fieldChoices = Object.keys(PROOF_FIELD_TYPE).filter((id) => !human || id === "review_verdict" && !step.proof.some((p) => p.id === "review_verdict")).map((id) => ({ id, proof: newProof(step, id) })).filter((c) => c.proof !== null);
  const choices = canAddApproval(step) && !human ? [...fieldChoices, { id: APPROVAL_PROOF, proof: { id: APPROVAL_PROOF } }] : fieldChoices;
  if (step.proof.length >= MAX_PROOFS) return null;
  if (human && step.proof.some((p) => p.id === "review_verdict")) return null;
  const needsField = !fieldChoices.length ? /* @__PURE__ */ createElement2("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.proofNeedsField")) : null;
  if (!choices.length) return needsField;
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap gap-1.5" }, choices.map(({ id, proof }) => /* @__PURE__ */ createElement2(
    Button,
    {
      key: id,
      type: "button",
      variant: "ghost",
      size: "sm",
      "data-proof-add": id,
      onClick: () => patch(step.id, (s) => setProof(s, s.proof.length, proof))
    },
    /* @__PURE__ */ createElement2(Plus, { "aria-hidden": true }),
    t2("kanbanPipelines.edit.proofAdd", { proof: t2(`kanbanPipelines.proofKind.${id}`) })
  ))), needsField);
}
function TransitionFields({
  editor,
  pipeline,
  step,
  stepName
}) {
  const patch = useStepPatch(editor, pipeline);
  if (step.scope !== "part") return null;
  const targets = transitionTargets(pipeline.steps, step.id);
  const line = partLine(pipeline.steps);
  const next = line[line.findIndex((s) => s.id === step.id) + 1];
  const option = (target, forward) => /* @__PURE__ */ createElement2("option", { key: target.id, value: target.id }, isEarlier(pipeline.steps, step.id, target.id) ? t2("kanbanPipelines.edit.passBack", { step: stepName(target) }) : t2(forward, { step: stepName(target) }));
  const onIssues = stepIssues(editor.issues, pipeline.steps, step.id, ["on"]).filter((i) => issueField(i) === "on");
  const passIssues = stepIssues(editor.issues, pipeline.steps, step.id, ["on.pass", "terminal"]);
  const failIssues = stepIssues(editor.issues, pipeline.steps, step.id, ["on.fail"]);
  const timeoutIssues = stepIssues(editor.issues, pipeline.steps, step.id, ["on.timeout"]);
  const boundIssues = stepIssues(editor.issues, pipeline.steps, step.id, ["maxIterations", "maxVisits"]);
  const events = stepEvents(step);
  const failOptions = failTargets(pipeline.steps, step.id);
  const failElsewhere = step.on.fail !== void 0 && !failOptions.some((s) => s.id === step.on.fail) ? pipeline.steps.find((s) => s.id === step.on.fail) : void 0;
  const fails = events.includes("fail") && (failOptions.length > 0 || !!failElsewhere);
  const times = events.includes("timeout") || step.on.timeout !== void 0;
  const back = ["pass", "fail", "timeout"].some((e) => step.on[e] !== void 0 && isEarlier(pipeline.steps, step.id, step.on[e]));
  const visits = visitBudget(step);
  return /* @__PURE__ */ createElement2("div", { "data-edit-transitions": true, className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2(IssueLines, { issues: onIssues }), targets.length > 0 && /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.passTo") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-pass": true,
      value: step.on.pass ?? "",
      className: cn2(passIssues.length && "ring-1 ring-destructive"),
      onChange: (e) => patch(step.id, (s) => setTransition(s, "pass", e.target.value || void 0))
    },
    /* @__PURE__ */ createElement2("option", { value: "" }, t2("kanbanPipelines.edit.passEnd")),
    next && option(next, "kanbanPipelines.edit.passNext"),
    targets.filter((target) => target.id !== next?.id).map((target) => option(target, "kanbanPipelines.edit.passNext"))
  )), /* @__PURE__ */ createElement2(IssueLines, { issues: passIssues }), fails && /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(Labelled, { label: t2(step.kind === "human" ? "kanbanPipelines.edit.failToHuman" : "kanbanPipelines.edit.failTo") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-edit-fail": true,
      value: step.on.fail ?? "",
      className: cn2(failIssues.length && "ring-1 ring-destructive"),
      onChange: (e) => patch(step.id, (s) => setTransition(s, "fail", e.target.value || void 0))
    },
    /* @__PURE__ */ createElement2("option", { value: "" }, t2("kanbanPipelines.edit.failNone")),
    failElsewhere && /* @__PURE__ */ createElement2("option", { value: failElsewhere.id }, stepName(failElsewhere)),
    failOptions.map((target) => option(target, "kanbanPipelines.edit.goTo"))
  )), /* @__PURE__ */ createElement2(IssueLines, { issues: failIssues })), times && /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    Labelled,
    {
      label: t2("kanbanPipelines.edit.timeoutLabel"),
      aside: events.includes("timeout") ? null : t2("kanbanPipelines.edit.timeoutNotRun")
    },
    /* @__PURE__ */ createElement2(
      InspectorSelect,
      {
        "data-edit-timeout": true,
        value: step.on.timeout ?? "",
        className: cn2(timeoutIssues.length && "ring-1 ring-destructive"),
        onChange: (e) => patch(step.id, (s) => setTransition(s, "timeout", e.target.value || void 0))
      },
      /* @__PURE__ */ createElement2("option", { value: "" }, t2("kanbanPipelines.edit.timeoutNone")),
      targets.map((target) => option(target, "kanbanPipelines.edit.goTo"))
    )
  ), /* @__PURE__ */ createElement2(IssueLines, { issues: timeoutIssues })), back && /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.maxIterations"), aside: t2("kanbanPipelines.edit.maxIterationsHint") }, /* @__PURE__ */ createElement2(
    Input,
    {
      type: "number",
      "data-edit-max-iterations": true,
      min: MAX_ITERATIONS.min,
      max: MAX_ITERATIONS.max,
      value: step.maxIterations,
      onChange: (e) => {
        const n = Math.round(Number(e.target.value));
        if (Number.isFinite(n)) patch(step.id, (s) => ({ ...s, maxIterations: Math.min(MAX_ITERATIONS.max, Math.max(MAX_ITERATIONS.min, n)) }));
      },
      className: "h-8 text-[12.5px] md:text-[12.5px]"
    }
  )), /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.edit.maxVisits"), aside: t2("kanbanPipelines.edit.maxVisitsHint", { max: visits }) }, /* @__PURE__ */ createElement2(
    Input,
    {
      type: "number",
      "data-edit-max-visits": true,
      min: 1,
      max: MAX_VISITS,
      value: step.maxVisits ?? "",
      placeholder: String(visits),
      onChange: (e) => {
        const raw = e.target.value.trim();
        const n = Number(raw);
        if (raw === "") patch(step.id, (s) => setMaxVisits(s, void 0));
        else if (Number.isFinite(n)) patch(step.id, (s) => setMaxVisits(s, n));
      },
      className: cn2("h-8 text-[12.5px] md:text-[12.5px]", boundIssues.length && "ring-1 ring-destructive")
    }
  )), /* @__PURE__ */ createElement2(IssueLines, { issues: boundIssues }), /* @__PURE__ */ createElement2("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, t2("kanbanPipelines.edit.lineNote")));
}
function AddJobStepButton({
  editor,
  pipeline,
  kindLabel: kindLabel2
}) {
  const [open, setOpen] = useState3(false);
  const anchor = useRef2(null);
  const { github, plugins } = insertableJobKinds(pipeline.steps, editor.extensions);
  if (editor.readOnly || !github.length && !plugins.length) return null;
  const done = (next) => {
    editor.edit({ name: pipeline.name, steps: next.steps });
    editor.selectStep(next.id);
    setOpen(false);
  };
  const insertGithub = (kind) => done(insertGithubStep(pipeline.steps, kind));
  const insertPlugin = (view) => done(insertPluginStep(pipeline.steps, view));
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "button",
    {
      ref: anchor,
      type: "button",
      "data-insert-github": true,
      "aria-label": t2("kanbanPipelines.edit.addJobStep"),
      title: t2("kanbanPipelines.edit.addJobStep"),
      "aria-expanded": open,
      disabled: editor.saving,
      onClick: () => setOpen((o) => !o),
      className: "grid size-6 place-items-center rounded-full bg-card text-muted-foreground shadow-sm ring-1 ring-muted-foreground/40 transition-colors hover:bg-primary hover:text-primary-foreground"
    },
    /* @__PURE__ */ createElement2(Plus, { className: "size-3.5", "aria-hidden": true })
  ), /* @__PURE__ */ createElement2(
    AnchoredPopover,
    {
      open,
      onClose: () => setOpen(false),
      anchorRef: anchor,
      align: "start",
      width: 280,
      label: t2("kanbanPipelines.edit.addJobStep")
    },
    /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1 p-2" }, /* @__PURE__ */ createElement2("p", { className: "m-0 px-2 pb-1 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.edit.addJobStepHint")), github.map((kind) => /* @__PURE__ */ createElement2(
      "button",
      {
        key: kind,
        type: "button",
        "data-insert-kind": kind,
        onClick: () => insertGithub(kind),
        className: "flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted"
      },
      /* @__PURE__ */ createElement2("span", { className: "text-[13px]" }, kindLabel2(kind)),
      /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, t2(`kanbanPipelines.kindHelp.${kind}`))
    )), plugins.length > 0 && /* @__PURE__ */ createElement2("p", { className: "m-0 px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t2("kanbanPipelines.plugin.fromPlugins")), plugins.map((view) => /* @__PURE__ */ createElement2(
      "button",
      {
        key: view.kind,
        type: "button",
        "data-insert-kind": view.kind,
        "data-insert-plugin-kind": view.kind,
        onClick: () => insertPlugin(view),
        className: "flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted"
      },
      /* @__PURE__ */ createElement2("span", { className: "text-[13px]" }, view.label),
      /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, view.description ?? t2("kanbanPipelines.plugin.providedBy", { plugin: view.plugin_id }))
    )))
  ));
}
function linesOf(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}
function PluginConfigInput({
  name,
  field,
  value,
  onChange
}) {
  const label = field.label ?? name;
  const id = useId2();
  switch (field.type) {
    case "boolean":
      return /* @__PURE__ */ createElement2("label", { "data-plugin-config": name, className: "flex items-center gap-2 text-[12px]" }, /* @__PURE__ */ createElement2("input", { type: "checkbox", checked: value === true, onChange: (e) => onChange(e.target.checked) }), /* @__PURE__ */ createElement2("span", { className: "font-medium" }, label));
    case "enum":
      return /* @__PURE__ */ createElement2(Labelled, { label }, /* @__PURE__ */ createElement2(
        InspectorSelect,
        {
          "data-plugin-config": name,
          value: typeof value === "string" ? value : "",
          onChange: (e) => onChange(e.target.value || void 0)
        },
        /* @__PURE__ */ createElement2("option", { value: "" }, t2(field.required ? "kanbanPipelines.plugin.choose" : "kanbanPipelines.plugin.none")),
        (field.values ?? []).map((v) => /* @__PURE__ */ createElement2("option", { key: v, value: v }, v))
      ));
    case "number":
      return /* @__PURE__ */ createElement2(Labelled, { label }, /* @__PURE__ */ createElement2(
        Input,
        {
          "data-plugin-config": name,
          type: "number",
          className: "h-8 text-[12.5px]",
          value: typeof value === "number" ? String(value) : "",
          onChange: (e) => onChange(e.target.value === "" || !Number.isFinite(Number(e.target.value)) ? void 0 : Number(e.target.value))
        }
      ));
    case "markdown":
    case "list":
    case "file_list":
    case "link_list": {
      const list = field.type !== "markdown";
      const text = Array.isArray(value) ? value.join("\n") : typeof value === "string" ? value : "";
      return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1 text-[12px]" }, /* @__PURE__ */ createElement2("label", { htmlFor: id, className: "font-medium" }, label), /* @__PURE__ */ createElement2(
        Textarea,
        {
          id,
          "data-plugin-config": name,
          rows: 3,
          className: "text-[12.5px]",
          value: text,
          placeholder: list ? t2("kanbanPipelines.plugin.onePerLine") : void 0,
          onChange: (e) => onChange(list ? linesOf(e.target.value) : e.target.value)
        }
      ));
    }
    default:
      return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1 text-[12px]" }, /* @__PURE__ */ createElement2("label", { htmlFor: id, className: "font-medium" }, label), /* @__PURE__ */ createElement2(
        Input,
        {
          id,
          "data-plugin-config": name,
          className: "h-8 text-[12.5px]",
          value: typeof value === "string" ? value : "",
          onChange: (e) => onChange(e.target.value)
        }
      ));
  }
}
function PluginConfigFields({
  editor,
  pipeline,
  step,
  kind
}) {
  const patch = useStepPatch(editor, pipeline);
  const fields = Object.entries(kind.config_fields);
  if (!fields.length) return /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12px] text-muted-foreground" }, t2("kanbanPipelines.plugin.noSettings"));
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, fields.map(([name, field]) => /* @__PURE__ */ createElement2("div", { key: name, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(
    PluginConfigInput,
    {
      name,
      field,
      value: step.config?.[name],
      onChange: (value) => patch(step.id, (s) => setStepConfig(s, name, value))
    }
  ), /* @__PURE__ */ createElement2(IssueLines, { issues: stepIssues(editor.issues, pipeline.steps, step.id, [`config.${name}`]) }))), /* @__PURE__ */ createElement2(IssueLines, { issues: stepIssues(editor.issues, pipeline.steps, step.id, ["config"]).filter((i) => i.path.length <= 3) }));
}
function PublicationApprovalField({
  editor,
  pipeline,
  step
}) {
  const patch = useStepPatch(editor, pipeline);
  const issues = stepIssues(editor.issues, pipeline.steps, step.id, ["proof"]);
  return /* @__PURE__ */ createElement2("div", { "data-edit-publication-approval": true, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("label", { className: "flex items-center gap-2 text-[12px]" }, /* @__PURE__ */ createElement2(
    "input",
    {
      type: "checkbox",
      checked: hasApproval(step),
      onChange: (e) => patch(step.id, (s) => setPublicationApproval(s, e.target.checked))
    }
  ), t2("kanbanPipelines.publication.toggle")), /* @__PURE__ */ createElement2("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t2("kanbanPipelines.publication.hint")), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}
function OnFailField({
  editor,
  pipeline,
  step
}) {
  const patch = useStepPatch(editor, pipeline);
  const mode = step.onFail ?? "ask";
  const issues = stepIssues(editor.issues, pipeline.steps, step.id, ["onFail"]);
  return /* @__PURE__ */ createElement2("div", { "data-edit-onfail": true, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(Labelled, { label: t2("kanbanPipelines.onFail.label") }, /* @__PURE__ */ createElement2(
    InspectorSelect,
    {
      "data-onfail": true,
      value: mode,
      className: cn2(issues.length && "ring-1 ring-destructive"),
      onChange: (e) => patch(step.id, (s) => setOnFail(s, e.target.value === "repair" ? "repair" : "ask"))
    },
    /* @__PURE__ */ createElement2("option", { value: "ask" }, t2("kanbanPipelines.onFail.ask")),
    /* @__PURE__ */ createElement2("option", { value: "repair" }, t2("kanbanPipelines.onFail.repair"))
  )), /* @__PURE__ */ createElement2(IssueLines, { issues }));
}

// src/product-pipeline-editor.tsx
var KIND_LOOK = {
  human: { icon: User, tint: "--warning" },
  code: { icon: CodeXml, tint: "--primary" },
  review: { icon: SearchCheck, tint: "--primary" },
  merge: { icon: GitMerge, tint: "--success" },
  doc: { icon: BookOpen, tint: "--info" },
  chore: { icon: Shapes, tint: "--primary" },
  open_pr: { icon: GitPullRequest, tint: "--success" },
  wait_checks: { icon: ListChecks, tint: "--warning" },
  wait_remote_review: { icon: UserCheck, tint: "--info" },
  wait_remote_merge: { icon: GitMerge, tint: "--success" }
};
var PLUGIN_LOOK = { icon: Puzzle, tint: "--info" };
var kindLabel = (kind) => isPluginStepKind3(kind) ? t3("kanbanPipelines.kind.plugin") : t3(`kanbanPipelines.kind.${kind}`);
function pipelineName(pipeline) {
  const key = `kanbanPipelines.builtinName.${pipeline.id}`;
  return pipeline.builtin && hasKey2(key) ? t3(key) : pipeline.name;
}
function stepTitle(step) {
  return step.id === step.kind ? kindLabel(step.kind) : t3("kanbanPipelines.stepTitle", { kind: kindLabel(step.kind), id: step.id });
}
function runnerText(step, agents) {
  if (step.agentType) return t3("kanbanPipelines.agentType.card", { type: agentTypeLabel(step.agentType) });
  if (step.agent) return t3("kanbanPipelines.runBy.card.agent", { agent: step.agent });
  if (step.role === void 0) return t3("kanbanPipelines.runnerDaemon");
  const agent = agents[step.role];
  return agent ? t3("kanbanPipelines.runBy.card.resolved", { agent, role: step.role }) : t3("kanbanPipelines.runBy.card.post", { role: step.role });
}
function pluginRunnerText(step, editor) {
  const kind = pluginKindOf(step, editor.extensions);
  return kind ? t3("kanbanPipelines.plugin.runner", { label: kind.label }) : t3("kanbanPipelines.plugin.missingShort");
}
function KindTile({ kind, size = "sm" }) {
  const { icon: Icon, tint } = isPluginStepKind3(kind) ? PLUGIN_LOOK : KIND_LOOK[kind];
  return /* @__PURE__ */ createElement3(
    "span",
    {
      "aria-hidden": true,
      className: cn3("grid flex-none place-items-center rounded-lg", size === "md" ? "size-9" : "size-7"),
      style: { background: `hsl(var(${tint}) / 0.16)`, color: `hsl(var(${tint}))` }
    },
    /* @__PURE__ */ createElement3(Icon, { className: size === "md" ? "size-[18px]" : "size-4" })
  );
}
function Chip({ children, tone = "muted" }) {
  return /* @__PURE__ */ createElement3("span", { className: cn3(
    "inline-flex flex-none items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
    tone === "accent" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
  ) }, children);
}
function ListItem({ pipeline, active, dirty, onSelect }) {
  const chain = chainSummary(pipeline);
  const words = chain.part.map(kindLabel).join(" → ");
  const job = chain.job.map(kindLabel).join(" → ");
  return /* @__PURE__ */ createElement3("li", null, /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-pipeline-item": pipeline.id,
      "aria-current": active ? "true" : void 0,
      onClick: onSelect,
      className: cn3(
        "flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-colors",
        active ? "bg-primary/10 text-foreground" : "hover:bg-muted/60"
      )
    },
    /* @__PURE__ */ createElement3("span", { className: "flex w-full items-center gap-1.5" }, /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 text-[13px] font-semibold [overflow-wrap:anywhere] pane-wide:truncate" }, pipelineName(pipeline) || t3("kanbanPipelines.edit.untitled")), dirty && /* @__PURE__ */ createElement3("span", { "data-unsaved-dot": true, title: t3("kanbanPipelines.edit.unsaved"), className: "size-2 flex-none rounded-full bg-warning" }, /* @__PURE__ */ createElement3("span", { className: "sr-only" }, t3("kanbanPipelines.edit.unsaved")))),
    /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, job ? t3("kanbanPipelines.list.chainWithJob", { part: words, job }) : words)
  ));
}
function PipelineList({ editor }) {
  const { builtin, mine } = orderPipelines(editor.pipelines);
  const section = (title, items, empty, action) => /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement3("div", { className: "flex items-center justify-between gap-2 px-3" }, /* @__PURE__ */ createElement3("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, title), action), items.length ? /* @__PURE__ */ createElement3("ul", { className: "m-0 flex list-none flex-col gap-0.5 p-0" }, items.map((p) => /* @__PURE__ */ createElement3(
    ListItem,
    {
      key: p.id,
      pipeline: p,
      active: editor.selected?.id === p.id,
      dirty: editor.dirtyIds.includes(p.id),
      onSelect: () => editor.select(p.id)
    }
  ))) : empty ? /* @__PURE__ */ createElement3("p", { className: "m-0 px-3 text-[12px] text-muted-foreground" }, empty) : null);
  const create = editor.canEdit && !editor.pipelines.some((p) => p.id === NEW_PIPELINE_ID) ? /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-pipeline-create": true,
      onClick: () => editor.create(t3("kanbanPipelines.edit.newName")),
      className: "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-primary hover:bg-primary/10"
    },
    /* @__PURE__ */ createElement3(Plus, { className: "size-3.5", "aria-hidden": true }),
    t3("kanbanPipelines.edit.new")
  ) : void 0;
  return /* @__PURE__ */ createElement3(
    ListPane,
    {
      label: t3("kanbanPipelines.list.label"),
      dirty: editor.dirtyIds.length > 0,
      current: editor.selected ? pipelineName(editor.selected) || t3("kanbanPipelines.edit.untitled") : t3("kanbanPipelines.list.label")
    },
    section(t3("kanbanPipelines.list.builtin"), builtin, null),
    section(t3("kanbanPipelines.list.mine"), mine, t3("kanbanPipelines.list.mineEmpty"), create)
  );
}
function StepMenu({ step, editor, pipeline, where = "card" }) {
  const [open, setOpen] = useState4(false);
  const anchor = useRef3(null);
  const close = () => setOpen(false);
  const replaceable = canReplaceStep(editor, step);
  const removable = !editor.readOnly && canRemoveStep(pipeline.steps, step.id);
  if (!replaceable && !removable) return null;
  const card = where === "card";
  const label = t3("kanbanPipelines.replace.menu", { step: stepTitle(step) });
  return /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(
    "button",
    {
      ref: anchor,
      type: "button",
      ...card ? { "data-step-menu": step.id } : { "data-step-actions": step.id },
      "aria-haspopup": "menu",
      "aria-expanded": !!open,
      disabled: editor.saving,
      "aria-label": label,
      title: label,
      onClick: () => setOpen((o) => o ? false : "menu"),
      className: cn3(
        "grid place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground",
        card ? "absolute right-1.5 top-1.5 size-7" : "size-8 flex-none rounded-lg"
      )
    },
    /* @__PURE__ */ createElement3(Ellipsis, { className: "size-4", "aria-hidden": true })
  ), /* @__PURE__ */ createElement3(AnchoredPopover2, { open: !!open, onClose: close, anchorRef: anchor, align: "end", width: 260, label }, open === "replace" ? /* @__PURE__ */ createElement3(ReplaceStepList, { editor, pipeline, step, kindLabel, open: true, onDone: close }) : /* @__PURE__ */ createElement3("div", { role: "menu", className: "flex flex-col gap-0.5 p-1.5" }, replaceable && /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      role: "menuitem",
      ...card ? { "data-step-menu-replace": step.id } : { "data-step-replace": step.id },
      onClick: () => setOpen("replace"),
      className: "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted"
    },
    /* @__PURE__ */ createElement3(Replace, { className: "size-4 flex-none", "aria-hidden": true }),
    t3("kanbanPipelines.replace.action")
  ), removable && /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      role: "menuitem",
      ...card ? { "data-step-menu-remove": step.id } : { "data-step-remove": step.id },
      onClick: () => {
        close();
        editor.edit({ name: pipeline.name, steps: removeStep(pipeline.steps, step.id) });
      },
      className: "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-destructive hover:bg-destructive/10"
    },
    /* @__PURE__ */ createElement3(Trash2, { className: "size-4 flex-none", "aria-hidden": true }),
    t3("kanbanPipelines.replace.remove")
  ))));
}
function ReplaceNoticeLines({ step, pipeline }) {
  const notice2 = useSyncExternalStore(subscribeReplaceNotice, currentReplaceNotice, () => null);
  const removed = replaceNoticeFor(notice2, pipeline.id, step.id, pipeline.steps);
  if (!removed.length) return null;
  return /* @__PURE__ */ createElement3("div", { "data-replace-notice": step.id, role: "status", className: "mt-1.5 flex w-full flex-col gap-0.5 rounded-md bg-warning/10 px-2.5 py-2 text-[11.5px]" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t3("kanbanPipelines.replace.removedTitle")), removed.map((r, i) => /* @__PURE__ */ createElement3("span", { key: i, "data-replace-removed": `${r.step}:${r.event}`, className: "text-muted-foreground" }, replaceRemovalText(r, step.id))));
}
function StepCard({ step, editor, pipeline, looped = false, adjusted = false }) {
  const menu = canReplaceStep(editor, step);
  return /* @__PURE__ */ createElement3("div", { className: "relative flex w-full max-w-[22rem] flex-col items-center pane-wide:w-60 pane-wide:max-w-none" }, /* @__PURE__ */ createElement3(StepCardFace, { step, editor, pipeline, looped, adjusted, menu }), menu && /* @__PURE__ */ createElement3(StepMenu, { step, editor, pipeline }), /* @__PURE__ */ createElement3(ReplaceNoticeLines, { step, pipeline }));
}
function StepCardFace({ step, editor, pipeline, looped, adjusted, menu }) {
  const selected = editor.selectedStepId === step.id;
  const behaviour = stepBehaviours(step)[0];
  const issues = stepIssues(editor.issues, pipeline.steps, step.id).length;
  const exits = leavesWhen(step);
  return /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-step-card": step.id,
      "data-step-kind": step.kind,
      "data-step-issues": issues || void 0,
      "aria-pressed": selected,
      onClick: () => editor.selectStep(step.id),
      className: cn3(
        "relative flex w-full flex-col overflow-hidden rounded-xl bg-card text-left shadow-sm transition-shadow",
        selected ? "ring-2 ring-primary" : issues ? "ring-2 ring-destructive" : "hover:shadow-md"
      )
    },
    /* @__PURE__ */ createElement3("span", { className: cn3("flex items-center gap-2.5 py-2.5 pl-3", menu ? "pr-10" : "pr-3") }, /* @__PURE__ */ createElement3(KindTile, { kind: step.kind }), /* @__PURE__ */ createElement3("span", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ createElement3("span", { className: "text-[13px] font-semibold [overflow-wrap:anywhere] pane-wide:truncate" }, stepTitle(step)), /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground [overflow-wrap:anywhere] pane-wide:truncate" }, isPluginStepKind3(step.kind) ? pluginRunnerText(step, editor) : step.kind === "human" ? /* @__PURE__ */ createElement3(AssigneeName, { assignee: step.assignee, card: true }) : runnerText(step, editor.agents)), issues > 0 && /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] font-medium text-destructive pane-wide:truncate" }, t3("kanbanPipelines.edit.issueCount", { count: issues }))), step.scope === "job" && /* @__PURE__ */ createElement3(Chip, null, t3("kanbanPipelines.badge.oncePerJob"))),
    adjusted && /* @__PURE__ */ createElement3("span", { "data-step-adjusted": true, className: "px-3 pb-2 text-[11px] font-medium text-primary" }, t3("kanbanPipelines.adjust.adjusted")),
    behaviour && /* @__PURE__ */ createElement3("span", { "data-behaviour-line": true, className: "px-3 pb-2 text-[11px] text-muted-foreground" }, t3(`kanbanPipelines.behaviour.${behaviour}`)),
    step.scope === "part" && /* @__PURE__ */ createElement3(
      "span",
      {
        "data-visit-budget": visitBudget(step),
        "data-visit-looped": looped || void 0,
        className: cn3("px-3 pb-2 text-[11px]", looped ? "font-medium text-foreground" : "text-muted-foreground")
      },
      t3("kanbanPipelines.badge.visits", { max: visitBudget(step) })
    ),
    exits.length > 0 && /* @__PURE__ */ createElement3("span", { "data-leaves-when": true, className: "flex flex-col gap-0.5 bg-muted/60 px-3 py-2 text-[11.5px]" }, /* @__PURE__ */ createElement3("span", { className: "text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground" }, t3("kanbanPipelines.leavesWhen")), exits.map(({ key, vars }, i) => /* @__PURE__ */ createElement3("span", { key: i, "data-leaves-line": key.split(".").pop() }, t3(key, vars))))
  );
}
var ARROW_TINT = {
  pass: "hsl(var(--success))",
  fail: "hsl(var(--destructive))",
  loop: "hsl(var(--destructive))",
  timeout: "hsl(var(--muted-foreground))"
};
function Connector({ tint, dashed = false, arrow }) {
  return /* @__PURE__ */ createElement3(
    "svg",
    {
      "aria-hidden": true,
      width: "14",
      height: "30",
      viewBox: "0 0 14 30",
      className: "flex-none",
      "data-arrow": arrow?.kind,
      "data-arrow-from": arrow?.from,
      "data-arrow-to": arrow?.to
    },
    /* @__PURE__ */ createElement3("path", { d: "M7 1 L7 23", stroke: tint, strokeWidth: "1.6", fill: "none", strokeDasharray: dashed ? "3 3" : void 0 }),
    /* @__PURE__ */ createElement3("path", { d: "M2.5 22 L7 29 L11.5 22 Z", fill: tint })
  );
}
var ARC_LABEL = { fail: "kanbanPipelines.arrow.fail", timeout: "kanbanPipelines.arrow.timeout" };
var isBackArc = (arrow) => arrow.kind === "loop" || arrow.back === true;
var NARROW_LANE = 14;
var narrowGutter = (lanes, least) => Math.max(least, lanes * NARROW_LANE + 2);
function lanePath(ax, ay, bx, by, lane, side) {
  const down = by > ay ? 1 : -1;
  const r = 6;
  return `M${ax} ${ay} H${lane - side * r} Q${lane} ${ay},${lane} ${ay + down * r} V${by - down * r} Q${lane} ${by},${lane - side * r} ${by} H${bx}`;
}
function Arcs({ arrows, boxes, narrow }) {
  let left = 0;
  let right = 0;
  const lefts = arrows.filter(isBackArc).length;
  const rights = arrows.length - lefts;
  const spread = (lane, lanes) => (lane - (lanes + 1) / 2) * 6;
  return /* @__PURE__ */ createElement3("svg", { "aria-hidden": true, className: "pointer-events-none absolute inset-0 size-full overflow-visible" }, /* @__PURE__ */ createElement3("defs", null, ["pass", "fail", "loop", "timeout"].map((kind) => /* @__PURE__ */ createElement3("marker", { key: kind, id: `kp-arrow-${kind}`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "6", markerHeight: "6", orient: "auto" }, /* @__PURE__ */ createElement3("path", { d: "M0 0L10 5L0 10z", fill: ARROW_TINT[kind] })))), arrows.map((arrow) => {
    const a = boxes.get(arrow.from);
    const b = boxes.get(arrow.to);
    const ay = a ? (a.top + a.bottom) / 2 : 0;
    const by = b ? (b.top + b.bottom) / 2 : 0;
    const key = `${arrow.kind}:${arrow.from}:${arrow.to}`;
    const declared = arrow.declared === true;
    const notRun = declared ? ` · ${t3("kanbanPipelines.arrow.notRun")}` : "";
    const look = {
      "data-arrow": arrow.kind,
      "data-arrow-from": arrow.from,
      "data-arrow-to": arrow.to,
      "data-declared": declared ? "true" : void 0,
      opacity: declared ? 0.5 : void 0
    };
    if (isBackArc(arrow)) {
      left += 1;
      const ax2 = a?.left ?? 0;
      const bx2 = b?.left ?? 0;
      const lx = Math.min(ax2, bx2) - (narrow ? 10 + (left - 1) * NARROW_LANE : 18 + left * 16);
      const shift2 = narrow ? spread(left, lefts) : 0;
      const word = arrow.kind === "timeout" ? `${t3("kanbanPipelines.arrow.timeout")} · ` : "";
      const at2 = narrow ? { transform: `translate(${lx - 3} ${(ay + by) / 2 + shift2}) rotate(-90)`, fontSize: "10", textAnchor: "middle" } : { x: lx - 4, y: (ay + by) / 2 + 4, fontSize: "10.5", textAnchor: "end" };
      return /* @__PURE__ */ createElement3("g", { key, ...look, "data-arrow-back": arrow.back ? "true" : void 0 }, /* @__PURE__ */ createElement3(
        "path",
        {
          d: narrow ? lanePath(ax2, ay + shift2, bx2 - 2, by + shift2, lx, -1) : `M${ax2} ${ay} C${lx} ${ay},${lx} ${by},${bx2 - 2} ${by}`,
          stroke: ARROW_TINT[arrow.kind],
          strokeWidth: "1.4",
          strokeDasharray: "5 3",
          fill: "none",
          markerEnd: `url(#kp-arrow-${arrow.kind})`
        }
      ), /* @__PURE__ */ createElement3("text", { ...at2, fill: ARROW_TINT[arrow.kind] }, word, t3("kanbanPipelines.arrow.max", { max: arrow.max ?? 0 }), notRun));
    }
    right += 1;
    const ax = a?.right ?? 0;
    const bx = b?.right ?? 0;
    const rx = Math.max(ax, bx) + (narrow ? 10 + (right - 1) * NARROW_LANE : 18 + right * 16);
    const shift = narrow ? spread(right, rights) : 0;
    const label = ARC_LABEL[arrow.kind];
    const at = narrow ? { transform: `translate(${rx + 11} ${(ay + by) / 2 + shift}) rotate(-90)`, fontSize: "10", textAnchor: "middle" } : { x: rx + 4, y: (ay + by) / 2 + 4, fontSize: "10.5" };
    return /* @__PURE__ */ createElement3("g", { key, ...look }, /* @__PURE__ */ createElement3(
      "path",
      {
        d: narrow ? lanePath(ax, ay + shift, bx + 2, by + shift, rx, 1) : `M${ax} ${ay} C${rx} ${ay},${rx} ${by},${bx + 2} ${by}`,
        stroke: ARROW_TINT[arrow.kind],
        strokeWidth: "1.4",
        strokeDasharray: arrow.kind === "timeout" || declared ? "2 3" : void 0,
        fill: "none",
        markerEnd: `url(#kp-arrow-${arrow.kind})`
      }
    ), label && /* @__PURE__ */ createElement3("text", { ...at, fill: ARROW_TINT[arrow.kind] }, t3(label), notRun));
  }));
}
function Canvas({ pipeline, editor, adjusted, emptyRefused = false, landing }) {
  if (!pipeline.steps.length) return /* @__PURE__ */ createElement3(EmptyCanvas, { pipeline, editor, refused: emptyRefused });
  return /* @__PURE__ */ createElement3(StepsCanvas, { pipeline, editor, adjusted, landing });
}
function landingSentence(view) {
  return t3(`kanbanPipelines.landing.sentence.${view.kind === "pull_request" ? "pullRequest" : landingChoice(view)}`);
}
function landingIssues(issues) {
  return issues.filter((issue) => issue.path[0] === "landing");
}
function LandingMarker({ view, markers, refused }) {
  const sentence = landingSentence(view);
  const content = /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Flag, { "aria-hidden": true, className: "size-3.5 shrink-0 text-muted-foreground" }), /* @__PURE__ */ createElement3("span", { className: "min-w-0 [overflow-wrap:anywhere] pane-wide:truncate" }, sentence));
  const look = "flex max-w-full items-center gap-2 rounded-xl bg-muted/70 px-3.5 py-1.5 text-[12px] pane-wide:max-w-[26rem] pane-wide:rounded-full";
  const label = t3("kanbanPipelines.landing.markerLabel", { landing: sentence });
  if (!markers) return /* @__PURE__ */ createElement3("span", { "data-landing-marker": true, title: label, className: look }, content);
  const selected = markers.open;
  return /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-landing-marker": true,
      "aria-label": label,
      title: label,
      "aria-pressed": selected,
      onClick: markers.onOpen,
      className: cn3(
        look,
        "text-left transition-shadow",
        selected ? "ring-2 ring-primary" : refused ? "ring-2 ring-destructive" : "hover:bg-muted"
      )
    },
    content
  );
}
function EmptyCanvas({ pipeline, editor, refused }) {
  return /* @__PURE__ */ createElement3("div", { "data-pipeline-canvas": pipeline.id, "data-pipeline-empty": true, className: "m-auto flex flex-col items-center gap-3 px-6 py-12 text-center" }, /* @__PURE__ */ createElement3("p", { className: "m-0 max-w-sm text-[13px] text-muted-foreground" }, t3("kanbanPipelines.edit.emptyHint")), /* @__PURE__ */ createElement3(FirstStepButton, { editor, pipeline, kindLabel }), refused && /* @__PURE__ */ createElement3("p", { role: "alert", "data-pipeline-no-steps": true, className: "m-0 rounded-lg bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive" }, t3("kanbanPipelines.edit.noSteps")));
}
function StepsCanvas({ pipeline, editor, adjusted, landing }) {
  const { stack, job } = canvasLayout(pipeline);
  const landed = landingView(pipeline);
  const landingRefused = landingIssues(editor.issues).length > 0;
  const arrows = canvasArrows(pipeline);
  const arcs = arrows.filter((a) => !a.adjacent);
  const looped = stepsInLoops(pipeline);
  const area = useRef3(null);
  const [boxes, setBoxes] = useState4(() => /* @__PURE__ */ new Map());
  const [narrow, setNarrow] = useState4(false);
  const lefts = arcs.filter(isBackArc).length;
  const gutters = {
    "--kp-left": `${narrowGutter(lefts, 4)}px`,
    // At least the two layers drawn behind the stack.
    "--kp-right": `${narrowGutter(arcs.length - lefts, 16)}px`
  };
  const measure = useCallback(() => {
    const root = area.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const next = /* @__PURE__ */ new Map();
    root.querySelectorAll("[data-step-card]").forEach((el) => {
      const r = el.getBoundingClientRect();
      next.set(el.dataset.stepCard, { top: r.top - origin.top, bottom: r.bottom - origin.top, left: r.left - origin.left, right: r.right - origin.left });
    });
    setBoxes(next);
    setNarrow(root.ownerDocument.defaultView?.getComputedStyle(root).getPropertyValue("--kp-lanes").trim() === "narrow");
  }, []);
  useLayoutEffect(() => {
    measure();
    const root = area.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root, { box: "border-box" });
    return () => observer.disconnect();
  }, [measure, pipeline]);
  return /* @__PURE__ */ createElement3(
    "div",
    {
      ref: area,
      "data-pipeline-canvas": pipeline.id,
      style: gutters,
      className: "relative mx-auto flex w-full flex-col items-center py-3 pl-[var(--kp-left)] pr-[var(--kp-right)] [--kp-lanes:narrow] pane-wide:w-fit pane-wide:px-24 pane-wide:py-6 pane-wide:[--kp-lanes:wide]"
    },
    /* @__PURE__ */ createElement3("div", { "data-part-stack": true, className: "relative w-full" }, /* @__PURE__ */ createElement3("div", { "aria-hidden": true, className: "absolute inset-0 translate-x-3.5 translate-y-3.5 rounded-2xl bg-muted/25" }), /* @__PURE__ */ createElement3("div", { "aria-hidden": true, className: "absolute inset-0 translate-x-[7px] translate-y-[7px] rounded-2xl bg-muted/40" }), /* @__PURE__ */ createElement3("div", { className: "relative flex flex-col items-center rounded-2xl bg-muted/60 px-2 pb-4 pt-3 pane-wide:px-10 pane-wide:pb-6" }, /* @__PURE__ */ createElement3("div", { className: "mb-3 flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement3("span", { className: "font-semibold uppercase tracking-wide" }, t3("kanbanPipelines.stack.perPart")), /* @__PURE__ */ createElement3("span", null, t3("kanbanPipelines.stack.parallel"))), stack.map((step, i) => {
      const next = stack[i + 1];
      const adjacent = next ? arrows.find((a) => a.adjacent && a.from === step.id && a.to === next.id) : void 0;
      const insert = /* @__PURE__ */ createElement3(InsertStepButton, { editor, pipeline, afterId: step.id, kindLabel });
      return /* @__PURE__ */ createElement3("div", { key: step.id, className: "flex w-full flex-col items-center" }, /* @__PURE__ */ createElement3(StepCard, { step, editor, pipeline, looped: looped.has(step.id), adjusted: adjusted?.has(step.id) }), next ? /* @__PURE__ */ createElement3("div", { className: "relative flex flex-col items-center" }, adjacent ? /* @__PURE__ */ createElement3(Connector, { tint: ARROW_TINT.pass, arrow: adjacent }) : /* @__PURE__ */ createElement3("div", { "aria-hidden": true, className: "h-[30px]" }), /* @__PURE__ */ createElement3("span", { className: "absolute left-[calc(50%+12px)] top-1/2 -translate-y-1/2" }, insert)) : !editor.readOnly && /* @__PURE__ */ createElement3("div", { className: "flex h-[34px] items-end" }, insert));
    }))),
    job.map((step) => (
      // Narrow, as wide as the cards of the stack, which has its own margin.
      /* @__PURE__ */ createElement3("div", { key: step.id, className: "flex w-full flex-col items-center px-2 pane-wide:px-0" }, /* @__PURE__ */ createElement3("div", { className: "h-3.5", "aria-hidden": true }), /* @__PURE__ */ createElement3(Connector, { tint: ARROW_TINT.timeout, dashed: true }), /* @__PURE__ */ createElement3(StepCard, { step, editor, pipeline, adjusted: adjusted?.has(step.id) }))
    )),
    !editor.readOnly && /* @__PURE__ */ createElement3("div", { className: "flex h-[34px] items-end" }, /* @__PURE__ */ createElement3(AddJobStepButton, { editor, pipeline, kindLabel })),
    landed.kind !== "none" && /* @__PURE__ */ createElement3("div", { className: "flex max-w-full flex-col items-center" }, /* @__PURE__ */ createElement3(Connector, { tint: ARROW_TINT.timeout, dashed: true }), /* @__PURE__ */ createElement3(LandingMarker, { view: landed, markers: landing, refused: landingRefused })),
    /* @__PURE__ */ createElement3(Arcs, { arrows: arcs, boxes, narrow })
  );
}
function Section({ title, children }) {
  return /* @__PURE__ */ createElement3("section", { className: "flex flex-col gap-1.5" }, title && /* @__PURE__ */ createElement3("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, title), children);
}
function Row({ children, aside }) {
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px]" }, /* @__PURE__ */ createElement3("span", { className: "min-w-0" }, children), aside != null && /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, aside));
}
function Locked({ title, children }) {
  return /* @__PURE__ */ createElement3("details", { className: "rounded-lg bg-muted/30 px-3 py-2 text-[12px] text-muted-foreground" }, /* @__PURE__ */ createElement3("summary", { className: "flex cursor-pointer items-center gap-1.5" }, /* @__PURE__ */ createElement3(Lock, { className: "size-3.5", "aria-hidden": true }), /* @__PURE__ */ createElement3("span", { className: "font-medium text-foreground" }, title), /* @__PURE__ */ createElement3("span", null, t3("kanbanPipelines.inspector.fromDaemon"))), /* @__PURE__ */ createElement3("div", { className: "pt-1.5" }, children));
}
function fieldTypeText(field) {
  return field.type === "enum" ? t3("kanbanPipelines.fieldType.enumOf", { values: field.values.join(" · ") }) : t3(`kanbanPipelines.fieldType.${field.type}`);
}
function modelText(step) {
  if (!step.backend && !step.model) return t3("kanbanPipelines.inspector.modelFromAgent");
  return [step.backend, step.model].filter(Boolean).join(" · ");
}
function fallbackText(step) {
  if (step.fallbackBackend === "none") return t3("kanbanPipelines.inspector.fallbackNone");
  if (!step.fallbackBackend && !step.fallbackModel) return null;
  return [step.fallbackBackend, step.fallbackModel].filter(Boolean).join(" · ");
}
var CONTEXT_LINES = { code: 3, review: 4, merge: 2, doc: 1, chore: 1 };
var REPAIR_CAP = 3;
function remoteWritesText(writes) {
  const date = formatDate(writes.at);
  return writes.userId === null || !writes.name ? t3("kanbanPipelines.remoteWrites.byOperator", { date }) : t3("kanbanPipelines.remoteWrites.by", { name: writes.name, date });
}
function githubOtherwise(step, approval = false) {
  if (approval) return t3("kanbanPipelines.publication.otherwise");
  if (step.kind === "wait_checks" || step.kind === "wait_remote_review") {
    return step.onFail === "repair" ? t3("kanbanPipelines.githubOtherwise.repair", { max: REPAIR_CAP }) : t3("kanbanPipelines.githubOtherwise.ask");
  }
  return t3(`kanbanPipelines.githubOtherwise.${step.kind}`);
}
function GithubStepSections({ pipeline, editor, step }) {
  const editing = !editor.readOnly;
  const writes = pipeline.remoteWrites;
  const onFail = step.kind === "wait_checks" || step.kind === "wait_remote_review";
  return /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.runs") }, isDaemonRunKind2(step.kind) ? /* @__PURE__ */ createElement3(Row, null, t3("kanbanPipelines.inspector.runByDaemon")) : /* @__PURE__ */ createElement3(Row, null, runnerText({ role: "merge" }, editor.agents)), /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t3(`kanbanPipelines.kindHelp.${step.kind}`))), step.kind === "open_pr" && /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.remoteWrites.title") }, /* @__PURE__ */ createElement3("p", { "data-remote-writes": writes ? "allowed" : "pending", className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, writes ? remoteWritesText(writes) : t3("kanbanPipelines.remoteWrites.pending"))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.leavesWhen") }, leavesWhen(step).map(({ key, vars }) => {
    const approval = key === "kanbanPipelines.proof.approved_by_human";
    return /* @__PURE__ */ createElement3(
      "div",
      {
        key,
        "data-proof": key.split(".").pop(),
        "data-otherwise": onFail ? step.onFail ?? "ask" : void 0,
        className: "flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12px]"
      },
      /* @__PURE__ */ createElement3("span", { className: "font-medium" }, approval ? t3("kanbanPipelines.publication.leaves") : t3(key, vars)),
      /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, githubOtherwise(step, approval))
    );
  }), step.kind === "open_pr" && editing && /* @__PURE__ */ createElement3(PublicationApprovalField, { editor, pipeline, step }), onFail && (editing ? /* @__PURE__ */ createElement3(OnFailField, { editor, pipeline, step }) : /* @__PURE__ */ createElement3(Row, { aside: t3(`kanbanPipelines.onFail.${step.onFail ?? "ask"}`) }, t3("kanbanPipelines.onFail.label")))));
}
function AssigneeName({ assignee, card = false }) {
  return assignee === void 0 || assignee === "owner" ? /* @__PURE__ */ createElement3(Fragment3, null, card ? t3("kanbanPipelines.human.card", { who: assigneeText(assignee) }) : assigneeText(assignee)) : /* @__PURE__ */ createElement3(NamedAssignee, { assignee, card });
}
function NamedAssignee({ assignee, card }) {
  const who = assigneeText(assignee, usePeople());
  return /* @__PURE__ */ createElement3(Fragment3, null, card ? t3("kanbanPipelines.human.card", { who }) : who);
}
function humanVerdictOf(step) {
  const proof = step.proof.find((p) => p.id === "review_verdict");
  return proof && proof.id === "review_verdict" ? { field: proof.field, passes: proof.equals } : null;
}
function HumanStepSections({ pipeline, editor, step }) {
  const editing = !editor.readOnly;
  const own = hasOwnInstructions(step);
  return /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.human.who") }, editing ? /* @__PURE__ */ createElement3(AssigneeField, { editor, pipeline, step }) : /* @__PURE__ */ createElement3(Row, null, /* @__PURE__ */ createElement3("span", { "data-human-assignee": true }, /* @__PURE__ */ createElement3(AssigneeName, { assignee: step.assignee }))), /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t3("kanbanPipelines.human.notified"))), /* @__PURE__ */ createElement3(Section, { title: editing ? void 0 : t3("kanbanPipelines.human.instructions") }, editing ? /* @__PURE__ */ createElement3(HumanInstructionsField, { editor, pipeline, step }) : /* @__PURE__ */ createElement3("p", { className: "m-0 whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground" }, own ? step.instructions : t3("kanbanPipelines.human.instructionsHint"))), /* @__PURE__ */ createElement3(Section, { title: editing ? void 0 : t3("kanbanPipelines.human.deadline") }, editing ? /* @__PURE__ */ createElement3(DeadlineField, { editor, pipeline, step }) : /* @__PURE__ */ createElement3(Row, null, /* @__PURE__ */ createElement3("span", { "data-human-deadline": step.deadlineHours ?? "none" }, step.deadlineHours === void 0 ? t3("kanbanPipelines.human.noDeadline") : t3("kanbanPipelines.human.deadlineHours", { hours: step.deadlineHours })))));
}
function pluginFieldText(field) {
  return field.type === "enum" ? `enum: ${(field.values ?? []).join(", ")}` : field.type;
}
function PluginStepSections({ pipeline, editor, step }) {
  const kind = pluginKindOf(step, editor.extensions);
  const editing = !editor.readOnly;
  const recorded = pipeline.plugins?.[step.kind];
  const settings = Object.entries(step.config ?? {});
  const output = Object.entries(step.output);
  const proofLabel = (id) => editor.extensions.proofs.find((p) => p.proof === id)?.label ?? id;
  return /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.runs") }, kind ? /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Row, { aside: t3("kanbanPipelines.plugin.version", { version: kind.plugin_version }) }, /* @__PURE__ */ createElement3("span", { "data-plugin-kind": step.kind }, t3("kanbanPipelines.plugin.runBy", { label: kind.label, plugin: kind.plugin_id }))), kind.description && /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, kind.description)) : /* @__PURE__ */ createElement3("p", { "data-plugin-missing": step.kind, className: "m-0 rounded-lg bg-warning/10 px-3 py-2 text-[12px]" }, t3("kanbanPipelines.plugin.missing", { plugin: recorded?.plugin ?? step.kind.slice(0, step.kind.indexOf(":")) }))), kind?.writes_remote && /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.remoteWrites.title") }, /* @__PURE__ */ createElement3("p", { "data-remote-writes": pipeline.remoteWrites ? "allowed" : "pending", className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, pipeline.remoteWrites ? remoteWritesText(pipeline.remoteWrites) : t3("kanbanPipelines.remoteWrites.pendingPlugin"))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.plugin.settings") }, editing && kind ? /* @__PURE__ */ createElement3(PluginConfigFields, { editor, pipeline, step, kind }) : settings.length ? settings.map(([name, value]) => /* @__PURE__ */ createElement3(Row, { key: name, aside: Array.isArray(value) ? value.join(", ") : String(value) }, /* @__PURE__ */ createElement3("span", { "data-plugin-setting": name }, kind?.config_fields[name]?.label ?? name))) : /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.plugin.noSettings"))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.handsOver") }, output.length ? output.map(([name, field]) => /* @__PURE__ */ createElement3("div", { key: name, "data-output-field": name, className: "flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-1.5 text-[12px]" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, kind?.output_fields[name]?.label ?? name), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate text-muted-foreground" }, kind?.output_fields[name] ? pluginFieldText(kind.output_fields[name]) : fieldTypeText(field)))) : /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.inspector.handsOverEmpty")), /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, t3("kanbanPipelines.plugin.handsOverNote"))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.leavesWhen") }, step.proof.filter((p) => isPluginProofId(p.id)).map((proof, i) => /* @__PURE__ */ createElement3("div", { key: `${i}:${proof.id}`, "data-proof": proof.id, className: "flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t3("kanbanPipelines.plugin.proof", { proof: proofLabel(proof.id), field: "field" in proof ? proof.field : "" })))), /* @__PURE__ */ createElement3("div", { "data-proof": "plugin_outcome", className: "flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t3("kanbanPipelines.plugin.passes")), /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, t3("kanbanPipelines.plugin.otherwise")))));
}
function Inspector({ pipeline, editor }) {
  const step = pipeline.steps.find((s) => s.id === editor.selectedStepId) ?? pipeline.steps[0];
  if (!step) return null;
  const byId = (id) => id ? pipeline.steps.find((s) => s.id === id) ?? null : null;
  const behaviours = stepBehaviours(step);
  const fields = Object.entries(step.output);
  const required = fields.filter(([, f]) => f.required).map(([name]) => name);
  const optional = fields.filter(([, f]) => !f.required).map(([name]) => name);
  const own = hasOwnInstructions(step);
  const fallback = fallbackText(step);
  const next = passTarget(pipeline, step);
  const fail = byId(step.on.fail);
  const loops = !!fail && failGoesBack(pipeline, step);
  const timeout = byId(step.on.timeout);
  const failRuns = transitionRuns(pipeline, step, "fail");
  const timeoutRuns = transitionRuns(pipeline, step, "timeout");
  const passBack = goesBack(pipeline, step, "pass");
  const unmet = proofOtherwise(pipeline, step);
  const failName = fail ? stepTitle(fail) : "";
  const otherwise = {
    loop: () => t3("kanbanPipelines.inspector.otherwiseBack", { step: failName, max: step.maxIterations }),
    forward: () => t3("kanbanPipelines.inspector.otherwiseForward", { step: failName }),
    end: () => t3("kanbanPipelines.inspector.otherwiseEnd"),
    declared: () => t3("kanbanPipelines.inspector.otherwiseDeclared", { step: failName }),
    block: () => t3("kanbanPipelines.inspector.otherwiseBlock")
  }[unmet]();
  const approvalUnmet = approvalOtherwise(pipeline, step);
  const approvalText = {
    loop: () => t3("kanbanPipelines.inspector.approvalBack", { step: failName, max: step.maxIterations }),
    forward: () => t3("kanbanPipelines.inspector.approvalForward", { step: failName }),
    waits: () => t3("kanbanPipelines.inspector.approvalWaits")
  }[approvalUnmet]();
  const editing = !editor.readOnly;
  const issuesOf = (...prefixes) => stepIssues(editor.issues, pipeline.steps, step.id, prefixes);
  const headIssues = issuesOf("id", "kind", "scope", "createdBy");
  return /* @__PURE__ */ createElement3(
    "aside",
    {
      "data-pipeline-inspector": step.id,
      "aria-label": t3("kanbanPipelines.inspector.label"),
      className: "timon-island flex w-full flex-none flex-col gap-4 p-3 pane-wide:w-80 pane-wide:overflow-y-auto pane-wide:p-4"
    },
    /* @__PURE__ */ createElement3("fieldset", { disabled: editor.saving, className: "contents" }, /* @__PURE__ */ createElement3("header", { className: "flex items-center gap-3" }, /* @__PURE__ */ createElement3(KindTile, { kind: step.kind, size: "md" }), /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ createElement3("span", { className: "truncate text-[14px] font-semibold" }, stepTitle(step)), /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, t3(step.scope === "job" ? "kanbanPipelines.inspector.oncePerJob" : "kanbanPipelines.inspector.perPart"), !editing && /* @__PURE__ */ createElement3(Fragment3, null, " · ", t3("kanbanPipelines.readOnly")))), editing && /* @__PURE__ */ createElement3(StepMenu, { step, editor, pipeline, where: "inspector" })), /* @__PURE__ */ createElement3(IssueLines, { issues: headIssues }), behaviours.length > 0 && /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.builtinBehaviour") }, behaviours.map((b) => /* @__PURE__ */ createElement3("p", { key: b, "data-behaviour-line": true, className: "m-0 text-[12px] text-muted-foreground" }, t3(`kanbanPipelines.behaviour.${b}`))), /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, t3("kanbanPipelines.inspector.builtinBehaviourNote"))), isGithubStepKind2(step.kind) ? /* @__PURE__ */ createElement3(GithubStepSections, { pipeline, editor, step }) : isPluginStepKind3(step.kind) ? /* @__PURE__ */ createElement3(PluginStepSections, { pipeline, editor, step }) : /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(
      StepRunnerFields,
      {
        editor,
        pipeline,
        step,
        readOnlyText: step.kind === "human" ? t3("kanbanPipelines.agentType.person") : runnerText(step, editor.agents)
      }
    ), step.kind === "human" ? /* @__PURE__ */ createElement3(HumanStepSections, { pipeline, editor, step }) : /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.agent") }, editing ? /* @__PURE__ */ createElement3(AgentFields, { editor, pipeline, step }) : /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Row, { aside: modelText(step) }, t3("kanbanPipelines.inspector.models")), fallback && /* @__PURE__ */ createElement3(Row, { aside: fallback }, t3("kanbanPipelines.inspector.fallback")), /* @__PURE__ */ createElement3("span", { className: "pt-1 text-[12px] font-medium" }, t3("kanbanPipelines.inspector.instructions")), /* @__PURE__ */ createElement3("p", { className: "m-0 whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground" }, own ? step.instructions : t3("kanbanPipelines.inspector.noInstructionsHint"))), /* @__PURE__ */ createElement3(Locked, { title: t3("kanbanPipelines.inspector.generatedContext") }, /* @__PURE__ */ createElement3("ul", { className: "m-0 flex list-disc flex-col gap-0.5 pl-4" }, Array.from({ length: CONTEXT_LINES[step.kind] }, (_, i) => /* @__PURE__ */ createElement3("li", { key: i }, t3(`kanbanPipelines.context.${step.kind}.${i}`)))), /* @__PURE__ */ createElement3("p", { className: "m-0 pt-1" }, t3("kanbanPipelines.context.asData"))), (step.kind === "code" || step.kind === "merge") && /* @__PURE__ */ createElement3(Locked, { title: t3("kanbanPipelines.inspector.workspaceRules") }, /* @__PURE__ */ createElement3("p", { className: "m-0" }, t3(`kanbanPipelines.workspace.${step.kind}`))), /* @__PURE__ */ createElement3(Locked, { title: t3("kanbanPipelines.inspector.closingRules") }, /* @__PURE__ */ createElement3("p", { className: "m-0" }, required.length ? t3("kanbanPipelines.closing.required", { fields: required.join(", ") }) : t3("kanbanPipelines.closing.none"), optional.length > 0 && ` ${t3("kanbanPipelines.closing.optional", { fields: optional.join(", ") })}`))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.handsOver") }, editing ? /* @__PURE__ */ createElement3(ContractFields, { editor, pipeline, step }) : fields.length ? fields.map(([name, field]) => /* @__PURE__ */ createElement3("div", { key: name, "data-output-field": name, className: "flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-1.5 text-[12px]" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, name), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate text-muted-foreground" }, fieldTypeText(field)), /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground" }, t3(field.required ? "kanbanPipelines.inspector.required" : "kanbanPipelines.inspector.optional")))) : /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.inspector.handsOverEmpty")), /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, t3("kanbanPipelines.inspector.handsOverNote"))), step.kind === "human" && /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.human.formPreview") }, /* @__PURE__ */ createElement3("div", { "data-human-preview": true, className: "rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ createElement3(HumanStepForm, { fields: step.output, verdict: humanVerdictOf(step), values: {}, preview: true }))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.leavesWhen") }, step.proof.length ? step.proof.map((proof, i) => {
      const { key, vars } = proofText(proof);
      const approval = proof.id === "approved_by_human";
      const said = approval ? approvalText : otherwise;
      const state = approval ? approvalUnmet : unmet;
      const body = /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, approval ? t3("kanbanPipelines.proofKind.approved_by_human") : t3(key, vars)), /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, said), proof.id === "review_verdict" && /* @__PURE__ */ createElement3("span", { "data-unreadable": true, className: "text-[11.5px] text-muted-foreground" }, t3("kanbanPipelines.inspector.unreadableBlocks")));
      const ruled = step.agentType !== void 0 && (proof.id === "review_verdict" || proof.id === "approved_by_human");
      return editing && !ruled ? (
        // Keyed by place and kind: a removed proof does not hand its popover to the next one.
        /* @__PURE__ */ createElement3("div", { key: `${i}:${proof.id}`, "data-proof": proof.id, "data-otherwise": state, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement3(ProofRow, { editor, pipeline, step, index: i, otherwise: said, issues: issuesOf(`proof.${i}`) }, body))
      ) : /* @__PURE__ */ createElement3("div", { key: i, "data-proof": proof.id, "data-otherwise": state, className: "flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12px]" }, body);
    }) : /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.inspector.noProof")), editing && /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(IssueLines, { issues: issuesOf("proof").filter((i) => typeof i.path[3] !== "number") }), /* @__PURE__ */ createElement3(AddProof, { editor, pipeline, step })))), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.inspector.then") }, /* @__PURE__ */ createElement3(Row, { aside: next ? passBack ? t3("kanbanPipelines.inspector.maxRounds", { max: step.maxIterations }) : null : t3(step.scope === "job" ? "kanbanPipelines.inspector.endOfJob" : "kanbanPipelines.inspector.endOfChain") }, /* @__PURE__ */ createElement3("span", { "data-then": "pass", "data-then-back": passBack ? "true" : void 0, className: "font-medium text-success" }, t3(passBack ? "kanbanPipelines.port.passBack" : "kanbanPipelines.port.pass")), " → ", next ? stepTitle(next) : t3("kanbanPipelines.inspector.end")), fail && /* @__PURE__ */ createElement3(Row, { aside: !failRuns ? t3("kanbanPipelines.inspector.declaredOnly") : loops ? t3("kanbanPipelines.inspector.maxRounds", { max: step.maxIterations }) : null }, /* @__PURE__ */ createElement3("span", { "data-then": loops ? "loop" : "fail", "data-declared": failRuns ? void 0 : "true", className: "font-medium text-destructive" }, t3(loops ? "kanbanPipelines.port.back" : "kanbanPipelines.port.fail")), " → ", stepTitle(fail)), timeout && /* @__PURE__ */ createElement3(Row, { aside: !timeoutRuns ? t3("kanbanPipelines.inspector.declaredOnly") : t3("kanbanPipelines.inspector.afterHours", { hours: step.deadlineHours ?? 0 }) }, /* @__PURE__ */ createElement3("span", { "data-then": "timeout", "data-declared": timeoutRuns ? void 0 : "true", className: "font-medium text-muted-foreground" }, t3("kanbanPipelines.port.timeout")), " → ", stepTitle(timeout)), step.terminal && /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, t3("kanbanPipelines.inspector.terminalNote")), editing && /* @__PURE__ */ createElement3(TransitionFields, { editor, pipeline, step, stepName: stepTitle })))
  );
}
var LEGEND = [
  { kind: "pass", key: "kanbanPipelines.legend.pass", tone: "text-success" },
  { kind: "fail", key: "kanbanPipelines.legend.fail", tone: "text-destructive" },
  { kind: "loop", key: "kanbanPipelines.legend.back", tone: "text-destructive" },
  { kind: "timeout", key: "kanbanPipelines.legend.timeout", tone: "text-muted-foreground" }
];
function LandingChoices({ value, onChange }) {
  return /* @__PURE__ */ createElement3("div", { role: "radiogroup", "aria-label": t3("kanbanPipelines.landing.choiceLabel"), "data-landing-choice": true, className: "flex flex-col gap-1" }, LANDING_CHOICES.map((choice) => {
    const checked = choice === value;
    return /* @__PURE__ */ createElement3(
      "button",
      {
        key: choice,
        type: "button",
        role: "radio",
        "aria-checked": checked,
        "data-value": choice,
        onClick: () => onChange(choice),
        className: cn3(
          "flex flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors",
          checked ? "bg-primary/15" : "bg-muted/40 hover:bg-muted"
        )
      },
      /* @__PURE__ */ createElement3("span", { className: cn3("text-[12.5px]", checked ? "font-semibold text-primary" : "font-medium") }, t3(`kanbanPipelines.landing.choice.${choice}`)),
      /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, t3(`kanbanPipelines.landing.explain.${choice}`))
    );
  }));
}
function LandingInspector({ pipeline, editor }) {
  const view = landingView(pipeline);
  if (view.kind === "none") return null;
  const editing = !editor.readOnly && view.kind === "set";
  const choice = view.kind === "set" ? landingChoice(view) : null;
  const set = (next) => editor.edit({ name: pipeline.name, steps: pipeline.steps, landing: landingOf(next) ?? null });
  const hint = view.kind === "pull_request" ? t3("kanbanPipelines.landing.hint.pullRequest") : pipeline.builtin ? t3("kanbanPipelines.landing.hint.builtin") : view.where === "job" ? t3("kanbanPipelines.landing.hint.job") : null;
  return /* @__PURE__ */ createElement3(
    "aside",
    {
      "data-pipeline-inspector": "landing",
      "data-landing-panel": choice ?? view.kind,
      "aria-label": t3("kanbanPipelines.landing.title"),
      className: "timon-island flex w-full flex-none flex-col gap-4 p-3 pane-wide:w-80 pane-wide:overflow-y-auto pane-wide:p-4"
    },
    /* @__PURE__ */ createElement3("fieldset", { disabled: editor.saving, className: "contents" }, /* @__PURE__ */ createElement3("header", { className: "flex flex-col" }, /* @__PURE__ */ createElement3("span", { className: "text-[14px] font-semibold" }, t3("kanbanPipelines.landing.title")), /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground" }, t3("kanbanPipelines.landing.subtitle"), !editing && /* @__PURE__ */ createElement3(Fragment3, null, " · ", t3("kanbanPipelines.readOnly")))), /* @__PURE__ */ createElement3(IssueLines, { issues: landingIssues(editor.issues) }), /* @__PURE__ */ createElement3(Section, { title: t3("kanbanPipelines.landing.choiceLabel") }, choice && editing ? /* @__PURE__ */ createElement3(LandingChoices, { value: choice, onChange: set }) : /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Row, null, choice ? t3(`kanbanPipelines.landing.choice.${choice}`) : t3("kanbanPipelines.landing.pullRequest")), choice && /* @__PURE__ */ createElement3("p", { className: "m-0 text-[11.5px] text-muted-foreground" }, t3(`kanbanPipelines.landing.explain.${choice}`)))), hint && /* @__PURE__ */ createElement3("p", { "data-landing-hint": true, className: "m-0 text-[11.5px] text-muted-foreground" }, hint))
  );
}
function Legend({ pipeline }) {
  const arrows = canvasArrows(pipeline);
  const drawn = new Set(arrows.map((a) => a.kind));
  const entries = LEGEND.filter((e) => drawn.has(e.kind));
  if (!entries.length) return null;
  return /* @__PURE__ */ createElement3("span", { "data-legend": true, className: "ml-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground" }, entries.map((e) => /* @__PURE__ */ createElement3("span", { key: e.kind, "data-legend-kind": e.kind, className: e.tone }, t3(e.key))), arrows.some((a) => a.declared) && /* @__PURE__ */ createElement3("span", { "data-legend-kind": "declared", className: "opacity-60" }, t3("kanbanPipelines.legend.declared")));
}
function Banner({ tone, children, action }) {
  return /* @__PURE__ */ createElement3("div", { role: tone === "muted" ? "note" : "alert", className: cn3(
    "flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[12.5px]",
    tone === "danger" ? "bg-destructive/10 text-destructive" : tone === "warning" ? "bg-warning/10 text-warning" : "bg-muted/60 text-muted-foreground"
  ) }, /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1" }, children), action);
}
function PipelineHeader({ pipeline, editor, onEmptySave }) {
  const editing = !editor.readOnly;
  const isNew = pipeline.id === NEW_PIPELINE_ID;
  const nameIssues = editor.issues.filter((i) => i.path[0] === "name" || i.path[0] === "id");
  const wholeIssues = pipelineIssues(editor.issues, pipeline.steps).filter((i) => !nameIssues.includes(i));
  const defaultFor = editor.pipelines.find((p) => p.id === pipeline.id)?.default_for ?? [];
  const remove = async () => {
    const fallsBack = defaultFor.length ? ` ${t3("kanbanPipelines.projectDefault.deleteFallsBack", { count: defaultFor.length, projects: defaultFor.join(", ") })}` : "";
    const yes = await confirmAction({
      title: t3("kanbanPipelines.edit.deleteTitle", { name: pipelineName(pipeline) || t3("kanbanPipelines.edit.untitled") }),
      description: t3(isNew ? "kanbanPipelines.edit.deleteNewDescription" : "kanbanPipelines.edit.deleteDescription") + fallsBack,
      confirmLabel: t3("kanbanPipelines.edit.delete"),
      destructive: true
    });
    if (yes) await editor.remove(pipeline.id);
  };
  const cancelNew = async () => {
    if (pipeline.steps.length > 0) {
      const yes = await confirmAction({
        title: t3("kanbanPipelines.edit.cancelNewTitle"),
        description: t3("kanbanPipelines.edit.deleteNewDescription"),
        confirmLabel: t3("kanbanPipelines.edit.cancelNewConfirm")
      });
      if (!yes) return;
    }
    await editor.remove(pipeline.id);
  };
  const forge = pipeline.steps.some((s) => s.kind === "open_pr");
  const confirmRemoteWrites = () => confirmAction({
    title: t3(forge ? "kanbanPipelines.remoteWrites.confirmTitle" : "kanbanPipelines.remoteWrites.confirmTitlePlugin"),
    description: t3(forge ? "kanbanPipelines.remoteWrites.confirmDescription" : "kanbanPipelines.remoteWrites.confirmDescriptionPlugin"),
    confirmLabel: t3("kanbanPipelines.remoteWrites.confirm")
  });
  const save = async () => {
    if (!pipeline.steps.length) {
      onEmptySave();
      return;
    }
    const stored = editor.pipelines.find((p) => p.id === pipeline.id) ?? null;
    if (needsRemoteWriteConfirmation(stored, pipeline, editor.extensions) && !await confirmRemoteWrites()) return;
    await editor.save();
  };
  const duplicate = async () => {
    if (writesOnForge(pipeline, editor.extensions) && !await confirmRemoteWrites()) return;
    await editor.duplicate(pipeline.id);
  };
  const [reloadFailed, setReloadFailed] = useState4(false);
  const [reloading, setReloading] = useState4(false);
  const reloadAfterConflict = async () => {
    setReloading(true);
    try {
      setReloadFailed(!await editor.resolveConflict());
    } finally {
      setReloading(false);
    }
  };
  return (
    // One bar over the canvas and the inspector: the name and its badges on
    // the left, the actions on the right, on one line; what the save said below.
    // Narrow, badges and actions wrap, and the list's button above already
    // names a pipeline nobody edits.
    /* @__PURE__ */ createElement3("div", { "data-pipeline-header": true, className: "timon-island flex flex-none flex-col gap-2 px-3 py-3 pane-wide:px-4" }, /* @__PURE__ */ createElement3("header", { className: "flex flex-wrap items-center gap-3 pane-wide:flex-nowrap" }, /* @__PURE__ */ createElement3("span", { className: "flex min-w-0 flex-auto flex-wrap items-center gap-2 pane-wide:flex-1 pane-wide:flex-nowrap" }, editing ? /* @__PURE__ */ createElement3(
      Input2,
      {
        "data-pipeline-name": true,
        "aria-label": t3("kanbanPipelines.edit.name"),
        value: pipeline.name,
        maxLength: 120,
        placeholder: t3("kanbanPipelines.edit.untitled"),
        disabled: editor.saving,
        onChange: (e) => editor.edit({ name: e.target.value, steps: pipeline.steps }),
        className: cn3("h-8 w-full min-w-0 max-w-full text-[15px] font-semibold pane-wide:w-64", nameIssues.length && "ring-1 ring-destructive")
      }
    ) : /* @__PURE__ */ createElement3("h2", { className: "sr-only m-0 min-w-0 text-[16px] font-semibold pane-wide:not-sr-only pane-wide:truncate" }, pipelineName(pipeline)), /* @__PURE__ */ createElement3(Chip, null, t3(pipeline.builtin ? "kanbanPipelines.badge.builtin" : "kanbanPipelines.badge.mine")), !editing && /* @__PURE__ */ createElement3(Chip, null, t3("kanbanPipelines.readOnly")), editor.dirty && /* @__PURE__ */ createElement3(Chip, { tone: "accent" }, t3(isNew ? "kanbanPipelines.edit.notSavedYet" : "kanbanPipelines.edit.unsaved"))), /* @__PURE__ */ createElement3("span", { className: "flex flex-wrap items-center gap-1.5 pane-wide:flex-none" }, editor.canEdit && !isNew && /* @__PURE__ */ createElement3(
      Button2,
      {
        type: "button",
        size: "sm",
        variant: pipeline.builtin ? "default" : "ghost",
        "data-pipeline-duplicate": true,
        disabled: editor.saving,
        onClick: () => void duplicate()
      },
      /* @__PURE__ */ createElement3(Copy, { "aria-hidden": true }),
      t3(pipeline.builtin ? "kanbanPipelines.edit.duplicateToEdit" : "kanbanPipelines.edit.duplicate")
    ), editing && isNew && /* @__PURE__ */ createElement3(Button2, { type: "button", size: "sm", variant: "ghost", "data-pipeline-cancel": true, disabled: editor.saving, onClick: () => void cancelNew() }, t3("kanbanPipelines.edit.cancel")), editing && !isNew && /* @__PURE__ */ createElement3(
      Button2,
      {
        type: "button",
        size: "sm",
        variant: "ghost",
        "data-pipeline-delete": true,
        disabled: editor.saving,
        onClick: () => void remove(),
        className: "text-destructive hover:bg-destructive/10 hover:text-destructive"
      },
      /* @__PURE__ */ createElement3(Trash2, { "aria-hidden": true }),
      t3("kanbanPipelines.edit.delete")
    ), editing && editor.dirty && !isNew && /* @__PURE__ */ createElement3(Button2, { type: "button", size: "sm", variant: "ghost", "data-pipeline-discard": true, disabled: editor.saving, onClick: editor.discard }, t3("kanbanPipelines.edit.discard")), editing && /* @__PURE__ */ createElement3(
      Button2,
      {
        type: "button",
        size: "sm",
        "data-pipeline-save": true,
        disabled: !editor.dirty || editor.saving || editor.conflict,
        onClick: () => void save()
      },
      t3(editor.saving && !reloading ? "kanbanPipelines.edit.saving" : "kanbanPipelines.edit.save")
    ))), defaultFor.length > 0 && /* @__PURE__ */ createElement3("p", { "data-pipeline-default-for": defaultFor.join(" "), className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.projectDefault.defaultFor", { count: defaultFor.length, projects: defaultFor.join(", ") })), !editor.canEdit && /* @__PURE__ */ createElement3(Banner, { tone: "muted" }, t3("kanbanPipelines.edit.noRight")), editor.canEdit && pipeline.builtin && /* @__PURE__ */ createElement3(Banner, { tone: "muted" }, t3("kanbanPipelines.edit.builtinNote")), pipeline.remoteWrites && writesOnForge(pipeline, editor.extensions) && /* @__PURE__ */ createElement3(Banner, { tone: "muted" }, /* @__PURE__ */ createElement3("span", { "data-pipeline-remote-writes": true }, t3("kanbanPipelines.remoteWrites.banner", { who: remoteWritesText(pipeline.remoteWrites) }))), editor.conflict ? /* @__PURE__ */ createElement3(Banner, { tone: "warning", action: /* @__PURE__ */ createElement3(
      Button2,
      {
        type: "button",
        size: "sm",
        variant: "ghost",
        "data-pipeline-reload": true,
        disabled: editor.saving,
        onClick: () => void reloadAfterConflict()
      },
      t3("kanbanPipelines.edit.reload")
    ) }, /* @__PURE__ */ createElement3("span", { "data-pipeline-conflict": true }, t3("kanbanPipelines.edit.conflict")), reloadFailed && editor.writeError && /* @__PURE__ */ createElement3("span", { "data-pipeline-reload-error": true, className: "block" }, editor.writeError)) : editor.issues.length > 0 ? (
      // The issues themselves are on their steps and fields: say only where to look.
      /* @__PURE__ */ createElement3(Banner, { tone: "danger" }, /* @__PURE__ */ createElement3("span", { "data-pipeline-refused": true }, t3("kanbanPipelines.edit.refused", { count: editor.issues.length })))
    ) : editor.writeError && /* @__PURE__ */ createElement3(Banner, { tone: "danger" }, /* @__PURE__ */ createElement3("span", { "data-pipeline-write-error": true }, editor.writeError)), /* @__PURE__ */ createElement3(IssueLines, { issues: [...nameIssues, ...wholeIssues] }))
  );
}
function ProductPipelineEditor() {
  const editor = usePipelineEditor();
  const [emptySaved, setEmptySaved] = useState4(null);
  const [landingOpen, setLandingOpen] = useState4(null);
  const pipelineId = editor?.selected?.id ?? null;
  const shown = !!editor?.selected && landingOpen === pipelineId && landingView(editor.selected).kind !== "none";
  const canvasEditor = useMemo(() => editor && {
    ...editor,
    selectedStepId: shown ? null : editor.selectedStepId,
    selectStep: (id) => {
      setLandingOpen(null);
      editor.selectStep(id);
    }
  }, [editor, shown]);
  if (!editor || !canvasEditor) return null;
  const pipeline = editor.selected;
  const markers = pipelineId ? { open: shown, onOpen: () => setLandingOpen(pipelineId) } : void 0;
  return (
    // The container `pane-wide:` measures. Narrower, the three areas no longer
    // fit side by side: they stack (list, canvas, inspector) and the editor
    // scrolls as a whole, its only scroll.
    /* @__PURE__ */ createElement3("div", { className: "flex min-h-0 flex-1 flex-col [container-type:inline-size]" }, /* @__PURE__ */ createElement3(
      "div",
      {
        "data-pipeline-editor": true,
        className: "timon-island-backdrop flex min-h-0 flex-1 flex-col gap-[var(--timon-island-gap)] overflow-y-auto rounded-[var(--timon-island-radius)] p-1 pane-wide:flex-row pane-wide:overflow-hidden pane-wide:p-[var(--timon-island-gap)]"
      },
      /* @__PURE__ */ createElement3(PipelineList, { editor }),
      /* @__PURE__ */ createElement3("div", { "data-pipeline-workspace": true, className: "flex min-w-0 flex-none flex-col gap-[var(--timon-island-gap)] pane-wide:min-h-0 pane-wide:flex-1" }, pipeline && !editor.error && /* @__PURE__ */ createElement3(PipelineHeader, { pipeline, editor, onEmptySave: () => setEmptySaved(pipeline.id) }), /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 flex-none flex-col gap-[var(--timon-island-gap)] pane-wide:min-h-0 pane-wide:flex-1 pane-wide:flex-row" }, /* @__PURE__ */ createElement3("section", { "aria-label": t3("kanbanPipelines.canvas.label"), className: "timon-island flex min-w-0 flex-none flex-col overflow-x-auto pane-wide:flex-1 pane-wide:overflow-auto" }, editor.error ? /* @__PURE__ */ createElement3("p", { role: "alert", className: "m-auto p-6 text-[13px] text-destructive" }, editor.error) : !pipeline ? /* @__PURE__ */ createElement3("p", { className: "m-auto p-6 text-[13px] text-muted-foreground" }, t3(editor.loading ? "kanbanPipelines.loading" : "kanbanPipelines.empty")) : /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(Canvas, { pipeline, editor: canvasEditor, emptyRefused: emptySaved === pipeline.id, landing: markers }), /* @__PURE__ */ createElement3("div", { className: "flex px-3 pb-3 pane-wide:px-5 pane-wide:pb-4" }, /* @__PURE__ */ createElement3(Legend, { pipeline })))), pipeline && !editor.error && (shown ? /* @__PURE__ */ createElement3(LandingInspector, { pipeline, editor }) : /* @__PURE__ */ createElement3(Inspector, { pipeline, editor: canvasEditor }))))
    ))
  );
}

export {
  subscribeNewStepType,
  newStepTypePending,
  finishNewStepType,
  hasNewStepTypeOutcome,
  takeNewStepTypeOutcome,
  agentTypeOfPost,
  defaultRepositoryOf,
  passWhenOf,
  setPassWhen,
  setRepository,
  setAgentType,
  shownAgentType,
  MAX_PROOFS,
  insertBuiltStep,
  templateStep,
  definitionBody,
  hasChanges,
  NEW_PIPELINE_ID,
  newPipelineDraft,
  insertFirstStep,
  replaceStep,
  readProjectRoleAgents,
  createKanbanPipeline,
  updateKanbanPipeline,
  duplicateKanbanPipeline,
  deleteKanbanPipeline,
  listPipelineAdjustments,
  savePipelineAdjustment,
  resetPipelineAdjustment,
  readPipelineExtensions,
  listKanbanPipelines,
  visitBudget,
  proofText,
  orderPipelines,
  ListPane,
  setReplaceNotice,
  STEP_ICONS,
  templateIcon,
  listStepTemplates,
  createStepTemplate,
  updateStepTemplate,
  duplicateStepTemplate,
  deleteStepTemplate,
  templateBody,
  templateChanged,
  IssueLines,
  Labelled,
  agentTypeLabel,
  PERSON,
  RunnerField,
  LegacyRunner,
  RepositoryField,
  PassWhenField,
  AgentFields,
  assigneeText,
  AssigneeField,
  DeadlineField,
  HumanInstructionsField,
  ContractFields,
  ProofRow,
  AddProof,
  pipelineName,
  stepTitle,
  runnerText,
  Canvas,
  modelText,
  AssigneeName,
  ProductPipelineEditor
};
