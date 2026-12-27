// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-docker-supervision]) .visible, :where([data-timon-in-docker-supervision]).visible {\nvisibility: visible\n}\n:where([data-timon-in-docker-supervision]) .mb-2, :where([data-timon-in-docker-supervision]).mb-2 {\nmargin-bottom: 0.5rem\n}\n:where([data-timon-in-docker-supervision]) .mt-2, :where([data-timon-in-docker-supervision]).mt-2 {\nmargin-top: 0.5rem\n}\n:where([data-timon-in-docker-supervision]) .mt-3, :where([data-timon-in-docker-supervision]).mt-3 {\nmargin-top: 0.75rem\n}\n:where([data-timon-in-docker-supervision]) .block, :where([data-timon-in-docker-supervision]).block {\ndisplay: block\n}\n:where([data-timon-in-docker-supervision]) .flex, :where([data-timon-in-docker-supervision]).flex {\ndisplay: flex\n}\n:where([data-timon-in-docker-supervision]) .inline-flex, :where([data-timon-in-docker-supervision]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-docker-supervision]) .grid, :where([data-timon-in-docker-supervision]).grid {\ndisplay: grid\n}\n:where([data-timon-in-docker-supervision]) .size-1\\.5, :where([data-timon-in-docker-supervision]).size-1\\.5 {\nwidth: 0.375rem;\nheight: 0.375rem\n}\n:where([data-timon-in-docker-supervision]) .size-2\\.5, :where([data-timon-in-docker-supervision]).size-2\\.5 {\nwidth: 0.625rem;\nheight: 0.625rem\n}\n:where([data-timon-in-docker-supervision]) .size-3, :where([data-timon-in-docker-supervision]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-docker-supervision]) .size-\\[18px\\], :where([data-timon-in-docker-supervision]).size-\\[18px\\] {\nwidth: 18px;\nheight: 18px\n}\n:where([data-timon-in-docker-supervision]) .h-7, :where([data-timon-in-docker-supervision]).h-7 {\nheight: 1.75rem\n}\n:where([data-timon-in-docker-supervision]) .w-7, :where([data-timon-in-docker-supervision]).w-7 {\nwidth: 1.75rem\n}\n:where([data-timon-in-docker-supervision]) .min-w-0, :where([data-timon-in-docker-supervision]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-docker-supervision]) .flex-1, :where([data-timon-in-docker-supervision]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-docker-supervision]) .shrink-0, :where([data-timon-in-docker-supervision]).shrink-0 {\nflex-shrink: 0\n}\n@keyframes pulse {\n50% {\nopacity: .5\n}\n}\n:where([data-timon-in-docker-supervision]) .animate-pulse, :where([data-timon-in-docker-supervision]).animate-pulse {\nanimation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-docker-supervision]) .animate-spin, :where([data-timon-in-docker-supervision]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-docker-supervision]) .grid-cols-\\[68px_1fr\\], :where([data-timon-in-docker-supervision]).grid-cols-\\[68px_1fr\\] {\ngrid-template-columns: 68px 1fr\n}\n:where([data-timon-in-docker-supervision]) .flex-col, :where([data-timon-in-docker-supervision]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-docker-supervision]) .items-center, :where([data-timon-in-docker-supervision]).items-center {\nalign-items: center\n}\n:where([data-timon-in-docker-supervision]) .justify-end, :where([data-timon-in-docker-supervision]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-docker-supervision]) .justify-center, :where([data-timon-in-docker-supervision]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-docker-supervision]) .gap-1, :where([data-timon-in-docker-supervision]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-docker-supervision]) .gap-1\\.5, :where([data-timon-in-docker-supervision]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-docker-supervision]) .gap-2, :where([data-timon-in-docker-supervision]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-docker-supervision]) .gap-y-1\\.5, :where([data-timon-in-docker-supervision]).gap-y-1\\.5 {\nrow-gap: 0.375rem\n}\n:where([data-timon-in-docker-supervision]) .truncate, :where([data-timon-in-docker-supervision]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-docker-supervision]) .break-words, :where([data-timon-in-docker-supervision]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-docker-supervision]) .rounded, :where([data-timon-in-docker-supervision]).rounded {\nborder-radius: calc(var(--radius) * 0.4)\n}\n:where([data-timon-in-docker-supervision]) .rounded-full, :where([data-timon-in-docker-supervision]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-docker-supervision]) .border, :where([data-timon-in-docker-supervision]).border {\nborder-width: 1px\n}\n:where([data-timon-in-docker-supervision]) .border-transparent, :where([data-timon-in-docker-supervision]).border-transparent {\nborder-color: transparent\n}\n:where([data-timon-in-docker-supervision]) .bg-emerald-400, :where([data-timon-in-docker-supervision]).bg-emerald-400 {\n--tw-bg-opacity: 1;\nbackground-color: rgb(52 211 153 / var(--tw-bg-opacity, 1))\n}\n:where([data-timon-in-docker-supervision]) .bg-muted-foreground\\/40, :where([data-timon-in-docker-supervision]).bg-muted-foreground\\/40 {\nbackground-color: hsl(var(--muted-foreground) / 0.4)\n}\n:where([data-timon-in-docker-supervision]) .bg-red-400, :where([data-timon-in-docker-supervision]).bg-red-400 {\n--tw-bg-opacity: 1;\nbackground-color: rgb(248 113 113 / var(--tw-bg-opacity, 1))\n}\n:where([data-timon-in-docker-supervision]) .bg-warning, :where([data-timon-in-docker-supervision]).bg-warning {\nbackground-color: hsl(var(--warning))\n}\n:where([data-timon-in-docker-supervision]) .p-3, :where([data-timon-in-docker-supervision]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-docker-supervision]) .px-0, :where([data-timon-in-docker-supervision]).px-0 {\npadding-left: 0px;\npadding-right: 0px\n}\n:where([data-timon-in-docker-supervision]) .text-\\[10px\\], :where([data-timon-in-docker-supervision]).text-\\[10px\\] {\nfont-size: 10px\n}\n:where([data-timon-in-docker-supervision]) .text-\\[11\\.5px\\], :where([data-timon-in-docker-supervision]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-docker-supervision]) .text-\\[11px\\], :where([data-timon-in-docker-supervision]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-docker-supervision]) .text-\\[12px\\], :where([data-timon-in-docker-supervision]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-docker-supervision]) .tabular-nums, :where([data-timon-in-docker-supervision]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-docker-supervision]) .text-muted-foreground, :where([data-timon-in-docker-supervision]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-docker-supervision]) .text-muted-foreground\\/50, :where([data-timon-in-docker-supervision]).text-muted-foreground\\/50 {\ncolor: hsl(var(--muted-foreground) / 0.5)\n}\n:where([data-timon-in-docker-supervision]) .text-muted-foreground\\/60, :where([data-timon-in-docker-supervision]).text-muted-foreground\\/60 {\ncolor: hsl(var(--muted-foreground) / 0.6)\n}\n:where([data-timon-in-docker-supervision]) .text-muted-foreground\\/70, :where([data-timon-in-docker-supervision]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-docker-supervision]) .text-primary, :where([data-timon-in-docker-supervision]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-docker-supervision]) .text-red-400, :where([data-timon-in-docker-supervision]).text-red-400 {\n--tw-text-opacity: 1;\ncolor: rgb(248 113 113 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-docker-supervision]) .outline, :where([data-timon-in-docker-supervision]).outline {\noutline-style: solid\n}\n:where([data-timon-in-docker-supervision]) .filter, :where([data-timon-in-docker-supervision]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-docker-supervision]) .transition-colors, :where([data-timon-in-docker-supervision]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-docker-supervision]) .running, :where([data-timon-in-docker-supervision]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-docker-supervision]) .paused, :where([data-timon-in-docker-supervision]).paused {\nanimation-play-state: paused\n}\n:where([data-timon-in-docker-supervision]) .hover\\:border-border:hover, :where([data-timon-in-docker-supervision]).hover\\:border-border:hover {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-docker-supervision]) .hover\\:text-foreground:hover, :where([data-timon-in-docker-supervision]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-docker-supervision]) .hover\\:underline:hover, :where([data-timon-in-docker-supervision]).hover\\:underline:hover {\ntext-decoration-line: underline\n}\n:where([data-timon-in-docker-supervision]) .disabled\\:opacity-30:disabled, :where([data-timon-in-docker-supervision]).disabled\\:opacity-30:disabled {\nopacity: 0.3\n}";

