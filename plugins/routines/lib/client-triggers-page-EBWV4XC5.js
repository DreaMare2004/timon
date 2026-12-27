import {
  ACTION_TYPES,
  AUTH_SCHEMES,
  ArrowLeft,
  Bell,
  Bot,
  CalendarClock,
  ChevronDown,
  CircleAlert,
  Clock,
  Copy,
  EVENT_KINDS,
  EVENT_VARIABLES,
  FILTER_OPS,
  History,
  KeyRound,
  Layers,
  Lightbulb,
  List,
  MAX_ACTIONS,
  PATH_RE,
  PackageScope,
  Pencil,
  Play,
  Plus,
  ROUTINES_MODULE,
  SCHEDULE_VARIABLES,
  Search,
  Send,
  TASK_TYPES,
  TRIGGERS_MODULE,
  Terminal,
  Trash2,
  URGENCIES,
  Webhook,
  Workflow,
  X,
  Zap,
  draftFromTrigger,
  draftToBody,
  emptyAction,
  emptyCondition,
  hookUrl,
  isEventKind,
  isScriptRun,
  needsScriptApproval,
  slugify,
  strictTypeMatters,
  t
} from "/api/ui/plugin-bundles/routines/client-chunk-PTVC3JH5.js";

// ../triggers/src/triggers-page.tsx
import { createElement as createElement10, Fragment as Fragment5, useEffect as useEffect6, useMemo, useState as useState8 } from "react";
import { isModuleExplicitlyOn, isModuleOn, toast as toast3, useAgentLabels as useAgentLabels2, useCapabilities } from "@timon/system";
import { apiErrorMessage as apiErrorMessage2, Button as Button6, cn as cn9, compareText, confirmAction, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@timon/ui";

// ../triggers/src/api.ts
import { apiErrorMessage } from "@timon/ui";
async function requestJson(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      cache: "no-store",
      headers: body === void 0 ? void 0 : { "content-type": "application/json" },
      body: body === void 0 ? void 0 : JSON.stringify(body)
    });
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = apiErrorMessage(data, { status: response.status });
    return { ok: false, status: response.status, error };
  }
  return { ok: true, status: response.status, data };
}
var TRIGGERS_API = "/api/ui/triggers";
function triggerApi(id, sub = "") {
  return `${TRIGGERS_API}/${encodeURIComponent(id)}${sub ? `/${sub}` : ""}`;
}

// ../triggers/src/agenda-view.tsx
import { createElement as createElement2 } from "react";
import { cn as cn2, formatDate as formatDate2, formatTime as formatTime2 } from "@timon/ui";

// ../triggers/src/automation-text.ts
import { formatDate, formatList, formatRelativeTime, formatTime } from "@timon/ui";

// ../triggers/src/schedule.ts
import { dateTimeFormat } from "@timon/system";
var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
var DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
function atom(text, names, offset) {
  if (/^\d+$/.test(text)) return Number(text);
  if (!names) return null;
  const index = names.indexOf(text.toLowerCase());
  return index < 0 ? null : index + offset;
}
function field(text, min, max, names = null, nameOffset = 0) {
  const out = /* @__PURE__ */ new Set();
  for (const part of text.split(",")) {
    const [range2, stepText, extra] = part.split("/");
    if (extra !== void 0 || range2 === void 0 || range2 === "") return null;
    const step = stepText === void 0 ? 1 : /^\d+$/.test(stepText) ? Number(stepText) : 0;
    if (step < 1) return null;
    let from;
    let to;
    if (range2 === "*") {
      from = min;
      to = max;
    } else if (range2.includes("-")) {
      const [a, b, more] = range2.split("-");
      if (more !== void 0 || a === void 0 || b === void 0) return null;
      from = atom(a, names, nameOffset);
      to = atom(b, names, nameOffset);
    } else {
      from = atom(range2, names, nameOffset);
      to = stepText === void 0 ? from : max;
    }
    if (from === null || to === null || from < min || to > max || from > to) return null;
    for (let value2 = from; value2 <= to; value2 += step) out.add(value2);
  }
  return [...out].sort((a, b) => a - b);
}
function parseCron(expr) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const [m, h, dom, mon, dow] = parts;
  const minute = field(m, 0, 59);
  const hour = field(h, 0, 23);
  const days = dom === "*" ? null : field(dom, 1, 31);
  const months = mon === "*" ? null : field(mon, 1, 12, MONTHS, 1);
  const weekdays = dow === "*" ? null : field(dow, 0, 7, DAYS, 0);
  if (!minute || !hour || dom !== "*" && !days || mon !== "*" && !months || dow !== "*" && !weekdays) return null;
  const dowSet = weekdays ? [...new Set(weekdays.map((d) => d % 7))].sort((a, b) => a - b) : null;
  return { minute, hour, dom: days, month: months, dow: dowSet };
}
var range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
var same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function stepOf(values, min, max) {
  if (values.length < 2 || values[0] !== min) return null;
  const step = values[1] - values[0];
  return same(values, range(0, Math.floor((max - min) / step)).map((i) => min + i * step)) ? step : null;
}
function describeCron(expr) {
  const custom = { kind: "custom", expr: expr.trim() };
  const f = parseCron(expr);
  if (!f || f.month) return custom;
  const everyHour = same(f.hour, range(0, 23));
  if (!f.dom && !f.dow && everyHour) {
    if (f.minute.length === 1) return { kind: "hourly", minute: f.minute[0] };
    const every = stepOf(f.minute, 0, 59);
    if (every) return { kind: "minutes", every };
    return custom;
  }
  if (f.minute.length !== 1) return custom;
  const minute = f.minute[0];
  if (!f.dom && !f.dow && f.hour.length > 1) {
    const every = stepOf(f.hour, 0, 23);
    if (every) return { kind: "hours", every, minute };
  }
  const times2 = f.hour.map((h) => ({ h, m: minute }));
  if (times2.length > 6) return custom;
  if (f.dom && f.dow) return custom;
  if (f.dom) return { kind: "monthly", days: f.dom, times: times2 };
  if (!f.dow || f.dow.length === 7) return { kind: "daily", times: times2 };
  if (same(f.dow, [1, 2, 3, 4, 5])) return { kind: "weekdays", times: times2 };
  if (same(f.dow, [0, 6])) return { kind: "weekends", times: times2 };
  return { kind: "weekly", days: f.dow, times: times2 };
}
var WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function partsIn(ms, tz) {
  let format;
  try {
    format = dateTimeFormat({
      timeZone: tz,
      hourCycle: "h23",
      month: "numeric",
      day: "numeric",
      weekday: "short",
      hour: "numeric",
      minute: "numeric"
    }, "en-US");
  } catch {
    return null;
  }
  const parts = {};
  for (const part of format.formatToParts(ms)) parts[part.type] = part.value;
  const weekday = WEEKDAY_INDEX[parts.weekday ?? ""];
  if (weekday === void 0) return null;
  return { month: Number(parts.month), day: Number(parts.day), weekday, hour: Number(parts.hour) % 24, minute: Number(parts.minute) };
}
function dayMatches(f, p) {
  if (f.month && !f.month.includes(p.month)) return false;
  if (f.dom && f.dow) return f.dom.includes(p.day) || f.dow.includes(p.weekday);
  if (f.dom) return f.dom.includes(p.day);
  if (f.dow) return f.dow.includes(p.weekday);
  return true;
}
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
function nextRuns(expr, opts) {
  const f = parseCron(expr);
  if (!f) return [];
  const max = opts.max ?? 50;
  const out = [];
  const minutes = new Set(f.minute);
  for (let start = Math.floor(opts.from / HOUR) * HOUR; start < opts.to && out.length < max; start += HOUR) {
    const first = partsIn(start, opts.tz);
    if (!first) return [];
    const cuts = first.minute === 0 ? [start] : [start, start + (60 - first.minute) * MINUTE];
    for (let i = 0; i < cuts.length; i++) {
      const at = cuts[i];
      const p = i === 0 ? first : partsIn(at, opts.tz);
      if (!p || !f.hour.includes(p.hour) || !dayMatches(f, p)) continue;
      const end = cuts[i + 1] ?? start + HOUR;
      for (let ms = at; ms < end; ms += MINUTE) {
        const minute = p.minute + (ms - at) / MINUTE;
        if (minutes.has(minute) && ms >= opts.from && ms < opts.to) out.push(ms);
      }
    }
  }
  return out.sort((a, b) => a - b).slice(0, max);
}
var SCHEDULE_MODES = ["minutes", "hours", "daily", "weekly", "monthly", "cron"];
function draftFromCron(expr) {
  const shape = describeCron(expr);
  switch (shape.kind) {
    case "minutes":
      return { mode: "minutes", every: shape.every };
    case "hourly":
      return { mode: "hours", every: 1, minute: shape.minute };
    case "hours":
      return { mode: "hours", every: shape.every, minute: shape.minute };
    case "daily":
      return { mode: "daily", times: shape.times };
    case "weekdays":
      return { mode: "weekly", days: [1, 2, 3, 4, 5], times: shape.times };
    case "weekends":
      return { mode: "weekly", days: [0, 6], times: shape.times };
    case "weekly":
      return { mode: "weekly", days: shape.days, times: shape.times };
    case "monthly":
      return shape.days.length === 1 ? { mode: "monthly", day: shape.days[0], times: shape.times } : { mode: "cron", expr: expr.trim() };
    default:
      return { mode: "cron", expr: expr.trim() };
  }
}
function timeFields(times2) {
  if (times2.length === 0) return { ok: false, problem: "times_empty" };
  const minute = times2[0].m;
  if (times2.some((time) => time.m !== minute)) return { ok: false, problem: "times_minutes" };
  const hours = [...new Set(times2.map((time) => time.h))].sort((a, b) => a - b);
  return { ok: true, minute, hours: hours.join(",") };
}
function compactDays(days) {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (same(sorted, [1, 2, 3, 4, 5])) return "1-5";
  return sorted.join(",");
}
function cronFromDraft(draft) {
  switch (draft.mode) {
    case "minutes":
      if (!Number.isInteger(draft.every) || draft.every < 1 || draft.every > 59) return { ok: false, problem: "every_range" };
      return { ok: true, cron: draft.every === 1 ? "* * * * *" : `*/${draft.every} * * * *` };
    case "hours":
      if (!Number.isInteger(draft.every) || draft.every < 1 || draft.every > 23) return { ok: false, problem: "every_range" };
      return { ok: true, cron: `${draft.minute} ${draft.every === 1 ? "*" : `*/${draft.every}`} * * *` };
    case "daily": {
      const t2 = timeFields(draft.times);
      return t2.ok ? { ok: true, cron: `${t2.minute} ${t2.hours} * * *` } : t2;
    }
    case "weekly": {
      if (draft.days.length === 0) return { ok: false, problem: "days_empty" };
      const t2 = timeFields(draft.times);
      return t2.ok ? { ok: true, cron: `${t2.minute} ${t2.hours} * * ${draft.days.length === 7 ? "*" : compactDays(draft.days)}` } : t2;
    }
    case "monthly": {
      if (!Number.isInteger(draft.day) || draft.day < 1 || draft.day > 31) return { ok: false, problem: "every_range" };
      const t2 = timeFields(draft.times);
      return t2.ok ? { ok: true, cron: `${t2.minute} ${t2.hours} ${draft.day} * *` } : t2;
    }
    case "cron":
      return parseCron(draft.expr) ? { ok: true, cron: draft.expr.trim().split(/\s+/).join(" ") } : { ok: false, problem: "cron_invalid" };
  }
}
function switchMode(draft, mode) {
  if (draft.mode === mode) return draft;
  const times2 = "times" in draft && draft.times.length ? draft.times : [{ h: 9, m: 0 }];
  switch (mode) {
    case "minutes":
      return { mode, every: 15 };
    case "hours":
      return { mode, every: 1, minute: 0 };
    case "daily":
      return { mode, times: times2 };
    case "weekly":
      return { mode, days: draft.mode === "weekly" ? draft.days : [1], times: times2 };
    case "monthly":
      return { mode, day: 1, times: times2 };
    case "cron": {
      const built = cronFromDraft(draft);
      return { mode, expr: built.ok ? built.cron : "0 9 * * *" };
    }
  }
}

// ../triggers/src/automation-text.ts
function clockText(clock) {
  return formatTime(new Date(2e3, 0, 3, clock.h, clock.m), { hour: "numeric", minute: "2-digit" });
}
function dayName(day, width = "long") {
  return formatDate(new Date(2e3, 0, 2 + day % 7), { weekday: width });
}
var times = (list) => formatList(list.map(clockText));
var pad = (n) => String(n).padStart(2, "0");
function scheduleText(cron) {
  const shape = describeCron(cron);
  switch (shape.kind) {
    case "minutes":
      return t("triggersView.when.minutes", { n: shape.every });
    case "hourly":
      return shape.minute === 0 ? t("triggersView.when.hourly") : t("triggersView.when.hourlyAt", { minute: pad(shape.minute) });
    case "hours":
      return shape.minute === 0 ? t("triggersView.when.hours", { n: shape.every }) : t("triggersView.when.hoursAt", { n: shape.every, minute: pad(shape.minute) });
    case "daily":
      return t("triggersView.when.daily", { times: times(shape.times) });
    case "weekdays":
      return t("triggersView.when.weekdays", { times: times(shape.times) });
    case "weekends":
      return t("triggersView.when.weekends", { times: times(shape.times) });
    case "weekly":
      return t("triggersView.when.weekly", { days: formatList(shape.days.map((d) => dayName(d))), times: times(shape.times) });
    case "monthly":
      return t("triggersView.when.monthly", { days: formatList(shape.days.map(String)), times: times(shape.times) });
    case "custom":
      return t("triggersView.when.cron", { expr: shape.expr });
  }
}
function eventLabel(event) {
  return isEventKind(event) ? t(`triggersView.event.${event}`) : t("triggersView.event.plugin", { event });
}
function whenText(item) {
  if (item.source === "schedule") return item.cron ? scheduleText(item.cron) : t("triggersView.when.noSchedule");
  const config = item.trigger?.config;
  if (item.source === "webhook") {
    const auth = config?.auth;
    const slug = item.trigger?.slug ?? "";
    if (auth === "github") return t("triggersView.when.github");
    if (auth === "gitlab") return t("triggersView.when.gitlab");
    return t("triggersView.when.webhook", { slug });
  }
  const event = config?.event;
  return event ? eventLabel(event) : t("triggersView.when.noEvent");
}
function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
function basename(command) {
  return command.split(/[\\/]/).pop() || command;
}
function actionText(action, agentLabel = (name) => name) {
  switch (action.type) {
    case "task":
      return t("triggersView.then.task", { agent: agentLabel(action.agent) });
    case "notify":
      return t("triggersView.then.notify");
    case "todo":
      return t("triggersView.then.todo");
    case "workflow":
      return t("triggersView.then.workflow");
    case "webhook":
      return t("triggersView.then.webhook", { host: hostOf(action.url) });
    case "script":
      return t("triggersView.then.script", { command: basename(action.command) });
  }
}
function actionDetail(action) {
  switch (action.type) {
    case "task":
      return action.prompt;
    case "notify":
      return action.body ? `${action.title} · ${action.body}` : action.title;
    case "todo":
      return action.text;
    case "workflow":
      return action.workflow;
    case "webhook":
      return action.url;
    case "script":
      return [action.command, ...action.args ?? []].join(" ");
  }
}
function thenText(actions, agentLabel) {
  const [first, ...rest] = actions;
  if (!first) return t("triggersView.then.nothing");
  const text = actionText(first, agentLabel);
  return rest.length ? t("triggersView.then.more", { text, n: rest.length }) : text;
}
function attentionText(attention, now = Date.now()) {
  switch (attention.kind) {
    case "script":
      return t(`triggersPage.scriptApproval.${attention.state}`);
    case "unavailable":
      return t(`triggersPage.eventUnavailable.${attention.code}`);
    case "waiting":
      return t("triggersView.attention.waiting", { agent: attention.agent });
    case "failed":
      return t(attention.status === "rejected" ? "triggersView.attention.rejected" : "triggersView.attention.failed", {
        when: formatRelativeTime(attention.at, now, "long")
      });
  }
}
function attentionTag(attention) {
  return t(`triggersView.tag.${attention.kind === "failed" && attention.status === "rejected" ? "rejected" : attention.kind}`);
}

