// src/client.tsx
import { createElement, Suspense, lazy } from "react";
import { installPackageStyles, reportUsage, scopedToPackage, usageSurface } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-telemetry]) .fixed, :where([data-timon-in-telemetry]).fixed {\nposition: fixed\n}\n:where([data-timon-in-telemetry]) .ml-auto, :where([data-timon-in-telemetry]).ml-auto {\nmargin-left: auto\n}\n:where([data-timon-in-telemetry]) .\\!block, :where([data-timon-in-telemetry]).\\!block {\ndisplay: block !important\n}\n:where([data-timon-in-telemetry]) .block, :where([data-timon-in-telemetry]).block {\ndisplay: block\n}\n:where([data-timon-in-telemetry]) .table, :where([data-timon-in-telemetry]).table {\ndisplay: table\n}\n:where([data-timon-in-telemetry]) .size-3, :where([data-timon-in-telemetry]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-telemetry]) .h-8, :where([data-timon-in-telemetry]).h-8 {\nheight: 2rem\n}\n:where([data-timon-in-telemetry]) .max-w-2xl, :where([data-timon-in-telemetry]).max-w-2xl {\nmax-width: 42rem\n}\n:where([data-timon-in-telemetry]) :is(.space-y-1 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telemetry]):is(.space-y-1 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telemetry]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telemetry]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telemetry]) :is(.space-y-3 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telemetry]):is(.space-y-3 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.75rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.75rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telemetry]) .text-\\[12px\\], :where([data-timon-in-telemetry]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-telemetry]) .text-\\[13px\\], :where([data-timon-in-telemetry]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-telemetry]) .font-medium, :where([data-timon-in-telemetry]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-telemetry]) .leading-snug, :where([data-timon-in-telemetry]).leading-snug {\nline-height: 1.375\n}\n:where([data-timon-in-telemetry]) .text-destructive, :where([data-timon-in-telemetry]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-telemetry]) .text-muted-foreground, :where([data-timon-in-telemetry]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-telemetry]) .outline, :where([data-timon-in-telemetry]).outline {\noutline-style: solid\n}\n:where([data-timon-in-telemetry]) .filter, :where([data-timon-in-telemetry]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-telemetry]) .running, :where([data-timon-in-telemetry]).running {\nanimation-play-state: running\n}";

// src/reporter.ts
var SIGNED_OUT = /^\/(?:login|invite|confirm-email|verify-email)(?:\/|$)/;
var PAGE_POLL_MS = 1e3;
var UI_ERROR_GAP_MS = 6e4;
function startUsageReporting(host, surface, report) {
  let last = null;
  const look = () => {
    const path = host.location.pathname;
    if (path === last) return;
    last = path;
    if (!SIGNED_OUT.test(path)) report({ name: "page_viewed", surface, path });
  };
  const first = host.location.pathname;
  if (!SIGNED_OUT.test(first)) {
    const loadMs = host.loadMs?.();
    report({
      name: "app_opened",
      surface,
      setupCompleted: !/^\/setup(?:\/|$)/.test(first),
      ...typeof loadMs === "number" && loadMs >= 0 ? { loadMs: Math.round(loadMs) } : {}
    });
  }
  look();
  const timer = host.setInterval(look, PAGE_POLL_MS);
  timer?.unref?.();
  host.addEventListener("popstate", look);
  const lastError = /* @__PURE__ */ new Map();
  const stopErrors = host.onError?.(() => {
    const path = host.location.pathname;
    const section = path.split("/")[1] ?? "";
    const now = host.now?.() ?? Date.now();
    if (now - (lastError.get(section) ?? -Infinity) < UI_ERROR_GAP_MS) return;
    lastError.set(section, now);
    report({ name: "ui_error", surface, path });
  });
  return () => {
    host.clearInterval(timer);
    host.removeEventListener("popstate", look);
    stopErrors?.();
  };
}
function windowReporterHost(win) {
  return {
    location: win.location,
    setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
    clearInterval: (handle) => globalThis.clearInterval(handle),
    addEventListener: (type, fn) => win.addEventListener(type, fn),
    removeEventListener: (type, fn) => win.removeEventListener(type, fn),
    now: () => Date.now(),
    loadMs: () => {
      const nav = win.performance?.getEntriesByType?.("navigation")[0];
      return nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : void 0;
    },
    onError: (fn) => {
      win.addEventListener("error", fn);
      win.addEventListener("unhandledrejection", fn);
      return () => {
        win.removeEventListener("error", fn);
        win.removeEventListener("unhandledrejection", fn);
      };
    }
  };
}

// src/client.tsx
var PLUGIN = "telemetry";
var Row = lazy(() => import("/api/ui/plugin-bundles/telemetry/client-settings-RJ7WJCYV.js").then((m) => ({ default: m.TelemetrySettings })));
function Settings() {
  return /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(Row, null));
}
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.slots.register({ slot: "settings.section" }, scopedToPackage(PLUGIN, Settings));
  if (typeof window !== "undefined") ctx.effect(() => startUsageReporting(windowReporterHost(window), usageSurface(), reportUsage));
}
export {
  apply
};
