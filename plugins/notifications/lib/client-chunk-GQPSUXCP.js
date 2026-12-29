import {
  t
} from "/api/ui/plugin-bundles/notifications/client-chunk-HEZLS42P.js";

// src/notification-sounds.ts
var SOUND_EVENTS = ["taskStarted", "taskDone", "taskBlocked", "approval", "missionDone"];
var BUILTIN_SOUNDS = ["chime", "bell", "pop", "ping", "rise", "fall"];
var CUSTOM_SOUND = "custom";
var NOTIFICATION_SOUNDS_SCOPE = "notifications.sounds";
var DEFAULT_NOTIFICATION_SOUND_PREFS = {
  volume: 60,
  events: {
    // Off: a series starts dozens of tasks, the tester asked to be told, not
    // every account (SUG-0075).
    taskStarted: { enabled: false, sound: "pop" },
    taskDone: { enabled: true, sound: "chime" },
    taskBlocked: { enabled: true, sound: "fall" },
    approval: { enabled: true, sound: "rise" },
    missionDone: { enabled: true, sound: "ping" }
  },
  taskStartedToast: false
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSoundEvent(value) {
  return typeof value === "string" && SOUND_EVENTS.includes(value);
}
function isSoundId(value) {
  return typeof value === "string" && BUILTIN_SOUNDS.includes(value);
}
function isSoundChoice(value) {
  return value === CUSTOM_SOUND || isSoundId(value);
}
function clampVolume(value) {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n)) return DEFAULT_NOTIFICATION_SOUND_PREFS.volume;
  return Math.min(100, Math.max(0, Math.round(n)));
}
function readEvent(raw, fallback) {
  if (!isRecord(raw)) return fallback;
  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : fallback.enabled,
    sound: isSoundChoice(raw.sound) ? raw.sound : fallback.sound
  };
}
function readNotificationSoundPrefs(raw) {
  if (!isRecord(raw)) return DEFAULT_NOTIFICATION_SOUND_PREFS;
  const events = isRecord(raw.events) ? raw.events : {};
  return {
    volume: raw.volume === void 0 ? DEFAULT_NOTIFICATION_SOUND_PREFS.volume : clampVolume(raw.volume),
    events: {
      taskStarted: readEvent(events.taskStarted, DEFAULT_NOTIFICATION_SOUND_PREFS.events.taskStarted),
      taskDone: readEvent(events.taskDone, DEFAULT_NOTIFICATION_SOUND_PREFS.events.taskDone),
      taskBlocked: readEvent(events.taskBlocked, DEFAULT_NOTIFICATION_SOUND_PREFS.events.taskBlocked),
      approval: readEvent(events.approval, DEFAULT_NOTIFICATION_SOUND_PREFS.events.approval),
      missionDone: readEvent(events.missionDone, DEFAULT_NOTIFICATION_SOUND_PREFS.events.missionDone)
    },
    taskStartedToast: raw.taskStartedToast === true
  };
}
function writeNotificationSoundPrefs(prefs) {
  const clean = readNotificationSoundPrefs(prefs);
  return { v: 1, volume: clean.volume, events: { ...clean.events }, taskStartedToast: clean.taskStartedToast };
}
function setEventSound(prefs, event, patch) {
  return { ...prefs, events: { ...prefs.events, [event]: { ...prefs.events[event], ...patch } } };
}
function soundTriggerOf(streamEvent, data) {
  if (streamEvent === "event" && !data.includes('"type":"permission_request"')) return null;
  let body;
  try {
    body = JSON.parse(data);
  } catch {
    return null;
  }
  if (!isRecord(body)) return null;
  if (streamEvent === "task_done" || streamEvent === "task_blocked") {
    if (typeof body.taskId !== "string" || !body.taskId) return null;
    return {
      event: streamEvent === "task_done" ? "taskDone" : "taskBlocked",
      key: `${streamEvent}:${body.taskId}`
    };
  }
  if (streamEvent === "task_started") {
    if (typeof body.taskId !== "string" || !body.taskId) return null;
    return {
      event: "taskStarted",
      key: `task_started:${body.taskId}`,
      title: typeof body.title === "string" ? body.title : ""
    };
  }
  if (streamEvent === "mission_turn_done") {
    if (typeof body.missionId !== "string" || !body.missionId || typeof body.at !== "number") return null;
    return { event: "missionDone", key: `mission_turn_done:${body.missionId}:${body.at}` };
  }
  if (streamEvent === "event" && body.type === "permission_request") {
    const id = isRecord(body.payload) ? body.payload.id : void 0;
    if (typeof id !== "string" || !id) return null;
    return { event: "approval", key: `permission:${id}` };
  }
  return null;
}