// ../triggers/src/automations.ts
var FAILED = ["error", "rejected"];
function attentionOf(trigger, last) {
  if (trigger && needsScriptApproval(trigger)) return { kind: "script", state: trigger.script_approval };
  if (trigger?.enabled && trigger.unavailable) return { kind: "unavailable", code: trigger.unavailable };
  if (trigger && !trigger.enabled && trigger.creator_agent && trigger.last_run_at === null && trigger.created_at === trigger.updated_at) {
    return { kind: "waiting", agent: trigger.creator_agent };
  }
  if (last && FAILED.includes(last.status)) return { kind: "failed", at: last.at, status: last.status, reason: last.reason };
  return null;
}
function fromRoutine(routine, trigger, last) {
  return {
    id: routine.id,
    name: routine.name,
    source: "schedule",
    enabled: routine.enabled === 1,
    routine,
    trigger,
    cron: routine.cron_expr,
    tz: trigger?.config && "cron" in trigger.config ? trigger.config.tz ?? null : null,
    actions: [{ type: "task", agent: routine.agent_name, prompt: routine.prompt, task_type: routine.task_type, project: routine.project }],
    last_run_at: routine.last_run_at,
    next_run_at: routine.next_run_at,
    created_at: routine.created_at,
    attention: attentionOf(trigger, last)
  };
}
function fromTrigger(trigger, last) {
  const schedule = trigger.source === "schedule" ? trigger.config : null;
  return {
    id: trigger.id,
    name: trigger.name,
    source: trigger.source,
    enabled: trigger.enabled,
    routine: null,
    trigger,
    cron: schedule?.cron ?? null,
    tz: schedule?.tz ?? null,
    actions: trigger.actions ?? [],
    last_run_at: trigger.last_run_at,
    next_run_at: trigger.next_run_at,
    created_at: trigger.created_at,
    attention: attentionOf(trigger, last)
  };
}
function mergeAutomations(routines, triggers, last = /* @__PURE__ */ new Map()) {
  const byId = new Map((triggers ?? []).map((trigger) => [trigger.id, trigger]));
  const routineIds = new Set((routines ?? []).map((routine) => routine.id));
  return [
    ...(routines ?? []).map((routine) => fromRoutine(routine, byId.get(routine.id) ?? null, last.get(routine.id))),
    ...(triggers ?? []).filter((trigger) => !routineIds.has(trigger.id) && !(routines && trigger.created_by === "routine")).map((trigger) => fromTrigger(trigger, last.get(trigger.id)))
  ];
}
var ACTION_FILTERS = ["task", "notify", "todo", "workflow", "webhook", "script"];
function matchesFilter(item, filter) {
  switch (filter.kind) {
    case "all":
      return true;
    case "attention":
      return item.attention !== null;
    case "source":
      return item.source === filter.source;
    case "action":
      return item.actions.some((action) => action.type === filter.action);
  }
}
function filterFromSearch(search) {
  const params = new URLSearchParams(search);
  const value2 = params.get("filter") ?? params.get("tab") ?? "";
  if (value2 === "attention") return { kind: "attention" };
  const source = { routines: "schedule", schedule: "schedule", webhooks: "webhook", webhook: "webhook", events: "event", event: "event" }[value2];
  if (source) return { kind: "source", source };
  const action = value2.startsWith("action:") ? value2.slice("action:".length) : "";
  if (ACTION_FILTERS.includes(action)) return { kind: "action", action };
  return { kind: "all" };
}
function filterToSearch(filter) {
  switch (filter.kind) {
    case "all":
      return null;
    case "attention":
      return "attention";
    case "source":
      return filter.source;
    case "action":
      return `action:${filter.action}`;
  }
}
function sameFilter(a, b) {
  return filterToSearch(a) === filterToSearch(b);
}
var SOURCE_ORDER = ["schedule", "webhook", "event"];
function groupAutomations(items, compare) {
  const order = (a, b) => Number(b.enabled) - Number(a.enabled) || compare(a.name, b.name);
  const attention = items.filter((item) => item.attention).sort(order);
  const groups = attention.length ? [{ key: "attention", items: attention }] : [];
  for (const source of SOURCE_ORDER) {
    const list = items.filter((item) => !item.attention && item.source === source).sort(order);
    if (list.length) groups.push({ key: source, items: list });
  }
  return groups;
}
function countBy(items) {
  const source = { schedule: 0, webhook: 0, event: 0 };
  const action = {};
  for (const item of items) {
    source[item.source] += 1;
    for (const type of new Set(item.actions.map((a) => a.type))) action[type] = (action[type] ?? 0) + 1;
  }
  return { all: items.length, attention: items.filter((item) => item.attention).length, source, action };
}
function agendaRuns(items, opts) {
  const to = opts.from + opts.days * 24 * 36e5;
  const runs = [];
  for (const item of items) {
    if (item.source !== "schedule" || !item.cron) continue;
    for (const at of nextRuns(item.cron, { from: opts.from, to, tz: item.tz ?? void 0, max: 60 })) runs.push({ at, item });
  }
  return runs.sort((a, b) => a.at - b.at || a.item.name.localeCompare(b.item.name)).slice(0, opts.max ?? 300);
}
function matchesQuery(item, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const config = item.trigger?.config;
  const words = [
    item.name,
    item.cron ?? "",
    item.trigger?.slug ?? "",
    typeof config?.event === "string" ? config.event : "",
    ...item.actions.flatMap((action) => Object.values(action).filter((v) => typeof v === "string"))
  ];
  return words.some((word) => word.toLowerCase().includes(q));
}

// ../triggers/src/automation-list.tsx
import { createElement } from "react";
import { cn, formatRelativeTime as formatRelativeTime2 } from "@timon/ui";
var SOURCE_ICON = {
  schedule: Clock,
  webhook: Webhook,
  event: Zap
};
var ACTION_ICON = {
  task: Bot,
  notify: Bell,
  todo: Lightbulb,
  workflow: Workflow,
  webhook: Send,
  script: Terminal
};
var SOURCE_TINT = {
  schedule: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  webhook: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  event: "bg-amber-500/15 text-amber-700 dark:text-amber-300"
};
function SourceTile({ source, attention = false }) {
  const Icon = attention ? CircleAlert : SOURCE_ICON[source];
  return /* @__PURE__ */ createElement(
    "span",
    {
      "aria-hidden": true,
      className: cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", attention ? "bg-destructive/15 text-destructive" : SOURCE_TINT[source])
    },
    /* @__PURE__ */ createElement(Icon, { className: "h-4 w-4" })
  );
}
function filterLabel(filter) {
  switch (filter.kind) {
    case "all":
      return t("triggersView.filters.all");
    case "attention":
      return t("triggersView.filters.attention");
    case "source":
      return t(`triggersView.filters.source.${filter.source}`);
    case "action":
      return t(`triggersView.filters.action.${filter.action}`);
  }
}
function countOf(counts, filter) {
  switch (filter.kind) {
    case "all":
      return counts.all;
    case "attention":
      return counts.attention;
    case "source":
      return counts.source[filter.source];
    case "action":
      return counts.action[filter.action] ?? 0;
  }
}
function offered(counts) {
  return {
    top: [{ kind: "all" }, ...counts.attention ? [{ kind: "attention" }] : []],
    sources: SOURCE_ORDER.map((source) => ({ kind: "source", source })),
    actions: ACTION_FILTERS.filter((action) => counts.action[action]).map((action) => ({ kind: "action", action }))
  };
}
function FilterIcon({ filter }) {
  const Icon = filter.kind === "all" ? Layers : filter.kind === "attention" ? CircleAlert : filter.kind === "source" ? SOURCE_ICON[filter.source] : ACTION_ICON[filter.action];
  return /* @__PURE__ */ createElement(Icon, { className: "h-3.5 w-3.5" });
}
function FilterNav({ items, filter, onFilter }) {
  const counts = countBy(items);
  const { top, sources, actions } = offered(counts);
  const entry = (f) => {
    const current = sameFilter(f, filter);
    return /* @__PURE__ */ createElement(
      "button",
      {
        key: filterToSearch(f) ?? "all",
        type: "button",
        onClick: () => onFilter(f),
        "aria-current": current ? "page" : void 0,
        "data-triggers-filter": filterToSearch(f) ?? "all",
        className: cn(
          "flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px]",
          current ? "bg-card font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          f.kind === "attention" && !current && "text-destructive"
        )
      },
      /* @__PURE__ */ createElement("span", { className: "shrink-0" }, /* @__PURE__ */ createElement(FilterIcon, { filter: f })),
      /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate" }, filterLabel(f)),
      /* @__PURE__ */ createElement("span", { className: "text-[12px] tabular-nums text-muted-foreground" }, countOf(counts, f))
    );
  };
  return /* @__PURE__ */ createElement("nav", { "aria-label": t("triggersView.filters.label"), className: "flex flex-col gap-0.5" }, top.map(entry), /* @__PURE__ */ createElement("div", { className: "mx-2.5 mb-1 mt-5 text-[11.5px] font-medium text-muted-foreground" }, t("triggersView.filters.when")), sources.map(entry), actions.length ? /* @__PURE__ */ createElement("div", { className: "mx-2.5 mb-1 mt-5 text-[11.5px] font-medium text-muted-foreground" }, t("triggersView.filters.then")) : null, actions.map(entry));
}
function FilterSelect({ items, filter, onFilter }) {
  const counts = countBy(items);
  const { top, sources, actions } = offered(counts);
  const option = (f) => {
    const value2 = filterToSearch(f) ?? "all";
    return /* @__PURE__ */ createElement("option", { key: value2, value: value2 }, `${filterLabel(f)} (${countOf(counts, f)})`);
  };
  return /* @__PURE__ */ createElement(
    "select",
    {
      "aria-label": t("triggersView.filters.label"),
      value: filterToSearch(filter) ?? "all",
      onChange: (e) => onFilter(filterFromSearch(`?filter=${encodeURIComponent(e.target.value)}`)),
      "data-triggers-filter-select": "",
      className: "h-9 w-full rounded-lg bg-field px-3 text-[13px] outline-none [@media_(pointer:coarse)]:text-[16px] focus-visible:ring-1 focus-visible:ring-ring"
    },
    top.map(option),
    /* @__PURE__ */ createElement("optgroup", { label: t("triggersView.filters.when") }, sources.map(option)),
    actions.length ? /* @__PURE__ */ createElement("optgroup", { label: t("triggersView.filters.then") }, actions.map(option)) : null
  );
}
function Status({ item, now }) {
  if (item.attention) {
    return /* @__PURE__ */ createElement("span", { className: "shrink-0 whitespace-nowrap text-[11.5px] text-destructive" }, attentionTag(item.attention));
  }
  if (!item.enabled) {
    return /* @__PURE__ */ createElement("span", { className: "shrink-0 whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[11.5px] text-muted-foreground" }, t("triggersView.paused"));
  }
  const next = item.source === "schedule" && item.next_run_at && item.next_run_at > now ? item.next_run_at : null;
  const last = item.last_run_at;
  if (!next && !last) {
    return /* @__PURE__ */ createElement("span", { className: "shrink-0 whitespace-nowrap text-[11.5px] text-muted-foreground" }, t(item.source === "webhook" ? "triggersView.neverCalled" : "triggersView.neverRun"));
  }
  return /* @__PURE__ */ createElement("span", { className: "flex shrink-0 flex-col items-end whitespace-nowrap text-[11.5px] leading-tight text-muted-foreground" }, next ? /* @__PURE__ */ createElement("span", { className: "text-foreground/80" }, t("triggersView.nextIn", { when: formatRelativeTime2(next, now) })) : null, last ? /* @__PURE__ */ createElement("span", null, t("triggersView.lastAt", { when: formatRelativeTime2(last, now) })) : null);
}
function AutomationRows({ groups, selected, onOpen, agentLabel, now }) {
  return /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-1 px-2 pb-4" }, groups.map((group) => /* @__PURE__ */ createElement("section", { key: group.key, "aria-label": t(`triggersView.groups.${group.key}`), "data-triggers-group": group.key }, /* @__PURE__ */ createElement("h2", { className: cn("m-0 px-4 pb-1.5 pt-3 text-[11.5px] font-medium", group.key === "attention" ? "text-destructive" : "text-muted-foreground") }, t(`triggersView.groups.${group.key}`)), /* @__PURE__ */ createElement("ul", { className: "m-0 flex list-none flex-col gap-0.5 p-0" }, group.items.map((item) => /* @__PURE__ */ createElement("li", { key: item.id }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => onOpen(item),
      "aria-current": item.id === selected ? "true" : void 0,
      "data-automation": item.id,
      "data-automation-name": item.name,
      className: cn("flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left", item.id === selected ? "bg-muted" : "hover:bg-muted/50")
    },
    /* @__PURE__ */ createElement(SourceTile, { source: item.source }),
    /* @__PURE__ */ createElement("span", { className: cn("min-w-0 flex-1", !item.enabled && !item.attention && "opacity-55") }, /* @__PURE__ */ createElement("span", { className: "block truncate text-[13.5px] font-medium" }, item.name), /* @__PURE__ */ createElement("span", { className: "block truncate text-[12px] text-muted-foreground" }, whenText(item), " ", /* @__PURE__ */ createElement("span", { "aria-hidden": true }, "→"), " ", thenText(item.actions, agentLabel))),
    /* @__PURE__ */ createElement(Status, { item, now })
  )))))));
}

// ../triggers/src/agenda-view.tsx
var DAYS2 = 7;
function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function dayTitle(ms, now) {
  if (dayKey(ms) === dayKey(now)) return t("triggersView.agenda.today", { date: formatDate2(ms, { weekday: "long", day: "numeric", month: "long" }) });
  if (dayKey(ms) === dayKey(now + 24 * 36e5)) return t("triggersView.agenda.tomorrow", { date: formatDate2(ms, { weekday: "long", day: "numeric", month: "long" }) });
  return formatDate2(ms, { weekday: "long", day: "numeric", month: "long" });
}
function Line({ item, onOpen, agentLabel, selected }) {
  return /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => onOpen(item),
      "aria-current": selected ? "true" : void 0,
      "data-agenda-other": item.id,
      className: cn2("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left", selected ? "bg-muted" : "hover:bg-muted/50")
    },
    /* @__PURE__ */ createElement2(SourceTile, { source: item.source, attention: item.attention !== null }),
    /* @__PURE__ */ createElement2("span", { className: cn2("min-w-0 flex-1", !item.enabled && "opacity-55") }, /* @__PURE__ */ createElement2("span", { className: "block truncate text-[13px] font-medium" }, item.name), /* @__PURE__ */ createElement2("span", { className: "block truncate text-[12px] text-muted-foreground" }, whenText(item), " ", /* @__PURE__ */ createElement2("span", { "aria-hidden": true }, "→"), " ", thenText(item.actions, agentLabel))),
    !item.enabled ? /* @__PURE__ */ createElement2("span", { className: "shrink-0 text-[11.5px] text-muted-foreground" }, t("triggersView.paused")) : null
  );
}
function AgendaView({ items, onOpen, agentLabel, selected, now }) {
  const runs = agendaRuns(items.filter((item) => item.enabled), { from: now, days: DAYS2 });
  const paused = items.filter((item) => item.source === "schedule" && !item.enabled);
  const days = [];
  for (const run of runs) {
    const key = dayKey(run.at);
    const last = days[days.length - 1];
    if (last?.key === key) last.runs.push(run);
    else days.push({ key, at: run.at, runs: [run] });
  }
  const others = items.filter((item) => item.source !== "schedule");
  return /* @__PURE__ */ createElement2("div", { className: "grid gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]", "data-triggers-agenda": "" }, /* @__PURE__ */ createElement2("section", { className: "min-w-0 rounded-2xl bg-card px-4 py-4", "aria-label": t("triggersView.agenda.title") }, /* @__PURE__ */ createElement2("h2", { className: "m-0 text-[14px] font-semibold" }, t("triggersView.agenda.title")), /* @__PURE__ */ createElement2("p", { className: "m-0 mt-0.5 text-[12px] text-muted-foreground" }, t("triggersView.agenda.hint", { days: DAYS2 })), days.length === 0 ? /* @__PURE__ */ createElement2("p", { className: "m-0 mt-4 text-[13px] text-muted-foreground" }, t("triggersView.agenda.none")) : null, days.map((day) => /* @__PURE__ */ createElement2("div", { key: day.key, className: "mt-4", "data-agenda-day": day.key }, /* @__PURE__ */ createElement2("h3", { className: "m-0 mb-1.5 text-[11.5px] font-medium first-letter:uppercase text-muted-foreground" }, dayTitle(day.at, now)), /* @__PURE__ */ createElement2("ul", { className: "m-0 flex list-none flex-col gap-1 p-0" }, day.runs.map((run) => /* @__PURE__ */ createElement2("li", { key: `${run.item.id}-${run.at}` }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => onOpen(run.item),
      "aria-current": run.item.id === selected ? "true" : void 0,
      "data-agenda-run": run.item.id,
      className: cn2(
        "grid w-full grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2 text-left",
        run.item.id === selected ? "bg-muted" : "bg-muted/40 hover:bg-muted/70"
      )
    },
    /* @__PURE__ */ createElement2("span", { className: "text-[13px] font-semibold tabular-nums text-sky-600 dark:text-sky-300" }, formatTime2(run.at, { hour: "numeric", minute: "2-digit" })),
    /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, /* @__PURE__ */ createElement2("span", { className: "block truncate text-[13px] font-medium" }, run.item.name), /* @__PURE__ */ createElement2("span", { className: "block truncate text-[12px] text-muted-foreground" }, thenText(run.item.actions, agentLabel))),
    /* @__PURE__ */ createElement2(
      "span",
      {
        "aria-hidden": true,
        className: cn2("h-2 w-2 rounded-full", run.item.attention ? "bg-destructive" : "bg-[hsl(var(--success))]")
      }
    )
  )))))), paused.length ? /* @__PURE__ */ createElement2("p", { className: "m-0 mt-5 text-[12px] text-muted-foreground", "data-agenda-paused": "" }, t("triggersView.agenda.paused", { count: paused.length }), " ", paused.map((item, index) => /* @__PURE__ */ createElement2("span", { key: item.id }, index ? ", " : "", /* @__PURE__ */ createElement2("button", { type: "button", onClick: () => onOpen(item), className: "text-foreground/80 hover:underline" }, item.name)))) : null), /* @__PURE__ */ createElement2("section", { className: "min-w-0 rounded-2xl bg-card px-3 py-4", "aria-label": t("triggersView.agenda.anytime") }, /* @__PURE__ */ createElement2("h2", { className: "m-0 px-1 text-[14px] font-semibold" }, t("triggersView.agenda.anytime")), /* @__PURE__ */ createElement2("p", { className: "m-0 mt-0.5 px-1 text-[12px] text-muted-foreground" }, t("triggersView.agenda.anytimeHint")), others.length === 0 ? /* @__PURE__ */ createElement2("p", { className: "m-0 mt-4 px-1 text-[13px] text-muted-foreground" }, t("triggersView.agenda.noOthers")) : null, /* @__PURE__ */ createElement2("div", { className: "mt-3 flex flex-col gap-0.5" }, others.map((item) => /* @__PURE__ */ createElement2(Line, { key: item.id, item, onOpen, agentLabel, selected: item.id === selected })))));
}

