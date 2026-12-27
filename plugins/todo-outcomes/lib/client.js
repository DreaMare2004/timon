// src/client.tsx
import { installPackageStyles, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-todo-outcomes]) .fixed, :where([data-timon-in-todo-outcomes]).fixed {\nposition: fixed\n}\n:where([data-timon-in-todo-outcomes]) .mt-0\\.5, :where([data-timon-in-todo-outcomes]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-todo-outcomes]) .mt-1, :where([data-timon-in-todo-outcomes]).mt-1 {\nmargin-top: 0.25rem\n}\n:where([data-timon-in-todo-outcomes]) .block, :where([data-timon-in-todo-outcomes]).block {\ndisplay: block\n}\n:where([data-timon-in-todo-outcomes]) .flex, :where([data-timon-in-todo-outcomes]).flex {\ndisplay: flex\n}\n:where([data-timon-in-todo-outcomes]) .inline-flex, :where([data-timon-in-todo-outcomes]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-todo-outcomes]) .table, :where([data-timon-in-todo-outcomes]).table {\ndisplay: table\n}\n:where([data-timon-in-todo-outcomes]) .hidden, :where([data-timon-in-todo-outcomes]).hidden {\ndisplay: none\n}\n:where([data-timon-in-todo-outcomes]) .size-3, :where([data-timon-in-todo-outcomes]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-todo-outcomes]) .h-8, :where([data-timon-in-todo-outcomes]).h-8 {\nheight: 2rem\n}\n:where([data-timon-in-todo-outcomes]) .min-h-\\[60px\\], :where([data-timon-in-todo-outcomes]).min-h-\\[60px\\] {\nmin-height: 60px\n}\n:where([data-timon-in-todo-outcomes]) .w-40, :where([data-timon-in-todo-outcomes]).w-40 {\nwidth: 10rem\n}\n:where([data-timon-in-todo-outcomes]) .w-full, :where([data-timon-in-todo-outcomes]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-todo-outcomes]) .shrink-0, :where([data-timon-in-todo-outcomes]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-todo-outcomes]) .flex-col, :where([data-timon-in-todo-outcomes]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-todo-outcomes]) .flex-wrap, :where([data-timon-in-todo-outcomes]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-todo-outcomes]) .items-center, :where([data-timon-in-todo-outcomes]).items-center {\nalign-items: center\n}\n:where([data-timon-in-todo-outcomes]) .items-baseline, :where([data-timon-in-todo-outcomes]).items-baseline {\nalign-items: baseline\n}\n:where([data-timon-in-todo-outcomes]) .justify-end, :where([data-timon-in-todo-outcomes]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-todo-outcomes]) .justify-between, :where([data-timon-in-todo-outcomes]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-todo-outcomes]) .gap-1, :where([data-timon-in-todo-outcomes]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-todo-outcomes]) .gap-1\\.5, :where([data-timon-in-todo-outcomes]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-todo-outcomes]) .gap-3, :where([data-timon-in-todo-outcomes]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-todo-outcomes]) .rounded-md, :where([data-timon-in-todo-outcomes]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-todo-outcomes]) .border, :where([data-timon-in-todo-outcomes]).border {\nborder-width: 1px\n}\n:where([data-timon-in-todo-outcomes]) .border-blue-500\\/40, :where([data-timon-in-todo-outcomes]).border-blue-500\\/40 {\nborder-color: rgb(59 130 246 / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .border-border, :where([data-timon-in-todo-outcomes]).border-border {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-todo-outcomes]) .border-destructive, :where([data-timon-in-todo-outcomes]).border-destructive {\nborder-color: hsl(var(--destructive))\n}\n:where([data-timon-in-todo-outcomes]) .border-emerald-500\\/40, :where([data-timon-in-todo-outcomes]).border-emerald-500\\/40 {\nborder-color: rgb(16 185 129 / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .border-input, :where([data-timon-in-todo-outcomes]).border-input {\nborder-color: hsl(var(--input))\n}\n:where([data-timon-in-todo-outcomes]) .border-sky-500\\/40, :where([data-timon-in-todo-outcomes]).border-sky-500\\/40 {\nborder-color: rgb(14 165 233 / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .border-slate-500\\/40, :where([data-timon-in-todo-outcomes]).border-slate-500\\/40 {\nborder-color: rgb(100 116 139 / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .border-warning\\/40, :where([data-timon-in-todo-outcomes]).border-warning\\/40 {\nborder-color: hsl(var(--warning) / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .border-zinc-500\\/40, :where([data-timon-in-todo-outcomes]).border-zinc-500\\/40 {\nborder-color: rgb(113 113 122 / 0.4)\n}\n:where([data-timon-in-todo-outcomes]) .bg-blue-500\\/10, :where([data-timon-in-todo-outcomes]).bg-blue-500\\/10 {\nbackground-color: rgb(59 130 246 / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .bg-emerald-500\\/10, :where([data-timon-in-todo-outcomes]).bg-emerald-500\\/10 {\nbackground-color: rgb(16 185 129 / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .bg-field\\/40, :where([data-timon-in-todo-outcomes]).bg-field\\/40 {\nbackground-color: hsl(var(--field, var(--muted)) / var(--field-alpha, 0.4))\n}\n:where([data-timon-in-todo-outcomes]) .bg-sky-500\\/10, :where([data-timon-in-todo-outcomes]).bg-sky-500\\/10 {\nbackground-color: rgb(14 165 233 / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .bg-slate-500\\/10, :where([data-timon-in-todo-outcomes]).bg-slate-500\\/10 {\nbackground-color: rgb(100 116 139 / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .bg-transparent, :where([data-timon-in-todo-outcomes]).bg-transparent {\nbackground-color: transparent\n}\n:where([data-timon-in-todo-outcomes]) .bg-warning\\/10, :where([data-timon-in-todo-outcomes]).bg-warning\\/10 {\nbackground-color: hsl(var(--warning) / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .bg-zinc-500\\/10, :where([data-timon-in-todo-outcomes]).bg-zinc-500\\/10 {\nbackground-color: rgb(113 113 122 / 0.1)\n}\n:where([data-timon-in-todo-outcomes]) .px-1\\.5, :where([data-timon-in-todo-outcomes]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-todo-outcomes]) .px-3, :where([data-timon-in-todo-outcomes]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-todo-outcomes]) .py-2, :where([data-timon-in-todo-outcomes]).py-2 {\npadding-top: 0.5rem;\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-todo-outcomes]) .py-px, :where([data-timon-in-todo-outcomes]).py-px {\npadding-top: 1px;\npadding-bottom: 1px\n}\n:where([data-timon-in-todo-outcomes]) .text-\\[10\\.5px\\], :where([data-timon-in-todo-outcomes]).text-\\[10\\.5px\\] {\nfont-size: 10.5px\n}\n:where([data-timon-in-todo-outcomes]) .text-\\[11px\\], :where([data-timon-in-todo-outcomes]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-todo-outcomes]) .text-\\[12\\.5px\\], :where([data-timon-in-todo-outcomes]).text-\\[12\\.5px\\] {\nfont-size: 12.5px\n}\n:where([data-timon-in-todo-outcomes]) .text-\\[12px\\], :where([data-timon-in-todo-outcomes]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-todo-outcomes]) .font-medium, :where([data-timon-in-todo-outcomes]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-todo-outcomes]) .tabular-nums, :where([data-timon-in-todo-outcomes]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-todo-outcomes]) .leading-4, :where([data-timon-in-todo-outcomes]).leading-4 {\nline-height: 1rem\n}\n:where([data-timon-in-todo-outcomes]) .text-blue-400, :where([data-timon-in-todo-outcomes]).text-blue-400 {\n--tw-text-opacity: 1;\ncolor: rgb(96 165 250 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-todo-outcomes]) .text-destructive, :where([data-timon-in-todo-outcomes]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-todo-outcomes]) .text-emerald-500, :where([data-timon-in-todo-outcomes]).text-emerald-500 {\n--tw-text-opacity: 1;\ncolor: rgb(16 185 129 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-todo-outcomes]) .text-foreground, :where([data-timon-in-todo-outcomes]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-todo-outcomes]) .text-muted-foreground, :where([data-timon-in-todo-outcomes]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-todo-outcomes]) .text-muted-foreground\\/70, :where([data-timon-in-todo-outcomes]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-todo-outcomes]) .text-sky-500, :where([data-timon-in-todo-outcomes]).text-sky-500 {\n--tw-text-opacity: 1;\ncolor: rgb(14 165 233 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-todo-outcomes]) .text-slate-400, :where([data-timon-in-todo-outcomes]).text-slate-400 {\n--tw-text-opacity: 1;\ncolor: rgb(148 163 184 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-todo-outcomes]) .text-warning, :where([data-timon-in-todo-outcomes]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-todo-outcomes]) .text-zinc-400, :where([data-timon-in-todo-outcomes]).text-zinc-400 {\n--tw-text-opacity: 1;\ncolor: rgb(161 161 170 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-todo-outcomes]) .opacity-70, :where([data-timon-in-todo-outcomes]).opacity-70 {\nopacity: 0.7\n}\n:where([data-timon-in-todo-outcomes]) .shadow-none, :where([data-timon-in-todo-outcomes]).shadow-none {\n--tw-shadow: 0 0 #0000;\n--tw-shadow-colored: 0 0 #0000;\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-todo-outcomes]) .transition-opacity, :where([data-timon-in-todo-outcomes]).transition-opacity {\ntransition-property: opacity;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-todo-outcomes]) .first-letter\\:uppercase::first-letter, :where([data-timon-in-todo-outcomes]).first-letter\\:uppercase::first-letter {\ntext-transform: uppercase\n}\n:where([data-timon-in-todo-outcomes]) .placeholder\\:text-muted-foreground::placeholder, :where([data-timon-in-todo-outcomes]).placeholder\\:text-muted-foreground::placeholder {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-todo-outcomes]) .hover\\:opacity-100:hover, :where([data-timon-in-todo-outcomes]).hover\\:opacity-100:hover {\nopacity: 1\n}\n:where([data-timon-in-todo-outcomes]) .focus-visible\\:outline-none:focus-visible, :where([data-timon-in-todo-outcomes]).focus-visible\\:outline-none:focus-visible {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-todo-outcomes]) .focus-visible\\:ring-1:focus-visible, :where([data-timon-in-todo-outcomes]).focus-visible\\:ring-1:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-todo-outcomes]) .focus-visible\\:ring-ring:focus-visible, :where([data-timon-in-todo-outcomes]).focus-visible\\:ring-ring:focus-visible {\n--tw-ring-color: hsl(var(--ring))\n}\n:where([data-timon-in-todo-outcomes]) .disabled\\:cursor-not-allowed:disabled, :where([data-timon-in-todo-outcomes]).disabled\\:cursor-not-allowed:disabled {\ncursor: not-allowed\n}\n:where([data-timon-in-todo-outcomes]) .disabled\\:opacity-50:disabled, :where([data-timon-in-todo-outcomes]).disabled\\:opacity-50:disabled {\nopacity: 0.5\n}\n@media (pointer:coarse) {\n:is([data-timon-in-todo-outcomes]) .\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\], :is([data-timon-in-todo-outcomes]).\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\] {\nfont-size: 16px\n}\n}";

// src/outcome-block.tsx
import { createElement as createElement3, useEffect, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-check.js
var CircleCheck = createLucideIcon("CircleCheck", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-help.js
var CircleHelp = createLucideIcon("CircleHelp", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", key: "1u773s" }],
  ["path", { d: "M12 17h.01", key: "p32p05" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-x.js
var CircleX = createLucideIcon("CircleX", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m15 9-6 6", key: "1uzhvr" }],
  ["path", { d: "m9 9 6 6", key: "z0biqf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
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

// src/outcome-block.tsx
import { apiErrorMessage, Button, cn, Input, useTodoDetail } from "@timon/ui";
import { toast } from "@timon/system";

// src/outcome-look.ts
var RESOLUTION_CLASS = {
  fixed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500",
  declined: "border-zinc-500/40 bg-zinc-500/10 text-zinc-400",
  duplicate: "border-slate-500/40 bg-slate-500/10 text-slate-400",
  needs_info: "border-warning/40 bg-warning/10 text-warning",
  in_progress: "border-blue-500/40 bg-blue-500/10 text-blue-400",
  planned: "border-sky-500/40 bg-sky-500/10 text-sky-500"
};

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  fieldResolution: "Ergebnis",
  resolutionHint: "Jede Änderung wird dem Autor in seinem Kanal mit der öffentlichen Notiz mitgeteilt. Klicke auf das aktive Ergebnis, um es zu löschen.",
  resolutionClosesHint: "Dieses Ergebnis schließt auch die Idee. Es wird dem Autor in seinem Kanal mit der öffentlichen Notiz mitgeteilt.",
  fieldDuplicateOf: "Duplikat von",
  duplicateOfInvalid: "Erwartet: TIM-0001 oder SUG-0001.",
  fieldPublicNote: "öffentliche Notiz",
  publicNotePlaceholder: "Ein kurzes Wort an den Autor: was sich geändert hat, was fehlt…",
  publicNoteWarning: "Für den Autor sichtbar, egal woher die Idee kam. Private Details gehören in die Beschreibung.",
  noteOnlyWarning: "Die Notiz wird gespeichert, aber dem Autor nicht mitgeteilt — um ihn zu benachrichtigen, setze gleichzeitig das Ergebnis.",
  resolution: {
    fixed: "Behoben",
    declined: "Abgelehnt",
    duplicate: "Duplikat",
    needs_info: "Infos nötig",
    in_progress: "In Arbeit",
    planned: "Geplant"
  },
  save: "Ergebnis speichern",
  saved: "Ergebnis gespeichert",
  saveError: "Das Ergebnis konnte nicht gespeichert werden"
};

// locales/en.json
var en_default = {
  fieldResolution: "outcome",
  resolutionHint: "Each change is announced to the author in their channel, with the public note. Click the active outcome to clear it.",
  resolutionClosesHint: "This outcome also closes the idea. It is announced to the author in their channel, with the public note.",
  fieldDuplicateOf: "duplicate of",
  duplicateOfInvalid: "Expected TIM-0001 or SUG-0001.",
  fieldPublicNote: "public note",
  publicNotePlaceholder: "A short word for the author: what changed, what is missing…",
  publicNoteWarning: "Visible to the author, wherever the idea came from. Keep private details in the description.",
  noteOnlyWarning: "The note will be saved but not announced to the author — to notify them, set the outcome at the same time.",
  resolution: {
    fixed: "Fixed",
    declined: "Declined",
    duplicate: "Duplicate",
    needs_info: "Needs info",
    in_progress: "In progress",
    planned: "Planned"
  },
  save: "Save outcome",
  saved: "Outcome saved",
  saveError: "Could not save the outcome"
};

// locales/es.json
var es_default = {
  fieldResolution: "resultado",
  resolutionHint: "Cada cambio se comunica al autor en su canal, junto con la nota pública. Haz clic en el resultado activo para quitarlo.",
  resolutionClosesHint: "Este resultado también cierra la idea. Se comunica al autor en su canal, junto con la nota pública.",
  fieldDuplicateOf: "duplicado de",
  duplicateOfInvalid: "Se esperaba TIM-0001 o SUG-0001.",
  fieldPublicNote: "nota pública",
  publicNotePlaceholder: "Unas palabras para el autor: qué cambió, qué falta…",
  publicNoteWarning: "Visible para el autor, venga de donde venga la idea. Deja los detalles privados en la descripción.",
  noteOnlyWarning: "La nota se guardará pero no se comunicará al autor: para avisarle, establece el resultado al mismo tiempo.",
  resolution: {
    fixed: "Corregido",
    declined: "Rechazado",
    duplicate: "Duplicado",
    needs_info: "Falta información",
    in_progress: "En curso",
    planned: "Planificado"
  },
  save: "Guardar resultado",
  saved: "Resultado guardado",
  saveError: "No se pudo guardar el resultado"
};

// locales/fr.json
var fr_default = {
  fieldResolution: "issue",
  resolutionHint: "Chaque changement est annoncé à l’auteur sur son canal, avec la note publique. Clique l’issue active pour l’effacer.",
  resolutionClosesHint: "Cette issue ferme aussi l’idée. Elle est annoncée à l’auteur sur son canal, avec la note publique.",
  fieldDuplicateOf: "doublon de",
  duplicateOfInvalid: "Attendu : TIM-0001 ou SUG-0001.",
  fieldPublicNote: "note publique",
  publicNotePlaceholder: "Un mot pour l’auteur : ce qui change, ce qui manque…",
  publicNoteWarning: "Visible de l’auteur, là d’où vient l’idée. Garde le privé dans la description.",
  noteOnlyWarning: "La note sera enregistrée mais pas annoncée à l’auteur — pour le notifier, change l’issue en même temps.",
  resolution: {
    fixed: "Corrigée",
    declined: "Refusée",
    duplicate: "Doublon",
    needs_info: "Besoin d’infos",
    in_progress: "Prise en charge",
    planned: "Planifiée"
  },
  save: "Enregistrer l’issue",
  saved: "Issue enregistrée",
  saveError: "Impossible d’enregistrer l’issue"
};

// locales/it.json
var it_default = {
  fieldResolution: "esito",
  resolutionHint: "Ogni modifica viene comunicata all’autore nel suo canale, con la nota pubblica. Clicca sull’esito attivo per cancellarlo.",
  resolutionClosesHint: "Questo esito chiude anche l’idea. Viene comunicato all’autore nel suo canale, con la nota pubblica.",
  fieldDuplicateOf: "duplicato di",
  duplicateOfInvalid: "Atteso TIM-0001 o SUG-0001.",
  fieldPublicNote: "nota pubblica",
  publicNotePlaceholder: "Due parole per l’autore: cosa è cambiato, cosa manca…",
  publicNoteWarning: "Visibile all’autore, da qualunque parte provenga l’idea. Tieni i dettagli privati nella descrizione.",
  noteOnlyWarning: "La nota verrà salvata ma non comunicata all’autore: per avvisarlo, imposta anche l’esito.",
  resolution: {
    fixed: "Risolto",
    declined: "Rifiutato",
    duplicate: "Duplicato",
    needs_info: "Servono info",
    in_progress: "In corso",
    planned: "Pianificato"
  },
  save: "Salva l’esito",
  saved: "Esito salvato",
  saveError: "Impossibile salvare l’esito"
};

// locales/ja.json
var ja_default = {
  fieldResolution: "結果",
  resolutionHint: "変更のたびに、公開メモとともに作成者のチャネルで通知されます。有効な結果をクリックするとクリアされます。",
  resolutionClosesHint: "この結果はアイデアをクローズもします。公開メモとともに作成者のチャネルで通知されます。",
  fieldDuplicateOf: "重複元",
  duplicateOfInvalid: "TIM-0001 または SUG-0001 の形式で入力してください。",
  fieldPublicNote: "公開メモ",
  publicNotePlaceholder: "作成者への短いひとこと: 何が変わったか、何が足りないか…",
  publicNoteWarning: "アイデアの出所にかかわらず作成者に表示されます。非公開の詳細は説明欄に書いてください。",
  noteOnlyWarning: "メモは保存されますが作成者には通知されません — 通知するには、同時に結果を設定してください。",
  resolution: {
    fixed: "修正済み",
    declined: "見送り",
    duplicate: "重複",
    needs_info: "情報が必要",
    in_progress: "進行中",
    planned: "予定"
  },
  save: "結果を保存",
  saved: "結果を保存しました",
  saveError: "結果を保存できませんでした"
};

// locales/ko.json
var ko_default = {
  fieldResolution: "결과",
  resolutionHint: "변경할 때마다 공개 메모와 함께 작성자의 채널로 알립니다. 활성화된 결과를 클릭하면 지워집니다.",
  resolutionClosesHint: "이 결과는 아이디어도 닫습니다. 공개 메모와 함께 작성자의 채널로 알립니다.",
  fieldDuplicateOf: "중복 대상",
  duplicateOfInvalid: "TIM-0001 또는 SUG-0001 형식이어야 합니다.",
  fieldPublicNote: "공개 메모",
  publicNotePlaceholder: "작성자에게 남길 짧은 한마디: 바뀐 점, 부족한 점…",
  publicNoteWarning: "아이디어의 출처와 상관없이 작성자에게 표시됩니다. 비공개 내용은 설명에 적으세요.",
  noteOnlyWarning: "메모는 저장되지만 작성자에게 알려지지 않습니다 — 알리려면 결과를 함께 설정하세요.",
  resolution: {
    fixed: "수정됨",
    declined: "거절됨",
    duplicate: "중복",
    needs_info: "정보 필요",
    in_progress: "진행 중",
    planned: "계획됨"
  },
  save: "결과 저장",
  saved: "결과가 저장되었습니다",
  saveError: "결과를 저장할 수 없습니다"
};

// locales/nl.json
var nl_default = {
  fieldResolution: "uitkomst",
  resolutionHint: "Elke wijziging wordt de auteur in zijn kanaal gemeld, met de openbare notitie. Klik op de actieve uitkomst om haar te wissen.",
  resolutionClosesHint: "Deze uitkomst sluit ook het idee. Ze wordt de auteur in zijn kanaal gemeld, met de openbare notitie.",
  fieldDuplicateOf: "duplicaat van",
  duplicateOfInvalid: "Verwacht: TIM-0001 of SUG-0001.",
  fieldPublicNote: "openbare notitie",
  publicNotePlaceholder: "Een kort woord voor de auteur: wat er is veranderd, wat ontbreekt…",
  publicNoteWarning: "Zichtbaar voor de auteur, waar het idee ook vandaan kwam. Houd privédetails in de beschrijving.",
  noteOnlyWarning: "De notitie wordt opgeslagen maar niet aan de auteur gemeld — stel tegelijk de uitkomst in om hem te verwittigen.",
  resolution: {
    fixed: "Opgelost",
    declined: "Afgewezen",
    duplicate: "Duplicaat",
    needs_info: "Info nodig",
    in_progress: "Bezig",
    planned: "Gepland"
  },
  save: "Uitkomst opslaan",
  saved: "Uitkomst opgeslagen",
  saveError: "De uitkomst kon niet worden opgeslagen"
};

// locales/pl.json
var pl_default = {
  fieldResolution: "rozstrzygnięcie",
  resolutionHint: "Każda zmiana jest ogłaszana autorowi w jego kanale wraz z notatką publiczną. Kliknij aktywne rozstrzygnięcie, aby je wyczyścić.",
  resolutionClosesHint: "To rozstrzygnięcie zamyka też pomysł. Jest ogłaszane autorowi w jego kanale wraz z notatką publiczną.",
  fieldDuplicateOf: "duplikat",
  duplicateOfInvalid: "Oczekiwano TIM-0001 lub SUG-0001.",
  fieldPublicNote: "notatka publiczna",
  publicNotePlaceholder: "Krótka wiadomość dla autora: co się zmieniło, czego brakuje…",
  publicNoteWarning: "Widoczna dla autora, niezależnie od źródła pomysłu. Prywatne szczegóły trzymaj w opisie.",
  noteOnlyWarning: "Notatka zostanie zapisana, ale nie ogłoszona autorowi — aby go powiadomić, ustaw jednocześnie rozstrzygnięcie.",
  resolution: {
    fixed: "Naprawione",
    declined: "Odrzucone",
    duplicate: "Duplikat",
    needs_info: "Potrzeba informacji",
    in_progress: "W toku",
    planned: "Zaplanowane"
  },
  save: "Zapisz rozstrzygnięcie",
  saved: "Rozstrzygnięcie zapisane",
  saveError: "Nie udało się zapisać rozstrzygnięcia"
};

// locales/pt-BR.json
var pt_BR_default = {
  fieldResolution: "resultado",
  resolutionHint: "Cada alteração é comunicada ao autor no canal dele, com a nota pública. Clique no resultado ativo para limpá-lo.",
  resolutionClosesHint: "Este resultado também encerra a ideia. Ele é comunicado ao autor no canal dele, com a nota pública.",
  fieldDuplicateOf: "duplicata de",
  duplicateOfInvalid: "Esperado TIM-0001 ou SUG-0001.",
  fieldPublicNote: "nota pública",
  publicNotePlaceholder: "Uma palavra curta para o autor: o que mudou, o que falta…",
  publicNoteWarning: "Visível ao autor, seja qual for a origem da ideia. Mantenha detalhes privados na descrição.",
  noteOnlyWarning: "A nota será salva, mas não comunicada ao autor: para notificá-lo, defina o resultado ao mesmo tempo.",
  resolution: {
    fixed: "Corrigido",
    declined: "Recusado",
    duplicate: "Duplicata",
    needs_info: "Precisa de info",
    in_progress: "Em andamento",
    planned: "Planejado"
  },
  save: "Salvar resultado",
  saved: "Resultado salvo",
  saveError: "Não foi possível salvar o resultado"
};

// locales/zh-CN.json
var zh_CN_default = {
  fieldResolution: "处理结果",
  resolutionHint: "每次变更都会连同公开备注一起通知作者，发送到其所在的频道。点击当前选中的结果可将其清除。",
  resolutionClosesHint: "此结果也会关闭该想法，并连同公开备注一起发送到作者所在的频道。",
  fieldDuplicateOf: "重复项编号",
  duplicateOfInvalid: "请输入 TIM-0001 或 SUG-0001 格式的编号。",
  fieldPublicNote: "公开备注",
  publicNotePlaceholder: "给作者留句话：改了什么、还缺什么…",
  publicNoteWarning: "无论想法来自哪里，作者都能看到这条备注。请将不宜公开的细节留在描述中。",
  noteOnlyWarning: "备注会保存，但不会通知作者。如需通知作者，请同时设置处理结果。",
  resolution: {
    fixed: "已修复",
    declined: "不采纳",
    duplicate: "重复",
    needs_info: "需要补充信息",
    in_progress: "进行中",
    planned: "已计划"
  },
  save: "保存处理结果",
  saved: "处理结果已保存",
  saveError: "无法保存处理结果"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/vocabulary.ts
var TODO_RESOLUTIONS = ["fixed", "declined", "duplicate", "needs_info", "in_progress", "planned"];
var CLOSING_TODO_RESOLUTIONS = ["fixed", "declined", "duplicate"];
var TODO_PUBLIC_NOTE_MAX = 500;
var TODO_DUPLICATE_OF_RE = /^(TIM|SUG)-\d{4,6}$/;

// src/outcome-block.tsx
var TEXTAREA = "flex min-h-[60px] w-full rounded-md border border-input bg-field/40 px-3 py-2 text-[12.5px] shadow-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [@media_(pointer:coarse)]:text-[16px]";
var RESOLUTION_ICON = {
  fixed: CircleCheck,
  declined: CircleX,
  duplicate: Copy,
  needs_info: CircleHelp,
  in_progress: Hammer,
  planned: CalendarClock
};
function Champ({ label, children }) {
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement3("span", { className: "text-[11px] font-medium text-muted-foreground first-letter:uppercase" }, label), /* @__PURE__ */ createElement3("div", { className: "text-[12.5px] text-foreground" }, children));
}
function ResolutionPicker({ value, onChange }) {
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-1.5" }, TODO_RESOLUTIONS.map((resolution) => {
    const Icon2 = RESOLUTION_ICON[resolution];
    const active = resolution === value;
    return /* @__PURE__ */ createElement3(
      "button",
      {
        key: resolution,
        type: "button",
        "aria-pressed": active,
        onClick: () => onChange(active ? null : resolution),
        className: cn(
          "inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[10.5px] font-medium leading-4 transition-opacity",
          active ? RESOLUTION_CLASS[resolution] : "border-border bg-transparent text-muted-foreground/70 opacity-70 hover:opacity-100"
        )
      },
      /* @__PURE__ */ createElement3(Icon2, { className: "size-3", "aria-hidden": true }),
      t(`resolution.${resolution}`)
    );
  }));
}
function OutcomeBlock() {
  const detail = useTodoDetail();
  const id = detail?.item.id;
  const [enabled, setEnabled] = useState(false);
  const [stored, setStored] = useState(null);
  const [resolution, setResolution] = useState(null);
  const [publicNote, setPublicNote] = useState("");
  const [duplicateOf, setDuplicateOf] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setStored(null);
    if (id === void 0) return;
    let alive = true;
    void (async () => {
      try {
        const config = await fetch("/api/ui/todo-outcomes/config");
        const on = config.ok && (await config.json()).enabled === true;
        if (!alive) return;
        setEnabled(on);
        if (!on) return;
        const r = await fetch(`/api/ui/todo-outcomes/outcome/${id}`);
        if (!r.ok || !alive) return;
        const { outcome } = await r.json();
        if (!alive) return;
        setStored(outcome);
        setResolution(outcome.resolution);
        setPublicNote(outcome.public_note ?? "");
        setDuplicateOf(outcome.duplicate_of ?? "");
      } catch {
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);
  if (!detail || !enabled || !stored) return null;
  const duplicateRef = resolution === "duplicate" ? duplicateOf.trim().toUpperCase() || null : null;
  const noteValue = publicNote.trim() || null;
  const resolutionChanged = resolution !== stored.resolution;
  const noteChanged = noteValue !== stored.public_note;
  const duplicateChanged = duplicateRef !== stored.duplicate_of;
  const duplicateInvalid = duplicateRef !== null && !TODO_DUPLICATE_OF_RE.test(duplicateRef);
  const noteTooLong = noteValue !== null && noteValue.length > TODO_PUBLIC_NOTE_MAX;
  const changed = resolutionChanged || noteChanged || duplicateChanged;
  const noteOnlyWarning = !resolutionChanged && resolution !== null && noteChanged;
  const save = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/ui/project-todo/${detail.item.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          // Only sent when changed: a new outcome is announced to the author.
          ...resolutionChanged ? { resolution } : {},
          ...noteChanged ? { public_note: noteValue } : {},
          ...duplicateChanged && resolution === "duplicate" ? { duplicate_of: duplicateRef } : {}
        })
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(apiErrorMessage(j, { status: r.status }));
      }
      setStored({ resolution, public_note: noteValue, duplicate_of: duplicateRef });
      await detail.saved();
      toast.success(t("saved"));
    } catch (err) {
      toast.error(t("saveError"), { description: String(err.message) });
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-3" }, /* @__PURE__ */ createElement3(Champ, { label: t("fieldResolution") }, /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement3(ResolutionPicker, { value: resolution, onChange: setResolution }), /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground" }, resolution && CLOSING_TODO_RESOLUTIONS.includes(resolution) ? t("resolutionClosesHint") : t("resolutionHint")))), resolution === "duplicate" && /* @__PURE__ */ createElement3(Champ, { label: t("fieldDuplicateOf") }, /* @__PURE__ */ createElement3(
    Input,
    {
      value: duplicateOf,
      onChange: (e) => setDuplicateOf(e.target.value),
      placeholder: "TIM-0001",
      "aria-invalid": duplicateInvalid,
      className: cn("h-8 w-40 text-[12px]", duplicateInvalid && "border-destructive")
    }
  ), duplicateInvalid && /* @__PURE__ */ createElement3("span", { className: "mt-1 block text-[11px] text-destructive" }, t("duplicateOfInvalid"))), /* @__PURE__ */ createElement3(Champ, { label: t("fieldPublicNote") }, /* @__PURE__ */ createElement3(
    "textarea",
    {
      value: publicNote,
      onChange: (e) => setPublicNote(e.target.value),
      rows: 3,
      placeholder: t("publicNotePlaceholder"),
      "aria-invalid": noteTooLong,
      className: cn(TEXTAREA, noteTooLong && "border-destructive")
    }
  ), /* @__PURE__ */ createElement3("div", { className: "mt-1 flex items-baseline justify-between gap-3 text-[11px]" }, /* @__PURE__ */ createElement3("span", { className: "text-warning" }, t("publicNoteWarning")), /* @__PURE__ */ createElement3("span", { className: cn("shrink-0 tabular-nums", noteTooLong ? "text-destructive" : "text-muted-foreground") }, (noteValue ?? "").length, "/", TODO_PUBLIC_NOTE_MAX)), noteOnlyWarning && /* @__PURE__ */ createElement3("span", { className: "mt-0.5 block text-[11px] text-warning" }, t("noteOnlyWarning"))), /* @__PURE__ */ createElement3("div", { className: "flex justify-end" }, /* @__PURE__ */ createElement3(Button, { size: "sm", variant: "secondary", onClick: () => void save(), disabled: !changed || busy || duplicateInvalid || noteTooLong }, t("save"))));
}

// src/client.tsx
var PLUGIN = "todo-outcomes";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.slots.register({ slot: "kanban.todo.detail", order: 10 }, scopedToPackage(PLUGIN, OutcomeBlock));
}
export {
  apply
};
