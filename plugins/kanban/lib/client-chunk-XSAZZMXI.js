// src/landing-events.ts
import { useEffect, useRef } from "react";
import { sseOn } from "@timon/system";
var LANDING_EVENT = "integration_changed";
var LANDING_COALESCE_MS = 400;
var LANDING_MAX_WAIT_MS = 2e3;
var LANDING_FALLBACK_POLL_MS = 5 * 6e4;
var KINDS = /* @__PURE__ */ new Set(["created", "state", "pull_request", "checks", "landed", "scope"]);
function parseLandingChange(data) {
  let body = data;
  if (typeof data === "string") {
    try {
      body = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (!body || typeof body !== "object") return null;
  const b = body;
  if (typeof b.integrationId !== "string" || typeof b.state !== "string" || !Array.isArray(b.changed)) return null;
  const optional = (v) => typeof v === "string" ? v : null;
  return {
    integrationId: b.integrationId,
    project: optional(b.project),
    seriesId: optional(b.seriesId),
    state: b.state,
    changed: b.changed.filter((c) => typeof c === "string" && KINDS.has(c))
  };
}
function movesTodoLanding(change) {
  return change.changed.some((c) => c !== "checks");
}
function inProject(project) {
  return (change) => project === null || change.project === project;
}
var realTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle),
  now: () => Date.now()
};
function subscribeLandingChanges(onBatch, options = {}) {
  const timers = options.timers ?? realTimers;
  const filter = options.filter ?? (() => true);
  let batch = [];
  let timer = null;
  let firstAt = 0;
  let stopped = false;
  const flush = () => {
    timer = null;
    const out = batch;
    batch = [];
    if (!stopped && out.length > 0) onBatch(out);
  };
  const stop = (options.on ?? sseOn)(LANDING_EVENT, (event) => {
    const change = parseLandingChange(event.data);
    if (!change || !filter(change)) return;
    const now = timers.now();
    if (batch.length === 0) firstAt = now;
    batch.push(change);
    if (timer !== null) timers.clear(timer);
    const wait = Math.max(0, Math.min(LANDING_COALESCE_MS, firstAt + LANDING_MAX_WAIT_MS - now));
    timer = timers.set(flush, wait);
  });
  return () => {
    stopped = true;
    stop();
    if (timer !== null) timers.clear(timer);
    timer = null;
    batch = [];
  };
}
function useLandingChanges(onBatch, filter, key = null) {
  const latest = useRef({ onBatch, filter });
  latest.current = { onBatch, filter };
  useEffect(() => subscribeLandingChanges(
    (changes) => latest.current.onBatch(changes),
    { filter: (change) => latest.current.filter?.(change) ?? true }
  ), [key]);
}
function useLandingFallbackPoll(reload, everyMs = LANDING_FALLBACK_POLL_MS) {
  const latest = useRef(reload);
  latest.current = reload;
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      latest.current();
    }, everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
}

export {
  movesTodoLanding,
  inProject,
  useLandingChanges,
  useLandingFallbackPoll
};