// ../triggers/src/automation-sheet.tsx
import { createElement as createElement3, Fragment, useEffect, useState } from "react";
import { Button, cn as cn3, formatDateTime, formatRelativeTime as formatRelativeTime3, Switch } from "@timon/ui";
function value(leaf) {
  if ("values" in leaf) return leaf.values.map((v) => JSON.stringify(v)).join(", ");
  if ("pattern" in leaf) return `/${leaf.pattern}/${leaf.flags ?? ""}`;
  if ("value" in leaf) return typeof leaf.value === "string" ? `"${leaf.value}"` : String(leaf.value);
  return "";
}
function leafText(leaf) {
  return `${leaf.path} ${t(`triggersPage.editor.ops.${leaf.op}`)} ${value(leaf)}`.trim();
}
var isLeaf = (f) => "op" in f;
function filterLines(filter) {
  if (isLeaf(filter)) return { any: false, lines: [leafText(filter)] };
  if ("all" in filter && filter.all.every(isLeaf)) return { any: false, lines: filter.all.map(leafText) };
  if ("any" in filter && filter.any.every(isLeaf)) return { any: true, lines: filter.any.map(leafText) };
  return null;
}
function Step({ label, children }) {
  return /* @__PURE__ */ createElement3("div", { className: "grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 rounded-xl bg-muted/50 px-3.5 py-3" }, /* @__PURE__ */ createElement3("div", { className: "pt-px text-[11px] font-medium uppercase tracking-wide text-muted-foreground" }, label), /* @__PURE__ */ createElement3("div", { className: "min-w-0 text-[13px]" }, children));
}
var SUB = "mt-0.5 text-[12px] leading-relaxed text-muted-foreground";
function When({ item, onCopyUrl, onRotate, now }) {
  if (item.source === "schedule") {
    const next = item.enabled && item.next_run_at && item.next_run_at > now ? item.next_run_at : null;
    return /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("div", { className: "font-medium" }, item.cron ? scheduleText(item.cron) : t("triggersView.when.noSchedule")), /* @__PURE__ */ createElement3("div", { className: SUB }, [
      item.tz ? t("triggersView.sheet.zone", { tz: item.tz }) : t("triggersView.sheet.machineZone"),
      next ? t("triggersView.sheet.next", { when: formatDateTime(next, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) }) : null
    ].filter(Boolean).join(" · ")), item.cron ? /* @__PURE__ */ createElement3("div", { className: "mt-1 font-mono text-[11.5px] text-muted-foreground" }, item.cron) : null);
  }
  const trigger = item.trigger;
  if (item.source === "webhook" && trigger) {
    const auth = trigger.config?.auth ?? "none";
    const url = typeof window === "undefined" ? trigger.url : hookUrl(trigger, window.location.origin);
    return /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("div", { className: "font-medium" }, t("triggersView.sheet.calls")), url ? /* @__PURE__ */ createElement3("div", { className: "mt-1.5 flex items-center gap-1.5 rounded-lg bg-background px-2.5 py-1.5" }, /* @__PURE__ */ createElement3("code", { className: "min-w-0 flex-1 truncate font-mono text-[11.5px]", "data-trigger-url": "" }, url), /* @__PURE__ */ createElement3(Button, { type: "button", variant: "ghost", size: "sm", className: "h-6 px-1.5", onClick: () => onCopyUrl(url), "aria-label": t("triggersPage.copyUrl") }, /* @__PURE__ */ createElement3(Copy, { className: "h-3.5 w-3.5" }))) : null, /* @__PURE__ */ createElement3("div", { className: SUB }, t(`triggersPage.auth.${auth}`), auth !== "none" ? /* @__PURE__ */ createElement3(Fragment, null, " · ", /* @__PURE__ */ createElement3("button", { type: "button", onClick: onRotate, className: "text-primary hover:underline", "data-trigger-rotate": "" }, t("triggersView.sheet.newSecret"))) : null), /* @__PURE__ */ createElement3("p", { className: "m-0 mt-2 text-[11.5px] leading-relaxed text-muted-foreground", role: "note" }, t(auth === "none" ? "triggersPage.loopback.none" : "triggersView.sheet.loopback")));
  }
  const event = trigger?.config?.event;
  return /* @__PURE__ */ createElement3("div", { className: "font-medium" }, event ? eventLabel(event) : t("triggersView.when.noEvent"));
}
function RecentRuns({ item, onJournal }) {
  const [rows, setRows] = useState(null);
  const id = item.trigger?.id ?? null;
  useEffect(() => {
    if (!id) return;
    let alive = true;
    void requestJson("GET", `${triggerApi(id, "deliveries")}?limit=5`).then((res) => {
      if (alive) setRows(res.ok ? res.data.deliveries ?? [] : []);
    });
    return () => {
      alive = false;
    };
  }, [id, item.last_run_at]);
  if (!id) return null;
  return /* @__PURE__ */ createElement3("section", { className: "mt-6", "aria-label": t("triggersView.sheet.runs") }, /* @__PURE__ */ createElement3("h3", { className: "m-0 mb-2 text-[11.5px] font-medium text-muted-foreground" }, t("triggersView.sheet.runs")), rows === null ? /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12.5px] text-muted-foreground" }, t("triggersPage.loading")) : null, rows?.length === 0 ? /* @__PURE__ */ createElement3("p", { className: "m-0 text-[12.5px] text-muted-foreground" }, t("triggersView.sheet.noRuns")) : null, rows?.length ? /* @__PURE__ */ createElement3("ul", { className: "m-0 flex list-none flex-col gap-1.5 p-0", "data-trigger-runs": "" }, rows.map((row) => {
    const failed = row.status === "error" || row.status === "rejected";
    const script = isScriptRun(row.result) ? row.result : null;
    return /* @__PURE__ */ createElement3("li", { key: row.id, className: "flex items-start gap-2.5 text-[12.5px]" }, /* @__PURE__ */ createElement3("span", { "aria-hidden": true, className: cn3("mt-1.5 h-2 w-2 shrink-0 rounded-full", failed ? "bg-destructive" : row.status === "received" ? "bg-[hsl(var(--success))]" : "bg-muted-foreground/40") }), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement3("span", { className: "block" }, t(`triggersPage.status.${row.status}`), script ? ` · ${t("triggersView.sheet.exit", { code: script.code ?? "—" })}` : ""), row.reason ? /* @__PURE__ */ createElement3("span", { className: "block truncate text-[12px] text-muted-foreground" }, row.reason) : null), /* @__PURE__ */ createElement3("span", { className: "shrink-0 text-[12px] text-muted-foreground" }, formatRelativeTime3(row.at)));
  })) : null, /* @__PURE__ */ createElement3("button", { type: "button", onClick: onJournal, className: "mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-primary hover:underline", "data-trigger-journal": "" }, /* @__PURE__ */ createElement3(History, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.journal")));
}
function AutomationSheet({ item, handlers, agentLabel, now }) {
  const trigger = item.trigger;
  const lines = trigger?.filter ? filterLines(trigger.filter) : null;
  const sendsWebhook = item.actions.some((action) => action.type === "webhook");
  return /* @__PURE__ */ createElement3("div", { "data-automation-sheet": item.id }, /* @__PURE__ */ createElement3("button", { type: "button", onClick: handlers.onBack, className: "mb-3 inline-flex items-center gap-1.5 text-[13px] text-primary lg:hidden" }, /* @__PURE__ */ createElement3(ArrowLeft, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.back")), /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ createElement3(SourceTile, { source: item.source }), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 text-[12px] text-muted-foreground" }, t(`triggersView.filters.source.${item.source}`)), /* @__PURE__ */ createElement3(
    Switch,
    {
      checked: item.enabled,
      onCheckedChange: () => handlers.onToggle(item),
      "aria-label": t(item.enabled ? "triggersView.sheet.pause" : "triggersView.sheet.resume"),
      "data-automation-toggle": ""
    }
  )), /* @__PURE__ */ createElement3("h2", { className: "m-0 mt-3 text-[17px] font-semibold leading-snug" }, item.name), /* @__PURE__ */ createElement3("p", { className: "m-0 mt-1 text-[12.5px] text-muted-foreground" }, [
    t(item.enabled ? "triggersView.sheet.active" : "triggersView.paused"),
    item.routine ? t("triggersView.sheet.routine") : null,
    trigger?.creator_agent ? t("triggersPage.byAgent", { agent: agentLabel(trigger.creator_agent) }) : null
  ].filter(Boolean).join(" · ")), item.attention ? /* @__PURE__ */ createElement3("div", { role: "alert", className: "mt-4 rounded-xl bg-destructive/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-destructive", "data-automation-attention": item.attention.kind }, /* @__PURE__ */ createElement3("p", { className: "m-0" }, attentionText(item.attention, now)), item.attention.kind === "failed" && item.attention.reason ? /* @__PURE__ */ createElement3("p", { className: "m-0 mt-1 text-foreground/80" }, item.attention.reason) : null, item.attention.kind === "script" ? /* @__PURE__ */ createElement3(Button, { type: "button", size: "sm", className: "mt-2 h-7 px-3 text-[12px]", onClick: () => handlers.onReapprove(item) }, t("triggersPage.scriptApproval.reapprove")) : null, item.attention.kind === "waiting" ? /* @__PURE__ */ createElement3(Button, { type: "button", size: "sm", className: "mt-2 h-7 px-3 text-[12px]", onClick: () => handlers.onToggle(item) }, t("triggersView.sheet.switchOn")) : null) : null, /* @__PURE__ */ createElement3("div", { className: "mt-4 flex flex-col gap-2" }, /* @__PURE__ */ createElement3(Step, { label: t("triggersView.sheet.when") }, /* @__PURE__ */ createElement3(When, { item, onCopyUrl: handlers.onCopyUrl, onRotate: () => handlers.onRotate(item), now })), trigger?.filter ? /* @__PURE__ */ createElement3(Step, { label: t("triggersView.sheet.if") }, lines ? /* @__PURE__ */ createElement3(Fragment, null, lines.lines.length > 1 ? /* @__PURE__ */ createElement3("div", { className: SUB }, t(lines.any ? "triggersView.sheet.anyOf" : "triggersView.sheet.allOf")) : null, /* @__PURE__ */ createElement3("ul", { className: "m-0 list-none p-0" }, lines.lines.map((line) => /* @__PURE__ */ createElement3("li", { key: line, className: "break-words font-medium" }, line)))) : /* @__PURE__ */ createElement3("div", { className: "font-medium" }, t("triggersView.sheet.advancedFilter"))) : null, /* @__PURE__ */ createElement3(Step, { label: t("triggersView.sheet.then") }, /* @__PURE__ */ createElement3("ul", { className: "m-0 flex list-none flex-col gap-2 p-0" }, item.actions.map((action, index) => {
    const Icon = ACTION_ICON[action.type];
    const detail = actionDetail(action);
    return /* @__PURE__ */ createElement3("li", { key: index, className: "flex gap-2" }, /* @__PURE__ */ createElement3(Icon, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" }), /* @__PURE__ */ createElement3("span", { className: "min-w-0" }, /* @__PURE__ */ createElement3("span", { className: "block font-medium" }, actionText(action, agentLabel)), detail ? /* @__PURE__ */ createElement3("span", { className: "line-clamp-3 break-words text-[12px] leading-relaxed text-muted-foreground" }, detail) : null));
  })), item.routine?.project ? /* @__PURE__ */ createElement3("div", { className: SUB }, t("triggersView.sheet.project", { project: item.routine.project })) : null)), /* @__PURE__ */ createElement3("div", { className: "mt-4 flex flex-wrap gap-1.5" }, /* @__PURE__ */ createElement3(Button, { type: "button", variant: "secondary", size: "sm", className: "h-8 gap-1.5", onClick: () => handlers.onEdit(item), "data-automation-edit": "" }, /* @__PURE__ */ createElement3(Pencil, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.edit")), trigger ? /* @__PURE__ */ createElement3(Button, { type: "button", variant: "secondary", size: "sm", className: "h-8 gap-1.5", onClick: () => handlers.onTest(item), "data-automation-test": "" }, /* @__PURE__ */ createElement3(Play, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.test")) : null, sendsWebhook ? /* @__PURE__ */ createElement3(Button, { type: "button", variant: "secondary", size: "sm", className: "h-8 gap-1.5", onClick: () => handlers.onRotateOutbound(item) }, /* @__PURE__ */ createElement3(KeyRound, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.newSigningSecret")) : null, item.routine && handlers.onConvert ? /* @__PURE__ */ createElement3(Button, { type: "button", variant: "secondary", size: "sm", className: "h-8 gap-1.5", onClick: () => handlers.onConvert?.(item) }, /* @__PURE__ */ createElement3(Workflow, { className: "h-3.5 w-3.5" }), t("workflows.convertToWorkflow")) : null, /* @__PURE__ */ createElement3(Button, { type: "button", variant: "ghost", size: "sm", className: "h-8 gap-1.5 text-destructive hover:text-destructive", onClick: () => handlers.onDelete(item), "data-automation-delete": "" }, /* @__PURE__ */ createElement3(Trash2, { className: "h-3.5 w-3.5" }), t("triggersView.sheet.delete"))), /* @__PURE__ */ createElement3(RecentRuns, { item, onJournal: () => handlers.onJournal(item) }));
}

// ../triggers/src/modal.tsx
import { createElement as createElement4 } from "react";
import { copyToClipboard, toast } from "@timon/system";
import { cn as cn4, Dialog, DialogContent, DialogTitle } from "@timon/ui";
function TriggerModal({ onClose, className, escapeCloses = true, onEscapeRefused, children }) {
  return /* @__PURE__ */ createElement4(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement4(
    DialogContent,
    {
      hideClose: true,
      "aria-describedby": void 0,
      onInteractOutside: (event) => event.preventDefault(),
      onEscapeKeyDown: (event) => {
        if (escapeCloses) return;
        event.preventDefault();
        onEscapeRefused?.();
      },
      className: cn4("flex max-h-[90vh] max-w-xl flex-col gap-0 rounded-xl border-border p-5 sm:rounded-xl", className)
    },
    /* @__PURE__ */ createElement4(PackageScope, null, children)
  ));
}
function TriggerModalTitle({ children, testId }) {
  return /* @__PURE__ */ createElement4(DialogTitle, { "data-testid": testId, className: "text-sm font-semibold leading-normal tracking-normal" }, children);
}
async function copyWithToast(value2, copiedKey, failedKey = "triggersPage.copyFailed") {
  const ok = await copyToClipboard(value2);
  if (ok) toast.success(t(copiedKey));
  else toast.error(t(failedKey));
  return ok;
}

// ../triggers/src/routine-dialog.tsx
import { createElement as createElement6, useEffect as useEffect2, useState as useState3 } from "react";
import { ChipToggles, parseJsonList, pickableServers, responseErrorMessage, toast as toast2, useAgentLabels } from "@timon/system";
import { Button as Button2, cn as cn6 } from "@timon/ui";

// ../triggers/src/schedule-picker.tsx
import { createElement as createElement5, Fragment as Fragment2, useState as useState2 } from "react";
import { cn as cn5, formatDateTime as formatDateTime2, formatList as formatList2 } from "@timon/ui";
var PICKER_INPUT = "h-9 rounded-lg bg-field-page px-2.5 text-[13px] outline-none ring-1 ring-border [@media_(pointer:coarse)]:text-[16px] focus-visible:ring-primary";
var WEEK = [1, 2, 3, 4, 5, 6, 0];
var pad2 = (n) => String(n).padStart(2, "0");
var toInput = (clock) => `${pad2(clock.h)}:${pad2(clock.m)}`;
function fromInput(value2) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value2);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h < 24 && m < 60 ? { h, m } : null;
}
function Times({ times: times2, set }) {
  return /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap items-center gap-1.5" }, /* @__PURE__ */ createElement5("span", { className: "text-[13px] text-muted-foreground" }, t("triggersView.picker.at")), times2.map((clock, index) => /* @__PURE__ */ createElement5("span", { key: index, className: "inline-flex items-center gap-0.5" }, /* @__PURE__ */ createElement5(
    "input",
    {
      type: "time",
      value: toInput(clock),
      onChange: (e) => {
        const next = fromInput(e.target.value);
        if (next) set(times2.map((c, i) => i === index ? next : c));
      },
      "aria-label": t("triggersView.picker.timeN", { n: index + 1 }),
      className: PICKER_INPUT,
      "data-schedule-time": index
    }
  ), times2.length > 1 ? /* @__PURE__ */ createElement5("button", { type: "button", onClick: () => set(times2.filter((_, i) => i !== index)), "aria-label": t("triggersView.picker.removeTime", { n: index + 1 }), className: "grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" }, /* @__PURE__ */ createElement5(X, { className: "h-3.5 w-3.5" })) : null)), times2.length < 6 ? /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      onClick: () => set([...times2, { h: Math.min(23, (times2[times2.length - 1]?.h ?? 8) + 4), m: times2[0]?.m ?? 0 }]),
      className: "inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12.5px] text-primary hover:bg-muted",
      "data-schedule-add-time": ""
    },
    /* @__PURE__ */ createElement5(Plus, { className: "h-3.5 w-3.5" }),
    t("triggersView.picker.addTime")
  ) : null);
}
function NumberField({ value: value2, min, max, label, onChange, testId }) {
  return /* @__PURE__ */ createElement5(
    "input",
    {
      type: "number",
      min,
      max,
      value: Number.isFinite(value2) ? value2 : "",
      onChange: (e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value)),
      "aria-label": label,
      className: cn5(PICKER_INPUT, "w-20"),
      "data-schedule-number": testId
    }
  );
}
function SchedulePicker({ cron, tz, onChange, idPrefix }) {
  const [draft, setDraft] = useState2(() => draftFromCron(cron));
  const built = cronFromDraft(draft);
  const problem = built.ok ? null : built.problem;
  function update(next) {
    setDraft(next);
    const result = cronFromDraft(next);
    onChange(result.ok ? { cron: result.cron, problem: null } : { cron: null, problem: result.problem });
  }
  const now = Date.now();
  const runs = built.ok ? nextRuns(built.cron, { from: now, to: now + 62 * 24 * 36e5, tz: tz || void 0, max: 3 }) : [];
  const modeId = `${idPrefix}-schedule-mode`;
  return /* @__PURE__ */ createElement5("div", { className: "flex flex-col gap-2.5", "data-schedule-picker": "" }, /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement5("label", { htmlFor: modeId, className: "sr-only" }, t("triggersView.picker.mode")), /* @__PURE__ */ createElement5(
    "select",
    {
      id: modeId,
      value: draft.mode,
      onChange: (e) => update(switchMode(draft, e.target.value)),
      className: PICKER_INPUT,
      "data-schedule-mode": ""
    },
    SCHEDULE_MODES.map((mode) => /* @__PURE__ */ createElement5("option", { key: mode, value: mode }, t(`triggersView.picker.modes.${mode}`)))
  ), draft.mode === "minutes" ? /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5(NumberField, { testId: "every", value: draft.every, min: 1, max: 59, label: t("triggersView.picker.everyMinutes"), onChange: (every) => update({ ...draft, every }) }), /* @__PURE__ */ createElement5("span", { className: "text-[13px] text-muted-foreground" }, t("triggersView.picker.minutes"))) : null, draft.mode === "hours" ? /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5(NumberField, { testId: "every", value: draft.every, min: 1, max: 23, label: t("triggersView.picker.everyHours"), onChange: (every) => update({ ...draft, every }) }), /* @__PURE__ */ createElement5("span", { className: "text-[13px] text-muted-foreground" }, t("triggersView.picker.hoursAtMinute")), /* @__PURE__ */ createElement5(NumberField, { testId: "minute", value: draft.minute, min: 0, max: 59, label: t("triggersView.picker.minute"), onChange: (minute) => update({ ...draft, minute: Number.isFinite(minute) ? Math.max(0, Math.min(59, minute)) : 0 }) })) : null, draft.mode === "monthly" ? /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5("span", { className: "text-[13px] text-muted-foreground" }, t("triggersView.picker.onDay")), /* @__PURE__ */ createElement5(NumberField, { testId: "day", value: draft.day, min: 1, max: 31, label: t("triggersView.picker.day"), onChange: (day) => update({ ...draft, day }) })) : null), draft.mode === "weekly" ? /* @__PURE__ */ createElement5("div", { className: "flex flex-wrap gap-1", role: "group", "aria-label": t("triggersView.picker.days") }, WEEK.map((day) => {
    const on = draft.days.includes(day);
    return /* @__PURE__ */ createElement5(
      "button",
      {
        key: day,
        type: "button",
        "aria-pressed": on,
        "aria-label": dayName(day),
        onClick: () => update({ ...draft, days: on ? draft.days.filter((d) => d !== day) : [...draft.days, day] }),
        className: cn5("h-8 min-w-10 rounded-lg px-2 text-[12.5px] capitalize", on ? "bg-primary/15 font-medium text-foreground ring-1 ring-primary/50" : "bg-background text-muted-foreground ring-1 ring-border hover:text-foreground"),
        "data-schedule-day": day
      },
      dayName(day, "short")
    );
  })) : null, draft.mode === "daily" || draft.mode === "weekly" || draft.mode === "monthly" ? /* @__PURE__ */ createElement5(Times, { times: draft.times, set: (times2) => update({ ...draft, times: times2 }) }) : null, draft.mode === "cron" ? /* @__PURE__ */ createElement5(
    "input",
    {
      value: draft.expr,
      onChange: (e) => update({ mode: "cron", expr: e.target.value }),
      "aria-label": t("triggersView.picker.cron"),
      placeholder: "0 9 * * 1",
      className: cn5(PICKER_INPUT, "w-full font-mono"),
      "data-schedule-cron": ""
    }
  ) : null, problem ? /* @__PURE__ */ createElement5("p", { role: "alert", className: "m-0 text-[12px] text-destructive", "data-schedule-problem": problem }, t(`triggersView.picker.problems.${problem}`)) : /* @__PURE__ */ createElement5("p", { className: "m-0 text-[12px] text-muted-foreground", "data-schedule-next": "" }, runs.length ? t("triggersView.picker.next", { runs: formatList2(runs.map((ms) => formatDateTime2(ms, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }))) }) : t("triggersView.picker.noNext"), built.ok && draft.mode !== "cron" ? (
    // code-font: the cron expression the picker wrote
    /* @__PURE__ */ createElement5("span", { className: "ml-1.5 font-mono text-[11.5px] opacity-80" }, "(", built.cron, ")")
  ) : null));
}

