import {
  isEventKind,
  t
} from "/api/ui/plugin-bundles/routines/client-chunk-C2QQRYXR.js";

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
    for (let value = from; value <= to; value += step) out.add(value);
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

export {
  nextRuns,
  SCHEDULE_MODES,
  draftFromCron,
  cronFromDraft,
  switchMode,
  dayName,
  scheduleText,
  eventLabel,
  whenText,
  actionText,
  actionDetail,
  thenText,
  attentionText,
  attentionTag
};