// src/notification-sound-synth.ts
var RECIPES = {
  // Two rising notes, soft: something finished well.
  chime: { len: 0.75, parts: [
    { freq: 784, at: 0, len: 0.5, gain: 0.32, decay: 7, harmonics: [[1, 1], [2, 0.25]] },
    { freq: 1175, at: 0.14, len: 0.6, gain: 0.3, decay: 6, harmonics: [[1, 1], [2, 0.2]] }
  ] },
  // A struck bell with inharmonic partials.
  bell: { len: 1.1, parts: [
    { freq: 880, at: 0, len: 1.1, gain: 0.35, decay: 4, harmonics: [[1, 1], [2.76, 0.35], [5.4, 0.12]] }
  ] },
  // A short, round blip.
  pop: { len: 0.2, parts: [
    { freq: 660, at: 0, len: 0.18, gain: 0.45, decay: 22, harmonics: [[1, 1], [1.5, 0.3]] }
  ] },
  // One clear, high note.
  ping: { len: 0.5, parts: [
    { freq: 1568, at: 0, len: 0.5, gain: 0.3, decay: 9, harmonics: [[1, 1], [2, 0.15]] }
  ] },
  // Three rising notes: something waits for you.
  rise: { len: 0.7, parts: [
    { freq: 659, at: 0, len: 0.22, gain: 0.3, decay: 10 },
    { freq: 880, at: 0.12, len: 0.22, gain: 0.3, decay: 10 },
    { freq: 1319, at: 0.24, len: 0.45, gain: 0.3, decay: 7, harmonics: [[1, 1], [2, 0.2]] }
  ] },
  // Two falling notes, lower: something stopped.
  fall: { len: 0.7, parts: [
    { freq: 622, at: 0, len: 0.3, gain: 0.34, decay: 8, harmonics: [[1, 1], [2, 0.2]] },
    { freq: 415, at: 0.16, len: 0.5, gain: 0.34, decay: 6, harmonics: [[1, 1], [2, 0.2]] }
  ] }
};
var ATTACK_S = 4e-3;
function renderSound(id, rate) {
  const recipe = RECIPES[id];
  const out = new Float32Array(Math.floor(recipe.len * rate));
  const attack = Math.max(1, Math.floor(ATTACK_S * rate));
  for (const part of recipe.parts) {
    const start2 = Math.floor(part.at * rate);
    const count = Math.floor(part.len * rate);
    const harmonics = part.harmonics ?? [[1, 1]];
    for (let i = 0; i < count && start2 + i < out.length; i += 1) {
      const t2 = i / rate;
      const env = Math.min(1, i / attack) * Math.min(1, (count - i) / attack) * Math.exp(-part.decay * t2);
      let sample = 0;
      for (const [mult, weight] of harmonics) sample += weight * Math.sin(2 * Math.PI * part.freq * mult * t2);
      out[start2 + i] = (out[start2 + i] ?? 0) + part.gain * env * sample;
    }
  }
  for (let i = 0; i < out.length; i += 1) out[i] = Math.max(-1, Math.min(1, out[i] ?? 0));
  return out;
}

