import {
  t
} from "/api/ui/plugin-bundles/notifications/client-chunk-HEZLS42P.js";

// src/notification-prefs.ts
var NOTIFICATION_TYPES = ["action_required", "alert", "report"];
var NOTIFICATION_PREFS_SCOPE = "notifications.feed";
var FEED_MAX_MIN = 5;
var FEED_MAX_MAX = 100;
var FEED_FETCH_CAP = 200;
var DEFAULT_NOTIFICATION_PREFS = { types: NOTIFICATION_TYPES, max: 15 };
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNotificationType(value) {
  return typeof value === "string" && NOTIFICATION_TYPES.includes(value);
}
function clampFeedMax(value) {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n)) return DEFAULT_NOTIFICATION_PREFS.max;
  return Math.min(FEED_MAX_MAX, Math.max(FEED_MAX_MIN, Math.round(n)));
}
function readNotificationPrefs(raw) {
  if (!isRecord(raw)) return DEFAULT_NOTIFICATION_PREFS;
  const listed = Array.isArray(raw.types) ? raw.types.filter(isNotificationType) : [];
  const types = listed.length > 0 ? NOTIFICATION_TYPES.filter((type) => listed.includes(type)) : NOTIFICATION_TYPES;
  const max = raw.max === void 0 ? DEFAULT_NOTIFICATION_PREFS.max : clampFeedMax(raw.max);
  return raw.actionOnly === true ? { types, max, actionOnly: true } : { types, max };
}
function writeNotificationPrefs(prefs) {
  const clean = readNotificationPrefs(prefs);
  return { v: 1, types: [...clean.types], max: clean.max, ...clean.actionOnly ? { actionOnly: true } : {} };
}
function visibleNotificationTypes(prefs) {
  return prefs.actionOnly ? ["action_required"] : prefs.types;
}
function toggleActionOnly(prefs) {
  const { actionOnly, ...rest } = prefs;
  return actionOnly ? rest : { ...rest, actionOnly: true };
}
function toggleNotificationType(prefs, type) {
  const on = prefs.types.includes(type);
  if (on && prefs.types.length === 1) return prefs;
  const next = on ? prefs.types.filter((t2) => t2 !== type) : [...prefs.types, type];
  return { ...prefs, types: NOTIFICATION_TYPES.filter((t2) => next.includes(t2)) };
}
function isFeedFiltered(prefs) {
  const visible = visibleNotificationTypes(prefs);
  return NOTIFICATION_TYPES.some((type) => !visible.includes(type));
}
function feedFetchLimit(prefs) {
  return isFeedFiltered(prefs) ? FEED_FETCH_CAP : prefs.max;
}
function applyNotificationPrefs(items, prefs) {
  const visible = visibleNotificationTypes(prefs);
  return items.filter((n) => isNotificationType(n.type) && visible.includes(n.type)).slice(0, prefs.max);
}
function visibleNotificationTotal(totalActive, counts, prefs) {
  if (!isFeedFiltered(prefs) || !counts) return totalActive;
  return visibleNotificationTypes(prefs).reduce((sum, type) => sum + (counts[type] ?? 0), 0);
}

// src/use-notification-prefs.ts
import { useSyncExternalStore } from "react";
import { loadLayout, onAccountAnnounced, saveLayout, toast } from "@timon/system";
var INITIAL = { prefs: null, known: false, ready: false };
var state = INITIAL;
var version = 0;
var epoch = 0;
var reading = null;
var owner;
var listeners = /* @__PURE__ */ new Set();
function set(next) {
  state = next;
  for (const listener of listeners) listener();
}
function load() {
  if (reading === version) return;
  const startedAt = version;
  reading = startedAt;
  void loadLayout({ scope: NOTIFICATION_PREFS_SCOPE, storage: null }).then((out) => {
    if (reading === startedAt) reading = null;
    if (startedAt !== version) return;
    set(out.ok ? { prefs: readNotificationPrefs(out.raw), known: true, ready: true } : { ...state, known: true });
  });
}
function reset() {
  version += 1;
  epoch += 1;
  reading = null;
  set(INITIAL);
  if (listeners.size > 0) load();
}
onAccountAnnounced((next) => {
  if (owner !== void 0 && owner !== next) reset();
  owner = next;
});
function setPrefs(next) {
  if (!state.ready) return;
  const prefs = readNotificationPrefs(next);
  version += 1;
  const at = epoch;
  set({ ...state, prefs });
  void saveLayout(writeNotificationPrefs(prefs), {
    scope: NOTIFICATION_PREFS_SCOPE,
    storage: null,
    fetchImpl: (input, init) => at === epoch ? fetch(input, init) : Promise.resolve(new Response(null, { status: 409 }))
  }).then((ok) => {
    if (ok || at !== epoch) return;
    toast.error(t("widgets.saveError"), { id: "layout-save" });
    load();
  });
}
function subscribe(listener) {
  listeners.add(listener);
  if (!state.ready) load();
  return () => {
    listeners.delete(listener);
  };
}
var snapshot = () => state;
var serverSnapshot = () => INITIAL;
function useNotificationPrefs() {
  const current = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { prefs: current.prefs ?? DEFAULT_NOTIFICATION_PREFS, known: current.known, ready: current.ready, setPrefs };
}

export {
  NOTIFICATION_TYPES,
  FEED_MAX_MIN,
  FEED_MAX_MAX,
  clampFeedMax,
  visibleNotificationTypes,
  toggleActionOnly,
  toggleNotificationType,
  isFeedFiltered,
  feedFetchLimit,
  applyNotificationPrefs,
  visibleNotificationTotal,
  useNotificationPrefs
};
