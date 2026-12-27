import {
  baseReplaced,
  subscribeHandoff,
  takeHandoff
} from "/api/ui/plugin-bundles/kanban/client-chunk-O7QAUVME.js";
import {
  AddProof,
  AgentFields,
  AssigneeField,
  ContractFields,
  HumanInstructionsField,
  IssueLines,
  Labelled,
  LegacyRunner,
  ListPane,
  MAX_PROOFS,
  NEW_PIPELINE_ID,
  PERSON,
  PassWhenField,
  ProductPipelineEditor,
  ProofRow,
  RepositoryField,
  RunnerField,
  STEP_ICONS,
  agentTypeLabel,
  agentTypeOfPost,
  assigneeText,
  createKanbanPipeline,
  createStepTemplate,
  defaultRepositoryOf,
  definitionBody,
  deleteKanbanPipeline,
  deleteStepTemplate,
  duplicateKanbanPipeline,
  duplicateStepTemplate,
  finishNewStepType,
  hasChanges,
  hasNewStepTypeOutcome,
  insertBuiltStep,
  insertFirstStep,
  listKanbanPipelines,
  listStepTemplates,
  newPipelineDraft,
  newStepTypePending,
  orderPipelines,
  passWhenOf,
  proofText,
  readPipelineExtensions,
  readProjectRoleAgents,
  replaceStep,
  setAgentType,
  setPassWhen,
  setReplaceNotice,
  setRepository,
  shownAgentType,
  subscribeNewStepType,
  takeNewStepTypeOutcome,
  templateBody,
  templateChanged,
  templateIcon,
  templateStep,
  updateKanbanPipeline,
  updateStepTemplate
} from "/api/ui/plugin-bundles/kanban/client-chunk-CBQQWC4J.js";
import {
  ArrowLeft,
  ChevronDown,
  Copy,
  Plus,
  Trash2,
  Workflow
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/pipelines-page.tsx
import { createElement as createElement4, useCallback as useCallback3, useEffect as useEffect5, useState as useState4 } from "react";
import { Link as Link2 } from "@timon/system";
import { cn as cn2, t as t5 } from "@timon/ui";

// src/pipeline-editor-host.tsx
import { createElement, useCallback, useEffect as useEffect2, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  actingUser,
  PIPELINE_EDITOR_SLOT,
  PipelineEditorProvider,
  SlotSingle,
  useCan,
  useMe,
  useSlotEntries
} from "@timon/system";
import { confirmAction as confirmAction2, t as t2 } from "@timon/ui";

// src/pipeline-draft-store.ts
var NONE = /* @__PURE__ */ new Map();
var owner = null;
var drafts = NONE;
var writing = null;
var listeners = /* @__PURE__ */ new Set();
function changed() {
  for (const listener of listeners) listener();
}
function subscribeDrafts(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function keptDrafts(who) {
  return owner === who ? drafts : NONE;
}
function updateDrafts(who, change) {
  const next = change(keptDrafts(who));
  if (owner === who && next === drafts) return;
  if (owner !== who && next.size === 0) return;
  owner = who;
  drafts = next.size ? next : NONE;
  changed();
}
function isWriting(who) {
  return writing === who;
}
function beginWrite(who) {
  if (writing !== null) return false;
  writing = who;
  changed();
  return true;
}
function endWrite(who) {
  if (writing !== who) return;
  writing = null;
  changed();
}

// src/pipeline-leave-guard.ts
import { useEffect } from "react";
import { confirmAction, t } from "@timon/ui";
function leavingLink(event, current) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target;
  const anchor = target && typeof target.closest === "function" ? target.closest("a[href]") : null;
  if (!anchor || anchor.hasAttribute("download") || anchor.target && anchor.target !== "_self") return null;
  const url = new URL(anchor.getAttribute("href") ?? "", current);
  if (url.origin !== current.origin || url.pathname === current.pathname) return null;
  return anchor;
}
function leavingControl(event, selector) {
  if (!selector || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target;
  return target && typeof target.closest === "function" ? target.closest(selector) : null;
}
function useLeaveGuard(active, leaves) {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    let allowed = null;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e) => {
      const anchor = leavingLink(e, new URL(window.location.href)) ?? leavingControl(e, leaves);
      if (!anchor) return;
      if (anchor === allowed) {
        allowed = null;
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      void confirmAction({
        title: t("kanbanPipelines.leave.title"),
        description: t("kanbanPipelines.leave.description"),
        confirmLabel: t("kanbanPipelines.leave.confirm"),
        cancelLabel: t("kanbanPipelines.leave.cancel"),
        destructive: true
      }).then((leave) => {
        if (!leave || !anchor.isConnected) return;
        allowed = anchor;
        anchor.click();
      });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active, leaves]);
}

// src/pipeline-editor-host.tsx
function readEditorQuery(search) {
  const params = new URLSearchParams(search);
  return { pipeline: params.get("pipeline") || null, project: params.get("project") || null };
}
function firstStep(pipeline) {
  return pipeline?.steps[0]?.id ?? null;
}
var NO_NOTE = { error: null, conflict: false, issues: [] };
var NO_DRAFTS = /* @__PURE__ */ new Map();
var NO_NOTES = /* @__PURE__ */ new Map();
var NO_AGENTS = Object.freeze(/* @__PURE__ */ Object.create(null));
var NO_EXTENSIONS = Object.freeze({ kinds: [], proofs: [] });
function listWith(all, stored) {
  const { builtin, mine } = orderPipelines([...all.filter((p) => p.id !== stored.id), stored]);
  return [...builtin, ...mine];
}
function withoutDraft(all, id) {
  if (!all.has(id)) return all;
  const rest = new Map(all);
  rest.delete(id);
  return rest;
}
function withDraft(all, id, draft) {
  return new Map(all).set(id, draft);
}
function withLanding(pipeline, landing) {
  const { landing: _landing, ...rest } = pipeline;
  return landing ? { ...rest, landing } : rest;
}
function PipelineEditorHost() {
  const occupant = useSlotEntries(PIPELINE_EDITOR_SLOT)[0];
  const me = useMe();
  const canEdit = useCan("kanban-pipelines:manage") === true;
  const owner2 = me ? actingUser(me)?.id ?? "" : null;
  const [query] = useState(() => readEditorQuery(typeof window === "undefined" ? "" : window.location.search));
  const [pipelines, setPipelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(query.pipeline);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [agents, setAgents] = useState(NO_AGENTS);
  const [extensions, setExtensions] = useState(NO_EXTENSIONS);
  const [notes, setNotes] = useState(NO_NOTES);
  const drafts2 = useSyncExternalStore(
    subscribeDrafts,
    () => owner2 === null ? NO_DRAFTS : keptDrafts(owner2),
    () => NO_DRAFTS
  );
  const saving = useSyncExternalStore(subscribeDrafts, () => owner2 !== null && isWriting(owner2), () => false);
  const setDrafts = useCallback((change) => {
    if (owner2 !== null) updateDrafts(owner2, change);
  }, [owner2]);
  const reload = useCallback(async () => {
    const listed = await listKanbanPipelines();
    if (listed.ok) {
      const { builtin, mine } = orderPipelines(listed.value);
      setPipelines([...builtin, ...mine]);
      setError(null);
    } else {
      setError(listed.error);
    }
    setLoading(false);
  }, []);
  useEffect2(() => {
    void reload();
  }, [reload]);
  const wasSaving = useRef(saving);
  const lockWasReload = useRef(false);
  useEffect2(() => {
    if (wasSaving.current && !saving && !lockWasReload.current) void reload();
    if (!saving) lockWasReload.current = false;
    wasSaving.current = saving;
  }, [saving, reload]);
  useEffect2(() => {
    let cancelled = false;
    void readPipelineExtensions().then((read) => {
      if (!cancelled) setExtensions(read);
    });
    return () => {
      cancelled = true;
    };
  }, [pipelines]);
  useEffect2(() => {
    if (!query.project) return;
    let cancelled = false;
    void readProjectRoleAgents(query.project).then((resolved) => {
      if (!cancelled) setAgents(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [query.project]);
  const savedById = useMemo(() => new Map(pipelines.map((p) => [p.id, p])), [pipelines]);
  const dirtyIds = useMemo(
    // A draft of a pipeline no longer listed (deleted elsewhere) is nothing to save.
    () => [...drafts2].filter(([id, draft]) => id === NEW_PIPELINE_ID || savedById.has(id) && hasChanges(savedById.get(id), draft)).map(([id]) => id),
    [drafts2, savedById]
  );
  const [handoffs, setHandoffs] = useState(0);
  useEffect2(() => subscribeHandoff(() => setHandoffs((n) => n + 1)), []);
  useEffect2(() => {
    if (loading || owner2 === null || !canEdit) return;
    const next = takeHandoff("pipeline");
    if (!next) return;
    const stored = next.id === null ? void 0 : savedById.get(next.id);
    if (next.id !== null && (!stored || stored.builtin)) return;
    if (stored && baseReplaced(next, stored)) {
      const replaced = { error: t2("kanbanPipelines.proposal.baseReplaced.pipeline"), conflict: false, issues: [] };
      setNotes((all) => new Map(all).set(stored.id, replaced));
      setSelectedId(stored.id);
      setSelectedStepId(null);
      return;
    }
    const id = stored ? stored.id : NEW_PIPELINE_ID;
    const base = stored ?? newPipelineDraft(next.name);
    void (async () => {
      if (dirtyIds.includes(id) && !await confirmAction2({
        title: t2("kanbanPipelines.proposal.replaceTitle"),
        description: t2("kanbanPipelines.proposal.replaceDescription"),
        confirmLabel: t2("kanbanPipelines.proposal.replaceConfirm"),
        destructive: true
      })) return;
      const expected = stored && next.baseCreatedAt != null ? { expectedCreatedAt: next.baseCreatedAt } : {};
      setDrafts((all) => withDraft(all, id, withLanding({ ...base, name: next.name, steps: next.steps, version: stored ? next.version : 0, ...expected }, next.landing)));
      setSelectedId(id);
      setSelectedStepId(null);
    })();
  }, [loading, owner2, canEdit, savedById, setDrafts, handoffs, dirtyIds]);
  const [stepTypes, setStepTypes] = useState(0);
  useEffect2(() => subscribeNewStepType(() => setStepTypes((n) => n + 1)), []);
  useEffect2(() => {
    if (loading || owner2 === null || !hasNewStepTypeOutcome()) return;
    const outcome = takeNewStepTypeOutcome();
    const base = drafts2.get(outcome.pipelineId) ?? savedById.get(outcome.pipelineId);
    setSelectedId(outcome.pipelineId);
    setSelectedStepId(outcome.afterId || null);
    if (!outcome.template || !base || base.builtin) return;
    const first = !outcome.replace && outcome.afterId === "" && base.steps.length === 0;
    if (!first && !base.steps.some((s) => s.id === outcome.afterId)) return;
    const others = outcome.replace ? base.steps.filter((s) => s.id !== outcome.afterId) : base.steps;
    const step = templateStep(outcome.template, others);
    if (!step) return;
    let steps;
    let id;
    if (outcome.replace) {
      const next = replaceStep(base.steps, outcome.afterId, step);
      setReplaceNotice(outcome.pipelineId, outcome.afterId, next.steps, next.removed);
      ({ steps } = next);
      id = outcome.afterId;
    } else {
      ({ steps, id } = first ? insertFirstStep(step) : insertBuiltStep(base.steps, outcome.afterId, step));
    }
    setDrafts((all) => withDraft(all, outcome.pipelineId, { ...all.get(outcome.pipelineId) ?? base, steps }));
    setSelectedStepId(id);
  }, [loading, owner2, drafts2, savedById, setDrafts, stepTypes]);
  const shown = useMemo(() => {
    const listed = pipelines.map((p) => drafts2.get(p.id) ?? p);
    const fresh = drafts2.get(NEW_PIPELINE_ID);
    return fresh ? [...listed, fresh] : listed;
  }, [pipelines, drafts2]);
  const selected = useMemo(
    () => shown.find((p) => p.id === selectedId) ?? shown[0] ?? null,
    [shown, selectedId]
  );
  const stepId = selected?.steps.some((s) => s.id === selectedStepId) ? selectedStepId : firstStep(selected);
  const readOnly = !canEdit || !selected || selected.builtin;
  const note = selected && notes.get(selected.id) || NO_NOTE;
  useLeaveGuard(dirtyIds.length > 0);
  const select = useCallback((id) => {
    setSelectedId(id);
    setSelectedStepId(null);
  }, []);
  const setNote = useCallback((id, next) => {
    setNotes((all) => {
      if (!next && !all.has(id)) return all;
      const rest = new Map(all);
      if (next) rest.set(id, next);
      else rest.delete(id);
      return rest;
    });
  }, []);
  const dropDraft = useCallback((id) => {
    setDrafts((all) => withoutDraft(all, id));
  }, [setDrafts]);
  const edit = useCallback((next) => {
    if (readOnly || !selected || owner2 === null || isWriting(owner2)) return;
    const id = selected.id;
    setDrafts((all) => {
      const draft = { ...all.get(id) ?? selected, name: next.name, steps: next.steps };
      return withDraft(all, id, next.landing === void 0 ? draft : withLanding(draft, next.landing));
    });
  }, [readOnly, selected, owner2, setDrafts]);
  const begin = useCallback(() => owner2 !== null && beginWrite(owner2) ? owner2 : null, [owner2]);
  const save = useCallback(async () => {
    if (readOnly || !selected) return false;
    if (!selected.steps.length) {
      setNote(selected.id, { error: t2("kanbanPipelines.edit.noSteps"), conflict: false, issues: [] });
      return false;
    }
    const who = begin();
    if (who === null) return false;
    const id = selected.id;
    const sent = selected;
    const body = definitionBody(sent);
    try {
      const written = id === NEW_PIPELINE_ID ? await createKanbanPipeline(body) : await updateKanbanPipeline(id, {
        ...body,
        landing: body.landing ?? null,
        version: sent.version,
        ...sent.expectedCreatedAt !== void 0 ? { expectedCreatedAt: sent.expectedCreatedAt } : {}
      });
      if (!written.ok) {
        setNote(id, { error: written.error, conflict: written.conflict, issues: written.issues });
        return false;
      }
      setNote(id, null);
      const stored = written.value;
      updateDrafts(who, (all) => {
        const current = all.get(id);
        if (!current) return all;
        const rest = withoutDraft(all, id);
        if (current === sent || !hasChanges(stored, current)) return rest;
        return withDraft(rest, stored.id, { ...current, id: stored.id, version: stored.version, owner_user_id: stored.owner_user_id });
      });
      setPipelines((all) => listWith(all, stored));
      if (id === NEW_PIPELINE_ID) setSelectedId(stored.id);
      return true;
    } finally {
      endWrite(who);
    }
  }, [readOnly, selected, begin, setNote]);
  const discard = useCallback(() => {
    if (!selected) return;
    dropDraft(selected.id);
    setNote(selected.id, null);
  }, [selected, dropDraft, setNote]);
  const resolveConflict = useCallback(async () => {
    if (!selected) return false;
    const who = begin();
    if (who === null) return false;
    const id = selected.id;
    const agreed = keptDrafts(who).get(id);
    try {
      const listed = await listKanbanPipelines();
      if (!listed.ok) {
        setNote(id, { error: listed.error, conflict: true, issues: [] });
        return false;
      }
      const { builtin, mine } = orderPipelines(listed.value);
      setPipelines([...builtin, ...mine]);
      setError(null);
      updateDrafts(who, (all) => all.get(id) === agreed ? withoutDraft(all, id) : all);
      setNote(id, null);
      return true;
    } finally {
      lockWasReload.current = true;
      endWrite(who);
    }
  }, [selected, begin, setNote]);
  const create = useCallback((name) => {
    if (!canEdit) return;
    setDrafts((all) => all.has(NEW_PIPELINE_ID) ? all : withDraft(all, NEW_PIPELINE_ID, newPipelineDraft(name)));
    setSelectedId(NEW_PIPELINE_ID);
    setSelectedStepId(null);
  }, [canEdit, setDrafts]);
  const duplicate = useCallback(async (id, name) => {
    if (!canEdit || id === NEW_PIPELINE_ID) return false;
    const who = begin();
    if (who === null) return false;
    try {
      const copy = await duplicateKanbanPipeline(id, name ? { name } : {});
      if (!copy.ok) {
        setNote(id, { error: copy.error, conflict: false, issues: copy.issues });
        return false;
      }
      setNote(id, null);
      setPipelines((all) => listWith(all, copy.value));
      setSelectedId(copy.value.id);
      setSelectedStepId(null);
      return true;
    } finally {
      endWrite(who);
    }
  }, [canEdit, begin, setNote]);
  const remove = useCallback(async (id) => {
    if (!canEdit || owner2 === null || isWriting(owner2)) return false;
    if (id === NEW_PIPELINE_ID) {
      dropDraft(id);
      setNote(id, null);
      return true;
    }
    if (savedById.get(id)?.builtin) return false;
    const who = begin();
    if (who === null) return false;
    try {
      const gone = await deleteKanbanPipeline(id);
      if (!gone.ok) {
        setNote(id, { error: gone.error, conflict: false, issues: [] });
        return false;
      }
      updateDrafts(who, (all) => withoutDraft(all, id));
      setNote(id, null);
      setPipelines((all) => all.filter((p) => p.id !== id));
      return true;
    } finally {
      endWrite(who);
    }
  }, [canEdit, owner2, begin, savedById, dropDraft, setNote]);
  const value = useMemo(() => ({
    pipelines: shown,
    loading,
    error,
    selected,
    select,
    selectedStepId: stepId,
    selectStep: setSelectedStepId,
    project: query.project,
    agents,
    extensions,
    canEdit,
    readOnly,
    reload,
    dirty: !!selected && dirtyIds.includes(selected.id),
    dirtyIds,
    edit,
    save,
    discard,
    resolveConflict,
    create,
    duplicate,
    remove,
    saving,
    conflict: note.conflict,
    writeError: note.error,
    issues: note.issues
  }), [
    shown,
    loading,
    error,
    selected,
    select,
    stepId,
    query.project,
    agents,
    extensions,
    canEdit,
    readOnly,
    reload,
    dirtyIds,
    edit,
    save,
    discard,
    resolveConflict,
    create,
    duplicate,
    remove,
    saving,
    note
  ]);
  return /* @__PURE__ */ createElement(PipelineEditorProvider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement(SlotSingle, { name: PIPELINE_EDITOR_SLOT }) : /* @__PURE__ */ createElement(ProductPipelineEditor, null));
}

// src/step-library.tsx
import { createElement as createElement2, Fragment, useCallback as useCallback2, useEffect as useEffect3, useMemo as useMemo2, useRef as useRef2, useState as useState2 } from "react";
import {
  hasKey,
  HumanStepForm,
  repositoryOfKind,
  Textarea,
  toast,
  useAgents,
  useCan as useCan2
} from "@timon/system";
import { AnchoredPopover, Button, cn, confirmAction as confirmAction3, Input, t as t3 } from "@timon/ui";

// src/step-library-model.ts
import { REPOSITORY_KIND } from "@timon/system";
var TEMPLATE_STEP_ID = "step";
var NEW_TEMPLATE_ID = ":new";
function namesAgentType(t6) {
  return t6.executor === "agent" && t6.agentType !== void 0 && t6.kind === void 0;
}
function stepOfTemplate(t6) {
  const step = {
    id: TEMPLATE_STEP_ID,
    kind: t6.executor === "human" ? "human" : t6.kind ?? "code",
    instructions: t6.instructions,
    output: structuredClone(t6.output),
    proof: structuredClone(t6.proof),
    on: {},
    maxIterations: 3,
    terminal: true,
    scope: "part",
    createdBy: "daemon"
  };
  if (t6.executor === "human") {
    if (t6.assignee !== void 0 && t6.assignee !== "owner") step.assignee = structuredClone(t6.assignee);
    return step;
  }
  if (namesAgentType(t6)) {
    const repository = t6.repository ?? defaultRepositoryOf(t6.agentType);
    step.agentType = t6.agentType;
    step.repository = repository;
    step.kind = REPOSITORY_KIND[repository];
    step.passWhen = passWhenOf({ passWhen: t6.passWhen, proof: t6.proof });
  } else {
    step.role = t6.runner?.role ?? step.kind;
    if (t6.runner?.agent) step.agent = t6.runner.agent;
  }
  for (const key of ["backend", "model", "fallbackBackend", "fallbackModel"]) {
    if (t6[key] !== void 0) step[key] = t6[key];
  }
  return step;
}
function templateOfStep(step, base) {
  const out = {
    name: base.name,
    description: base.description,
    executor: step.kind === "human" ? "human" : "agent",
    instructions: step.instructions,
    output: step.output,
    proof: step.proof
  };
  if (base.icon !== void 0) out.icon = base.icon;
  if (step.kind === "human") {
    out.assignee = step.assignee ?? "owner";
    return out;
  }
  if (step.agentType !== void 0) {
    out.agentType = step.agentType;
    out.repository = step.repository ?? defaultRepositoryOf(step.agentType);
    out.passWhen = passWhenOf(step);
  } else {
    out.kind = step.kind;
    out.runner = step.agent ? { role: step.role ?? step.kind, agent: step.agent } : { role: step.role ?? step.kind };
    if (base.agentType !== void 0) out.agentType = base.agentType;
    if (base.repository !== void 0) out.repository = base.repository;
    if (base.passWhen !== void 0) out.passWhen = base.passWhen;
  }
  for (const key of ["backend", "model", "fallbackBackend", "fallbackModel"]) {
    if (step[key] !== void 0) out[key] = step[key];
  }
  return out;
}
function switchExecutor(t6, executor) {
  if (t6.executor === executor) return t6;
  const {
    kind: _kind,
    runner: _runner,
    agentType: _type,
    repository: _repository,
    passWhen: _passWhen,
    assignee: _assignee,
    backend: _b,
    model: _m,
    fallbackBackend: _fb,
    fallbackModel: _fm,
    ...rest
  } = t6;
  if (executor === "human") {
    const verdict = t6.proof.find((p) => p.id === "review_verdict");
    return { ...rest, executor, assignee: "owner", proof: verdict ? [verdict] : [] };
  }
  return changeTemplateAgentType({ ...rest, executor, proof: t6.proof.filter((p) => p.id !== "review_verdict") }, "coder");
}
function changeTemplateAgentType(t6, agentType) {
  const { kind: _kind, runner: _runner, ...rest } = t6;
  const step = setAgentType(stepOfTemplate({ ...rest, agentType }), agentType, true);
  return templateOfStep(step, t6);
}
function newTemplateDraft(name) {
  return {
    name,
    description: "",
    executor: "agent",
    agentType: "coder",
    repository: "writes_worktree",
    passWhen: { rule: "contract" },
    instructions: "",
    output: { summary: { type: "markdown", required: false } },
    proof: []
  };
}
var HEADER_FIELDS = /* @__PURE__ */ new Set(["name", "description", "icon", "executor", "id", "version"]);
function templateIssues(issues) {
  const step = [];
  const header = [];
  for (const issue of issues) {
    const [first, ...rest] = issue.path;
    if (first === void 0 || typeof first === "string" && HEADER_FIELDS.has(first)) {
      header.push(issue);
      continue;
    }
    const path = first === "runner" && (rest[0] === "role" || rest[0] === "agent") ? ["steps", 0, rest[0], ...rest.slice(1)] : ["steps", 0, first, ...rest];
    step.push({ path, message: issue.message, step: TEMPLATE_STEP_ID });
  }
  return { step, header };
}
function orderTemplates(all) {
  return {
    builtin: all.filter((t6) => t6.builtin),
    mine: all.filter((t6) => !t6.builtin).sort((a, b) => a.name.localeCompare(b.name))
  };
}

// src/step-library.tsx
function nameOf(tpl) {
  const key = `kanbanPipelines.library.builtinName.${tpl.id}`;
  return tpl.builtin && hasKey(key) ? t3(key) : tpl.name;
}
function descriptionOf(tpl) {
  const key = `kanbanPipelines.library.builtinDescription.${tpl.id}`;
  return tpl.builtin && hasKey(key) ? t3(key) : tpl.description;
}
function executorText(tpl) {
  if (tpl.executor === "human") return t3("kanbanPipelines.agentType.person");
  return agentTypeLabel(tpl.agentType ?? agentTypeOfPost(tpl.runner?.role ?? tpl.kind ?? "code"));
}
function Section({ title, children }) {
  return /* @__PURE__ */ createElement2("section", { className: "flex flex-col gap-1.5" }, title && /* @__PURE__ */ createElement2("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, title), children);
}
function TemplateTile({ tpl, size = "sm" }) {
  const Icon = templateIcon(tpl);
  const tint = tpl.executor === "human" ? "--warning" : "--primary";
  return /* @__PURE__ */ createElement2(
    "span",
    {
      "aria-hidden": true,
      className: cn("grid flex-none place-items-center rounded-lg", size === "md" ? "size-9" : "size-7"),
      style: { background: `hsl(var(${tint}) / 0.16)`, color: `hsl(var(${tint}))` }
    },
    /* @__PURE__ */ createElement2(Icon, { className: size === "md" ? "size-[18px]" : "size-4" })
  );
}
function LibraryList({ templates, selectedId, current, shown, dirty, dirtyNew, canEdit, onSelect, onCreate }) {
  const { builtin, mine } = orderTemplates(templates);
  const item = (tpl) => /* @__PURE__ */ createElement2("li", { key: tpl.id }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-template-item": tpl.id,
      "aria-current": selectedId === tpl.id ? "true" : void 0,
      onClick: () => onSelect(tpl.id),
      className: cn(
        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors",
        selectedId === tpl.id ? "bg-primary/10" : "hover:bg-muted/60"
      )
    },
    /* @__PURE__ */ createElement2(TemplateTile, { tpl }),
    /* @__PURE__ */ createElement2("span", { className: "flex min-w-0 flex-1 flex-col" }, /* @__PURE__ */ createElement2("span", { className: "text-[13px] font-semibold [overflow-wrap:anywhere] pane-wide:truncate" }, nameOf(tpl)), /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground [overflow-wrap:anywhere] pane-wide:truncate" }, executorText(tpl), tpl.builtin ? "" : ` · ${t3("kanbanPipelines.library.version", { version: tpl.version })}`))
  ));
  return /* @__PURE__ */ createElement2(ListPane, { label: t3("kanbanPipelines.library.label"), current, dirty, icon: shown && /* @__PURE__ */ createElement2(TemplateTile, { tpl: shown }) }, /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("h3", { className: "m-0 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t3("kanbanPipelines.library.builtin")), /* @__PURE__ */ createElement2("ul", { className: "m-0 flex list-none flex-col gap-0.5 p-0" }, builtin.map(item))), /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("div", { className: "flex items-center justify-between gap-2 px-3" }, /* @__PURE__ */ createElement2("h3", { className: "m-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground" }, t3("kanbanPipelines.library.mine")), canEdit && !dirtyNew && /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-template-create": true,
      onClick: onCreate,
      className: "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium text-primary hover:bg-primary/10"
    },
    /* @__PURE__ */ createElement2(Plus, { className: "size-3.5", "aria-hidden": true }),
    t3("kanbanPipelines.library.new")
  )), mine.length || dirtyNew ? /* @__PURE__ */ createElement2("ul", { className: "m-0 flex list-none flex-col gap-0.5 p-0" }, mine.map(item), dirtyNew && /* @__PURE__ */ createElement2("li", null, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-template-item": NEW_TEMPLATE_ID,
      "aria-current": selectedId === NEW_TEMPLATE_ID ? "true" : void 0,
      onClick: () => onSelect(NEW_TEMPLATE_ID),
      className: cn("w-full rounded-lg px-3 py-2 text-left text-[13px] font-semibold", selectedId === NEW_TEMPLATE_ID ? "bg-primary/10" : "hover:bg-muted/60")
    },
    t3("kanbanPipelines.library.notSavedYet")
  ))) : /* @__PURE__ */ createElement2("p", { className: "m-0 px-3 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.library.mineEmpty"))));
}
var noop = () => {
};
var NO_EXTENSIONS2 = { kinds: [], proofs: [] };
function TemplateFields({ draft, readOnly, saving, issues, onChange }) {
  const step = stepOfTemplate(draft);
  const pipeline = {
    id: ":template",
    name: draft.name,
    version: 0,
    builtin: false,
    steps: [step],
    owner_user_id: null,
    created_at: null,
    updated_at: null
  };
  const editor = {
    pipelines: [pipeline],
    loading: false,
    error: null,
    selected: pipeline,
    select: noop,
    selectedStepId: step.id,
    selectStep: noop,
    project: null,
    agents: {},
    extensions: NO_EXTENSIONS2,
    canEdit: !readOnly,
    readOnly,
    reload: async () => {
    },
    dirty: false,
    dirtyIds: [],
    edit: ({ steps }) => {
      if (steps[0]) onChange(templateOfStep(steps[0], draft));
    },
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
  const human = draft.executor === "human";
  const verdict = step.proof.find((p) => p.id === "review_verdict");
  const otherwise = t3("kanbanPipelines.library.otherwise");
  const fields = Object.entries(step.output);
  const agents = useAgents();
  const roleOf = (name) => agents.find((a) => a.name.toLowerCase() === name.toLowerCase())?.role ?? void 0;
  const shown = human ? { agentType: null, legacy: null } : shownAgentType(step, roleOf);
  const run = (next) => {
    if (next === PERSON) onChange(switchExecutor(draft, "human"));
    else onChange(changeTemplateAgentType(human ? switchExecutor(draft, "agent") : draft, next));
  };
  const ruled = (id) => namesAgentType(draft) && (id === "review_verdict" || id === "approved_by_human");
  if (readOnly) {
    return /* @__PURE__ */ createElement2("div", { "data-template-readonly": true, className: "flex flex-col gap-4" }, /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.agentType.label") }, /* @__PURE__ */ createElement2("p", { "data-template-runs": true, className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px]" }, human ? assigneeText(step.assignee) : executorText(draft))), !human && /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.repository.label") }, /* @__PURE__ */ createElement2("p", { "data-template-repository": true, className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px]" }, t3(`kanbanPipelines.repository.option.${draft.repository ?? repositoryOfKind(step.kind) ?? "none"}`))), /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.inspector.instructions") }, /* @__PURE__ */ createElement2("p", { className: "m-0 whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground" }, step.instructions || t3("kanbanPipelines.inspector.noInstructionsHint"))), /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.inspector.handsOver") }, fields.length ? fields.map(([name, field]) => /* @__PURE__ */ createElement2("div", { key: name, "data-output-field": name, className: "flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-1.5 text-[12px]" }, /* @__PURE__ */ createElement2("span", { className: "font-medium" }, name), /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-muted-foreground" }, fieldText(field)))) : /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.inspector.handsOverEmpty"))), /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.leavesWhen") }, step.proof.length ? step.proof.map((proof, i) => {
      const { key, vars } = proofText(proof);
      return /* @__PURE__ */ createElement2("p", { key: i, "data-proof": proof.id, className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12px] font-medium" }, t3(key, vars));
    }) : /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12px] text-muted-foreground" }, t3("kanbanPipelines.inspector.noProof"))));
  }
  return /* @__PURE__ */ createElement2("fieldset", { disabled: saving, "data-template-fields": true, className: "contents" }, /* @__PURE__ */ createElement2(Section, null, /* @__PURE__ */ createElement2(
    RunnerField,
    {
      value: human ? PERSON : shown.agentType,
      allowPerson: true,
      onChange: run,
      issues: issues.filter((x) => RUNNER_FIELDS.has(String(x.path[2]))),
      legacy: shown.legacy ? /* @__PURE__ */ createElement2(LegacyRunner, { step, agentType: shown.agentType, onConvert: () => shown.agentType && run(shown.agentType) }) : void 0
    }
  ), namesAgentType(draft) && /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2(
    RepositoryField,
    {
      value: step.repository ?? "none",
      issues: issues.filter((x) => x.path[2] === "repository"),
      onChange: (r) => editor.edit({ name: draft.name, steps: [setRepository(step, r)] })
    }
  ), /* @__PURE__ */ createElement2(
    PassWhenField,
    {
      step,
      issues: issues.filter((x) => x.path[2] === "passWhen"),
      onChange: (p) => editor.edit({ name: draft.name, steps: [setPassWhen(step, p)] })
    }
  ))), human ? /* @__PURE__ */ createElement2(Section, null, /* @__PURE__ */ createElement2(AssigneeField, { editor, pipeline, step }), /* @__PURE__ */ createElement2(HumanInstructionsField, { editor, pipeline, step })) : /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.inspector.agent") }, /* @__PURE__ */ createElement2(AgentFields, { editor, pipeline, step })), /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.inspector.handsOver") }, /* @__PURE__ */ createElement2(ContractFields, { editor, pipeline, step })), human && /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.human.formPreview") }, /* @__PURE__ */ createElement2("div", { "data-human-preview": true, className: "rounded-lg bg-muted/40 p-3" }, /* @__PURE__ */ createElement2(
    HumanStepForm,
    {
      fields: step.output,
      preview: true,
      values: {},
      verdict: verdict && verdict.id === "review_verdict" ? { field: verdict.field, passes: verdict.equals } : null
    }
  ))), /* @__PURE__ */ createElement2(Section, { title: t3("kanbanPipelines.leavesWhen") }, step.proof.map((proof, i) => {
    const { key, vars } = proofText(proof);
    if (ruled(proof.id)) {
      return /* @__PURE__ */ createElement2("p", { key: `${i}:${proof.id}`, "data-proof": proof.id, className: "m-0 rounded-lg bg-muted/50 px-3 py-2 text-[12px] font-medium" }, t3(key, vars));
    }
    return /* @__PURE__ */ createElement2("div", { key: `${i}:${proof.id}`, "data-proof": proof.id, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2(
      ProofRow,
      {
        editor,
        pipeline,
        step,
        index: i,
        otherwise,
        issues: issues.filter((x) => x.path[2] === "proof" && x.path[3] === i)
      },
      /* @__PURE__ */ createElement2("span", { className: "font-medium" }, t3(key, vars))
    ));
  }), step.proof.length < MAX_PROOFS && /* @__PURE__ */ createElement2(AddProof, { editor, pipeline, step }), /* @__PURE__ */ createElement2(IssueLines, { issues: issues.filter((x) => x.path[2] === "proof" && typeof x.path[3] !== "number") }), /* @__PURE__ */ createElement2("p", { className: "m-0 text-[11.5px] text-muted-foreground/80" }, otherwise)));
}
var RUNNER_FIELDS = /* @__PURE__ */ new Set(["agentType", "role", "agent", "executor", "kind", "runner"]);
function IconPicker({ tpl, disabled, onChange }) {
  const [open, setOpen] = useState2(false);
  const anchor = useRef2(null);
  const { icon: current, ...rest } = tpl;
  const Current = templateIcon(tpl);
  const label = (name) => name ? t3(`kanbanPipelines.library.icons.${name}`) : t3("kanbanPipelines.library.iconDefault");
  return /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2(
    "button",
    {
      ref: anchor,
      type: "button",
      "data-template-icon": current ?? "",
      "aria-haspopup": "listbox",
      "aria-expanded": open,
      disabled,
      onClick: () => setOpen((o) => !o),
      className: "flex h-8 min-w-0 items-center gap-2 rounded-md border border-input bg-muted/40 px-2 text-left text-[12.5px] disabled:opacity-60 [@media_(pointer:coarse)]:text-[16px]"
    },
    /* @__PURE__ */ createElement2(Current, { className: "size-4 flex-none", "aria-hidden": true }),
    /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate" }, label(current ?? "")),
    /* @__PURE__ */ createElement2(ChevronDown, { className: "size-3.5 flex-none text-muted-foreground", "aria-hidden": true })
  ), /* @__PURE__ */ createElement2(AnchoredPopover, { open, onClose: () => setOpen(false), anchorRef: anchor, align: "start", width: 240, label: t3("kanbanPipelines.library.icon") }, /* @__PURE__ */ createElement2("ul", { role: "listbox", "aria-label": t3("kanbanPipelines.library.icon"), className: "m-0 flex max-h-[50vh] list-none flex-col gap-0.5 overflow-y-auto p-1.5" }, ["", ...Object.keys(STEP_ICONS)].map((name) => {
    const Icon = name ? STEP_ICONS[name] : templateIcon(rest);
    const selected = (current ?? "") === name;
    return /* @__PURE__ */ createElement2("li", { key: name || "default" }, /* @__PURE__ */ createElement2(
      "button",
      {
        type: "button",
        role: "option",
        "aria-selected": selected,
        "data-template-icon-option": name || "default",
        onClick: () => {
          onChange(name);
          setOpen(false);
        },
        className: cn("flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted", selected && "bg-primary/10")
      },
      /* @__PURE__ */ createElement2(Icon, { className: "size-4 flex-none text-muted-foreground", "aria-hidden": true }),
      /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate" }, label(name))
    ));
  }))));
}
function Chip({ children, tone = "muted" }) {
  return /* @__PURE__ */ createElement2("span", { className: cn(
    "inline-flex flex-none items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
    tone === "accent" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
  ) }, children);
}
function fieldText(field) {
  return field.type === "enum" ? t3("kanbanPipelines.fieldType.enumOf", { values: field.values.join(" · ") }) : t3(`kanbanPipelines.fieldType.${field.type}`);
}
var NO_NOTE2 = { error: null, conflict: false, issues: [] };
function StepLibrary() {
  const canEdit = useCan2("kanban-pipelines:manage") === true;
  const [templates, setTemplates] = useState2([]);
  const [loading, setLoading] = useState2(true);
  const [error, setError] = useState2(null);
  const [selectedId, setSelectedId] = useState2(null);
  const [draft, setDraft] = useState2(null);
  const [note, setNote] = useState2(NO_NOTE2);
  const [saving, setSaving] = useState2(false);
  const reload = useCallback2(async () => {
    const read = await listStepTemplates();
    if (read.ok) {
      setTemplates(read.value);
      setError(null);
    } else setError(read.error);
    setLoading(false);
  }, []);
  useEffect3(() => {
    void reload();
  }, [reload]);
  const [handoffs, setHandoffs] = useState2(0);
  useEffect3(() => subscribeHandoff(() => setHandoffs((n) => n + 1)), []);
  const stored = useMemo2(() => templates.find((tpl) => tpl.id === selectedId) ?? null, [templates, selectedId]);
  const isNew = selectedId === NEW_TEMPLATE_ID;
  const selected = isNew ? null : stored ?? templates[0] ?? null;
  const body = draft && draft.id === (isNew ? NEW_TEMPLATE_ID : selected?.id) ? draft.body : selected ? templateBody(selected) : null;
  const dirty = !!draft && (draft.id === NEW_TEMPLATE_ID || selected !== null && draft.id === selected.id && templateChanged(selected, draft.body));
  const readOnly = !canEdit || !isNew && (selected?.builtin ?? true);
  useLeaveGuard(dirty, "[data-leaves-steps]");
  const leave = async () => {
    if (!dirty) return true;
    return confirmAction3({
      title: t3("kanbanPipelines.library.leaveTitle"),
      description: t3("kanbanPipelines.library.leaveDescription"),
      confirmLabel: t3("kanbanPipelines.library.leaveConfirm"),
      destructive: true
    });
  };
  useEffect3(() => {
    if (loading || !canEdit) return;
    const next = takeHandoff("step");
    if (!next) return;
    const target = next.id === null ? null : templates.find((tpl) => tpl.id === next.id);
    if (next.id !== null && (!target || target.builtin)) return;
    if (target && baseReplaced(next, target)) {
      toast.error(t3("kanbanPipelines.proposal.baseReplaced.step"));
      return;
    }
    const id = target ? target.id : NEW_TEMPLATE_ID;
    void (async () => {
      if (dirty && !await confirmAction3({
        title: t3("kanbanPipelines.proposal.replaceTitle"),
        description: t3("kanbanPipelines.proposal.replaceDescription"),
        confirmLabel: t3("kanbanPipelines.proposal.replaceConfirm"),
        destructive: true
      })) return;
      setDraft({
        id,
        body: next.body,
        ...target && next.version !== null ? { baseVersion: next.version } : {},
        ...target && next.baseCreatedAt != null ? { baseCreatedAt: next.baseCreatedAt } : {}
      });
      setNote(NO_NOTE2);
      setSelectedId(id);
    })();
  }, [loading, canEdit, templates, handoffs, dirty]);
  const [pendingType, setPendingType] = useState2(() => newStepTypePending());
  useEffect3(() => subscribeNewStepType(() => setPendingType(newStepTypePending())), []);
  const answered = useRef2(null);
  useEffect3(() => {
    if (loading || !canEdit || !pendingType || answered.current === pendingType) return;
    answered.current = pendingType;
    setDraft({ id: NEW_TEMPLATE_ID, body: newTemplateDraft(t3("kanbanPipelines.library.newName")) });
    setNote(NO_NOTE2);
    setSelectedId(NEW_TEMPLATE_ID);
  }, [loading, canEdit, pendingType]);
  const cancelNewType = () => {
    setDraft(null);
    setNote(NO_NOTE2);
    finishNewStepType(null);
  };
  const select = async (id) => {
    if (id === selectedId) return;
    if (!await leave()) return;
    if (draft && draft.id !== id) setDraft(null);
    setNote(NO_NOTE2);
    setSelectedId(id);
  };
  const create = async () => {
    if (!await leave()) return;
    setDraft({ id: NEW_TEMPLATE_ID, body: newTemplateDraft(t3("kanbanPipelines.library.newName")) });
    setNote(NO_NOTE2);
    setSelectedId(NEW_TEMPLATE_ID);
  };
  const change = (next) => {
    if (readOnly || saving) return;
    const id = isNew ? NEW_TEMPLATE_ID : selected.id;
    setDraft((current) => {
      const kept = current?.id === id ? current : null;
      return {
        id,
        body: next,
        ...kept?.baseVersion !== void 0 ? { baseVersion: kept.baseVersion } : {},
        ...kept?.baseCreatedAt !== void 0 ? { baseCreatedAt: kept.baseCreatedAt } : {}
      };
    });
  };
  const save = async () => {
    if (!body || readOnly || saving) return;
    setSaving(true);
    try {
      const own = draft?.id === selected?.id ? draft : null;
      const from = own?.baseVersion !== void 0 ? { ...selected, version: own.baseVersion } : selected;
      const written = isNew ? await createStepTemplate(templateBody(body)) : await updateStepTemplate(from, templateBody(body), own?.baseCreatedAt);
      if (!written.ok) {
        setNote({ error: written.error, conflict: written.conflict, issues: written.issues });
        return;
      }
      setNote(NO_NOTE2);
      setDraft(null);
      setTemplates((all) => [...all.filter((tpl) => tpl.id !== written.value.id), written.value]);
      setSelectedId(written.value.id);
      if (isNew && newStepTypePending()) finishNewStepType(written.value);
    } finally {
      setSaving(false);
    }
  };
  const duplicate = async () => {
    if (!selected || !canEdit || saving || !await leave()) return;
    setSaving(true);
    try {
      const copy = await duplicateStepTemplate(selected.id);
      if (!copy.ok) {
        setNote({ error: copy.error, conflict: false, issues: [] });
        return;
      }
      setNote(NO_NOTE2);
      setDraft(null);
      setTemplates((all) => [...all, copy.value]);
      setSelectedId(copy.value.id);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (isNew) {
      setDraft(null);
      setSelectedId(null);
      setNote(NO_NOTE2);
      return;
    }
    if (!selected || readOnly || saving) return;
    const yes = await confirmAction3({
      title: t3("kanbanPipelines.library.deleteTitle", { name: selected.name }),
      description: t3("kanbanPipelines.library.deleteDescription"),
      confirmLabel: t3("kanbanPipelines.edit.delete"),
      destructive: true
    });
    if (!yes) return;
    setSaving(true);
    try {
      const gone = await deleteStepTemplate(selected.id);
      if (!gone.ok) {
        setNote({ error: gone.error, conflict: false, issues: [] });
        return;
      }
      setNote(NO_NOTE2);
      setDraft(null);
      setTemplates((all) => all.filter((tpl) => tpl.id !== selected.id));
      setSelectedId(null);
    } finally {
      setSaving(false);
    }
  };
  const reloadAfterConflict = async () => {
    setDraft(null);
    setNote(NO_NOTE2);
    await reload();
  };
  const placed = templateIssues(note.issues);
  const nameIssues = placed.header.filter((i) => i.path[0] === "name");
  const shownTemplate = body ?? null;
  return (
    // The container `pane-wide:` measures.
    /* @__PURE__ */ createElement2("div", { className: "flex min-h-0 flex-1 flex-col [container-type:inline-size]" }, /* @__PURE__ */ createElement2("div", { "data-step-library": true, className: "timon-island-backdrop flex min-h-0 flex-1 flex-col gap-[var(--timon-island-gap)] overflow-y-auto rounded-[var(--timon-island-radius)] p-1 pane-wide:flex-row pane-wide:overflow-hidden pane-wide:p-[var(--timon-island-gap)]" }, /* @__PURE__ */ createElement2(
      LibraryList,
      {
        templates,
        selectedId: isNew ? NEW_TEMPLATE_ID : selected?.id ?? null,
        dirtyNew: draft?.id === NEW_TEMPLATE_ID,
        current: isNew ? shownTemplate?.name ?? "" : selected ? nameOf(selected) : t3("kanbanPipelines.library.label"),
        shown: shownTemplate,
        dirty,
        canEdit,
        onSelect: (id) => void select(id),
        onCreate: () => void create()
      }
    ), /* @__PURE__ */ createElement2("div", { "data-template-workspace": true, className: "flex min-w-0 flex-none flex-col gap-[var(--timon-island-gap)] pane-wide:min-h-0 pane-wide:flex-1" }, shownTemplate && !error && /* @__PURE__ */ createElement2("div", { "data-template-header": true, className: "timon-island flex flex-none flex-col gap-2 px-3 py-3 pane-wide:px-4" }, /* @__PURE__ */ createElement2("header", { className: "flex flex-wrap items-center gap-3 pane-wide:flex-nowrap" }, /* @__PURE__ */ createElement2("span", { className: "flex min-w-0 flex-auto flex-wrap items-center gap-2 pane-wide:flex-1 pane-wide:flex-nowrap" }, /* @__PURE__ */ createElement2("span", { className: "hidden pane-wide:contents" }, /* @__PURE__ */ createElement2(TemplateTile, { tpl: shownTemplate })), readOnly ? /* @__PURE__ */ createElement2("h2", { className: "sr-only m-0 min-w-0 text-[16px] font-semibold pane-wide:not-sr-only pane-wide:truncate" }, selected ? nameOf(selected) : shownTemplate.name) : /* @__PURE__ */ createElement2(
      Input,
      {
        "data-template-name": true,
        "aria-label": t3("kanbanPipelines.library.name"),
        value: shownTemplate.name,
        maxLength: 120,
        disabled: saving,
        onChange: (e) => change({ ...shownTemplate, name: e.target.value }),
        className: cn("h-8 w-full min-w-0 max-w-full text-[15px] font-semibold pane-wide:w-64", nameIssues.length && "ring-1 ring-destructive")
      }
    ), !isNew && selected && /* @__PURE__ */ createElement2(Chip, null, t3(selected.builtin ? "kanbanPipelines.badge.builtin" : "kanbanPipelines.badge.mine")), readOnly && /* @__PURE__ */ createElement2(Chip, null, t3("kanbanPipelines.readOnly")), dirty && /* @__PURE__ */ createElement2(Chip, { tone: "accent" }, t3(isNew ? "kanbanPipelines.edit.notSavedYet" : "kanbanPipelines.edit.unsaved"))), /* @__PURE__ */ createElement2("span", { className: "flex flex-wrap items-center gap-1.5 pane-wide:flex-none" }, isNew && pendingType && /* @__PURE__ */ createElement2(Button, { type: "button", size: "sm", variant: "ghost", "data-template-cancel-new-type": true, disabled: saving, onClick: cancelNewType }, t3("kanbanPipelines.library.cancelNewType")), canEdit && !isNew && selected && /* @__PURE__ */ createElement2(
      Button,
      {
        type: "button",
        size: "sm",
        variant: selected.builtin ? "default" : "ghost",
        "data-template-duplicate": true,
        disabled: saving,
        onClick: () => void duplicate()
      },
      /* @__PURE__ */ createElement2(Copy, { "aria-hidden": true }),
      t3(selected.builtin ? "kanbanPipelines.edit.duplicateToEdit" : "kanbanPipelines.edit.duplicate")
    ), !readOnly && !(isNew && pendingType) && /* @__PURE__ */ createElement2(
      Button,
      {
        type: "button",
        size: "sm",
        variant: "ghost",
        "data-template-delete": true,
        disabled: saving,
        onClick: () => void remove(),
        className: "text-destructive hover:bg-destructive/10 hover:text-destructive"
      },
      /* @__PURE__ */ createElement2(Trash2, { "aria-hidden": true }),
      t3("kanbanPipelines.edit.delete")
    ), !readOnly && dirty && !isNew && /* @__PURE__ */ createElement2(
      Button,
      {
        type: "button",
        size: "sm",
        variant: "ghost",
        "data-template-discard": true,
        disabled: saving,
        onClick: () => {
          setDraft(null);
          setNote(NO_NOTE2);
        }
      },
      t3("kanbanPipelines.edit.discard")
    ), !readOnly && /* @__PURE__ */ createElement2(Button, { type: "button", size: "sm", "data-template-save": true, disabled: !dirty || saving || note.conflict, onClick: () => void save() }, t3(saving ? "kanbanPipelines.edit.saving" : "kanbanPipelines.edit.save")))), /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12px] text-muted-foreground" }, selected?.builtin ? t3("kanbanPipelines.library.builtinNote") : isNew ? t3("kanbanPipelines.library.newNote") : t3("kanbanPipelines.library.versionNote", { version: selected?.version ?? 1 })), !canEdit && /* @__PURE__ */ createElement2("p", { className: "m-0 rounded-lg bg-muted/60 px-3 py-2 text-[12.5px] text-muted-foreground" }, t3("kanbanPipelines.edit.noRight")), note.conflict ? /* @__PURE__ */ createElement2("div", { role: "alert", className: "flex flex-wrap items-center gap-2 rounded-lg bg-warning/10 px-3 py-2 text-[12.5px] text-warning" }, /* @__PURE__ */ createElement2("span", { "data-template-conflict": true, className: "min-w-0 flex-1" }, t3("kanbanPipelines.library.conflict")), /* @__PURE__ */ createElement2(Button, { type: "button", size: "sm", variant: "ghost", "data-template-reload": true, onClick: () => void reloadAfterConflict() }, t3("kanbanPipelines.edit.reload"))) : note.issues.length > 0 ? /* @__PURE__ */ createElement2("p", { role: "alert", "data-template-refused": true, className: "m-0 rounded-lg bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive" }, t3("kanbanPipelines.library.refused", { count: note.issues.length })) : note.error && /* @__PURE__ */ createElement2("p", { role: "alert", "data-template-error": true, className: "m-0 rounded-lg bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive" }, note.error), isNew && pendingType && /* @__PURE__ */ createElement2("p", { "data-template-new-type": true, className: "m-0 rounded-lg bg-muted/60 px-3 py-2 text-[12.5px] text-muted-foreground" }, t3("kanbanPipelines.library.newTypeNote")), /* @__PURE__ */ createElement2(IssueLines, { issues: placed.header })), /* @__PURE__ */ createElement2("section", { "aria-label": t3("kanbanPipelines.library.editor"), className: "timon-island flex min-w-0 flex-none flex-col overflow-y-auto pane-wide:min-h-0 pane-wide:flex-1" }, error ? /* @__PURE__ */ createElement2("p", { role: "alert", className: "m-auto p-6 text-[13px] text-destructive" }, error) : !shownTemplate ? /* @__PURE__ */ createElement2("p", { className: "m-auto p-6 text-[13px] text-muted-foreground" }, t3(loading ? "kanbanPipelines.library.loading" : "kanbanPipelines.library.empty")) : /* @__PURE__ */ createElement2("div", { "data-template-editor": isNew ? NEW_TEMPLATE_ID : selected?.id, className: "mx-auto flex w-full max-w-xl flex-col gap-4 p-3 pane-wide:p-5" }, readOnly ? /* @__PURE__ */ createElement2("p", { className: "m-0 text-[12.5px]" }, selected ? descriptionOf(selected) : shownTemplate.description) : /* @__PURE__ */ createElement2(Labelled, { label: t3("kanbanPipelines.library.description") }, /* @__PURE__ */ createElement2(
      Textarea,
      {
        "data-template-description": true,
        rows: 2,
        maxLength: 500,
        value: shownTemplate.description,
        disabled: saving,
        placeholder: t3("kanbanPipelines.library.descriptionHint"),
        onChange: (e) => change({ ...shownTemplate, description: e.target.value }),
        className: "text-[12.5px] md:text-[12.5px]"
      }
    )), !readOnly && /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1 text-[12px]" }, /* @__PURE__ */ createElement2("span", { className: "font-medium" }, t3("kanbanPipelines.library.icon")), /* @__PURE__ */ createElement2(IconPicker, { tpl: shownTemplate, disabled: saving, onChange: (icon) => {
      const { icon: _old, ...rest } = shownTemplate;
      change(icon ? { ...rest, icon } : rest);
    } })), /* @__PURE__ */ createElement2(TemplateFields, { draft: shownTemplate, readOnly, saving, issues: placed.step, onChange: change }))))))
  );
}