// src/notification-sound-player.ts
import { machineLocalStorage } from "@timon/system";
var context = null;
var buffers = /* @__PURE__ */ new Map();
var customBuffers = /* @__PURE__ */ new Map();
var CUSTOM_MAX_SECONDS = 10;
function audioContextCtor() {
  if (typeof window === "undefined") return null;
  const legacy = window.webkitAudioContext;
  return window.AudioContext ?? legacy ?? null;
}
function ensureContext() {
  if (context && context.state !== "closed") return context;
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  try {
    context = new Ctor();
    buffers.clear();
    customBuffers.clear();
  } catch {
    context = null;
  }
  return context;
}
function audioUnlocked() {
  return context?.state === "running";
}
var GESTURES = ["pointerdown", "keydown", "touchend"];
function installAudioUnlock() {
  if (typeof window === "undefined") return () => {
  };
  const onGesture = () => {
    if (context?.state === "running") return;
    const ctx = ensureContext();
    if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {
    });
  };
  for (const name of GESTURES) window.addEventListener(name, onGesture, { capture: true, passive: true });
  return () => {
    for (const name of GESTURES) window.removeEventListener(name, onGesture, { capture: true });
  };
}
function volumeGain(volume) {
  const v = Math.min(100, Math.max(0, volume)) / 100;
  return v * v;
}
var playing = /* @__PURE__ */ new Set();
function stopNotificationSounds() {
  for (const source of playing) {
    try {
      source.stop();
      source.disconnect();
    } catch {
    }
  }
  playing.clear();
}
function startBuffer(ctx, buffer, volume) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volumeGain(volume);
  source.connect(gain).connect(ctx.destination);
  source.start();
  return source;
}
function start(ctx, id, volume) {
  let buffer = buffers.get(id);
  if (!buffer) {
    const samples = renderSound(id, ctx.sampleRate);
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
    buffers.set(id, buffer);
  }
  return startBuffer(ctx, buffer, volume);
}
async function loadCustomSound(event, bytes) {
  const ctx = ensureContext();
  if (!ctx) return { ok: false, reason: "no_audio" };
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(bytes.slice(0));
  } catch {
    return { ok: false, reason: "unsupported" };
  }
  if (!(decoded.duration > 0) || decoded.duration > CUSTOM_MAX_SECONDS) return { ok: false, reason: "too_long" };
  customBuffers.set(event, decoded);
  return { ok: true, seconds: decoded.duration };
}
function forgetCustomSound(event) {
  customBuffers.delete(event);
}
function hasCustomSound(event) {
  return customBuffers.has(event);
}
function startSound(choice, volume, event) {
  if (!context || context.state !== "running") return null;
  try {
    if (choice === CUSTOM_SOUND) {
      const custom = event ? customBuffers.get(event) : void 0;
      if (custom) return startBuffer(context, custom, volume);
      return start(context, event ? DEFAULT_NOTIFICATION_SOUND_PREFS.events[event].sound : "chime", volume);
    }
    return start(context, choice, volume);
  } catch {
    return null;
  }
}
function playSound(choice, volume, event) {
  const source = startSound(choice, volume, event);
  if (!source) return false;
  playing.add(source);
  source.onended = () => {
    playing.delete(source);
  };
  return true;
}
function previewSound(id, volume, event) {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    startSound(id, volume, event);
    return;
  }
  void ctx.resume().then(() => {
    startSound(id, volume, event);
  }).catch(() => {
  });
}
var CLAIM_STORAGE_KEY = "timon.notification-sounds.claims";
var CLAIM_LOCK = "timon.notification-sounds";
var CLAIM_TTL_MS = 12e4;
var SOUND_GAP_MS = 1500;
var HIDDEN_TAB_DELAY_MS = 400;
function readClaims(storage) {
  try {
    const raw = JSON.parse(storage.getItem(CLAIM_STORAGE_KEY) ?? "null");
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      const { keys, last } = raw;
      return {
        keys: typeof keys === "object" && keys !== null ? keys : {},
        last: typeof last === "object" && last !== null ? last : {}
      };
    }
  } catch {
  }
  return { keys: {}, last: {} };
}
function claimInStorage(storage, key, event, now) {
  const claims = readClaims(storage);
  for (const [k, at] of Object.entries(claims.keys)) {
    if (typeof at !== "number" || now - at > CLAIM_TTL_MS) delete claims.keys[k];
  }
  if (claims.keys[key] !== void 0) return false;
  claims.keys[key] = now;
  const last = claims.last[event];
  const spaced = typeof last !== "number" || now - last >= SOUND_GAP_MS;
  if (spaced) claims.last[event] = now;
  try {
    storage.setItem(CLAIM_STORAGE_KEY, JSON.stringify(claims));
  } catch {
    return true;
  }
  return spaced;
}
async function claimSound(key, event, env) {
  const { storage } = env;
  if (!storage) return true;
  const decide = () => claimInStorage(storage, key, event, env.now());
  if (!env.locks) return decide();
  try {
    return await env.locks.request(CLAIM_LOCK, decide);
  } catch {
    return decide();
  }
}
function browserClaimEnv() {
  let storage = null;
  try {
    storage = machineLocalStorage();
  } catch {
    storage = null;
  }
  const locks = typeof navigator !== "undefined" && navigator.locks ? { request: (name, callback) => navigator.locks.request(name, callback) } : null;
  return { storage, locks, now: () => Date.now() };
}

