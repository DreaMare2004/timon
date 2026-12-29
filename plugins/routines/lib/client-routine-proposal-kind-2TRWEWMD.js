import {
  scheduleText
} from "/api/ui/plugin-bundles/routines/client-chunk-5GENVXWJ.js";
import "/api/ui/plugin-bundles/routines/client-chunk-C2QQRYXR.js";

// ../triggers/src/routine-proposal-kind.tsx
import { createElement } from "react";
import { dateTimeFormat, scopedToPackage, useAgentLabels } from "@timon/system";
import { formatList, t } from "@timon/ui";
var text = (value) => typeof value === "string" && value ? value : null;
var names = (value) => Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
function parseRoutineProposal(payload) {
  if (typeof payload !== "object" || payload === null) return null;
  const p = payload;
  const [name, agent, prompt, cron] = [text(p.name), text(p.agent), text(p.prompt), text(p.cron)];
  if (!name || !agent || !prompt || !cron) return null;
  return {
    name,
    agent,
    prompt,
    cron,
    taskType: text(p.taskType) ?? "chore",
    timeZone: text(p.timeZone),
    project: text(p.project),
    strictAgent: p.strictAgent === true,
    skills: names(p.skills),
    mcpServers: names(p.mcpServers),
    tools: names(p.tools)
  };
}
function whenText(routine) {
  const when = scheduleText(routine.cron);
  const here = dateTimeFormat({}).resolvedOptions().timeZone;
  return routine.timeZone && routine.timeZone !== here ? t("routineProposal.inZone", { when, zone: routine.timeZone }) : when;
}
function details(routine) {
  return [
    ...routine.project ? [t("routineProposal.project", { project: routine.project })] : [],
    ...routine.taskType !== "chore" ? [t("routineProposal.taskType", { type: routine.taskType })] : [],
    ...routine.tools.length ? [t("routineProposal.tools", { names: formatList(routine.tools) })] : [],
    ...routine.skills.length ? [t("routineProposal.skills", { names: formatList(routine.skills) })] : [],
    ...routine.mcpServers.length ? [t("routineProposal.mcpServers", { names: formatList(routine.mcpServers) })] : [],
    ...routine.strictAgent ? [t("routineProposal.strictAgent")] : []
  ];
}
function RoutinePreview({ payload }) {
  const labelOf = useAgentLabels();
  const routine = parseRoutineProposal(payload);
  if (!routine) return /* @__PURE__ */ createElement("p", { className: "text-[12.5px] text-muted-foreground" }, t("layoutProposal.unknownKind"));
  const lines = details(routine);
  return /* @__PURE__ */ createElement("div", { className: "flex min-w-0 flex-col gap-2 text-[13px]", "data-routine-proposal": true }, /* @__PURE__ */ createElement("div", { className: "flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]" }, /* @__PURE__ */ createElement("span", { className: "font-medium" }, routine.name), /* @__PURE__ */ createElement("span", { className: "tabular-nums" }, whenText(routine)), /* @__PURE__ */ createElement("span", { className: "text-muted-foreground" }, t("routineProposal.agent", { agent: labelOf(routine.agent) }))), /* @__PURE__ */ createElement("p", { className: "max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/50 px-2.5 py-2 text-[12.5px] [overflow-wrap:anywhere]" }, routine.prompt), lines.length > 0 && /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-0.5 text-[12px] text-muted-foreground [overflow-wrap:anywhere]" }, lines.map((line) => /* @__PURE__ */ createElement("li", { key: line }, line))));
}
async function applyRoutine() {
  return { ok: true, missing: [] };
}
function routineProposalRenderer(plugin) {
  return {
    Preview: scopedToPackage(plugin, RoutinePreview),
    replacementKey: (payload) => payload && typeof payload === "object" && "routineId" in payload ? text(payload.routineId) : null,
    apply: applyRoutine,
    applyLabel: "routineProposal.turnOn",
    labels: {
      badge: "routineProposal.badge",
      title: "routineProposal.title",
      titleFrom: "routineProposal.title",
      applied: "routineProposal.applied",
      stateApplied: "routineProposal.stateApplied",
      dismiss: "routineProposal.notNow",
      stale: "routineProposal.stale",
      forbidden: "routineProposal.forbidden",
      policyRefused: "routineProposal.policyRefused"
    }
  };
}
export {
  parseRoutineProposal,
  routineProposalRenderer
};