// src/workflow-return-link.tsx
import { createElement as createElement3, useEffect as useEffect4, useState as useState3 } from "react";
import { Link } from "@timon/system";
import { t as t4 } from "@timon/ui";

// src/workflow-return.ts
function workflowReturnOf(search) {
  const raw = new URLSearchParams(search).get("return");
  if (!raw || !raw.startsWith("/workflows/") || raw.includes("//") || raw.includes("\\")) return null;
  return raw;
}

// src/workflow-return-link.tsx
function WorkflowReturnLink() {
  const [href, setHref] = useState3(null);
  useEffect4(() => {
    setHref(workflowReturnOf(window.location.search));
  }, []);
  if (!href) return null;
  return /* @__PURE__ */ createElement3(Link, { href, "data-workflow-return": "", className: "inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 text-[12.5px] font-medium text-primary transition-colors hover:bg-primary/15" }, /* @__PURE__ */ createElement3(Workflow, { className: "size-3.5", "aria-hidden": true }), t4("workflows.pipelineBlock.backToWorkflow"));
}

// src/pipelines-page.tsx
function readPipelinesTab(search) {
  return new URLSearchParams(search).get("tab") === "steps" ? "steps" : "pipelines";
}
function KanbanPipelinesPage() {
  const [tab, setTab] = useState4(() => readPipelinesTab(typeof window === "undefined" ? "" : window.location.search));
  const open = useCallback3((next) => {
    if (next === "pipelines" && newStepTypePending()) finishNewStepType(null);
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "steps") url.searchParams.set("tab", "steps");
    else url.searchParams.delete("tab");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  useEffect5(() => subscribeNewStepType(() => {
    if (newStepTypePending()) open("steps");
    else if (hasNewStepTypeOutcome()) open("pipelines");
  }), [open]);
  const tabButton = (id, label) => /* @__PURE__ */ createElement4(
    "button",
    {
      type: "button",
      role: "tab",
      id: `kanban-pipelines-tab-${id}`,
      "aria-selected": tab === id,
      "aria-controls": `kanban-pipelines-panel-${id}`,
      "data-pipelines-tab": id,
      "data-leaves-steps": tab === "steps" && id !== "steps" ? "" : void 0,
      onClick: () => open(id),
      className: cn2(
        "rounded-md px-3 py-1 text-[13px] font-medium transition-colors",
        tab === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
      )
    },
    label
  );
  return (
    // The page can be a narrow island in a wide window: its margins follow its own width.
    /* @__PURE__ */ createElement4("div", { className: "h-full min-h-0 [container-type:inline-size]" }, /* @__PURE__ */ createElement4("div", { className: "relative z-[1] flex h-full min-h-0 flex-col px-2 pb-2 pt-3 pane-wide:px-6 pane-wide:pb-4" }, /* @__PURE__ */ createElement4("header", { className: "flex flex-wrap items-center gap-3 pb-3" }, /* @__PURE__ */ createElement4(
      Link2,
      {
        href: "/kanban",
        "aria-label": t5("kanbanPipelines.backToKanban"),
        className: "grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      },
      /* @__PURE__ */ createElement4(ArrowLeft, { className: "size-4", "aria-hidden": true })
    ), /* @__PURE__ */ createElement4("h1", { className: "m-0 text-[22px] font-semibold -tracking-[0.01em]" }, t5("kanbanPipelines.title")), /* @__PURE__ */ createElement4("span", { className: "text-[13px] text-muted-foreground" }, t5("kanbanPipelines.subtitle")), /* @__PURE__ */ createElement4(WorkflowReturnLink, null), /* @__PURE__ */ createElement4("div", { role: "tablist", "aria-label": t5("kanbanPipelines.tabs.label"), className: "ml-auto flex items-center gap-1 rounded-lg bg-muted/60 p-1" }, tabButton("pipelines", t5("kanbanPipelines.tabs.pipelines")), tabButton("steps", t5("kanbanPipelines.tabs.steps")))), /* @__PURE__ */ createElement4("p", { "data-pipelines-tab-hint": tab, className: "m-0 pb-3 text-[12.5px] text-muted-foreground" }, t5(tab === "steps" ? "kanbanPipelines.tabs.stepsHint" : "kanbanPipelines.tabs.pipelinesHint")), /* @__PURE__ */ createElement4("div", { role: "tabpanel", id: `kanban-pipelines-panel-${tab}`, "aria-labelledby": `kanban-pipelines-tab-${tab}`, className: "flex min-h-0 flex-1 flex-col" }, tab === "steps" ? /* @__PURE__ */ createElement4(StepLibrary, null) : /* @__PURE__ */ createElement4(PipelineEditorHost, null))))
  );
}
export {
  KanbanPipelinesPage,
  readPipelinesTab
};