// src/notification-custom-sounds.ts
var CUSTOM_MAX_BYTES = 1024 * 1024;
var CUSTOM_ACCEPT = "audio/*,.mp3,.wav,.ogg,.oga,.opus,.flac,.m4a,.aac,.webm";
var URL_OF = (event) => `/api/ui/notifications/sounds/${event}`;
async function listCustomSounds() {
  try {
    const r = await fetch("/api/ui/notifications/sounds", { cache: "no-store" });
    if (!r.ok) return {};
    const body = await r.json();
    const out = {};
    for (const [event, info] of Object.entries(body.sounds ?? {})) {
      if (isSoundEvent(event)) {
        out[event] = { name: typeof info.name === "string" ? info.name : "", size: Number(info.size) || 0 };
      }
    }
    return out;
  } catch {
    return {};
  }
}
var inflight = /* @__PURE__ */ new Set();
async function restoreCustomSound(event) {
  if (hasCustomSound(event)) return true;
  if (inflight.has(event)) return false;
  inflight.add(event);
  try {
    const r = await fetch(URL_OF(event), { cache: "no-store" });
    if (!r.ok) return false;
    return (await loadCustomSound(event, await r.arrayBuffer())).ok;
  } catch {
    return false;
  } finally {
    inflight.delete(event);
  }
}
async function importCustomSound(event, file) {
  if (file.size > CUSTOM_MAX_BYTES) return { ok: false, reason: "too_large" };
  const bytes = await file.arrayBuffer();
  const decoded = await loadCustomSound(event, bytes);
  if (!decoded.ok) return { ok: false, reason: decoded.reason };
  try {
    const r = await fetch(URL_OF(event), {
      method: "PUT",
      headers: { "content-type": "application/octet-stream", "x-sound-name": encodeURIComponentSafe(file.name) },
      body: bytes
    });
    if (!r.ok) {
      forgetCustomSound(event);
      return { ok: false, reason: r.status === 413 ? "too_large" : r.status === 415 ? "unsupported" : "failed" };
    }
    return { ok: true, name: file.name };
  } catch {
    forgetCustomSound(event);
    return { ok: false, reason: "failed" };
  }
}
async function clearCustomSound(event) {
  forgetCustomSound(event);
  try {
    return (await fetch(URL_OF(event), { method: "DELETE" })).ok;
  } catch {
    return false;
  }
}
function encodeURIComponentSafe(name) {
  return name.replace(/[^\x20-\x7e]/g, "_").slice(0, 80);
}

// src/use-notification-sound-prefs.ts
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
  void loadLayout({ scope: NOTIFICATION_SOUNDS_SCOPE, storage: null }).then((out) => {
    if (reading === startedAt) reading = null;
    if (startedAt !== version) return;
    set(out.ok ? { prefs: readNotificationSoundPrefs(out.raw), known: true, ready: true } : { ...state, known: true });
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
  const prefs = readNotificationSoundPrefs(next);
  version += 1;
  const at = epoch;
  set({ ...state, prefs });
  void saveLayout(writeNotificationSoundPrefs(prefs), {
    scope: NOTIFICATION_SOUNDS_SCOPE,
    storage: null,
    fetchImpl: (input, init) => at === epoch ? fetch(input, init) : Promise.resolve(new Response(null, { status: 409 }))
  }).then((ok) => {
    if (ok || at !== epoch) return;
    toast.error(t("widgets.saveError"), { id: "layout-save" });
    load();
  });
}
function subscribeNotificationSoundPrefs(listener) {
  listeners.add(listener);
  if (!state.ready) load();
  return () => {
    listeners.delete(listener);
  };
}
function currentNotificationSoundPrefs() {
  if (!state.known) return null;
  return state.prefs ?? DEFAULT_NOTIFICATION_SOUND_PREFS;
}
var snapshot = () => state;
var serverSnapshot = () => INITIAL;
function useNotificationSoundPrefs() {
  const current = useSyncExternalStore(subscribeNotificationSoundPrefs, snapshot, serverSnapshot);
  return {
    prefs: current.prefs ?? DEFAULT_NOTIFICATION_SOUND_PREFS,
    known: current.known,
    ready: current.ready,
    setPrefs
  };
}

export {
  SOUND_EVENTS,
  BUILTIN_SOUNDS,
  CUSTOM_SOUND,
  DEFAULT_NOTIFICATION_SOUND_PREFS,
  isSoundChoice,
  clampVolume,
  setEventSound,
  soundTriggerOf,
  CUSTOM_MAX_SECONDS,
  audioUnlocked,
  installAudioUnlock,
  stopNotificationSounds,
  playSound,
  previewSound,
  HIDDEN_TAB_DELAY_MS,
  claimSound,
  browserClaimEnv,
  CUSTOM_MAX_BYTES,
  CUSTOM_ACCEPT,
  listCustomSounds,
  restoreCustomSound,
  importCustomSound,
  clearCustomSound,
  subscribeNotificationSoundPrefs,
  currentNotificationSoundPrefs,
  useNotificationSoundPrefs
};
