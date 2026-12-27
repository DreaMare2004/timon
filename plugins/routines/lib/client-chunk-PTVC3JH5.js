// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
import { forwardRef as forwardRef2, createElement as createElement2 } from "react";

// ../../app/node_modules/lucide-react/dist/esm/shared/src/utils.js
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
import { forwardRef, createElement } from "react";

// ../../app/node_modules/lucide-react/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
var Icon = forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
var createLucideIcon = (iconName, iconNode) => {
  const Component = forwardRef2(
    ({ className, ...props }, ref) => createElement2(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};

// ../../app/node_modules/lucide-react/dist/esm/icons/calendar-clock.js
var CalendarClock = createLucideIcon("CalendarClock", [
  ["path", { d: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5", key: "1osxxc" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M3 10h5", key: "r794hk" }],
  ["path", { d: "M17.5 17.5 16 16.3V14", key: "akvzfd" }],
  ["circle", { cx: "16", cy: "16", r: "6", key: "qoo3c4" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-down.js
var ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/clock.js
var Clock = createLucideIcon("Clock", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["polyline", { points: "12 6 12 12 16 14", key: "68esgv" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/list.js
var List = createLucideIcon("List", [
  ["path", { d: "M3 12h.01", key: "nlz23k" }],
  ["path", { d: "M3 18h.01", key: "1tta3j" }],
  ["path", { d: "M3 6h.01", key: "1rqtza" }],
  ["path", { d: "M8 12h13", key: "1za7za" }],
  ["path", { d: "M8 18h13", key: "1lx6n3" }],
  ["path", { d: "M8 6h13", key: "ik3vkj" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/search.js
var Search = createLucideIcon("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/webhook.js
var Webhook = createLucideIcon("Webhook", [
  [
    "path",
    {
      d: "M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2",
      key: "q3hayz"
    }
  ],
  ["path", { d: "m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06", key: "1go1hn" }],
  ["path", { d: "m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8", key: "qlwsc0" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/zap.js
var Zap = createLucideIcon("Zap", [
  [
    "path",
    {
      d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
      key: "1xq2db"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-left.js
var ArrowLeft = createLucideIcon("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/bell.js
var Bell = createLucideIcon("Bell", [
  ["path", { d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", key: "1qo2s2" }],
  ["path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0", key: "qgo35s" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/bot.js
var Bot = createLucideIcon("Bot", [
  ["path", { d: "M12 8V4H8", key: "hb8ula" }],
  ["rect", { width: "16", height: "12", x: "4", y: "8", rx: "2", key: "enze0r" }],
  ["path", { d: "M2 14h2", key: "vft8re" }],
  ["path", { d: "M20 14h2", key: "4cs60a" }],
  ["path", { d: "M15 13v2", key: "1xurst" }],
  ["path", { d: "M9 13v2", key: "rq6x2g" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-alert.js
var CircleAlert = createLucideIcon("CircleAlert", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "12", key: "1pkeuh" }],
  ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16", key: "4dfq90" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/history.js
var History = createLucideIcon("History", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
  ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
  ["path", { d: "M12 7v5l4 2", key: "1fdv2h" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/key-round.js
var KeyRound = createLucideIcon("KeyRound", [
  [
    "path",
    {
      d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",
      key: "1s6t7t"
    }
  ],
  ["circle", { cx: "16.5", cy: "7.5", r: ".5", fill: "currentColor", key: "w0ekpg" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/layers.js
var Layers = createLucideIcon("Layers", [
  [
    "path",
    {
      d: "m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z",
      key: "8b97xw"
    }
  ],
  ["path", { d: "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65", key: "dd6zsq" }],
  ["path", { d: "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65", key: "ep9fru" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/lightbulb.js
var Lightbulb = createLucideIcon("Lightbulb", [
  [
    "path",
    {
      d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
      key: "1gvzjb"
    }
  ],
  ["path", { d: "M9 18h6", key: "x1upvd" }],
  ["path", { d: "M10 22h4", key: "ceow96" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/pencil.js
var Pencil = createLucideIcon("Pencil", [
  [
    "path",
    {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      key: "1a8usu"
    }
  ],
  ["path", { d: "m15 5 4 4", key: "1mk7zo" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/play.js
var Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/send.js
var Send = createLucideIcon("Send", [
  [
    "path",
    {
      d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
      key: "1ffxy3"
    }
  ],
  ["path", { d: "m21.854 2.147-10.94 10.939", key: "12cjpa" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/terminal.js
var Terminal = createLucideIcon("Terminal", [
  ["polyline", { points: "4 17 10 11 4 5", key: "akl6gq" }],
  ["line", { x1: "12", x2: "20", y1: "19", y2: "19", key: "q2wloq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/workflow.js
var Workflow = createLucideIcon("Workflow", [
  ["rect", { width: "8", height: "8", x: "3", y: "3", rx: "2", key: "by2w9f" }],
  ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4", key: "xkn7yn" }],
  ["rect", { width: "8", height: "8", x: "13", y: "13", rx: "2", key: "1cgmvn" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// ../triggers/src/model.ts
var TRIGGERS_MODULE = "@timon/triggers";
var ROUTINES_MODULE = "@timon/routines";
var TRIGGERS_ROUTE = "/triggers";
var LEGACY_ROUTINES_ROUTE = "/routines";
function sourceHref(source) {
  return `${TRIGGERS_ROUTE}?filter=${source}`;
}
var AUTH_SCHEMES = ["github", "gitlab", "standard", "generic", "none"];
var EVENT_KINDS = ["task_done", "task_blocked", "mission_complete", "agent_message", "notification", "todo_done", "todo_resolved"];
function isEventKind(event) {
  return EVENT_KINDS.some((kind) => kind === event);
}
var TASK_TYPES = ["code", "review", "merge", "research", "doc", "chore"];
var TYPED_ROLES = /* @__PURE__ */ new Set(["coder", "reviewer", "merger", "research", "researcher", "ops"]);
function strictTypeMatters(role) {
  if (role === void 0) return true;
  return role !== null && TYPED_ROLES.has(role.toLowerCase());
}
var URGENCIES = ["critical", "bug", "minor", "idea"];
var ACTION_TYPES = ["todo", "task", "notify", "workflow", "webhook", "script"];
var FILTER_OPS = ["equals", "not_equals", "contains", "in", "regex", "exists", "missing"];
var SLUG_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;
var PATH_RE = /^[A-Za-z0-9_][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*$/;
var MAX_ACTIONS = 5;
var SECRET_NAME_RE = /^[A-Z][A-Z0-9_]*$/;
var SCRIPT_MAX_TIMEOUT_S = 3600;
function needsScriptApproval(trigger) {
  return trigger.script_approval === "unapproved" || trigger.script_approval === "changed";
}
function isScriptRun(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) && value.type === "script";
}
function hookUrl(trigger, origin) {
  return trigger.url ? new URL(trigger.url, origin).href : null;
}
function emptyAction(type, agent = "") {
  return {
    type,
    text: "",
    notes: "",
    project: "",
    urgency: "",
    agent,
    prompt: "",
    title: "",
    taskType: "chore",
    priority: "",
    silentReturn: false,
    strictAgent: false,
    notifyTitle: "",
    body: "",
    level: "report",
    urgent: false,
    workflow: "",
    node: "",
    url: "",
    command: "",
    scriptArgs: "",
    cwd: "",
    scriptEnv: "",
    timeoutS: "",
    allowOverlap: false,
    notifyOnFailure: true
  };
}
function emptyCondition() {
  return { op: "equals", path: "", value: "", caseInsensitive: false };
}
function isLeaf(filter) {
  return "op" in filter;
}
function leafToCondition(leaf) {
  switch (leaf.op) {
    case "exists":
    case "missing":
      return { op: leaf.op, path: leaf.path, value: "", caseInsensitive: false };
    case "in":
      return { op: "in", path: leaf.path, value: leaf.values.map((v) => String(v)).join(", "), caseInsensitive: false };
    case "regex":
      return { op: "regex", path: leaf.path, value: leaf.pattern, caseInsensitive: leaf.flags === "i" };
    default:
      return { op: leaf.op, path: leaf.path, value: leaf.value === null ? "" : String(leaf.value), caseInsensitive: false };
  }
}
function sameJson(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  const ra = a;
  const rb = b;
  return ka.every((key) => Object.hasOwn(rb, key) && sameJson(ra[key], rb[key]));
}
function filterToDraft(filter) {
  const base = { mode: "none", combine: "all", conditions: [emptyCondition()], json: "" };
  if (!filter) return base;
  const json = JSON.stringify(filter, null, 2);
  let simple = null;
  if (isLeaf(filter)) simple = { ...base, mode: "simple", conditions: [leafToCondition(filter)], json };
  else if ("all" in filter || "any" in filter) {
    const children = "all" in filter ? filter.all : filter.any;
    if (children.every(isLeaf)) {
      simple = { mode: "simple", combine: "all" in filter ? "all" : "any", conditions: children.map(leafToCondition), json };
    }
  }
  if (simple && sameJson(draftFilter(simple), filter)) return simple;
  return { ...base, mode: "json", json };
}
function actionToDraft(action) {
  const draft = emptyAction(action.type);
  switch (action.type) {
    case "todo":
      return { ...draft, text: action.text, notes: action.notes ?? "", project: action.project ?? "", urgency: action.urgency ?? "" };
    case "task":
      return {
        ...draft,
        agent: action.agent,
        prompt: action.prompt,
        title: action.title ?? "",
        taskType: action.task_type ?? "chore",
        project: action.project ?? "",
        priority: action.priority === void 0 ? "" : String(action.priority),
        raw: action.raw,
        silentReturn: action.silent_return ?? false,
        strictAgent: action.strict_agent ?? false
      };
    case "notify":
      return { ...draft, notifyTitle: action.title, body: action.body ?? "", level: action.level ?? "report", urgent: action.urgent ?? false };
    case "workflow":
      return { ...draft, workflow: action.workflow, node: action.node };
    case "webhook":
      return { ...draft, url: action.url };
    case "script":
      return {
        ...draft,
        command: action.command,
        scriptArgs: (action.args ?? []).join("\n"),
        cwd: action.cwd,
        scriptEnv: (action.env ?? []).join(", "),
        timeoutS: action.timeout_s === void 0 ? "" : String(action.timeout_s),
        allowOverlap: action.overlap === "allow",
        notifyOnFailure: action.notify_on_failure !== false
      };
  }
}
function draftFromTrigger(trigger, source, defaultAgent = "") {
  const config = trigger?.config ?? {};
  const actions = trigger?.actions?.length ? trigger.actions.map(actionToDraft) : [emptyAction(source === "schedule" ? "task" : "todo", defaultAgent)];
  return {
    source: trigger?.source ?? source,
    name: trigger?.name ?? "",
    enabled: trigger?.enabled ?? true,
    cron: config.cron ?? "0 9 * * *",
    tz: config.tz ?? "",
    slug: trigger?.slug ?? "",
    auth: config.auth ?? "github",
    event: config.event ?? "task_done",
    rateLimit: config.rate_limit === void 0 ? "" : String(config.rate_limit),
    coalesceKey: config.coalesce?.key ?? "",
    coalesceQuietS: config.coalesce ? msToSeconds(config.coalesce.quiet_ms) : "",
    coalesceMaxS: config.coalesce?.max_ms === void 0 ? "" : msToSeconds(config.coalesce.max_ms),
    filter: filterToDraft(trigger?.filter),
    actions
  };
}
function conditionToLeaf(condition) {
  const path = condition.path.trim();
  if (!PATH_RE.test(path)) return { step: 1, key: "triggersPage.errors.path", vars: { path: path || "…" } };
  switch (condition.op) {
    case "exists":
    case "missing":
      return { op: condition.op, path };
    case "in": {
      const values = condition.value.split(",").map((v) => v.trim()).filter(Boolean);
      if (!values.length) return { step: 1, key: "triggersPage.errors.value", vars: { path } };
      return { op: "in", path, values };
    }
    case "regex":
      if (!condition.value) return { step: 1, key: "triggersPage.errors.value", vars: { path } };
      return { op: "regex", path, pattern: condition.value, ...condition.caseInsensitive ? { flags: "i" } : {} };
    case "contains":
      if (!condition.value) return { step: 1, key: "triggersPage.errors.value", vars: { path } };
      return { op: "contains", path, value: condition.value };
    default:
      return { op: condition.op, path, value: condition.value };
  }
}
function isProblem(value) {
  return typeof value === "object" && value !== null && "key" in value && "step" in value;
}
function draftFilter(draft) {
  if (draft.mode === "none") return null;
  if (draft.mode === "json") {
    if (!draft.json.trim()) return null;
    try {
      const parsed = JSON.parse(draft.json);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return { step: 1, key: "triggersPage.errors.filterJson" };
      return parsed;
    } catch {
      return { step: 1, key: "triggersPage.errors.filterJson" };
    }
  }
  const leaves = [];
  for (const condition of draft.conditions) {
    const leaf = conditionToLeaf(condition);
    if (isProblem(leaf)) return leaf;
    leaves.push(leaf);
  }
  if (!leaves.length) return null;
  if (leaves.length === 1) return leaves[0];
  return draft.combine === "all" ? { all: leaves } : { any: leaves };
}
function draftAction(action, index) {
  const n = index + 1;
  const opt = (value) => value.trim() ? value.trim() : void 0;
  switch (action.type) {
    case "todo":
      if (!action.text.trim()) return { step: 2, key: "triggersPage.errors.todoText", vars: { n } };
      return strip({ type: "todo", text: action.text.trim(), notes: opt(action.notes), project: opt(action.project), urgency: opt(action.urgency) });
    case "task": {
      if (!action.agent) return { step: 2, key: "triggersPage.errors.taskAgent", vars: { n } };
      if (!action.prompt.trim()) return { step: 2, key: "triggersPage.errors.taskPrompt", vars: { n } };
      const priority = action.priority ? Number(action.priority) : void 0;
      return strip({
        type: "task",
        agent: action.agent,
        prompt: action.prompt.trim(),
        title: opt(action.title),
        task_type: action.taskType || void 0,
        project: opt(action.project),
        priority,
        raw: action.raw,
        silent_return: action.silentReturn || void 0,
        // Off is left out, as silent_return: an action saved before reads the same.
        strict_agent: action.strictAgent || void 0
      });
    }
    case "notify":
      if (!action.notifyTitle.trim()) return { step: 2, key: "triggersPage.errors.notifyTitle", vars: { n } };
      return strip({
        type: "notify",
        title: action.notifyTitle.trim(),
        body: opt(action.body),
        level: action.level,
        urgent: action.urgent || void 0
      });
    case "workflow":
      if (!action.workflow || !action.node) return { step: 2, key: "triggersPage.errors.workflowTarget", vars: { n } };
      return { type: "workflow", workflow: action.workflow, node: action.node };
    case "webhook":
      if (!isWebhookUrl(action.url.trim())) return { step: 2, key: "triggersPage.errors.webhookUrl", vars: { n } };
      return { type: "webhook", url: action.url.trim() };
    case "script": {
      if (!action.command.trim()) return { step: 2, key: "triggersPage.errors.scriptCommand", vars: { n } };
      if (!isAbsolutePath(action.cwd.trim())) return { step: 2, key: "triggersPage.errors.scriptCwd", vars: { n } };
      const env = action.scriptEnv.split(",").map((name) => name.trim()).filter(Boolean);
      const bad = env.find((name) => !SECRET_NAME_RE.test(name));
      if (bad) return { step: 2, key: "triggersPage.errors.scriptEnv", vars: { n, name: bad } };
      const timeout = action.timeoutS.trim() ? Number(action.timeoutS) : void 0;
      if (timeout !== void 0 && (!Number.isInteger(timeout) || timeout < 1 || timeout > SCRIPT_MAX_TIMEOUT_S)) {
        return { step: 2, key: "triggersPage.errors.scriptTimeout", vars: { n, max: SCRIPT_MAX_TIMEOUT_S } };
      }
      const args = action.scriptArgs.split(/\r?\n/).filter((line) => line.length > 0);
      return strip({
        type: "script",
        command: action.command.trim(),
        args: args.length ? args : void 0,
        cwd: action.cwd.trim(),
        env: env.length ? env : void 0,
        timeout_s: timeout,
        overlap: action.allowOverlap ? "allow" : void 0,
        notify_on_failure: action.notifyOnFailure ? void 0 : false
      });
    }
  }
}
function isAbsolutePath(value) {
  return /^(\/|[A-Za-z]:[\\/]|\\\\)/.test(value);
}
function isWebhookUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !!url.hostname;
  } catch {
    return false;
  }
}
function strip(value) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== void 0));
}
function msToSeconds(ms) {
  return String(ms / 1e3);
}
var QUIET_MS = { min: 500, max: 36e5 };
var MAX_MS = { min: 500, max: 864e5 };
function secondsToMs(raw, bounds) {
  const seconds = Number(raw.trim().replace(",", "."));
  if (!raw.trim() || !Number.isFinite(seconds)) return null;
  const ms = Math.round(seconds * 1e3);
  return ms >= bounds.min && ms <= bounds.max ? ms : null;
}
function positiveInt(raw) {
  if (!raw.trim()) return void 0;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
function draftToBody(draft) {
  const fail = (problem) => ({ ok: false, problem });
  if (!draft.name.trim()) return fail({ step: 0, key: "triggersPage.errors.name" });
  let config;
  if (draft.source === "schedule") {
    if (!draft.cron.trim()) return fail({ step: 0, key: "triggersPage.errors.cron" });
    config = strip({ cron: draft.cron.trim(), tz: draft.tz.trim() || void 0 });
  } else {
    const rate = positiveInt(draft.rateLimit);
    if (rate === null) return fail({ step: 0, key: "triggersPage.errors.rateLimit" });
    let coalesce;
    if (draft.coalesceKey.trim()) {
      const quiet = secondsToMs(draft.coalesceQuietS, QUIET_MS);
      const max = draft.coalesceMaxS.trim() ? secondsToMs(draft.coalesceMaxS, MAX_MS) : void 0;
      if (!PATH_RE.test(draft.coalesceKey.trim())) return fail({ step: 0, key: "triggersPage.errors.path", vars: { path: draft.coalesceKey.trim() } });
      if (quiet === null) return fail({ step: 0, key: "triggersPage.errors.coalesceQuiet" });
      if (max === null) return fail({ step: 0, key: "triggersPage.errors.coalesceMax" });
      coalesce = strip({ key: draft.coalesceKey.trim(), quiet_ms: quiet, max_ms: max });
    }
    config = draft.source === "webhook" ? strip({ auth: draft.auth, rate_limit: rate, coalesce }) : strip({ event: draft.event, rate_limit: rate, coalesce });
  }
  if (draft.source === "webhook" && !SLUG_RE.test(draft.slug)) return fail({ step: 0, key: "triggersPage.errors.slug" });
  let filter = null;
  if (draft.source !== "schedule") {
    const parsed = draftFilter(draft.filter);
    if (isProblem(parsed)) return fail(parsed);
    filter = parsed;
  }
  if (!draft.actions.length) return fail({ step: 2, key: "triggersPage.errors.noAction" });
  const actions = [];
  for (const [index, action] of draft.actions.entries()) {
    const built = draftAction(action, index);
    if (isProblem(built)) return fail(built);
    actions.push(built);
  }
  const body = {
    source: draft.source,
    name: draft.name.trim(),
    enabled: draft.enabled,
    config,
    actions
  };
  if (draft.source === "webhook") body.slug = draft.slug;
  if (draft.source !== "schedule") body.filter = filter;
  return { ok: true, body };
}
function slugify(name) {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63);
}
var SCHEDULE_VARIABLES = ["{now}", "{timestamp}", "{trigger.name}"];
var EVENT_VARIABLES = {
  task_done: ["{task.title}", "{task.agent}", "{task.project}", "{task.summary}", "{task.comment}", "{task.id}"],
  task_blocked: ["{task.title}", "{task.agent}", "{task.project}", "{task.reason}", "{task.id}"],
  mission_complete: ["{mission.agent}", "{mission.status}", "{mission.reason}", "{mission.id}"],
  agent_message: ["{message.from_agent}", "{message.to_agent}", "{message.kind}", "{message.text}"],
  notification: ["{notification.title}", "{notification.body}", "{notification.type}", "{notification.source}"],
  todo_done: ["{todo.text}", "{todo.project}", "{todo.previous_progress}", "{todo.urgency}", "{todo.id}"],
  todo_resolved: ["{todo.text}", "{todo.resolution}", "{todo.public_note}", "{todo.duplicate_of}", "{todo.project}", "{todo.id}"]
};

// ../triggers/src/strings.ts
import { createTranslator } from "@timon/ui";

// ../triggers/locales/de.json
var de_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Dieses Plugin-Ereignis ist derzeit nicht registriert.",
      owner_not_an_account: "Dieser Auslöser gehört keinem Konto für Plugin-Ereignisse.",
      owner_cannot_use_plugin: "Der Besitzer des Auslösers kann dieses Plugin nicht verwenden."
    },
    title: "Trigger",
    redirecting: "Die Seite Routinen ist jetzt der Tab Routinen unter Trigger…",
    loopback: {
      none: "Eine Route ohne Authentifizierung beantwortet nur Aufrufe, die auf diesem Rechner direkt an den Daemon gehen: Stelle sie nie über einen Tunnel bereit."
    },
    loading: "Wird geladen…",
    forbidden: "Dein Konto kann keine Trigger verwalten (Berechtigung triggers:manage).",
    loadFailed: "Die Trigger konnten nicht geladen werden: {error}",
    deleteConfirm: "Den Trigger „{name}“ löschen? Sein Protokoll geht mit.",
    deleted: "Trigger gelöscht",
    copyUrl: "Webhook-Adresse kopieren",
    urlCopied: "Adresse kopiert",
    copyFailed: "Kopieren fehlgeschlagen: Die Zwischenablage hat abgelehnt.",
    byAgent: "von {agent}",
    auth: {
      github: "GitHub-Signatur",
      gitlab: "GitLab-Token",
      standard: "Standard Webhooks",
      generic: "Timon-Signatur",
      none: "Keine Authentifizierung"
    },
    events: {
      task_done: "Aufgabe erledigt",
      task_blocked: "Aufgabe blockiert",
      mission_complete: "Mission beendet",
      agent_message: "Agentennachricht",
      notification: "Benachrichtigung",
      todo_done: "TO-DO-Idee erledigt",
      todo_resolved: "Ergebnis einer TO-DO-Idee"
    },
    actions: {
      todo: "TO-DO-Idee",
      task: "Agentenaufgabe",
      notify: "Benachrichtigung",
      workflow: "Workflow ausführen",
      webhook: "Webhook (senden)",
      script: "Skript (ausführen)"
    },
    sources: {
      schedule: "Zeitplan",
      webhook: "Webhook",
      event: "Ereignis"
    },
    saved: "Trigger gespeichert",
    rotateConfirm: "„{name}“ ein neues Geheimnis geben? Das aktuelle funktioniert sofort nicht mehr: Der Absender muss aktualisiert werden.",
    rotateFailed: "Der Daemon hat kein Geheimnis zurückgegeben",
    rotateOutboundConfirm: "„{name}“ ein neues Signaturgeheimnis geben? Der Empfänger lehnt seine Aufrufe ab, bis er das neue hat.",
    scriptApproval: {
      unapproved: "Skript nicht genehmigt",
      changed: "Skript seit der Genehmigung geändert",
      reapprove: "Erneut genehmigen",
      confirm: "Das Skript von „{name}“ im jetzigen Zustand genehmigen? Die nächsten Ausführungen verwenden diese Dateien.",
      done: "Skript genehmigt"
    },
    secret: {
      title: "Webhook-Geheimnis",
      outboundTitle: "Signaturgeheimnis der gesendeten Aufrufe",
      howtoOutbound: "Füge es im empfangenden Dienst ein: Jeder Aufruf trägt webhook-id, webhook-timestamp und webhook-signature (Standard Webhooks, HMAC-SHA256 von „id.timestamp.body“ mit diesem whsec_-Geheimnis). Es ist nicht das Geheimnis eines Webhooks, den Timon empfängt.",
      once: "Kopiere es jetzt: Es wird nicht noch einmal angezeigt. Geht es verloren, gib dem Webhook ein neues.",
      label: "Geheimnis (maskiert)",
      copy: "Geheimnis kopieren",
      copied: "Geheimnis kopiert",
      copyFailed: "Kopieren fehlgeschlagen: Das Geheimnis wird hier markiert angezeigt — kopiere es vor dem Schließen von Hand (Strg+C / ⌘C).",
      revealedLabel: "Geheimnis (angezeigt, weil das Kopieren fehlschlug)",
      done: "Ich habe es kopiert",
      howto: {
        github: "GitHub: Repository-Settings → Webhooks → Add webhook. Payload URL: die Adresse unten, Content type application/json, Secret: dieses hier.",
        gitlab: "GitLab: Settings → Webhooks. URL: die Adresse unten, Secret token: dieses hier. GitLab sendet es unverändert, ein abgefangener Aufruf lässt sich also wiederholen: Bevorzuge ein signiertes Verfahren, wenn der Absender eines anbietet.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): Füge dieses Signaturgeheimnis (whsec_…) in den Endpunkt-Einstellungen des Anbieters ein.",
        generic: "Dein eigener Absender: sende X-Timon-Timestamp (Unix-Sekunden) und X-Timon-Signature: sha256=<hex HMAC-SHA256 von „timestamp.body“ mit diesem Geheimnis>. Aufrufe, die älter als 5 Minuten sind, werden abgelehnt.",
        none: "Kein Geheimnis: Diese Route beantwortet nur Aufrufe von diesem Rechner."
      }
    },
    editor: {
      newTitle: "Neuer Trigger: {source}",
      editTitle: "Trigger bearbeiten: {source}",
      create: "Trigger erstellen",
      refused: "Vom Daemon abgelehnt: {error}",
      discardPrompt: "Deine Änderungen an diesem Trigger verwerfen?",
      keepEditing: "Weiter bearbeiten",
      discard: "Verwerfen",
      name: "Name *",
      namePlaceholder: {
        schedule: "Wöchentliche Übersicht",
        webhook: "GitHub-Issues",
        event: "Warnung bei blockierten Aufgaben"
      },
      tz: "Zeitzone (optional)",
      tzHint: "IANA-Name. Leer: die Zeitzone des Daemons.",
      slug: "Routenname *",
      slugHint: "Kleinbuchstaben, Ziffern und Bindestriche. Er beendet die Adresse, die der Absender aufruft.",
      auth: "Authentifizierung",
      authHint: {
        github: "X-Hub-Signature-256: HMAC des Bodys. Das Geheimnis wird beim Erstellen erzeugt.",
        gitlab: "X-Gitlab-Token: das Geheimnis selbst, bei jedem Aufruf gesendet.",
        standard: "Header webhook-id, webhook-timestamp und webhook-signature, ±5 Minuten.",
        generic: "X-Timon-Timestamp und X-Timon-Signature, ±5 Minuten.",
        none: "Kein Herkunftsnachweis: Nur Aufrufe, die auf diesem Rechner direkt an den Daemon gehen, werden angenommen."
      },
      event: "Ereignis",
      advanced: "Ratenlimit und Zusammenfassung",
      rateLimit: "Aufrufe pro Minute (Standard 30)",
      coalesceKey: "Zusammenfassen nach (Pfad)",
      coalesceQuiet: "Ruhephase (Sekunden)",
      coalesceMax: "Obergrenze (Sekunden, optional)",
      coalesceHint: "Eine Welle von Aufrufen zur selben Entität führt die Aktionen einmal aus, nach der Ruhephase; eine Welle, die nie abebbt, läuft trotzdem einmal, sobald die Obergrenze erreicht ist.",
      enabled: "Aktiviert",
      noFilterForSchedule: "Ein Zeitplan erhält keine Nutzdaten: Es gibt nichts zu filtern. Weiter zu den Aktionen.",
      filterMode: "Filter",
      filterModes: {
        none: "Jeder Aufruf",
        simple: "Bedingungen",
        json: "JSON (fortgeschritten)"
      },
      combine: "Ausführen, wenn",
      combineAll: "alle Bedingungen zutreffen",
      combineAny: "eine Bedingung zutrifft",
      conditionPath: "Pfad von Bedingung {n}",
      conditionOp: "Operator von Bedingung {n}",
      conditionValue: "Wert von Bedingung {n}",
      removeCondition: "Bedingung {n} entfernen",
      caseInsensitive: "Groß-/Kleinschreibung ignorieren",
      addCondition: "+ Bedingung",
      ops: {
        equals: "ist gleich",
        not_equals: "unterscheidet sich von",
        contains: "enthält",
        in: "ist einer von",
        regex: "passt auf (Regex)",
        exists: "ist vorhanden",
        missing: "fehlt"
      },
      pathHint: "Pfade mit Punkten in die Nutzdaten: issue.title, commits.0.id; headers.X-GitHub-Event liest einen Header. „ist einer von“ nimmt durch Kommas getrennte Werte.",
      filterJson: "Filter (JSON)",
      filterJsonHint: `Blätter '{"op", "path", …}', kombiniert mit '{"all": […]}', '{"any": […]}' oder '{"not": …}'.`,
      filterIgnored: "Ein vom Filter abgewiesener Aufruf wird mit „ignored“ beantwortet und protokolliert, ohne etwas auszuführen.",
      templateHint: "Füge einen Wert der Nutzdaten mit '{field.path}' ein, z. B. '{issue.title}'.",
      variables: "Hier verfügbar:",
      untrusted: "Werte der Nutzdaten sind nicht vertrauenswürdige Eingaben: Ein Aufgaben-Prompt erhält sie hinter einer Warnung, und der Agent wird hier gewählt, nie von den Nutzdaten.",
      actionN: "Aktion {n}",
      actionType: "Typ der Aktion {n}",
      webhookUrl: "Adresse (https) *",
      webhookHint: "Timon sendet per POST '{type, timestamp, data}' hierhin, wobei data die Nutzdaten wie empfangen sind, signiert mit einem beim Speichern einmal angezeigten Geheimnis. Bis zu 10 Versuche mit Backoff. Alles, was der Filter durchlässt, verlässt diesen Rechner.",
      removeAction: "entfernen",
      addAction: "+ Aktion",
      todoText: "Idee *",
      todoNotes: "Notizen",
      project: "Projekt (Slug)",
      urgency: "Dringlichkeit",
      urgencyHint: "Nur behalten, wenn das Ergebnis einer von diesen ist: {list}.",
      agent: "Agent *",
      agentHint: "Der Agent, der die Aufgabe erhält.",
      taskType: "Aufgabentyp",
      taskTitle: "Aufgabentitel",
      taskPrompt: "Prompt *",
      rawPrompt: "Dieser Prompt wird so gesendet, wie er geschrieben ist, Vorlagen eingeschlossen.",
      priority: "Priorität",
      notifyTitle: "Titel *",
      notifyBody: "Inhalt",
      levelReport: "Bericht",
      levelAlert: "Warnung",
      urgent: "Dringend",
      silentReturn: "Stille Rückmeldung",
      silentReturnHint: "Der Bericht des Agenten bleibt, wo die Aufgabe ihn ablegt (Notizen einer Idee, eine Benachrichtigung); seine Rückmeldung geht nie an den Orchestrator.",
      strictAgent: "Nur dieser Agent führt die Aufgabe aus",
      strictAgentHint: "Die Aufgabe wird nie dem Agenten zugewiesen, dem das Projekt ihren Typ gibt. Wenn dieser Agent sie nicht ausführen kann, bleibt sie blockiert.",
      workflow: "Workflow",
      workflowHint: "Seine veröffentlichte Version läuft; die Nutzdaten werden zur Eingabe des Laufs.",
      workflowUnpublished: "{name} (nicht veröffentlicht)",
      workflowNode: "Starten bei",
      workflowNoEntry: "Dieser Workflow hat keinen Einstiegsknoten (manuell, Zeitplan, Webhook oder Ereignis), bei dem er starten könnte.",
      workflowsOff: "Das Modul Workflows ist aus: Diese Aktion tut nichts, bis es wieder eingeschaltet ist.",
      scriptNote: "Führt ein Programm auf diesem Rechner aus, ohne Agent und ohne Modell: Ein Takt kostet keinen Token. Nur du kannst das einrichten — ein Agent nie.",
      scriptCommand: "Programm *",
      scriptCommandHint: "Ein Name im PATH, ein absoluter Pfad oder ein Pfad relativ zum Ordner. Keine Shell: Um eine zu nutzen, schreibe sie aus (bash, dann -c und die Zeile als Argumente).",
      scriptArgs: "Argumente",
      scriptArgsHint: "Eines pro Zeile, unverändert übergeben. Nichts aus den Nutzdaten wird je eingefügt.",
      scriptCwd: "Ordner *",
      scriptCwdHint: "Absoluter Pfad in einem registrierten Projekt. Das Programm läuft dort.",
      scriptEnv: "Zu injizierende Geheimnisse",
      scriptEnvHint: "Namen von Tresor-Geheimnissen, durch Kommas getrennt (Modus injizieren, global oder für dieses Projekt gewährt). Ihre Werte erscheinen nie im Protokoll.",
      scriptTimeout: "Zeitlimit (s)",
      scriptNotify: "Mich warnen, wenn es fehlschlägt",
      scriptOverlap: "Einen Lauf starten lassen, während der vorherige noch läuft",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "Pfade mit Punkten in den Ereignisdaten: payload.id, payload.items.0.name; id und event lesen den Umschlag. „ist eines von“ nimmt durch Kommas getrennte Werte an.",
      templateHintPlugin: "Füge mit {example} einen Wert des Ereignisses ein: Die Werte stehen unter payload.",
      payloadUnlisted: "Dieses Plugin führt seine Felder nicht auf: Suche sie unter payload, zum Beispiel {example}."
    },
    errors: {
      name: "Gib dem Trigger einen Namen.",
      cron: "Gib einen Cron-Ausdruck ein.",
      slug: "Routenname: Kleinbuchstaben, Ziffern und Bindestriche, beginnend mit einem Buchstaben oder einer Ziffer.",
      rateLimit: "Aufrufe pro Minute: eine ganze Zahl über null.",
      coalesceQuiet: "Ruhephase: zwischen 0,5 und 3600 Sekunden.",
      coalesceMax: "Obergrenze: zwischen 0,5 und 86400 Sekunden, oder leer.",
      path: "Ungültiger Pfad: {path}",
      value: "Bedingung auf {path}: Gib einen Wert ein.",
      filterJson: "Der Filter ist kein gültiges JSON-Objekt.",
      noAction: "Füge mindestens eine Aktion hinzu.",
      todoText: "Aktion {n}: Die Idee braucht einen Text.",
      webhookUrl: "Aktion {n}: eine https-Adresse, ohne Benutzername oder Passwort.",
      taskAgent: "Aktion {n}: Wähle einen Agenten.",
      taskPrompt: "Aktion {n}: Die Aufgabe braucht einen Prompt.",
      notifyTitle: "Aktion {n}: Die Benachrichtigung braucht einen Titel.",
      workflowTarget: "Aktion {n}: Wähle einen Workflow und den Knoten, bei dem er startet.",
      scriptCommand: "Aktion {n}: Nenne das auszuführende Programm.",
      scriptCwd: "Aktion {n}: Der Ordner muss ein absoluter Pfad sein.",
      scriptEnv: "Aktion {n}: „{name}“ ist kein Geheimnisname (A-Z, 0-9, _).",
      scriptTimeout: "Aktion {n}: Das Zeitlimit ist eine ganze Zahl von Sekunden, 1 bis {max}."
    },
    status: {
      received: "empfangen",
      ignored: "ignoriert",
      duplicate: "Duplikat",
      coalesced: "zusammengefasst",
      error: "Fehler",
      rejected: "abgelehnt",
      test: "Test",
      dry_run: "Probelauf"
    },
    test: {
      title: "Beispiel senden — {name}",
      payload: "Nutzdaten (JSON, eingefügt)",
      headers: "Header (JSON, optional)",
      schedule: "Ein Zeitplan hat keine Nutzdaten: Das Beispiel nutzt den Zeitpunkt des Klicks.",
      execute: "Aktionen wirklich ausführen",
      dryRunHint: "Probelauf: zeigt, was die Aktionen anlegen würden, ohne etwas anzulegen.",
      executeHint: "Die Aktionen laufen wirklich, und der Aufruf wird im Protokoll als Test vermerkt.",
      send: "Beispiel senden",
      badPayload: "Die Nutzdaten sind kein gültiges JSON.",
      badHeaders: `Header: ein JSON-Objekt mit Textwerten, z. B. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "Der Filter weist diese Nutzdaten ab: Nichts würde laufen.",
      done: "angelegt ({id})",
      payloadPlugin: "Ereignis-Payload (JSON, eingefügt)",
      payloadPluginHint: "Dieses JSON ist die Payload des Ereignisses: {example} liest in den Aktionen dieses Feld hier."
    },
    journal: {
      title: "Protokoll — {name}",
      hint: "Die letzten Aufrufe: empfangen, vom Filter ignoriert, Fehler, Duplikat (bereits gesehene Wiederholung oder neuer Versuch)…",
      refresh: "Aktualisieren",
      empty: "Noch kein Aufruf.",
      payload: "Empfangene Nutzdaten",
      scriptExit: "Exit-Code {code}",
      scriptTimedOut: "am Zeitlimit gestoppt",
      scriptNotStarted: "nicht gestartet",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Fehler: {field}",
      taskTitle: "{field} einordnen",
      notifyTitle: "{field} ist blockiert"
    }
  },
  routinesPage: {
    edit: "Routine bearbeiten",
    new: "Neue Routine",
    close: "Schließen",
    name: "Name *",
    namePlaceholder: "Tägliches Backup, wöchentliches Audit…",
    prompt: "Prompt / Aufgabenbeschreibung *",
    promptPlaceholder: "Was der Agent bei jedem Takt tun soll",
    agent: "Agent *",
    taskType: "Aufgabentyp",
    project: "Projekt (Slug, optional)",
    enabled: "Aktiviert",
    strictAgent: "Nur dieser Agent führt ihre Aufgaben aus",
    strictAgentHint: "Ihre Aufgaben werden nie dem Agenten zugewiesen, dem das Projekt ihren Typ gibt. Der Orchestrator des Projekts wird akzeptiert, ein Agent mit einer anderen Rolle nicht.",
    mcpServers: "MCP-Server für jede Aufgabe",
    mcpServersHint: "Eine Aufgabe startet ohne MCP-Server: Wähle die aus, die der Agent bei jedem Lauf braucht.",
    noMcpServers: "Kein MCP-Server konfiguriert",
    cancel: "Abbrechen",
    saving: "Wird gespeichert…",
    creating: "Wird erstellt…",
    save: "Speichern",
    create: "Routine erstellen",
    updated: "Routine aktualisiert",
    created: "Routine erstellt",
    failed: "Fehlgeschlagen: {status}",
    conversionFailed: "Umwandlung fehlgeschlagen",
    workflowCreated: "Workflow erstellt"
  },
  triggersView: {
    subtitle: "Was Timon von selbst tut: zu festen Zeiten, wenn ein Dienst es aufruft oder wenn in Timon etwas passiert.",
    search: "Suchen",
    empty: "Noch läuft nichts von selbst. Erstelle eine Routine, um einem Agenten zu festen Zeiten eine Aufgabe zu geben, oder einen Webhook, damit ein Dienst Arbeit in Timon ablegen kann.",
    noMatch: "Keine Treffer.",
    paused: "Pausiert",
    neverCalled: "Nie aufgerufen",
    neverRun: "Nie ausgeführt",
    nextIn: "nächster {when}",
    lastAt: "letzter {when}",
    views: {
      label: "Ansicht",
      list: "Liste",
      agenda: "Kommende Läufe"
    },
    new: {
      button: "Neu",
      routine: "Zu festen Zeiten, eine Aufgabe für einen Agenten",
      routineHint: "Eine Routine: Jeder Lauf öffnet eine Kanban-Aufgabe.",
      schedule: "Zu festen Zeiten, eine andere Aktion",
      scheduleHint: "Eine Benachrichtigung, eine TO-DO-Idee, ein Workflow, ein Skript…",
      webhook: "Wenn ein Dienst Timon aufruft",
      webhookHint: "Ein Webhook: GitHub, GitLab, Stripe, deine Website…",
      event: "Wenn in Timon etwas passiert",
      eventHint: "Eine Aufgabe wird geschlossen, eine Mission endet, ein Agent schreibt…"
    },
    filters: {
      label: "Filter",
      all: "Alle",
      attention: "Zu prüfen",
      when: "Wenn",
      then: "Dann",
      source: {
        schedule: "Zu festen Zeiten",
        webhook: "Ein Dienst ruft auf",
        event: "Timon-Ereignis"
      },
      action: {
        task: "Agentenaufgabe",
        notify: "Notification",
        todo: "TO-DO-Idee",
        workflow: "Workflow",
        webhook: "Ausgehender Aufruf",
        script: "Script"
      }
    },
    groups: {
      attention: "Zu prüfen",
      schedule: "Zu festen Zeiten",
      webhook: "Wenn ein Dienst aufruft",
      event: "Wenn etwas passiert"
    },
    when: {
      minutes: "{n, plural, one {Jede Minute} other {Alle # Minuten}}",
      hourly: "Jede Stunde",
      hourlyAt: "Jede Stunde um :{minute}",
      hours: "{n, plural, one {Jede Stunde} other {Alle # Stunden}}",
      hoursAt: "{n, plural, one {Jede Stunde} other {Alle # Stunden}} um :{minute}",
      daily: "Jeden Tag um {times}",
      weekdays: "Montag bis Freitag um {times}",
      weekends: "Am Wochenende um {times}",
      weekly: "Jeden {days} um {times}",
      monthly: "Am Tag {days} jedes Monats um {times}",
      cron: "Zeitplan {expr}",
      noSchedule: "Kein Zeitplan",
      github: "Wenn GitHub aufruft",
      gitlab: "Wenn GitLab aufruft",
      webhook: "Wenn ein Dienst …/{slug} aufruft",
      noEvent: "Kein Ereignis"
    },
    event: {
      task_done: "Wenn eine Aufgabe erledigt ist",
      task_blocked: "Wenn eine Aufgabe blockiert ist",
      mission_complete: "Wenn eine Mission endet",
      agent_message: "Wenn ein Agent schreibt",
      notification: "Wenn eine Benachrichtigung eintrifft",
      todo_done: "Wenn eine TO-DO-Idee erledigt ist",
      todo_resolved: "Wenn eine TO-DO-Idee ihr Ergebnis erhält",
      plugin: "Wenn {event} eintrifft"
    },
    then: {
      task: "Aufgabe für {agent}",
      notify: "notification",
      todo: "TO-DO-Idee",
      workflow: "workflow",
      webhook: "Aufruf an {host}",
      script: "führt {command} aus",
      nothing: "nichts",
      more: "{text} und {n, plural, one {# weitere} other {# weitere}}"
    },
    attention: {
      waiting: "Von {agent} eingerichtet: Wartet darauf, dass du es einschaltest.",
      failed: "Der letzte Lauf ist {when} fehlgeschlagen.",
      rejected: "Der letzte Aufruf wurde {when} abgelehnt (Signatur oder Token)."
    },
    tag: {
      script: "Skript zu genehmigen",
      unavailable: "kann nicht auslösen",
      waiting: "wartet auf dich",
      failed: "letzter Lauf fehlgeschlagen",
      rejected: "Aufruf abgelehnt"
    },
    sheet: {
      back: "Alle Auslöser",
      pause: "Pausieren",
      resume: "Einschalten",
      active: "Aktiv",
      routine: "routine",
      switchOn: "Jetzt einschalten",
      when: "Wenn",
      if: "Falls",
      then: "Dann",
      zone: "Zeitzone {tz}",
      machineZone: "Zeit dieses Rechners",
      next: "nächster: {when}",
      calls: "Ein Dienst ruft diese Adresse auf",
      newSecret: "neues Geheimnis",
      loopback: "Timon lauscht nur auf diesem Rechner. Damit es aus dem Internet aufgerufen werden kann, braucht es einen Tunnel oder einen Reverse-Proxy, den du selbst einrichtest.",
      runs: "Letzte Läufe",
      noRuns: "Noch kein Lauf.",
      exit: "Exit-Code {code}",
      journal: "Vollständiges Protokoll",
      anyOf: "Wenn eine davon zutrifft:",
      allOf: "Wenn alle davon zutreffen:",
      advancedFilter: "Erweiterte Bedingungen (JSON)",
      project: "Projekt {project}",
      edit: "Bearbeiten",
      test: "Testen",
      newSigningSecret: "Neues Signaturgeheimnis",
      delete: "Löschen",
      empty: "Wähle einen Auslöser, um zu sehen, was er tut.",
      start: "Deine Auslöser erscheinen hier."
    },
    agenda: {
      title: "Kommende Läufe",
      hint: "Die Zeitpläne der nächsten {days} Tage, in der Reihenfolge ihrer Ausführung.",
      none: "In den nächsten Tagen läuft kein Zeitplan.",
      today: "Heute, {date}",
      tomorrow: "Morgen, {date}",
      paused: "{count, plural, one {Pausiert, läuft nicht:} other {Pausiert, laufen nicht:}}",
      anytime: "Jederzeit",
      anytimeHint: "Aufrufe eines Dienstes und Ereignisse in Timon.",
      noOthers: "Kein Webhook- oder Ereignis-Auslöser."
    },
    picker: {
      mode: "Wiederholung",
      modes: {
        minutes: "Alle paar Minuten",
        hours: "Alle paar Stunden",
        daily: "Jeden Tag",
        weekly: "An bestimmten Wochentagen",
        monthly: "Einmal im Monat",
        cron: "Cron-Ausdruck"
      },
      at: "um",
      timeN: "Uhrzeit {n}",
      removeTime: "Uhrzeit {n} entfernen",
      addTime: "Uhrzeit",
      everyMinutes: "Alle wie viele Minuten",
      minutes: "minutes",
      everyHours: "Alle wie viele Stunden",
      hoursAtMinute: "Stunden, zur Minute",
      minute: "Minute der Stunde",
      onDay: "am Tag",
      day: "Tag des Monats",
      days: "Wochentage",
      cron: "Cron-Ausdruck",
      next: "Nächste: {runs}",
      noNext: "Kein Lauf in den nächsten zwei Monaten.",
      problems: {
        times_minutes: "Mehrere Uhrzeiten müssen dieselben Minuten haben (9:00 und 13:00, nicht 9:00 und 13:30). Verwende sonst einen Cron-Ausdruck.",
        times_empty: "Füge eine Uhrzeit hinzu.",
        days_empty: "Wähle mindestens einen Tag.",
        cron_invalid: "Fünf Felder: Minute, Stunde, Tag des Monats, Monat, Wochentag.",
        every_range: "Außerhalb des gültigen Bereichs."
      }
    },
    routine: {
      more: "Projekt und MCP-Server"
    }
  },
  confirmDialog: {
    convert: "Umwandeln",
    delete: "Löschen",
    renew: "Erneuern"
  },
  workflows: {
    convertConfirm: "Diese Routine in einen Workflow umwandeln? Die Routine wird deaktiviert, nicht gelöscht.",
    convertToWorkflow: "In Workflow umwandeln"
  },
  nav: {
    triggers: "Trigger"
  }
};

// ../triggers/locales/en.json
var en_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "The plugin that publishes this event is switched off or uninstalled. The trigger starts working again by itself when the plugin is back.",
      owner_not_an_account: "This trigger is not owned by an account, so it cannot receive plugin events.",
      owner_cannot_use_plugin: "The account that owns this trigger is not allowed to use this plugin, so it cannot receive its events."
    },
    title: "Triggers",
    redirecting: "The routines now live on the Triggers page…",
    loopback: {
      none: "A route without authentication only answers calls made on this machine, straight to the daemon: never expose it through a tunnel."
    },
    loading: "Loading…",
    forbidden: "Your account cannot manage triggers (permission triggers:manage).",
    loadFailed: "Could not load the triggers: {error}",
    deleteConfirm: 'Delete the trigger "{name}"? Its journal goes with it.',
    deleted: "Trigger deleted",
    copyUrl: "Copy the webhook address",
    urlCopied: "Address copied",
    copyFailed: "Copy failed: the clipboard refused it.",
    byAgent: "by {agent}",
    auth: {
      github: "GitHub signature",
      gitlab: "GitLab token",
      standard: "Standard Webhooks",
      generic: "Timon signature",
      none: "No authentication"
    },
    events: {
      task_done: "Task done",
      task_blocked: "Task blocked",
      mission_complete: "Mission finished",
      agent_message: "Agent message",
      notification: "Notification",
      todo_done: "TO DO idea done",
      todo_resolved: "TO DO idea outcome"
    },
    actions: {
      todo: "TO DO idea",
      task: "Agent task",
      notify: "Notification",
      workflow: "Run a workflow",
      webhook: "Webhook (send)",
      script: "Script (run)"
    },
    sources: {
      schedule: "schedule",
      webhook: "webhook",
      event: "event"
    },
    saved: "Trigger saved",
    rotateConfirm: 'Give "{name}" a new secret? The current one stops working at once: the sender must be updated.',
    rotateFailed: "The daemon did not return a secret",
    rotateOutboundConfirm: 'Give "{name}" a new signing secret? The receiver refuses its calls until it has the new one.',
    scriptApproval: {
      unapproved: "Script not approved",
      changed: "Script changed since it was approved",
      reapprove: "Re-approve",
      confirm: 'Approve the script of "{name}" as it is now? Its next runs use these files.',
      done: "Script approved"
    },
    secret: {
      title: "Webhook secret",
      outboundTitle: "Signing secret of the calls it sends",
      howtoOutbound: 'Paste it in the receiving service: every call carries webhook-id, webhook-timestamp and webhook-signature (Standard Webhooks, HMAC-SHA256 of "id.timestamp.body" with this whsec_ secret). It is not the secret of any webhook Timon receives.',
      once: "Copy it now: it will not be shown again. If it is lost, give the webhook a new one.",
      label: "Secret (masked)",
      copy: "Copy the secret",
      copied: "Secret copied",
      copyFailed: "Copy failed: the secret is shown here, selected — copy it by hand (Ctrl+C / ⌘C) before closing.",
      revealedLabel: "Secret (shown because the copy failed)",
      done: "I copied it",
      howto: {
        github: "GitHub: repository Settings → Webhooks → Add webhook. Payload URL: the address below, content type application/json, Secret: this one.",
        gitlab: "GitLab: Settings → Webhooks. URL: the address below, Secret token: this one. GitLab sends it as is, so a captured call can be replayed: prefer a signed scheme when the sender offers one.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): paste this signing secret (whsec_…) in the provider's endpoint settings.",
        generic: 'Your own sender: send X-Timon-Timestamp (Unix seconds) and X-Timon-Signature: sha256=<hex HMAC-SHA256 of "timestamp.body" with this secret>. Calls older than 5 minutes are refused.',
        none: "No secret: this route only answers calls made on this machine."
      }
    },
    editor: {
      newTitle: "New {source} trigger",
      editTitle: "Edit {source} trigger",
      create: "Create trigger",
      refused: "Refused by the daemon: {error}",
      discardPrompt: "Discard your changes to this trigger?",
      keepEditing: "Keep editing",
      discard: "Discard",
      name: "Name *",
      namePlaceholder: {
        schedule: "Weekly digest",
        webhook: "GitHub issues",
        event: "Alert on blocked tasks"
      },
      tz: "Time zone (optional)",
      tzHint: "IANA name. Empty: the daemon's time zone.",
      slug: "Route name *",
      slugHint: "Lower-case letters, digits and dashes. It ends the address the sender calls.",
      auth: "Authentication",
      authHint: {
        github: "X-Hub-Signature-256: HMAC of the body. The secret is generated on creation.",
        gitlab: "X-Gitlab-Token: the secret itself, sent with every call.",
        standard: "webhook-id, webhook-timestamp and webhook-signature headers, ±5 minutes.",
        generic: "X-Timon-Timestamp and X-Timon-Signature, ±5 minutes.",
        none: "No proof of origin: only calls made on this machine, straight to the daemon, are accepted."
      },
      event: "Event",
      advanced: "Rate limit and coalescing",
      rateLimit: "Calls per minute (default 30)",
      coalesceKey: "Coalesce on (path)",
      coalesceQuiet: "Quiet period (seconds)",
      coalesceMax: "Ceiling (seconds, optional)",
      coalesceHint: "A burst of calls about the same entity runs the actions once, after the quiet period; a burst that never calms down still runs once the ceiling is reached.",
      enabled: "Enabled",
      noFilterForSchedule: "A schedule receives no payload: there is nothing to filter. Go on to the actions.",
      filterMode: "Filter",
      filterModes: {
        none: "Every call",
        simple: "Conditions",
        json: "JSON (advanced)"
      },
      combine: "Run when",
      combineAll: "all conditions match",
      combineAny: "any condition matches",
      conditionPath: "Path of condition {n}",
      conditionOp: "Operator of condition {n}",
      conditionValue: "Value of condition {n}",
      removeCondition: "Remove condition {n}",
      caseInsensitive: "ignore case",
      addCondition: "+ Condition",
      ops: {
        equals: "equals",
        not_equals: "differs from",
        contains: "contains",
        in: "is one of",
        regex: "matches (regex)",
        exists: "is present",
        missing: "is absent"
      },
      pathHint: 'Dotted paths into the payload: issue.title, commits.0.id; headers.X-GitHub-Event reads a header. "is one of" takes values separated by commas.',
      filterJson: "Filter (JSON)",
      filterJsonHint: `Leaves '{"op", "path", …}' combined with '{"all": […]}', '{"any": […]}' or '{"not": …}'.`,
      filterIgnored: 'A call the filter turns down is answered "ignored" and logged, without running anything.',
      templateHint: "Insert a value of the payload with '{field.path}', e.g. '{issue.title}'.",
      variables: "Available here:",
      untrusted: "Payload values are untrusted input: a task prompt receives them behind a warning, and the agent is chosen here, never by the payload.",
      actionN: "Action {n}",
      actionType: "Type of action {n}",
      webhookUrl: "Address (https) *",
      webhookHint: "Timon POSTs '{type, timestamp, data}' here, data being the payload as received, signed with a secret shown once on save. Retried with back-off for up to 10 attempts. Everything the filter lets through leaves this machine.",
      removeAction: "remove",
      addAction: "+ Action",
      todoText: "Idea *",
      todoNotes: "Notes",
      project: "Project (slug)",
      urgency: "Urgency",
      urgencyHint: "Kept only if it renders to one of: {list}.",
      agent: "Agent *",
      agentHint: "The agent that receives the task.",
      taskType: "Task type",
      taskTitle: "Task title",
      taskPrompt: "Prompt *",
      rawPrompt: "This prompt is sent as written, templates included.",
      priority: "Priority",
      notifyTitle: "Title *",
      notifyBody: "Body",
      levelReport: "Report",
      levelAlert: "Alert",
      urgent: "Urgent",
      silentReturn: "Silent return",
      silentReturnHint: "The agent's report stays where the task puts it (an idea's notes, a notification); its return never goes up to the orchestrator.",
      strictAgent: "Only this agent runs the task",
      strictAgentHint: "The task is never reassigned to the agent the project gives its type to. If this agent can't run it, the task stays blocked.",
      workflow: "Workflow",
      workflowHint: "Its published version runs; the payload becomes the run input.",
      workflowUnpublished: "{name} (not published)",
      workflowNode: "Start at",
      workflowNoEntry: "This workflow has no entry node (manual, schedule, webhook or event) to start from.",
      workflowsOff: "The Workflows module is off: this action does nothing until it is switched back on.",
      scriptNote: "Runs a program on this machine, with no agent and no model: a tick costs no token. Only you can set this up — an agent never can.",
      scriptCommand: "Program *",
      scriptCommandHint: "A name on the PATH, an absolute path, or a path relative to the folder. No shell: to use one, write it out (bash, then -c and the line as arguments).",
      scriptArgs: "Arguments",
      scriptArgsHint: "One per line, passed as they are. Nothing from a payload is ever inserted.",
      scriptCwd: "Folder *",
      scriptCwdHint: "Absolute path inside a registered project. The program runs there.",
      scriptEnv: "Secrets to inject",
      scriptEnvHint: "Vault secret names, comma-separated (inject mode, granted globally or to this project). Their values never appear in the journal.",
      scriptTimeout: "Time limit (s)",
      scriptNotify: "Alert me when it fails",
      scriptOverlap: "Allow a run to start while the previous one is still going",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: 'Dotted paths into the event data: payload.id, payload.items.0.name; id and event read the envelope. "is one of" takes values separated by commas.',
      templateHintPlugin: "Insert a value of the event with {example}: the values sit under payload.",
      payloadUnlisted: "This plugin does not list its fields: look for them under payload, for example {example}."
    },
    errors: {
      name: "Give the trigger a name.",
      cron: "Enter a cron expression.",
      slug: "Route name: lower-case letters, digits and dashes, starting with a letter or a digit.",
      rateLimit: "Calls per minute: a whole number above zero.",
      coalesceQuiet: "Quiet period: between 0.5 and 3600 seconds.",
      coalesceMax: "Ceiling: between 0.5 and 86400 seconds, or empty.",
      path: "Invalid path: {path}",
      value: "Condition on {path}: enter a value.",
      filterJson: "The filter is not a valid JSON object.",
      noAction: "Add at least one action.",
      todoText: "Action {n}: the idea needs a text.",
      webhookUrl: "Action {n}: an https address, without a user name or password.",
      taskAgent: "Action {n}: choose an agent.",
      taskPrompt: "Action {n}: the task needs a prompt.",
      notifyTitle: "Action {n}: the notification needs a title.",
      workflowTarget: "Action {n}: choose a workflow and the node it starts at.",
      scriptCommand: "Action {n}: name the program to run.",
      scriptCwd: "Action {n}: the folder must be an absolute path.",
      scriptEnv: 'Action {n}: "{name}" is not a secret name (A-Z, 0-9, _).',
      scriptTimeout: "Action {n}: the time limit is a whole number of seconds, 1 to {max}."
    },
    status: {
      received: "received",
      ignored: "ignored",
      duplicate: "duplicate",
      coalesced: "coalesced",
      error: "error",
      rejected: "rejected",
      test: "test",
      dry_run: "dry run"
    },
    test: {
      title: "Send an example — {name}",
      payload: "Payload (JSON, pasted)",
      headers: "Headers (JSON, optional)",
      schedule: "A schedule has no payload: the example uses the time of the click.",
      execute: "Really run the actions",
      dryRunHint: "Dry run: shows what the actions would create, without creating anything.",
      executeHint: "The actions run for real and the call is logged in the journal as a test.",
      send: "Send the example",
      badPayload: "The payload is not valid JSON.",
      badHeaders: `Headers: a JSON object of text values, e.g. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "The filter turns this payload down: nothing would run.",
      done: "created ({id})",
      payloadPlugin: "Event payload (JSON, pasted)",
      payloadPluginHint: "This JSON is the event's payload: {example} in the actions reads that field here."
    },
    journal: {
      title: "Journal — {name}",
      hint: "The last calls: received, ignored by the filter, error, duplicate (replay or retry already seen)…",
      refresh: "Refresh",
      empty: "No call yet.",
      payload: "Payload received",
      scriptExit: "exit code {code}",
      scriptTimedOut: "stopped at its time limit",
      scriptNotStarted: "did not start",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Bug: {field}",
      taskTitle: "Triage {field}",
      notifyTitle: "{field} is blocked"
    }
  },
  routinesPage: {
    edit: "Edit routine",
    new: "New routine",
    close: "Close",
    name: "Name *",
    namePlaceholder: "Daily backup, weekly audit…",
    prompt: "Prompt / task description *",
    promptPlaceholder: "What the agent should do on each tick",
    agent: "Agent *",
    taskType: "Task type",
    project: "Project (slug, optional)",
    enabled: "Enabled",
    strictAgent: "Only this agent runs its tasks",
    strictAgentHint: "Its tasks are never reassigned to the agent the project gives their type to. The project's orchestrator is accepted; an agent with another role is not.",
    mcpServers: "MCP servers for each task",
    mcpServersHint: "A task starts with no MCP server: pick the ones the agent needs at each run.",
    noMcpServers: "No MCP server configured",
    cancel: "Cancel",
    saving: "Saving…",
    creating: "Creating…",
    save: "Save",
    create: "Create routine",
    updated: "Routine updated",
    created: "Routine created",
    failed: "Failed: {status}",
    conversionFailed: "Conversion failed",
    workflowCreated: "Workflow created"
  },
  triggersView: {
    subtitle: "What Timon does on its own: at set times, when a service calls it, or when something happens inside Timon.",
    search: "Search",
    empty: "Nothing runs on its own yet. Create a routine to hand a task to an agent at set times, or a webhook to let a service drop work into Timon.",
    noMatch: "Nothing matches.",
    paused: "Paused",
    neverCalled: "Never called",
    neverRun: "Never run",
    nextIn: "next {when}",
    lastAt: "last {when}",
    views: {
      label: "View",
      list: "List",
      agenda: "Upcoming runs"
    },
    new: {
      button: "New",
      routine: "At set times, a task for an agent",
      routineHint: "A routine: each run opens a Kanban task.",
      schedule: "At set times, another action",
      scheduleHint: "A notification, a TO DO idea, a workflow, a script…",
      webhook: "When a service calls Timon",
      webhookHint: "A webhook: GitHub, GitLab, Stripe, your site…",
      event: "When something happens in Timon",
      eventHint: "A task closes, a mission ends, an agent writes…"
    },
    filters: {
      label: "Filters",
      all: "All",
      attention: "Needs a look",
      when: "When",
      then: "Then",
      source: {
        schedule: "At set times",
        webhook: "A service calls",
        event: "Timon event"
      },
      action: {
        task: "Agent task",
        notify: "Notification",
        todo: "TO DO idea",
        workflow: "Workflow",
        webhook: "Call out",
        script: "Script"
      }
    },
    groups: {
      attention: "Needs a look",
      schedule: "At set times",
      webhook: "When a service calls",
      event: "When something happens"
    },
    when: {
      minutes: "Every {n, plural, one {minute} other {# minutes}}",
      hourly: "Every hour",
      hourlyAt: "Every hour at :{minute}",
      hours: "Every {n, plural, one {hour} other {# hours}}",
      hoursAt: "Every {n, plural, one {hour} other {# hours}} at :{minute}",
      daily: "Every day at {times}",
      weekdays: "Monday to Friday at {times}",
      weekends: "Weekends at {times}",
      weekly: "Every {days} at {times}",
      monthly: "On day {days} of each month at {times}",
      cron: "Schedule {expr}",
      noSchedule: "No schedule",
      github: "When GitHub calls",
      gitlab: "When GitLab calls",
      webhook: "When a service calls …/{slug}",
      noEvent: "No event"
    },
    event: {
      task_done: "When a task is done",
      task_blocked: "When a task is blocked",
      mission_complete: "When a mission ends",
      agent_message: "When an agent writes",
      notification: "When a notification arrives",
      todo_done: "When a TO DO idea is done",
      todo_resolved: "When a TO DO idea gets its outcome",
      plugin: "When {event} arrives"
    },
    then: {
      task: "task for {agent}",
      notify: "notification",
      todo: "TO DO idea",
      workflow: "workflow",
      webhook: "call to {host}",
      script: "runs {command}",
      nothing: "nothing",
      more: "{text} and {n, plural, one {# more} other {# more}}"
    },
    attention: {
      waiting: "Set up by {agent}: it waits for you to switch it on.",
      failed: "The last run failed {when}.",
      rejected: "The last call was refused {when} (signature or token)."
    },
    tag: {
      script: "script to approve",
      unavailable: "cannot fire",
      waiting: "waiting for you",
      failed: "last run failed",
      rejected: "call refused"
    },
    sheet: {
      back: "All triggers",
      pause: "Pause",
      resume: "Switch on",
      active: "Active",
      routine: "routine",
      switchOn: "Switch it on",
      when: "When",
      if: "If",
      then: "Then",
      zone: "time zone {tz}",
      machineZone: "this machine's time",
      next: "next: {when}",
      calls: "A service calls this address",
      newSecret: "new secret",
      loopback: "Timon listens on this machine only. To be called from the internet, it needs a tunnel or a reverse proxy you set up yourself.",
      runs: "Latest runs",
      noRuns: "No run yet.",
      exit: "exit code {code}",
      journal: "Full journal",
      anyOf: "When any of these holds:",
      allOf: "When all of these hold:",
      advancedFilter: "Advanced conditions (JSON)",
      project: "Project {project}",
      edit: "Edit",
      test: "Test",
      newSigningSecret: "New signing secret",
      delete: "Delete",
      empty: "Pick a trigger to see what it does.",
      start: "Your triggers will show here."
    },
    agenda: {
      title: "Upcoming runs",
      hint: "The schedules over the next {days} days, in the order they run.",
      none: "No schedule runs in the coming days.",
      today: "Today, {date}",
      tomorrow: "Tomorrow, {date}",
      paused: "{count, plural, one {Paused, will not run:} other {Paused, will not run:}}",
      anytime: "At any time",
      anytimeHint: "Calls from a service and events inside Timon.",
      noOthers: "No webhook or event trigger."
    },
    picker: {
      mode: "Repeat",
      modes: {
        minutes: "Every few minutes",
        hours: "Every few hours",
        daily: "Every day",
        weekly: "Some days of the week",
        monthly: "Once a month",
        cron: "Cron expression"
      },
      at: "at",
      timeN: "Time {n}",
      removeTime: "Remove time {n}",
      addTime: "time",
      everyMinutes: "Every how many minutes",
      minutes: "minutes",
      everyHours: "Every how many hours",
      hoursAtMinute: "hours, at minute",
      minute: "Minute of the hour",
      onDay: "on day",
      day: "Day of the month",
      days: "Days of the week",
      cron: "Cron expression",
      next: "Next: {runs}",
      noNext: "No run in the next two months.",
      problems: {
        times_minutes: "Several times must share their minutes (9:00 and 13:00, not 9:00 and 13:30). Use a cron expression otherwise.",
        times_empty: "Add a time.",
        days_empty: "Pick at least one day.",
        cron_invalid: "Five fields: minute, hour, day of month, month, day of week.",
        every_range: "Out of range."
      }
    },
    routine: {
      more: "Project and MCP servers"
    }
  },
  confirmDialog: {
    convert: "Convert",
    delete: "Delete",
    renew: "Renew"
  },
  workflows: {
    convertConfirm: "Convert this routine to a workflow? The routine will be disabled, not deleted.",
    convertToWorkflow: "Convert to workflow"
  },
  nav: {
    triggers: "Triggers"
  }
};

// ../triggers/locales/es.json
var es_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Este evento de complemento no está registrado actualmente.",
      owner_not_an_account: "Este disparador no pertenece a ninguna cuenta que pueda recibir eventos de complementos.",
      owner_cannot_use_plugin: "El propietario del disparador no puede usar este complemento."
    },
    title: "Disparadores",
    redirecting: "La página Rutinas ahora es la pestaña Rutinas de Disparadores…",
    loopback: {
      none: "Una ruta sin autenticación solo responde a llamadas hechas en este equipo, directamente al daemon: nunca la expongas mediante un túnel."
    },
    loading: "Cargando…",
    forbidden: "Tu cuenta no puede gestionar disparadores (permiso triggers:manage).",
    loadFailed: "No se pudieron cargar los disparadores: {error}",
    deleteConfirm: "¿Eliminar el disparador «{name}»? Su diario se elimina con él.",
    deleted: "Disparador eliminado",
    copyUrl: "Copiar la dirección del webhook",
    urlCopied: "Dirección copiada",
    copyFailed: "No se pudo copiar: el portapapeles lo rechazó.",
    byAgent: "por {agent}",
    auth: {
      github: "Firma de GitHub",
      gitlab: "Token de GitLab",
      standard: "Standard Webhooks",
      generic: "Firma de Timon",
      none: "Sin autenticación"
    },
    events: {
      task_done: "Tarea hecha",
      task_blocked: "Tarea bloqueada",
      mission_complete: "Misión terminada",
      agent_message: "Mensaje de agente",
      notification: "Notificación",
      todo_done: "Idea TO DO hecha",
      todo_resolved: "Resultado de idea TO DO"
    },
    actions: {
      todo: "Idea TO DO",
      task: "Tarea de agente",
      notify: "Notificación",
      workflow: "Ejecutar un workflow",
      webhook: "Webhook (enviar)",
      script: "Script (ejecutar)"
    },
    sources: {
      schedule: "programación",
      webhook: "webhook",
      event: "evento"
    },
    saved: "Disparador guardado",
    rotateConfirm: "¿Dar a «{name}» un secreto nuevo? El actual deja de funcionar de inmediato: hay que actualizar al remitente.",
    rotateFailed: "El daemon no devolvió ningún secreto",
    rotateOutboundConfirm: "¿Dar a «{name}» un secreto de firma nuevo? El receptor rechaza sus llamadas hasta que tenga el nuevo.",
    scriptApproval: {
      unapproved: "Script no aprobado",
      changed: "Script modificado desde su aprobación",
      reapprove: "Volver a aprobar",
      confirm: "¿Aprobar el script de «{name}» tal como está ahora? Sus próximas ejecuciones usarán estos archivos.",
      done: "Script aprobado"
    },
    secret: {
      title: "Secreto del webhook",
      outboundTitle: "Secreto de firma de las llamadas que envía",
      howtoOutbound: 'Pégalo en el servicio receptor: cada llamada lleva webhook-id, webhook-timestamp y webhook-signature (Standard Webhooks, HMAC-SHA256 de "id.timestamp.body" con este secreto whsec_). No es el secreto de ningún webhook que reciba Timon.',
      once: "Cópialo ahora: no se volverá a mostrar. Si lo pierdes, da al webhook uno nuevo.",
      label: "Secreto (oculto)",
      copy: "Copiar el secreto",
      copied: "Secreto copiado",
      copyFailed: "No se pudo copiar: el secreto se muestra aquí, seleccionado; cópialo a mano (Ctrl+C / ⌘C) antes de cerrar.",
      revealedLabel: "Secreto (visible porque la copia falló)",
      done: "Ya lo copié",
      howto: {
        github: "GitHub: Settings del repositorio → Webhooks → Add webhook. Payload URL: la dirección de abajo, content type application/json, Secret: este.",
        gitlab: "GitLab: Settings → Webhooks. URL: la dirección de abajo, Secret token: este. GitLab lo envía tal cual, así que una llamada capturada puede reproducirse: prefiere un esquema firmado cuando el remitente lo ofrezca.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): pega este secreto de firma (whsec_…) en los ajustes del endpoint del proveedor.",
        generic: 'Tu propio remitente: envía X-Timon-Timestamp (segundos Unix) y X-Timon-Signature: sha256=<HMAC-SHA256 en hexadecimal de "timestamp.body" con este secreto>. Las llamadas de más de 5 minutos se rechazan.',
        none: "Sin secreto: esta ruta solo responde a llamadas hechas en este equipo."
      }
    },
    editor: {
      newTitle: "Nuevo disparador de tipo {source}",
      editTitle: "Editar disparador de tipo {source}",
      create: "Crear disparador",
      refused: "Rechazado por el daemon: {error}",
      discardPrompt: "¿Descartar tus cambios en este disparador?",
      keepEditing: "Seguir editando",
      discard: "Descartar",
      name: "Nombre *",
      namePlaceholder: {
        schedule: "Resumen semanal",
        webhook: "Issues de GitHub",
        event: "Alerta de tareas bloqueadas"
      },
      tz: "Zona horaria (opcional)",
      tzHint: "Nombre IANA. Vacío: la zona horaria del daemon.",
      slug: "Nombre de la ruta *",
      slugHint: "Minúsculas, dígitos y guiones. Es el final de la dirección a la que llama el remitente.",
      auth: "Autenticación",
      authHint: {
        github: "X-Hub-Signature-256: HMAC del cuerpo. El secreto se genera al crear.",
        gitlab: "X-Gitlab-Token: el propio secreto, enviado en cada llamada.",
        standard: "Encabezados webhook-id, webhook-timestamp y webhook-signature, ±5 minutos.",
        generic: "X-Timon-Timestamp y X-Timon-Signature, ±5 minutos.",
        none: "Sin prueba de origen: solo se aceptan llamadas hechas en este equipo, directamente al daemon."
      },
      event: "Evento",
      advanced: "Límite de frecuencia y agrupación",
      rateLimit: "Llamadas por minuto (por defecto 30)",
      coalesceKey: "Agrupar por (ruta)",
      coalesceQuiet: "Periodo de calma (segundos)",
      coalesceMax: "Tope (segundos, opcional)",
      coalesceHint: "Una ráfaga de llamadas sobre la misma entidad ejecuta las acciones una sola vez, tras el periodo de calma; una ráfaga que nunca se calma se ejecuta igualmente al alcanzar el tope.",
      enabled: "Activado",
      noFilterForSchedule: "Una programación no recibe datos: no hay nada que filtrar. Pasa a las acciones.",
      filterMode: "Filtro",
      filterModes: {
        none: "Todas las llamadas",
        simple: "Condiciones",
        json: "JSON (avanzado)"
      },
      combine: "Ejecutar cuando",
      combineAll: "se cumplan todas las condiciones",
      combineAny: "se cumpla alguna condición",
      conditionPath: "Ruta de la condición {n}",
      conditionOp: "Operador de la condición {n}",
      conditionValue: "Valor de la condición {n}",
      removeCondition: "Quitar la condición {n}",
      caseInsensitive: "ignorar mayúsculas",
      addCondition: "+ Condición",
      ops: {
        equals: "es igual a",
        not_equals: "es distinto de",
        contains: "contiene",
        in: "es uno de",
        regex: "coincide con (regex)",
        exists: "está presente",
        missing: "está ausente"
      },
      pathHint: "Rutas con puntos dentro de los datos: issue.title, commits.0.id; headers.X-GitHub-Event lee un encabezado. «es uno de» admite valores separados por comas.",
      filterJson: "Filtro (JSON)",
      filterJsonHint: `Hojas '{"op", "path", …}' combinadas con '{"all": […]}', '{"any": […]}' o '{"not": …}'.`,
      filterIgnored: "Una llamada que el filtro rechaza recibe la respuesta «ignored» y se registra, sin ejecutar nada.",
      templateHint: "Inserta un valor de los datos con '{field.path}', p. ej. '{issue.title}'.",
      variables: "Disponibles aquí:",
      untrusted: "Los valores de los datos son una entrada no fiable: un prompt de tarea los recibe tras una advertencia, y el agente se elige aquí, nunca por los datos.",
      actionN: "Acción {n}",
      actionType: "Tipo de la acción {n}",
      webhookUrl: "Dirección (https) *",
      webhookHint: "Timon hace POST de '{type, timestamp, data}' aquí, siendo data los datos tal como se recibieron, firmados con un secreto que se muestra una sola vez al guardar. Se reintenta con espera creciente hasta 10 intentos. Todo lo que el filtro deja pasar sale de este equipo.",
      removeAction: "quitar",
      addAction: "+ Acción",
      todoText: "Idea *",
      todoNotes: "Notas",
      project: "Proyecto (slug)",
      urgency: "Urgencia",
      urgencyHint: "Solo se conserva si resulta en uno de: {list}.",
      agent: "Agente *",
      agentHint: "El agente que recibe la tarea.",
      taskType: "Tipo de tarea",
      taskTitle: "Título de la tarea",
      taskPrompt: "Prompt *",
      rawPrompt: "Este prompt se envía tal como está escrito, plantillas incluidas.",
      priority: "Prioridad",
      notifyTitle: "Título *",
      notifyBody: "Cuerpo",
      levelReport: "Informe",
      levelAlert: "Alerta",
      urgent: "Urgente",
      silentReturn: "Retorno silencioso",
      silentReturnHint: "El informe del agente se queda donde lo deja la tarea (las notas de una idea, una notificación); su retorno nunca sube al orquestador.",
      strictAgent: "Solo este agente ejecuta la tarea",
      strictAgentHint: "La tarea nunca se reasigna al agente al que el proyecto da su tipo. Si este agente no puede ejecutarla, la tarea queda bloqueada.",
      workflow: "Workflow",
      workflowHint: "Se ejecuta su versión publicada; los datos pasan a ser la entrada de la ejecución.",
      workflowUnpublished: "{name} (sin publicar)",
      workflowNode: "Empezar en",
      workflowNoEntry: "Este workflow no tiene nodo de entrada (manual, programación, webhook o evento) desde el que empezar.",
      workflowsOff: "El módulo Workflows está desactivado: esta acción no hace nada hasta que lo vuelvas a activar.",
      scriptNote: "Ejecuta un programa en este equipo, sin agente ni modelo: una ejecución no cuesta ningún token. Solo tú puedes configurarlo; un agente nunca puede.",
      scriptCommand: "Programa *",
      scriptCommandHint: "Un nombre del PATH, una ruta absoluta o una ruta relativa a la carpeta. Sin shell: para usar una, escríbela explícitamente (bash, luego -c y la línea como argumentos).",
      scriptArgs: "Argumentos",
      scriptArgsHint: "Uno por línea, pasados tal cual. Nunca se inserta nada de los datos.",
      scriptCwd: "Carpeta *",
      scriptCwdHint: "Ruta absoluta dentro de un proyecto registrado. El programa se ejecuta ahí.",
      scriptEnv: "Secretos a inyectar",
      scriptEnvHint: "Nombres de secretos del almacén, separados por comas (modo inyección, asignados globalmente o a este proyecto). Sus valores nunca aparecen en el diario.",
      scriptTimeout: "Límite de tiempo (s)",
      scriptNotify: "Avisarme si falla",
      scriptOverlap: "Permitir que una ejecución empiece mientras la anterior sigue en curso",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "Rutas con puntos en los datos del evento: payload.id, payload.items.0.name; id y event leen el sobre. «es uno de» admite valores separados por comas.",
      templateHintPlugin: "Inserta un valor del evento con {example}: los valores están en payload.",
      payloadUnlisted: "Este complemento no enumera sus campos: búscalos en payload, por ejemplo {example}."
    },
    errors: {
      name: "Pon un nombre al disparador.",
      cron: "Introduce una expresión cron.",
      slug: "Nombre de la ruta: minúsculas, dígitos y guiones, empezando por una letra o un dígito.",
      rateLimit: "Llamadas por minuto: un número entero mayor que cero.",
      coalesceQuiet: "Periodo de calma: entre 0,5 y 3600 segundos.",
      coalesceMax: "Tope: entre 0,5 y 86400 segundos, o vacío.",
      path: "Ruta no válida: {path}",
      value: "Condición sobre {path}: introduce un valor.",
      filterJson: "El filtro no es un objeto JSON válido.",
      noAction: "Añade al menos una acción.",
      todoText: "Acción {n}: la idea necesita un texto.",
      webhookUrl: "Acción {n}: una dirección https, sin nombre de usuario ni contraseña.",
      taskAgent: "Acción {n}: elige un agente.",
      taskPrompt: "Acción {n}: la tarea necesita un prompt.",
      notifyTitle: "Acción {n}: la notificación necesita un título.",
      workflowTarget: "Acción {n}: elige un workflow y el nodo en el que empieza.",
      scriptCommand: "Acción {n}: indica el programa que se ejecutará.",
      scriptCwd: "Acción {n}: la carpeta debe ser una ruta absoluta.",
      scriptEnv: "Acción {n}: «{name}» no es un nombre de secreto (A-Z, 0-9, _).",
      scriptTimeout: "Acción {n}: el límite de tiempo es un número entero de segundos, de 1 a {max}."
    },
    status: {
      received: "recibido",
      ignored: "ignorado",
      duplicate: "duplicado",
      coalesced: "agrupado",
      error: "error",
      rejected: "rechazado",
      test: "prueba",
      dry_run: "simulación"
    },
    test: {
      title: "Enviar un ejemplo — {name}",
      payload: "Datos (JSON, pegados)",
      headers: "Encabezados (JSON, opcional)",
      schedule: "Una programación no tiene datos: el ejemplo usa la hora del clic.",
      execute: "Ejecutar de verdad las acciones",
      dryRunHint: "Simulación: muestra lo que crearían las acciones, sin crear nada.",
      executeHint: "Las acciones se ejecutan de verdad y la llamada queda registrada en el diario como prueba.",
      send: "Enviar el ejemplo",
      badPayload: "Los datos no son un JSON válido.",
      badHeaders: `Encabezados: un objeto JSON de valores de texto, p. ej. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "El filtro rechaza estos datos: no se ejecutaría nada.",
      done: "creado ({id})",
      payloadPlugin: "Payload del evento (JSON, pegado)",
      payloadPluginHint: "Este JSON es el payload del evento: {example} en las acciones lee aquí ese campo."
    },
    journal: {
      title: "Diario — {name}",
      hint: "Las últimas llamadas: recibidas, ignoradas por el filtro, error, duplicadas (repetición o reintento ya visto)…",
      refresh: "Actualizar",
      empty: "Aún no hay ninguna llamada.",
      payload: "Datos recibidos",
      scriptExit: "código de salida {code}",
      scriptTimedOut: "detenido al alcanzar su límite de tiempo",
      scriptNotStarted: "no se inició",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Error: {field}",
      taskTitle: "Clasificar {field}",
      notifyTitle: "{field} está bloqueado"
    }
  },
  routinesPage: {
    edit: "Editar rutina",
    new: "Nueva rutina",
    close: "Cerrar",
    name: "Nombre *",
    namePlaceholder: "Copia de seguridad diaria, auditoría semanal…",
    prompt: "Prompt / descripción de la tarea *",
    promptPlaceholder: "Lo que debe hacer el agente en cada ejecución",
    agent: "Agente *",
    taskType: "Tipo de tarea",
    project: "Proyecto (slug, opcional)",
    enabled: "Activada",
    strictAgent: "Solo este agente ejecuta sus tareas",
    strictAgentHint: "Sus tareas nunca se reasignan al agente al que el proyecto da su tipo. Se acepta el orquestador del proyecto; un agente con otro rol, no.",
    mcpServers: "Servidores MCP de cada tarea",
    mcpServersHint: "Una tarea empieza sin servidor MCP: elige los que el agente necesita en cada ejecución.",
    noMcpServers: "Ningún servidor MCP configurado",
    cancel: "Cancelar",
    saving: "Guardando…",
    creating: "Creando…",
    save: "Guardar",
    create: "Crear rutina",
    updated: "Rutina actualizada",
    created: "Rutina creada",
    failed: "Error: {status}",
    conversionFailed: "La conversión falló",
    workflowCreated: "Workflow creado"
  },
  triggersView: {
    subtitle: "Lo que Timon hace por sí solo: a horas fijas, cuando un servicio lo llama o cuando ocurre algo dentro de Timon.",
    search: "Buscar",
    empty: "Aún no se ejecuta nada por sí solo. Crea una rutina para dar una tarea a un agente a horas fijas, o un webhook para que un servicio deje trabajo en Timon.",
    noMatch: "No hay coincidencias.",
    paused: "En pausa",
    neverCalled: "Nunca llamado",
    neverRun: "Nunca ejecutado",
    nextIn: "próximo {when}",
    lastAt: "último {when}",
    views: {
      label: "Vista",
      list: "Lista",
      agenda: "Próximas ejecuciones"
    },
    new: {
      button: "Nuevo",
      routine: "A horas fijas, una tarea para un agente",
      routineHint: "Una rutina: cada ejecución abre una tarea Kanban.",
      schedule: "A horas fijas, otra acción",
      scheduleHint: "Una notificación, una idea TO DO, un workflow, un script…",
      webhook: "Cuando un servicio llama a Timon",
      webhookHint: "Un webhook: GitHub, GitLab, Stripe, tu sitio…",
      event: "Cuando ocurre algo en Timon",
      eventHint: "Una tarea se cierra, una misión termina, un agente escribe…"
    },
    filters: {
      label: "Filtros",
      all: "Todos",
      attention: "Por revisar",
      when: "Cuando",
      then: "Entonces",
      source: {
        schedule: "A horas fijas",
        webhook: "Llama un servicio",
        event: "Evento de Timon"
      },
      action: {
        task: "Tarea de agente",
        notify: "Notification",
        todo: "Idea TO DO",
        workflow: "Workflow",
        webhook: "Llamada saliente",
        script: "Script"
      }
    },
    groups: {
      attention: "Por revisar",
      schedule: "A horas fijas",
      webhook: "Cuando llama un servicio",
      event: "Cuando ocurre algo"
    },
    when: {
      minutes: "Cada {n, plural, one {minuto} other {# minutos}}",
      hourly: "Cada hora",
      hourlyAt: "Cada hora en el minuto :{minute}",
      hours: "Cada {n, plural, one {hora} other {# horas}}",
      hoursAt: "Cada {n, plural, one {hora} other {# horas}} en el minuto :{minute}",
      daily: "Todos los días a las {times}",
      weekdays: "De lunes a viernes a las {times}",
      weekends: "Fines de semana a las {times}",
      weekly: "Cada {days} a las {times}",
      monthly: "El día {days} de cada mes a las {times}",
      cron: "Horario {expr}",
      noSchedule: "Sin horario",
      github: "Cuando llama GitHub",
      gitlab: "Cuando llama GitLab",
      webhook: "Cuando un servicio llama a …/{slug}",
      noEvent: "Sin evento"
    },
    event: {
      task_done: "Cuando una tarea se completa",
      task_blocked: "Cuando una tarea se bloquea",
      mission_complete: "Cuando una misión termina",
      agent_message: "Cuando un agente escribe",
      notification: "Cuando llega una notificación",
      todo_done: "Cuando una idea TO DO se completa",
      todo_resolved: "Cuando una idea TO DO recibe su resultado",
      plugin: "Cuando llega {event}"
    },
    then: {
      task: "tarea para {agent}",
      notify: "notification",
      todo: "Idea TO DO",
      workflow: "workflow",
      webhook: "llamada a {host}",
      script: "ejecuta {command}",
      nothing: "nada",
      more: "{text} y {n, plural, one {# más} other {# más}}"
    },
    attention: {
      waiting: "Configurado por {agent}: espera a que lo actives.",
      failed: "La última ejecución falló {when}.",
      rejected: "La última llamada se rechazó {when} (firma o token)."
    },
    tag: {
      script: "script por aprobar",
      unavailable: "no puede activarse",
      waiting: "te espera",
      failed: "última ejecución fallida",
      rejected: "llamada rechazada"
    },
    sheet: {
      back: "Todos los disparadores",
      pause: "Pausar",
      resume: "Activar",
      active: "Activo",
      routine: "routine",
      switchOn: "Activarlo",
      when: "Cuando",
      if: "Si",
      then: "Entonces",
      zone: "zona horaria {tz}",
      machineZone: "hora de esta máquina",
      next: "próximo: {when}",
      calls: "Un servicio llama a esta dirección",
      newSecret: "nuevo secreto",
      loopback: "Timon solo escucha en esta máquina. Para que lo llamen desde internet, necesita un túnel o un proxy inverso que configures tú.",
      runs: "Últimas ejecuciones",
      noRuns: "Aún no hay ejecuciones.",
      exit: "código de salida {code}",
      journal: "Registro completo",
      anyOf: "Cuando se cumple alguna de estas:",
      allOf: "Cuando se cumplen todas estas:",
      advancedFilter: "Condiciones avanzadas (JSON)",
      project: "Proyecto {project}",
      edit: "Editar",
      test: "Probar",
      newSigningSecret: "Nuevo secreto de firma",
      delete: "Eliminar",
      empty: "Elige un disparador para ver qué hace.",
      start: "Tus disparadores aparecerán aquí."
    },
    agenda: {
      title: "Próximas ejecuciones",
      hint: "Los horarios de los próximos {days} días, en el orden en que se ejecutan.",
      none: "Ningún horario se ejecuta en los próximos días.",
      today: "Hoy, {date}",
      tomorrow: "Mañana, {date}",
      paused: "{count, plural, one {En pausa, no se ejecutará:} other {En pausa, no se ejecutarán:}}",
      anytime: "En cualquier momento",
      anytimeHint: "Llamadas de un servicio y eventos dentro de Timon.",
      noOthers: "Ningún disparador de webhook o de evento."
    },
    picker: {
      mode: "Repetición",
      modes: {
        minutes: "Cada pocos minutos",
        hours: "Cada pocas horas",
        daily: "Todos los días",
        weekly: "Algunos días de la semana",
        monthly: "Una vez al mes",
        cron: "Expresión cron"
      },
      at: "a las",
      timeN: "Hora {n}",
      removeTime: "Quitar la hora {n}",
      addTime: "hora",
      everyMinutes: "Cada cuántos minutos",
      minutes: "minutes",
      everyHours: "Cada cuántas horas",
      hoursAtMinute: "horas, en el minuto",
      minute: "Minuto de la hora",
      onDay: "el día",
      day: "Día del mes",
      days: "Días de la semana",
      cron: "Expresión cron",
      next: "Próximas: {runs}",
      noNext: "Ninguna ejecución en los próximos dos meses.",
      problems: {
        times_minutes: "Varias horas deben compartir los minutos (9:00 y 13:00, no 9:00 y 13:30). Si no, usa una expresión cron.",
        times_empty: "Añade una hora.",
        days_empty: "Elige al menos un día.",
        cron_invalid: "Cinco campos: minuto, hora, día del mes, mes, día de la semana.",
        every_range: "Fuera de rango."
      }
    },
    routine: {
      more: "Proyecto y servidores MCP"
    }
  },
  confirmDialog: {
    convert: "Convertir",
    delete: "Eliminar",
    renew: "Renovar"
  },
  workflows: {
    convertConfirm: "¿Convertir esta rutina en un workflow? La rutina se desactivará, no se eliminará.",
    convertToWorkflow: "Convertir en workflow"
  },
  nav: {
    triggers: "Disparadores"
  }
};

// ../triggers/locales/fr.json
var fr_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Le plugin qui publie cet événement est désactivé ou désinstallé. Le trigger repart tout seul dès que le plugin revient.",
      owner_not_an_account: "Ce trigger n’appartient à aucun compte : il ne peut pas recevoir d’événements de plugin.",
      owner_cannot_use_plugin: "Le compte propriétaire de ce trigger n’a pas le droit d’utiliser ce plugin : il ne peut pas recevoir ses événements."
    },
    title: "Triggers",
    redirecting: "Les routines sont désormais sur la page Triggers…",
    loopback: {
      none: "Une route sans authentification ne répond qu'aux appels faits depuis cette machine, directement au daemon : ne l'expose jamais derrière un tunnel."
    },
    loading: "Chargement…",
    forbidden: "Ton compte ne peut pas gérer les triggers (permission triggers:manage).",
    loadFailed: "Impossible de charger les triggers : {error}",
    deleteConfirm: "Supprimer le trigger « {name} » ? Son journal part avec lui.",
    deleted: "Trigger supprimé",
    copyUrl: "Copier l'adresse du webhook",
    urlCopied: "Adresse copiée",
    copyFailed: "Échec de la copie : le presse-papiers l’a refusée.",
    byAgent: "par {agent}",
    auth: {
      github: "Signature GitHub",
      gitlab: "Jeton GitLab",
      standard: "Standard Webhooks",
      generic: "Signature Timon",
      none: "Sans authentification"
    },
    events: {
      task_done: "Task terminée",
      task_blocked: "Task bloquée",
      mission_complete: "Mission terminée",
      agent_message: "Message d'agent",
      notification: "Notification",
      todo_done: "Idée TO DO terminée",
      todo_resolved: "Issue d’une idée TO DO"
    },
    actions: {
      todo: "Idée TO DO",
      task: "Task d'agent",
      notify: "Notification",
      workflow: "Lancer un workflow",
      webhook: "Webhook (envoi)",
      script: "Script (exécuter)"
    },
    sources: {
      schedule: "planifié",
      webhook: "webhook",
      event: "d'événement"
    },
    saved: "Trigger enregistré",
    rotateConfirm: "Donner un nouveau secret à « {name} » ? L'actuel cesse de marcher aussitôt : il faudra mettre l'émetteur à jour.",
    rotateFailed: "Le daemon n'a pas renvoyé de secret",
    rotateOutboundConfirm: "Donner un nouveau secret de signature à « {name} » ? Le destinataire refuse ses appels tant qu'il n'a pas le nouveau.",
    scriptApproval: {
      unapproved: "Script non approuvé",
      changed: "Script modifié depuis son approbation",
      reapprove: "Ré-approuver",
      confirm: "Approuver le script de « {name} » tel qu'il est maintenant ? Ses prochaines exécutions utiliseront ces fichiers.",
      done: "Script approuvé"
    },
    secret: {
      title: "Secret du webhook",
      outboundTitle: "Secret de signature des appels envoyés",
      howtoOutbound: "Colle-le dans le service destinataire : chaque appel porte webhook-id, webhook-timestamp et webhook-signature (Standard Webhooks, HMAC-SHA256 de « id.timestamp.corps » avec ce secret whsec_). Ce n'est le secret d'aucun webhook que Timon reçoit.",
      once: "Copie-le maintenant : il ne sera plus jamais affiché. Perdu, il se remplace par un nouveau.",
      label: "Secret (masqué)",
      copy: "Copier le secret",
      copied: "Secret copié",
      copyFailed: "Échec de la copie : le secret est affiché ici, sélectionné — copie-le à la main (Ctrl+C / ⌘C) avant de fermer.",
      revealedLabel: "Secret (affiché car la copie a échoué)",
      done: "Je l'ai copié",
      howto: {
        github: "GitHub : Settings du dépôt → Webhooks → Add webhook. Payload URL : l'adresse ci-dessous, content type application/json, Secret : celui-ci.",
        gitlab: "GitLab : Settings → Webhooks. URL : l'adresse ci-dessous, Secret token : celui-ci. GitLab l'envoie tel quel, un appel intercepté peut donc être rejoué : préfère un schéma signé quand l'émetteur en propose un.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…) : colle ce secret de signature (whsec_…) dans les réglages de l'endpoint chez le fournisseur.",
        generic: "Ton propre émetteur : envoie X-Timon-Timestamp (secondes Unix) et X-Timon-Signature: sha256=<HMAC-SHA256 hexadécimal de « timestamp.body » avec ce secret>. Un appel de plus de 5 minutes est refusé.",
        none: "Pas de secret : cette route ne répond qu'aux appels faits depuis cette machine."
      }
    },
    editor: {
      newTitle: "Nouveau trigger {source}",
      editTitle: "Modifier le trigger {source}",
      create: "Créer le trigger",
      refused: "Refusé par le daemon : {error}",
      discardPrompt: "Abandonner vos modifications de ce trigger ?",
      keepEditing: "Continuer l'édition",
      discard: "Abandonner",
      name: "Nom *",
      namePlaceholder: {
        schedule: "Bilan hebdomadaire",
        webhook: "Issues GitHub",
        event: "Alerte sur les tasks bloquées"
      },
      tz: "Fuseau horaire (facultatif)",
      tzHint: "Nom IANA. Vide : le fuseau du daemon.",
      slug: "Nom de la route *",
      slugHint: "Minuscules, chiffres et tirets. Il termine l'adresse que l'émetteur appelle.",
      auth: "Authentification",
      authHint: {
        github: "X-Hub-Signature-256 : HMAC du corps. Le secret est généré à la création.",
        gitlab: "X-Gitlab-Token : le secret lui-même, envoyé à chaque appel.",
        standard: "En-têtes webhook-id, webhook-timestamp et webhook-signature, ±5 minutes.",
        generic: "X-Timon-Timestamp et X-Timon-Signature, ±5 minutes.",
        none: "Aucune preuve d'origine : seuls les appels faits depuis cette machine, directement au daemon, sont acceptés."
      },
      event: "Événement",
      advanced: "Limite de débit et regroupement",
      rateLimit: "Appels par minute (30 par défaut)",
      coalesceKey: "Regrouper sur (chemin)",
      coalesceQuiet: "Période de calme (secondes)",
      coalesceMax: "Plafond (secondes, facultatif)",
      coalesceHint: "Une rafale d'appels sur la même entité lance les actions une seule fois, après la période de calme ; une rafale qui ne se calme jamais part quand même une fois le plafond atteint.",
      enabled: "Actif",
      noFilterForSchedule: "Un horaire ne reçoit aucun payload : il n'y a rien à filtrer. Passe aux actions.",
      filterMode: "Filtre",
      filterModes: {
        none: "Tous les appels",
        simple: "Conditions",
        json: "JSON (avancé)"
      },
      combine: "Lancer quand",
      combineAll: "toutes les conditions sont vraies",
      combineAny: "une condition au moins est vraie",
      conditionPath: "Chemin de la condition {n}",
      conditionOp: "Opérateur de la condition {n}",
      conditionValue: "Valeur de la condition {n}",
      removeCondition: "Retirer la condition {n}",
      caseInsensitive: "ignorer la casse",
      addCondition: "+ Condition",
      ops: {
        equals: "vaut",
        not_equals: "diffère de",
        contains: "contient",
        in: "fait partie de",
        regex: "correspond à (regex)",
        exists: "est présent",
        missing: "est absent"
      },
      pathHint: "Chemins pointés dans le payload : issue.title, commits.0.id ; headers.X-GitHub-Event lit un en-tête. « fait partie de » prend des valeurs séparées par des virgules.",
      filterJson: "Filtre (JSON)",
      filterJsonHint: `Des feuilles '{"op", "path", …}' combinées par '{"all": […]}', '{"any": […]}' ou '{"not": …}'.`,
      filterIgnored: "Un appel écarté par le filtre reçoit la réponse « ignored » et part au journal, sans rien lancer.",
      templateHint: "Insère une valeur du payload avec '{champ.chemin}', par exemple '{issue.title}'.",
      variables: "Disponibles ici :",
      untrusted: "Les valeurs du payload sont des entrées non fiables : un prompt de task les reçoit derrière un avertissement, et l'agent se choisit ici, jamais dans le payload.",
      actionN: "Action {n}",
      actionType: "Type de l'action {n}",
      webhookUrl: "Adresse (https) *",
      webhookHint: "Timon y envoie en POST '{type, timestamp, data}', data étant la charge reçue, signée avec un secret affiché une seule fois à l'enregistrement. Nouvel essai avec délai croissant, 10 tentatives au plus. Tout ce que le filtre laisse passer sort de cette machine.",
      removeAction: "retirer",
      addAction: "+ Action",
      todoText: "Idée *",
      todoNotes: "Notes",
      project: "Projet (slug)",
      urgency: "Urgence",
      urgencyHint: "Gardée seulement si elle vaut l'une de : {list}.",
      agent: "Agent *",
      agentHint: "L'agent qui reçoit la task.",
      taskType: "Type de task",
      taskTitle: "Titre de la task",
      taskPrompt: "Prompt *",
      rawPrompt: "Ce prompt part tel qu'écrit, gabarits compris.",
      priority: "Priorité",
      notifyTitle: "Titre *",
      notifyBody: "Corps",
      levelReport: "Rapport",
      levelAlert: "Alerte",
      urgent: "Urgente",
      silentReturn: "Retour silencieux",
      silentReturnHint: "Le rapport de l'agent reste là où la task le place (notes d'une idée, notification) ; son retour ne remonte jamais à l'orchestrateur.",
      strictAgent: "Seul cet agent exécute la task",
      strictAgentHint: "La task n'est jamais réattribuée à l'agent auquel le projet confie son type. Si cet agent ne peut pas l'exécuter, elle reste bloquée.",
      workflow: "Workflow",
      workflowHint: "Sa version publiée s’exécute ; le payload devient l’entrée du run.",
      workflowUnpublished: "{name} (non publié)",
      workflowNode: "Démarrer à",
      workflowNoEntry: "Ce workflow n’a aucun nœud d’entrée (manuel, horaire, webhook ou événement) par où démarrer.",
      workflowsOff: "Le module Workflows est éteint : cette action ne fait rien tant qu’il n’est pas rallumé.",
      scriptNote: "Lance un programme sur cette machine, sans agent ni modèle : un passage ne coûte aucun token. Vous seul pouvez le configurer, jamais un agent.",
      scriptCommand: "Programme *",
      scriptCommandHint: "Un nom présent dans le PATH, un chemin absolu, ou un chemin relatif au dossier. Pas de shell : pour en utiliser un, écrivez-le (bash, puis -c et la ligne en arguments).",
      scriptArgs: "Arguments",
      scriptArgsHint: "Un par ligne, passés tels quels. Rien d'un payload n'y est jamais inséré.",
      scriptCwd: "Dossier *",
      scriptCwdHint: "Chemin absolu dans un projet enregistré. Le programme s'y exécute.",
      scriptEnv: "Secrets à injecter",
      scriptEnvHint: "Noms de secrets du coffre, séparés par des virgules (mode inject, accordés globalement ou à ce projet). Leurs valeurs n'apparaissent jamais dans le journal.",
      scriptTimeout: "Durée max (s)",
      scriptNotify: "M'alerter en cas d'échec",
      scriptOverlap: "Autoriser une exécution pendant que la précédente tourne encore",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "Chemins pointés dans les données de l'événement : payload.id, payload.items.0.name ; id et event lisent l'enveloppe. « fait partie de » prend des valeurs séparées par des virgules.",
      templateHintPlugin: "Insère une valeur de l'événement avec {example} : les valeurs sont sous payload.",
      payloadUnlisted: "Ce plugin ne liste pas ses champs : cherche-les sous payload, par exemple {example}."
    },
    errors: {
      name: "Donne un nom au trigger.",
      cron: "Saisis une expression cron.",
      slug: "Nom de route : minuscules, chiffres et tirets, en commençant par une lettre ou un chiffre.",
      rateLimit: "Appels par minute : un entier supérieur à zéro.",
      coalesceQuiet: "Période de calme : entre 0,5 et 3600 secondes.",
      coalesceMax: "Plafond : entre 0,5 et 86400 secondes, ou vide.",
      path: "Chemin invalide : {path}",
      value: "Condition sur {path} : saisis une valeur.",
      filterJson: "Le filtre n'est pas un objet JSON valide.",
      noAction: "Ajoute au moins une action.",
      todoText: "Action {n} : l'idée a besoin d'un texte.",
      webhookUrl: "Action {n} : une adresse https, sans identifiant ni mot de passe.",
      taskAgent: "Action {n} : choisis un agent.",
      taskPrompt: "Action {n} : la task a besoin d'un prompt.",
      notifyTitle: "Action {n} : la notification a besoin d'un titre.",
      workflowTarget: "Action {n} : choisissez un workflow et le nœud où il démarre.",
      scriptCommand: "Action {n} : indiquez le programme à lancer.",
      scriptCwd: "Action {n} : le dossier doit être un chemin absolu.",
      scriptEnv: "Action {n} : « {name} » n'est pas un nom de secret (A-Z, 0-9, _).",
      scriptTimeout: "Action {n} : la durée max est un nombre entier de secondes, de 1 à {max}."
    },
    status: {
      received: "reçu",
      ignored: "ignoré",
      duplicate: "doublon",
      coalesced: "regroupé",
      error: "erreur",
      rejected: "refusé",
      test: "test",
      dry_run: "à blanc"
    },
    test: {
      title: "Envoyer un exemple — {name}",
      payload: "Payload (JSON, collé)",
      headers: "En-têtes (JSON, facultatif)",
      schedule: "Un horaire n'a pas de payload : l'exemple prend l'heure du clic.",
      execute: "Lancer vraiment les actions",
      dryRunHint: "Essai à blanc : montre ce que les actions créeraient, sans rien créer.",
      executeHint: "Les actions s'exécutent pour de vrai et l'appel entre au journal comme un test.",
      send: "Envoyer l'exemple",
      badPayload: "Le payload n'est pas un JSON valide.",
      badHeaders: `En-têtes : un objet JSON de valeurs texte, par exemple '{"X-GitHub-Event": "issues"}'.`,
      ignored: "Le filtre écarte ce payload : rien ne serait lancé.",
      done: "créé ({id})",
      payloadPlugin: "Payload de l’événement (JSON, collé)",
      payloadPluginHint: "Ce JSON est le payload de l’événement : {example} dans les actions lit ce champ ici."
    },
    journal: {
      title: "Journal — {name}",
      hint: "Les derniers appels : reçu, ignoré par le filtre, erreur, doublon (rejeu ou nouvel essai déjà vu)…",
      refresh: "Actualiser",
      empty: "Aucun appel pour l'instant.",
      payload: "Payload reçu",
      scriptExit: "code de sortie {code}",
      scriptTimedOut: "arrêté à sa durée max",
      scriptNotStarted: "n'a pas démarré",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Bug : {field}",
      taskTitle: "Trier {field}",
      notifyTitle: "{field} est bloquée"
    }
  },
  routinesPage: {
    edit: "Modifier la routine",
    new: "Nouvelle routine",
    close: "Fermer",
    name: "Nom *",
    namePlaceholder: "Sauvegarde quotidienne, audit hebdomadaire…",
    prompt: "Prompt / description de la task *",
    promptPlaceholder: "Ce que l'agent doit faire à chaque passage",
    agent: "Agent *",
    taskType: "Type de task",
    project: "Projet (slug, facultatif)",
    enabled: "Active",
    strictAgent: "Seul cet agent exécute ses tâches",
    strictAgentHint: "Ses tâches ne sont jamais réattribuées à l'agent auquel le projet confie leur type. L'orchestrateur du projet est accepté ; un agent qui tient un autre rôle ne l'est pas.",
    mcpServers: "Serveurs MCP de chaque tâche",
    mcpServersHint: "Une tâche démarre sans serveur MCP : choisissez ceux dont l'agent a besoin à chaque exécution.",
    noMcpServers: "Aucun serveur MCP configuré",
    cancel: "Annuler",
    saving: "Enregistrement…",
    creating: "Création…",
    save: "Enregistrer",
    create: "Créer la routine",
    updated: "Routine mise à jour",
    created: "Routine créée",
    failed: "Échec : {status}",
    conversionFailed: "Échec de la conversion",
    workflowCreated: "Workflow créé"
  },
  triggersView: {
    subtitle: "Ce que Timon fait tout seul : à heure fixe, quand un service l'appelle, ou quand il se passe quelque chose dans Timon.",
    search: "Rechercher",
    empty: "Rien ne tourne encore tout seul. Créez une routine pour confier une tâche à un agent à heure fixe, ou un webhook pour qu'un service dépose du travail dans Timon.",
    noMatch: "Aucun résultat.",
    paused: "En pause",
    neverCalled: "Jamais appelé",
    neverRun: "Jamais lancé",
    nextIn: "prochain {when}",
    lastAt: "dernier {when}",
    views: {
      label: "Vue",
      list: "Liste",
      agenda: "Prochains passages"
    },
    new: {
      button: "Nouveau",
      routine: "À heure fixe, une tâche pour un agent",
      routineHint: "Une routine : chaque passage ouvre une tâche Kanban.",
      schedule: "À heure fixe, une autre action",
      scheduleHint: "Une notification, une idée TO DO, un workflow, un script…",
      webhook: "Quand un service appelle Timon",
      webhookHint: "Un webhook : GitHub, GitLab, Stripe, votre site…",
      event: "Quand il se passe quelque chose dans Timon",
      eventHint: "Une tâche se termine, une mission s'achève, un agent écrit…"
    },
    filters: {
      label: "Filtres",
      all: "Tous",
      attention: "À regarder",
      when: "Quand",
      then: "Alors",
      source: {
        schedule: "À heure fixe",
        webhook: "Appel d'un service",
        event: "Événement Timon"
      },
      action: {
        task: "Tâche d'agent",
        notify: "Notification",
        todo: "Idée TO DO",
        workflow: "Workflow",
        webhook: "Appel sortant",
        script: "Script"
      }
    },
    groups: {
      attention: "À regarder",
      schedule: "À heure fixe",
      webhook: "Quand un service appelle",
      event: "Quand il se passe quelque chose"
    },
    when: {
      minutes: "Toutes les {n, plural, one {minutes} other {# minutes}}",
      hourly: "Toutes les heures",
      hourlyAt: "Toutes les heures à :{minute}",
      hours: "Toutes les {n, plural, one {heures} other {# heures}}",
      hoursAt: "Toutes les {n, plural, one {heures} other {# heures}} à :{minute}",
      daily: "Chaque jour à {times}",
      weekdays: "Du lundi au vendredi à {times}",
      weekends: "Le week-end à {times}",
      weekly: "Chaque {days} à {times}",
      monthly: "Le {days} de chaque mois à {times}",
      cron: "Horaire {expr}",
      noSchedule: "Sans horaire",
      github: "Quand GitHub appelle",
      gitlab: "Quand GitLab appelle",
      webhook: "Quand un service appelle …/{slug}",
      noEvent: "Sans événement"
    },
    event: {
      task_done: "Quand une tâche se termine",
      task_blocked: "Quand une tâche est bloquée",
      mission_complete: "Quand une mission s'achève",
      agent_message: "Quand un agent écrit",
      notification: "Quand une notification arrive",
      todo_done: "Quand une idée TO DO est faite",
      todo_resolved: "Quand une idée TO DO a son issue",
      plugin: "Quand {event} arrive"
    },
    then: {
      task: "tâche pour {agent}",
      notify: "notification",
      todo: "idée TO DO",
      workflow: "workflow",
      webhook: "appel à {host}",
      script: "lance {command}",
      nothing: "rien",
      more: "{text} et {n, plural, one {# autre} other {# autres}}"
    },
    attention: {
      waiting: "Préparé par {agent} : il attend que vous l'activiez.",
      failed: "Le dernier passage a échoué {when}.",
      rejected: "Le dernier appel a été refusé {when} (signature ou jeton)."
    },
    tag: {
      script: "script à approuver",
      unavailable: "ne peut pas se déclencher",
      waiting: "attend votre accord",
      failed: "dernier passage en échec",
      rejected: "appel refusé"
    },
    sheet: {
      back: "Tous les triggers",
      pause: "Mettre en pause",
      resume: "Activer",
      active: "Actif",
      routine: "routine",
      switchOn: "L'activer",
      when: "Quand",
      if: "Si",
      then: "Alors",
      zone: "fuseau {tz}",
      machineZone: "heure de cette machine",
      next: "prochain : {when}",
      calls: "Un service appelle cette adresse",
      newSecret: "nouveau secret",
      loopback: "Timon n'écoute que sur cette machine. Pour être appelé depuis internet, il lui faut un tunnel ou un reverse proxy que vous mettez en place.",
      runs: "Derniers passages",
      noRuns: "Aucun passage pour l'instant.",
      exit: "code de sortie {code}",
      journal: "Tout le journal",
      anyOf: "Quand l'une de ces conditions est vraie :",
      allOf: "Quand toutes ces conditions sont vraies :",
      advancedFilter: "Conditions avancées (JSON)",
      project: "Projet {project}",
      edit: "Modifier",
      test: "Tester",
      newSigningSecret: "Nouveau secret de signature",
      delete: "Supprimer",
      empty: "Choisissez un trigger pour voir ce qu'il fait.",
      start: "Vos triggers s'afficheront ici."
    },
    agenda: {
      title: "Prochains passages",
      hint: "Les horaires des {days} prochains jours, dans l'ordre où ils tournent.",
      none: "Aucun passage prévu dans les prochains jours.",
      today: "Aujourd'hui, {date}",
      tomorrow: "Demain, {date}",
      paused: "{count, plural, one {En pause, ne tournera pas :} other {En pause, ne tourneront pas :}}",
      anytime: "À tout moment",
      anytimeHint: "Les appels d'un service et les événements de Timon.",
      noOthers: "Aucun webhook ni trigger d'événement."
    },
    picker: {
      mode: "Répétition",
      modes: {
        minutes: "Toutes les quelques minutes",
        hours: "Toutes les quelques heures",
        daily: "Chaque jour",
        weekly: "Certains jours de la semaine",
        monthly: "Une fois par mois",
        cron: "Expression cron"
      },
      at: "à",
      timeN: "Heure {n}",
      removeTime: "Retirer l'heure {n}",
      addTime: "heure",
      everyMinutes: "Toutes les combien de minutes",
      minutes: "minutes",
      everyHours: "Toutes les combien d'heures",
      hoursAtMinute: "heures, à la minute",
      minute: "Minute de l'heure",
      onDay: "le",
      day: "Jour du mois",
      days: "Jours de la semaine",
      cron: "Expression cron",
      next: "Prochains : {runs}",
      noNext: "Aucun passage dans les deux prochains mois.",
      problems: {
        times_minutes: "Plusieurs heures doivent avoir les mêmes minutes (9:00 et 13:00, pas 9:00 et 13:30). Sinon, écrivez une expression cron.",
        times_empty: "Ajoutez une heure.",
        days_empty: "Choisissez au moins un jour.",
        cron_invalid: "Cinq champs : minute, heure, jour du mois, mois, jour de la semaine.",
        every_range: "Valeur hors limites."
      }
    },
    routine: {
      more: "Projet et serveurs MCP"
    }
  },
  confirmDialog: {
    convert: "Convertir",
    delete: "Supprimer",
    renew: "Renouveler"
  },
  workflows: {
    convertConfirm: "Convertir cette routine en workflow ? La routine sera désactivée, pas supprimée.",
    convertToWorkflow: "Convertir en workflow"
  },
  nav: {
    triggers: "Triggers"
  }
};

// ../triggers/locales/it.json
var it_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Questo evento del plugin non è attualmente registrato.",
      owner_not_an_account: "Questo trigger non è associato a un account per gli eventi dei plugin.",
      owner_cannot_use_plugin: "Il proprietario del trigger non può usare questo plugin."
    },
    title: "Trigger",
    redirecting: "La pagina Routine è ora la scheda Routine dei Trigger…",
    loopback: {
      none: "Una route senza autenticazione risponde solo alle chiamate fatte su questa macchina, direttamente al daemon: non esporla mai tramite un tunnel."
    },
    loading: "Caricamento…",
    forbidden: "Il tuo account non può gestire i trigger (permesso triggers:manage).",
    loadFailed: "Impossibile caricare i trigger: {error}",
    deleteConfirm: "Eliminare il trigger “{name}”? Il suo registro viene eliminato con lui.",
    deleted: "Trigger eliminato",
    copyUrl: "Copia l’indirizzo del webhook",
    urlCopied: "Indirizzo copiato",
    copyFailed: "Copia non riuscita: gli appunti l’hanno rifiutata.",
    byAgent: "da {agent}",
    auth: {
      github: "Firma GitHub",
      gitlab: "Token GitLab",
      standard: "Standard Webhooks",
      generic: "Firma Timon",
      none: "Nessuna autenticazione"
    },
    events: {
      task_done: "Attività completata",
      task_blocked: "Attività bloccata",
      mission_complete: "Missione terminata",
      agent_message: "Messaggio dell’agente",
      notification: "Notifica",
      todo_done: "Idea TO DO completata",
      todo_resolved: "Esito di un’idea TO DO"
    },
    actions: {
      todo: "Idea TO DO",
      task: "Attività dell’agente",
      notify: "Notifica",
      workflow: "Esegui un workflow",
      webhook: "Webhook (invia)",
      script: "Script (esegui)"
    },
    sources: {
      schedule: "pianificazione",
      webhook: "webhook",
      event: "evento"
    },
    saved: "Trigger salvato",
    rotateConfirm: "Dare a “{name}” un nuovo segreto? Quello attuale smette subito di funzionare: il mittente deve essere aggiornato.",
    rotateFailed: "Il daemon non ha restituito un segreto",
    rotateOutboundConfirm: "Dare a “{name}” un nuovo segreto di firma? Il destinatario rifiuta le sue chiamate finché non ha il nuovo.",
    scriptApproval: {
      unapproved: "Script non approvato",
      changed: "Script modificato dopo l'approvazione",
      reapprove: "Approva di nuovo",
      confirm: "Approvare lo script di «{name}» così com'è ora? Le prossime esecuzioni useranno questi file.",
      done: "Script approvato"
    },
    secret: {
      title: "Segreto del webhook",
      outboundTitle: "Segreto di firma delle chiamate che invia",
      howtoOutbound: 'Incollalo nel servizio ricevente: ogni chiamata porta webhook-id, webhook-timestamp e webhook-signature (Standard Webhooks, HMAC-SHA256 di "id.timestamp.body" con questo segreto whsec_). Non è il segreto di alcun webhook che Timon riceve.',
      once: "Copialo ora: non verrà mostrato di nuovo. Se lo perdi, dai al webhook un nuovo segreto.",
      label: "Segreto (mascherato)",
      copy: "Copia il segreto",
      copied: "Segreto copiato",
      copyFailed: "Copia non riuscita: il segreto è mostrato qui, selezionato: copialo a mano (Ctrl+C / ⌘C) prima di chiudere.",
      revealedLabel: "Segreto (mostrato perché la copia è fallita)",
      done: "L’ho copiato",
      howto: {
        github: "GitHub: Settings del repository → Webhooks → Add webhook. Payload URL: l’indirizzo qui sotto, content type application/json, Secret: questo.",
        gitlab: "GitLab: Settings → Webhooks. URL: l’indirizzo qui sotto, Secret token: questo. GitLab lo invia così com’è, quindi una chiamata intercettata può essere riprodotta: preferisci uno schema firmato quando il mittente ne offre uno.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): incolla questo segreto di firma (whsec_…) nelle impostazioni dell’endpoint del provider.",
        generic: 'Il tuo mittente: invia X-Timon-Timestamp (secondi Unix) e X-Timon-Signature: sha256=<HMAC-SHA256 in esadecimale di "timestamp.body" con questo segreto>. Le chiamate più vecchie di 5 minuti vengono rifiutate.',
        none: "Nessun segreto: questa route risponde solo alle chiamate fatte su questa macchina."
      }
    },
    editor: {
      newTitle: "Nuovo trigger: {source}",
      editTitle: "Modifica il trigger: {source}",
      create: "Crea il trigger",
      refused: "Rifiutato dal daemon: {error}",
      discardPrompt: "Scartare le modifiche a questo trigger?",
      keepEditing: "Continua a modificare",
      discard: "Scarta",
      name: "Nome *",
      namePlaceholder: {
        schedule: "Riepilogo settimanale",
        webhook: "Issue di GitHub",
        event: "Avviso sulle attività bloccate"
      },
      tz: "Fuso orario (facoltativo)",
      tzHint: "Nome IANA. Vuoto: il fuso orario del daemon.",
      slug: "Nome della route *",
      slugHint: "Lettere minuscole, cifre e trattini. Chiude l’indirizzo chiamato dal mittente.",
      auth: "Autenticazione",
      authHint: {
        github: "X-Hub-Signature-256: HMAC del corpo. Il segreto viene generato alla creazione.",
        gitlab: "X-Gitlab-Token: il segreto stesso, inviato a ogni chiamata.",
        standard: "Intestazioni webhook-id, webhook-timestamp e webhook-signature, ±5 minuti.",
        generic: "X-Timon-Timestamp e X-Timon-Signature, ±5 minuti.",
        none: "Nessuna prova di origine: sono accettate solo le chiamate fatte su questa macchina, direttamente al daemon."
      },
      event: "Evento",
      advanced: "Limite di frequenza e accorpamento",
      rateLimit: "Chiamate al minuto (predefinito 30)",
      coalesceKey: "Accorpa su (percorso)",
      coalesceQuiet: "Periodo di quiete (secondi)",
      coalesceMax: "Tetto (secondi, facoltativo)",
      coalesceHint: "Una raffica di chiamate sulla stessa entità esegue le azioni una sola volta, dopo il periodo di quiete; una raffica che non si calma mai viene comunque eseguita una volta raggiunto il tetto.",
      enabled: "Attivo",
      noFilterForSchedule: "Una pianificazione non riceve alcun payload: non c’è nulla da filtrare. Passa alle azioni.",
      filterMode: "Filtro",
      filterModes: {
        none: "Ogni chiamata",
        simple: "Condizioni",
        json: "JSON (avanzato)"
      },
      combine: "Esegui quando",
      combineAll: "tutte le condizioni sono soddisfatte",
      combineAny: "almeno una condizione è soddisfatta",
      conditionPath: "Percorso della condizione {n}",
      conditionOp: "Operatore della condizione {n}",
      conditionValue: "Valore della condizione {n}",
      removeCondition: "Rimuovi la condizione {n}",
      caseInsensitive: "ignora maiuscole",
      addCondition: "+ Condizione",
      ops: {
        equals: "è uguale a",
        not_equals: "è diverso da",
        contains: "contiene",
        in: "è uno tra",
        regex: "corrisponde (regex)",
        exists: "è presente",
        missing: "è assente"
      },
      pathHint: "Percorsi con punti nel payload: issue.title, commits.0.id; headers.X-GitHub-Event legge un’intestazione. “è uno tra” accetta valori separati da virgole.",
      filterJson: "Filtro (JSON)",
      filterJsonHint: `Foglie '{"op", "path", …}' combinate con '{"all": […]}', '{"any": […]}' o '{"not": …}'.`,
      filterIgnored: "Una chiamata scartata dal filtro riceve la risposta “ignored” e viene registrata, senza eseguire nulla.",
      templateHint: "Inserisci un valore del payload con '{field.path}', per es. '{issue.title}'.",
      variables: "Disponibili qui:",
      untrusted: "I valori del payload sono input non attendibili: un prompt di attività li riceve dopo un avviso, e l’agente è scelto qui, mai dal payload.",
      actionN: "Azione {n}",
      actionType: "Tipo dell’azione {n}",
      webhookUrl: "Indirizzo (https) *",
      webhookHint: "Timon invia qui con POST '{type, timestamp, data}', dove data è il payload così come ricevuto, firmato con un segreto mostrato una sola volta al salvataggio. Ritentato con attesa crescente fino a 10 tentativi. Tutto ciò che il filtro lascia passare esce da questa macchina.",
      removeAction: "rimuovi",
      addAction: "+ Azione",
      todoText: "Idea *",
      todoNotes: "Note",
      project: "Progetto (slug)",
      urgency: "Urgenza",
      urgencyHint: "Mantenuta solo se si risolve in uno di: {list}.",
      agent: "Agente *",
      agentHint: "L’agente che riceve l’attività.",
      taskType: "Tipo di attività",
      taskTitle: "Titolo dell’attività",
      taskPrompt: "Prompt *",
      rawPrompt: "Questo prompt viene inviato così com’è scritto, modelli inclusi.",
      priority: "Priorità",
      notifyTitle: "Titolo *",
      notifyBody: "Corpo",
      levelReport: "Report",
      levelAlert: "Avviso",
      urgent: "Urgente",
      silentReturn: "Esito silenzioso",
      silentReturnHint: "Il report dell’agente resta dove lo mette l’attività (le note di un’idea, una notifica); il suo esito non risale mai all’orchestratore.",
      strictAgent: "Solo questo agente esegue l’attività",
      strictAgentHint: "L’attività non viene mai riassegnata all’agente a cui il progetto affida il suo tipo. Se questo agente non può eseguirla, l’attività resta bloccata.",
      workflow: "Workflow",
      workflowHint: "Viene eseguita la sua versione pubblicata; il payload diventa l’input dell’esecuzione.",
      workflowUnpublished: "{name} (non pubblicato)",
      workflowNode: "Inizia da",
      workflowNoEntry: "Questo workflow non ha un nodo d’ingresso (manuale, pianificazione, webhook o evento) da cui partire.",
      workflowsOff: "Il modulo Workflow è disattivato: questa azione non fa nulla finché non lo riattivi.",
      scriptNote: "Esegue un programma su questa macchina, senza agente e senza modello: un ciclo non costa alcun token. Solo tu puoi configurarlo: un agente non può mai.",
      scriptCommand: "Programma *",
      scriptCommandHint: "Un nome nel PATH, un percorso assoluto o un percorso relativo alla cartella. Nessuna shell: per usarne una, scrivila per esteso (bash, poi -c e la riga come argomenti).",
      scriptArgs: "Argomenti",
      scriptArgsHint: "Uno per riga, passati così come sono. Nulla di un payload viene mai inserito.",
      scriptCwd: "Cartella *",
      scriptCwdHint: "Percorso assoluto dentro un progetto registrato. Il programma viene eseguito lì.",
      scriptEnv: "Segreti da iniettare",
      scriptEnvHint: "Nomi di segreti dell’archivio, separati da virgole (modalità iniezione, assegnati globalmente o a questo progetto). I loro valori non compaiono mai nel registro.",
      scriptTimeout: "Limite di tempo (s)",
      scriptNotify: "Avvisami se fallisce",
      scriptOverlap: "Consenti l’avvio di un’esecuzione mentre la precedente è ancora in corso",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: 'Percorsi con punti nei dati dell’evento: payload.id, payload.items.0.name; id ed event leggono la busta. "è uno di" accetta valori separati da virgole.',
      templateHintPlugin: "Inserisci un valore dell’evento con {example}: i valori si trovano in payload.",
      payloadUnlisted: "Questo plugin non elenca i suoi campi: cercali in payload, per esempio {example}."
    },
    errors: {
      name: "Dai un nome al trigger.",
      cron: "Inserisci un’espressione cron.",
      slug: "Nome della route: lettere minuscole, cifre e trattini, a partire da una lettera o una cifra.",
      rateLimit: "Chiamate al minuto: un numero intero maggiore di zero.",
      coalesceQuiet: "Periodo di quiete: tra 0,5 e 3600 secondi.",
      coalesceMax: "Tetto: tra 0,5 e 86400 secondi, o vuoto.",
      path: "Percorso non valido: {path}",
      value: "Condizione su {path}: inserisci un valore.",
      filterJson: "Il filtro non è un oggetto JSON valido.",
      noAction: "Aggiungi almeno un’azione.",
      todoText: "Azione {n}: l’idea richiede un testo.",
      webhookUrl: "Azione {n}: un indirizzo https, senza nome utente né password.",
      taskAgent: "Azione {n}: scegli un agente.",
      taskPrompt: "Azione {n}: l’attività richiede un prompt.",
      notifyTitle: "Azione {n}: la notifica richiede un titolo.",
      workflowTarget: "Azione {n}: scegli un workflow e il nodo da cui parte.",
      scriptCommand: "Azione {n}: indica il programma da eseguire.",
      scriptCwd: "Azione {n}: la cartella deve essere un percorso assoluto.",
      scriptEnv: "Azione {n}: “{name}” non è un nome di segreto (A-Z, 0-9, _).",
      scriptTimeout: "Azione {n}: il limite di tempo è un numero intero di secondi, da 1 a {max}."
    },
    status: {
      received: "ricevuta",
      ignored: "ignorata",
      duplicate: "duplicata",
      coalesced: "accorpata",
      error: "errore",
      rejected: "rifiutata",
      test: "test",
      dry_run: "prova a vuoto"
    },
    test: {
      title: "Invia un esempio — {name}",
      payload: "Payload (JSON, incollato)",
      headers: "Intestazioni (JSON, facoltativo)",
      schedule: "Una pianificazione non ha payload: l’esempio usa l’ora del clic.",
      execute: "Esegui davvero le azioni",
      dryRunHint: "Prova a vuoto: mostra cosa creerebbero le azioni, senza creare nulla.",
      executeHint: "Le azioni vengono eseguite davvero e la chiamata è registrata nel registro come test.",
      send: "Invia l’esempio",
      badPayload: "Il payload non è un JSON valido.",
      badHeaders: `Intestazioni: un oggetto JSON di valori di testo, per es. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "Il filtro scarta questo payload: non verrebbe eseguito nulla.",
      done: "creata ({id})",
      payloadPlugin: "Payload dell’evento (JSON, incollato)",
      payloadPluginHint: "Questo JSON è il payload dell’evento: {example} nelle azioni legge qui quel campo."
    },
    journal: {
      title: "Registro — {name}",
      hint: "Le ultime chiamate: ricevute, ignorate dal filtro, errore, duplicate (riproduzione o ritentativo già visti)…",
      refresh: "Aggiorna",
      empty: "Nessuna chiamata per ora.",
      payload: "Payload ricevuto",
      scriptExit: "codice di uscita {code}",
      scriptTimedOut: "fermato al limite di tempo",
      scriptNotStarted: "non avviato",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Bug: {field}",
      taskTitle: "Smista {field}",
      notifyTitle: "{field} è bloccato"
    }
  },
  routinesPage: {
    edit: "Modifica la routine",
    new: "Nuova routine",
    close: "Chiudi",
    name: "Nome *",
    namePlaceholder: "Backup giornaliero, audit settimanale…",
    prompt: "Prompt / descrizione dell’attività *",
    promptPlaceholder: "Cosa deve fare l’agente a ogni ciclo",
    agent: "Agente *",
    taskType: "Tipo di attività",
    project: "Progetto (slug, facoltativo)",
    enabled: "Attiva",
    strictAgent: "Solo questo agente esegue le sue attività",
    strictAgentHint: "Le sue attività non vengono mai riassegnate all’agente a cui il progetto affida il loro tipo. L’orchestratore del progetto è accettato; un agente con un altro ruolo no.",
    mcpServers: "Server MCP di ogni attività",
    mcpServersHint: "Un'attività parte senza server MCP: scegli quelli di cui l'agente ha bisogno a ogni esecuzione.",
    noMcpServers: "Nessun server MCP configurato",
    cancel: "Annulla",
    saving: "Salvataggio…",
    creating: "Creazione…",
    save: "Salva",
    create: "Crea la routine",
    updated: "Routine aggiornata",
    created: "Routine creata",
    failed: "Non riuscito: {status}",
    conversionFailed: "Conversione non riuscita",
    workflowCreated: "Workflow creato"
  },
  triggersView: {
    subtitle: "Ciò che Timon fa da solo: a orari fissi, quando un servizio lo chiama o quando succede qualcosa dentro Timon.",
    search: "Cerca",
    empty: "Ancora nulla parte da solo. Crea una routine per affidare un’attività a un agente a orari fissi, o un webhook per permettere a un servizio di lasciare lavoro in Timon.",
    noMatch: "Nessun risultato.",
    paused: "In pausa",
    neverCalled: "Mai chiamato",
    neverRun: "Mai eseguito",
    nextIn: "prossimo {when}",
    lastAt: "ultimo {when}",
    views: {
      label: "Vista",
      list: "Elenco",
      agenda: "Prossime esecuzioni"
    },
    new: {
      button: "Nuovo",
      routine: "A orari fissi, un’attività per un agente",
      routineHint: "Una routine: ogni esecuzione apre un’attività Kanban.",
      schedule: "A orari fissi, un’altra azione",
      scheduleHint: "Una notifica, un’idea TO DO, un workflow, uno script…",
      webhook: "Quando un servizio chiama Timon",
      webhookHint: "Un webhook: GitHub, GitLab, Stripe, il tuo sito…",
      event: "Quando succede qualcosa in Timon",
      eventHint: "Un’attività si chiude, una missione finisce, un agente scrive…"
    },
    filters: {
      label: "Filtri",
      all: "Tutti",
      attention: "Da controllare",
      when: "Quando",
      then: "Allora",
      source: {
        schedule: "A orari fissi",
        webhook: "Chiama un servizio",
        event: "Evento Timon"
      },
      action: {
        task: "Attività per agente",
        notify: "Notification",
        todo: "Idea TO DO",
        workflow: "Workflow",
        webhook: "Chiamata in uscita",
        script: "Script"
      }
    },
    groups: {
      attention: "Da controllare",
      schedule: "A orari fissi",
      webhook: "Quando chiama un servizio",
      event: "Quando succede qualcosa"
    },
    when: {
      minutes: "Ogni {n, plural, one {minuto} other {# minuti}}",
      hourly: "Ogni ora",
      hourlyAt: "Ogni ora al minuto :{minute}",
      hours: "Ogni {n, plural, one {ora} other {# ore}}",
      hoursAt: "Ogni {n, plural, one {ora} other {# ore}} al minuto :{minute}",
      daily: "Ogni giorno alle {times}",
      weekdays: "Dal lunedì al venerdì alle {times}",
      weekends: "Nei fine settimana alle {times}",
      weekly: "Ogni {days} alle {times}",
      monthly: "Il giorno {days} di ogni mese alle {times}",
      cron: "Pianificazione {expr}",
      noSchedule: "Nessuna pianificazione",
      github: "Quando chiama GitHub",
      gitlab: "Quando chiama GitLab",
      webhook: "Quando un servizio chiama …/{slug}",
      noEvent: "Nessun evento"
    },
    event: {
      task_done: "Quando un’attività è completata",
      task_blocked: "Quando un’attività è bloccata",
      mission_complete: "Quando una missione finisce",
      agent_message: "Quando un agente scrive",
      notification: "Quando arriva una notifica",
      todo_done: "Quando un’idea TO DO è completata",
      todo_resolved: "Quando un’idea TO DO riceve il suo esito",
      plugin: "Quando arriva {event}"
    },
    then: {
      task: "attività per {agent}",
      notify: "notification",
      todo: "Idea TO DO",
      workflow: "workflow",
      webhook: "chiamata a {host}",
      script: "esegue {command}",
      nothing: "niente",
      more: "{text} e {n, plural, one {# altra} other {# altre}}"
    },
    attention: {
      waiting: "Configurato da {agent}: aspetta che tu lo attivi.",
      failed: "L’ultima esecuzione non è riuscita {when}.",
      rejected: "L’ultima chiamata è stata rifiutata {when} (firma o token)."
    },
    tag: {
      script: "script da approvare",
      unavailable: "non può attivarsi",
      waiting: "aspetta te",
      failed: "ultima esecuzione non riuscita",
      rejected: "chiamata rifiutata"
    },
    sheet: {
      back: "Tutti i trigger",
      pause: "Metti in pausa",
      resume: "Attiva",
      active: "Attivo",
      routine: "routine",
      switchOn: "Attivalo",
      when: "Quando",
      if: "Se",
      then: "Allora",
      zone: "fuso orario {tz}",
      machineZone: "ora di questa macchina",
      next: "prossimo: {when}",
      calls: "Un servizio chiama questo indirizzo",
      newSecret: "nuovo segreto",
      loopback: "Timon è in ascolto solo su questa macchina. Per essere chiamato da internet, ha bisogno di un tunnel o di un reverse proxy che configuri tu.",
      runs: "Ultime esecuzioni",
      noRuns: "Ancora nessuna esecuzione.",
      exit: "codice di uscita {code}",
      journal: "Registro completo",
      anyOf: "Quando vale una di queste:",
      allOf: "Quando valgono tutte queste:",
      advancedFilter: "Condizioni avanzate (JSON)",
      project: "Progetto {project}",
      edit: "Modifica",
      test: "Prova",
      newSigningSecret: "Nuovo segreto di firma",
      delete: "Elimina",
      empty: "Scegli un trigger per vedere che cosa fa.",
      start: "I tuoi trigger appariranno qui."
    },
    agenda: {
      title: "Prossime esecuzioni",
      hint: "Le pianificazioni dei prossimi {days} giorni, nell’ordine in cui partono.",
      none: "Nessuna pianificazione parte nei prossimi giorni.",
      today: "Oggi, {date}",
      tomorrow: "Domani, {date}",
      paused: "{count, plural, one {In pausa, non partirà:} other {In pausa, non partiranno:}}",
      anytime: "In qualsiasi momento",
      anytimeHint: "Chiamate da un servizio ed eventi dentro Timon.",
      noOthers: "Nessun trigger webhook o evento."
    },
    picker: {
      mode: "Ripetizione",
      modes: {
        minutes: "Ogni pochi minuti",
        hours: "Ogni poche ore",
        daily: "Ogni giorno",
        weekly: "Alcuni giorni della settimana",
        monthly: "Una volta al mese",
        cron: "Espressione cron"
      },
      at: "alle",
      timeN: "Orario {n}",
      removeTime: "Rimuovi l’orario {n}",
      addTime: "orario",
      everyMinutes: "Ogni quanti minuti",
      minutes: "minutes",
      everyHours: "Ogni quante ore",
      hoursAtMinute: "ore, al minuto",
      minute: "Minuto dell’ora",
      onDay: "il giorno",
      day: "Giorno del mese",
      days: "Giorni della settimana",
      cron: "Espressione cron",
      next: "Prossime: {runs}",
      noNext: "Nessuna esecuzione nei prossimi due mesi.",
      problems: {
        times_minutes: "Più orari devono avere gli stessi minuti (9:00 e 13:00, non 9:00 e 13:30). Altrimenti usa un’espressione cron.",
        times_empty: "Aggiungi un orario.",
        days_empty: "Scegli almeno un giorno.",
        cron_invalid: "Cinque campi: minuto, ora, giorno del mese, mese, giorno della settimana.",
        every_range: "Fuori intervallo."
      }
    },
    routine: {
      more: "Progetto e server MCP"
    }
  },
  confirmDialog: {
    convert: "Converti",
    delete: "Elimina",
    renew: "Rinnova"
  },
  workflows: {
    convertConfirm: "Convertire questa routine in un workflow? La routine verrà disattivata, non eliminata.",
    convertToWorkflow: "Converti in workflow"
  },
  nav: {
    triggers: "Trigger"
  }
};

// ../triggers/locales/ja.json
var ja_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "このプラグインイベントは現在登録されていません。",
      owner_not_an_account: "このトリガーにはプラグインイベントを受け取るアカウントがありません。",
      owner_cannot_use_plugin: "トリガーの所有者はこのプラグインを使用できません。"
    },
    title: "トリガー",
    redirecting: "ルーティンページは、トリガーの「ルーティン」タブになりました…",
    loopback: {
      none: "認証のないルートは、このマシン上からデーモンに直接行われた呼び出しにだけ応答します: トンネル経由で公開しないでください。"
    },
    loading: "読み込み中…",
    forbidden: "あなたのアカウントではトリガーを管理できません (権限 triggers:manage)。",
    loadFailed: "トリガーを読み込めませんでした: {error}",
    deleteConfirm: "トリガー「{name}」を削除しますか？ログも一緒に削除されます。",
    deleted: "トリガーを削除しました",
    copyUrl: "Webhook のアドレスをコピー",
    urlCopied: "アドレスをコピーしました",
    copyFailed: "コピーに失敗しました: クリップボードが拒否しました。",
    byAgent: "作成: {agent}",
    auth: {
      github: "GitHub の署名",
      gitlab: "GitLab のトークン",
      standard: "Standard Webhooks",
      generic: "Timon の署名",
      none: "認証なし"
    },
    events: {
      task_done: "タスク完了",
      task_blocked: "タスクのブロック",
      mission_complete: "ミッション終了",
      agent_message: "エージェントのメッセージ",
      notification: "通知",
      todo_done: "TO DO のアイデア完了",
      todo_resolved: "TO DO のアイデアの結果"
    },
    actions: {
      todo: "TO DO のアイデア",
      task: "エージェントのタスク",
      notify: "通知",
      workflow: "ワークフローを実行",
      webhook: "Webhook (送信)",
      script: "スクリプト (実行)"
    },
    sources: {
      schedule: "スケジュール",
      webhook: "Webhook",
      event: "イベント"
    },
    saved: "トリガーを保存しました",
    rotateConfirm: "「{name}」に新しいシークレットを設定しますか？現在のものはすぐに無効になるため、送信側を更新する必要があります。",
    rotateFailed: "デーモンがシークレットを返しませんでした",
    rotateOutboundConfirm: "「{name}」に新しい署名シークレットを設定しますか？受信側は新しいものを受け取るまで呼び出しを拒否します。",
    scriptApproval: {
      unapproved: "スクリプト未承認",
      changed: "承認後にスクリプトが変更されました",
      reapprove: "再承認",
      confirm: "「{name}」のスクリプトを現在の状態で承認しますか？次回以降の実行ではこれらのファイルが使われます。",
      done: "スクリプトを承認しました"
    },
    secret: {
      title: "Webhook のシークレット",
      outboundTitle: "送信する呼び出しの署名シークレット",
      howtoOutbound: '受信側のサービスに貼り付けてください: すべての呼び出しには webhook-id、webhook-timestamp、webhook-signature が付きます (Standard Webhooks、この whsec_ シークレットによる "id.timestamp.body" の HMAC-SHA256)。Timon が受信する Webhook のシークレットではありません。',
      once: "今すぐコピーしてください: 二度と表示されません。紛失した場合は、Webhook に新しいものを設定してください。",
      label: "シークレット (マスク済み)",
      copy: "シークレットをコピー",
      copied: "シークレットをコピーしました",
      copyFailed: "コピーに失敗しました: シークレットはここに選択状態で表示されています — 閉じる前に手動でコピーしてください (Ctrl+C / ⌘C)。",
      revealedLabel: "シークレット (コピーに失敗したため表示)",
      done: "コピーしました",
      howto: {
        github: "GitHub: リポジトリの Settings → Webhooks → Add webhook。Payload URL: 下のアドレス、content type: application/json、Secret: これ。",
        gitlab: "GitLab: Settings → Webhooks。URL: 下のアドレス、Secret token: これ。GitLab はこれをそのまま送るため、傍受された呼び出しは再送できてしまいます: 送信側が提供していれば署名方式を選んでください。",
        standard: "Standard Webhooks (Svix、Clerk、Resend…): この署名シークレット (whsec_…) をプロバイダーのエンドポイント設定に貼り付けてください。",
        generic: '独自の送信側: X-Timon-Timestamp (Unix 秒) と X-Timon-Signature: sha256=<このシークレットによる "timestamp.body" の 16 進 HMAC-SHA256> を送信してください。5 分より古い呼び出しは拒否されます。',
        none: "シークレットなし: このルートは、このマシン上で行われた呼び出しにだけ応答します。"
      }
    },
    editor: {
      newTitle: "新しい {source} トリガー",
      editTitle: "{source} トリガーを編集",
      create: "トリガーを作成",
      refused: "デーモンが拒否しました: {error}",
      discardPrompt: "このトリガーへの変更を破棄しますか？",
      keepEditing: "編集を続ける",
      discard: "破棄",
      name: "名前 *",
      namePlaceholder: {
        schedule: "週次ダイジェスト",
        webhook: "GitHub の Issue",
        event: "ブロックされたタスクのアラート"
      },
      tz: "タイムゾーン (任意)",
      tzHint: "IANA 名。空欄: デーモンのタイムゾーン。",
      slug: "ルート名 *",
      slugHint: "小文字の英字、数字、ハイフン。送信側が呼び出すアドレスの末尾になります。",
      auth: "認証",
      authHint: {
        github: "X-Hub-Signature-256: 本文の HMAC。シークレットは作成時に生成されます。",
        gitlab: "X-Gitlab-Token: シークレットそのもので、毎回の呼び出しで送信されます。",
        standard: "webhook-id、webhook-timestamp、webhook-signature ヘッダー、±5 分。",
        generic: "X-Timon-Timestamp と X-Timon-Signature、±5 分。",
        none: "送信元の証明なし: このマシン上からデーモンに直接行われた呼び出しだけを受け付けます。"
      },
      event: "イベント",
      advanced: "レート制限と集約",
      rateLimit: "1 分あたりの呼び出し数 (既定 30)",
      coalesceKey: "集約キー (パス)",
      coalesceQuiet: "静止期間 (秒)",
      coalesceMax: "上限 (秒、任意)",
      coalesceHint: "同じ対象に関する呼び出しが集中した場合、静止期間の後にアクションを 1 回だけ実行します。収まらない集中も、上限に達した時点で 1 回実行されます。",
      enabled: "有効",
      noFilterForSchedule: "スケジュールはペイロードを受け取らないため、絞り込むものはありません。アクションに進んでください。",
      filterMode: "フィルター",
      filterModes: {
        none: "すべての呼び出し",
        simple: "条件",
        json: "JSON (詳細)"
      },
      combine: "実行する条件",
      combineAll: "すべての条件に一致",
      combineAny: "いずれかの条件に一致",
      conditionPath: "条件 {n} のパス",
      conditionOp: "条件 {n} の演算子",
      conditionValue: "条件 {n} の値",
      removeCondition: "条件 {n} を削除",
      caseInsensitive: "大文字と小文字を区別しない",
      addCondition: "+ 条件",
      ops: {
        equals: "等しい",
        not_equals: "等しくない",
        contains: "含む",
        in: "いずれかである",
        regex: "一致する (正規表現)",
        exists: "存在する",
        missing: "存在しない"
      },
      pathHint: "ペイロード内のドット区切りのパス: issue.title、commits.0.id。headers.X-GitHub-Event でヘッダーを読みます。「いずれかである」はカンマ区切りの値を受け取ります。",
      filterJson: "フィルター (JSON)",
      filterJsonHint: `'{"op", "path", …}' のリーフを '{"all": […]}'、'{"any": […]}'、'{"not": …}' で組み合わせます。`,
      filterIgnored: "フィルターで除外された呼び出しには「ignored」と応答し、何も実行せずに記録します。",
      templateHint: "ペイロードの値は '{field.path}' で挿入します (例: '{issue.title}')。",
      variables: "ここで使えるもの:",
      untrusted: "ペイロードの値は信頼できない入力です: タスクのプロンプトには警告付きで渡され、エージェントはペイロードではなくここで選ばれます。",
      actionN: "アクション {n}",
      actionType: "アクション {n} の種類",
      webhookUrl: "アドレス (https) *",
      webhookHint: "Timon はここに '{type, timestamp, data}' を POST します。data は受信したままのペイロードで、保存時に一度だけ表示されるシークレットで署名されます。最大 10 回まで間隔を空けて再試行します。フィルターを通過したものはすべてこのマシンから送信されます。",
      removeAction: "削除",
      addAction: "+ アクション",
      todoText: "アイデア *",
      todoNotes: "メモ",
      project: "プロジェクト (スラッグ)",
      urgency: "緊急度",
      urgencyHint: "次のいずれかになる場合のみ保持されます: {list}。",
      agent: "エージェント *",
      agentHint: "タスクを受け取るエージェント。",
      taskType: "タスクの種類",
      taskTitle: "タスクのタイトル",
      taskPrompt: "プロンプト *",
      rawPrompt: "このプロンプトは、テンプレートも含めて書いたとおりに送信されます。",
      priority: "優先度",
      notifyTitle: "タイトル *",
      notifyBody: "本文",
      levelReport: "レポート",
      levelAlert: "アラート",
      urgent: "緊急",
      silentReturn: "報告を静かに",
      silentReturnHint: "エージェントの報告はタスクが置く場所 (アイデアのメモ、通知) に残り、オーケストレーターには上がりません。",
      strictAgent: "このエージェントだけがタスクを実行する",
      strictAgentHint: "プロジェクトがこの種類のタスクを任せているエージェントに割り当て直されることはありません。このエージェントが実行できない場合、タスクはブロックされたままになります。",
      workflow: "ワークフロー",
      workflowHint: "公開バージョンが実行され、ペイロードが実行の入力になります。",
      workflowUnpublished: "{name} (未公開)",
      workflowNode: "開始ノード",
      workflowNoEntry: "このワークフローには開始できるエントリーノード (手動、スケジュール、Webhook、イベント) がありません。",
      workflowsOff: "ワークフローモジュールがオフです: 再びオンにするまで、このアクションは何もしません。",
      scriptNote: "このマシンでプログラムを実行します。エージェントもモデルも使わないため、実行してもトークンを消費しません。設定できるのはあなただけで、エージェントにはできません。",
      scriptCommand: "プログラム *",
      scriptCommandHint: "PATH 上の名前、絶対パス、またはフォルダーからの相対パス。シェルは使いません: 使う場合は明示してください (bash、続いて引数として -c と 1 行)。",
      scriptArgs: "引数",
      scriptArgsHint: "1 行に 1 つ、そのまま渡されます。ペイロードの内容が挿入されることはありません。",
      scriptCwd: "フォルダー *",
      scriptCwdHint: "登録済みプロジェクト内の絶対パス。プログラムはそこで実行されます。",
      scriptEnv: "注入するシークレット",
      scriptEnvHint: "保管庫のシークレット名をカンマ区切りで (注入モード、グローバルまたはこのプロジェクトに付与済み)。値がログに表示されることはありません。",
      scriptTimeout: "時間制限 (秒)",
      scriptNotify: "失敗したら通知する",
      scriptOverlap: "前回の実行中でも次の実行の開始を許可する",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "イベントデータ内のドット区切りのパス: payload.id、payload.items.0.name。idとeventはエンベロープを読み取ります。「次のいずれか」には、カンマ区切りで値を指定します。",
      templateHintPlugin: "{example}でイベントの値を挿入します。値はpayloadの下にあります。",
      payloadUnlisted: "このプラグインはフィールドの一覧を公開していません。{example}のように、payloadの下を探してください。"
    },
    errors: {
      name: "トリガーに名前を付けてください。",
      cron: "cron 式を入力してください。",
      slug: "ルート名: 小文字の英字、数字、ハイフンで、英字または数字から始めてください。",
      rateLimit: "1 分あたりの呼び出し数: 0 より大きい整数。",
      coalesceQuiet: "静止期間: 0.5〜3600 秒。",
      coalesceMax: "上限: 0.5〜86400 秒、または空欄。",
      path: "無効なパス: {path}",
      value: "{path} の条件: 値を入力してください。",
      filterJson: "フィルターが有効な JSON オブジェクトではありません。",
      noAction: "少なくとも 1 つのアクションを追加してください。",
      todoText: "アクション {n}: アイデアにはテキストが必要です。",
      webhookUrl: "アクション {n}: ユーザー名やパスワードを含まない https アドレス。",
      taskAgent: "アクション {n}: エージェントを選んでください。",
      taskPrompt: "アクション {n}: タスクにはプロンプトが必要です。",
      notifyTitle: "アクション {n}: 通知にはタイトルが必要です。",
      workflowTarget: "アクション {n}: ワークフローと開始ノードを選んでください。",
      scriptCommand: "アクション {n}: 実行するプログラムを指定してください。",
      scriptCwd: "アクション {n}: フォルダーは絶対パスである必要があります。",
      scriptEnv: "アクション {n}: 「{name}」はシークレット名ではありません (A-Z、0-9、_)。",
      scriptTimeout: "アクション {n}: 時間制限は 1〜{max} の整数 (秒) です。"
    },
    status: {
      received: "受信",
      ignored: "無視",
      duplicate: "重複",
      coalesced: "集約",
      error: "エラー",
      rejected: "拒否",
      test: "テスト",
      dry_run: "ドライラン"
    },
    test: {
      title: "サンプルを送信 — {name}",
      payload: "ペイロード (JSON、貼り付け)",
      headers: "ヘッダー (JSON、任意)",
      schedule: "スケジュールにはペイロードがありません: サンプルはクリックした時刻を使います。",
      execute: "アクションを実際に実行",
      dryRunHint: "ドライラン: アクションが作成するものを表示し、何も作成しません。",
      executeHint: "アクションは実際に実行され、呼び出しはテストとしてログに記録されます。",
      send: "サンプルを送信",
      badPayload: "ペイロードが有効な JSON ではありません。",
      badHeaders: `ヘッダー: テキスト値の JSON オブジェクト (例: '{"X-GitHub-Event": "issues"}')。`,
      ignored: "フィルターがこのペイロードを除外します: 何も実行されません。",
      done: "作成しました ({id})",
      payloadPlugin: "イベントのペイロード(貼り付けたJSON)",
      payloadPluginHint: "このJSONがイベントのペイロードです。アクション内の{example}は、ここのそのフィールドを読み取ります。"
    },
    journal: {
      title: "ログ — {name}",
      hint: "最近の呼び出し: 受信、フィルターで無視、エラー、重複 (既に見た再送や再試行)…",
      refresh: "更新",
      empty: "呼び出しはまだありません。",
      payload: "受信したペイロード",
      scriptExit: "終了コード {code}",
      scriptTimedOut: "時間制限で停止",
      scriptNotStarted: "開始しませんでした",
      scriptDuration: "{s} 秒"
    },
    samples: {
      todoText: "バグ: {field}",
      taskTitle: "{field}を振り分ける",
      notifyTitle: "{field}がブロックされています"
    }
  },
  routinesPage: {
    edit: "ルーティンを編集",
    new: "新しいルーティン",
    close: "閉じる",
    name: "名前 *",
    namePlaceholder: "毎日のバックアップ、毎週の監査…",
    prompt: "プロンプト / タスクの説明 *",
    promptPlaceholder: "実行のたびにエージェントが行うこと",
    agent: "エージェント *",
    taskType: "タスクの種類",
    project: "プロジェクト (スラッグ、任意)",
    enabled: "有効",
    strictAgent: "このエージェントだけがタスクを実行する",
    strictAgentHint: "プロジェクトがその種類のタスクを任せているエージェントに割り当て直されることはありません。プロジェクトのオーケストレーターは指定できますが、ほかの役割のエージェントは指定できません。",
    mcpServers: "各タスクの MCP サーバー",
    mcpServersHint: "タスクは MCP サーバーなしで開始します。各実行でエージェントが必要とするものを選んでください。",
    noMcpServers: "MCP サーバーが設定されていません",
    cancel: "キャンセル",
    saving: "保存中…",
    creating: "作成中…",
    save: "保存",
    create: "ルーティンを作成",
    updated: "ルーティンを更新しました",
    created: "ルーティンを作成しました",
    failed: "失敗しました: {status}",
    conversionFailed: "変換に失敗しました",
    workflowCreated: "ワークフローを作成しました"
  },
  triggersView: {
    subtitle: "Timonが自動で行うこと: 決まった時刻に、サービスから呼び出されたとき、またはTimon内で何かが起きたとき。",
    search: "検索",
    empty: "自動で動くものはまだありません。決まった時刻にエージェントへタスクを渡すルーティンか、サービスがTimonに作業を渡せるWebhookを作成してください。",
    noMatch: "一致するものはありません。",
    paused: "一時停止中",
    neverCalled: "呼び出しなし",
    neverRun: "実行なし",
    nextIn: "次回 {when}",
    lastAt: "前回 {when}",
    views: {
      label: "表示",
      list: "リスト",
      agenda: "今後の実行"
    },
    new: {
      button: "新規",
      routine: "決まった時刻に、エージェントへタスクを渡す",
      routineHint: "ルーティン: 実行のたびにKanbanタスクを作成します。",
      schedule: "決まった時刻に、別のアクションを行う",
      scheduleHint: "通知、TO DOのアイデア、ワークフロー、スクリプト…",
      webhook: "サービスがTimonを呼び出したとき",
      webhookHint: "Webhook: GitHub、GitLab、Stripe、自分のサイト…",
      event: "Timonで何かが起きたとき",
      eventHint: "タスクが閉じる、ミッションが終わる、エージェントが書き込む…"
    },
    filters: {
      label: "フィルター",
      all: "すべて",
      attention: "要確認",
      when: "いつ",
      then: "実行内容",
      source: {
        schedule: "決まった時刻",
        webhook: "サービスからの呼び出し",
        event: "Timonのイベント"
      },
      action: {
        task: "エージェントのタスク",
        notify: "Notification",
        todo: "TO DOのアイデア",
        workflow: "Workflow",
        webhook: "外部への呼び出し",
        script: "Script"
      }
    },
    groups: {
      attention: "要確認",
      schedule: "決まった時刻",
      webhook: "サービスが呼び出したとき",
      event: "何かが起きたとき"
    },
    when: {
      minutes: "{n, plural, =1 {毎分} other {#分ごと}}",
      hourly: "毎時",
      hourlyAt: "毎時{minute}分",
      hours: "{n, plural, =1 {毎時} other {#時間ごと}}",
      hoursAt: "{n, plural, =1 {毎時} other {#時間ごと}}、{minute}分",
      daily: "毎日{times}",
      weekdays: "月曜から金曜の{times}",
      weekends: "週末の{times}",
      weekly: "毎週{days}の{times}",
      monthly: "毎月{days}日の{times}",
      cron: "スケジュール {expr}",
      noSchedule: "スケジュールなし",
      github: "GitHubが呼び出したとき",
      gitlab: "GitLabが呼び出したとき",
      webhook: "サービスが…/{slug}を呼び出したとき",
      noEvent: "イベントなし"
    },
    event: {
      task_done: "タスクが完了したとき",
      task_blocked: "タスクがブロックされたとき",
      mission_complete: "ミッションが終わったとき",
      agent_message: "エージェントが書き込んだとき",
      notification: "通知が届いたとき",
      todo_done: "TO DOのアイデアが完了したとき",
      todo_resolved: "TO DOのアイデアの結果が決まったとき",
      plugin: "{event}が届いたとき"
    },
    then: {
      task: "{agent}へのタスク",
      notify: "notification",
      todo: "TO DOのアイデア",
      workflow: "workflow",
      webhook: "{host}への呼び出し",
      script: "{command}を実行",
      nothing: "なし",
      more: "{text}、{n, plural, other {ほか#件}}"
    },
    attention: {
      waiting: "{agent}が設定しました。オンにされるのを待っています。",
      failed: "前回の実行は{when}に失敗しました。",
      rejected: "前回の呼び出しは{when}に拒否されました(署名またはトークン)。"
    },
    tag: {
      script: "承認待ちのスクリプト",
      unavailable: "起動できません",
      waiting: "対応待ち",
      failed: "前回の実行に失敗",
      rejected: "呼び出しを拒否"
    },
    sheet: {
      back: "すべてのトリガー",
      pause: "一時停止",
      resume: "オンにする",
      active: "有効",
      routine: "routine",
      switchOn: "今すぐオンにする",
      when: "いつ",
      if: "条件",
      then: "実行内容",
      zone: "タイムゾーン {tz}",
      machineZone: "このマシンの時刻",
      next: "次回: {when}",
      calls: "サービスがこのアドレスを呼び出します",
      newSecret: "新しいシークレット",
      loopback: "Timonはこのマシンだけで待ち受けています。インターネットから呼び出すには、トンネルまたはリバースプロキシを自分で設定する必要があります。",
      runs: "最近の実行",
      noRuns: "実行はまだありません。",
      exit: "終了コード {code}",
      journal: "すべての履歴",
      anyOf: "次のいずれかに当てはまるとき:",
      allOf: "次のすべてに当てはまるとき:",
      advancedFilter: "高度な条件(JSON)",
      project: "プロジェクト {project}",
      edit: "編集",
      test: "テスト",
      newSigningSecret: "新しい署名シークレット",
      delete: "削除",
      empty: "トリガーを選ぶと、その動作が表示されます。",
      start: "トリガーはここに表示されます。"
    },
    agenda: {
      title: "今後の実行",
      hint: "今後{days}日間のスケジュールを、実行順に表示します。",
      none: "今後数日間に実行されるスケジュールはありません。",
      today: "今日、{date}",
      tomorrow: "明日、{date}",
      paused: "{count, plural, other {一時停止中のため実行されません:}}",
      anytime: "随時",
      anytimeHint: "サービスからの呼び出しと、Timon内のイベント。",
      noOthers: "Webhookやイベントのトリガーはありません。"
    },
    picker: {
      mode: "繰り返し",
      modes: {
        minutes: "数分ごと",
        hours: "数時間ごと",
        daily: "毎日",
        weekly: "特定の曜日",
        monthly: "月に1回",
        cron: "Cron式"
      },
      at: "時刻",
      timeN: "時刻 {n}",
      removeTime: "時刻 {n}を削除",
      addTime: "時刻",
      everyMinutes: "何分ごとか",
      minutes: "minutes",
      everyHours: "何時間ごとか",
      hoursAtMinute: "時間ごと、分:",
      minute: "毎時の何分か",
      onDay: "日:",
      day: "月の何日か",
      days: "曜日",
      cron: "Cron式",
      next: "次回: {runs}",
      noNext: "今後2か月間に実行はありません。",
      problems: {
        times_minutes: "複数の時刻は分をそろえる必要があります(9:00と13:00は可、9:00と13:30は不可)。そろえられない場合はCron式を使ってください。",
        times_empty: "時刻を追加してください。",
        days_empty: "1日以上選んでください。",
        cron_invalid: "5つのフィールド: 分、時、日、月、曜日。",
        every_range: "範囲外です。"
      }
    },
    routine: {
      more: "プロジェクトとMCPサーバー"
    }
  },
  confirmDialog: {
    convert: "変換",
    delete: "削除",
    renew: "更新"
  },
  workflows: {
    convertConfirm: "このルーティンをワークフローに変換しますか？ルーティンは削除されず、無効になります。",
    convertToWorkflow: "ワークフローに変換"
  },
  nav: {
    triggers: "トリガー"
  }
};

// ../triggers/locales/ko.json
var ko_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "이 플러그인 이벤트는 현재 등록되어 있지 않습니다.",
      owner_not_an_account: "이 트리거에는 플러그인 이벤트를 수신할 계정이 없습니다.",
      owner_cannot_use_plugin: "트리거 소유자는 이 플러그인을 사용할 수 없습니다."
    },
    title: "트리거",
    redirecting: "루틴 페이지는 이제 트리거의 루틴 탭입니다…",
    loopback: {
      none: "인증 없는 경로는 이 컴퓨터에서 데몬으로 직접 한 호출에만 응답합니다: 절대 터널로 노출하지 마세요."
    },
    loading: "불러오는 중…",
    forbidden: "계정으로 트리거를 관리할 수 없습니다 (권한 triggers:manage).",
    loadFailed: "트리거를 불러올 수 없습니다: {error}",
    deleteConfirm: '트리거 "{name}"을(를) 삭제하시겠습니까? 로그도 함께 삭제됩니다.',
    deleted: "트리거가 삭제되었습니다",
    copyUrl: "webhook 주소 복사",
    urlCopied: "주소가 복사되었습니다",
    copyFailed: "복사 실패: 클립보드가 거부했습니다.",
    byAgent: "작성: {agent}",
    auth: {
      github: "GitHub 서명",
      gitlab: "GitLab 토큰",
      standard: "Standard Webhooks",
      generic: "Timon 서명",
      none: "인증 없음"
    },
    events: {
      task_done: "작업 완료",
      task_blocked: "작업 차단됨",
      mission_complete: "미션 끝남",
      agent_message: "에이전트 메시지",
      notification: "알림",
      todo_done: "TO DO 아이디어 완료",
      todo_resolved: "TO DO 아이디어 결과"
    },
    actions: {
      todo: "TO DO 아이디어",
      task: "에이전트 작업",
      notify: "알림",
      workflow: "워크플로 실행",
      webhook: "Webhook (전송)",
      script: "스크립트 (실행)"
    },
    sources: {
      schedule: "일정",
      webhook: "webhook",
      event: "이벤트"
    },
    saved: "트리거가 저장되었습니다",
    rotateConfirm: '"{name}"에 새 시크릿을 지정하시겠습니까? 현재 시크릿은 즉시 작동을 멈추므로 발신자를 업데이트해야 합니다.',
    rotateFailed: "데몬이 시크릿을 반환하지 않았습니다",
    rotateOutboundConfirm: '"{name}"에 새 서명 시크릿을 지정하시겠습니까? 수신자는 새 시크릿을 받을 때까지 호출을 거부합니다.',
    scriptApproval: {
      unapproved: "스크립트 미승인",
      changed: "승인 후 스크립트가 변경됨",
      reapprove: "다시 승인",
      confirm: '"{name}"의 스크립트를 현재 상태로 승인할까요? 다음 실행부터 이 파일을 사용합니다.',
      done: "스크립트를 승인했습니다"
    },
    secret: {
      title: "Webhook 시크릿",
      outboundTitle: "보내는 호출의 서명 시크릿",
      howtoOutbound: '수신 서비스에 붙여넣으세요: 모든 호출에는 webhook-id, webhook-timestamp, webhook-signature가 붙습니다(Standard Webhooks, 이 whsec_ 시크릿으로 만든 "id.timestamp.body"의 HMAC-SHA256). Timon이 받는 webhook의 시크릿이 아닙니다.',
      once: "지금 복사하세요: 다시 표시되지 않습니다. 잃어버리면 webhook에 새 시크릿을 지정하세요.",
      label: "시크릿 (가려짐)",
      copy: "시크릿 복사",
      copied: "시크릿이 복사되었습니다",
      copyFailed: "복사 실패: 시크릿이 여기에 선택된 상태로 표시됩니다 — 닫기 전에 직접 복사하세요 (Ctrl+C / ⌘C).",
      revealedLabel: "시크릿 (복사에 실패해 표시됨)",
      done: "복사했습니다",
      howto: {
        github: "GitHub: 저장소 Settings → Webhooks → Add webhook. Payload URL: 아래 주소, content type: application/json, Secret: 이 값.",
        gitlab: "GitLab: Settings → Webhooks. URL: 아래 주소, Secret token: 이 값. GitLab은 이를 그대로 보내므로 가로챈 호출이 재전송될 수 있습니다: 발신자가 제공한다면 서명 방식을 선택하세요.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): 이 서명 시크릿(whsec_…)을 공급자의 엔드포인트 설정에 붙여넣으세요.",
        generic: '직접 만든 발신자: X-Timon-Timestamp(Unix 초)와 X-Timon-Signature: sha256=<이 시크릿으로 만든 "timestamp.body"의 16진 HMAC-SHA256>을 보내세요. 5분보다 오래된 호출은 거부됩니다.',
        none: "시크릿 없음: 이 경로는 이 컴퓨터에서 한 호출에만 응답합니다."
      }
    },
    editor: {
      newTitle: "새 {source} 트리거",
      editTitle: "{source} 트리거 편집",
      create: "트리거 만들기",
      refused: "데몬이 거부함: {error}",
      discardPrompt: "이 트리거의 변경 사항을 버리시겠습니까?",
      keepEditing: "계속 편집",
      discard: "버리기",
      name: "이름 *",
      namePlaceholder: {
        schedule: "주간 요약",
        webhook: "GitHub 이슈",
        event: "차단된 작업 경고"
      },
      tz: "시간대 (선택 사항)",
      tzHint: "IANA 이름. 비우면 데몬의 시간대.",
      slug: "경로 이름 *",
      slugHint: "소문자, 숫자, 하이픈. 발신자가 호출하는 주소의 끝부분이 됩니다.",
      auth: "인증",
      authHint: {
        github: "X-Hub-Signature-256: 본문의 HMAC. 시크릿은 만들 때 생성됩니다.",
        gitlab: "X-Gitlab-Token: 시크릿 자체로, 호출할 때마다 전송됩니다.",
        standard: "webhook-id, webhook-timestamp, webhook-signature 헤더, ±5분.",
        generic: "X-Timon-Timestamp와 X-Timon-Signature, ±5분.",
        none: "출처 증명 없음: 이 컴퓨터에서 데몬으로 직접 한 호출만 받습니다."
      },
      event: "이벤트",
      advanced: "속도 제한 및 병합",
      rateLimit: "분당 호출 수 (기본 30)",
      coalesceKey: "병합 기준 (경로)",
      coalesceQuiet: "조용한 기간 (초)",
      coalesceMax: "상한 (초, 선택 사항)",
      coalesceHint: "같은 대상에 대한 호출이 몰리면 조용한 기간 뒤에 동작을 한 번만 실행합니다. 가라앉지 않는 몰림도 상한에 도달하면 한 번 실행합니다.",
      enabled: "사용",
      noFilterForSchedule: "일정은 페이로드를 받지 않으므로 필터할 것이 없습니다. 동작으로 넘어가세요.",
      filterMode: "필터",
      filterModes: {
        none: "모든 호출",
        simple: "조건",
        json: "JSON (고급)"
      },
      combine: "실행 조건",
      combineAll: "모든 조건이 일치할 때",
      combineAny: "조건 중 하나라도 일치할 때",
      conditionPath: "조건 {n}의 경로",
      conditionOp: "조건 {n}의 연산자",
      conditionValue: "조건 {n}의 값",
      removeCondition: "조건 {n} 제거",
      caseInsensitive: "대소문자 무시",
      addCondition: "+ 조건",
      ops: {
        equals: "같음",
        not_equals: "다름",
        contains: "포함",
        in: "다음 중 하나",
        regex: "일치 (정규식)",
        exists: "있음",
        missing: "없음"
      },
      pathHint: '페이로드 안의 점으로 구분된 경로: issue.title, commits.0.id. headers.X-GitHub-Event는 헤더를 읽습니다. "다음 중 하나"는 쉼표로 구분된 값을 받습니다.',
      filterJson: "필터 (JSON)",
      filterJsonHint: `'{"op", "path", …}' 리프를 '{"all": […]}', '{"any": […]}' 또는 '{"not": …}'(으)로 결합합니다.`,
      filterIgnored: '필터가 거부한 호출에는 "ignored"로 응답하고 아무것도 실행하지 않은 채 기록합니다.',
      templateHint: "'{field.path}'(으)로 페이로드 값을 삽입합니다. 예: '{issue.title}'.",
      variables: "여기서 사용 가능:",
      untrusted: "페이로드 값은 신뢰할 수 없는 입력입니다: 작업 프롬프트는 경고와 함께 이를 받으며, 에이전트는 페이로드가 아니라 여기서 선택됩니다.",
      actionN: "동작 {n}",
      actionType: "동작 {n}의 유형",
      webhookUrl: "주소 (https) *",
      webhookHint: "Timon이 여기로 '{type, timestamp, data}'를 POST합니다. data는 받은 그대로의 페이로드이며, 저장할 때 한 번 표시되는 시크릿으로 서명됩니다. 최대 10회까지 간격을 늘려 가며 재시도합니다. 필터를 통과한 모든 것은 이 컴퓨터 밖으로 나갑니다.",
      removeAction: "제거",
      addAction: "+ 동작",
      todoText: "아이디어 *",
      todoNotes: "메모",
      project: "프로젝트 (슬러그)",
      urgency: "긴급도",
      urgencyHint: "다음 중 하나로 렌더링될 때만 유지됩니다: {list}.",
      agent: "에이전트 *",
      agentHint: "작업을 받을 에이전트.",
      taskType: "작업 유형",
      taskTitle: "작업 제목",
      taskPrompt: "프롬프트 *",
      rawPrompt: "이 프롬프트는 템플릿을 포함해 쓴 그대로 전송됩니다.",
      priority: "우선순위",
      notifyTitle: "제목 *",
      notifyBody: "본문",
      levelReport: "보고",
      levelAlert: "경고",
      urgent: "긴급",
      silentReturn: "조용한 결과",
      silentReturnHint: "에이전트의 보고는 작업이 둔 곳(아이디어 메모, 알림)에 남으며, 결과가 오케스트레이터로 올라가지 않습니다.",
      strictAgent: "이 에이전트만 작업을 실행",
      strictAgentHint: "프로젝트가 이 유형을 맡긴 에이전트에게 작업이 다시 배정되지 않습니다. 이 에이전트가 실행할 수 없으면 작업은 차단된 상태로 남습니다.",
      workflow: "워크플로",
      workflowHint: "게시된 버전이 실행되며, 페이로드가 실행 입력이 됩니다.",
      workflowUnpublished: "{name} (게시 안 됨)",
      workflowNode: "시작 위치",
      workflowNoEntry: "이 워크플로에는 시작할 진입 노드(수동, 일정, webhook, 이벤트)가 없습니다.",
      workflowsOff: "워크플로 모듈이 꺼져 있습니다: 다시 켤 때까지 이 동작은 아무것도 하지 않습니다.",
      scriptNote: "에이전트도 모델도 없이 이 컴퓨터에서 프로그램을 실행합니다: 실행해도 토큰이 들지 않습니다. 이것은 나만 설정할 수 있으며 에이전트는 절대 할 수 없습니다.",
      scriptCommand: "프로그램 *",
      scriptCommandHint: "PATH의 이름, 절대 경로 또는 폴더 기준 상대 경로. 셸 없음: 셸을 쓰려면 직접 적으세요(bash, 그다음 인수로 -c와 명령 줄).",
      scriptArgs: "인수",
      scriptArgsHint: "한 줄에 하나씩 그대로 전달됩니다. 페이로드의 내용은 절대 삽입되지 않습니다.",
      scriptCwd: "폴더 *",
      scriptCwdHint: "등록된 프로젝트 안의 절대 경로. 프로그램이 그곳에서 실행됩니다.",
      scriptEnv: "주입할 시크릿",
      scriptEnvHint: "볼트 시크릿 이름을 쉼표로 구분 (주입 모드, 전역 또는 이 프로젝트에 부여됨). 값은 로그에 절대 나타나지 않습니다.",
      scriptTimeout: "시간 제한 (초)",
      scriptNotify: "실패하면 알림",
      scriptOverlap: "이전 실행이 진행 중이어도 새 실행 시작 허용",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: '이벤트 데이터의 점으로 구분된 경로: payload.id, payload.items.0.name. id와 event는 봉투를 읽습니다. "다음 중 하나"에는 쉼표로 구분된 값을 넣습니다.',
      templateHintPlugin: "{example}(으)로 이벤트 값을 넣으세요. 값은 payload 아래에 있습니다.",
      payloadUnlisted: "이 플러그인은 필드 목록을 제공하지 않습니다. {example}처럼 payload 아래에서 찾으세요."
    },
    errors: {
      name: "트리거 이름을 입력하세요.",
      cron: "cron 식을 입력하세요.",
      slug: "경로 이름: 소문자, 숫자, 하이픈으로 이루어지며 문자나 숫자로 시작해야 합니다.",
      rateLimit: "분당 호출 수: 0보다 큰 정수.",
      coalesceQuiet: "조용한 기간: 0.5~3600초.",
      coalesceMax: "상한: 0.5~86400초 또는 비워 두기.",
      path: "잘못된 경로: {path}",
      value: "{path}의 조건: 값을 입력하세요.",
      filterJson: "필터가 올바른 JSON 객체가 아닙니다.",
      noAction: "동작을 하나 이상 추가하세요.",
      todoText: "동작 {n}: 아이디어에 텍스트가 필요합니다.",
      webhookUrl: "동작 {n}: 사용자 이름이나 비밀번호가 없는 https 주소여야 합니다.",
      taskAgent: "동작 {n}: 에이전트를 선택하세요.",
      taskPrompt: "동작 {n}: 작업에 프롬프트가 필요합니다.",
      notifyTitle: "동작 {n}: 알림에 제목이 필요합니다.",
      workflowTarget: "동작 {n}: 워크플로와 시작 노드를 선택하세요.",
      scriptCommand: "동작 {n}: 실행할 프로그램을 지정하세요.",
      scriptCwd: "동작 {n}: 폴더는 절대 경로여야 합니다.",
      scriptEnv: '동작 {n}: "{name}"은(는) 시크릿 이름이 아닙니다 (A-Z, 0-9, _).',
      scriptTimeout: "동작 {n}: 시간 제한은 1에서 {max} 사이의 정수(초)입니다."
    },
    status: {
      received: "받음",
      ignored: "무시됨",
      duplicate: "중복",
      coalesced: "병합됨",
      error: "오류",
      rejected: "거부됨",
      test: "테스트",
      dry_run: "시험 실행"
    },
    test: {
      title: "예제 보내기 — {name}",
      payload: "페이로드 (JSON, 붙여넣기)",
      headers: "헤더 (JSON, 선택 사항)",
      schedule: "일정에는 페이로드가 없습니다: 예제는 클릭한 시간을 사용합니다.",
      execute: "동작을 실제로 실행",
      dryRunHint: "시험 실행: 동작이 만들 것을 보여 주기만 하고 아무것도 만들지 않습니다.",
      executeHint: "동작이 실제로 실행되며 호출은 테스트로 로그에 기록됩니다.",
      send: "예제 보내기",
      badPayload: "페이로드가 올바른 JSON이 아닙니다.",
      badHeaders: `헤더: 텍스트 값의 JSON 객체. 예: '{"X-GitHub-Event": "issues"}'.`,
      ignored: "필터가 이 페이로드를 거부합니다: 아무것도 실행되지 않습니다.",
      done: "만들어짐 ({id})",
      payloadPlugin: "이벤트 페이로드(붙여 넣은 JSON)",
      payloadPluginHint: "이 JSON이 이벤트의 페이로드입니다. 동작의 {example}은(는) 여기에서 해당 필드를 읽습니다."
    },
    journal: {
      title: "로그 — {name}",
      hint: "최근 호출: 받음, 필터가 무시함, 오류, 중복(이미 본 재전송 또는 재시도)…",
      refresh: "새로 고침",
      empty: "아직 호출이 없습니다.",
      payload: "받은 페이로드",
      scriptExit: "종료 코드 {code}",
      scriptTimedOut: "시간 제한으로 중지됨",
      scriptNotStarted: "시작되지 않음",
      scriptDuration: "{s}초"
    },
    samples: {
      todoText: "버그: {field}",
      taskTitle: "{field} 분류",
      notifyTitle: "{field} 차단됨"
    }
  },
  routinesPage: {
    edit: "루틴 편집",
    new: "새 루틴",
    close: "닫기",
    name: "이름 *",
    namePlaceholder: "매일 백업, 주간 감사…",
    prompt: "프롬프트 / 작업 설명 *",
    promptPlaceholder: "실행할 때마다 에이전트가 할 일",
    agent: "에이전트 *",
    taskType: "작업 유형",
    project: "프로젝트 (슬러그, 선택 사항)",
    enabled: "사용",
    strictAgent: "이 에이전트만 작업을 실행",
    strictAgentHint: "프로젝트가 해당 유형을 맡긴 에이전트에게 작업이 다시 배정되지 않습니다. 프로젝트의 오케스트레이터는 지정할 수 있지만 다른 역할의 에이전트는 지정할 수 없습니다.",
    mcpServers: "각 작업의 MCP 서버",
    mcpServersHint: "작업은 MCP 서버 없이 시작됩니다. 실행할 때마다 에이전트에 필요한 서버를 선택하세요.",
    noMcpServers: "구성된 MCP 서버가 없습니다",
    cancel: "취소",
    saving: "저장 중…",
    creating: "만드는 중…",
    save: "저장",
    create: "루틴 만들기",
    updated: "루틴이 업데이트되었습니다",
    created: "루틴이 만들어졌습니다",
    failed: "실패: {status}",
    conversionFailed: "변환 실패",
    workflowCreated: "워크플로가 만들어졌습니다"
  },
  triggersView: {
    subtitle: "Timon이 스스로 하는 일: 정해진 시각에, 서비스가 호출할 때, 또는 Timon 안에서 무언가 일어날 때.",
    search: "검색",
    empty: "아직 스스로 실행되는 것이 없습니다. 정해진 시각에 에이전트에게 작업을 맡기는 루틴이나, 서비스가 Timon에 작업을 넘기는 웹훅을 만드세요.",
    noMatch: "일치하는 항목이 없습니다.",
    paused: "일시 중지됨",
    neverCalled: "호출된 적 없음",
    neverRun: "실행된 적 없음",
    nextIn: "다음 {when}",
    lastAt: "마지막 {when}",
    views: {
      label: "보기",
      list: "목록",
      agenda: "예정된 실행"
    },
    new: {
      button: "새로 만들기",
      routine: "정해진 시각에 에이전트에게 작업 맡기기",
      routineHint: "루틴: 실행할 때마다 Kanban 작업을 엽니다.",
      schedule: "정해진 시각에 다른 동작 실행",
      scheduleHint: "알림, TO DO 아이디어, 워크플로, 스크립트…",
      webhook: "서비스가 Timon을 호출할 때",
      webhookHint: "웹훅: GitHub, GitLab, Stripe, 내 사이트…",
      event: "Timon에서 무언가 일어날 때",
      eventHint: "작업이 닫히거나, 미션이 끝나거나, 에이전트가 글을 쓸 때…"
    },
    filters: {
      label: "필터",
      all: "전체",
      attention: "확인 필요",
      when: "언제",
      then: "실행",
      source: {
        schedule: "정해진 시각",
        webhook: "서비스 호출",
        event: "Timon 이벤트"
      },
      action: {
        task: "에이전트 작업",
        notify: "Notification",
        todo: "TO DO 아이디어",
        workflow: "Workflow",
        webhook: "외부 호출",
        script: "Script"
      }
    },
    groups: {
      attention: "확인 필요",
      schedule: "정해진 시각",
      webhook: "서비스가 호출할 때",
      event: "무언가 일어날 때"
    },
    when: {
      minutes: "{n, plural, =1 {매분} other {#분마다}}",
      hourly: "매시간",
      hourlyAt: "매시간 {minute}분",
      hours: "{n, plural, =1 {매시간} other {#시간마다}}",
      hoursAt: "{n, plural, =1 {매시간} other {#시간마다}} {minute}분",
      daily: "매일 {times}",
      weekdays: "월요일~금요일 {times}",
      weekends: "주말 {times}",
      weekly: "매주 {days} {times}",
      monthly: "매월 {days}일 {times}",
      cron: "일정 {expr}",
      noSchedule: "일정 없음",
      github: "GitHub가 호출할 때",
      gitlab: "GitLab이 호출할 때",
      webhook: "서비스가 …/{slug}을(를) 호출할 때",
      noEvent: "이벤트 없음"
    },
    event: {
      task_done: "작업이 완료될 때",
      task_blocked: "작업이 차단될 때",
      mission_complete: "미션이 끝날 때",
      agent_message: "에이전트가 글을 쓸 때",
      notification: "알림이 도착할 때",
      todo_done: "TO DO 아이디어가 완료될 때",
      todo_resolved: "TO DO 아이디어의 결과가 정해질 때",
      plugin: "{event}이(가) 도착할 때"
    },
    then: {
      task: "{agent}의 작업",
      notify: "notification",
      todo: "TO DO 아이디어",
      workflow: "workflow",
      webhook: "{host} 호출",
      script: "{command} 실행",
      nothing: "없음",
      more: "{text} 외 {n, plural, other {#개}}"
    },
    attention: {
      waiting: "{agent}이(가) 설정했습니다. 켜 주기를 기다리고 있습니다.",
      failed: "마지막 실행이 {when} 실패했습니다.",
      rejected: "마지막 호출이 {when} 거부되었습니다(서명 또는 토큰)."
    },
    tag: {
      script: "승인할 스크립트",
      unavailable: "작동할 수 없음",
      waiting: "확인을 기다리는 중",
      failed: "마지막 실행 실패",
      rejected: "호출 거부됨"
    },
    sheet: {
      back: "모든 트리거",
      pause: "일시 중지",
      resume: "켜기",
      active: "활성",
      routine: "routine",
      switchOn: "지금 켜기",
      when: "언제",
      if: "조건",
      then: "실행",
      zone: "시간대 {tz}",
      machineZone: "이 컴퓨터의 시간",
      next: "다음: {when}",
      calls: "서비스가 이 주소를 호출합니다",
      newSecret: "새 시크릿",
      loopback: "Timon은 이 컴퓨터에서만 수신합니다. 인터넷에서 호출하려면 터널이나 리버스 프록시를 직접 설정해야 합니다.",
      runs: "최근 실행",
      noRuns: "아직 실행된 적이 없습니다.",
      exit: "종료 코드 {code}",
      journal: "전체 기록",
      anyOf: "다음 중 하나라도 해당하면:",
      allOf: "다음에 모두 해당하면:",
      advancedFilter: "고급 조건(JSON)",
      project: "프로젝트 {project}",
      edit: "편집",
      test: "테스트",
      newSigningSecret: "새 서명 시크릿",
      delete: "삭제",
      empty: "트리거를 선택하면 하는 일이 표시됩니다.",
      start: "트리거가 여기에 표시됩니다."
    },
    agenda: {
      title: "예정된 실행",
      hint: "앞으로 {days}일간의 일정을 실행 순서대로 보여 줍니다.",
      none: "며칠 내에 실행되는 일정이 없습니다.",
      today: "오늘, {date}",
      tomorrow: "내일, {date}",
      paused: "{count, plural, other {일시 중지되어 실행되지 않음:}}",
      anytime: "언제든지",
      anytimeHint: "서비스 호출과 Timon 내부 이벤트.",
      noOthers: "웹훅 또는 이벤트 트리거가 없습니다."
    },
    picker: {
      mode: "반복",
      modes: {
        minutes: "몇 분마다",
        hours: "몇 시간마다",
        daily: "매일",
        weekly: "특정 요일",
        monthly: "한 달에 한 번",
        cron: "Cron 표현식"
      },
      at: "시각",
      timeN: "시각 {n}",
      removeTime: "시각 {n} 제거",
      addTime: "시각",
      everyMinutes: "몇 분마다",
      minutes: "minutes",
      everyHours: "몇 시간마다",
      hoursAtMinute: "시간마다, 분:",
      minute: "매시 몇 분",
      onDay: "날짜:",
      day: "매월 날짜",
      days: "요일",
      cron: "Cron 표현식",
      next: "다음: {runs}",
      noNext: "앞으로 두 달 동안 실행이 없습니다.",
      problems: {
        times_minutes: "여러 시각은 분이 같아야 합니다(9:00과 13:00은 가능, 9:00과 13:30은 불가). 그렇지 않으면 Cron 표현식을 사용하세요.",
        times_empty: "시각을 추가하세요.",
        days_empty: "하루 이상 선택하세요.",
        cron_invalid: "필드 다섯 개: 분, 시, 일, 월, 요일.",
        every_range: "범위를 벗어났습니다."
      }
    },
    routine: {
      more: "프로젝트 및 MCP 서버"
    }
  },
  confirmDialog: {
    convert: "변환",
    delete: "삭제",
    renew: "갱신"
  },
  workflows: {
    convertConfirm: "이 루틴을 워크플로로 변환하시겠습니까? 루틴은 삭제되지 않고 비활성화됩니다.",
    convertToWorkflow: "워크플로로 변환"
  },
  nav: {
    triggers: "트리거"
  }
};

// ../triggers/locales/nl.json
var nl_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Deze plug-in-gebeurtenis is momenteel niet geregistreerd.",
      owner_not_an_account: "Deze trigger heeft geen account dat plug-in-gebeurtenissen ontvangt.",
      owner_cannot_use_plugin: "De triggereigenaar kan deze plug-in niet gebruiken."
    },
    title: "Triggers",
    redirecting: "De pagina Routines is nu het tabblad Routines van Triggers…",
    loopback: {
      none: "Een route zonder authenticatie beantwoordt alleen aanroepen die op deze machine rechtstreeks naar de daemon gaan: stel haar nooit open via een tunnel."
    },
    loading: "Laden…",
    forbidden: "Je account kan geen triggers beheren (toestemming triggers:manage).",
    loadFailed: "De triggers konden niet worden geladen: {error}",
    deleteConfirm: "De trigger ‘{name}’ verwijderen? Zijn logboek gaat mee.",
    deleted: "Trigger verwijderd",
    copyUrl: "Webhookadres kopiëren",
    urlCopied: "Adres gekopieerd",
    copyFailed: "Kopiëren mislukt: het klembord weigerde het.",
    byAgent: "door {agent}",
    auth: {
      github: "GitHub-handtekening",
      gitlab: "GitLab-token",
      standard: "Standard Webhooks",
      generic: "Timon-handtekening",
      none: "Geen authenticatie"
    },
    events: {
      task_done: "Taak klaar",
      task_blocked: "Taak geblokkeerd",
      mission_complete: "Missie voltooid",
      agent_message: "Agentbericht",
      notification: "Melding",
      todo_done: "TO DO-idee klaar",
      todo_resolved: "Uitkomst van een TO DO-idee"
    },
    actions: {
      todo: "TO DO-idee",
      task: "Agenttaak",
      notify: "Melding",
      workflow: "Workflow uitvoeren",
      webhook: "Webhook (versturen)",
      script: "Script (uitvoeren)"
    },
    sources: {
      schedule: "planning",
      webhook: "webhook",
      event: "gebeurtenis"
    },
    saved: "Trigger opgeslagen",
    rotateConfirm: "‘{name}’ een nieuw geheim geven? Het huidige werkt meteen niet meer: de afzender moet worden bijgewerkt.",
    rotateFailed: "De daemon gaf geen geheim terug",
    rotateOutboundConfirm: "‘{name}’ een nieuw ondertekeningsgeheim geven? De ontvanger weigert zijn aanroepen tot hij het nieuwe heeft.",
    scriptApproval: {
      unapproved: "Script niet goedgekeurd",
      changed: "Script gewijzigd sinds de goedkeuring",
      reapprove: "Opnieuw goedkeuren",
      confirm: 'Het script van "{name}" goedkeuren zoals het nu is? De volgende uitvoeringen gebruiken deze bestanden.',
      done: "Script goedgekeurd"
    },
    secret: {
      title: "Webhookgeheim",
      outboundTitle: "Ondertekeningsgeheim van de verstuurde aanroepen",
      howtoOutbound: "Plak het in de ontvangende dienst: elke aanroep bevat webhook-id, webhook-timestamp en webhook-signature (Standard Webhooks, HMAC-SHA256 van ‘id.timestamp.body’ met dit whsec_-geheim). Het is niet het geheim van een webhook die Timon ontvangt.",
      once: "Kopieer het nu: het wordt niet opnieuw getoond. Raak je het kwijt, geef de webhook dan een nieuw.",
      label: "Geheim (gemaskeerd)",
      copy: "Geheim kopiëren",
      copied: "Geheim gekopieerd",
      copyFailed: "Kopiëren mislukt: het geheim staat hier geselecteerd — kopieer het handmatig (Ctrl+C / ⌘C) voordat je sluit.",
      revealedLabel: "Geheim (getoond omdat het kopiëren mislukte)",
      done: "Ik heb het gekopieerd",
      howto: {
        github: "GitHub: Settings van de repository → Webhooks → Add webhook. Payload URL: het adres hieronder, content type application/json, Secret: dit geheim.",
        gitlab: "GitLab: Settings → Webhooks. URL: het adres hieronder, Secret token: dit geheim. GitLab stuurt het ongewijzigd, dus een onderschepte aanroep kan worden herhaald: kies liever een ondertekend schema als de afzender er een biedt.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): plak dit ondertekeningsgeheim (whsec_…) in de endpointinstellingen van de provider.",
        generic: "Je eigen afzender: stuur X-Timon-Timestamp (Unix-seconden) en X-Timon-Signature: sha256=<hex HMAC-SHA256 van ‘timestamp.body’ met dit geheim>. Aanroepen ouder dan 5 minuten worden geweigerd.",
        none: "Geen geheim: deze route beantwoordt alleen aanroepen vanaf deze machine."
      }
    },
    editor: {
      newTitle: "Nieuwe trigger: {source}",
      editTitle: "Trigger bewerken: {source}",
      create: "Trigger aanmaken",
      refused: "Geweigerd door de daemon: {error}",
      discardPrompt: "Je wijzigingen aan deze trigger verwerpen?",
      keepEditing: "Verder bewerken",
      discard: "Verwerpen",
      name: "Naam *",
      namePlaceholder: {
        schedule: "Wekelijks overzicht",
        webhook: "GitHub-issues",
        event: "Waarschuwing bij geblokkeerde taken"
      },
      tz: "Tijdzone (optioneel)",
      tzHint: "IANA-naam. Leeg: de tijdzone van de daemon.",
      slug: "Routenaam *",
      slugHint: "Kleine letters, cijfers en streepjes. Hij sluit het adres af dat de afzender aanroept.",
      auth: "Authenticatie",
      authHint: {
        github: "X-Hub-Signature-256: HMAC van de body. Het geheim wordt bij het aanmaken gegenereerd.",
        gitlab: "X-Gitlab-Token: het geheim zelf, bij elke aanroep verstuurd.",
        standard: "Headers webhook-id, webhook-timestamp en webhook-signature, ±5 minuten.",
        generic: "X-Timon-Timestamp en X-Timon-Signature, ±5 minuten.",
        none: "Geen bewijs van herkomst: alleen aanroepen die op deze machine rechtstreeks naar de daemon gaan, worden geaccepteerd."
      },
      event: "Gebeurtenis",
      advanced: "Limiet en samenvoegen",
      rateLimit: "Aanroepen per minuut (standaard 30)",
      coalesceKey: "Samenvoegen op (pad)",
      coalesceQuiet: "Rustperiode (seconden)",
      coalesceMax: "Plafond (seconden, optioneel)",
      coalesceHint: "Een reeks aanroepen over dezelfde entiteit voert de acties één keer uit, na de rustperiode; een reeks die nooit tot rust komt, draait toch één keer zodra het plafond is bereikt.",
      enabled: "Ingeschakeld",
      noFilterForSchedule: "Een planning krijgt geen payload: er valt niets te filteren. Ga door naar de acties.",
      filterMode: "Filter",
      filterModes: {
        none: "Elke aanroep",
        simple: "Voorwaarden",
        json: "JSON (geavanceerd)"
      },
      combine: "Uitvoeren als",
      combineAll: "alle voorwaarden kloppen",
      combineAny: "een voorwaarde klopt",
      conditionPath: "Pad van voorwaarde {n}",
      conditionOp: "Operator van voorwaarde {n}",
      conditionValue: "Waarde van voorwaarde {n}",
      removeCondition: "Voorwaarde {n} verwijderen",
      caseInsensitive: "hoofdletters negeren",
      addCondition: "+ Voorwaarde",
      ops: {
        equals: "is gelijk aan",
        not_equals: "verschilt van",
        contains: "bevat",
        in: "is een van",
        regex: "komt overeen met (regex)",
        exists: "is aanwezig",
        missing: "ontbreekt"
      },
      pathHint: "Paden met punten in de payload: issue.title, commits.0.id; headers.X-GitHub-Event leest een header. ‘is een van’ neemt waarden gescheiden door komma's.",
      filterJson: "Filter (JSON)",
      filterJsonHint: `Bladeren '{"op", "path", …}' gecombineerd met '{"all": […]}', '{"any": […]}' of '{"not": …}'.`,
      filterIgnored: "Een aanroep die het filter afwijst, krijgt ‘ignored’ als antwoord en wordt gelogd, zonder iets uit te voeren.",
      templateHint: "Voeg een waarde uit de payload in met '{field.path}', bijv. '{issue.title}'.",
      variables: "Hier beschikbaar:",
      untrusted: "Waarden uit de payload zijn onbetrouwbare invoer: een taakprompt krijgt ze achter een waarschuwing, en de agent wordt hier gekozen, nooit door de payload.",
      actionN: "Actie {n}",
      actionType: "Type van actie {n}",
      webhookUrl: "Adres (https) *",
      webhookHint: "Timon stuurt met POST '{type, timestamp, data}' hierheen, waarbij data de payload is zoals ontvangen, ondertekend met een geheim dat bij het opslaan één keer wordt getoond. Tot 10 pogingen met oplopende wachttijd. Alles wat het filter doorlaat, verlaat deze machine.",
      removeAction: "verwijderen",
      addAction: "+ Actie",
      todoText: "Idee *",
      todoNotes: "Notities",
      project: "Project (slug)",
      urgency: "Urgentie",
      urgencyHint: "Alleen behouden als het resultaat een van deze is: {list}.",
      agent: "Agent *",
      agentHint: "De agent die de taak krijgt.",
      taskType: "Taaktype",
      taskTitle: "Taaktitel",
      taskPrompt: "Prompt *",
      rawPrompt: "Deze prompt wordt verstuurd zoals hij is geschreven, sjablonen inbegrepen.",
      priority: "Prioriteit",
      notifyTitle: "Titel *",
      notifyBody: "Inhoud",
      levelReport: "Rapport",
      levelAlert: "Waarschuwing",
      urgent: "Dringend",
      silentReturn: "Stille terugkoppeling",
      silentReturnHint: "Het rapport van de agent blijft waar de taak het neerlegt (de notities van een idee, een melding); de terugkoppeling gaat nooit naar de orchestrator.",
      strictAgent: "Alleen deze agent voert de taak uit",
      strictAgentHint: "De taak wordt nooit toegewezen aan de agent waaraan het project dit type geeft. Als deze agent haar niet kan uitvoeren, blijft de taak geblokkeerd.",
      workflow: "Workflow",
      workflowHint: "De gepubliceerde versie draait; de payload wordt de invoer van de run.",
      workflowUnpublished: "{name} (niet gepubliceerd)",
      workflowNode: "Starten bij",
      workflowNoEntry: "Deze workflow heeft geen startnode (handmatig, planning, webhook of gebeurtenis) om van te beginnen.",
      workflowsOff: "De module Workflows staat uit: deze actie doet niets tot ze weer aan staat.",
      scriptNote: "Voert een programma uit op deze machine, zonder agent en zonder model: een tik kost geen token. Alleen jij kunt dit instellen — een agent nooit.",
      scriptCommand: "Programma *",
      scriptCommandHint: "Een naam op het PATH, een absoluut pad, of een pad relatief aan de map. Geen shell: om er een te gebruiken, schrijf je hem uit (bash, dan -c en de regel als argumenten).",
      scriptArgs: "Argumenten",
      scriptArgsHint: "Eén per regel, ongewijzigd doorgegeven. Niets uit een payload wordt ooit ingevoegd.",
      scriptCwd: "Map *",
      scriptCwdHint: "Absoluut pad binnen een geregistreerd project. Het programma draait daar.",
      scriptEnv: "Te injecteren geheimen",
      scriptEnvHint: "Namen van kluisgeheimen, gescheiden door komma's (modus injecteren, globaal of aan dit project toegekend). Hun waarden verschijnen nooit in het logboek.",
      scriptTimeout: "Tijdslimiet (s)",
      scriptNotify: "Waarschuw me als het mislukt",
      scriptOverlap: "Een run laten starten terwijl de vorige nog loopt",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: 'Paden met punten in de gebeurtenisgegevens: payload.id, payload.items.0.name; id en event lezen de envelop. "is een van" neemt waarden gescheiden door komma’s.',
      templateHintPlugin: "Voeg een waarde van de gebeurtenis in met {example}: de waarden staan onder payload.",
      payloadUnlisted: "Deze plug-in vermeldt zijn velden niet: zoek ze onder payload, bijvoorbeeld {example}."
    },
    errors: {
      name: "Geef de trigger een naam.",
      cron: "Voer een cron-expressie in.",
      slug: "Routenaam: kleine letters, cijfers en streepjes, beginnend met een letter of cijfer.",
      rateLimit: "Aanroepen per minuut: een geheel getal boven nul.",
      coalesceQuiet: "Rustperiode: tussen 0,5 en 3600 seconden.",
      coalesceMax: "Plafond: tussen 0,5 en 86400 seconden, of leeg.",
      path: "Ongeldig pad: {path}",
      value: "Voorwaarde op {path}: voer een waarde in.",
      filterJson: "Het filter is geen geldig JSON-object.",
      noAction: "Voeg minstens één actie toe.",
      todoText: "Actie {n}: het idee heeft een tekst nodig.",
      webhookUrl: "Actie {n}: een https-adres, zonder gebruikersnaam of wachtwoord.",
      taskAgent: "Actie {n}: kies een agent.",
      taskPrompt: "Actie {n}: de taak heeft een prompt nodig.",
      notifyTitle: "Actie {n}: de melding heeft een titel nodig.",
      workflowTarget: "Actie {n}: kies een workflow en de node waar hij begint.",
      scriptCommand: "Actie {n}: noem het programma dat moet draaien.",
      scriptCwd: "Actie {n}: de map moet een absoluut pad zijn.",
      scriptEnv: "Actie {n}: ‘{name}’ is geen geheimnaam (A-Z, 0-9, _).",
      scriptTimeout: "Actie {n}: de tijdslimiet is een geheel aantal seconden, 1 tot {max}."
    },
    status: {
      received: "ontvangen",
      ignored: "genegeerd",
      duplicate: "duplicaat",
      coalesced: "samengevoegd",
      error: "fout",
      rejected: "geweigerd",
      test: "test",
      dry_run: "proefrun"
    },
    test: {
      title: "Een voorbeeld sturen — {name}",
      payload: "Payload (JSON, geplakt)",
      headers: "Headers (JSON, optioneel)",
      schedule: "Een planning heeft geen payload: het voorbeeld gebruikt het tijdstip van de klik.",
      execute: "Acties echt uitvoeren",
      dryRunHint: "Proefrun: toont wat de acties zouden aanmaken, zonder iets aan te maken.",
      executeHint: "De acties draaien echt en de aanroep wordt in het logboek als test vastgelegd.",
      send: "Voorbeeld sturen",
      badPayload: "De payload is geen geldige JSON.",
      badHeaders: `Headers: een JSON-object met tekstwaarden, bijv. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "Het filter wijst deze payload af: er zou niets draaien.",
      done: "aangemaakt ({id})",
      payloadPlugin: "Payload van de gebeurtenis (JSON, geplakt)",
      payloadPluginHint: "Deze JSON is de payload van de gebeurtenis: {example} in de acties leest dat veld hier."
    },
    journal: {
      title: "Logboek — {name}",
      hint: "De laatste aanroepen: ontvangen, genegeerd door het filter, fout, duplicaat (al geziene herhaling of nieuwe poging)…",
      refresh: "Vernieuwen",
      empty: "Nog geen aanroep.",
      payload: "Ontvangen payload",
      scriptExit: "exitcode {code}",
      scriptTimedOut: "gestopt op de tijdslimiet",
      scriptNotStarted: "niet gestart",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Bug: {field}",
      taskTitle: "{field} beoordelen",
      notifyTitle: "{field} is geblokkeerd"
    }
  },
  routinesPage: {
    edit: "Routine bewerken",
    new: "Nieuwe routine",
    close: "Sluiten",
    name: "Naam *",
    namePlaceholder: "Dagelijkse back-up, wekelijkse audit…",
    prompt: "Prompt / taakbeschrijving *",
    promptPlaceholder: "Wat de agent bij elke tik moet doen",
    agent: "Agent *",
    taskType: "Taaktype",
    project: "Project (slug, optioneel)",
    enabled: "Ingeschakeld",
    strictAgent: "Alleen deze agent voert haar taken uit",
    strictAgentHint: "Haar taken worden nooit toegewezen aan de agent waaraan het project hun type geeft. De orchestrator van het project wordt geaccepteerd; een agent met een andere rol niet.",
    mcpServers: "MCP-servers voor elke taak",
    mcpServersHint: "Een taak start zonder MCP-server: kies de servers die de agent bij elke run nodig heeft.",
    noMcpServers: "Geen MCP-server geconfigureerd",
    cancel: "Annuleren",
    saving: "Opslaan…",
    creating: "Aanmaken…",
    save: "Opslaan",
    create: "Routine aanmaken",
    updated: "Routine bijgewerkt",
    created: "Routine aangemaakt",
    failed: "Mislukt: {status}",
    conversionFailed: "Omzetting mislukt",
    workflowCreated: "Workflow aangemaakt"
  },
  triggersView: {
    subtitle: "Wat Timon uit zichzelf doet: op vaste tijden, wanneer een dienst het aanroept of wanneer er iets in Timon gebeurt.",
    search: "Zoeken",
    empty: "Er draait nog niets uit zichzelf. Maak een routine om een agent op vaste tijden een taak te geven, of een webhook om een dienst werk in Timon te laten zetten.",
    noMatch: "Niets gevonden.",
    paused: "Gepauzeerd",
    neverCalled: "Nooit aangeroepen",
    neverRun: "Nooit uitgevoerd",
    nextIn: "volgende {when}",
    lastAt: "laatste {when}",
    views: {
      label: "Weergave",
      list: "Lijst",
      agenda: "Komende uitvoeringen"
    },
    new: {
      button: "Nieuw",
      routine: "Op vaste tijden, een taak voor een agent",
      routineHint: "Een routine: elke uitvoering opent een Kanban-taak.",
      schedule: "Op vaste tijden, een andere actie",
      scheduleHint: "Een melding, een TO DO-idee, een workflow, een script…",
      webhook: "Wanneer een dienst Timon aanroept",
      webhookHint: "Een webhook: GitHub, GitLab, Stripe, je site…",
      event: "Wanneer er iets in Timon gebeurt",
      eventHint: "Een taak wordt gesloten, een missie eindigt, een agent schrijft…"
    },
    filters: {
      label: "Filters",
      all: "Alle",
      attention: "Te bekijken",
      when: "Wanneer",
      then: "Dan",
      source: {
        schedule: "Op vaste tijden",
        webhook: "Een dienst roept aan",
        event: "Timon-gebeurtenis"
      },
      action: {
        task: "Agenttaak",
        notify: "Notification",
        todo: "TO DO-idee",
        workflow: "Workflow",
        webhook: "Uitgaande aanroep",
        script: "Script"
      }
    },
    groups: {
      attention: "Te bekijken",
      schedule: "Op vaste tijden",
      webhook: "Wanneer een dienst aanroept",
      event: "Wanneer er iets gebeurt"
    },
    when: {
      minutes: "Elke {n, plural, one {minuut} other {# minuten}}",
      hourly: "Elk uur",
      hourlyAt: "Elk uur op minuut :{minute}",
      hours: "{n, plural, one {Elk uur} other {Elke # uur}}",
      hoursAt: "{n, plural, one {Elk uur} other {Elke # uur}} op minuut :{minute}",
      daily: "Elke dag om {times}",
      weekdays: "Maandag tot en met vrijdag om {times}",
      weekends: "In het weekend om {times}",
      weekly: "Elke {days} om {times}",
      monthly: "Op dag {days} van elke maand om {times}",
      cron: "Schema {expr}",
      noSchedule: "Geen schema",
      github: "Wanneer GitHub aanroept",
      gitlab: "Wanneer GitLab aanroept",
      webhook: "Wanneer een dienst …/{slug} aanroept",
      noEvent: "Geen gebeurtenis"
    },
    event: {
      task_done: "Wanneer een taak klaar is",
      task_blocked: "Wanneer een taak geblokkeerd is",
      mission_complete: "Wanneer een missie eindigt",
      agent_message: "Wanneer een agent schrijft",
      notification: "Wanneer een melding binnenkomt",
      todo_done: "Wanneer een TO DO-idee klaar is",
      todo_resolved: "Wanneer een TO DO-idee zijn resultaat krijgt",
      plugin: "Wanneer {event} binnenkomt"
    },
    then: {
      task: "taak voor {agent}",
      notify: "notification",
      todo: "TO DO-idee",
      workflow: "workflow",
      webhook: "aanroep naar {host}",
      script: "voert {command} uit",
      nothing: "niets",
      more: "{text} en {n, plural, one {nog #} other {nog #}}"
    },
    attention: {
      waiting: "Ingesteld door {agent}: wacht tot jij het inschakelt.",
      failed: "De laatste uitvoering is {when} mislukt.",
      rejected: "De laatste aanroep is {when} geweigerd (handtekening of token)."
    },
    tag: {
      script: "script goed te keuren",
      unavailable: "kan niet afgaan",
      waiting: "wacht op jou",
      failed: "laatste uitvoering mislukt",
      rejected: "aanroep geweigerd"
    },
    sheet: {
      back: "Alle triggers",
      pause: "Pauzeren",
      resume: "Inschakelen",
      active: "Actief",
      routine: "routine",
      switchOn: "Nu inschakelen",
      when: "Wanneer",
      if: "Als",
      then: "Dan",
      zone: "tijdzone {tz}",
      machineZone: "tijd van deze machine",
      next: "volgende: {when}",
      calls: "Een dienst roept dit adres aan",
      newSecret: "nieuw geheim",
      loopback: "Timon luistert alleen op deze machine. Om vanaf internet te worden aangeroepen, is een tunnel of reverse proxy nodig die je zelf instelt.",
      runs: "Laatste uitvoeringen",
      noRuns: "Nog geen uitvoering.",
      exit: "exitcode {code}",
      journal: "Volledig logboek",
      anyOf: "Wanneer een van deze geldt:",
      allOf: "Wanneer al deze gelden:",
      advancedFilter: "Geavanceerde voorwaarden (JSON)",
      project: "Project {project}",
      edit: "Bewerken",
      test: "Testen",
      newSigningSecret: "Nieuw ondertekeningsgeheim",
      delete: "Verwijderen",
      empty: "Kies een trigger om te zien wat hij doet.",
      start: "Je triggers verschijnen hier."
    },
    agenda: {
      title: "Komende uitvoeringen",
      hint: "De schema’s van de komende {days} dagen, in de volgorde waarin ze draaien.",
      none: "Er draait de komende dagen geen schema.",
      today: "Vandaag, {date}",
      tomorrow: "Morgen, {date}",
      paused: "{count, plural, one {Gepauzeerd, draait niet:} other {Gepauzeerd, draaien niet:}}",
      anytime: "Op elk moment",
      anytimeHint: "Aanroepen van een dienst en gebeurtenissen in Timon.",
      noOthers: "Geen webhook- of gebeurtenistrigger."
    },
    picker: {
      mode: "Herhaling",
      modes: {
        minutes: "Om de paar minuten",
        hours: "Om de paar uur",
        daily: "Elke dag",
        weekly: "Bepaalde dagen van de week",
        monthly: "Eén keer per maand",
        cron: "Cron-expressie"
      },
      at: "om",
      timeN: "Tijd {n}",
      removeTime: "Tijd {n} verwijderen",
      addTime: "tijd",
      everyMinutes: "Om de hoeveel minuten",
      minutes: "minutes",
      everyHours: "Om de hoeveel uur",
      hoursAtMinute: "uur, op minuut",
      minute: "Minuut van het uur",
      onDay: "op dag",
      day: "Dag van de maand",
      days: "Dagen van de week",
      cron: "Cron-expressie",
      next: "Volgende: {runs}",
      noNext: "Geen uitvoering in de komende twee maanden.",
      problems: {
        times_minutes: "Meerdere tijden moeten dezelfde minuten hebben (9:00 en 13:00, niet 9:00 en 13:30). Gebruik anders een cron-expressie.",
        times_empty: "Voeg een tijd toe.",
        days_empty: "Kies minstens één dag.",
        cron_invalid: "Vijf velden: minuut, uur, dag van de maand, maand, dag van de week.",
        every_range: "Buiten het bereik."
      }
    },
    routine: {
      more: "Project en MCP-servers"
    }
  },
  confirmDialog: {
    convert: "Omzetten",
    delete: "Verwijderen",
    renew: "Vernieuwen"
  },
  workflows: {
    convertConfirm: "Deze routine omzetten naar een workflow? De routine wordt uitgeschakeld, niet verwijderd.",
    convertToWorkflow: "Omzetten naar workflow"
  },
  nav: {
    triggers: "Triggers"
  }
};

// ../triggers/locales/pl.json
var pl_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "To zdarzenie wtyczki nie jest obecnie zarejestrowane.",
      owner_not_an_account: "Ten wyzwalacz nie należy do konta odbierającego zdarzenia wtyczek.",
      owner_cannot_use_plugin: "Właściciel wyzwalacza nie może używać tej wtyczki."
    },
    title: "Wyzwalacze",
    redirecting: "Strona Rutyny jest teraz kartą Rutyny w Wyzwalaczach…",
    loopback: {
      none: "Trasa bez uwierzytelniania odpowiada tylko na wywołania wykonane na tej maszynie, bezpośrednio do demona: nigdy nie wystawiaj jej przez tunel."
    },
    loading: "Wczytywanie…",
    forbidden: "Twoje konto nie może zarządzać wyzwalaczami (uprawnienie triggers:manage).",
    loadFailed: "Nie udało się wczytać wyzwalaczy: {error}",
    deleteConfirm: "Usunąć wyzwalacz „{name}”? Jego dziennik zostanie usunięty razem z nim.",
    deleted: "Wyzwalacz usunięty",
    copyUrl: "Kopiuj adres webhooka",
    urlCopied: "Skopiowano adres",
    copyFailed: "Kopiowanie nie powiodło się: schowek odmówił.",
    byAgent: "przez {agent}",
    auth: {
      github: "Podpis GitHub",
      gitlab: "Token GitLab",
      standard: "Standard Webhooks",
      generic: "Podpis Timon",
      none: "Bez uwierzytelniania"
    },
    events: {
      task_done: "Zadanie wykonane",
      task_blocked: "Zadanie zablokowane",
      mission_complete: "Misja zakończona",
      agent_message: "Wiadomość agenta",
      notification: "Powiadomienie",
      todo_done: "Pomysł TO DO wykonany",
      todo_resolved: "Rozstrzygnięcie pomysłu TO DO"
    },
    actions: {
      todo: "Pomysł TO DO",
      task: "Zadanie agenta",
      notify: "Powiadomienie",
      workflow: "Uruchom przepływ",
      webhook: "Webhook (wysyłka)",
      script: "Skrypt (uruchomienie)"
    },
    sources: {
      schedule: "harmonogram",
      webhook: "webhook",
      event: "zdarzenie"
    },
    saved: "Wyzwalacz zapisany",
    rotateConfirm: "Nadać „{name}” nowy sekret? Obecny natychmiast przestanie działać: trzeba zaktualizować nadawcę.",
    rotateFailed: "Demon nie zwrócił sekretu",
    rotateOutboundConfirm: "Nadać „{name}” nowy sekret podpisu? Odbiorca będzie odrzucał jego wywołania, dopóki nie dostanie nowego.",
    scriptApproval: {
      unapproved: "Skrypt niezatwierdzony",
      changed: "Skrypt zmieniony od zatwierdzenia",
      reapprove: "Zatwierdź ponownie",
      confirm: "Zatwierdzić skrypt „{name}” w obecnej postaci? Kolejne uruchomienia użyją tych plików.",
      done: "Skrypt zatwierdzony"
    },
    secret: {
      title: "Sekret webhooka",
      outboundTitle: "Sekret podpisu wysyłanych wywołań",
      howtoOutbound: "Wklej go w usłudze odbierającej: każde wywołanie niesie webhook-id, webhook-timestamp i webhook-signature (Standard Webhooks, HMAC-SHA256 z „id.timestamp.body” tym sekretem whsec_). To nie jest sekret żadnego webhooka odbieranego przez Timon.",
      once: "Skopiuj go teraz: nie zostanie pokazany ponownie. Jeśli go zgubisz, nadaj webhookowi nowy.",
      label: "Sekret (zamaskowany)",
      copy: "Kopiuj sekret",
      copied: "Skopiowano sekret",
      copyFailed: "Kopiowanie nie powiodło się: sekret jest pokazany tutaj, zaznaczony — skopiuj go ręcznie (Ctrl+C / ⌘C) przed zamknięciem.",
      revealedLabel: "Sekret (pokazany, bo kopiowanie się nie powiodło)",
      done: "Skopiowałem go",
      howto: {
        github: "GitHub: Settings repozytorium → Webhooks → Add webhook. Payload URL: adres poniżej, content type application/json, Secret: ten sekret.",
        gitlab: "GitLab: Settings → Webhooks. URL: adres poniżej, Secret token: ten sekret. GitLab wysyła go bez zmian, więc przechwycone wywołanie można powtórzyć: wybierz schemat z podpisem, jeśli nadawca go oferuje.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): wklej ten sekret podpisu (whsec_…) w ustawieniach punktu końcowego dostawcy.",
        generic: "Twój własny nadawca: wysyłaj X-Timon-Timestamp (sekundy Unix) i X-Timon-Signature: sha256=<hex HMAC-SHA256 z „timestamp.body” tym sekretem>. Wywołania starsze niż 5 minut są odrzucane.",
        none: "Brak sekretu: ta trasa odpowiada tylko na wywołania wykonane na tej maszynie."
      }
    },
    editor: {
      newTitle: "Nowy wyzwalacz: {source}",
      editTitle: "Edycja wyzwalacza: {source}",
      create: "Utwórz wyzwalacz",
      refused: "Odrzucone przez demona: {error}",
      discardPrompt: "Odrzucić zmiany w tym wyzwalaczu?",
      keepEditing: "Kontynuuj edycję",
      discard: "Odrzuć",
      name: "Nazwa *",
      namePlaceholder: {
        schedule: "Cotygodniowe podsumowanie",
        webhook: "Zgłoszenia GitHub",
        event: "Alert o zablokowanych zadaniach"
      },
      tz: "Strefa czasowa (opcjonalnie)",
      tzHint: "Nazwa IANA. Puste: strefa czasowa demona.",
      slug: "Nazwa trasy *",
      slugHint: "Małe litery, cyfry i myślniki. Kończy adres wywoływany przez nadawcę.",
      auth: "Uwierzytelnianie",
      authHint: {
        github: "X-Hub-Signature-256: HMAC treści. Sekret jest generowany przy tworzeniu.",
        gitlab: "X-Gitlab-Token: sam sekret, wysyłany z każdym wywołaniem.",
        standard: "Nagłówki webhook-id, webhook-timestamp i webhook-signature, ±5 minut.",
        generic: "X-Timon-Timestamp i X-Timon-Signature, ±5 minut.",
        none: "Bez dowodu pochodzenia: akceptowane są tylko wywołania wykonane na tej maszynie, bezpośrednio do demona."
      },
      event: "Zdarzenie",
      advanced: "Limit częstotliwości i scalanie",
      rateLimit: "Wywołania na minutę (domyślnie 30)",
      coalesceKey: "Scalaj według (ścieżka)",
      coalesceQuiet: "Okres ciszy (sekundy)",
      coalesceMax: "Pułap (sekundy, opcjonalnie)",
      coalesceHint: "Seria wywołań dotyczących tego samego obiektu uruchamia akcje raz, po okresie ciszy; seria, która się nie uspokaja, i tak uruchamia je po osiągnięciu pułapu.",
      enabled: "Włączony",
      noFilterForSchedule: "Harmonogram nie otrzymuje danych: nie ma czego filtrować. Przejdź do akcji.",
      filterMode: "Filtr",
      filterModes: {
        none: "Każde wywołanie",
        simple: "Warunki",
        json: "JSON (zaawansowany)"
      },
      combine: "Uruchom, gdy",
      combineAll: "wszystkie warunki pasują",
      combineAny: "dowolny warunek pasuje",
      conditionPath: "Ścieżka warunku {n}",
      conditionOp: "Operator warunku {n}",
      conditionValue: "Wartość warunku {n}",
      removeCondition: "Usuń warunek {n}",
      caseInsensitive: "ignoruj wielkość liter",
      addCondition: "+ Warunek",
      ops: {
        equals: "równa się",
        not_equals: "różni się od",
        contains: "zawiera",
        in: "jest jednym z",
        regex: "pasuje (regex)",
        exists: "jest obecne",
        missing: "jest nieobecne"
      },
      pathHint: "Ścieżki z kropkami w danych: issue.title, commits.0.id; headers.X-GitHub-Event czyta nagłówek. „jest jednym z” przyjmuje wartości oddzielone przecinkami.",
      filterJson: "Filtr (JSON)",
      filterJsonHint: `Liście '{"op", "path", …}' łączone przez '{"all": […]}', '{"any": […]}' lub '{"not": …}'.`,
      filterIgnored: "Wywołanie odrzucone przez filtr dostaje odpowiedź „ignored” i jest rejestrowane, bez uruchamiania czegokolwiek.",
      templateHint: "Wstaw wartość z danych przez '{field.path}', np. '{issue.title}'.",
      variables: "Dostępne tutaj:",
      untrusted: "Wartości z danych to niezaufane wejście: prompt zadania otrzymuje je za ostrzeżeniem, a agent jest wybierany tutaj, nigdy przez dane.",
      actionN: "Akcja {n}",
      actionType: "Typ akcji {n}",
      webhookUrl: "Adres (https) *",
      webhookHint: "Timon wysyła tu POST '{type, timestamp, data}', gdzie data to dane w otrzymanej postaci, podpisane sekretem pokazanym jednorazowo przy zapisie. Ponawiane z wycofywaniem do 10 prób. Wszystko, co przepuści filtr, opuszcza tę maszynę.",
      removeAction: "usuń",
      addAction: "+ Akcja",
      todoText: "Pomysł *",
      todoNotes: "Notatki",
      project: "Projekt (slug)",
      urgency: "Pilność",
      urgencyHint: "Zachowywana tylko, jeśli da jedną z: {list}.",
      agent: "Agent *",
      agentHint: "Agent, który otrzymuje zadanie.",
      taskType: "Typ zadania",
      taskTitle: "Tytuł zadania",
      taskPrompt: "Prompt *",
      rawPrompt: "Ten prompt jest wysyłany tak, jak go napisano, łącznie z szablonami.",
      priority: "Priorytet",
      notifyTitle: "Tytuł *",
      notifyBody: "Treść",
      levelReport: "Raport",
      levelAlert: "Alert",
      urgent: "Pilne",
      silentReturn: "Cichy powrót",
      silentReturnHint: "Raport agenta zostaje tam, gdzie umieszcza go zadanie (notatki pomysłu, powiadomienie); jego powrót nigdy nie trafia do orkiestratora.",
      strictAgent: "Tylko ten agent wykonuje zadanie",
      strictAgentHint: "Zadanie nigdy nie jest przydzielane agentowi, któremu projekt przypisuje jego typ. Jeśli ten agent nie może go wykonać, zadanie pozostaje zablokowane.",
      workflow: "Przepływ",
      workflowHint: "Uruchamiana jest jego opublikowana wersja; dane stają się wejściem uruchomienia.",
      workflowUnpublished: "{name} (nieopublikowany)",
      workflowNode: "Zacznij od",
      workflowNoEntry: "Ten przepływ nie ma węzła wejściowego (ręczny, harmonogram, webhook lub zdarzenie), od którego można zacząć.",
      workflowsOff: "Moduł Przepływy jest wyłączony: ta akcja nic nie robi, dopóki nie zostanie włączony.",
      scriptNote: "Uruchamia program na tej maszynie, bez agenta i bez modelu: cykl nie kosztuje tokenów. Skonfigurować to możesz tylko ty — agent nigdy.",
      scriptCommand: "Program *",
      scriptCommandHint: "Nazwa w PATH, ścieżka bezwzględna lub ścieżka względna wobec folderu. Bez powłoki: aby jej użyć, wpisz ją jawnie (bash, potem -c i linię jako argumenty).",
      scriptArgs: "Argumenty",
      scriptArgsHint: "Jeden na wiersz, przekazywane bez zmian. Nic z danych nigdy nie jest wstawiane.",
      scriptCwd: "Folder *",
      scriptCwdHint: "Ścieżka bezwzględna wewnątrz zarejestrowanego projektu. Program działa w tym miejscu.",
      scriptEnv: "Sekrety do wstrzyknięcia",
      scriptEnvHint: "Nazwy sekretów z sejfu oddzielone przecinkami (tryb wstrzykiwania, przyznane globalnie lub temu projektowi). Ich wartości nigdy nie pojawiają się w dzienniku.",
      scriptTimeout: "Limit czasu (s)",
      scriptNotify: "Powiadom mnie, gdy się nie powiedzie",
      scriptOverlap: "Pozwól uruchomić kolejne wykonanie, gdy poprzednie jeszcze trwa",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "Ścieżki z kropkami w danych zdarzenia: payload.id, payload.items.0.name; id i event odczytują kopertę. „jest jednym z” przyjmuje wartości rozdzielone przecinkami.",
      templateHintPlugin: "Wstaw wartość zdarzenia za pomocą {example}: wartości znajdują się w payload.",
      payloadUnlisted: "Ta wtyczka nie podaje listy swoich pól: szukaj ich w payload, na przykład {example}."
    },
    errors: {
      name: "Nadaj wyzwalaczowi nazwę.",
      cron: "Wpisz wyrażenie cron.",
      slug: "Nazwa trasy: małe litery, cyfry i myślniki, zaczynająca się literą lub cyfrą.",
      rateLimit: "Wywołania na minutę: liczba całkowita większa od zera.",
      coalesceQuiet: "Okres ciszy: od 0,5 do 3600 sekund.",
      coalesceMax: "Pułap: od 0,5 do 86400 sekund lub puste.",
      path: "Nieprawidłowa ścieżka: {path}",
      value: "Warunek dla {path}: wpisz wartość.",
      filterJson: "Filtr nie jest prawidłowym obiektem JSON.",
      noAction: "Dodaj co najmniej jedną akcję.",
      todoText: "Akcja {n}: pomysł wymaga tekstu.",
      webhookUrl: "Akcja {n}: adres https, bez nazwy użytkownika i hasła.",
      taskAgent: "Akcja {n}: wybierz agenta.",
      taskPrompt: "Akcja {n}: zadanie wymaga promptu.",
      notifyTitle: "Akcja {n}: powiadomienie wymaga tytułu.",
      workflowTarget: "Akcja {n}: wybierz przepływ i węzeł, od którego startuje.",
      scriptCommand: "Akcja {n}: podaj program do uruchomienia.",
      scriptCwd: "Akcja {n}: folder musi być ścieżką bezwzględną.",
      scriptEnv: "Akcja {n}: „{name}” nie jest nazwą sekretu (A-Z, 0-9, _).",
      scriptTimeout: "Akcja {n}: limit czasu to liczba całkowita sekund, od 1 do {max}."
    },
    status: {
      received: "odebrane",
      ignored: "zignorowane",
      duplicate: "duplikat",
      coalesced: "scalone",
      error: "błąd",
      rejected: "odrzucone",
      test: "test",
      dry_run: "symulacja"
    },
    test: {
      title: "Wyślij przykład — {name}",
      payload: "Dane (JSON, wklejone)",
      headers: "Nagłówki (JSON, opcjonalnie)",
      schedule: "Harmonogram nie ma danych: przykład używa czasu kliknięcia.",
      execute: "Naprawdę uruchom akcje",
      dryRunHint: "Próba na sucho: pokazuje, co akcje by utworzyły, niczego nie tworząc.",
      executeHint: "Akcje uruchamiają się naprawdę, a wywołanie jest zapisywane w dzienniku jako test.",
      send: "Wyślij przykład",
      badPayload: "Dane nie są prawidłowym JSON.",
      badHeaders: `Nagłówki: obiekt JSON z wartościami tekstowymi, np. '{"X-GitHub-Event": "issues"}'.`,
      ignored: "Filtr odrzuca te dane: nic by się nie uruchomiło.",
      done: "utworzono ({id})",
      payloadPlugin: "Payload zdarzenia (JSON, wklejony)",
      payloadPluginHint: "Ten JSON to payload zdarzenia: {example} w działaniach odczytuje tutaj to pole."
    },
    journal: {
      title: "Dziennik — {name}",
      hint: "Ostatnie wywołania: odebrane, zignorowane przez filtr, błąd, duplikat (już widziane powtórzenie lub ponowienie)…",
      refresh: "Odśwież",
      empty: "Brak wywołań.",
      payload: "Odebrane dane",
      scriptExit: "kod wyjścia {code}",
      scriptTimedOut: "zatrzymany po przekroczeniu limitu czasu",
      scriptNotStarted: "nie wystartował",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Błąd: {field}",
      taskTitle: "Oceń {field}",
      notifyTitle: "{field}: zablokowane"
    }
  },
  routinesPage: {
    edit: "Edytuj rutynę",
    new: "Nowa rutyna",
    close: "Zamknij",
    name: "Nazwa *",
    namePlaceholder: "Codzienna kopia, cotygodniowy audyt…",
    prompt: "Prompt / opis zadania *",
    promptPlaceholder: "Co agent ma zrobić przy każdym cyklu",
    agent: "Agent *",
    taskType: "Typ zadania",
    project: "Projekt (slug, opcjonalnie)",
    enabled: "Włączona",
    strictAgent: "Tylko ten agent wykonuje jej zadania",
    strictAgentHint: "Jej zadania nigdy nie są przydzielane agentowi, któremu projekt przypisuje ich typ. Orkiestrator projektu jest akceptowany; agent z inną rolą nie.",
    mcpServers: "Serwery MCP dla każdego zadania",
    mcpServersHint: "Zadanie startuje bez serwera MCP: wybierz te, których agent potrzebuje przy każdym uruchomieniu.",
    noMcpServers: "Brak skonfigurowanego serwera MCP",
    cancel: "Anuluj",
    saving: "Zapisywanie…",
    creating: "Tworzenie…",
    save: "Zapisz",
    create: "Utwórz rutynę",
    updated: "Rutyna zaktualizowana",
    created: "Rutyna utworzona",
    failed: "Niepowodzenie: {status}",
    conversionFailed: "Konwersja nie powiodła się",
    workflowCreated: "Przepływ utworzony"
  },
  triggersView: {
    subtitle: "Co Timon robi samodzielnie: o ustalonych porach, gdy wywoła go usługa lub gdy coś wydarzy się w Timonie.",
    search: "Szukaj",
    empty: "Nic jeszcze nie działa samodzielnie. Utwórz rutynę, aby o ustalonych porach przekazywać zadanie agentowi, lub webhook, aby usługa mogła zostawiać pracę w Timonie.",
    noMatch: "Brak wyników.",
    paused: "Wstrzymany",
    neverCalled: "Nigdy niewywołany",
    neverRun: "Nigdy nieuruchomiony",
    nextIn: "następny {when}",
    lastAt: "ostatni {when}",
    views: {
      label: "Widok",
      list: "Lista",
      agenda: "Nadchodzące uruchomienia"
    },
    new: {
      button: "Nowy",
      routine: "O ustalonych porach, zadanie dla agenta",
      routineHint: "Rutyna: każde uruchomienie otwiera zadanie Kanban.",
      schedule: "O ustalonych porach, inne działanie",
      scheduleHint: "Powiadomienie, pomysł TO DO, przepływ, skrypt…",
      webhook: "Gdy usługa wywołuje Timona",
      webhookHint: "Webhook: GitHub, GitLab, Stripe, twoja strona…",
      event: "Gdy coś dzieje się w Timonie",
      eventHint: "Zadanie zostaje zamknięte, misja się kończy, agent pisze…"
    },
    filters: {
      label: "Filtry",
      all: "Wszystkie",
      attention: "Do sprawdzenia",
      when: "Kiedy",
      then: "Wtedy",
      source: {
        schedule: "O ustalonych porach",
        webhook: "Wywołanie z usługi",
        event: "Zdarzenie Timona"
      },
      action: {
        task: "Zadanie agenta",
        notify: "Notification",
        todo: "Pomysł TO DO",
        workflow: "Workflow",
        webhook: "Wywołanie wychodzące",
        script: "Script"
      }
    },
    groups: {
      attention: "Do sprawdzenia",
      schedule: "O ustalonych porach",
      webhook: "Gdy wywołuje usługa",
      event: "Gdy coś się dzieje"
    },
    when: {
      minutes: "{n, plural, one {Co minutę} few {Co # minuty} many {Co # minut} other {Co # minuty}}",
      hourly: "Co godzinę",
      hourlyAt: "Co godzinę w minucie :{minute}",
      hours: "{n, plural, one {Co godzinę} few {Co # godziny} many {Co # godzin} other {Co # godziny}}",
      hoursAt: "{n, plural, one {Co godzinę} few {Co # godziny} many {Co # godzin} other {Co # godziny}} w minucie :{minute}",
      daily: "Codziennie o {times}",
      weekdays: "Od poniedziałku do piątku o {times}",
      weekends: "W weekendy o {times}",
      weekly: "Dni: {days}, godziny: {times}",
      monthly: "Dnia {days} każdego miesiąca o {times}",
      cron: "Harmonogram {expr}",
      noSchedule: "Brak harmonogramu",
      github: "Gdy wywołuje GitHub",
      gitlab: "Gdy wywołuje GitLab",
      webhook: "Gdy usługa wywołuje …/{slug}",
      noEvent: "Brak zdarzenia"
    },
    event: {
      task_done: "Gdy zadanie jest ukończone",
      task_blocked: "Gdy zadanie jest zablokowane",
      mission_complete: "Gdy misja się kończy",
      agent_message: "Gdy agent pisze",
      notification: "Gdy nadchodzi powiadomienie",
      todo_done: "Gdy pomysł TO DO jest zrealizowany",
      todo_resolved: "Gdy pomysł TO DO otrzymuje wynik",
      plugin: "Gdy nadchodzi {event}"
    },
    then: {
      task: "zadanie dla {agent}",
      notify: "notification",
      todo: "Pomysł TO DO",
      workflow: "workflow",
      webhook: "wywołanie {host}",
      script: "uruchamia {command}",
      nothing: "nic",
      more: "{text} i {n, plural, one {jeszcze #} few {jeszcze #} many {jeszcze #} other {jeszcze #}}"
    },
    attention: {
      waiting: "Skonfigurowane przez {agent}: czeka, aż to włączysz.",
      failed: "Ostatnie uruchomienie nie powiodło się {when}.",
      rejected: "Ostatnie wywołanie odrzucono {when} (podpis lub token)."
    },
    tag: {
      script: "skrypt do zatwierdzenia",
      unavailable: "nie może się uruchomić",
      waiting: "czeka na ciebie",
      failed: "ostatnie uruchomienie nieudane",
      rejected: "wywołanie odrzucone"
    },
    sheet: {
      back: "Wszystkie wyzwalacze",
      pause: "Wstrzymaj",
      resume: "Włącz",
      active: "Aktywny",
      routine: "routine",
      switchOn: "Włącz teraz",
      when: "Kiedy",
      if: "Jeśli",
      then: "Wtedy",
      zone: "strefa czasowa {tz}",
      machineZone: "czas tej maszyny",
      next: "następny: {when}",
      calls: "Usługa wywołuje ten adres",
      newSecret: "nowy sekret",
      loopback: "Timon nasłuchuje tylko na tej maszynie. Aby można było go wywołać z internetu, potrzebuje tunelu lub odwrotnego proxy, które skonfigurujesz samodzielnie.",
      runs: "Ostatnie uruchomienia",
      noRuns: "Brak uruchomień.",
      exit: "kod wyjścia {code}",
      journal: "Pełny dziennik",
      anyOf: "Gdy spełniony jest którykolwiek z warunków:",
      allOf: "Gdy spełnione są wszystkie warunki:",
      advancedFilter: "Warunki zaawansowane (JSON)",
      project: "Projekt {project}",
      edit: "Edytuj",
      test: "Testuj",
      newSigningSecret: "Nowy sekret podpisu",
      delete: "Usuń",
      empty: "Wybierz wyzwalacz, aby zobaczyć, co robi.",
      start: "Tutaj pojawią się twoje wyzwalacze."
    },
    agenda: {
      title: "Nadchodzące uruchomienia",
      hint: "Harmonogramy na najbliższe dni (liczba dni: {days}), w kolejności uruchamiania.",
      none: "W najbliższych dniach nie działa żaden harmonogram.",
      today: "Dzisiaj, {date}",
      tomorrow: "Jutro, {date}",
      paused: "{count, plural, one {Wstrzymany, nie uruchomi się:} few {Wstrzymane, nie uruchomią się:} many {Wstrzymane, nie uruchomią się:} other {Wstrzymane, nie uruchomią się:}}",
      anytime: "W dowolnej chwili",
      anytimeHint: "Wywołania z usługi i zdarzenia w Timonie.",
      noOthers: "Brak wyzwalaczy webhook lub zdarzeń."
    },
    picker: {
      mode: "Powtarzanie",
      modes: {
        minutes: "Co kilka minut",
        hours: "Co kilka godzin",
        daily: "Codziennie",
        weekly: "Wybrane dni tygodnia",
        monthly: "Raz w miesiącu",
        cron: "Wyrażenie cron"
      },
      at: "o",
      timeN: "Godzina {n}",
      removeTime: "Usuń godzinę {n}",
      addTime: "godzina",
      everyMinutes: "Co ile minut",
      minutes: "minutes",
      everyHours: "Co ile godzin",
      hoursAtMinute: "godz., w minucie",
      minute: "Minuta godziny",
      onDay: "dnia",
      day: "Dzień miesiąca",
      days: "Dni tygodnia",
      cron: "Wyrażenie cron",
      next: "Następne: {runs}",
      noNext: "Brak uruchomień w ciągu najbliższych dwóch miesięcy.",
      problems: {
        times_minutes: "Kilka godzin musi mieć te same minuty (9:00 i 13:00, a nie 9:00 i 13:30). W przeciwnym razie użyj wyrażenia cron.",
        times_empty: "Dodaj godzinę.",
        days_empty: "Wybierz co najmniej jeden dzień.",
        cron_invalid: "Pięć pól: minuta, godzina, dzień miesiąca, miesiąc, dzień tygodnia.",
        every_range: "Poza zakresem."
      }
    },
    routine: {
      more: "Projekt i serwery MCP"
    }
  },
  confirmDialog: {
    convert: "Zamień",
    delete: "Usuń",
    renew: "Odnów"
  },
  workflows: {
    convertConfirm: "Zamienić tę rutynę na przepływ? Rutyna zostanie wyłączona, nie usunięta.",
    convertToWorkflow: "Zamień na przepływ"
  },
  nav: {
    triggers: "Wyzwalacze"
  }
};

// ../triggers/locales/pt-BR.json
var pt_BR_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "Este evento de plugin não está registrado no momento.",
      owner_not_an_account: "Este gatilho não está associado a uma conta para receber eventos de plugins.",
      owner_cannot_use_plugin: "O proprietário do gatilho não pode usar este plugin."
    },
    title: "Gatilhos",
    redirecting: "A página Rotinas agora é a aba Rotinas de Gatilhos…",
    loopback: {
      none: "Uma rota sem autenticação só responde a chamadas feitas neste computador, direto ao daemon: nunca a exponha por um túnel."
    },
    loading: "Carregando…",
    forbidden: "Sua conta não pode gerenciar gatilhos (permissão triggers:manage).",
    loadFailed: "Não foi possível carregar os gatilhos: {error}",
    deleteConfirm: 'Excluir o gatilho "{name}"? O registro dele vai junto.',
    deleted: "Gatilho excluído",
    copyUrl: "Copiar o endereço do webhook",
    urlCopied: "Endereço copiado",
    copyFailed: "Falha ao copiar: a área de transferência recusou.",
    byAgent: "por {agent}",
    auth: {
      github: "Assinatura do GitHub",
      gitlab: "Token do GitLab",
      standard: "Standard Webhooks",
      generic: "Assinatura do Timon",
      none: "Sem autenticação"
    },
    events: {
      task_done: "Tarefa concluída",
      task_blocked: "Tarefa bloqueada",
      mission_complete: "Missão encerrada",
      agent_message: "Mensagem de agente",
      notification: "Notificação",
      todo_done: "Ideia do TO DO concluída",
      todo_resolved: "Resultado de ideia do TO DO"
    },
    actions: {
      todo: "Ideia do TO DO",
      task: "Tarefa de agente",
      notify: "Notificação",
      workflow: "Executar um workflow",
      webhook: "Webhook (enviar)",
      script: "Script (executar)"
    },
    sources: {
      schedule: "agendamento",
      webhook: "webhook",
      event: "evento"
    },
    saved: "Gatilho salvo",
    rotateConfirm: 'Dar a "{name}" um novo segredo? O atual deixa de funcionar imediatamente: o remetente precisa ser atualizado.',
    rotateFailed: "O daemon não devolveu um segredo",
    rotateOutboundConfirm: 'Dar a "{name}" um novo segredo de assinatura? O destinatário recusa as chamadas até receber o novo.',
    scriptApproval: {
      unapproved: "Script não aprovado",
      changed: "Script alterado desde a aprovação",
      reapprove: "Aprovar novamente",
      confirm: 'Aprovar o script de "{name}" como está agora? As próximas execuções usarão estes arquivos.',
      done: "Script aprovado"
    },
    secret: {
      title: "Segredo do webhook",
      outboundTitle: "Segredo de assinatura das chamadas enviadas",
      howtoOutbound: 'Cole-o no serviço receptor: cada chamada traz webhook-id, webhook-timestamp e webhook-signature (Standard Webhooks, HMAC-SHA256 de "id.timestamp.body" com este segredo whsec_). Não é o segredo de nenhum webhook que o Timon recebe.',
      once: "Copie-o agora: ele não será exibido de novo. Se for perdido, dê ao webhook um novo.",
      label: "Segredo (mascarado)",
      copy: "Copiar o segredo",
      copied: "Segredo copiado",
      copyFailed: "Falha ao copiar: o segredo é exibido aqui, selecionado — copie-o manualmente (Ctrl+C / ⌘C) antes de fechar.",
      revealedLabel: "Segredo (exibido porque a cópia falhou)",
      done: "Já copiei",
      howto: {
        github: "GitHub: Settings do repositório → Webhooks → Add webhook. Payload URL: o endereço abaixo, content type application/json, Secret: este.",
        gitlab: "GitLab: Settings → Webhooks. URL: o endereço abaixo, Secret token: este. O GitLab o envia como está, então uma chamada capturada pode ser reproduzida: prefira um esquema assinado quando o remetente oferecer um.",
        standard: "Standard Webhooks (Svix, Clerk, Resend…): cole este segredo de assinatura (whsec_…) nas configurações do endpoint do provedor.",
        generic: 'Seu próprio remetente: envie X-Timon-Timestamp (segundos Unix) e X-Timon-Signature: sha256=<HMAC-SHA256 em hexadecimal de "timestamp.body" com este segredo>. Chamadas com mais de 5 minutos são recusadas.',
        none: "Sem segredo: esta rota só responde a chamadas feitas neste computador."
      }
    },
    editor: {
      newTitle: "Novo gatilho: {source}",
      editTitle: "Editar gatilho: {source}",
      create: "Criar gatilho",
      refused: "Recusado pelo daemon: {error}",
      discardPrompt: "Descartar suas alterações neste gatilho?",
      keepEditing: "Continuar editando",
      discard: "Descartar",
      name: "Nome *",
      namePlaceholder: {
        schedule: "Resumo semanal",
        webhook: "Issues do GitHub",
        event: "Alerta de tarefas bloqueadas"
      },
      tz: "Fuso horário (opcional)",
      tzHint: "Nome IANA. Vazio: o fuso horário do daemon.",
      slug: "Nome da rota *",
      slugHint: "Letras minúsculas, dígitos e hifens. Ele termina o endereço que o remetente chama.",
      auth: "Autenticação",
      authHint: {
        github: "X-Hub-Signature-256: HMAC do corpo. O segredo é gerado na criação.",
        gitlab: "X-Gitlab-Token: o próprio segredo, enviado a cada chamada.",
        standard: "Cabeçalhos webhook-id, webhook-timestamp e webhook-signature, ±5 minutos.",
        generic: "X-Timon-Timestamp e X-Timon-Signature, ±5 minutos.",
        none: "Sem prova de origem: só são aceitas chamadas feitas neste computador, direto ao daemon."
      },
      event: "Evento",
      advanced: "Limite de taxa e agrupamento",
      rateLimit: "Chamadas por minuto (padrão 30)",
      coalesceKey: "Agrupar por (caminho)",
      coalesceQuiet: "Período de silêncio (segundos)",
      coalesceMax: "Teto (segundos, opcional)",
      coalesceHint: "Uma rajada de chamadas sobre a mesma entidade executa as ações uma única vez, após o período de silêncio; uma rajada que nunca se acalma ainda executa uma vez quando o teto é atingido.",
      enabled: "Ativado",
      noFilterForSchedule: "Um agendamento não recebe payload: não há o que filtrar. Siga para as ações.",
      filterMode: "Filtro",
      filterModes: {
        none: "Toda chamada",
        simple: "Condições",
        json: "JSON (avançado)"
      },
      combine: "Executar quando",
      combineAll: "todas as condições forem atendidas",
      combineAny: "qualquer condição for atendida",
      conditionPath: "Caminho da condição {n}",
      conditionOp: "Operador da condição {n}",
      conditionValue: "Valor da condição {n}",
      removeCondition: "Remover a condição {n}",
      caseInsensitive: "ignorar maiúsculas",
      addCondition: "+ Condição",
      ops: {
        equals: "é igual a",
        not_equals: "é diferente de",
        contains: "contém",
        in: "é um de",
        regex: "corresponde a (regex)",
        exists: "está presente",
        missing: "está ausente"
      },
      pathHint: 'Caminhos com pontos dentro do payload: issue.title, commits.0.id; headers.X-GitHub-Event lê um cabeçalho. "é um de" aceita valores separados por vírgulas.',
      filterJson: "Filtro (JSON)",
      filterJsonHint: `Folhas '{"op", "path", …}' combinadas com '{"all": […]}', '{"any": […]}' ou '{"not": …}'.`,
      filterIgnored: 'Uma chamada que o filtro recusa recebe a resposta "ignored" e é registrada, sem executar nada.',
      templateHint: "Insira um valor do payload com '{field.path}', por exemplo '{issue.title}'.",
      variables: "Disponíveis aqui:",
      untrusted: "Os valores do payload são entrada não confiável: o prompt de uma tarefa os recebe atrás de um aviso, e o agente é escolhido aqui, nunca pelo payload.",
      actionN: "Ação {n}",
      actionType: "Tipo da ação {n}",
      webhookUrl: "Endereço (https) *",
      webhookHint: "O Timon envia por POST '{type, timestamp, data}' para cá, sendo data o payload como recebido, assinado com um segredo exibido uma única vez ao salvar. Repetido com espera progressiva por até 10 tentativas. Tudo o que o filtro deixa passar sai deste computador.",
      removeAction: "remover",
      addAction: "+ Ação",
      todoText: "Ideia *",
      todoNotes: "Notas",
      project: "Projeto (slug)",
      urgency: "Urgência",
      urgencyHint: "Mantida somente se resultar em um destes: {list}.",
      agent: "Agente *",
      agentHint: "O agente que recebe a tarefa.",
      taskType: "Tipo de tarefa",
      taskTitle: "Título da tarefa",
      taskPrompt: "Prompt *",
      rawPrompt: "Este prompt é enviado como escrito, modelos incluídos.",
      priority: "Prioridade",
      notifyTitle: "Título *",
      notifyBody: "Corpo",
      levelReport: "Relatório",
      levelAlert: "Alerta",
      urgent: "Urgente",
      silentReturn: "Retorno silencioso",
      silentReturnHint: "O relatório do agente fica onde a tarefa o coloca (as notas de uma ideia, uma notificação); o retorno dele nunca sobe ao orquestrador.",
      strictAgent: "Só este agente executa a tarefa",
      strictAgentHint: "A tarefa nunca é reatribuída ao agente a quem o projeto dá o tipo dela. Se este agente não puder executá-la, a tarefa fica bloqueada.",
      workflow: "Workflow",
      workflowHint: "Sua versão publicada é executada; o payload se torna a entrada da execução.",
      workflowUnpublished: "{name} (não publicado)",
      workflowNode: "Começar em",
      workflowNoEntry: "Este workflow não tem nó de entrada (manual, agendamento, webhook ou evento) para começar.",
      workflowsOff: "O módulo Workflows está desativado: esta ação não faz nada até que seja reativado.",
      scriptNote: "Executa um programa neste computador, sem agente e sem modelo: uma execução não custa nenhum token. Só você pode configurar isto — um agente nunca pode.",
      scriptCommand: "Programa *",
      scriptCommandHint: "Um nome no PATH, um caminho absoluto ou um caminho relativo à pasta. Sem shell: para usar um, escreva-o por extenso (bash, depois -c e a linha como argumentos).",
      scriptArgs: "Argumentos",
      scriptArgsHint: "Um por linha, passados como estão. Nada de um payload é inserido.",
      scriptCwd: "Pasta *",
      scriptCwdHint: "Caminho absoluto dentro de um projeto registrado. O programa é executado ali.",
      scriptEnv: "Segredos a injetar",
      scriptEnvHint: "Nomes de segredos do cofre, separados por vírgulas (modo injeção, concedidos globalmente ou a este projeto). Seus valores nunca aparecem no registro.",
      scriptTimeout: "Limite de tempo (s)",
      scriptNotify: "Avisar-me quando falhar",
      scriptOverlap: "Permitir que uma execução comece enquanto a anterior ainda está em andamento",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: 'Caminhos com pontos nos dados do evento: payload.id, payload.items.0.name; id e event leem o envelope. "é um de" aceita valores separados por vírgulas.',
      templateHintPlugin: "Insira um valor do evento com {example}: os valores ficam em payload.",
      payloadUnlisted: "Este plugin não lista seus campos: procure-os em payload, por exemplo {example}."
    },
    errors: {
      name: "Dê um nome ao gatilho.",
      cron: "Informe uma expressão cron.",
      slug: "Nome da rota: letras minúsculas, dígitos e hifens, começando por uma letra ou um dígito.",
      rateLimit: "Chamadas por minuto: um número inteiro maior que zero.",
      coalesceQuiet: "Período de silêncio: entre 0,5 e 3600 segundos.",
      coalesceMax: "Teto: entre 0,5 e 86400 segundos, ou vazio.",
      path: "Caminho inválido: {path}",
      value: "Condição em {path}: informe um valor.",
      filterJson: "O filtro não é um objeto JSON válido.",
      noAction: "Adicione pelo menos uma ação.",
      todoText: "Ação {n}: a ideia precisa de um texto.",
      webhookUrl: "Ação {n}: um endereço https, sem nome de usuário nem senha.",
      taskAgent: "Ação {n}: escolha um agente.",
      taskPrompt: "Ação {n}: a tarefa precisa de um prompt.",
      notifyTitle: "Ação {n}: a notificação precisa de um título.",
      workflowTarget: "Ação {n}: escolha um workflow e o nó em que ele começa.",
      scriptCommand: "Ação {n}: informe o programa a executar.",
      scriptCwd: "Ação {n}: a pasta deve ser um caminho absoluto.",
      scriptEnv: 'Ação {n}: "{name}" não é um nome de segredo (A-Z, 0-9, _).',
      scriptTimeout: "Ação {n}: o limite de tempo é um número inteiro de segundos, de 1 a {max}."
    },
    status: {
      received: "recebido",
      ignored: "ignorado",
      duplicate: "duplicado",
      coalesced: "agrupado",
      error: "erro",
      rejected: "rejeitado",
      test: "teste",
      dry_run: "simulação"
    },
    test: {
      title: "Enviar um exemplo — {name}",
      payload: "Payload (JSON, colado)",
      headers: "Cabeçalhos (JSON, opcional)",
      schedule: "Um agendamento não tem payload: o exemplo usa o horário do clique.",
      execute: "Executar as ações de verdade",
      dryRunHint: "Simulação: mostra o que as ações criariam, sem criar nada.",
      executeHint: "As ações são executadas de verdade e a chamada é registrada como teste.",
      send: "Enviar o exemplo",
      badPayload: "O payload não é um JSON válido.",
      badHeaders: `Cabeçalhos: um objeto JSON de valores de texto, por exemplo '{"X-GitHub-Event": "issues"}'.`,
      ignored: "O filtro recusa este payload: nada seria executado.",
      done: "criado ({id})",
      payloadPlugin: "Payload do evento (JSON, colado)",
      payloadPluginHint: "Este JSON é o payload do evento: {example} nas ações lê esse campo aqui."
    },
    journal: {
      title: "Registro — {name}",
      hint: "As últimas chamadas: recebida, ignorada pelo filtro, erro, duplicada (repetição ou nova tentativa já vista)…",
      refresh: "Atualizar",
      empty: "Nenhuma chamada ainda.",
      payload: "Payload recebido",
      scriptExit: "código de saída {code}",
      scriptTimedOut: "interrompido no limite de tempo",
      scriptNotStarted: "não iniciou",
      scriptDuration: "{s} s"
    },
    samples: {
      todoText: "Bug: {field}",
      taskTitle: "Triar {field}",
      notifyTitle: "{field} está bloqueado"
    }
  },
  routinesPage: {
    edit: "Editar rotina",
    new: "Nova rotina",
    close: "Fechar",
    name: "Nome *",
    namePlaceholder: "Backup diário, auditoria semanal…",
    prompt: "Prompt / descrição da tarefa *",
    promptPlaceholder: "O que o agente deve fazer a cada execução",
    agent: "Agente *",
    taskType: "Tipo de tarefa",
    project: "Projeto (slug, opcional)",
    enabled: "Ativada",
    strictAgent: "Só este agente executa as tarefas dela",
    strictAgentHint: "As tarefas dela nunca são reatribuídas ao agente a quem o projeto dá o tipo delas. O orquestrador do projeto é aceito; um agente com outra função, não.",
    mcpServers: "Servidores MCP de cada tarefa",
    mcpServersHint: "Uma tarefa começa sem servidor MCP: escolha os que o agente precisa em cada execução.",
    noMcpServers: "Nenhum servidor MCP configurado",
    cancel: "Cancelar",
    saving: "Salvando…",
    creating: "Criando…",
    save: "Salvar",
    create: "Criar rotina",
    updated: "Rotina atualizada",
    created: "Rotina criada",
    failed: "Falha: {status}",
    conversionFailed: "Falha na conversão",
    workflowCreated: "Workflow criado"
  },
  triggersView: {
    subtitle: "O que o Timon faz sozinho: em horários definidos, quando um serviço o chama ou quando algo acontece dentro do Timon.",
    search: "Buscar",
    empty: "Nada roda sozinho ainda. Crie uma rotina para passar uma tarefa a um agente em horários definidos, ou um webhook para que um serviço deixe trabalho no Timon.",
    noMatch: "Nenhum resultado.",
    paused: "Pausado",
    neverCalled: "Nunca chamado",
    neverRun: "Nunca executado",
    nextIn: "próximo {when}",
    lastAt: "último {when}",
    views: {
      label: "Visualização",
      list: "Lista",
      agenda: "Próximas execuções"
    },
    new: {
      button: "Novo",
      routine: "Em horários definidos, uma tarefa para um agente",
      routineHint: "Uma rotina: cada execução abre uma tarefa Kanban.",
      schedule: "Em horários definidos, outra ação",
      scheduleHint: "Uma notificação, uma ideia de TO DO, um workflow, um script…",
      webhook: "Quando um serviço chama o Timon",
      webhookHint: "Um webhook: GitHub, GitLab, Stripe, seu site…",
      event: "Quando algo acontece no Timon",
      eventHint: "Uma tarefa é fechada, uma missão termina, um agente escreve…"
    },
    filters: {
      label: "Filtros",
      all: "Todos",
      attention: "A verificar",
      when: "Quando",
      then: "Então",
      source: {
        schedule: "Em horários definidos",
        webhook: "Um serviço chama",
        event: "Evento do Timon"
      },
      action: {
        task: "Tarefa de agente",
        notify: "Notification",
        todo: "Ideia de TO DO",
        workflow: "Workflow",
        webhook: "Chamada de saída",
        script: "Script"
      }
    },
    groups: {
      attention: "A verificar",
      schedule: "Em horários definidos",
      webhook: "Quando um serviço chama",
      event: "Quando algo acontece"
    },
    when: {
      minutes: "A cada {n, plural, one {minuto} other {# minutos}}",
      hourly: "A cada hora",
      hourlyAt: "A cada hora no minuto :{minute}",
      hours: "A cada {n, plural, one {hora} other {# horas}}",
      hoursAt: "A cada {n, plural, one {hora} other {# horas}} no minuto :{minute}",
      daily: "Todos os dias às {times}",
      weekdays: "De segunda a sexta às {times}",
      weekends: "Nos fins de semana às {times}",
      weekly: "Toda {days} às {times}",
      monthly: "No dia {days} de cada mês às {times}",
      cron: "Agendamento {expr}",
      noSchedule: "Sem agendamento",
      github: "Quando o GitHub chama",
      gitlab: "Quando o GitLab chama",
      webhook: "Quando um serviço chama …/{slug}",
      noEvent: "Nenhum evento"
    },
    event: {
      task_done: "Quando uma tarefa é concluída",
      task_blocked: "Quando uma tarefa é bloqueada",
      mission_complete: "Quando uma missão termina",
      agent_message: "Quando um agente escreve",
      notification: "Quando chega uma notificação",
      todo_done: "Quando uma ideia de TO DO é concluída",
      todo_resolved: "Quando uma ideia de TO DO recebe seu resultado",
      plugin: "Quando {event} chega"
    },
    then: {
      task: "tarefa para {agent}",
      notify: "notification",
      todo: "Ideia de TO DO",
      workflow: "workflow",
      webhook: "chamada para {host}",
      script: "executa {command}",
      nothing: "nada",
      more: "{text} e {n, plural, one {mais #} other {mais #}}"
    },
    attention: {
      waiting: "Configurado por {agent}: aguarda você ativar.",
      failed: "A última execução falhou {when}.",
      rejected: "A última chamada foi recusada {when} (assinatura ou token)."
    },
    tag: {
      script: "script a aprovar",
      unavailable: "não pode disparar",
      waiting: "aguardando você",
      failed: "última execução falhou",
      rejected: "chamada recusada"
    },
    sheet: {
      back: "Todos os gatilhos",
      pause: "Pausar",
      resume: "Ativar",
      active: "Ativo",
      routine: "routine",
      switchOn: "Ativar agora",
      when: "Quando",
      if: "Se",
      then: "Então",
      zone: "fuso horário {tz}",
      machineZone: "hora desta máquina",
      next: "próximo: {when}",
      calls: "Um serviço chama este endereço",
      newSecret: "novo segredo",
      loopback: "O Timon só escuta nesta máquina. Para ser chamado pela internet, ele precisa de um túnel ou de um proxy reverso configurado por você.",
      runs: "Últimas execuções",
      noRuns: "Nenhuma execução ainda.",
      exit: "código de saída {code}",
      journal: "Registro completo",
      anyOf: "Quando qualquer uma destas for verdadeira:",
      allOf: "Quando todas estas forem verdadeiras:",
      advancedFilter: "Condições avançadas (JSON)",
      project: "Projeto {project}",
      edit: "Editar",
      test: "Testar",
      newSigningSecret: "Novo segredo de assinatura",
      delete: "Excluir",
      empty: "Escolha um gatilho para ver o que ele faz.",
      start: "Seus gatilhos aparecerão aqui."
    },
    agenda: {
      title: "Próximas execuções",
      hint: "Os agendamentos dos próximos {days} dias, na ordem em que rodam.",
      none: "Nenhum agendamento roda nos próximos dias.",
      today: "Hoje, {date}",
      tomorrow: "Amanhã, {date}",
      paused: "{count, plural, one {Pausado, não vai rodar:} other {Pausados, não vão rodar:}}",
      anytime: "A qualquer momento",
      anytimeHint: "Chamadas de um serviço e eventos dentro do Timon.",
      noOthers: "Nenhum gatilho de webhook ou de evento."
    },
    picker: {
      mode: "Repetição",
      modes: {
        minutes: "A cada poucos minutos",
        hours: "A cada poucas horas",
        daily: "Todos os dias",
        weekly: "Alguns dias da semana",
        monthly: "Uma vez por mês",
        cron: "Expressão cron"
      },
      at: "às",
      timeN: "Horário {n}",
      removeTime: "Remover o horário {n}",
      addTime: "horário",
      everyMinutes: "A cada quantos minutos",
      minutes: "minutes",
      everyHours: "A cada quantas horas",
      hoursAtMinute: "horas, no minuto",
      minute: "Minuto da hora",
      onDay: "no dia",
      day: "Dia do mês",
      days: "Dias da semana",
      cron: "Expressão cron",
      next: "Próximas: {runs}",
      noNext: "Nenhuma execução nos próximos dois meses.",
      problems: {
        times_minutes: "Vários horários precisam ter os mesmos minutos (9:00 e 13:00, não 9:00 e 13:30). Caso contrário, use uma expressão cron.",
        times_empty: "Adicione um horário.",
        days_empty: "Escolha pelo menos um dia.",
        cron_invalid: "Cinco campos: minuto, hora, dia do mês, mês, dia da semana.",
        every_range: "Fora do intervalo."
      }
    },
    routine: {
      more: "Projeto e servidores MCP"
    }
  },
  confirmDialog: {
    convert: "Converter",
    delete: "Excluir",
    renew: "Renovar"
  },
  workflows: {
    convertConfirm: "Converter esta rotina em um workflow? A rotina será desativada, não excluída.",
    convertToWorkflow: "Converter em workflow"
  },
  nav: {
    triggers: "Gatilhos"
  }
};

// ../triggers/locales/zh-CN.json
var zh_CN_default = {
  triggersPage: {
    eventUnavailable: {
      event_not_registered: "此插件事件当前未注册。",
      owner_not_an_account: "此触发器没有可接收插件事件的所属账户。",
      owner_cannot_use_plugin: "触发器的所有者无法使用此插件。"
    },
    title: "触发器",
    redirecting: "例行任务页面已移至「触发器」下的「例行任务」标签页…",
    loopback: {
      none: "未经身份验证的路由仅响应本机直接发给守护进程的请求。切勿通过隧道对外开放此类路由。"
    },
    loading: "正在加载…",
    forbidden: "你的账号没有管理触发器所需的 triggers:manage 权限。",
    loadFailed: "无法加载触发器：{error}",
    deleteConfirm: "要删除触发器「{name}」吗？它的日志也会一并删除。",
    deleted: "已删除触发器",
    copyUrl: "复制 Webhook 地址",
    urlCopied: "已复制地址",
    copyFailed: "复制失败：剪贴板拒绝了此次操作。",
    byAgent: "由 {agent} 发出",
    auth: {
      github: "GitHub 签名",
      gitlab: "GitLab 令牌",
      standard: "Standard Webhooks",
      generic: "Timon 签名",
      none: "无身份验证"
    },
    events: {
      task_done: "任务完成",
      task_blocked: "任务受阻",
      mission_complete: "任务会话结束",
      agent_message: "智能体消息",
      notification: "通知",
      todo_done: "待办想法已完成",
      todo_resolved: "待办想法处理结果"
    },
    actions: {
      todo: "待办想法",
      task: "智能体任务",
      notify: "通知",
      workflow: "运行工作流",
      webhook: "发送 Webhook",
      script: "运行脚本"
    },
    sources: {
      schedule: "定时",
      webhook: "Webhook",
      event: "事件"
    },
    saved: "已保存触发器",
    rotateConfirm: "要为「{name}」更换密钥吗？当前密钥会立即失效，必须更新发送方的配置。",
    rotateFailed: "守护进程未返回密钥",
    rotateOutboundConfirm: "要为「{name}」更换签名密钥吗？接收方在配置新密钥前会拒绝它的请求。",
    scriptApproval: {
      unapproved: "脚本未批准",
      changed: "脚本在批准后已更改",
      reapprove: "重新批准",
      confirm: "按当前状态批准“{name}”的脚本？之后的运行将使用这些文件。",
      done: "脚本已批准"
    },
    secret: {
      title: "Webhook 密钥",
      outboundTitle: "出站请求签名密钥",
      howtoOutbound: '将此密钥粘贴到接收服务的配置中。每个请求都携带 webhook-id、webhook-timestamp 和 webhook-signature（遵循 Standard Webhooks，使用此 whsec_ 密钥对 "id.timestamp.body" 计算 HMAC-SHA256）。此密钥不用于 Timon 接收的任何 Webhook。',
      once: "请立即复制，关闭后不再显示。如果丢失，请为此 Webhook 更换密钥。",
      label: "密钥（已遮盖）",
      copy: "复制密钥",
      copied: "已复制密钥",
      copyFailed: "复制失败：密钥已显示并选中，请在关闭前手动复制（Ctrl+C / ⌘C）。",
      revealedLabel: "密钥（因复制失败而显示）",
      done: "我已复制",
      howto: {
        github: "GitHub：打开仓库的 Settings → Webhooks → Add webhook。将下方地址填入 Payload URL，将内容类型设为 application/json，并将此密钥填入 Secret。",
        gitlab: "GitLab：打开 Settings → Webhooks。将下方地址填入 URL，将此密钥填入 Secret token。GitLab 会原样发送令牌，因此截获的请求可被重放。如果发送方支持签名，建议优先使用签名方式。",
        standard: "Standard Webhooks（Svix、Clerk、Resend 等）：将此签名密钥（whsec_…）粘贴到提供商的端点设置中。",
        generic: '自定义发送方：发送 X-Timon-Timestamp（Unix 时间戳，单位为秒）和 X-Timon-Signature: sha256=<hex HMAC-SHA256 of "timestamp.body" with this secret>。超过 5 分钟的请求会被拒绝。',
        none: "无需密钥：此路由仅响应来自本机的请求。"
      }
    },
    editor: {
      newTitle: "新建{source}触发器",
      editTitle: "编辑{source}触发器",
      create: "创建触发器",
      refused: "守护进程拒绝了请求：{error}",
      discardPrompt: "要放弃对此触发器的修改吗？",
      keepEditing: "继续编辑",
      discard: "放弃修改",
      name: "名称 *",
      namePlaceholder: {
        schedule: "每周摘要",
        webhook: "GitHub 议题",
        event: "任务受阻提醒"
      },
      tz: "时区（可选）",
      tzHint: "填写 IANA 时区名称。留空则使用守护进程的时区。",
      slug: "路由名称 *",
      slugHint: "仅使用小写字母、数字和连字符。此名称将作为请求地址的最后一段。",
      auth: "身份验证",
      authHint: {
        github: "X-Hub-Signature-256：请求正文的 HMAC。创建时自动生成密钥。",
        gitlab: "X-Gitlab-Token：每次请求都发送密钥原文。",
        standard: "使用 webhook-id、webhook-timestamp 和 webhook-signature 请求头，允许 ±5 分钟的时间偏差。",
        generic: "使用 X-Timon-Timestamp 和 X-Timon-Signature，允许 ±5 分钟的时间偏差。",
        none: "不验证来源：仅接受本机直接发给守护进程的请求。"
      },
      event: "事件",
      advanced: "请求限流与合并",
      rateLimit: "每分钟请求数（默认 30）",
      coalesceKey: "合并依据（字段路径）",
      coalesceQuiet: "静默期（秒）",
      coalesceMax: "最长等待时间（秒，可选）",
      coalesceHint: "同一对象的多次连续请求会合并，静默期结束后只执行一次操作。如果请求一直未停，也会在达到最长等待时间时执行一次。",
      enabled: "已启用",
      noFilterForSchedule: "定时触发没有载荷，无需筛选。请继续配置操作。",
      filterMode: "筛选",
      filterModes: {
        none: "所有请求",
        simple: "按条件筛选",
        json: "JSON（高级）"
      },
      combine: "执行条件",
      combineAll: "满足所有条件",
      combineAny: "满足任一条件",
      conditionPath: "条件 {n} 的路径",
      conditionOp: "条件 {n} 的运算符",
      conditionValue: "条件 {n} 的值",
      removeCondition: "移除条件 {n}",
      caseInsensitive: "忽略大小写",
      addCondition: "+ 添加条件",
      ops: {
        equals: "等于",
        not_equals: "不等于",
        contains: "包含",
        in: "属于",
        regex: "匹配正则表达式",
        exists: "存在",
        missing: "不存在"
      },
      pathHint: "用点号分隔载荷字段路径，例如 issue.title、commits.0.id；用 headers.X-GitHub-Event 读取请求头。「属于」的多个候选值用逗号分隔。",
      filterJson: "筛选器（JSON）",
      filterJsonHint: `用 '{"all": […]}'、'{"any": […]}' 或 '{"not": …}' 组合形如 '{"op", "path", …}' 的条件。`,
      filterIgnored: '未通过筛选的请求会收到 "ignored" 响应并记入日志，不会执行任何操作。',
      templateHint: "用 '{field.path}' 插入载荷中的值，例如 '{issue.title}'。",
      variables: "此处可用：",
      untrusted: "载荷中的值属于不可信输入，插入任务提示词时会附带警告。智能体只能在此处选择，不能由载荷指定。",
      actionN: "操作 {n}",
      actionType: "操作 {n} 的类型",
      webhookUrl: "地址（HTTPS）*",
      webhookHint: "Timon 向此地址 POST '{type, timestamp, data}'，其中 data 是收到的原始载荷。请求使用密钥签名，密钥仅在保存时显示一次。失败后会延时重试，总共最多尝试 10 次。所有通过筛选的数据都会发送到本机之外。",
      removeAction: "移除",
      addAction: "+ 添加操作",
      todoText: "想法 *",
      todoNotes: "备注",
      project: "项目（slug）",
      urgency: "紧急程度",
      urgencyHint: "模板渲染后的值必须是以下之一，否则不会保留：{list}。",
      agent: "智能体 *",
      agentHint: "接收此任务的智能体。",
      taskType: "任务类型",
      taskTitle: "任务标题",
      taskPrompt: "提示词 *",
      rawPrompt: "提示词将原样发送，包括其中的模板。",
      priority: "优先级",
      notifyTitle: "标题 *",
      notifyBody: "正文",
      levelReport: "报告",
      levelAlert: "警报",
      urgent: "紧急",
      silentReturn: "不向协调器汇报",
      silentReturnHint: "智能体的报告只保存在任务指定的位置（如想法的备注或通知），不会回传给协调器。",
      strictAgent: "仅由此智能体执行任务",
      strictAgentHint: "任务绝不会改派给项目中负责该类型的智能体。如果此智能体无法执行，任务将保持阻塞状态。",
      workflow: "工作流",
      workflowHint: "运行工作流的已发布版本，并将载荷作为本次运行的输入。",
      workflowUnpublished: "{name}（未发布）",
      workflowNode: "起始节点",
      workflowNoEntry: "此工作流没有可用的入口节点（手动、定时、Webhook 或事件）。",
      workflowsOff: "工作流模块已关闭。重新启用前，此操作不会执行。",
      scriptNote: "直接在本机运行程序，不使用智能体或模型，每次触发都不消耗 token。只有你能配置此操作，智能体不能配置。",
      scriptCommand: "程序 *",
      scriptCommandHint: "可填写 PATH 中的程序名、绝对路径或相对于工作目录的路径。默认不经 Shell；如需使用，请显式指定，例如将 bash 设为程序，将 -c 和命令行分别设为参数。",
      scriptArgs: "参数",
      scriptArgsHint: "每行一个参数，原样传入，不会插入任何载荷内容。",
      scriptCwd: "工作目录 *",
      scriptCwdHint: "已登记项目内的绝对路径，程序将在此目录中运行。",
      scriptEnv: "要注入的密钥",
      scriptEnvHint: "填写密钥库中用逗号分隔的密钥名称（须为注入模式，且已获全局或此项目的使用授权）。密钥值不会出现在日志中。",
      scriptTimeout: "超时时间（秒）",
      scriptNotify: "运行失败时提醒我",
      scriptOverlap: "允许上一次运行尚未结束时开始新一次运行",
      pluginEventSelected: "{plugin} · {event}",
      pathHintPlugin: "事件数据中以点分隔的路径：payload.id、payload.items.0.name；id 和 event 读取信封。“是以下之一”接受以逗号分隔的值。",
      templateHintPlugin: "使用 {example} 插入事件的值：这些值位于 payload 下。",
      payloadUnlisted: "此插件未列出其字段：请在 payload 下查找，例如 {example}。"
    },
    errors: {
      name: "请输入触发器名称。",
      cron: "请输入 cron 表达式。",
      slug: "路由名称只能包含小写字母、数字和连字符，且必须以字母或数字开头。",
      rateLimit: "每分钟请求数必须是正整数。",
      coalesceQuiet: "静默期必须介于 0.5 至 3600 秒之间。",
      coalesceMax: "最长等待时间须介于 0.5 至 86400 秒之间，也可留空。",
      path: "无效路径：{path}",
      value: "请为 {path} 的条件输入一个值。",
      filterJson: "筛选器不是有效的 JSON 对象。",
      noAction: "请至少添加一个操作。",
      todoText: "操作 {n}：请输入想法内容。",
      webhookUrl: "操作 {n}：请输入不含用户名和密码的 HTTPS 地址。",
      taskAgent: "操作 {n}：请选择智能体。",
      taskPrompt: "操作 {n}：请输入任务提示词。",
      notifyTitle: "操作 {n}：请输入通知标题。",
      workflowTarget: "操作 {n}：请选择工作流及其起始节点。",
      scriptCommand: "操作 {n}：请指定要运行的程序。",
      scriptCwd: "操作 {n}：工作目录必须是绝对路径。",
      scriptEnv: "操作 {n}：「{name}」不是有效的密钥名称（仅限 A-Z、0-9 和 _）。",
      scriptTimeout: "操作 {n}：超时时间必须是 1 至 {max} 秒之间的整数。"
    },
    status: {
      received: "已接收",
      ignored: "已忽略",
      duplicate: "重复请求",
      coalesced: "已合并",
      error: "出错",
      rejected: "已拒绝",
      test: "测试",
      dry_run: "试运行"
    },
    test: {
      title: "发送示例 — {name}",
      payload: "载荷（粘贴 JSON）",
      headers: "请求头（JSON，可选）",
      schedule: "定时触发没有载荷，示例使用点击时的时间。",
      execute: "实际执行操作",
      dryRunHint: "试运行只预览操作将创建的内容，不会实际创建。",
      executeHint: "操作会实际执行，并在日志中标记为测试。",
      send: "发送示例",
      badPayload: "载荷不是有效的 JSON。",
      badHeaders: `请求头必须是值均为字符串的 JSON 对象，例如 '{"X-GitHub-Event": "issues"}'。`,
      ignored: "此载荷未通过筛选，不会执行任何操作。",
      done: "已创建（{id}）",
      payloadPlugin: "事件载荷（粘贴的 JSON）",
      payloadPluginHint: "此 JSON 是事件的载荷：操作中的 {example} 会从这里读取该字段。"
    },
    journal: {
      title: "日志 — {name}",
      hint: "查看最近的请求：已接收、被筛选器忽略、出错或重复（重放或已处理过的重试）等。",
      refresh: "刷新",
      empty: "暂无请求。",
      payload: "收到的载荷",
      scriptExit: "退出码 {code}",
      scriptTimedOut: "已超时停止",
      scriptNotStarted: "未启动",
      scriptDuration: "{s} 秒"
    },
    samples: {
      todoText: "缺陷：{field}",
      taskTitle: "分类处理 {field}",
      notifyTitle: "{field} 已阻塞"
    }
  },
  routinesPage: {
    edit: "编辑例行任务",
    new: "新建例行任务",
    close: "关闭",
    name: "名称 *",
    namePlaceholder: "每日备份、每周审计…",
    prompt: "提示词 / 任务说明 *",
    promptPlaceholder: "智能体每次触发时要做什么",
    agent: "智能体 *",
    taskType: "任务类型",
    project: "项目（标识符，可选）",
    enabled: "已启用",
    strictAgent: "仅由此智能体执行其任务",
    strictAgentHint: "其任务绝不会改派给项目中负责该类型的智能体。可以选择项目的协调器，但不能选择其他角色的智能体。",
    mcpServers: "每个任务的 MCP 服务器",
    mcpServersHint: "任务启动时没有 MCP 服务器：请选择智能体每次运行所需的服务器。",
    noMcpServers: "未配置 MCP 服务器",
    cancel: "取消",
    saving: "正在保存…",
    creating: "正在创建…",
    save: "保存",
    create: "创建例行任务",
    updated: "例行任务已更新",
    created: "例行任务已创建",
    failed: "操作失败：{status}",
    conversionFailed: "转换失败",
    workflowCreated: "工作流已创建"
  },
  triggersView: {
    subtitle: "Timon 自动执行的操作：在固定时间、被服务调用时，或 Timon 内部发生某事时。",
    search: "搜索",
    empty: "目前没有自动运行的内容。创建例行任务，在固定时间把任务交给智能体；或创建 webhook，让服务把工作送入 Timon。",
    noMatch: "没有匹配项。",
    paused: "已暂停",
    neverCalled: "从未被调用",
    neverRun: "从未运行",
    nextIn: "下次 {when}",
    lastAt: "上次 {when}",
    views: {
      label: "视图",
      list: "列表",
      agenda: "即将运行"
    },
    new: {
      button: "新建",
      routine: "在固定时间，给智能体一个任务",
      routineHint: "例行任务：每次运行都会创建一个看板任务。",
      schedule: "在固定时间，执行其他操作",
      scheduleHint: "通知、TO DO 想法、工作流、脚本…",
      webhook: "当服务调用 Timon 时",
      webhookHint: "Webhook：GitHub、GitLab、Stripe、你的网站…",
      event: "当 Timon 中发生某事时",
      eventHint: "任务关闭、任务运行结束、智能体发消息…"
    },
    filters: {
      label: "筛选",
      all: "全部",
      attention: "需要查看",
      when: "何时",
      then: "然后",
      source: {
        schedule: "固定时间",
        webhook: "服务调用",
        event: "Timon 事件"
      },
      action: {
        task: "智能体任务",
        notify: "Notification",
        todo: "TO DO 想法",
        workflow: "Workflow",
        webhook: "对外调用",
        script: "Script"
      }
    },
    groups: {
      attention: "需要查看",
      schedule: "固定时间",
      webhook: "当服务调用时",
      event: "当某事发生时"
    },
    when: {
      minutes: "{n, plural, =1 {每分钟} other {每 # 分钟}}",
      hourly: "每小时",
      hourlyAt: "每小时的第 {minute} 分",
      hours: "{n, plural, =1 {每小时} other {每 # 小时}}",
      hoursAt: "{n, plural, =1 {每小时} other {每 # 小时}}的第 {minute} 分",
      daily: "每天 {times}",
      weekdays: "周一至周五 {times}",
      weekends: "周末 {times}",
      weekly: "每{days} {times}",
      monthly: "每月 {days} 日 {times}",
      cron: "计划 {expr}",
      noSchedule: "无计划",
      github: "当 GitHub 调用时",
      gitlab: "当 GitLab 调用时",
      webhook: "当服务调用 …/{slug} 时",
      noEvent: "无事件"
    },
    event: {
      task_done: "任务完成时",
      task_blocked: "任务阻塞时",
      mission_complete: "任务运行结束时",
      agent_message: "智能体发消息时",
      notification: "收到通知时",
      todo_done: "TO DO 想法完成时",
      todo_resolved: "TO DO 想法得出结果时",
      plugin: "收到 {event} 时"
    },
    then: {
      task: "给 {agent} 的任务",
      notify: "notification",
      todo: "TO DO 想法",
      workflow: "workflow",
      webhook: "调用 {host}",
      script: "运行 {command}",
      nothing: "无",
      more: "{text}，另有 {n, plural, other {# 项}}"
    },
    attention: {
      waiting: "由 {agent} 设置：等待你开启。",
      failed: "上次运行于 {when} 失败。",
      rejected: "上次调用于 {when} 被拒绝（签名或令牌）。"
    },
    tag: {
      script: "待批准的脚本",
      unavailable: "无法触发",
      waiting: "等待你处理",
      failed: "上次运行失败",
      rejected: "调用被拒绝"
    },
    sheet: {
      back: "所有触发器",
      pause: "暂停",
      resume: "开启",
      active: "已启用",
      routine: "routine",
      switchOn: "立即开启",
      when: "何时",
      if: "如果",
      then: "然后",
      zone: "时区 {tz}",
      machineZone: "此机器的时间",
      next: "下次：{when}",
      calls: "服务调用此地址",
      newSecret: "新密钥",
      loopback: "Timon 仅在此机器上监听。若要从互联网调用，需要你自行设置隧道或反向代理。",
      runs: "最近运行",
      noRuns: "尚未运行。",
      exit: "退出码 {code}",
      journal: "完整记录",
      anyOf: "满足以下任一条件时：",
      allOf: "满足以下所有条件时：",
      advancedFilter: "高级条件（JSON）",
      project: "项目 {project}",
      edit: "编辑",
      test: "测试",
      newSigningSecret: "新的签名密钥",
      delete: "删除",
      empty: "选择一个触发器以查看其作用。",
      start: "你的触发器将显示在此处。"
    },
    agenda: {
      title: "即将运行",
      hint: "未来 {days} 天的计划，按运行顺序排列。",
      none: "未来几天没有计划运行。",
      today: "今天，{date}",
      tomorrow: "明天，{date}",
      paused: "{count, plural, other {已暂停，不会运行：}}",
      anytime: "随时",
      anytimeHint: "来自服务的调用和 Timon 内部的事件。",
      noOthers: "没有 webhook 或事件触发器。"
    },
    picker: {
      mode: "重复",
      modes: {
        minutes: "每隔几分钟",
        hours: "每隔几小时",
        daily: "每天",
        weekly: "每周的某几天",
        monthly: "每月一次",
        cron: "Cron 表达式"
      },
      at: "时间",
      timeN: "时间 {n}",
      removeTime: "移除时间 {n}",
      addTime: "时间",
      everyMinutes: "每隔多少分钟",
      minutes: "minutes",
      everyHours: "每隔多少小时",
      hoursAtMinute: "小时，分钟：",
      minute: "每小时的第几分",
      onDay: "日期：",
      day: "每月的第几天",
      days: "星期几",
      cron: "Cron 表达式",
      next: "接下来：{runs}",
      noNext: "未来两个月内没有运行。",
      problems: {
        times_minutes: "多个时间的分钟数必须相同（9:00 和 13:00 可以，9:00 和 13:30 不行）。否则请使用 cron 表达式。",
        times_empty: "请添加时间。",
        days_empty: "请至少选择一天。",
        cron_invalid: "五个字段：分钟、小时、日、月、星期。",
        every_range: "超出范围。"
      }
    },
    routine: {
      more: "项目和 MCP 服务器"
    }
  },
  confirmDialog: {
    convert: "转换",
    delete: "删除",
    renew: "续期"
  },
  workflows: {
    convertConfirm: "要将此例行任务转换为工作流吗？该例行任务将被禁用，但不会被删除。",
    convertToWorkflow: "转换为工作流"
  },
  nav: {
    triggers: "触发器"
  }
};

// ../triggers/src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// ../triggers/src/scope.tsx
import { createElement as createElement3, Fragment } from "react";
import { scopedToPackage } from "@timon/system";
var Children = ({ children }) => /* @__PURE__ */ createElement3(Fragment, null, children);
var PackageScope = scopedToPackage("triggers", Children);
function paintedBy(plugin) {
  PackageScope = scopedToPackage(plugin, Children);
}

export {
  ArrowLeft,
  Bell,
  Bot,
  CalendarClock,
  ChevronDown,
  CircleAlert,
  Clock,
  Copy,
  History,
  KeyRound,
  Layers,
  Lightbulb,
  List,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Terminal,
  Trash2,
  Webhook,
  Workflow,
  X,
  Zap,
  TRIGGERS_MODULE,
  ROUTINES_MODULE,
  TRIGGERS_ROUTE,
  LEGACY_ROUTINES_ROUTE,
  sourceHref,
  AUTH_SCHEMES,
  EVENT_KINDS,
  isEventKind,
  TASK_TYPES,
  strictTypeMatters,
  URGENCIES,
  ACTION_TYPES,
  FILTER_OPS,
  PATH_RE,
  MAX_ACTIONS,
  needsScriptApproval,
  isScriptRun,
  hookUrl,
  emptyAction,
  emptyCondition,
  draftFromTrigger,
  draftToBody,
  slugify,
  SCHEDULE_VARIABLES,
  EVENT_VARIABLES,
  t,
  PackageScope,
  paintedBy
};
