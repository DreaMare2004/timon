import {
  pipelineName,
  stepTitle
} from "/api/ui/plugin-bundles/kanban/client-chunk-CBQQWC4J.js";
import {
  Scope
} from "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";
import {
  ChevronDown
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/project-default-pipeline-setting.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import {
  blocCrew,
  crewFaces,
  CrewStack,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  planPipelineOptions,
  projectDefaultRefusalText,
  responseErrorMessage,
  useAgentIdentities,
  useCan
} from "@timon/system";
import {
  apiErrorMessage,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  t,
  useProjectSettings
} from "@timon/ui";
function defaultRefusalText(refusal) {
  const { key, vars } = projectDefaultRefusalText(refusal);
  return t(key, vars);
}
function storedDefault(read) {
  return read?.pipeline ?? read?.refusal?.pipeline ?? null;
}
function stepsLine(pipeline) {
  return pipeline.steps.map(stepTitle).join(" → ");
}
async function readList(project) {
  try {
    const res = await fetch(`/api/ui/kanban/pipelines?project=${encodeURIComponent(project)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const body = await res.json();
    return { pipelines: Array.isArray(body.pipelines) ? body.pipelines : [], projectDefault: body.project_default ?? null };
  } catch {
    return null;
  }
}
var defaultListeners = /* @__PURE__ */ new Set();
function onProjectDefaultChanged(listener) {
  defaultListeners.add(listener);
  return () => {
    defaultListeners.delete(listener);
  };
}
async function writeDefault(project, pipeline) {
  try {
    const res = await fetch(`/api/ui/projects/${encodeURIComponent(project)}/meta`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ default_pipeline: pipeline })
    });
    return res.ok ? null : await responseErrorMessage(res);
  } catch {
    return apiErrorMessage(null);
  }
}
function ProjectDefaultPipelineSetting() {
  const settings = useProjectSettings();
  const project = settings?.project ?? null;
  const canWrite = useCan("projects:manage") === true;
  const { identityOf } = useAgentIdentities();
  const [read, setRead] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const reload = useCallback(async () => {
    if (!project) return;
    setRead(await readList(project));
  }, [project]);
  useEffect(() => {
    void reload();
  }, [reload]);
  if (!project || !read) return null;
  const options = planPipelineOptions(read.pipelines);
  const id = storedDefault(read.projectDefault);
  const current = id ? read.pipelines.find((p) => p.id === id) ?? null : null;
  const refusal = read.projectDefault?.refusal ?? null;
  const option = id ? options.find((o) => o.id === id) ?? null : null;
  const crew = current?.crew && option ? crewFaces(blocCrew(option.id, option, { pilot: "", pipelines: { [option.id]: current.crew } }), identityOf, () => null, () => false) : [];
  const name = current ? pipelineName(current) : id;
  const pick = async (next) => {
    const value = next === "" ? null : next;
    if (value === id || saving) return;
    setSaving(true);
    try {
      const failed = await writeDefault(project, value);
      setError(failed);
      if (!failed) {
        for (const listener of defaultListeners) listener(project);
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement("div", { "data-project-default-pipeline": project, className: "flex min-w-0 flex-col gap-1 rounded-md px-2.5 py-2" }, /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-center gap-2" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "text-[12.5px] font-medium text-foreground" }, t("kanbanPipelines.projectDefault.rowTitle")), /* @__PURE__ */ createElement("div", { "data-project-default-name": id ?? "", className: "truncate text-[11px] text-muted-foreground" }, name ?? t("kanbanPipelines.projectDefault.none"), current && current.steps.length > 0 && /* @__PURE__ */ createElement("span", null, " · ", stepsLine(current)))), crew.length > 0 && /* @__PURE__ */ createElement(CrewStack, { bloc: name ?? "", faces: crew }), /* @__PURE__ */ createElement(DropdownMenu, { modal: false }, /* @__PURE__ */ createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement(
    Button,
    {
      type: "button",
      variant: "outline",
      size: "sm",
      "data-project-default-open": true,
      disabled: saving,
      className: "shrink-0",
      "aria-label": t("kanbanPipelines.projectDefault.change")
    },
    t("kanbanPipelines.projectDefault.choose"),
    /* @__PURE__ */ createElement(ChevronDown, { "aria-hidden": true })
  )), /* @__PURE__ */ createElement(DropdownMenuContent, { align: "end", className: "w-80 max-w-[90vw]" }, /* @__PURE__ */ createElement(DropdownMenuLabel, null, t("kanbanPipelines.projectDefault.menuLabel")), /* @__PURE__ */ createElement(DropdownMenuRadioGroup, { value: id ?? "", onValueChange: (v) => void pick(v) }, options.map((o) => /* @__PURE__ */ createElement(
    DropdownMenuRadioItem,
    {
      key: o.id,
      value: o.id,
      "data-project-default-choice": o.id,
      disabled: !canWrite || !!o.unavailable || o.id === "code-group"
    },
    /* @__PURE__ */ createElement("span", { className: "flex min-w-0 flex-col" }, /* @__PURE__ */ createElement("span", { className: "truncate" }, pipelineName(o)), (o.unavailable || o.id === "code-group") && /* @__PURE__ */ createElement("span", { className: "text-[11px] text-muted-foreground" }, o.unavailable ? defaultRefusalText({ pipeline: o.id, reason: "unavailable", unavailable: o.unavailable }) : t("kanbanPipelines.projectDefault.grouped")))
  )), /* @__PURE__ */ createElement(DropdownMenuRadioItem, { value: "", "data-project-default-choice": "", disabled: !canWrite }, t("kanbanPipelines.projectDefault.clear"))), /* @__PURE__ */ createElement(DropdownMenuItem, { asChild: true }, /* @__PURE__ */ createElement("a", { href: `/kanban/pipelines?project=${encodeURIComponent(project)}`, "data-project-default-page": true }, t("kanbanPipelines.adjust.openPage")))))), /* @__PURE__ */ createElement("p", { className: "m-0 text-[11px] text-muted-foreground" }, t("kanbanPipelines.projectDefault.hint")), refusal && /* @__PURE__ */ createElement("p", { role: "status", "data-project-default-refused": refusal.reason, className: "m-0 text-[11px] text-warning" }, t("kanbanPipelines.projectDefault.refused", { reason: defaultRefusalText(refusal) })), !canWrite && /* @__PURE__ */ createElement("p", { className: "m-0 text-[11px] text-muted-foreground" }, t("kanbanPipelines.projectDefault.noRight")), error && /* @__PURE__ */ createElement("p", { role: "alert", "data-project-default-error": true, className: "m-0 text-[11px] text-destructive" }, error)));
}

export {
  storedDefault,
  stepsLine,
  readList,
  onProjectDefaultChanged,
  ProjectDefaultPipelineSetting
};
