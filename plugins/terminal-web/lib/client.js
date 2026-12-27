import {
  queueTerminalInsert
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-X4U6Z6TZ.js";
import {
  SquareTerminal,
  TERMINAL_ISLAND_KEY,
  TERMINAL_ISLAND_TYPE,
  createTerminalSession,
  killTerminalOfTab,
  newTerminalTab,
  parseTerminalIslandParams,
  t,
  typedAtPrompt
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-XRYYXGNV.js";

// src/client.tsx
import { Suspense, createElement, lazy } from "react";
import {
  ISLAND_ICON_TERMINAL,
  TERMINAL_SHOWN_EVENT,
  fetchTerminalStatus,
  installPackageStyles,
  onTerminalOpen,
  registerProductPage,
  scopedToPackage,
  settingsPath,
  toast
} from "@timon/system";
import { openInIsland } from "@timon/ui";

// timon:styles
var styles_default = ":where([data-timon-in-terminal-web]) .pointer-events-none, :where([data-timon-in-terminal-web]).pointer-events-none {\npointer-events: none\n}\n:where([data-timon-in-terminal-web]) .pointer-events-auto, :where([data-timon-in-terminal-web]).pointer-events-auto {\npointer-events: auto\n}\n:where([data-timon-in-terminal-web]) .visible, :where([data-timon-in-terminal-web]).visible {\nvisibility: visible\n}\n:where([data-timon-in-terminal-web]) .invisible, :where([data-timon-in-terminal-web]).invisible {\nvisibility: hidden\n}\n:where([data-timon-in-terminal-web]) .fixed, :where([data-timon-in-terminal-web]).fixed {\nposition: fixed\n}\n:where([data-timon-in-terminal-web]) .absolute, :where([data-timon-in-terminal-web]).absolute {\nposition: absolute\n}\n:where([data-timon-in-terminal-web]) .relative, :where([data-timon-in-terminal-web]).relative {\nposition: relative\n}\n:where([data-timon-in-terminal-web]) .sticky, :where([data-timon-in-terminal-web]).sticky {\nposition: sticky\n}\n:where([data-timon-in-terminal-web]) .inset-0, :where([data-timon-in-terminal-web]).inset-0 {\ninset: 0px\n}\n:where([data-timon-in-terminal-web]) .right-2, :where([data-timon-in-terminal-web]).right-2 {\nright: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .top-2, :where([data-timon-in-terminal-web]).top-2 {\ntop: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .flex, :where([data-timon-in-terminal-web]).flex {\ndisplay: flex\n}\n:where([data-timon-in-terminal-web]) .grid, :where([data-timon-in-terminal-web]).grid {\ndisplay: grid\n}\n:where([data-timon-in-terminal-web]) .hidden, :where([data-timon-in-terminal-web]).hidden {\ndisplay: none\n}\n:where([data-timon-in-terminal-web]) .size-3, :where([data-timon-in-terminal-web]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-terminal-web]) .size-3\\.5, :where([data-timon-in-terminal-web]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-terminal-web]) .size-4, :where([data-timon-in-terminal-web]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-terminal-web]) .size-6, :where([data-timon-in-terminal-web]).size-6 {\nwidth: 1.5rem;\nheight: 1.5rem\n}\n:where([data-timon-in-terminal-web]) .h-full, :where([data-timon-in-terminal-web]).h-full {\nheight: 100%\n}\n:where([data-timon-in-terminal-web]) .min-h-0, :where([data-timon-in-terminal-web]).min-h-0 {\nmin-height: 0px\n}\n:where([data-timon-in-terminal-web]) .min-w-0, :where([data-timon-in-terminal-web]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-terminal-web]) .min-w-9, :where([data-timon-in-terminal-web]).min-w-9 {\nmin-width: 2.25rem\n}\n:where([data-timon-in-terminal-web]) .max-w-40, :where([data-timon-in-terminal-web]).max-w-40 {\nmax-width: 10rem\n}\n:where([data-timon-in-terminal-web]) .max-w-sm, :where([data-timon-in-terminal-web]).max-w-sm {\nmax-width: 24rem\n}\n:where([data-timon-in-terminal-web]) .flex-1, :where([data-timon-in-terminal-web]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-terminal-web]) .shrink, :where([data-timon-in-terminal-web]).shrink {\nflex-shrink: 1\n}\n:where([data-timon-in-terminal-web]) .shrink-0, :where([data-timon-in-terminal-web]).shrink-0 {\nflex-shrink: 0\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-terminal-web]) .animate-spin, :where([data-timon-in-terminal-web]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-terminal-web]) .resize, :where([data-timon-in-terminal-web]).resize {\nresize: both\n}\n:where([data-timon-in-terminal-web]) .flex-col, :where([data-timon-in-terminal-web]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-terminal-web]) .items-center, :where([data-timon-in-terminal-web]).items-center {\nalign-items: center\n}\n:where([data-timon-in-terminal-web]) .justify-center, :where([data-timon-in-terminal-web]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-terminal-web]) .justify-between, :where([data-timon-in-terminal-web]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-terminal-web]) .gap-1, :where([data-timon-in-terminal-web]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-terminal-web]) .gap-1\\.5, :where([data-timon-in-terminal-web]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-terminal-web]) .gap-2, :where([data-timon-in-terminal-web]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .gap-3, :where([data-timon-in-terminal-web]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-terminal-web]) .overflow-hidden, :where([data-timon-in-terminal-web]).overflow-hidden {\noverflow: hidden\n}\n:where([data-timon-in-terminal-web]) .overflow-x-auto, :where([data-timon-in-terminal-web]).overflow-x-auto {\noverflow-x: auto\n}\n:where([data-timon-in-terminal-web]) .truncate, :where([data-timon-in-terminal-web]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-terminal-web]) .rounded, :where([data-timon-in-terminal-web]).rounded {\nborder-radius: calc(var(--radius) * 0.4)\n}\n:where([data-timon-in-terminal-web]) .rounded-full, :where([data-timon-in-terminal-web]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-terminal-web]) .rounded-md, :where([data-timon-in-terminal-web]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-terminal-web]) .rounded-xl, :where([data-timon-in-terminal-web]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-terminal-web]) .bg-card, :where([data-timon-in-terminal-web]).bg-card {\nbackground-color: hsl(var(--card))\n}\n:where([data-timon-in-terminal-web]) .bg-muted, :where([data-timon-in-terminal-web]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-terminal-web]) .bg-muted\\/40, :where([data-timon-in-terminal-web]).bg-muted\\/40 {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-terminal-web]) .bg-muted\\/90, :where([data-timon-in-terminal-web]).bg-muted\\/90 {\nbackground-color: hsl(var(--muted) / 0.9)\n}\n:where([data-timon-in-terminal-web]) .bg-primary, :where([data-timon-in-terminal-web]).bg-primary {\nbackground-color: hsl(var(--primary))\n}\n:where([data-timon-in-terminal-web]) .p-0\\.5, :where([data-timon-in-terminal-web]).p-0\\.5 {\npadding: 0.125rem\n}\n:where([data-timon-in-terminal-web]) .p-1, :where([data-timon-in-terminal-web]).p-1 {\npadding: 0.25rem\n}\n:where([data-timon-in-terminal-web]) .p-2, :where([data-timon-in-terminal-web]).p-2 {\npadding: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .p-6, :where([data-timon-in-terminal-web]).p-6 {\npadding: 1.5rem\n}\n:where([data-timon-in-terminal-web]) .px-1\\.5, :where([data-timon-in-terminal-web]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-terminal-web]) .px-2, :where([data-timon-in-terminal-web]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .px-2\\.5, :where([data-timon-in-terminal-web]).px-2\\.5 {\npadding-left: 0.625rem;\npadding-right: 0.625rem\n}\n:where([data-timon-in-terminal-web]) .px-3, :where([data-timon-in-terminal-web]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-terminal-web]) .py-1, :where([data-timon-in-terminal-web]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-terminal-web]) .py-1\\.5, :where([data-timon-in-terminal-web]).py-1\\.5 {\npadding-top: 0.375rem;\npadding-bottom: 0.375rem\n}\n:where([data-timon-in-terminal-web]) .py-2, :where([data-timon-in-terminal-web]).py-2 {\npadding-top: 0.5rem;\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .pl-2, :where([data-timon-in-terminal-web]).pl-2 {\npadding-left: 0.5rem\n}\n:where([data-timon-in-terminal-web]) .pr-1, :where([data-timon-in-terminal-web]).pr-1 {\npadding-right: 0.25rem\n}\n:where([data-timon-in-terminal-web]) .text-center, :where([data-timon-in-terminal-web]).text-center {\ntext-align: center\n}\n:where([data-timon-in-terminal-web]) .text-base, :where([data-timon-in-terminal-web]).text-base {\nfont-size: 1rem;\nline-height: 1.5rem\n}\n:where([data-timon-in-terminal-web]) .text-sm, :where([data-timon-in-terminal-web]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-terminal-web]) .text-xs, :where([data-timon-in-terminal-web]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-terminal-web]) .font-medium, :where([data-timon-in-terminal-web]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-terminal-web]) .font-semibold, :where([data-timon-in-terminal-web]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-terminal-web]) .tabular-nums, :where([data-timon-in-terminal-web]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-terminal-web]) .text-foreground, :where([data-timon-in-terminal-web]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-terminal-web]) .text-muted-foreground, :where([data-timon-in-terminal-web]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-terminal-web]) .text-primary, :where([data-timon-in-terminal-web]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-terminal-web]) .text-primary-foreground, :where([data-timon-in-terminal-web]).text-primary-foreground {\ncolor: hsl(var(--primary-foreground))\n}\n:where([data-timon-in-terminal-web]) .opacity-60, :where([data-timon-in-terminal-web]).opacity-60 {\nopacity: 0.6\n}\n:where([data-timon-in-terminal-web]) .shadow-sm, :where([data-timon-in-terminal-web]).shadow-sm {\n--tw-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);\n--tw-shadow-colored: 0 1px 2px 0 var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-terminal-web]) .ring-1, :where([data-timon-in-terminal-web]).ring-1 {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-terminal-web]) .ring-border, :where([data-timon-in-terminal-web]).ring-border {\n--tw-ring-color: hsl(var(--border))\n}\n:where([data-timon-in-terminal-web]) .blur, :where([data-timon-in-terminal-web]).blur {\n--tw-blur: blur(8px);\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-terminal-web]) .filter, :where([data-timon-in-terminal-web]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-terminal-web]) .transition-colors, :where([data-timon-in-terminal-web]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-terminal-web]) .hover\\:bg-muted:hover, :where([data-timon-in-terminal-web]).hover\\:bg-muted:hover {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-terminal-web]) .hover\\:bg-muted\\/70:hover, :where([data-timon-in-terminal-web]).hover\\:bg-muted\\/70:hover {\nbackground-color: hsl(var(--muted) / 0.7)\n}\n:where([data-timon-in-terminal-web]) .hover\\:text-foreground:hover, :where([data-timon-in-terminal-web]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-terminal-web]) .hover\\:opacity-100:hover, :where([data-timon-in-terminal-web]).hover\\:opacity-100:hover {\nopacity: 1\n}\n:where([data-timon-in-terminal-web]) .active\\:bg-primary\\/30:active, :where([data-timon-in-terminal-web]).active\\:bg-primary\\/30:active {\nbackground-color: hsl(var(--primary) / 0.3)\n}\n:where([data-timon-in-terminal-web]) .active\\:bg-primary\\/80:active, :where([data-timon-in-terminal-web]).active\\:bg-primary\\/80:active {\nbackground-color: hsl(var(--primary) / 0.8)\n}\n:where([data-timon-in-terminal-web]) .disabled\\:opacity-50:disabled, :where([data-timon-in-terminal-web]).disabled\\:opacity-50:disabled {\nopacity: 0.5\n}\n@media (min-width: 768px) {\n:is([data-timon-in-terminal-web]) .md\\:flex, :is([data-timon-in-terminal-web]).md\\:flex {\ndisplay: flex\n}\n:is([data-timon-in-terminal-web]) .md\\:p-4, :is([data-timon-in-terminal-web]).md\\:p-4 {\npadding: 1rem\n}\n}";

// src/open.ts
import { scopeKey } from "@timon/system";
var TERMINAL_ISLAND_CONTENT = "@timon/terminal-web:session";
function pickSession(sessions, scope, request) {
  const mine = sessions.filter((s) => (s.scope ?? null) === scope && !s.exited);
  if (request.sessionId) {
    const asked = mine.find((s) => s.id === request.sessionId);
    if (asked) return { kind: "use", session: asked };
  }
  if (request.cwd) return { kind: "create", cwd: request.cwd };
  const latest = mine.at(-1);
  return latest ? { kind: "use", session: latest } : { kind: "create" };
}
async function openTerminalSession(scope, request, deps) {
  const status = await deps.status();
  if (!status.enabled) return { kind: "unavailable", reason: status.reason };
  const key = scopeKey(scope);
  const pick = pickSession(status.sessions, key, request);
  const session = pick.kind === "use" ? pick.session : await deps.create({ ...pick.cwd ? { cwd: pick.cwd } : {}, scope });
  if (request.insert) deps.insert(session.id, typedAtPrompt(session.shell, request.insert));
  const shown = deps.show({ type: TERMINAL_ISLAND_CONTENT, params: { scope: key, sessionId: session.id } });
  return shown ? { kind: "opened", sessionId: session.id } : { kind: "refused", sessionId: session.id };
}

// src/client.tsx
var PLUGIN = "terminal-web";
function onDemand(load) {
  const Screen = lazy(load);
  return scopedToPackage(PLUGIN, () => /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(Screen, null)));
}
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  registerProductPage(ctx, {
    route: "/terminal",
    Component: onDemand(() => import("/api/ui/plugin-bundles/terminal-web/client-page-LNEWLQ3Y.js")),
    nav: { label: () => t("nav.terminal"), icon: SquareTerminal, order: 230, zone: "nav.terminal" }
  });
  ctx.slots.register({
    slot: "island.content",
    key: TERMINAL_ISLAND_KEY,
    island: {
      typeId: TERMINAL_ISLAND_TYPE,
      title: t("terminal.title"),
      icon: ISLAND_ICON_TERMINAL,
      parseParams: parseTerminalIslandParams,
      params: {
        sessionId: { type: "string", maxLength: 128, description: "Id of a live terminal session of the user, such as one already open in their workspace (islands_get). Omit it with `fresh`." },
        scope: { type: "string", nullable: true, maxLength: 210, description: "Scope key the session is filed under: `project:<slug>` or `agent:<name>`." },
        fresh: { type: "boolean", description: "Start a new shell when the user applies the layout, instead of showing an open session (then omit `sessionId`)." }
      },
      volatileParams: ["sessionId", "fresh"],
      // One view per session: a pty has one size, two views would fight over it.
      singletonBy: "sessionId",
      minWidth: 320,
      // The scope's shells share one island: a new one lands beside the others.
      groupBy: "scope",
      newTab: newTerminalTab,
      onClose: killTerminalOfTab
    }
  }, onDemand(() => import("/api/ui/plugin-bundles/terminal-web/client-island-PG5NOGS5.js")));
  ctx.effect(() => onTerminalOpen((scope, request) => openTerminalSession(scope, request, {
    status: () => fetchTerminalStatus(),
    create: (input) => createTerminalSession(input),
    show: (content) => openInIsland(content, { edge: "float" }),
    insert: queueTerminalInsert
  }).then((outcome) => {
    if (outcome.kind === "opened") window.dispatchEvent(new Event(TERMINAL_SHOWN_EVENT));
    else if (outcome.kind === "unavailable") toast.error(t(`terminal.unavailable.${outcome.reason}`, { settingsPath: settingsPath("interface", "terminal") }));
  }).catch((err) => {
    toast.error(t("terminal.errors.create", { error: err.message }));
  })));
}
export {
  apply
};