// src/line.tsx
import { createElement as createElement4, useEffect, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/external-link.js
var ExternalLink = createLucideIcon("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/hammer.js
var Hammer = createLucideIcon("Hammer", [
  ["path", { d: "m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9", key: "eefl8a" }],
  ["path", { d: "m18 15 4-4", key: "16gjal" }],
  [
    "path",
    {
      d: "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5",
      key: "b7pghm"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/play.js
var Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rotate-cw.js
var RotateCw = createLucideIcon("RotateCw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "1p45f6" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square.js
var Square = createLucideIcon("Square", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]
]);

// src/line.tsx
import { ProjectSignalAction, ProjectSignalLine, useProjectSignal } from "@timon/ui";
import { toast } from "@timon/system";

// src/docker-icon.tsx
import { createElement as createElement3 } from "react";
function DockerIcon({ className }) {
  return /* @__PURE__ */ createElement3("svg", { viewBox: "0 0 24 24", fill: "currentColor", className, "aria-hidden": true }, /* @__PURE__ */ createElement3("path", { d: "M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z" }));
}

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  panel: {
    unreachable: "Docker-Daemon nicht erreichbar — der Zustand der Container kann nicht gelesen werden.",
    stack: "Stack",
    state: "Zustand",
    upCount: "{up}/{total} laufen",
    url: "URL",
    building: "Build…",
    rebuildContainer: "{name} neu bauen",
    rebuildFailed: "Neu bauen: {error}",
    restartContainer: "{name} neu starten",
    startContainer: "{name} starten",
    start: "Starten",
    starting: "Wird gestartet…",
    stop: "Stoppen",
    stopping: "Wird gestoppt…",
    restart: "Neu starten",
    rebuilding: "Neu bauen…",
    rebuildStack: "Neu bauen (docker compose up -d --build, ganzer Stack)"
  },
  widget: {
    title: "Docker-Container",
    description: "Ob der Stack des Projekts läuft, unter welcher lokalen URL und welcher Dienst ausgefallen ist; starten, neu starten oder stoppen."
  },
  signal: {
    daemonUnreachable: "Daemon nicht erreichbar",
    containerCount: "{count} Container",
    dockerRunning: "{host} · läuft",
    dockerPartial: "{up}/{total} laufen",
    dockerStopped: "gestoppt · {count} Container",
    startProjectContainers: "Container des Projekts starten",
    restartContainers: "Container neu starten",
    stopContainers: "Container stoppen",
    openUrl: "{url} öffnen",
    problem: {
      dockerStopped: "{count, plural, one {# Container gestoppt} other {# Container gestoppt}}"
    },
    startAll: "Alle starten ({count})",
    dockerProjects: "{count, plural, one {Projekt mit gestoppten Containern} other {Projekte mit gestoppten Containern}}",
    containers: "Container"
  }
};

// locales/en.json
var en_default = {
  panel: {
    unreachable: "Docker daemon unreachable — the containers' state cannot be read.",
    stack: "stack",
    state: "state",
    upCount: "{up}/{total} running",
    url: "url",
    building: "build…",
    rebuildContainer: "Rebuild {name}",
    rebuildFailed: "Rebuild: {error}",
    restartContainer: "Restart {name}",
    startContainer: "Start {name}",
    start: "Start",
    starting: "Starting…",
    stop: "Stop",
    stopping: "Stopping…",
    restart: "Restart",
    rebuilding: "Rebuild…",
    rebuildStack: "Rebuild (docker compose up -d --build, whole stack)"
  },
  widget: {
    title: "Docker containers",
    description: "Whether the project's stack is running, on which local URL, and which service is down; start, restart or stop it."
  },
  signal: {
    daemonUnreachable: "daemon unreachable",
    containerCount: "{count, plural, one {# container} other {# containers}}",
    dockerRunning: "{host} · running",
    dockerPartial: "{up}/{total} running",
    dockerStopped: "stopped · {count, plural, one {# container} other {# containers}}",
    startProjectContainers: "Start the project's containers",
    restartContainers: "Restart the containers",
    stopContainers: "Stop the containers",
    openUrl: "Open {url}",
    problem: {
      dockerStopped: "{count, plural, one {# container stopped} other {# containers stopped}}"
    },
    startAll: "Start all ({count})",
    dockerProjects: "{count, plural, one {project with containers down} other {projects with containers down}}",
    containers: "Containers"
  }
};

// locales/es.json
var es_default = {
  panel: {
    unreachable: "Daemon de Docker inaccesible: no se puede leer el estado de los contenedores.",
    stack: "stack",
    state: "estado",
    upCount: "{up}/{total} en ejecución",
    url: "url",
    building: "compilando…",
    rebuildContainer: "Reconstruir {name}",
    rebuildFailed: "Reconstrucción: {error}",
    restartContainer: "Reiniciar {name}",
    startContainer: "Iniciar {name}",
    start: "Iniciar",
    starting: "Iniciando…",
    stop: "Detener",
    stopping: "Deteniendo…",
    restart: "Reiniciar",
    rebuilding: "Reconstruyendo…",
    rebuildStack: "Reconstruir (docker compose up -d --build, todo el stack)"
  },
  widget: {
    title: "Contenedores de Docker",
    description: "Si el stack del proyecto está en marcha, en qué URL local y qué servicio está caído; inícialo, reinícialo o deténlo."
  },
  signal: {
    daemonUnreachable: "daemon inaccesible",
    containerCount: "{count, plural, one {# contenedor} other {# contenedores}}",
    dockerRunning: "{host} · en ejecución",
    dockerPartial: "{up}/{total} en ejecución",
    dockerStopped: "detenido · {count, plural, one {# contenedor} other {# contenedores}}",
    startProjectContainers: "Iniciar los contenedores del proyecto",
    restartContainers: "Reiniciar los contenedores",
    stopContainers: "Detener los contenedores",
    openUrl: "Abrir {url}",
    problem: {
      dockerStopped: "{count, plural, one {# contenedor detenido} other {# contenedores detenidos}}"
    },
    startAll: "Iniciar todos ({count})",
    dockerProjects: "{count, plural, one {proyecto con contenedores detenidos} other {proyectos con contenedores detenidos}}",
    containers: "Contenedores"
  }
};

// locales/fr.json
var fr_default = {
  panel: {
    unreachable: "Daemon Docker injoignable — impossible de lire l’état des conteneurs.",
    stack: "stack",
    state: "état",
    upCount: "{up}/{total} en marche",
    url: "url",
    building: "build…",
    rebuildContainer: "Rebuild {name}",
    rebuildFailed: "Rebuild : {error}",
    restartContainer: "Redémarrer {name}",
    startContainer: "Démarrer {name}",
    start: "Démarrer",
    starting: "Démarrage…",
    stop: "Arrêter",
    stopping: "Arrêt…",
    restart: "Redémarrer",
    rebuilding: "Rebuild…",
    rebuildStack: "Rebuild (docker compose up -d --build, toute la stack)"
  },
  widget: {
    title: "Conteneurs Docker",
    description: "Si la stack du projet tourne, sur quelle URL locale, et quel service est tombé ; la démarrer, redémarrer ou arrêter."
  },
  signal: {
    daemonUnreachable: "daemon injoignable",
    containerCount: "{count, plural, one {# conteneur} other {# conteneurs}}",
    dockerRunning: "{host} · en marche",
    dockerPartial: "{up}/{total} en marche",
    dockerStopped: "arrêté · {count, plural, one {# conteneur} other {# conteneurs}}",
    startProjectContainers: "Démarrer les conteneurs du projet",
    restartContainers: "Redémarrer les conteneurs",
    stopContainers: "Arrêter les conteneurs",
    openUrl: "Ouvrir {url}",
    problem: {
      dockerStopped: "{count, plural, one {# conteneur arrêté} other {# conteneurs arrêtés}}"
    },
    startAll: "Tout démarrer ({count})",
    dockerProjects: "{count, plural, one {projet aux conteneurs arrêtés} other {projets aux conteneurs arrêtés}}",
    containers: "Conteneurs"
  }
};

// locales/it.json
var it_default = {
  panel: {
    unreachable: "Daemon Docker irraggiungibile — impossibile leggere lo stato dei container.",
    stack: "stack",
    state: "stato",
    upCount: "{up}/{total} attivi",
    url: "url",
    building: "build…",
    rebuildContainer: "Ricostruisci {name}",
    rebuildFailed: "Ricostruzione: {error}",
    restartContainer: "Riavvia {name}",
    startContainer: "Avvia {name}",
    start: "Avvia",
    starting: "Avvio…",
    stop: "Ferma",
    stopping: "Arresto…",
    restart: "Riavvia",
    rebuilding: "Ricostruzione…",
    rebuildStack: "Ricostruisci (docker compose up -d --build, intero stack)"
  },
  widget: {
    title: "Container Docker",
    description: "Se lo stack del progetto è in esecuzione, su quale URL locale, e quale servizio è fermo; avvialo, riavvialo o fermalo."
  },
  signal: {
    daemonUnreachable: "daemon non raggiungibile",
    containerCount: "{count} container",
    dockerRunning: "{host} · in esecuzione",
    dockerPartial: "{up}/{total} in esecuzione",
    dockerStopped: "fermo · {count} container",
    startProjectContainers: "Avvia i container del progetto",
    restartContainers: "Riavvia i container",
    stopContainers: "Ferma i container",
    openUrl: "Apri {url}",
    problem: {
      dockerStopped: "{count, plural, one {# container fermo} other {# container fermi}}"
    },
    startAll: "Avvia tutti ({count})",
    dockerProjects: "{count, plural, one {progetto con container fermi} other {progetti con container fermi}}",
    containers: "Container"
  }
};

// locales/ja.json
var ja_default = {
  panel: {
    unreachable: "Docker デーモンに接続できません — コンテナの状態を読み取れません。",
    stack: "スタック",
    state: "状態",
    upCount: "{up}/{total} 実行中",
    url: "URL",
    building: "ビルド中…",
    rebuildContainer: "{name} を再ビルド",
    rebuildFailed: "再ビルド: {error}",
    restartContainer: "{name} を再起動",
    startContainer: "{name} を起動",
    start: "起動",
    starting: "起動中…",
    stop: "停止",
    stopping: "停止中…",
    restart: "再起動",
    rebuilding: "再ビルド中…",
    rebuildStack: "再ビルド (docker compose up -d --build、スタック全体)"
  },
  widget: {
    title: "Docker コンテナ",
    description: "プロジェクトのスタックが実行中か、どのローカル URL か、どのサービスが停止しているか。起動、再起動、停止ができます。"
  },
  signal: {
    daemonUnreachable: "デーモンに接続できません",
    containerCount: "コンテナ {count} 個",
    dockerRunning: "{host} · 実行中",
    dockerPartial: "{up}/{total} 実行中",
    dockerStopped: "停止 · コンテナ {count} 個",
    startProjectContainers: "プロジェクトのコンテナを起動",
    restartContainers: "コンテナを再起動",
    stopContainers: "コンテナを停止",
    openUrl: "{url} を開く",
    problem: {
      dockerStopped: "{count, plural, other {停止中のコンテナ #個}}"
    },
    startAll: "すべて起動({count})",
    dockerProjects: "{count, plural, other {コンテナが停止中のプロジェクト}}",
    containers: "コンテナ"
  }
};

// locales/ko.json
var ko_default = {
  panel: {
    unreachable: "Docker 데몬에 연결할 수 없음 — 컨테이너 상태를 읽을 수 없습니다.",
    stack: "스택",
    state: "상태",
    upCount: "{up}/{total} 실행 중",
    url: "URL",
    building: "빌드 중…",
    rebuildContainer: "{name} 다시 빌드",
    rebuildFailed: "다시 빌드: {error}",
    restartContainer: "{name} 다시 시작",
    startContainer: "{name} 시작",
    start: "시작",
    starting: "시작하는 중…",
    stop: "중지",
    stopping: "중지하는 중…",
    restart: "다시 시작",
    rebuilding: "다시 빌드 중…",
    rebuildStack: "다시 빌드 (docker compose up -d --build, 스택 전체)"
  },
  widget: {
    title: "Docker 컨테이너",
    description: "프로젝트 스택의 실행 여부, 로컬 URL, 중단된 서비스. 시작, 다시 시작, 중지할 수 있습니다."
  },
  signal: {
    daemonUnreachable: "데몬에 연결할 수 없음",
    containerCount: "컨테이너 {count}개",
    dockerRunning: "{host} · 실행 중",
    dockerPartial: "{up}/{total} 실행 중",
    dockerStopped: "중지됨 · 컨테이너 {count}개",
    startProjectContainers: "프로젝트 컨테이너 시작",
    restartContainers: "컨테이너 다시 시작",
    stopContainers: "컨테이너 중지",
    openUrl: "{url} 열기",
    problem: {
      dockerStopped: "{count, plural, other {중지된 컨테이너 #개}}"
    },
    startAll: "모두 시작({count})",
    dockerProjects: "{count, plural, other {컨테이너가 중지된 프로젝트}}",
    containers: "컨테이너"
  }
};

// locales/nl.json
var nl_default = {
  panel: {
    unreachable: "Docker-daemon onbereikbaar — de toestand van de containers kan niet worden gelezen.",
    stack: "stack",
    state: "toestand",
    upCount: "{up}/{total} actief",
    url: "url",
    building: "build…",
    rebuildContainer: "{name} opnieuw bouwen",
    rebuildFailed: "Opnieuw bouwen: {error}",
    restartContainer: "{name} herstarten",
    startContainer: "{name} starten",
    start: "Starten",
    starting: "Starten…",
    stop: "Stoppen",
    stopping: "Stoppen…",
    restart: "Herstarten",
    rebuilding: "Opnieuw bouwen…",
    rebuildStack: "Opnieuw bouwen (docker compose up -d --build, hele stack)"
  },
  widget: {
    title: "Docker-containers",
    description: "Of de stack van het project draait, op welke lokale URL en welke dienst plat ligt; starten, herstarten of stoppen."
  },
  signal: {
    daemonUnreachable: "daemon onbereikbaar",
    containerCount: "{count, plural, one {# container} other {# containers}}",
    dockerRunning: "{host} · actief",
    dockerPartial: "{up}/{total} actief",
    dockerStopped: "gestopt · {count, plural, one {# container} other {# containers}}",
    startProjectContainers: "Containers van het project starten",
    restartContainers: "Containers herstarten",
    stopContainers: "Containers stoppen",
    openUrl: "{url} openen",
    problem: {
      dockerStopped: "{count, plural, one {# container gestopt} other {# containers gestopt}}"
    },
    startAll: "Alles starten ({count})",
    dockerProjects: "{count, plural, one {project met gestopte containers} other {projecten met gestopte containers}}",
    containers: "Containers"
  }
};

// locales/pl.json
var pl_default = {
  panel: {
    unreachable: "Demon Docker nieosiągalny — nie można odczytać stanu kontenerów.",
    stack: "stos",
    state: "stan",
    upCount: "działa: {up}/{total}",
    url: "url",
    building: "build…",
    rebuildContainer: "Przebuduj {name}",
    rebuildFailed: "Przebudowa: {error}",
    restartContainer: "Uruchom ponownie {name}",
    startContainer: "Uruchom {name}",
    start: "Uruchom",
    starting: "Uruchamianie…",
    stop: "Zatrzymaj",
    stopping: "Zatrzymywanie…",
    restart: "Restartuj",
    rebuilding: "Przebudowa…",
    rebuildStack: "Przebuduj (docker compose up -d --build, cały stos)"
  },
  widget: {
    title: "Kontenery Docker",
    description: "Czy stos projektu działa, pod jakim lokalnym URL-em i która usługa nie działa; uruchom, zrestartuj lub zatrzymaj go."
  },
  signal: {
    daemonUnreachable: "demon nieosiągalny",
    containerCount: "{count} {count, plural, one {kontener} few {kontenery} many {kontenerów} other {kontenera}}",
    dockerRunning: "{host} · działa",
    dockerPartial: "{up}/{total} działa",
    dockerStopped: "zatrzymane · {count} {count, plural, one {kontener} few {kontenery} many {kontenerów} other {kontenera}}",
    startProjectContainers: "Uruchom kontenery projektu",
    restartContainers: "Uruchom ponownie kontenery",
    stopContainers: "Zatrzymaj kontenery",
    openUrl: "Otwórz {url}",
    problem: {
      dockerStopped: "{count, plural, one {# zatrzymany kontener} few {# zatrzymane kontenery} many {# zatrzymanych kontenerów} other {# zatrzymanego kontenera}}"
    },
    startAll: "Uruchom wszystkie ({count})",
    dockerProjects: "{count, plural, one {projekt z zatrzymanymi kontenerami} few {projekty z zatrzymanymi kontenerami} many {projektów z zatrzymanymi kontenerami} other {projektu z zatrzymanymi kontenerami}}",
    containers: "Kontenery"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  panel: {
    unreachable: "Daemon do Docker inacessível — não é possível ler o estado dos contêineres.",
    stack: "stack",
    state: "estado",
    upCount: "{up}/{total} em execução",
    url: "url",
    building: "build…",
    rebuildContainer: "Reconstruir {name}",
    rebuildFailed: "Reconstrução: {error}",
    restartContainer: "Reiniciar {name}",
    startContainer: "Iniciar {name}",
    start: "Iniciar",
    starting: "Iniciando…",
    stop: "Parar",
    stopping: "Parando…",
    restart: "Reiniciar",
    rebuilding: "Reconstruindo…",
    rebuildStack: "Reconstruir (docker compose up -d --build, stack inteira)"
  },
  widget: {
    title: "Contêineres Docker",
    description: "Se a stack do projeto está em execução, em qual URL local e qual serviço está fora do ar; inicie, reinicie ou pare."
  },
  signal: {
    daemonUnreachable: "daemon inacessível",
    containerCount: "{count, plural, one {# contêiner} other {# contêineres}}",
    dockerRunning: "{host} · em execução",
    dockerPartial: "{up}/{total} em execução",
    dockerStopped: "parado · {count, plural, one {# contêiner} other {# contêineres}}",
    startProjectContainers: "Iniciar os contêineres do projeto",
    restartContainers: "Reiniciar os contêineres",
    stopContainers: "Parar os contêineres",
    openUrl: "Abrir {url}",
    problem: {
      dockerStopped: "{count, plural, one {# contêiner parado} other {# contêineres parados}}"
    },
    startAll: "Iniciar todos ({count})",
    dockerProjects: "{count, plural, one {projeto com contêineres parados} other {projetos com contêineres parados}}",
    containers: "Contêineres"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  panel: {
    unreachable: "无法连接 Docker 守护进程，不能读取容器状态。",
    stack: "容器栈",
    state: "状态",
    upCount: "{up}/{total} 个正在运行",
    url: "URL",
    building: "正在构建…",
    rebuildContainer: "重建 {name}",
    rebuildFailed: "重建失败：{error}",
    restartContainer: "重启 {name}",
    startContainer: "启动 {name}",
    start: "启动",
    starting: "正在启动…",
    stop: "停止",
    stopping: "正在停止…",
    restart: "重启",
    rebuilding: "正在重建…",
    rebuildStack: "重建整个容器栈（docker compose up -d --build）"
  },
  widget: {
    title: "Docker 容器",
    description: "查看项目服务栈是否正在运行、可用的本地 URL，以及哪些服务已停止；可启动、重启或停止服务栈。"
  },
  signal: {
    daemonUnreachable: "无法连接守护进程",
    containerCount: "{count} 个容器",
    dockerRunning: "{host} · 运行中",
    dockerPartial: "{up}/{total} 个容器运行中",
    dockerStopped: "已停止 · {count} 个容器",
    startProjectContainers: "启动项目容器",
    restartContainers: "重启容器",
    stopContainers: "停止容器",
    openUrl: "打开 {url}",
    problem: {
      dockerStopped: "{count, plural, other {# 个容器已停止}}"
    },
    startAll: "全部启动（{count}）",
    dockerProjects: "{count, plural, other {个项目有已停止的容器}}",
    containers: "容器"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/readings.ts
function dockerSignal(docker) {
  if (!docker || docker.state === "no-cwd" || docker.state === "none") return null;
  if (docker.state === "no-docker") return { tone: "idle", text: t("signal.daemonUnreachable") };
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === "running").length;
  if (docker.state === "running") {
    const host = docker.url?.replace(/^https?:\/\//, "") ?? null;
    return { tone: "ok", text: t("signal.dockerRunning", { host: host ?? t("signal.containerCount", { count: total }) }) };
  }
  if (docker.state === "partial") return { tone: "warn", text: t("signal.dockerPartial", { up, total }) };
  return { tone: "idle", text: t("signal.dockerStopped", { count: total }) };
}
function dockerDetail(docker) {
  if (docker.state === "no-docker") return t("signal.daemonUnreachable");
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === "running").length;
  const host = docker.url?.replace(/^https?:\/\//, "") ?? null;
  if (docker.state === "running") {
    return t("signal.dockerRunning", { host: host ?? t("signal.containerCount", { count: total }) });
  }
  return docker.state === "partial" ? t("signal.dockerPartial", { up, total }) : t("signal.dockerStopped", { count: total });
}
function dockerTone(docker) {
  if (!docker || docker.state === "none" || docker.state === "no-cwd") return null;
  if (docker.state === "no-docker") return "neutral";
  return docker.state === "running" ? "ok" : "attention";
}
function containersDown(docker) {
  return docker.containers.filter((c) => c.state !== "running").length;
}
function hasStack(docker) {
  return !!docker && docker.state !== "none" && docker.state !== "no-cwd";
}
function dockerProblems(docker, start, icon) {
  if (!docker || docker.state !== "stopped" && docker.state !== "partial") return [];
  const down = containersDown(docker) || docker.containers.length;
  return [{
    kind: "stopped",
    tone: "attention",
    count: down,
    order: 10,
    icon,
    label: t("signal.problem.dockerStopped", { count: down }),
    action: { label: t("signal.startProjectContainers"), run: start },
    bulk: { label: (projects) => t("signal.startAll", { count: projects }), run: start },
    groupLabel: (projects) => t("signal.dockerProjects", { count: projects })
  }];
}

// src/status.ts
import { apiErrorMessage } from "@timon/ui";
import { createProjectStatusStore, postProjectAction } from "@timon/system";
var DOCKER_POLL_MS = 1e4;
var dockerStatus = createProjectStatusStore({
  url: "/api/ui/docker",
  read: (body) => {
    const services = body?.services;
    return Array.isArray(services) ? services : null;
  },
  pollMs: DOCKER_POLL_MS
});
async function runDockerAction(slug, action) {
  const body = await postProjectAction(`/api/ui/docker/${encodeURIComponent(slug)}/${action}`, (j, status) => apiErrorMessage(j, { status }));
  if (body.docker) dockerStatus.set(body.docker);
}

// src/line.tsx
function DockerSignalLine() {
  const signal = useProjectSignal();
  const slug = signal?.project ?? null;
  const docker = dockerStatus.use(slug);
  const [busy, setBusy] = useState(null);
  async function act(action) {
    if (!slug) return;
    setBusy(action);
    try {
      await runDockerAction(slug, action);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }
  const start = () => slug ? runDockerAction(slug, "start") : Promise.resolve();
  const problems = dockerProblems(docker, start, /* @__PURE__ */ createElement4(DockerIcon, null));
  const report = signal?.report;
  useEffect(() => {
    report?.(problems);
  });
  if (!signal || !hasStack(docker)) return null;
  const sentence = dockerSignal(docker);
  const tone = dockerTone(docker);
  const reachable = docker.state !== "no-docker";
  const up = docker.containers.length - containersDown(docker);
  return /* @__PURE__ */ createElement4(
    ProjectSignalLine,
    {
      icon: /* @__PURE__ */ createElement4(DockerIcon, null),
      label: t("signal.containers"),
      text: sentence?.text ?? "",
      detail: dockerDetail(docker),
      tone: tone ?? "neutral"
    },
    reachable && docker.state !== "running" && /* @__PURE__ */ createElement4(ProjectSignalAction, { label: t("signal.startProjectContainers"), tone: "attention", busy: busy === "start", onClick: () => void act("start") }, /* @__PURE__ */ createElement4(Play, { "aria-hidden": true })),
    reachable && docker.state !== "stopped" && /* @__PURE__ */ createElement4(ProjectSignalAction, { label: t("signal.restartContainers"), busy: busy === "restart", onClick: () => void act("restart") }, /* @__PURE__ */ createElement4(RotateCw, { "aria-hidden": true })),
    reachable && up > 0 && /* @__PURE__ */ createElement4(ProjectSignalAction, { label: t("signal.stopContainers"), busy: busy === "stop", onClick: () => void act("stop") }, /* @__PURE__ */ createElement4(Square, { "aria-hidden": true })),
    docker.url && /* @__PURE__ */ createElement4(ProjectSignalAction, { label: t("signal.openUrl", { url: docker.url.replace(/^https?:\/\//, "") }), href: docker.url }, /* @__PURE__ */ createElement4(ExternalLink, { "aria-hidden": true }))
  );
}

// src/panel.tsx
import { createElement as createElement5, Fragment as Fragment2, useCallback, useEffect as useEffect2, useState as useState2 } from "react";
import { apiErrorMessage as apiErrorMessage2, Button } from "@timon/ui";
import { useChatProject } from "@timon/system";
var POLL_MS = 4e3;
function DockerWidget() {
  const chat = useChatProject();
  return chat ? /* @__PURE__ */ createElement5(DockerPanel, { slug: chat.slug }) : null;
}
function DockerPanel({ slug }) {
  const [d, setD] = useState2(null);
  const [busy, setBusy] = useState2(null);
  const [err, setErr] = useState2(null);
  const load = useCallback(async () => {
    if (!slug) return;
    try {
      const r = await fetch(`/api/ui/docker/${encodeURIComponent(slug)}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      if (j.docker) setD(j.docker);
    } catch {
    }
  }, [slug]);
  useEffect2(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);
  const act = useCallback(
    async (action, container) => {
      if (!d) return;
      setBusy(container ? `${action}:${container}` : action);
      setErr(null);
      try {
        const r = await fetch(`/api/ui/docker/${encodeURIComponent(d.slug)}/${action}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(container ? { container } : {})
        });
        const j = await r.json();
        if (r.ok && j.docker) setD(j.docker);
        else if (!r.ok) setErr(apiErrorMessage2(j, { status: r.status }));
      } catch {
      } finally {
        setBusy(null);
        load();
      }
    },
    [d, load]
  );
  if (!slug || !d || d.state === "no-cwd" || d.state === "none") return null;
  if (d.state === "no-docker") {
    return /* @__PURE__ */ createElement5("div", { className: "p-3" }, /* @__PURE__ */ createElement5(PanelHeader, { dotClass: "bg-red-400" }), /* @__PURE__ */ createElement5("p", { className: "text-[11.5px] text-muted-foreground/70" }, t("panel.unreachable")));
  }
  const total = d.containers.length;
  const up = d.containers.filter((c) => c.state === "running").length;
  const running = d.state === "running";
  return /* @__PURE__ */ createElement5("div", { className: "p-3" }, /* @__PURE__ */ createElement5(
    PanelHeader,
    {
      dotClass: running ? "bg-emerald-400" : d.state === "partial" ? "bg-warning" : "bg-muted-foreground/40"
    }
  ), /* @__PURE__ */ createElement5("div", { className: "grid grid-cols-[68px_1fr] gap-y-1.5 text-[12px]" }, /* @__PURE__ */ createElement5("span", { className: "text-muted-foreground" }, t("panel.stack")), /* @__PURE__ */ createElement5("span", { className: "truncate text-[11px]" }, d.project ?? d.slug), /* @__PURE__ */ createElement5("span", { className: "text-muted-foreground" }, t("panel.state")), /* @__PURE__ */ createElement5("span", { className: "tabular-nums text-[11px]" }, t("panel.upCount", { up, total })), d.url && /* @__PURE__ */ createElement5(Fragment2, null, /* @__PURE__ */ createElement5("span", { className: "text-muted-foreground" }, t("panel.url")), /* @__PURE__ */ createElement5(
    "a",
    {
      href: d.url,
      target: "_blank",
      rel: "noreferrer",
      className: "inline-flex min-w-0 items-center gap-1 truncate text-[11px] text-primary hover:underline"
    },
    /* @__PURE__ */ createElement5("span", { className: "truncate" }, d.url.replace(/^https?:\/\//, "")),
    /* @__PURE__ */ createElement5(ExternalLink, { className: "size-2.5 shrink-0" })
  ))), /* @__PURE__ */ createElement5("ul", { className: "mt-2 flex flex-col gap-1" }, d.containers.map((c) => {
    const on = c.state === "running";
    return /* @__PURE__ */ createElement5("li", { key: c.id, className: "flex items-center gap-1.5 text-[11px]" }, /* @__PURE__ */ createElement5(
      "span",
      {
        className: `size-1.5 shrink-0 rounded-full ${c.health === "unhealthy" ? "bg-red-400" : on ? "bg-emerald-400" : "bg-muted-foreground/40"}`,
        "aria-hidden": true
      }
    ), /* @__PURE__ */ createElement5("span", { className: "min-w-0 flex-1 truncate", title: c.name }, c.service ?? c.name), /* @__PURE__ */ createElement5("span", { className: "shrink-0 tabular-nums text-[10px] text-muted-foreground/60" }, c.building ? t("panel.building") : c.health && c.health !== "healthy" ? c.health : c.state), c.service && /* @__PURE__ */ createElement5(
      "button",
      {
        type: "button",
        onClick: () => act("rebuild", c.id),
        disabled: busy !== null || c.building,
        title: c.build_error ? t("panel.rebuildFailed", { error: c.build_error }) : t("panel.rebuildContainer", { name: c.name }),
        className: `inline-flex size-[18px] shrink-0 items-center justify-center rounded border border-transparent transition-colors hover:border-border hover:text-foreground disabled:opacity-30 ${c.build_error ? "text-red-400" : "text-muted-foreground/50"}`
      },
      /* @__PURE__ */ createElement5(Hammer, { className: `size-2.5 ${c.building ? "animate-pulse" : ""}` })
    ), /* @__PURE__ */ createElement5(
      "button",
      {
        type: "button",
        onClick: () => act(on ? "restart" : "start", c.id),
        disabled: busy !== null || c.building,
        title: on ? t("panel.restartContainer", { name: c.name }) : t("panel.startContainer", { name: c.name }),
        className: "inline-flex size-[18px] shrink-0 items-center justify-center rounded border border-transparent text-muted-foreground/50 transition-colors hover:border-border hover:text-foreground disabled:opacity-30"
      },
      on ? /* @__PURE__ */ createElement5(RotateCw, { className: "size-2.5" }) : /* @__PURE__ */ createElement5(Play, { className: "size-2.5" })
    ));
  })), err && /* @__PURE__ */ createElement5("p", { className: "mt-2 break-words text-[11.5px] text-red-400" }, err), d.build_error && /* @__PURE__ */ createElement5("p", { className: "mt-2 break-words text-[11.5px] text-red-400" }, t("panel.rebuildFailed", { error: d.build_error })), /* @__PURE__ */ createElement5("div", { className: "mt-3 flex gap-1.5" }, /* @__PURE__ */ createElement5(
    Button,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 flex-1 gap-1 px-0 text-[11px]",
      disabled: busy !== null || d.building,
      onClick: () => act(up > 0 ? "stop" : "start"),
      title: up > 0 ? t("panel.stop") : t("panel.start")
    },
    up > 0 ? /* @__PURE__ */ createElement5(Square, { className: "size-3" }) : /* @__PURE__ */ createElement5(Play, { className: "size-3" }),
    up > 0 ? busy === "stop" ? t("panel.stopping") : t("panel.stop") : busy === "start" ? t("panel.starting") : t("panel.start")
  ), /* @__PURE__ */ createElement5(
    Button,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 w-7 shrink-0 px-0",
      disabled: busy !== null || up === 0 || d.building,
      onClick: () => act("restart"),
      title: t("panel.restart")
    },
    /* @__PURE__ */ createElement5(RotateCw, { className: `size-3 ${busy === "restart" ? "animate-spin" : ""}` })
  ), /* @__PURE__ */ createElement5(
    Button,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 w-7 shrink-0 px-0",
      disabled: busy !== null || d.building,
      onClick: () => act("rebuild"),
      title: d.building ? t("panel.rebuilding") : t("panel.rebuildStack")
    },
    /* @__PURE__ */ createElement5(Hammer, { className: `size-3 ${d.building ? "animate-pulse" : ""}` })
  )));
}
function PanelHeader({ dotClass }) {
  return /* @__PURE__ */ createElement5("div", { className: "mb-2 flex items-center justify-end gap-2" }, /* @__PURE__ */ createElement5("span", { className: `size-1.5 rounded-full ${dotClass}`, "aria-hidden": true }));
}

// src/client.tsx
var PLUGIN = "docker-supervision";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="10" width="5.4" height="5.4" rx=".8"/><rect x="9.3" y="10" width="5.4" height="5.4" rx=".8"/><rect x="9.3" y="3.7" width="5.4" height="5.4" rx=".8"/><rect x="15.6" y="10" width="5.4" height="5.4" rx=".8"/><path d="M3 19.5c3 1.3 6 1.3 9 0s6-1.3 9 0"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.slots.register({ slot: "project.signal", key: "containers", order: 20 }, DockerSignalLine);
  ctx.effect(() => whileZoneVisible("chat.panel.docker", () => ctx.slots.register({
    slot: "chat.right.widget",
    key: "docker",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      height: 260,
      minHeight: 140,
      // The place a person gave the card while Docker was a module.
      formerIds: ["plugin:@timon/docker-supervision:docker"]
    }
  }, scopedToPackage(PLUGIN, DockerWidget))));
}
export {
  apply
};