// ../triggers/src/routine-dialog.tsx
var TASK_TYPES2 = ["code", "review", "merge", "research", "doc", "chore"];
var LABEL = "mb-1 block text-[12px] text-muted-foreground";
var BLOCK = "rounded-xl bg-muted/50 px-3.5 py-3";
var BLOCK_TITLE = "mb-2.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground";
function RoutineDialog({
  agents,
  routine,
  onSaved,
  onClose
}) {
  const labelOf = useAgentLabels();
  const isEdit = !!routine;
  const [name, setName] = useState3(routine?.name ?? "");
  const [agent, setAgent] = useState3(routine?.agent_name ?? agents[0]?.name ?? "");
  const [prompt, setPrompt] = useState3(routine?.prompt ?? "");
  const [taskType, setTaskType] = useState3(routine?.task_type ?? "chore");
  const [schedule, setSchedule] = useState3({ cron: routine?.cron_expr ?? "0 9 * * *", problem: null });
  const [project, setProject] = useState3(routine?.project ?? "");
  const [enabled, setEnabled] = useState3(routine ? routine.enabled === 1 : true);
  const [strictAgent, setStrictAgent] = useState3(routine?.strict_agent === 1);
  const [mcpServers, setMcpServers] = useState3(() => parseJsonList(routine?.extra_mcp_servers));
  const [mcps, setMcps] = useState3({});
  const [saving, setSaving] = useState3(false);
  const [serverError, setServerError] = useState3(null);
  useEffect2(() => {
    if (!agent && agents[0]) setAgent(agents[0].name);
  }, [agent, agents]);
  useEffect2(() => {
    let cancelled = false;
    fetch("/api/ui/mcp", { cache: "no-store" }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((j) => {
      if (!cancelled) setMcps(j);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const agentRow = agents.find((a) => a.name === agent);
  const showType = !strictAgent || strictTypeMatters(agentRow ? agentRow.role ?? null : void 0);
  function toggleMcp(id) {
    setMcpServers((list) => list.includes(id) ? list.filter((v) => v !== id) : [...list, id]);
  }
  async function submit(e) {
    e.preventDefault();
    if (!name.trim() || !agent || !prompt.trim() || !schedule.cron) return;
    setSaving(true);
    setServerError(null);
    try {
      const body = {
        name: name.trim(),
        agent_name: agent,
        prompt: prompt.trim(),
        task_type: taskType,
        cron_expr: schedule.cron,
        project: project.trim() || null,
        enabled,
        strict_agent: strictAgent,
        extra_mcp_servers: mcpServers
      };
      const res = await fetch(
        isEdit ? `/api/ui/routines/${encodeURIComponent(routine.id)}` : "/api/ui/routines",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        }
      );
      if (!res.ok) {
        throw new Error(await responseErrorMessage(res, t("routinesPage.failed", { status: res.status })));
      }
      const saved = await res.json().catch(() => null);
      toast2.success(t(isEdit ? "routinesPage.updated" : "routinesPage.created"));
      onSaved(routine?.id ?? saved?.routine?.id ?? saved?.id ?? null);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }
  return /* @__PURE__ */ createElement6(TriggerModal, { onClose }, /* @__PURE__ */ createElement6("form", { onSubmit: submit, className: "flex min-h-0 flex-1 flex-col", "data-routine-dialog": "" }, /* @__PURE__ */ createElement6("div", { className: "mb-3 flex items-center justify-between" }, /* @__PURE__ */ createElement6(TriggerModalTitle, null, t(isEdit ? "routinesPage.edit" : "routinesPage.new")), /* @__PURE__ */ createElement6("button", { type: "button", onClick: onClose, "aria-label": t("routinesPage.close"), className: "text-muted-foreground hover:text-foreground" }, "✕")), /* @__PURE__ */ createElement6("div", { className: "flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto pr-1" }, /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("label", { htmlFor: "routine-name", className: LABEL }, t("routinesPage.name")), /* @__PURE__ */ createElement6(
    "input",
    {
      id: "routine-name",
      autoFocus: true,
      required: true,
      value: name,
      onChange: (e) => setName(e.target.value),
      className: cn6(PICKER_INPUT, "w-full"),
      placeholder: t("routinesPage.namePlaceholder")
    }
  )), /* @__PURE__ */ createElement6("section", { className: BLOCK, "aria-label": t("triggersView.sheet.when") }, /* @__PURE__ */ createElement6("div", { className: BLOCK_TITLE }, t("triggersView.sheet.when")), /* @__PURE__ */ createElement6(SchedulePicker, { cron: schedule.cron ?? routine?.cron_expr ?? "0 9 * * *", onChange: setSchedule, idPrefix: "routine" })), /* @__PURE__ */ createElement6("section", { className: BLOCK, "aria-label": t("triggersView.sheet.then") }, /* @__PURE__ */ createElement6("div", { className: BLOCK_TITLE }, t("triggersView.sheet.then")), /* @__PURE__ */ createElement6("div", { className: cn6("grid gap-2.5", showType && "sm:grid-cols-[minmax(0,1fr)_10rem]") }, /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("label", { htmlFor: "routine-agent", className: LABEL }, t("routinesPage.agent")), /* @__PURE__ */ createElement6("select", { id: "routine-agent", required: true, value: agent, onChange: (e) => setAgent(e.target.value), className: cn6(PICKER_INPUT, "w-full") }, agents.map((a) => /* @__PURE__ */ createElement6("option", { key: a.name, value: a.name }, labelOf(a.name))))), showType && /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("label", { htmlFor: "routine-type", className: LABEL }, t("routinesPage.taskType")), /* @__PURE__ */ createElement6("select", { id: "routine-type", value: taskType, onChange: (e) => setTaskType(e.target.value), className: cn6(PICKER_INPUT, "w-full") }, TASK_TYPES2.map((type) => /* @__PURE__ */ createElement6("option", { key: type, value: type }, type))))), /* @__PURE__ */ createElement6("label", { className: "mt-2.5 flex items-start gap-2 text-[13px]" }, /* @__PURE__ */ createElement6("input", { type: "checkbox", className: "mt-0.5", checked: strictAgent, onChange: (e) => setStrictAgent(e.target.checked), "data-routine-strict": "" }), /* @__PURE__ */ createElement6("span", null, t("routinesPage.strictAgent"), /* @__PURE__ */ createElement6("span", { className: "mt-0.5 block text-[11.5px] leading-relaxed text-muted-foreground" }, t("routinesPage.strictAgentHint")))), /* @__PURE__ */ createElement6("div", { className: "mt-2.5" }, /* @__PURE__ */ createElement6("label", { htmlFor: "routine-prompt", className: LABEL }, t("routinesPage.prompt")), /* @__PURE__ */ createElement6(
    "textarea",
    {
      id: "routine-prompt",
      required: true,
      value: prompt,
      onChange: (e) => setPrompt(e.target.value),
      rows: 3,
      className: cn6(PICKER_INPUT, "h-auto w-full py-2"),
      placeholder: t("routinesPage.promptPlaceholder")
    }
  )), /* @__PURE__ */ createElement6("details", { className: "mt-2 text-[12.5px]" }, /* @__PURE__ */ createElement6("summary", { className: "cursor-pointer text-muted-foreground hover:text-foreground" }, t("triggersView.routine.more")), /* @__PURE__ */ createElement6("div", { className: "mt-2.5 flex flex-col gap-2.5" }, /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("label", { htmlFor: "routine-project", className: LABEL }, t("routinesPage.project")), /* @__PURE__ */ createElement6(
    "input",
    {
      id: "routine-project",
      value: project,
      onChange: (e) => setProject(e.target.value),
      className: cn6(PICKER_INPUT, "w-full"),
      placeholder: "timon"
    }
  )), /* @__PURE__ */ createElement6("div", null, /* @__PURE__ */ createElement6("span", { className: LABEL }, t("routinesPage.mcpServers")), /* @__PURE__ */ createElement6(
    ChipToggles,
    {
      label: t("routinesPage.mcpServers"),
      options: pickableServers(mcps, mcpServers).map((m) => m.id),
      values: mcpServers,
      onToggle: toggleMcp,
      empty: t("routinesPage.noMcpServers"),
      noMatch: t("routinesPage.noMcpServers"),
      filter: ""
    }
  ), /* @__PURE__ */ createElement6("p", { className: "m-0 mt-1 text-[11.5px] text-muted-foreground" }, t("routinesPage.mcpServersHint")))))), /* @__PURE__ */ createElement6("label", { className: "flex items-center gap-2 px-1 text-[13px]" }, /* @__PURE__ */ createElement6("input", { type: "checkbox", checked: enabled, onChange: (e) => setEnabled(e.target.checked) }), t("routinesPage.enabled"))), serverError && /* @__PURE__ */ createElement6("p", { role: "alert", className: "mt-3 text-[12px] text-destructive", "data-routine-error": "" }, serverError), /* @__PURE__ */ createElement6("div", { className: "mt-4 flex justify-end gap-2" }, /* @__PURE__ */ createElement6(Button2, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("routinesPage.cancel")), /* @__PURE__ */ createElement6(Button2, { type: "submit", size: "sm", disabled: saving || !schedule.cron, "data-routine-save": "" }, t(saving ? isEdit ? "routinesPage.saving" : "routinesPage.creating" : isEdit ? "routinesPage.save" : "routinesPage.create")))));
}

// ../triggers/src/secret-dialog.tsx
import { createElement as createElement7, useState as useState4 } from "react";
import { Button as Button3 } from "@timon/ui";
function SecretDialog({ secret, scheme, url, outbound = false, onClose }) {
  const [revealed, setRevealed] = useState4(false);
  const [copied, setCopied] = useState4(false);
  async function copySecret() {
    if (await copyWithToast(secret, "triggersPage.secret.copied", "triggersPage.secret.copyFailed")) setCopied(true);
    else setRevealed(true);
  }
  return /* @__PURE__ */ createElement7(TriggerModal, { onClose, escapeCloses: copied, className: "max-w-md" }, /* @__PURE__ */ createElement7(TriggerModalTitle, { testId: "trigger-secret-title" }, t(outbound ? "triggersPage.secret.outboundTitle" : "triggersPage.secret.title")), /* @__PURE__ */ createElement7("p", { role: "alert", className: "mt-2 text-[12px] text-muted-foreground" }, t("triggersPage.secret.once")), /* @__PURE__ */ createElement7("div", { className: "mt-3 flex items-center gap-2" }, revealed ? /* @__PURE__ */ createElement7(
    "input",
    {
      readOnly: true,
      value: secret,
      "aria-label": t("triggersPage.secret.revealedLabel"),
      "data-testid": "trigger-secret-revealed",
      autoFocus: true,
      onFocus: (e) => e.currentTarget.select(),
      spellCheck: false,
      className: "w-full rounded-md border border-border bg-background px-3 py-1.5 font-mono text-sm [@media_(pointer:coarse)]:text-[16px]"
    }
  ) : (
    // Masked, and not even in the DOM: copied from memory only.
    /* @__PURE__ */ createElement7(
      "span",
      {
        "aria-label": t("triggersPage.secret.label"),
        className: "w-full select-none rounded-md border border-border bg-background px-3 py-1.5 text-sm tracking-widest text-muted-foreground"
      },
      "•".repeat(24)
    )
  ), /* @__PURE__ */ createElement7(Button3, { type: "button", size: "sm", variant: "outline", className: "gap-1.5", onClick: () => void copySecret() }, /* @__PURE__ */ createElement7(Copy, { className: "size-3.5" }), t("triggersPage.secret.copy"))), revealed && /* @__PURE__ */ createElement7("p", { role: "alert", className: "mt-2 text-[12px] text-destructive" }, t("triggersPage.secret.copyFailed")), /* @__PURE__ */ createElement7("p", { className: "mt-3 text-[12px] leading-relaxed text-muted-foreground" }, outbound ? t("triggersPage.secret.howtoOutbound") : t(`triggersPage.secret.howto.${scheme}`)), url && /* @__PURE__ */ createElement7("div", { className: "mt-3 flex items-center gap-2" }, /* @__PURE__ */ createElement7("code", { className: "min-w-0 flex-1 truncate rounded-md border border-border bg-muted/30 px-2 py-1 font-mono text-[11px]" }, url), /* @__PURE__ */ createElement7(Button3, { type: "button", size: "sm", variant: "ghost", onClick: () => void copyWithToast(url, "triggersPage.urlCopied"), "aria-label": t("triggersPage.copyUrl") }, /* @__PURE__ */ createElement7(Copy, { className: "size-3.5" }))), /* @__PURE__ */ createElement7("div", { className: "mt-4 flex justify-end" }, /* @__PURE__ */ createElement7(Button3, { type: "button", size: "sm", onClick: onClose }, t("triggersPage.secret.done"))));
}

// ../triggers/src/test-and-journal.tsx
import { createElement as createElement9, Fragment as Fragment4, useCallback, useEffect as useEffect4, useState as useState6 } from "react";
import { Button as Button5, cn as cn8, formatDateTime as formatDateTime3 } from "@timon/ui";

// ../triggers/src/trigger-editor.tsx
import { createElement as createElement8, Fragment as Fragment3, useEffect as useEffect3, useRef, useState as useState5 } from "react";
import { Button as Button4, cn as cn7 } from "@timon/ui";
var INPUT = "w-full rounded-md border border-border bg-field-page px-3 py-1.5 text-sm [@media_(pointer:coarse)]:text-[16px] focus:outline-none focus:ring-1 focus:ring-primary";
var SELECT = "w-full rounded-md border border-border bg-field-page px-2 py-1.5 text-sm [@media_(pointer:coarse)]:text-[16px] focus:outline-none focus:ring-1 focus:ring-primary";
var LABEL2 = "mb-1 block text-[11px] text-muted-foreground";
var HINT = "mt-1 text-[11px] leading-relaxed text-muted-foreground";
var STEPS = ["source", "filter", "action"];
var SECTION = "rounded-xl bg-muted/50 px-3.5 py-3";
var SECTION_TITLE = "mb-2.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground";
var NO_ROLES = /* @__PURE__ */ new Map();
function Field({ label, htmlFor, children, hint }) {
  return /* @__PURE__ */ createElement8("div", null, /* @__PURE__ */ createElement8("label", { htmlFor, className: LABEL2 }, label), children, hint && /* @__PURE__ */ createElement8("p", { className: HINT }, hint));
}
function pluginPayload(event) {
  const field2 = (event?.fields ?? []).find((name) => !name.includes(".") && PATH_RE.test(name));
  const path = `payload.${field2 ?? "id"}`;
  return { path, template: `{${path}}`, known: event === void 0 || event.fields != null };
}
function SourceStep({ draft, set, editing, slugTouched, onSlug, groups, eventVariables, unavailable, plugin }) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return /* @__PURE__ */ createElement8("div", { className: "space-y-3" }, draft.source === "schedule" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8(SchedulePicker, { cron: draft.cron || "0 9 * * *", tz: draft.tz, onChange: (value2) => set({ cron: value2.cron ?? "" }), idPrefix: "trigger" }), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.tz"), htmlFor: "trigger-tz", hint: t("triggersPage.editor.tzHint") }, /* @__PURE__ */ createElement8("input", { id: "trigger-tz", value: draft.tz, onChange: (e) => set({ tz: e.target.value }), className: INPUT, placeholder: "Europe/Paris" }))), draft.source === "webhook" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.slug"), htmlFor: "trigger-slug", hint: t("triggersPage.editor.slugHint") }, /* @__PURE__ */ createElement8("input", { id: "trigger-slug", value: draft.slug, onChange: (e) => onSlug(e.target.value), className: cn7(INPUT, "font-mono"), placeholder: "github-issues" }), /* @__PURE__ */ createElement8("code", { className: "mt-1 block truncate font-mono text-[11px] text-muted-foreground" }, `${origin}/api/triggers/hooks/${draft.slug || "…"}`)), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.auth"), htmlFor: "trigger-auth", hint: t(`triggersPage.editor.authHint.${draft.auth}`) }, /* @__PURE__ */ createElement8("select", { id: "trigger-auth", value: draft.auth, onChange: (e) => set({ auth: e.target.value }), className: SELECT }, AUTH_SCHEMES.map((scheme) => /* @__PURE__ */ createElement8("option", { key: scheme, value: scheme }, t(`triggersPage.auth.${scheme}`)))))), draft.source === "event" && /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.event"), htmlFor: "trigger-event" }, /* @__PURE__ */ createElement8("select", { id: "trigger-event", value: draft.event, onChange: (e) => set({ event: e.target.value }), className: SELECT }, EVENT_KINDS.map((kind) => /* @__PURE__ */ createElement8("option", { key: kind, value: kind }, t(`triggersPage.events.${kind}`))), [...groups].map(([plugin2, group]) => /* @__PURE__ */ createElement8("optgroup", { key: plugin2, label: group.label }, group.events.map(({ event, name, version }) => /* @__PURE__ */ createElement8("option", { key: event, value: event }, event === draft.event ? t("triggersPage.editor.pluginEventSelected", { plugin: group.label, event: `${name}@${version}` }) : `${name}@${version}`)))), !isEventKind(draft.event) && ![...groups.values()].some((group) => group.events.some(({ event }) => event === draft.event)) && /* @__PURE__ */ createElement8("option", { value: draft.event }, draft.event)), unavailable && /* @__PURE__ */ createElement8("p", { className: HINT }, t(`triggersPage.eventUnavailable.${unavailable}`)), !isEventKind(draft.event) && eventVariables.length > 0 && /* @__PURE__ */ createElement8("p", { className: HINT }, t("triggersPage.editor.variables"), " ", /* @__PURE__ */ createElement8("code", { className: "font-mono" }, eventVariables.join(" ")))), draft.source !== "schedule" && /* @__PURE__ */ createElement8("details", { className: "rounded-md border border-border px-3 py-2" }, /* @__PURE__ */ createElement8("summary", { className: "cursor-pointer text-[12px] text-muted-foreground" }, t("triggersPage.editor.advanced")), /* @__PURE__ */ createElement8("div", { className: "mt-2 grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.rateLimit"), htmlFor: "trigger-rate" }, /* @__PURE__ */ createElement8("input", { id: "trigger-rate", inputMode: "numeric", value: draft.rateLimit, onChange: (e) => set({ rateLimit: e.target.value }), className: INPUT, placeholder: "30" })), /* @__PURE__ */ createElement8("div", null), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.coalesceKey"), htmlFor: "trigger-coalesce-key" }, /* @__PURE__ */ createElement8("input", { id: "trigger-coalesce-key", value: draft.coalesceKey, onChange: (e) => set({ coalesceKey: e.target.value }), className: cn7(INPUT, "font-mono"), placeholder: plugin?.path ?? "pull_request.number" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.coalesceQuiet"), htmlFor: "trigger-coalesce-quiet" }, /* @__PURE__ */ createElement8("input", { id: "trigger-coalesce-quiet", inputMode: "decimal", value: draft.coalesceQuietS, onChange: (e) => set({ coalesceQuietS: e.target.value }), className: INPUT, placeholder: "60" })), /* @__PURE__ */ createElement8("div", null), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.coalesceMax"), htmlFor: "trigger-coalesce-max" }, /* @__PURE__ */ createElement8("input", { id: "trigger-coalesce-max", inputMode: "decimal", value: draft.coalesceMaxS, onChange: (e) => set({ coalesceMaxS: e.target.value }), className: INPUT }))), /* @__PURE__ */ createElement8("p", { className: HINT }, t("triggersPage.editor.coalesceHint"))), /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-2 text-sm" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", checked: draft.enabled, onChange: (e) => set({ enabled: e.target.checked }) }), t("triggersPage.editor.enabled")));
}
function ConditionRow({ condition, index, plugin, onChange, onRemove }) {
  const needsValue = condition.op !== "exists" && condition.op !== "missing";
  return /* @__PURE__ */ createElement8("div", { className: "flex flex-wrap items-center gap-2", "data-testid": "filter-condition" }, /* @__PURE__ */ createElement8(
    "input",
    {
      "aria-label": t("triggersPage.editor.conditionPath", { n: index + 1 }),
      value: condition.path,
      onChange: (e) => onChange({ ...condition, path: e.target.value }),
      className: cn7(INPUT, "w-44 flex-none font-mono text-xs"),
      placeholder: plugin?.path ?? "action"
    }
  ), /* @__PURE__ */ createElement8(
    "select",
    {
      "aria-label": t("triggersPage.editor.conditionOp", { n: index + 1 }),
      value: condition.op,
      onChange: (e) => onChange({ ...condition, op: e.target.value }),
      className: cn7(SELECT, "w-36 flex-none")
    },
    FILTER_OPS.map((op) => /* @__PURE__ */ createElement8("option", { key: op, value: op }, t(`triggersPage.editor.ops.${op}`)))
  ), needsValue && /* @__PURE__ */ createElement8(
    "input",
    {
      "aria-label": t("triggersPage.editor.conditionValue", { n: index + 1 }),
      value: condition.value,
      onChange: (e) => onChange({ ...condition, value: e.target.value }),
      className: cn7(INPUT, "min-w-32 flex-1 text-xs"),
      placeholder: condition.op === "in" ? "opened, reopened" : condition.op === "regex" ? "^bug" : "opened"
    }
  ), condition.op === "regex" && /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", checked: condition.caseInsensitive, onChange: (e) => onChange({ ...condition, caseInsensitive: e.target.checked }) }), t("triggersPage.editor.caseInsensitive")), onRemove && /* @__PURE__ */ createElement8("button", { type: "button", onClick: onRemove, "aria-label": t("triggersPage.editor.removeCondition", { n: index + 1 }), className: "text-muted-foreground hover:text-destructive" }, "✕"));
}
function FilterStep({ draft, source, plugin, set }) {
  if (source === "schedule") return /* @__PURE__ */ createElement8("p", { className: "text-[12px] text-muted-foreground" }, t("triggersPage.editor.noFilterForSchedule"));
  const conditions = draft.conditions.length ? draft.conditions : [emptyCondition()];
  return /* @__PURE__ */ createElement8("div", { className: "space-y-3" }, /* @__PURE__ */ createElement8("div", { role: "radiogroup", "aria-label": t("triggersPage.editor.filterMode"), className: "flex flex-wrap gap-3 text-sm" }, ["none", "simple", "json"].map((mode) => /* @__PURE__ */ createElement8("label", { key: mode, className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "radio", name: "trigger-filter-mode", checked: draft.mode === mode, onChange: () => set({ ...draft, mode }) }), t(`triggersPage.editor.filterModes.${mode}`)))), draft.mode === "simple" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8("div", { className: "flex items-center gap-2 text-[12px] text-muted-foreground" }, /* @__PURE__ */ createElement8("label", { htmlFor: "trigger-combine" }, t("triggersPage.editor.combine")), /* @__PURE__ */ createElement8("select", { id: "trigger-combine", value: draft.combine, onChange: (e) => set({ ...draft, combine: e.target.value === "any" ? "any" : "all" }), className: cn7(SELECT, "w-auto") }, /* @__PURE__ */ createElement8("option", { value: "all" }, t("triggersPage.editor.combineAll")), /* @__PURE__ */ createElement8("option", { value: "any" }, t("triggersPage.editor.combineAny")))), conditions.map((condition, index) => /* @__PURE__ */ createElement8(
    ConditionRow,
    {
      key: index,
      condition,
      index,
      plugin,
      onChange: (next) => set({ ...draft, conditions: conditions.map((c, i) => i === index ? next : c) }),
      onRemove: conditions.length > 1 ? () => set({ ...draft, conditions: conditions.filter((_, i) => i !== index) }) : null
    }
  )), /* @__PURE__ */ createElement8(Button4, { type: "button", size: "sm", variant: "ghost", className: "h-7 px-2 text-[12px]", onClick: () => set({ ...draft, conditions: [...conditions, emptyCondition()] }) }, t("triggersPage.editor.addCondition")), /* @__PURE__ */ createElement8("p", { className: HINT }, t(plugin ? "triggersPage.editor.pathHintPlugin" : "triggersPage.editor.pathHint"))), draft.mode === "json" && /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.filterJson"), htmlFor: "trigger-filter-json", hint: t("triggersPage.editor.filterJsonHint") }, /* @__PURE__ */ createElement8("textarea", { id: "trigger-filter-json", rows: 8, value: draft.json, onChange: (e) => set({ ...draft, json: e.target.value }), className: cn7(INPUT, "font-mono text-xs"), spellCheck: false })), draft.mode !== "none" && /* @__PURE__ */ createElement8("p", { className: HINT }, t("triggersPage.editor.filterIgnored")));
}
function useEntryNodes(workflowId) {
  const [nodes, setNodes] = useState5(null);
  useEffect3(() => {
    if (!workflowId) {
      setNodes(null);
      return;
    }
    let alive = true;
    void requestJson("GET", `/api/ui/workflows/${encodeURIComponent(workflowId)}/entry-nodes`).then((res) => {
      if (alive) setNodes(res.ok ? res.data.nodes ?? [] : []);
    });
    return () => {
      alive = false;
    };
  }, [workflowId]);
  return nodes;
}
function WorkflowFields({ action, workflows, id, set }) {
  const nodes = useEntryNodes(action.workflow);
  const known = workflows.some((w) => w.id === action.workflow);
  const knownNode = nodes?.some((n) => n.id === action.node) ?? false;
  return /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.workflow"), htmlFor: id("workflow"), hint: t("triggersPage.editor.workflowHint") }, /* @__PURE__ */ createElement8("select", { id: id("workflow"), value: action.workflow, onChange: (e) => set({ workflow: e.target.value, node: "" }), className: SELECT }, /* @__PURE__ */ createElement8("option", { value: "" }, "—"), workflows.map((w) => /* @__PURE__ */ createElement8("option", { key: w.id, value: w.id, disabled: !w.published_version }, w.published_version ? w.name : t("triggersPage.editor.workflowUnpublished", { name: w.name }))), action.workflow && !known && /* @__PURE__ */ createElement8("option", { value: action.workflow }, action.workflow))), action.workflow && /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.workflowNode"), htmlFor: id("node"), hint: nodes && nodes.length === 0 ? t("triggersPage.editor.workflowNoEntry") : void 0 }, /* @__PURE__ */ createElement8("select", { id: id("node"), value: action.node, onChange: (e) => set({ node: e.target.value }), className: SELECT }, /* @__PURE__ */ createElement8("option", { value: "" }, "—"), (nodes ?? []).map((n) => /* @__PURE__ */ createElement8("option", { key: n.id, value: n.id }, n.label ? `${n.label} (${n.id})` : n.id)), action.node && !knownNode && /* @__PURE__ */ createElement8("option", { value: action.node }, action.node))));
}
function ActionCard({ action, index, agents, agentRoles, workflows, plugin, onChange, onRemove }) {
  const id = (name) => `trigger-action-${index}-${name}`;
  const set = (patch) => onChange({ ...action, ...patch });
  const showType = !action.strictAgent || strictTypeMatters(agentRoles.has(action.agent) ? agentRoles.get(action.agent) ?? null : void 0);
  const types = ACTION_TYPES.filter((type) => type !== "workflow" || workflows !== null || action.type === "workflow");
  return /* @__PURE__ */ createElement8("fieldset", { className: "space-y-3 rounded-lg border border-border p-3", "data-testid": "trigger-action" }, /* @__PURE__ */ createElement8("legend", { className: "sr-only" }, t("triggersPage.editor.actionN", { n: index + 1 })), /* @__PURE__ */ createElement8("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement8(
    "select",
    {
      "aria-label": t("triggersPage.editor.actionType", { n: index + 1 }),
      value: action.type,
      onChange: (e) => onChange({ ...emptyAction(e.target.value, agents[0] ?? ""), type: e.target.value }),
      className: cn7(SELECT, "w-auto")
    },
    types.map((type) => /* @__PURE__ */ createElement8("option", { key: type, value: type }, t(`triggersPage.actions.${type}`)))
  ), /* @__PURE__ */ createElement8("span", { className: "flex-1" }), onRemove && /* @__PURE__ */ createElement8("button", { type: "button", onClick: onRemove, className: "text-[11px] text-muted-foreground hover:text-destructive" }, t("triggersPage.editor.removeAction"))), action.type === "todo" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.todoText"), htmlFor: id("text") }, /* @__PURE__ */ createElement8("input", { id: id("text"), value: action.text, onChange: (e) => set({ text: e.target.value }), className: INPUT, placeholder: t("triggersPage.samples.todoText", { field: plugin?.template ?? "{issue.title}" }) })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.todoNotes"), htmlFor: id("notes") }, /* @__PURE__ */ createElement8("textarea", { id: id("notes"), rows: 2, value: action.notes, onChange: (e) => set({ notes: e.target.value }), className: INPUT, placeholder: plugin?.template ?? "{issue.body}" })), /* @__PURE__ */ createElement8("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.project"), htmlFor: id("project") }, /* @__PURE__ */ createElement8("input", { id: id("project"), value: action.project, onChange: (e) => set({ project: e.target.value }), className: cn7(INPUT, "text-xs"), placeholder: "timon" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.urgency"), htmlFor: id("urgency"), hint: t("triggersPage.editor.urgencyHint", { list: URGENCIES.join(", ") }) }, /* @__PURE__ */ createElement8("input", { id: id("urgency"), value: action.urgency, onChange: (e) => set({ urgency: e.target.value }), className: cn7(INPUT, "text-xs"), placeholder: "bug" })))), action.type === "task" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8("div", { className: cn7("grid gap-3", showType && "grid-cols-2") }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.agent"), htmlFor: id("agent"), hint: t("triggersPage.editor.agentHint") }, /* @__PURE__ */ createElement8("select", { id: id("agent"), value: action.agent, onChange: (e) => set({ agent: e.target.value }), className: SELECT }, /* @__PURE__ */ createElement8("option", { value: "" }, "—"), [.../* @__PURE__ */ new Set([...agents, ...action.agent ? [action.agent] : []])].map((name) => /* @__PURE__ */ createElement8("option", { key: name, value: name }, name)))), showType && /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.taskType"), htmlFor: id("type") }, /* @__PURE__ */ createElement8("select", { id: id("type"), value: action.taskType, onChange: (e) => set({ taskType: e.target.value }), className: SELECT }, TASK_TYPES.map((type) => /* @__PURE__ */ createElement8("option", { key: type, value: type }, type))))), /* @__PURE__ */ createElement8("label", { className: "flex items-start gap-1.5 text-sm" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", className: "mt-0.5", checked: action.strictAgent, onChange: (e) => set({ strictAgent: e.target.checked }), "data-testid": "trigger-action-strict" }), /* @__PURE__ */ createElement8("span", null, t("triggersPage.editor.strictAgent"), /* @__PURE__ */ createElement8("span", { className: cn7(HINT, "block") }, t("triggersPage.editor.strictAgentHint")))), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.taskTitle"), htmlFor: id("title") }, /* @__PURE__ */ createElement8("input", { id: id("title"), value: action.title, onChange: (e) => set({ title: e.target.value }), className: INPUT, placeholder: t("triggersPage.samples.taskTitle", { field: plugin?.template ?? "{issue.title}" }) })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.taskPrompt"), htmlFor: id("prompt"), hint: action.raw ? t("triggersPage.editor.rawPrompt") : void 0 }, /* @__PURE__ */ createElement8("textarea", { id: id("prompt"), rows: 3, value: action.prompt, onChange: (e) => set({ prompt: e.target.value }), className: INPUT })), /* @__PURE__ */ createElement8("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.project"), htmlFor: id("project") }, /* @__PURE__ */ createElement8("input", { id: id("project"), value: action.project, onChange: (e) => set({ project: e.target.value }), className: cn7(INPUT, "text-xs"), placeholder: "timon" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.priority"), htmlFor: id("priority") }, /* @__PURE__ */ createElement8("select", { id: id("priority"), value: action.priority, onChange: (e) => set({ priority: e.target.value }), className: SELECT }, /* @__PURE__ */ createElement8("option", { value: "" }, "—"), [1, 2, 3, 4, 5].map((n) => /* @__PURE__ */ createElement8("option", { key: n, value: String(n) }, n))))), /* @__PURE__ */ createElement8("label", { className: "flex items-start gap-1.5 text-sm" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", className: "mt-0.5", checked: action.silentReturn, onChange: (e) => set({ silentReturn: e.target.checked }) }), /* @__PURE__ */ createElement8("span", null, t("triggersPage.editor.silentReturn"), /* @__PURE__ */ createElement8("span", { className: cn7(HINT, "block") }, t("triggersPage.editor.silentReturnHint"))))), action.type === "notify" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.notifyTitle"), htmlFor: id("ntitle") }, /* @__PURE__ */ createElement8("input", { id: id("ntitle"), value: action.notifyTitle, onChange: (e) => set({ notifyTitle: e.target.value }), className: INPUT, placeholder: t("triggersPage.samples.notifyTitle", { field: plugin?.template ?? "{task.title}" }) })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.notifyBody"), htmlFor: id("nbody") }, /* @__PURE__ */ createElement8("textarea", { id: id("nbody"), rows: 2, value: action.body, onChange: (e) => set({ body: e.target.value }), className: INPUT })), /* @__PURE__ */ createElement8("div", { className: "flex items-center gap-4 text-sm" }, /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "radio", name: id("level"), checked: action.level === "report", onChange: () => set({ level: "report" }) }), t("triggersPage.editor.levelReport")), /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "radio", name: id("level"), checked: action.level === "alert", onChange: () => set({ level: "alert" }) }), t("triggersPage.editor.levelAlert")), /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", checked: action.urgent, onChange: (e) => set({ urgent: e.target.checked }) }), t("triggersPage.editor.urgent")))), action.type === "workflow" && (workflows === null ? /* @__PURE__ */ createElement8("p", { role: "note", className: HINT }, t("triggersPage.editor.workflowsOff")) : /* @__PURE__ */ createElement8(WorkflowFields, { action, workflows, id, set })), action.type === "webhook" && /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.webhookUrl"), htmlFor: id("url"), hint: t("triggersPage.editor.webhookHint") }, /* @__PURE__ */ createElement8("input", { id: id("url"), type: "url", value: action.url, onChange: (e) => set({ url: e.target.value }), className: cn7(INPUT, "font-mono text-xs"), placeholder: "https://example.com/hooks/timon" })), action.type === "script" && /* @__PURE__ */ createElement8(Fragment3, null, /* @__PURE__ */ createElement8("p", { role: "note", className: HINT }, t("triggersPage.editor.scriptNote")), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.scriptCommand"), htmlFor: id("command"), hint: t("triggersPage.editor.scriptCommandHint") }, /* @__PURE__ */ createElement8("input", { id: id("command"), value: action.command, onChange: (e) => set({ command: e.target.value }), className: cn7(INPUT, "font-mono text-xs"), placeholder: "python3" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.scriptArgs"), htmlFor: id("args"), hint: t("triggersPage.editor.scriptArgsHint") }, /* @__PURE__ */ createElement8("textarea", { id: id("args"), rows: 2, value: action.scriptArgs, onChange: (e) => set({ scriptArgs: e.target.value }), className: cn7(INPUT, "font-mono text-xs"), placeholder: "scripts/watch.py\npoll" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.scriptCwd"), htmlFor: id("cwd"), hint: t("triggersPage.editor.scriptCwdHint") }, /* @__PURE__ */ createElement8("input", { id: id("cwd"), value: action.cwd, onChange: (e) => set({ cwd: e.target.value }), className: INPUT })), /* @__PURE__ */ createElement8("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.scriptEnv"), htmlFor: id("env"), hint: t("triggersPage.editor.scriptEnvHint") }, /* @__PURE__ */ createElement8("input", { id: id("env"), value: action.scriptEnv, onChange: (e) => set({ scriptEnv: e.target.value }), className: INPUT, placeholder: "TREG_API_KEY" })), /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.scriptTimeout"), htmlFor: id("timeout") }, /* @__PURE__ */ createElement8("input", { id: id("timeout"), inputMode: "numeric", value: action.timeoutS, onChange: (e) => set({ timeoutS: e.target.value }), className: cn7(INPUT, "tabular-nums"), placeholder: "300" }))), /* @__PURE__ */ createElement8("div", { className: "flex flex-wrap items-center gap-4 text-sm" }, /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", checked: action.notifyOnFailure, onChange: (e) => set({ notifyOnFailure: e.target.checked }) }), t("triggersPage.editor.scriptNotify")), /* @__PURE__ */ createElement8("label", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement8("input", { type: "checkbox", checked: action.allowOverlap, onChange: (e) => set({ allowOverlap: e.target.checked }) }), t("triggersPage.editor.scriptOverlap")))));
}
function ActionStep({ draft, agents, agentRoles, workflows, variables, plugin, set }) {
  return /* @__PURE__ */ createElement8("div", { className: "space-y-3" }, /* @__PURE__ */ createElement8("p", { className: HINT }, plugin ? t("triggersPage.editor.templateHintPlugin", { example: plugin.template }) : t("triggersPage.editor.templateHint"), variables.length > 0 && /* @__PURE__ */ createElement8(Fragment3, null, " ", t("triggersPage.editor.variables"), " ", /* @__PURE__ */ createElement8("code", { className: "font-mono" }, variables.join(" ")))), plugin && !plugin.known && /* @__PURE__ */ createElement8("p", { className: HINT }, t("triggersPage.editor.payloadUnlisted", { example: plugin.template })), draft.source !== "schedule" && /* @__PURE__ */ createElement8("p", { className: HINT }, t("triggersPage.editor.untrusted")), draft.actions.map((action, index) => /* @__PURE__ */ createElement8(
    ActionCard,
    {
      key: index,
      action,
      index,
      agents,
      agentRoles,
      workflows,
      plugin,
      onChange: (next) => set(draft.actions.map((a, i) => i === index ? next : a)),
      onRemove: draft.actions.length > 1 ? () => set(draft.actions.filter((_, i) => i !== index)) : null
    }
  )), draft.actions.length < MAX_ACTIONS && /* @__PURE__ */ createElement8(Button4, { type: "button", size: "sm", variant: "ghost", className: "h-7 px-2 text-[12px]", onClick: () => set([...draft.actions, emptyAction("todo", agents[0] ?? "")]) }, t("triggersPage.editor.addAction")));
}
function TriggerEditor({ source, trigger, agents, agentRoles = NO_ROLES, workflows = null, onClose, onSaved }) {
  const editing = trigger !== null;
  const [initial2] = useState5(() => draftFromTrigger(trigger, source, agents[0] ?? ""));
  const [draft, setDraft] = useState5(initial2);
  const [groups, setGroups] = useState5(/* @__PURE__ */ new Map());
  const selectedEvent = [...groups.values()].flatMap((group) => group.events).find(({ event }) => event === draft.event);
  const eventVariables = isEventKind(draft.event) ? EVENT_VARIABLES[draft.event] : (selectedEvent?.fields ?? []).filter((field2) => !field2.includes(".") && PATH_RE.test(field2)).map((field2) => `{payload.${field2}}`);
  const plugin = draft.source === "event" && !isEventKind(draft.event) ? pluginPayload(selectedEvent) : null;
  const [slugTouched, setSlugTouched] = useState5(editing);
  const [problem, setProblem] = useState5(null);
  const [serverError, setServerError] = useState5(null);
  const [saving, setSaving] = useState5(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial2);
  const [confirmingDiscard, setConfirmingDiscard] = useState5(false);
  const resumeFocus = useRef(null);
  useEffect3(() => {
    if (source !== "event") return;
    let active = true;
    void Promise.all([
      requestJson("GET", `${TRIGGERS_API}/business-events`),
      requestJson("GET", "/api/ui/plugins")
    ]).then(([catalog, plugins]) => {
      if (!active || !catalog.ok) return;
      const labels = new Map((plugins.ok ? plugins.data.plugins : []).map(({ id, label }) => [id, label]));
      const grouped = /* @__PURE__ */ new Map();
      for (const event of catalog.data.events) {
        let group = grouped.get(event.plugin);
        if (!group) {
          group = { label: labels.get(event.plugin) ?? event.plugin, events: [] };
          grouped.set(event.plugin, group);
        }
        group.events.push(event);
      }
      setGroups(grouped);
    });
    return () => {
      active = false;
    };
  }, [source]);
  useEffect3(() => {
    if (confirmingDiscard) return;
    const field2 = resumeFocus.current;
    resumeFocus.current = null;
    if (field2?.isConnected) field2.focus();
  }, [confirmingDiscard]);
  function escapeRefused() {
    if (confirmingDiscard) {
      setConfirmingDiscard(false);
      return;
    }
    resumeFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmingDiscard(true);
  }
  const set = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setProblem(null);
    resumeFocus.current = null;
    setConfirmingDiscard(false);
  };
  async function save() {
    const built = draftToBody(draft);
    if (!built.ok) {
      setProblem(built.problem);
      document.querySelector(`[data-trigger-section="${STEPS[built.problem.step]}"]`)?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    setSaving(true);
    setServerError(null);
    const { source: _source, ...patch } = built.body;
    const res = editing ? await requestJson("PATCH", triggerApi(trigger.id), patch) : await requestJson("POST", TRIGGERS_API, built.body);
    setSaving(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    onSaved(res.data);
  }
  return /* @__PURE__ */ createElement8(TriggerModal, { onClose, escapeCloses: !dirty, onEscapeRefused: escapeRefused }, /* @__PURE__ */ createElement8(
    "form",
    {
      onSubmit: (e) => {
        e.preventDefault();
        void save();
      },
      className: "flex min-h-0 flex-1 flex-col"
    },
    /* @__PURE__ */ createElement8("div", { className: "mb-3 flex items-center justify-between" }, /* @__PURE__ */ createElement8(TriggerModalTitle, { testId: "trigger-editor-title" }, t(editing ? "triggersPage.editor.editTitle" : "triggersPage.editor.newTitle", { source: t(`triggersPage.sources.${draft.source}`) })), /* @__PURE__ */ createElement8("button", { type: "button", onClick: onClose, "aria-label": t("routinesPage.close"), className: "text-muted-foreground hover:text-foreground" }, "✕")),
    /* @__PURE__ */ createElement8("div", { className: "flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto pr-1" }, /* @__PURE__ */ createElement8(Field, { label: t("triggersPage.editor.name"), htmlFor: "trigger-name" }, /* @__PURE__ */ createElement8(
      "input",
      {
        id: "trigger-name",
        autoFocus: true,
        value: draft.name,
        className: INPUT,
        placeholder: t(`triggersPage.editor.namePlaceholder.${draft.source}`),
        onChange: (e) => set({ name: e.target.value, ...draft.source === "webhook" && !editing && !slugTouched ? { slug: slugify(e.target.value) } : {} })
      }
    )), /* @__PURE__ */ createElement8("section", { className: SECTION, "data-trigger-section": "source", "aria-label": t("triggersView.sheet.when") }, /* @__PURE__ */ createElement8("div", { className: SECTION_TITLE }, t("triggersView.sheet.when")), /* @__PURE__ */ createElement8(
      SourceStep,
      {
        plugin,
        draft,
        set,
        editing,
        slugTouched,
        groups,
        eventVariables,
        unavailable: draft.event === initial2.event ? trigger?.unavailable : null,
        onSlug: (slug) => {
          setSlugTouched(true);
          set({ slug: slug.toLowerCase() });
        }
      }
    )), draft.source !== "schedule" ? /* @__PURE__ */ createElement8("section", { className: SECTION, "data-trigger-section": "filter", "aria-label": t("triggersView.sheet.if") }, /* @__PURE__ */ createElement8("div", { className: SECTION_TITLE }, t("triggersView.sheet.if")), /* @__PURE__ */ createElement8(FilterStep, { draft: draft.filter, source: draft.source, plugin, set: (filter) => set({ filter }) })) : null, /* @__PURE__ */ createElement8("section", { className: SECTION, "data-trigger-section": "action", "aria-label": t("triggersView.sheet.then") }, /* @__PURE__ */ createElement8("div", { className: SECTION_TITLE }, t("triggersView.sheet.then")), /* @__PURE__ */ createElement8(
      ActionStep,
      {
        draft,
        agents,
        agentRoles,
        workflows,
        plugin,
        variables: source === "schedule" ? SCHEDULE_VARIABLES : source === "event" ? eventVariables : [],
        set: (actions) => set({ actions })
      }
    ))),
    problem && /* @__PURE__ */ createElement8("p", { role: "alert", className: "mt-3 text-[12px] text-destructive" }, t(problem.key, problem.vars)),
    serverError && /* @__PURE__ */ createElement8("p", { role: "alert", className: "mt-3 text-[12px] text-destructive" }, t("triggersPage.editor.refused", { error: serverError })),
    confirmingDiscard ? /* @__PURE__ */ createElement8("div", { "data-testid": "trigger-editor-discard", className: "mt-4 flex items-center justify-end gap-2" }, /* @__PURE__ */ createElement8("p", { role: "alert", className: "mr-auto text-[12px] text-foreground" }, t("triggersPage.editor.discardPrompt")), /* @__PURE__ */ createElement8(Button4, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("triggersPage.editor.discard")), /* @__PURE__ */ createElement8(Button4, { type: "button", size: "sm", autoFocus: true, onClick: () => setConfirmingDiscard(false) }, t("triggersPage.editor.keepEditing"))) : /* @__PURE__ */ createElement8("div", { className: "mt-4 flex justify-end gap-2" }, /* @__PURE__ */ createElement8(Button4, { type: "button", variant: "ghost", size: "sm", onClick: onClose }, t("routinesPage.cancel")), /* @__PURE__ */ createElement8(Button4, { type: "submit", size: "sm", disabled: saving, "data-trigger-save": "" }, t(saving ? "routinesPage.saving" : editing ? "routinesPage.save" : "triggersPage.editor.create")))
  ));
}

// ../triggers/src/test-and-journal.tsx
var STATUS_TONE = {
  received: "border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]",
  test: "border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]",
  ignored: "border-border text-muted-foreground",
  coalesced: "border-border text-muted-foreground",
  duplicate: "border-border text-muted-foreground",
  error: "border-destructive/50 text-destructive",
  rejected: "border-destructive/50 text-destructive"
};
function StatusBadge({ status }) {
  const tone = status in STATUS_TONE ? STATUS_TONE[status] : "border-border text-muted-foreground";
  return /* @__PURE__ */ createElement9("span", { className: cn8("rounded border px-1.5 py-0.5 text-[10.5px]", tone) }, t(`triggersPage.status.${status}`));
}
function Outcomes({ outcomes }) {
  return /* @__PURE__ */ createElement9("ul", { className: "space-y-1.5" }, outcomes.map((outcome, index) => /* @__PURE__ */ createElement9("li", { key: index, className: "text-[12px]" }, /* @__PURE__ */ createElement9("span", { className: "font-medium" }, t(`triggersPage.actions.${outcome.type}`)), " — ", outcome.ok ? outcome.preview ? /* @__PURE__ */ createElement9("pre", { className: "mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted/40 p-2 font-mono text-[11px]" }, JSON.stringify(outcome.preview, null, 2)) : t("triggersPage.test.done", { id: outcome.id === null ? "—" : String(outcome.id) }) : /* @__PURE__ */ createElement9("span", { className: "text-destructive" }, outcome.error))));
}
function ScriptRunResult({ run }) {
  const outcome = run.timed_out ? t("triggersPage.journal.scriptTimedOut") : run.code === null ? t("triggersPage.journal.scriptNotStarted") : t("triggersPage.journal.scriptExit", { code: run.code });
  return /* @__PURE__ */ createElement9("div", { className: "space-y-1 text-[12px]" }, /* @__PURE__ */ createElement9("p", null, /* @__PURE__ */ createElement9("span", { className: "font-medium" }, t("triggersPage.actions.script")), " — ", outcome, " · ", /* @__PURE__ */ createElement9("span", { className: "tabular-nums" }, t("triggersPage.journal.scriptDuration", { s: (run.duration_ms / 1e3).toFixed(1) }))), [run.stderr_tail, run.stdout_tail].filter(Boolean).map((text, index) => (
    // code-font: program output
    /* @__PURE__ */ createElement9("pre", { key: index, className: "max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted/40 p-2 font-mono text-[11px]" }, text)
  )));
}
function Modal({ title, onClose, children }) {
  return /* @__PURE__ */ createElement9(TriggerModal, { onClose }, /* @__PURE__ */ createElement9("div", { className: "mb-3 flex items-center justify-between" }, /* @__PURE__ */ createElement9(TriggerModalTitle, null, title), /* @__PURE__ */ createElement9("button", { type: "button", onClick: onClose, "aria-label": t("routinesPage.close"), className: "text-muted-foreground hover:text-foreground" }, "✕")), /* @__PURE__ */ createElement9("div", { className: "min-h-0 flex-1 overflow-auto pr-1" }, children));
}
function parseObject(text) {
  if (!text.trim()) return { ok: true, value: void 0 };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}
function TestDialog({ trigger, onClose }) {
  const [payload, setPayload] = useState6("");
  const [headers, setHeaders] = useState6("");
  const [execute, setExecute] = useState6(false);
  const [sending, setSending] = useState6(false);
  const [answer, setAnswer] = useState6(null);
  const [error, setError] = useState6(null);
  const hasPayload = trigger.source !== "schedule";
  const eventName = trigger.source === "event" ? trigger.config?.event ?? "" : "";
  const isPluginEvent = eventName !== "" && !isEventKind(eventName);
  const [listed, setListed] = useState6(void 0);
  useEffect4(() => {
    if (!isPluginEvent) return;
    let active = true;
    void requestJson("GET", `${TRIGGERS_API}/business-events`).then((res) => {
      if (active && res.ok) setListed(res.data.events.find(({ event }) => event === eventName));
    });
    return () => {
      active = false;
    };
  }, [isPluginEvent, eventName]);
  const sampleKeys = (listed?.fields ?? []).filter((f) => !f.includes(".") && PATH_RE.test(f)).slice(0, 4);
  const pluginSample = isPluginEvent ? JSON.stringify(Object.fromEntries((sampleKeys.length ? sampleKeys : ["id"]).map((f) => [f, "…"])), null, 2) : null;
  async function send() {
    setError(null);
    setAnswer(null);
    const body = parseObject(payload);
    if (!body.ok) {
      setError(t("triggersPage.test.badPayload"));
      return;
    }
    const head = parseObject(headers);
    const headerValue = head.ok ? head.value : null;
    if (!head.ok || headerValue !== void 0 && (typeof headerValue !== "object" || headerValue === null || Array.isArray(headerValue) || !Object.values(headerValue).every((v) => typeof v === "string"))) {
      setError(t("triggersPage.test.badHeaders"));
      return;
    }
    setSending(true);
    const res = await requestJson("POST", triggerApi(trigger.id, "test"), {
      ...hasPayload && body.value !== void 0 ? { payload: body.value } : {},
      ...hasPayload && headerValue !== void 0 ? { headers: headerValue } : {},
      ...execute ? { execute: true } : {}
    });
    setSending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAnswer(res.data);
  }
  return /* @__PURE__ */ createElement9(Modal, { title: t("triggersPage.test.title", { name: trigger.name }), onClose }, /* @__PURE__ */ createElement9("div", { className: "space-y-3" }, hasPayload ? /* @__PURE__ */ createElement9(Fragment4, null, /* @__PURE__ */ createElement9("div", null, /* @__PURE__ */ createElement9("label", { htmlFor: "trigger-test-payload", className: "mb-1 block text-[11px] text-muted-foreground" }, t(isPluginEvent ? "triggersPage.test.payloadPlugin" : "triggersPage.test.payload")), /* @__PURE__ */ createElement9(
    "textarea",
    {
      id: "trigger-test-payload",
      rows: 8,
      value: payload,
      onChange: (e) => setPayload(e.target.value),
      className: cn8(INPUT, "font-mono text-xs"),
      spellCheck: false,
      placeholder: pluginSample ?? '{\n  "action": "opened",\n  "issue": { "title": "Crash on start" }\n}'
    }
  ), isPluginEvent && /* @__PURE__ */ createElement9("p", { className: "mt-1 text-[11px] text-muted-foreground" }, t("triggersPage.test.payloadPluginHint", { example: pluginPayload(listed).template }))), trigger.source === "webhook" && /* @__PURE__ */ createElement9("div", null, /* @__PURE__ */ createElement9("label", { htmlFor: "trigger-test-headers", className: "mb-1 block text-[11px] text-muted-foreground" }, t("triggersPage.test.headers")), /* @__PURE__ */ createElement9(
    "textarea",
    {
      id: "trigger-test-headers",
      rows: 2,
      value: headers,
      onChange: (e) => setHeaders(e.target.value),
      className: cn8(INPUT, "font-mono text-xs"),
      spellCheck: false,
      placeholder: '{ "X-GitHub-Event": "issues" }'
    }
  ))) : /* @__PURE__ */ createElement9("p", { className: "text-[12px] text-muted-foreground" }, t("triggersPage.test.schedule")), /* @__PURE__ */ createElement9("label", { className: "flex items-center gap-2 text-sm" }, /* @__PURE__ */ createElement9("input", { type: "checkbox", checked: execute, onChange: (e) => setExecute(e.target.checked) }), t("triggersPage.test.execute")), /* @__PURE__ */ createElement9("p", { className: "text-[11px] text-muted-foreground" }, t(execute ? "triggersPage.test.executeHint" : "triggersPage.test.dryRunHint")), /* @__PURE__ */ createElement9("div", { className: "flex justify-end" }, /* @__PURE__ */ createElement9(Button5, { type: "button", size: "sm", disabled: sending, onClick: () => void send() }, t("triggersPage.test.send"))), error && /* @__PURE__ */ createElement9("p", { role: "alert", className: "text-[12px] text-destructive" }, error), answer && /* @__PURE__ */ createElement9("div", { className: "space-y-2 rounded-lg border border-border p-3", "data-testid": "trigger-test-result" }, /* @__PURE__ */ createElement9(StatusBadge, { status: answer.status }), answer.status === "ignored" && /* @__PURE__ */ createElement9("p", { className: "text-[12px] text-muted-foreground" }, t("triggersPage.test.ignored")), answer.outcomes && /* @__PURE__ */ createElement9(Outcomes, { outcomes: answer.outcomes }))));
}
function fmtTime(ms) {
  return formatDateTime3(ms, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function JournalDialog({ trigger, onClose }) {
  const [rows, setRows] = useState6(null);
  const [error, setError] = useState6(null);
  const load = useCallback(async () => {
    const res = await requestJson("GET", `${triggerApi(trigger.id, "deliveries")}?limit=50`);
    if (res.ok) {
      setRows(res.data.deliveries);
      setError(null);
    } else setError(res.error);
  }, [trigger.id]);
  useEffect4(() => {
    void load();
  }, [load]);
  return /* @__PURE__ */ createElement9(Modal, { title: t("triggersPage.journal.title", { name: trigger.name }), onClose }, /* @__PURE__ */ createElement9("div", { className: "mb-2 flex items-center justify-between" }, /* @__PURE__ */ createElement9("p", { className: "text-[11px] text-muted-foreground" }, t("triggersPage.journal.hint")), /* @__PURE__ */ createElement9(Button5, { type: "button", size: "sm", variant: "ghost", className: "h-7 px-2 text-[12px]", onClick: () => void load() }, t("triggersPage.journal.refresh"))), error && /* @__PURE__ */ createElement9("p", { role: "alert", className: "text-[12px] text-destructive" }, error), rows === null && !error && /* @__PURE__ */ createElement9("p", { className: "text-[12px] text-muted-foreground" }, t("triggersPage.loading")), rows?.length === 0 && /* @__PURE__ */ createElement9("p", { className: "text-[12px] text-muted-foreground" }, t("triggersPage.journal.empty")), /* @__PURE__ */ createElement9("ol", { className: "space-y-2", "data-testid": "trigger-journal" }, rows?.map((row) => /* @__PURE__ */ createElement9("li", { key: row.id, className: "rounded-lg border border-border px-3 py-2" }, /* @__PURE__ */ createElement9("div", { className: "flex flex-wrap items-center gap-2 text-[11.5px]" }, /* @__PURE__ */ createElement9(StatusBadge, { status: row.status }), /* @__PURE__ */ createElement9("span", { className: "tabular-nums text-muted-foreground" }, fmtTime(row.at)), row.reason && /* @__PURE__ */ createElement9("span", { className: "text-muted-foreground" }, row.reason), row.delivery_key && /* @__PURE__ */ createElement9("span", { className: "truncate font-mono text-[10.5px] text-muted-foreground/70" }, row.delivery_key)), isScriptRun(row.result) ? /* @__PURE__ */ createElement9("div", { className: "mt-1.5" }, /* @__PURE__ */ createElement9(ScriptRunResult, { run: row.result })) : row.result && row.result.length > 0 && /* @__PURE__ */ createElement9("div", { className: "mt-1.5" }, /* @__PURE__ */ createElement9(Outcomes, { outcomes: row.result })), row.excerpt && /* @__PURE__ */ createElement9("details", { className: "mt-1.5" }, /* @__PURE__ */ createElement9("summary", { className: "cursor-pointer text-[11px] text-muted-foreground" }, t("triggersPage.journal.payload")), /* @__PURE__ */ createElement9("pre", { className: "mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted/40 p-2 font-mono text-[11px]" }, row.excerpt))))));
}

// ../triggers/src/use-automations.ts
import { useCallback as useCallback2, useEffect as useEffect5, useRef as useRef2, useState as useState7 } from "react";
var POLL_MS = 15e3;
var JOURNAL_EVERY = 4;
function useAutomations(modules) {
  const [state, setState] = useState7({ kind: "loading" });
  const last = useRef2(/* @__PURE__ */ new Map());
  const polls = useRef2(0);
  const read = useCallback2(async (journals) => {
    const [routines, triggers] = await Promise.all([
      modules.routines ? requestJson("GET", "/api/ui/routines") : Promise.resolve(null),
      modules.triggers ? requestJson("GET", TRIGGERS_API) : Promise.resolve(null)
    ]);
    const refused = [routines, triggers].find((res) => res && !res.ok);
    if (refused && !refused.ok) {
      setState(refused.status === 403 ? { kind: "forbidden" } : { kind: "failed", error: refused.error });
      return;
    }
    const routineRows = routines?.ok ? routines.data.routines ?? [] : null;
    const triggerRows = triggers?.ok ? triggers.data.triggers ?? [] : null;
    if (journals && triggerRows) {
      const lines = await Promise.all(triggerRows.map(async (trigger) => {
        const res = await requestJson("GET", `${triggerApi(trigger.id, "deliveries")}?limit=1`);
        const row = res.ok ? res.data.deliveries?.[0] : void 0;
        return [trigger.id, row ? { at: row.at, status: row.status, reason: row.reason } : null];
      }));
      last.current = new Map(lines.filter((line) => line[1] !== null));
    }
    setState({ kind: "ready", items: mergeAutomations(routineRows, triggerRows, last.current) });
  }, [modules.routines, modules.triggers]);
  const reload = useCallback2(() => read(true), [read]);
  useEffect5(() => {
    polls.current = 0;
    void read(true);
    const id = setInterval(() => {
      polls.current += 1;
      void read(polls.current % JOURNAL_EVERY === 0);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [read]);
  return { state, reload };
}

// ../triggers/src/triggers-page.tsx
var WORKFLOWS_MODULE = "@timon/workflows";
function writeSearch(patch) {
  const url = new URL(window.location.href);
  for (const [key, value2] of Object.entries(patch)) {
    if (value2 === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value2);
  }
  if ("filter" in patch) url.searchParams.delete("tab");
  window.history.replaceState(null, "", url.toString());
}
function initial() {
  if (typeof window === "undefined") return { filter: { kind: "all" }, view: "list", id: null };
  const params = new URLSearchParams(window.location.search);
  return { filter: filterFromSearch(window.location.search), view: params.get("view") === "agenda" ? "agenda" : "list", id: params.get("id") };
}
function authOf(trigger) {
  return trigger?.source === "webhook" && trigger.config ? trigger.config.auth : null;
}
function useAgentNames() {
  const [rows, setRows] = useState8([]);
  useEffect6(() => {
    let alive = true;
    void requestJson("GET", "/api/ui/agents").then((res) => {
      if (alive && res.ok) setRows(res.data.agents ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);
  const roles = useMemo(() => new Map(rows.map((row) => [row.name, row.role ?? null])), [rows]);
  return { names: rows.map((row) => row.name), rows, roles };
}
function useWorkflowChoices(on) {
  const [list, setList] = useState8([]);
  useEffect6(() => {
    if (!on) return;
    let alive = true;
    void requestJson("GET", "/api/ui/workflows").then((res) => {
      if (alive && res.ok) setList((res.data.workflows ?? []).map((w) => ({ id: w.id, name: w.name, published_version: w.published_version })));
    });
    return () => {
      alive = false;
    };
  }, [on]);
  return on ? list : null;
}
function useNow() {
  const [now, setNow] = useState8(() => Date.now());
  useEffect6(() => {
    const id = setInterval(() => setNow(Date.now()), 3e4);
    return () => clearInterval(id);
  }, []);
  return now;
}
function NewMenu({ routines, triggers, onPick }) {
  return /* @__PURE__ */ createElement10(DropdownMenu, { modal: false }, /* @__PURE__ */ createElement10(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ createElement10(Button6, { size: "sm", className: "h-9 shrink-0 gap-1.5 rounded-lg px-3.5", "data-triggers-new": "" }, /* @__PURE__ */ createElement10(Plus, { className: "h-3.5 w-3.5" }), t("triggersView.new.button"), /* @__PURE__ */ createElement10(ChevronDown, { className: "h-3.5 w-3.5 opacity-70" }))), /* @__PURE__ */ createElement10(DropdownMenuContent, { align: "end", className: "w-72" }, routines ? /* @__PURE__ */ createElement10(DropdownMenuItem, { onSelect: () => onPick({ kind: "routine", routine: null }), "data-triggers-new-kind": "routine", className: "items-start gap-2.5 py-2" }, /* @__PURE__ */ createElement10(Clock, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ createElement10("span", null, /* @__PURE__ */ createElement10("span", { className: "block" }, t("triggersView.new.routine")), /* @__PURE__ */ createElement10("span", { className: "block text-[12px] opacity-70" }, t("triggersView.new.routineHint")))) : null, triggers ? /* @__PURE__ */ createElement10(Fragment5, null, /* @__PURE__ */ createElement10(DropdownMenuItem, { onSelect: () => onPick({ kind: "trigger", source: "schedule", trigger: null }), "data-triggers-new-kind": "schedule", className: "items-start gap-2.5 py-2" }, /* @__PURE__ */ createElement10(Clock, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ createElement10("span", null, /* @__PURE__ */ createElement10("span", { className: "block" }, t("triggersView.new.schedule")), /* @__PURE__ */ createElement10("span", { className: "block text-[12px] opacity-70" }, t("triggersView.new.scheduleHint")))), /* @__PURE__ */ createElement10(DropdownMenuItem, { onSelect: () => onPick({ kind: "trigger", source: "webhook", trigger: null }), "data-triggers-new-kind": "webhook", className: "items-start gap-2.5 py-2" }, /* @__PURE__ */ createElement10(Webhook, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ createElement10("span", null, /* @__PURE__ */ createElement10("span", { className: "block" }, t("triggersView.new.webhook")), /* @__PURE__ */ createElement10("span", { className: "block text-[12px] opacity-70" }, t("triggersView.new.webhookHint")))), /* @__PURE__ */ createElement10(DropdownMenuItem, { onSelect: () => onPick({ kind: "trigger", source: "event", trigger: null }), "data-triggers-new-kind": "event", className: "items-start gap-2.5 py-2" }, /* @__PURE__ */ createElement10(Zap, { className: "mt-0.5 h-4 w-4 shrink-0" }), /* @__PURE__ */ createElement10("span", null, /* @__PURE__ */ createElement10("span", { className: "block" }, t("triggersView.new.event")), /* @__PURE__ */ createElement10("span", { className: "block text-[12px] opacity-70" }, t("triggersView.new.eventHint"))))) : null));
}
function TriggersPage() {
  const caps = useCapabilities();
  const modules = { routines: isModuleExplicitlyOn(caps, ROUTINES_MODULE), triggers: isModuleOn(caps, TRIGGERS_MODULE) };
  const workflowsOn = isModuleOn(caps, WORKFLOWS_MODULE);
  const { state, reload } = useAutomations(modules);
  const labelOf = useAgentLabels2();
  const agents = useAgentNames();
  const workflows = useWorkflowChoices(workflowsOn && modules.triggers);
  const now = useNow();
  const [start] = useState8(initial);
  const [filter, setFilterState] = useState8(start.filter);
  const [view, setViewState] = useState8(start.view);
  const [selectedId, setSelectedState] = useState8(start.id);
  const [query, setQuery] = useState8("");
  const [editing, setEditing] = useState8(null);
  const [testing, setTesting] = useState8(null);
  const [journal, setJournal] = useState8(null);
  const [queue, setQueue] = useState8([]);
  const shown = queue[0] ?? null;
  const setFilter = (next) => {
    setFilterState(next);
    writeSearch({ filter: filterToSearch(next) });
  };
  const setView = (next) => {
    setViewState(next);
    writeSearch({ view: next === "agenda" ? "agenda" : null });
  };
  const select = (id) => {
    setSelectedState(id);
    writeSearch({ id });
  };
  const items = state.kind === "ready" ? state.items : [];
  const visible = useMemo(
    () => items.filter((item) => matchesFilter(item, filter) && matchesQuery(item, query)),
    [items, filter, query]
  );
  const groups = useMemo(() => groupAutomations(visible, (a, b) => compareText(a, b)), [visible]);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  if (!modules.routines && !modules.triggers) return null;
  async function toggle(item) {
    const res = item.routine ? await requestJson("PUT", `/api/ui/routines/${encodeURIComponent(item.id)}`, { enabled: !item.enabled }) : await requestJson("PATCH", triggerApi(item.id), { enabled: !item.enabled });
    if (res.ok) void reload();
    else toast3.error(res.error);
  }
  async function remove(item) {
    if (!await confirmAction({ title: t("triggersPage.deleteConfirm", { name: item.name }), confirmLabel: t("confirmDialog.delete"), destructive: true })) return;
    const res = item.routine ? await requestJson("DELETE", `/api/ui/routines/${encodeURIComponent(item.id)}`) : await requestJson("DELETE", triggerApi(item.id));
    if (!res.ok) {
      toast3.error(res.error);
      return;
    }
    toast3.success(t("triggersPage.deleted"));
    select(null);
    void reload();
  }
  async function rotate(item) {
    const scheme = authOf(item.trigger);
    if (!item.trigger || !scheme || !await confirmAction({ title: t("triggersPage.rotateConfirm", { name: item.name }), confirmLabel: t("confirmDialog.renew"), destructive: true })) return;
    const res = await requestJson("POST", triggerApi(item.id, "secret"));
    if (!res.ok || !res.data.secret) {
      toast3.error(res.ok ? t("triggersPage.rotateFailed") : res.error);
      return;
    }
    setQueue([{ secret: res.data.secret, scheme, url: hookUrl(item.trigger, window.location.origin) }]);
  }
  async function rotateOutbound(item) {
    if (!await confirmAction({ title: t("triggersPage.rotateOutboundConfirm", { name: item.name }), confirmLabel: t("confirmDialog.renew"), destructive: true })) return;
    const res = await requestJson("POST", triggerApi(item.id, "outbound-secret"));
    if (!res.ok || !res.data.outbound_secret) {
      toast3.error(res.ok ? t("triggersPage.rotateFailed") : res.error);
      return;
    }
    setQueue([{ secret: res.data.outbound_secret, scheme: "standard", url: null, outbound: true }]);
  }
  async function reapprove(item) {
    if (!await confirmAction({ title: t("triggersPage.scriptApproval.confirm", { name: item.name }), confirmLabel: t("triggersPage.scriptApproval.reapprove") })) return;
    const res = await requestJson("POST", triggerApi(item.id, "approve-script"));
    if (res.ok) {
      toast3.success(t("triggersPage.scriptApproval.done"));
      void reload();
    } else toast3.error(res.error);
  }
  async function convert(item) {
    if (!await confirmAction({ title: t("workflows.convertConfirm"), confirmLabel: t("confirmDialog.convert") })) return;
    const response = await fetch(`/api/ui/workflows/import/routine/${encodeURIComponent(item.id)}`, { method: "POST" });
    const value2 = await response.json().catch(() => null);
    if (!response.ok || !value2?.workflow) {
      toast3.error(apiErrorMessage2(value2, t("routinesPage.conversionFailed")));
      return;
    }
    toast3.success(t("routinesPage.workflowCreated"));
    location.assign(`/workflows/${value2.workflow.slug}`);
  }
  function saved({ trigger, secret, outbound_secret: outboundSecret }) {
    setEditing(null);
    toast3.success(t("triggersPage.saved"));
    const scheme = authOf(trigger);
    const next = [];
    if (secret && scheme) next.push({ secret, scheme, url: hookUrl(trigger, window.location.origin) });
    if (outboundSecret) next.push({ secret: outboundSecret, scheme: "standard", url: null, outbound: true });
    if (next.length) setQueue(next);
    select(trigger.id);
    void reload();
  }
  const handlers = {
    onBack: () => select(null),
    onEdit: (item) => setEditing(item.routine ? { kind: "routine", routine: item.routine } : { kind: "trigger", source: item.source, trigger: item.trigger }),
    onToggle: (item) => {
      void toggle(item);
    },
    onDelete: (item) => {
      void remove(item);
    },
    onTest: (item) => setTesting(item.trigger),
    onJournal: (item) => setJournal(item.trigger),
    onRotate: (item) => {
      void rotate(item);
    },
    onRotateOutbound: (item) => {
      void rotateOutbound(item);
    },
    onReapprove: (item) => {
      void reapprove(item);
    },
    onConvert: workflowsOn ? (item) => {
      void convert(item);
    } : null,
    onCopyUrl: (url) => {
      void copyWithToast(url, "triggersPage.urlCopied");
    }
  };
  const hideWhenOpen = selected ? "hidden lg:block" : "";
  const body = (() => {
    if (state.kind === "loading") return /* @__PURE__ */ createElement10("p", { className: "px-6 py-4 text-[13px] text-muted-foreground" }, t("triggersPage.loading"));
    if (state.kind === "forbidden") return /* @__PURE__ */ createElement10("p", { role: "alert", className: "px-6 py-4 text-[13px] text-muted-foreground" }, t("triggersPage.forbidden"));
    if (state.kind === "failed") return /* @__PURE__ */ createElement10("p", { role: "alert", className: "px-6 py-4 text-[13px] text-destructive" }, t("triggersPage.loadFailed", { error: state.error }));
    if (items.length === 0) return /* @__PURE__ */ createElement10("p", { className: "px-6 py-6 text-[13.5px] text-muted-foreground" }, t("triggersView.empty"));
    if (visible.length === 0) return /* @__PURE__ */ createElement10("p", { className: "px-6 py-4 text-[13px] text-muted-foreground" }, t("triggersView.noMatch"));
    return /* @__PURE__ */ createElement10(AutomationRows, { groups, selected: selectedId, onOpen: (item) => select(item.id), agentLabel: labelOf, now });
  })();
  return /* @__PURE__ */ createElement10("div", { className: "relative z-[1] flex h-full min-h-0 flex-col overflow-auto px-4 pb-6 pt-5 sm:px-6", "data-triggers-page": "" }, editing?.kind === "routine" ? /* @__PURE__ */ createElement10(
    RoutineDialog,
    {
      agents: agents.rows,
      routine: editing.routine,
      onSaved: (id) => {
        if (id) select(id);
        void reload();
      },
      onClose: () => setEditing(null)
    }
  ) : null, editing?.kind === "trigger" ? /* @__PURE__ */ createElement10(
    TriggerEditor,
    {
      source: editing.source,
      trigger: editing.trigger,
      agents: agents.names,
      agentRoles: agents.roles,
      workflows,
      onClose: () => setEditing(null),
      onSaved: saved
    }
  ) : null, testing ? /* @__PURE__ */ createElement10(TestDialog, { trigger: testing, onClose: () => {
    setTesting(null);
    void reload();
  } }) : null, journal ? /* @__PURE__ */ createElement10(JournalDialog, { trigger: journal, onClose: () => setJournal(null) }) : null, shown ? /* @__PURE__ */ createElement10(SecretDialog, { key: shown.secret, secret: shown.secret, scheme: shown.scheme, url: shown.url, outbound: shown.outbound, onClose: () => setQueue((q) => q.slice(1)) }) : null, /* @__PURE__ */ createElement10("div", { className: cn9("flex-wrap items-end gap-3", selected ? "hidden lg:flex" : "flex") }, /* @__PURE__ */ createElement10("div", { className: "min-w-0 flex-[1_1_20rem]" }, /* @__PURE__ */ createElement10("h1", { className: "m-0 text-[22px] font-semibold -tracking-[0.01em]" }, t("triggersPage.title")), /* @__PURE__ */ createElement10("p", { className: "m-0 mt-1 text-[13px] text-muted-foreground" }, t("triggersView.subtitle"))), /* @__PURE__ */ createElement10("div", { className: "flex w-full items-center gap-2 sm:w-auto" }, /* @__PURE__ */ createElement10("div", { className: "flex rounded-lg bg-muted p-0.5", role: "group", "aria-label": t("triggersView.views.label") }, ["list", "agenda"].map((v) => {
    const Icon = v === "list" ? List : CalendarClock;
    return /* @__PURE__ */ createElement10(
      "button",
      {
        key: v,
        type: "button",
        "aria-pressed": view === v,
        onClick: () => setView(v),
        "data-triggers-view": v,
        className: cn9("inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12.5px]", view === v ? "bg-card font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")
      },
      /* @__PURE__ */ createElement10(Icon, { className: "h-3.5 w-3.5" }),
      t(`triggersView.views.${v}`)
    );
  })), /* @__PURE__ */ createElement10("span", { className: "flex-1 sm:hidden" }), /* @__PURE__ */ createElement10(NewMenu, { routines: modules.routines, triggers: modules.triggers, onPick: setEditing }))), /* @__PURE__ */ createElement10("div", { className: cn9(
    "mt-4 grid min-h-0 flex-1 content-start gap-3",
    view === "list" ? "lg:grid-cols-[13rem_minmax(0,1fr)_minmax(22rem,26rem)]" : selected ? "lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)]" : ""
  ) }, view === "list" ? /* @__PURE__ */ createElement10("div", { className: "hidden min-w-0 lg:block" }, /* @__PURE__ */ createElement10(FilterNav, { items, filter, onFilter: setFilter })) : null, /* @__PURE__ */ createElement10("div", { className: cn9("min-h-0 min-w-0", hideWhenOpen) }, view === "list" ? /* @__PURE__ */ createElement10("div", { className: "min-h-0 rounded-2xl bg-card" }, /* @__PURE__ */ createElement10("div", { className: "flex items-center gap-2.5 px-4 pb-2 pt-4" }, /* @__PURE__ */ createElement10("div", { className: "relative min-w-0 flex-1" }, /* @__PURE__ */ createElement10(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ createElement10(
    "input",
    {
      type: "search",
      value: query,
      onChange: (e) => setQuery(e.target.value),
      placeholder: t("triggersView.search"),
      "aria-label": t("triggersView.search"),
      className: "h-9 w-full rounded-lg bg-field pl-8 pr-3 text-[13px] outline-none [@media_(pointer:coarse)]:text-[16px] placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
    }
  ))), /* @__PURE__ */ createElement10("div", { className: "px-4 pb-1 lg:hidden" }, /* @__PURE__ */ createElement10(FilterSelect, { items, filter, onFilter: setFilter })), body) : state.kind === "ready" ? /* @__PURE__ */ createElement10(AgendaView, { items, onOpen: (item) => select(item.id), agentLabel: labelOf, selected: selectedId, now }) : body), /* @__PURE__ */ createElement10(
    "aside",
    {
      className: cn9("min-h-0 min-w-0 rounded-2xl bg-card px-5 py-5 lg:sticky lg:top-0 lg:self-start", selected ? "" : view === "list" ? "hidden lg:block" : "hidden"),
      "aria-label": selected?.name ?? t("triggersView.sheet.empty"),
      "data-triggers-sheet": ""
    },
    selected ? /* @__PURE__ */ createElement10(AutomationSheet, { item: selected, handlers, agentLabel: labelOf, now }) : /* @__PURE__ */ createElement10("p", { className: "m-0 text-[13px] text-muted-foreground" }, t(state.kind === "ready" && items.length ? "triggersView.sheet.empty" : "triggersView.sheet.start"))
  )));
}
export {
  ROUTINES_MODULE,
  TRIGGERS_MODULE,
  TriggersPage
};
