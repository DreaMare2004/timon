// src/client.tsx
import { createElement as createElement4, Fragment, useEffect as useEffect2, useRef as useRef2, useState as useState2 } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-left.js
var ArrowLeft = createLucideIcon("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/crosshair.js
var Crosshair = createLucideIcon("Crosshair", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "22", x2: "18", y1: "12", y2: "12", key: "l9bcsi" }],
  ["line", { x1: "6", x2: "2", y1: "12", y2: "12", key: "13hhkx" }],
  ["line", { x1: "12", x2: "12", y1: "6", y2: "2", key: "10w3f3" }],
  ["line", { x1: "12", x2: "12", y1: "22", y2: "18", key: "15g9kq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/image.js
var Image = createLucideIcon("Image", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2", key: "1m3agn" }],
  ["circle", { cx: "9", cy: "9", r: "2", key: "af1f0g" }],
  ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", key: "1xmnt7" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/message-square-text.js
var MessageSquareText = createLucideIcon("MessageSquareText", [
  ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", key: "1lielz" }],
  ["path", { d: "M13 8H7", key: "14i4kc" }],
  ["path", { d: "M17 12H7", key: "16if0g" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/triangle-alert.js
var TriangleAlert = createLucideIcon("TriangleAlert", [
  [
    "path",
    {
      d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
      key: "wmoenq"
    }
  ],
  ["path", { d: "M12 9v4", key: "juzpu7" }],
  ["path", { d: "M12 17h.01", key: "p32p05" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/client.tsx
import { cn as cn2, useBrowserAnnotations, useBrowserChrome, useBrowserSurface } from "@timon/ui";
import {
  announceBrowserAnnotationsPosted,
  annotationElementLabel,
  annotationPageLabel,
  installPackageStyles,
  newestBrowserAnnotation,
  readAnnotationAttachment,
  scopedToPackage,
  sseOn,
  updateBrowserAnnotationState
} from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-browser-annotations]) .sr-only, :where([data-timon-in-browser-annotations]).sr-only {\nposition: absolute;\nwidth: 1px;\nheight: 1px;\npadding: 0;\nmargin: -1px;\noverflow: hidden;\nclip: rect(0, 0, 0, 0);\nwhite-space: nowrap;\nborder-width: 0\n}\n:where([data-timon-in-browser-annotations]) .pointer-events-none, :where([data-timon-in-browser-annotations]).pointer-events-none {\npointer-events: none\n}\n:where([data-timon-in-browser-annotations]) .pointer-events-auto, :where([data-timon-in-browser-annotations]).pointer-events-auto {\npointer-events: auto\n}\n:where([data-timon-in-browser-annotations]) .visible, :where([data-timon-in-browser-annotations]).visible {\nvisibility: visible\n}\n:where([data-timon-in-browser-annotations]) .absolute, :where([data-timon-in-browser-annotations]).absolute {\nposition: absolute\n}\n:where([data-timon-in-browser-annotations]) .inset-0, :where([data-timon-in-browser-annotations]).inset-0 {\ninset: 0px\n}\n:where([data-timon-in-browser-annotations]) .z-10, :where([data-timon-in-browser-annotations]).z-10 {\nz-index: 10\n}\n:where([data-timon-in-browser-annotations]) .z-\\[5\\], :where([data-timon-in-browser-annotations]).z-\\[5\\] {\nz-index: 5\n}\n:where([data-timon-in-browser-annotations]) .mt-0\\.5, :where([data-timon-in-browser-annotations]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) .block, :where([data-timon-in-browser-annotations]).block {\ndisplay: block\n}\n:where([data-timon-in-browser-annotations]) .flex, :where([data-timon-in-browser-annotations]).flex {\ndisplay: flex\n}\n:where([data-timon-in-browser-annotations]) .inline-flex, :where([data-timon-in-browser-annotations]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-browser-annotations]) .grid, :where([data-timon-in-browser-annotations]).grid {\ndisplay: grid\n}\n:where([data-timon-in-browser-annotations]) .size-3, :where([data-timon-in-browser-annotations]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-browser-annotations]) .size-3\\.5, :where([data-timon-in-browser-annotations]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-browser-annotations]) .size-4, :where([data-timon-in-browser-annotations]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-browser-annotations]) .size-5, :where([data-timon-in-browser-annotations]).size-5 {\nwidth: 1.25rem;\nheight: 1.25rem\n}\n:where([data-timon-in-browser-annotations]) .max-h-40, :where([data-timon-in-browser-annotations]).max-h-40 {\nmax-height: 10rem\n}\n:where([data-timon-in-browser-annotations]) .min-h-\\[3rem\\], :where([data-timon-in-browser-annotations]).min-h-\\[3rem\\] {\nmin-height: 3rem\n}\n:where([data-timon-in-browser-annotations]) .min-h-full, :where([data-timon-in-browser-annotations]).min-h-full {\nmin-height: 100%\n}\n:where([data-timon-in-browser-annotations]) .w-full, :where([data-timon-in-browser-annotations]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-browser-annotations]) .min-w-0, :where([data-timon-in-browser-annotations]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-browser-annotations]) .max-w-\\[12rem\\], :where([data-timon-in-browser-annotations]).max-w-\\[12rem\\] {\nmax-width: 12rem\n}\n:where([data-timon-in-browser-annotations]) .max-w-full, :where([data-timon-in-browser-annotations]).max-w-full {\nmax-width: 100%\n}\n:where([data-timon-in-browser-annotations]) .flex-1, :where([data-timon-in-browser-annotations]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-browser-annotations]) .shrink-0, :where([data-timon-in-browser-annotations]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-browser-annotations]) .transform, :where([data-timon-in-browser-annotations]).transform {\ntransform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-browser-annotations]) .animate-spin, :where([data-timon-in-browser-annotations]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-browser-annotations]) .cursor-crosshair, :where([data-timon-in-browser-annotations]).cursor-crosshair {\ncursor: crosshair\n}\n:where([data-timon-in-browser-annotations]) .resize-none, :where([data-timon-in-browser-annotations]).resize-none {\nresize: none\n}\n:where([data-timon-in-browser-annotations]) .grid-cols-\\[auto_1fr\\], :where([data-timon-in-browser-annotations]).grid-cols-\\[auto_1fr\\] {\ngrid-template-columns: auto 1fr\n}\n:where([data-timon-in-browser-annotations]) .flex-col, :where([data-timon-in-browser-annotations]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-browser-annotations]) .flex-wrap, :where([data-timon-in-browser-annotations]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-browser-annotations]) .items-start, :where([data-timon-in-browser-annotations]).items-start {\nalign-items: flex-start\n}\n:where([data-timon-in-browser-annotations]) .items-center, :where([data-timon-in-browser-annotations]).items-center {\nalign-items: center\n}\n:where([data-timon-in-browser-annotations]) .justify-center, :where([data-timon-in-browser-annotations]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-browser-annotations]) .gap-0\\.5, :where([data-timon-in-browser-annotations]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) .gap-1, :where([data-timon-in-browser-annotations]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-browser-annotations]) .gap-1\\.5, :where([data-timon-in-browser-annotations]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-browser-annotations]) .gap-2, :where([data-timon-in-browser-annotations]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-browser-annotations]) .gap-3, :where([data-timon-in-browser-annotations]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-browser-annotations]) .gap-x-2, :where([data-timon-in-browser-annotations]).gap-x-2 {\ncolumn-gap: 0.5rem\n}\n:where([data-timon-in-browser-annotations]) .gap-y-0\\.5, :where([data-timon-in-browser-annotations]).gap-y-0\\.5 {\nrow-gap: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) :is(.space-y-1 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-annotations]):is(.space-y-1 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-annotations]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-annotations]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-annotations]) :is(.space-y-4 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-annotations]):is(.space-y-4 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-annotations]) .truncate, :where([data-timon-in-browser-annotations]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-browser-annotations]) .whitespace-pre-wrap, :where([data-timon-in-browser-annotations]).whitespace-pre-wrap {\nwhite-space: pre-wrap\n}\n:where([data-timon-in-browser-annotations]) .break-all, :where([data-timon-in-browser-annotations]).break-all {\nword-break: break-all\n}\n:where([data-timon-in-browser-annotations]) .rounded-full, :where([data-timon-in-browser-annotations]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-browser-annotations]) .rounded-lg, :where([data-timon-in-browser-annotations]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-browser-annotations]) .rounded-md, :where([data-timon-in-browser-annotations]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-browser-annotations]) .rounded-sm, :where([data-timon-in-browser-annotations]).rounded-sm {\nborder-radius: calc(var(--radius) * 0.6)\n}\n:where([data-timon-in-browser-annotations]) .rounded-xl, :where([data-timon-in-browser-annotations]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-browser-annotations]) .bg-background, :where([data-timon-in-browser-annotations]).bg-background {\nbackground-color: hsl(var(--background))\n}\n:where([data-timon-in-browser-annotations]) .bg-destructive\\/10, :where([data-timon-in-browser-annotations]).bg-destructive\\/10 {\nbackground-color: hsl(var(--destructive) / 0.1)\n}\n:where([data-timon-in-browser-annotations]) .bg-emerald-500\\/10, :where([data-timon-in-browser-annotations]).bg-emerald-500\\/10 {\nbackground-color: rgb(16 185 129 / 0.1)\n}\n:where([data-timon-in-browser-annotations]) .bg-field-page, :where([data-timon-in-browser-annotations]).bg-field-page {\n--tw-bg-opacity: 1;\nbackground-color: hsl(var(--field, var(--background)) / var(--field-alpha, var(--tw-bg-opacity, 1)))\n}\n:where([data-timon-in-browser-annotations]) .bg-muted, :where([data-timon-in-browser-annotations]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-browser-annotations]) .bg-muted\\/40, :where([data-timon-in-browser-annotations]).bg-muted\\/40 {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-browser-annotations]) .bg-popover, :where([data-timon-in-browser-annotations]).bg-popover {\nbackground-color: hsl(var(--popover))\n}\n:where([data-timon-in-browser-annotations]) .bg-primary, :where([data-timon-in-browser-annotations]).bg-primary {\nbackground-color: hsl(var(--primary))\n}\n:where([data-timon-in-browser-annotations]) .bg-primary\\/10, :where([data-timon-in-browser-annotations]).bg-primary\\/10 {\nbackground-color: hsl(var(--primary) / 0.1)\n}\n:where([data-timon-in-browser-annotations]) .bg-warning\\/10, :where([data-timon-in-browser-annotations]).bg-warning\\/10 {\nbackground-color: hsl(var(--warning) / 0.1)\n}\n:where([data-timon-in-browser-annotations]) .object-contain, :where([data-timon-in-browser-annotations]).object-contain {\nobject-fit: contain\n}\n:where([data-timon-in-browser-annotations]) .p-1, :where([data-timon-in-browser-annotations]).p-1 {\npadding: 0.25rem\n}\n:where([data-timon-in-browser-annotations]) .p-1\\.5, :where([data-timon-in-browser-annotations]).p-1\\.5 {\npadding: 0.375rem\n}\n:where([data-timon-in-browser-annotations]) .p-2\\.5, :where([data-timon-in-browser-annotations]).p-2\\.5 {\npadding: 0.625rem\n}\n:where([data-timon-in-browser-annotations]) .p-3, :where([data-timon-in-browser-annotations]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-browser-annotations]) .px-1\\.5, :where([data-timon-in-browser-annotations]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-browser-annotations]) .px-2, :where([data-timon-in-browser-annotations]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-browser-annotations]) .py-0\\.5, :where([data-timon-in-browser-annotations]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) .py-1, :where([data-timon-in-browser-annotations]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-browser-annotations]) .py-1\\.5, :where([data-timon-in-browser-annotations]).py-1\\.5 {\npadding-top: 0.375rem;\npadding-bottom: 0.375rem\n}\n:where([data-timon-in-browser-annotations]) .pl-0\\.5, :where([data-timon-in-browser-annotations]).pl-0\\.5 {\npadding-left: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) .pl-2, :where([data-timon-in-browser-annotations]).pl-2 {\npadding-left: 0.5rem\n}\n:where([data-timon-in-browser-annotations]) .pr-0\\.5, :where([data-timon-in-browser-annotations]).pr-0\\.5 {\npadding-right: 0.125rem\n}\n:where([data-timon-in-browser-annotations]) .text-left, :where([data-timon-in-browser-annotations]).text-left {\ntext-align: left\n}\n:where([data-timon-in-browser-annotations]) .font-mono, :where([data-timon-in-browser-annotations]).font-mono {\nfont-family: var(--font-mono), ui-monospace, monospace\n}\n:where([data-timon-in-browser-annotations]) .text-\\[10px\\], :where([data-timon-in-browser-annotations]).text-\\[10px\\] {\nfont-size: 10px\n}\n:where([data-timon-in-browser-annotations]) .text-\\[11px\\], :where([data-timon-in-browser-annotations]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-browser-annotations]) .text-sm, :where([data-timon-in-browser-annotations]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-browser-annotations]) .text-xs, :where([data-timon-in-browser-annotations]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-browser-annotations]) .font-medium, :where([data-timon-in-browser-annotations]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-browser-annotations]) .font-semibold, :where([data-timon-in-browser-annotations]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-browser-annotations]) .italic, :where([data-timon-in-browser-annotations]).italic {\nfont-style: italic\n}\n:where([data-timon-in-browser-annotations]) .tabular-nums, :where([data-timon-in-browser-annotations]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-browser-annotations]) .text-destructive, :where([data-timon-in-browser-annotations]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-browser-annotations]) .text-emerald-700, :where([data-timon-in-browser-annotations]).text-emerald-700 {\n--tw-text-opacity: 1;\ncolor: rgb(4 120 87 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-browser-annotations]) .text-foreground, :where([data-timon-in-browser-annotations]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-browser-annotations]) .text-muted-foreground, :where([data-timon-in-browser-annotations]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-browser-annotations]) .text-popover-foreground, :where([data-timon-in-browser-annotations]).text-popover-foreground {\ncolor: hsl(var(--popover-foreground))\n}\n:where([data-timon-in-browser-annotations]) .text-primary, :where([data-timon-in-browser-annotations]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-browser-annotations]) .text-primary-foreground, :where([data-timon-in-browser-annotations]).text-primary-foreground {\ncolor: hsl(var(--primary-foreground))\n}\n:where([data-timon-in-browser-annotations]) .text-primary\\/60, :where([data-timon-in-browser-annotations]).text-primary\\/60 {\ncolor: hsl(var(--primary) / 0.6)\n}\n:where([data-timon-in-browser-annotations]) .text-warning, :where([data-timon-in-browser-annotations]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-browser-annotations]) .shadow-md, :where([data-timon-in-browser-annotations]).shadow-md {\n--tw-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);\n--tw-shadow-colored: 0 4px 6px -1px var(--tw-shadow-color), 0 2px 4px -2px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-browser-annotations]) .shadow-xl, :where([data-timon-in-browser-annotations]).shadow-xl {\n--tw-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);\n--tw-shadow-colored: 0 20px 25px -5px var(--tw-shadow-color), 0 8px 10px -6px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-browser-annotations]) .outline-none, :where([data-timon-in-browser-annotations]).outline-none {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-browser-annotations]) .ring-1, :where([data-timon-in-browser-annotations]).ring-1 {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-browser-annotations]) .ring-2, :where([data-timon-in-browser-annotations]).ring-2 {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-browser-annotations]) .ring-background, :where([data-timon-in-browser-annotations]).ring-background {\n--tw-ring-color: hsl(var(--background))\n}\n:where([data-timon-in-browser-annotations]) .ring-input, :where([data-timon-in-browser-annotations]).ring-input {\n--tw-ring-color: hsl(var(--input))\n}\n:where([data-timon-in-browser-annotations]) .ring-primary, :where([data-timon-in-browser-annotations]).ring-primary {\n--tw-ring-color: hsl(var(--primary))\n}\n:where([data-timon-in-browser-annotations]) .filter, :where([data-timon-in-browser-annotations]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-browser-annotations]) .hover\\:bg-background\\/60:hover, :where([data-timon-in-browser-annotations]).hover\\:bg-background\\/60:hover {\nbackground-color: hsl(var(--background) / 0.6)\n}\n:where([data-timon-in-browser-annotations]) .hover\\:bg-muted:hover, :where([data-timon-in-browser-annotations]).hover\\:bg-muted:hover {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-browser-annotations]) .hover\\:bg-primary\\/90:hover, :where([data-timon-in-browser-annotations]).hover\\:bg-primary\\/90:hover {\nbackground-color: hsl(var(--primary) / 0.9)\n}\n:where([data-timon-in-browser-annotations]) .hover\\:text-foreground:hover, :where([data-timon-in-browser-annotations]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-browser-annotations]) .focus\\:ring-2:focus, :where([data-timon-in-browser-annotations]).focus\\:ring-2:focus {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-browser-annotations]) .focus\\:ring-ring:focus, :where([data-timon-in-browser-annotations]).focus\\:ring-ring:focus {\n--tw-ring-color: hsl(var(--ring))\n}\n:where([data-timon-in-browser-annotations]) .disabled\\:opacity-40:disabled, :where([data-timon-in-browser-annotations]).disabled\\:opacity-40:disabled {\nopacity: 0.4\n}\n:where([data-timon-in-browser-annotations]) .dark\\:text-emerald-400:is(.dark *), :where([data-timon-in-browser-annotations]).dark\\:text-emerald-400:is(.dark *) {\n--tw-text-opacity: 1;\ncolor: rgb(52 211 153 / var(--tw-text-opacity, 1))\n}\n@media (pointer:coarse) {\n:is([data-timon-in-browser-annotations]) .\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\], :is([data-timon-in-browser-annotations]).\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\] {\nfont-size: 16px\n}\n}";

// src/bubble.tsx
import { createElement as createElement3, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@timon/ui";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  annotate: "Annotieren",
  annotateTitle: "Auf ein Element der Seite zeigen und sagen, was sich ändern soll",
  needsControl: "Nutze den Browser in diesem Fenster zum Annotieren: Ein anderes Gerät steuert ihn",
  annotating: "Annotieren aktiv",
  annotatingTitle: "Klicke auf ein Element, um es zu annotieren; Escape oder Fertig zum Beenden",
  done: "Fertig",
  doneTitle: "Annotationsmodus verlassen",
  close: "Schließen",
  back: "Alle Annotationen",
  empty: "Noch keine Annotation. Drücke ✎ in der Adressleiste und klicke dann auf ein Element der Seite.",
  notOwner: "Nur der Eigentümer dieses Browserprofils kann seine Annotationen lesen.",
  status: {
    draft: "Entwurf",
    pending: "Gesendet",
    resolved: "Erledigt",
    dismissed: "Verworfen"
  },
  noComment: "Noch kein Kommentar",
  showOnPage: "Auf der Seite zeigen",
  delete: "Löschen",
  page: "Seite",
  selector: "Selektor",
  source: "Quelle",
  sourceNotDetected: "nicht erkannt",
  resolvedSummary: "Erledigt: {summary}",
  dismissedReason: "Verworfen: {reason}",
  thumbnailAlt: "Das annotierte Element",
  queue: "{count, plural, one {# Annotation} other {# Annotationen}}",
  history: "Annotationsverlauf",
  sendQueue: "Senden",
  sendQueueTitle: "An {agent} senden, in dieser Unterhaltung",
  noConversation: "Öffne diesen Browser aus einer Unterhaltung, um zu senden.",
  sendOne: "Senden",
  sendOneTitle: "Diese Annotation an {agent} senden, in dieser Unterhaltung",
  bubble: {
    label: "Annotation {n}",
    field: "Was soll sich hier ändern?",
    placeholder: "Was soll sich hier ändern?",
    hint: "Enter fügt hinzu · Umschalt+Enter neue Zeile · Esc bricht ab",
    add: "Hinzufügen",
    save: "Speichern",
    send: "Senden ({count})",
    pin: "Annotation {n}: {comment}",
    cancel: "Abbrechen"
  }
};

// locales/en.json
var en_default = {
  annotate: "Annotate",
  annotateTitle: "Point at an element of the page and say what should change",
  needsControl: "Use the browser from this window to annotate: another device holds it",
  annotating: "Annotating",
  annotatingTitle: "Click an element to annotate it; Escape or Done to finish",
  done: "Done",
  doneTitle: "Leave annotate mode",
  close: "Close",
  back: "All annotations",
  empty: "No annotation yet. Press ✎ in the address bar, then click an element of the page.",
  notOwner: "Only the owner of this browser profile can read its annotations.",
  status: {
    draft: "Draft",
    pending: "Sent",
    resolved: "Resolved",
    dismissed: "Dismissed"
  },
  noComment: "No comment yet",
  showOnPage: "Show on page",
  delete: "Delete",
  page: "Page",
  selector: "Selector",
  source: "Source",
  sourceNotDetected: "not detected",
  resolvedSummary: "Resolved: {summary}",
  dismissedReason: "Dismissed: {reason}",
  thumbnailAlt: "The annotated element",
  queue: "{count, plural, one {# annotation} other {# annotations}}",
  history: "Annotation history",
  sendQueue: "Send",
  sendQueueTitle: "Send them to {agent}, in this conversation",
  noConversation: "Open this browser from a conversation to send.",
  sendOne: "Send",
  sendOneTitle: "Send this annotation to {agent}, in this conversation",
  bubble: {
    label: "Annotation {n}",
    field: "What should change here?",
    placeholder: "What should change here?",
    hint: "Enter adds · Shift+Enter new line · Esc cancels",
    add: "Add",
    save: "Save",
    send: "Send ({count})",
    pin: "Annotation {n}: {comment}",
    cancel: "Cancel"
  }
};

// locales/es.json
var es_default = {
  annotate: "Anotar",
  annotateTitle: "Señala un elemento de la página e indica qué debería cambiar",
  needsControl: "Usa el navegador desde esta ventana para anotar: otro dispositivo lo tiene",
  annotating: "Anotando",
  annotatingTitle: "Haz clic en un elemento para anotarlo; Escape o Listo para terminar",
  done: "Listo",
  doneTitle: "Salir del modo anotación",
  close: "Cerrar",
  back: "Todas las anotaciones",
  empty: "Aún no hay anotaciones. Pulsa ✎ en la barra de direcciones y haz clic en un elemento de la página.",
  notOwner: "Solo el propietario de este perfil de navegador puede leer sus anotaciones.",
  status: {
    draft: "Borrador",
    pending: "Enviada",
    resolved: "Resuelta",
    dismissed: "Descartada"
  },
  noComment: "Aún sin comentario",
  showOnPage: "Mostrar en la página",
  delete: "Eliminar",
  page: "Página",
  selector: "Selector",
  source: "Origen",
  sourceNotDetected: "no detectado",
  resolvedSummary: "Resuelta: {summary}",
  dismissedReason: "Descartada: {reason}",
  thumbnailAlt: "El elemento anotado",
  queue: "{count, plural, one {# anotación} other {# anotaciones}}",
  history: "Historial de anotaciones",
  sendQueue: "Enviar",
  sendQueueTitle: "Enviarlas a {agent}, en esta conversación",
  noConversation: "Abre este navegador desde una conversación para enviar.",
  sendOne: "Enviar",
  sendOneTitle: "Enviar esta anotación a {agent}, en esta conversación",
  bubble: {
    label: "Anotación {n}",
    field: "¿Qué debería cambiar aquí?",
    placeholder: "¿Qué debería cambiar aquí?",
    hint: "Enter añade · Shift+Enter nueva línea · Esc cancela",
    add: "Añadir",
    save: "Guardar",
    send: "Enviar ({count})",
    pin: "Anotación {n}: {comment}",
    cancel: "Cancelar"
  }
};

// locales/fr.json
var fr_default = {
  annotate: "Annoter",
  annotateTitle: "Désigner un élément de la page et dire ce qui doit changer",
  needsControl: "Utilisez le navigateur depuis cette fenêtre pour annoter : un autre appareil le contrôle",
  annotating: "Annotation",
  annotatingTitle: "Cliquez sur un élément pour l'annoter ; Échap ou Terminer pour finir",
  done: "Terminer",
  doneTitle: "Quitter le mode Annoter",
  close: "Fermer",
  back: "Toutes les annotations",
  empty: "Aucune annotation. Appuyez sur ✎ dans la barre d'adresse, puis cliquez sur un élément de la page.",
  notOwner: "Seul le propriétaire de ce profil de navigateur peut lire ses annotations.",
  status: {
    draft: "Brouillon",
    pending: "Envoyée",
    resolved: "Résolue",
    dismissed: "Écartée"
  },
  noComment: "Pas encore de commentaire",
  showOnPage: "Montrer sur la page",
  delete: "Supprimer",
  page: "Page",
  selector: "Sélecteur",
  source: "Source",
  sourceNotDetected: "non détectée",
  resolvedSummary: "Résolue : {summary}",
  dismissedReason: "Écartée : {reason}",
  thumbnailAlt: "L'élément annoté",
  queue: "{count, plural, one {# annotation} other {# annotations}}",
  history: "Historique des annotations",
  sendQueue: "Envoyer",
  sendQueueTitle: "Les envoyer à {agent}, dans cette conversation",
  noConversation: "Ouvrez ce navigateur depuis une conversation pour envoyer.",
  sendOne: "Envoyer",
  sendOneTitle: "Envoyer cette annotation à {agent}, dans cette conversation",
  bubble: {
    label: "Annotation {n}",
    field: "Que faut-il changer ici ?",
    placeholder: "Que faut-il changer ici ?",
    hint: "Entrée ajoute · Maj+Entrée à la ligne · Échap annule",
    add: "Ajouter",
    save: "Enregistrer",
    send: "Envoyer ({count})",
    pin: "Annotation {n} : {comment}",
    cancel: "Annuler"
  }
};

// locales/it.json
var it_default = {
  annotate: "Annota",
  annotateTitle: "Indica un elemento della pagina e di’ cosa dovrebbe cambiare",
  needsControl: "Usa il browser da questa finestra per annotare: un altro dispositivo lo sta usando",
  annotating: "Annotazione",
  annotatingTitle: "Fai clic su un elemento per annotarlo; Esc o Fatto per terminare",
  done: "Fatto",
  doneTitle: "Esci dalla modalità annotazione",
  close: "Chiudi",
  back: "Tutte le annotazioni",
  empty: "Ancora nessuna annotazione. Premi ✎ nella barra degli indirizzi, poi fai clic su un elemento della pagina.",
  notOwner: "Solo il proprietario di questo profilo del browser può leggere le sue annotazioni.",
  status: {
    draft: "Bozza",
    pending: "Inviata",
    resolved: "Risolta",
    dismissed: "Ignorata"
  },
  noComment: "Ancora nessun commento",
  showOnPage: "Mostra nella pagina",
  delete: "Elimina",
  page: "Pagina",
  selector: "Selettore",
  source: "Sorgente",
  sourceNotDetected: "non rilevata",
  resolvedSummary: "Risolta: {summary}",
  dismissedReason: "Ignorata: {reason}",
  thumbnailAlt: "L’elemento annotato",
  queue: "{count, plural, one {# annotazione} other {# annotazioni}}",
  history: "Cronologia delle annotazioni",
  sendQueue: "Invia",
  sendQueueTitle: "Inviale a {agent}, in questa conversazione",
  noConversation: "Apri questo browser da una conversazione per inviare.",
  sendOne: "Invia",
  sendOneTitle: "Invia questa annotazione a {agent}, in questa conversazione",
  bubble: {
    label: "Annotazione {n}",
    field: "Cosa dovrebbe cambiare qui?",
    placeholder: "Cosa dovrebbe cambiare qui?",
    hint: "Enter aggiunge · Shift+Enter a capo · Esc annulla",
    add: "Aggiungi",
    save: "Salva",
    send: "Invia ({count})",
    pin: "Annotazione {n}: {comment}",
    cancel: "Annulla"
  }
};

// locales/ja.json
var ja_default = {
  annotate: "注釈",
  annotateTitle: "ページの要素を指して、何を変えるべきかを伝えます",
  needsControl: "注釈を付けるにはこのウィンドウからブラウザーを操作してください。別のデバイスが操作中です",
  annotating: "注釈中",
  annotatingTitle: "要素をクリックして注釈を付けます。終了するには Escape または「完了」",
  done: "完了",
  doneTitle: "注釈モードを終了",
  close: "閉じる",
  back: "すべての注釈",
  empty: "まだ注釈はありません。アドレスバーの ✎ を押してから、ページの要素をクリックしてください。",
  notOwner: "このブラウザープロファイルの注釈を読めるのは所有者だけです。",
  status: {
    draft: "下書き",
    pending: "送信済み",
    resolved: "解決済み",
    dismissed: "却下"
  },
  noComment: "まだコメントはありません",
  showOnPage: "ページ上で表示",
  delete: "削除",
  page: "ページ",
  selector: "セレクター",
  source: "ソース",
  sourceNotDetected: "検出されませんでした",
  resolvedSummary: "解決済み: {summary}",
  dismissedReason: "却下: {reason}",
  thumbnailAlt: "注釈が付いた要素",
  queue: "注釈 {count} 件",
  history: "注釈の履歴",
  sendQueue: "送信",
  sendQueueTitle: "この会話で {agent} に送信",
  noConversation: "送信するには、会話からこのブラウザーを開いてください。",
  sendOne: "送信",
  sendOneTitle: "この会話でこの注釈を {agent} に送信",
  bubble: {
    label: "注釈 {n}",
    field: "ここで何を変えるべきですか？",
    placeholder: "ここで何を変えるべきですか？",
    hint: "Enter で追加 · Shift+Enter で改行 · Esc でキャンセル",
    add: "追加",
    save: "保存",
    send: "送信 ({count})",
    pin: "注釈 {n}: {comment}",
    cancel: "キャンセル"
  }
};

// locales/ko.json
var ko_default = {
  annotate: "주석",
  annotateTitle: "페이지 요소를 가리키고 무엇을 바꿔야 하는지 말합니다",
  needsControl: "주석을 달려면 이 창에서 브라우저를 사용하세요. 다른 기기가 제어 중입니다",
  annotating: "주석 다는 중",
  annotatingTitle: "요소를 클릭해 주석을 다세요. 끝내려면 Escape 또는 완료",
  done: "완료",
  doneTitle: "주석 모드 종료",
  close: "닫기",
  back: "모든 주석",
  empty: "아직 주석이 없습니다. 주소 표시줄의 ✎를 누른 뒤 페이지 요소를 클릭하세요.",
  notOwner: "이 브라우저 프로필의 주석은 소유자만 읽을 수 있습니다.",
  status: {
    draft: "초안",
    pending: "보냄",
    resolved: "해결됨",
    dismissed: "무시됨"
  },
  noComment: "아직 댓글이 없습니다",
  showOnPage: "페이지에서 보기",
  delete: "삭제",
  page: "페이지",
  selector: "선택자",
  source: "소스",
  sourceNotDetected: "감지되지 않음",
  resolvedSummary: "해결됨: {summary}",
  dismissedReason: "무시됨: {reason}",
  thumbnailAlt: "주석이 달린 요소",
  queue: "주석 {count}개",
  history: "주석 기록",
  sendQueue: "보내기",
  sendQueueTitle: "이 대화에서 {agent}에게 보내기",
  noConversation: "보내려면 대화에서 이 브라우저를 여세요.",
  sendOne: "보내기",
  sendOneTitle: "이 대화에서 이 주석을 {agent}에게 보내기",
  bubble: {
    label: "주석 {n}",
    field: "여기서 무엇을 바꿔야 하나요?",
    placeholder: "여기서 무엇을 바꿔야 하나요?",
    hint: "Enter 추가 · Shift+Enter 줄 바꿈 · Esc 취소",
    add: "추가",
    save: "저장",
    send: "보내기 ({count})",
    pin: "주석 {n}: {comment}",
    cancel: "취소"
  }
};

// locales/nl.json
var nl_default = {
  annotate: "Annoteren",
  annotateTitle: "Wijs een element van de pagina aan en zeg wat er moet veranderen",
  needsControl: "Gebruik de browser vanuit dit venster om te annoteren: een ander apparaat bestuurt hem",
  annotating: "Annoteren",
  annotatingTitle: "Klik op een element om het te annoteren; Escape of Klaar om te stoppen",
  done: "Klaar",
  doneTitle: "Annotatiemodus verlaten",
  close: "Sluiten",
  back: "Alle annotaties",
  empty: "Nog geen annotatie. Druk op ✎ in de adresbalk en klik dan op een element van de pagina.",
  notOwner: "Alleen de eigenaar van dit browserprofiel kan de annotaties lezen.",
  status: {
    draft: "Concept",
    pending: "Verzonden",
    resolved: "Opgelost",
    dismissed: "Afgewezen"
  },
  noComment: "Nog geen opmerking",
  showOnPage: "Op de pagina tonen",
  delete: "Verwijderen",
  page: "Pagina",
  selector: "Selector",
  source: "Bron",
  sourceNotDetected: "niet gedetecteerd",
  resolvedSummary: "Opgelost: {summary}",
  dismissedReason: "Afgewezen: {reason}",
  thumbnailAlt: "Het geannoteerde element",
  queue: "{count, plural, one {# annotatie} other {# annotaties}}",
  history: "Annotatiegeschiedenis",
  sendQueue: "Versturen",
  sendQueueTitle: "Naar {agent} versturen, in dit gesprek",
  noConversation: "Open deze browser vanuit een gesprek om te versturen.",
  sendOne: "Versturen",
  sendOneTitle: "Deze annotatie naar {agent} versturen, in dit gesprek",
  bubble: {
    label: "Annotatie {n}",
    field: "Wat moet hier veranderen?",
    placeholder: "Wat moet hier veranderen?",
    hint: "Enter voegt toe · Shift+Enter nieuwe regel · Esc annuleert",
    add: "Toevoegen",
    save: "Opslaan",
    send: "Versturen ({count})",
    pin: "Annotatie {n}: {comment}",
    cancel: "Annuleren"
  }
};

// locales/pl.json
var pl_default = {
  annotate: "Adnotuj",
  annotateTitle: "Wskaż element strony i powiedz, co powinno się zmienić",
  needsControl: "Aby dodawać adnotacje, używaj przeglądarki z tego okna: steruje nią inne urządzenie",
  annotating: "Adnotowanie",
  annotatingTitle: "Kliknij element, aby dodać adnotację; Escape lub Gotowe kończy",
  done: "Gotowe",
  doneTitle: "Wyjdź z trybu adnotacji",
  close: "Zamknij",
  back: "Wszystkie adnotacje",
  empty: "Brak adnotacji. Naciśnij ✎ na pasku adresu, a potem kliknij element strony.",
  notOwner: "Tylko właściciel tego profilu przeglądarki może czytać jego adnotacje.",
  status: {
    draft: "Szkic",
    pending: "Wysłana",
    resolved: "Rozwiązana",
    dismissed: "Odrzucona"
  },
  noComment: "Brak komentarza",
  showOnPage: "Pokaż na stronie",
  delete: "Usuń",
  page: "Strona",
  selector: "Selektor",
  source: "Źródło",
  sourceNotDetected: "nie wykryto",
  resolvedSummary: "Rozwiązana: {summary}",
  dismissedReason: "Odrzucona: {reason}",
  thumbnailAlt: "Element z adnotacją",
  queue: "{count} {count, plural, one {adnotacja} few {adnotacje} many {adnotacji} other {adnotacji}}",
  history: "Historia adnotacji",
  sendQueue: "Wyślij",
  sendQueueTitle: "Wyślij je do {agent} w tej rozmowie",
  noConversation: "Aby wysłać, otwórz tę przeglądarkę z rozmowy.",
  sendOne: "Wyślij",
  sendOneTitle: "Wyślij tę adnotację do {agent} w tej rozmowie",
  bubble: {
    label: "Adnotacja {n}",
    field: "Co powinno się tu zmienić?",
    placeholder: "Co powinno się tu zmienić?",
    hint: "Enter dodaje · Shift+Enter nowa linia · Esc anuluje",
    add: "Dodaj",
    save: "Zapisz",
    send: "Wyślij ({count})",
    pin: "Adnotacja {n}: {comment}",
    cancel: "Anuluj"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  annotate: "Anotar",
  annotateTitle: "Aponte um elemento da página e diga o que deve mudar",
  needsControl: "Use o navegador desta janela para anotar: outro dispositivo o está controlando",
  annotating: "Anotando",
  annotatingTitle: "Clique em um elemento para anotá-lo; Esc ou Concluído para terminar",
  done: "Concluído",
  doneTitle: "Sair do modo de anotação",
  close: "Fechar",
  back: "Todas as anotações",
  empty: "Nenhuma anotação ainda. Pressione ✎ na barra de endereço e clique em um elemento da página.",
  notOwner: "Somente o dono deste perfil de navegador pode ler suas anotações.",
  status: {
    draft: "Rascunho",
    pending: "Enviada",
    resolved: "Resolvida",
    dismissed: "Dispensada"
  },
  noComment: "Nenhum comentário ainda",
  showOnPage: "Mostrar na página",
  delete: "Excluir",
  page: "Página",
  selector: "Seletor",
  source: "Origem",
  sourceNotDetected: "não detectada",
  resolvedSummary: "Resolvida: {summary}",
  dismissedReason: "Dispensada: {reason}",
  thumbnailAlt: "O elemento anotado",
  queue: "{count, plural, one {# anotação} other {# anotações}}",
  history: "Histórico de anotações",
  sendQueue: "Enviar",
  sendQueueTitle: "Enviá-las a {agent}, nesta conversa",
  noConversation: "Abra este navegador a partir de uma conversa para enviar.",
  sendOne: "Enviar",
  sendOneTitle: "Enviar esta anotação a {agent}, nesta conversa",
  bubble: {
    label: "Anotação {n}",
    field: "O que deve mudar aqui?",
    placeholder: "O que deve mudar aqui?",
    hint: "Enter adiciona · Shift+Enter nova linha · Esc cancela",
    add: "Adicionar",
    save: "Salvar",
    send: "Enviar ({count})",
    pin: "Anotação {n}: {comment}",
    cancel: "Cancelar"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  annotate: "添加批注",
  annotateTitle: "选中页面元素并说明需要如何修改",
  needsControl: "另一台设备正在控制浏览器。请在此窗口接管后再添加批注。",
  annotating: "正在添加批注",
  annotatingTitle: "点击元素即可添加批注；按 Esc 或点击「完成」即可退出",
  done: "完成",
  doneTitle: "退出批注模式",
  close: "关闭",
  back: "所有批注",
  empty: "尚无批注。点击地址栏中的 ✎，再点击页面上的元素。",
  notOwner: "只有此浏览器配置的所有者才能查看批注。",
  status: {
    draft: "草稿",
    pending: "已发送",
    resolved: "已解决",
    dismissed: "已忽略"
  },
  noComment: "尚无说明",
  showOnPage: "在页面上显示",
  delete: "删除",
  page: "页面",
  selector: "选择器",
  source: "来源",
  sourceNotDetected: "未检测到",
  resolvedSummary: "已解决：{summary}",
  dismissedReason: "已忽略：{reason}",
  thumbnailAlt: "已添加批注的元素",
  queue: "{count} 条批注",
  history: "批注历史",
  sendQueue: "发送",
  sendQueueTitle: "在当前对话中将这些批注发送给 {agent}",
  noConversation: "请从对话中打开此浏览器后再发送。",
  sendOne: "发送",
  sendOneTitle: "在当前对话中将此批注发送给 {agent}",
  bubble: {
    label: "批注 {n}",
    field: "这里需要怎么改？",
    placeholder: "这里需要怎么改？",
    hint: "Enter 添加 · Shift+Enter 换行 · Esc 取消",
    add: "添加",
    save: "保存",
    send: "发送（{count}）",
    pin: "批注 {n}：{comment}",
    cancel: "取消"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/bubble.tsx
var BUBBLE_WIDTH = 288;
var GAP = 8;
function bubblePlace(anchor, box, height) {
  const width = Math.min(BUBBLE_WIDTH, Math.max(0, box.width - 2 * GAP));
  const clampX = (x) => Math.max(GAP, Math.min(x, box.width - width - GAP));
  if (!anchor) return { left: clampX((box.width - width) / 2), top: GAP };
  const below = anchor.top + anchor.height + GAP;
  const above = anchor.top - GAP - height;
  const top = below + height <= box.height - GAP || above < GAP ? below : above;
  return { left: clampX(anchor.left), top: Math.max(GAP, Math.min(top, box.height - height - GAP)) };
}
var keep = (event) => {
  event.stopPropagation();
};
function AnnotationBubble(props) {
  const { mode, number, label, initial, anchor, box, queued, canSend, busy, error } = props;
  const [text, setText] = useState(initial);
  const [height, setHeight] = useState(150);
  const frame = useRef(null);
  const field = useRef(null);
  useEffect(() => {
    setText(initial);
  }, [initial, number, mode]);
  useEffect(() => {
    field.current?.focus();
  }, [number, mode]);
  useLayoutEffect(() => {
    const measured = frame.current?.offsetHeight;
    if (measured && measured !== height) setHeight(measured);
  });
  const place = bubblePlace(anchor, box, height);
  const typed = text.trim().length > 0;
  const sendCount = queued + (mode === "new" && typed ? 1 : 0);
  const change = (value) => {
    setText(value);
    props.onDraft(value);
  };
  return /* @__PURE__ */ createElement3(
    "div",
    {
      ref: frame,
      role: "dialog",
      "aria-label": t("bubble.label", { n: number }),
      "data-annotation-bubble": mode,
      className: "pointer-events-auto absolute z-10 flex flex-col gap-2 rounded-xl bg-popover p-2.5 text-popover-foreground shadow-xl",
      style: { left: place.left, top: place.top, width: Math.min(BUBBLE_WIDTH, Math.max(0, box.width - 2 * GAP)) },
      onKeyDown: (event) => {
        event.stopPropagation();
        if (event.key === "Escape" && !event.defaultPrevented) props.onCancel();
      },
      onKeyUp: keep,
      onKeyPress: keep,
      onPointerDown: keep,
      onPointerUp: keep,
      onPointerMove: keep,
      onPointerCancel: keep,
      onClick: keep,
      onDoubleClick: keep,
      onContextMenu: keep,
      onWheel: keep,
      onPaste: keep,
      onCopy: keep,
      onCut: keep
    },
    /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement3("span", { "aria-hidden": true, className: "inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold tabular-nums text-primary-foreground" }, number), /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate" }, label), /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        disabled: busy,
        onClick: props.onCancel,
        "aria-label": t("bubble.cancel"),
        title: t("bubble.cancel"),
        className: "rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
      },
      /* @__PURE__ */ createElement3(X, { className: "size-3.5" })
    )),
    /* @__PURE__ */ createElement3(
      "textarea",
      {
        ref: field,
        rows: 2,
        value: text,
        disabled: busy,
        "aria-label": t("bubble.field"),
        placeholder: t("bubble.placeholder"),
        className: "max-h-40 min-h-[3rem] w-full resize-none rounded-md bg-field-page px-2 py-1.5 text-sm outline-none ring-1 ring-input focus:ring-2 focus:ring-ring [@media_(pointer:coarse)]:text-[16px]",
        onChange: (event) => change(event.target.value),
        onKeyDown: (event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") {
            event.preventDefault();
            props.onCancel();
            return;
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (typed && !busy) props.onAdd(text);
          }
        }
      }
    ),
    error && /* @__PURE__ */ createElement3("p", { role: "alert", className: "text-[11px] text-destructive" }, error),
    /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1.5" }, mode === "edit" && /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        disabled: busy,
        onClick: props.onDelete,
        "aria-label": t("delete"),
        className: "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
      },
      /* @__PURE__ */ createElement3(Trash2, { className: "size-3.5" })
    ), /* @__PURE__ */ createElement3("span", { className: "flex-1 text-[10px] text-muted-foreground" }, t("bubble.hint")), /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        disabled: !typed || busy,
        onClick: () => props.onAdd(text),
        className: "rounded-md bg-background px-2 py-1 text-xs hover:bg-muted disabled:opacity-40"
      },
      mode === "new" ? t("bubble.add") : t("bubble.save")
    ), /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        disabled: !canSend || busy || sendCount < 1,
        onClick: () => props.onSend(text),
        title: canSend ? void 0 : t("noConversation"),
        className: cn("inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40")
      },
      busy ? /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3 animate-spin" }) : /* @__PURE__ */ createElement3(Send, { className: "size-3" }),
      /* @__PURE__ */ createElement3("span", { className: "tabular-nums" }, t("bubble.send", { count: sendCount }))
    ))
  );
}
function AnnotationPin({ number, rect, comment, onOpen }) {
  return /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      "data-annotation-pin": number,
      "aria-label": t("bubble.pin", { n: number, comment }),
      title: comment,
      className: "pointer-events-auto absolute z-[5] inline-flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold tabular-nums text-primary-foreground shadow-md ring-2 ring-background",
      style: { left: Math.max(0, rect.left - 10), top: Math.max(0, rect.top - 10) },
      onPointerDown: keep,
      onPointerUp: keep,
      onPointerMove: keep,
      onKeyDown: keep,
      onClick: (event) => {
        event.stopPropagation();
        onOpen();
      }
    },
    number
  );
}

// src/viewport.ts
function inViewport(rect, viewport) {
  return rect.width >= 0 && rect.height >= 0 && rect.x < viewport.width && rect.y < viewport.height && rect.x + rect.width > 0 && rect.y + rect.height > 0;
}

// src/client.tsx
var PLUGIN = "browser-annotations";
var DRAWER = "annotations";
var iconButton = "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";
var pillButton = "rounded-full px-1.5 py-0.5 font-medium hover:bg-background/60 disabled:opacity-40";
var action = "inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs hover:bg-muted disabled:opacity-40";
var DETAILS_READ = 50;
var NOTICE_MS = 4e3;
var FOLLOW_MS = 150;
function useFollowedRects(follow, ids) {
  const [rects, setRects] = useState2({});
  const key = ids.join(",");
  const following = useRef2(false);
  useEffect2(() => {
    if (!follow) return;
    if (!key) {
      setRects((current) => Object.keys(current).length ? {} : current);
      if (following.current) {
        following.current = false;
        void follow([]).catch(ignore);
      }
      return;
    }
    following.current = true;
    const wanted = key.split(",");
    let live = true;
    let timer;
    const read = async () => {
      try {
        const pins = await follow(wanted);
        if (!live) return;
        const next = Object.fromEntries(pins.filter((pin) => wanted.includes(pin.id)).map((pin) => [pin.id, pin.rect]));
        setRects((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next);
      } catch {
      }
      if (live) timer = setTimeout(() => {
        void read();
      }, FOLLOW_MS);
    };
    void read();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [follow, key]);
  return rects;
}
var ignore = () => {
};
function QueueChip({ annotations }) {
  const count = annotations.queue;
  if (annotations.owner !== true || count < 1) return null;
  const agent = annotations.target?.agent;
  return /* @__PURE__ */ createElement4("div", { "data-annotation-queue": count, className: "flex shrink-0 items-center rounded-full bg-primary/10 py-0.5 pl-0.5 pr-0.5 text-[11px] text-primary" }, /* @__PURE__ */ createElement4("button", { type: "button", className: cn2(pillButton, "tabular-nums"), title: t("history"), onClick: () => annotations.open(null) }, t("queue", { count })), /* @__PURE__ */ createElement4("span", { "aria-hidden": true, className: "text-primary/60" }, "·"), /* @__PURE__ */ createElement4(
    "button",
    {
      type: "button",
      className: cn2(pillButton, "flex items-center gap-1"),
      disabled: annotations.busy || !annotations.target,
      title: agent ? t("sendQueueTitle", { agent }) : t("noConversation"),
      onClick: () => {
        void annotations.post().catch(ignore);
      }
    },
    annotations.busy ? /* @__PURE__ */ createElement4(LoaderCircle, { className: "size-3 animate-spin" }) : /* @__PURE__ */ createElement4(Send, { className: "size-3" }),
    t("sendQueue")
  ));
}
function parseStreamEvent(data) {
  try {
    const value = JSON.parse(String(data));
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}
function HistoryButton({ annotations }) {
  if (!annotations.annotations.length || annotations.queue > 0) return null;
  return /* @__PURE__ */ createElement4("button", { type: "button", className: iconButton, "aria-label": t("history"), title: t("history"), onClick: () => annotations.open(null) }, /* @__PURE__ */ createElement4(MessageSquareText, { className: "size-3.5" }));
}
function useFollowBubblePosts(annotations) {
  const profileId = annotations?.profileId ?? null;
  const owner = annotations?.owner === true;
  const agent = annotations?.target?.agent ?? null;
  const mission = annotations?.target?.mission ?? null;
  const refresh = annotations?.refresh;
  useEffect2(() => {
    if (!profileId || !owner || !agent) return;
    return sseOn("event", (event) => {
      const ev = parseStreamEvent(event.data);
      if (ev?.type !== "user" || typeof ev.missionId !== "string") return;
      if (readAnnotationAttachment(ev.payload?.origin)?.profile_id !== profileId) return;
      void refresh?.();
      if (ev.missionId !== mission) announceBrowserAnnotationsPosted({ agent, missionId: ev.missionId });
    });
  }, [profileId, owner, agent, mission, refresh]);
}
function BrowserAnnotateControl() {
  const annotations = useBrowserAnnotations();
  useFollowBubblePosts(annotations);
  const notice = annotations?.notice ?? null;
  const profileId = annotations?.profileId ?? null;
  useEffect2(() => {
    if (!notice || !profileId) return;
    const timer = setTimeout(() => updateBrowserAnnotationState(profileId, (current) => current.notice === notice ? { notice: null } : {}), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, profileId]);
  if (!annotations?.profileId) return null;
  const { live, owner } = annotations;
  const failure = annotations.error && /* @__PURE__ */ createElement4("span", { role: "alert", title: annotations.error, className: "text-destructive" }, /* @__PURE__ */ createElement4(TriangleAlert, { className: "size-3.5" }), /* @__PURE__ */ createElement4("span", { className: "sr-only" }, annotations.error));
  const flash = notice && /* @__PURE__ */ createElement4("span", { role: "status", title: notice, className: "flex max-w-[12rem] shrink-0 items-center gap-1 truncate text-[11px] text-emerald-700 dark:text-emerald-400" }, /* @__PURE__ */ createElement4(Check, { "aria-hidden": true, className: "size-3 shrink-0" }), /* @__PURE__ */ createElement4("span", { className: "truncate" }, notice));
  if (live?.active) {
    return /* @__PURE__ */ createElement4("div", { className: "flex shrink-0 items-center gap-1" }, /* @__PURE__ */ createElement4("div", { role: "status", "data-browser-annotating": "", title: t("annotatingTitle"), className: "flex shrink-0 items-center gap-1 rounded-full bg-primary/10 py-0.5 pl-2 pr-0.5 text-[11px] text-primary" }, /* @__PURE__ */ createElement4(Crosshair, { "aria-hidden": true, className: "size-3" }), /* @__PURE__ */ createElement4("span", null, t("annotating")), owner === true && /* @__PURE__ */ createElement4("button", { type: "button", className: cn2(pillButton, "flex items-center gap-1"), disabled: annotations.busy, onClick: () => {
      void annotations.stop().catch(ignore);
    }, title: t("doneTitle") }, t("done"))), /* @__PURE__ */ createElement4(QueueChip, { annotations }), owner === true && /* @__PURE__ */ createElement4(HistoryButton, { annotations }), flash, failure);
  }
  if (owner !== true) return null;
  const why = !annotations.controlled ? t("needsControl") : t("annotateTitle");
  return /* @__PURE__ */ createElement4("div", { className: "flex shrink-0 items-center gap-0.5" }, /* @__PURE__ */ createElement4("button", { type: "button", className: iconButton, disabled: !annotations.canStart, "aria-label": t("annotate"), title: why, onClick: () => {
    void annotations.start().catch(ignore);
  } }, annotations.busy && !annotations.queue ? /* @__PURE__ */ createElement4(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement4(Pencil, { className: "size-3.5" })), /* @__PURE__ */ createElement4(QueueChip, { annotations }), /* @__PURE__ */ createElement4(HistoryButton, { annotations }), flash, failure);
}
function StatusBadge({ meta }) {
  const tone = meta.status === "draft" ? "bg-muted text-muted-foreground" : meta.status === "pending" ? "bg-primary/10 text-primary" : meta.status === "resolved" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-warning/10 text-warning";
  return /* @__PURE__ */ createElement4("span", { "data-annotation-status": meta.status, className: cn2("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium", tone) }, t(`status.${meta.status}`));
}
function sourceText(source) {
  if (!source.detected) return t("sourceNotDetected");
  const file = source.file ? `${source.file}${source.line ? `:${source.line}` : ""}` : "";
  return [source.component, file].filter(Boolean).join(" · ") || source.framework;
}
function AnnotationRecord({ annotations, meta, detail }) {
  const [thumbnail, setThumbnail] = useState2(null);
  const { read, thumbnail: readThumbnail } = annotations;
  useEffect2(() => {
    if (!detail) void read(meta.id).catch(ignore);
  }, [detail, read, meta.id]);
  useEffect2(() => {
    let live = true;
    setThumbnail(null);
    if (meta.hasThumbnail) void readThumbnail(meta.id).then((image) => {
      if (live) setThumbnail(image);
    }).catch(ignore);
    return () => {
      live = false;
    };
  }, [meta.id, meta.hasThumbnail, readThumbnail]);
  const target = detail?.page.target;
  const resolution = detail?.resolution;
  return /* @__PURE__ */ createElement4("div", { "data-annotation-record": meta.id, className: "space-y-2 rounded-lg bg-muted/40 p-2.5" }, /* @__PURE__ */ createElement4("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement4(StatusBadge, { meta }), /* @__PURE__ */ createElement4("span", { className: "min-w-0 flex-1 truncate text-xs font-medium" }, target ? annotationElementLabel(target) : "…")), thumbnail && /* @__PURE__ */ createElement4("img", { alt: t("thumbnailAlt"), src: `data:${thumbnail.mimeType};base64,${thumbnail.data}`, className: "max-h-40 max-w-full rounded-md object-contain" }), /* @__PURE__ */ createElement4("p", { className: cn2("whitespace-pre-wrap text-sm", !detail?.comment && "italic text-muted-foreground") }, detail?.comment || t("noComment")), resolution && /* @__PURE__ */ createElement4("p", { "data-annotation-resolution": "", className: "text-xs text-muted-foreground" }, resolution.status === "resolved" ? t("resolvedSummary", { summary: resolution.summary ?? "" }) : t("dismissedReason", { reason: resolution.reason ?? "" })), detail && /* @__PURE__ */ createElement4("dl", { className: "grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement4("dt", null, t("page")), /* @__PURE__ */ createElement4("dd", { className: "min-w-0 truncate", title: detail.page.url }, annotationPageLabel(detail.page)), target?.selector && /* @__PURE__ */ createElement4(Fragment, null, /* @__PURE__ */ createElement4("dt", null, t("selector")), /* @__PURE__ */ createElement4("dd", { className: "min-w-0 break-all font-mono" }, target.selector)), /* @__PURE__ */ createElement4("dt", null, t("source")), /* @__PURE__ */ createElement4("dd", { className: "min-w-0 break-all" }, sourceText(detail.source))), /* @__PURE__ */ createElement4(RecordActions, { annotations, meta, canShow: !!target?.selector }));
}
function RecordActions({ annotations, meta, canShow }) {
  const agent = annotations.target?.agent;
  return /* @__PURE__ */ createElement4("div", { className: "flex flex-wrap gap-1.5" }, meta.status === "draft" && /* @__PURE__ */ createElement4(
    "button",
    {
      type: "button",
      className: action,
      disabled: annotations.busy || !annotations.target,
      title: agent ? t("sendOneTitle", { agent }) : t("noConversation"),
      onClick: () => {
        void annotations.post({ ids: [meta.id] }).catch(ignore);
      }
    },
    /* @__PURE__ */ createElement4(Send, { className: "size-3" }),
    t("sendOne")
  ), /* @__PURE__ */ createElement4("button", { type: "button", className: action, disabled: !canShow || annotations.busy || !annotations.controlled, onClick: () => {
    void annotations.highlightAgain(meta.id).catch(ignore);
  } }, /* @__PURE__ */ createElement4(Crosshair, { className: "size-3" }), t("showOnPage")), /* @__PURE__ */ createElement4("button", { type: "button", className: action, disabled: annotations.busy, onClick: () => {
    void annotations.remove(meta.id).catch(ignore);
  } }, /* @__PURE__ */ createElement4(Trash2, { className: "size-3" }), t("delete")));
}
function BrowserAnnotationsDrawer() {
  const chrome = useBrowserChrome();
  const annotations = useBrowserAnnotations();
  const rows = annotations?.annotations ?? [];
  const read = annotations?.read;
  const missing = rows.slice(0, DETAILS_READ).filter((row) => !annotations?.details[row.id]).map((row) => row.id).join(",");
  useEffect2(() => {
    if (!read || annotations?.owner !== true || !missing) return;
    for (const id of missing.split(",")) void read(id).catch(ignore);
  }, [read, missing, annotations?.owner]);
  if (!chrome || !annotations) return null;
  const selected = rows.find((row) => row.id === annotations.selectedId) ?? null;
  const pages = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const detail = annotations.details[row.id];
    const page = detail ? annotationPageLabel(detail.page) : "…";
    pages.set(page, [...pages.get(page) ?? [], row]);
  }
  return /* @__PURE__ */ createElement4("div", { className: "flex min-h-full flex-col gap-3 p-3" }, /* @__PURE__ */ createElement4("div", { className: "flex items-center gap-2" }, selected && /* @__PURE__ */ createElement4("button", { type: "button", className: iconButton, "aria-label": t("back"), title: t("back"), onClick: () => annotations.open(null) }, /* @__PURE__ */ createElement4(ArrowLeft, { className: "size-4" })), /* @__PURE__ */ createElement4("h2", { className: "flex-1 text-sm font-medium" }, t("history")), /* @__PURE__ */ createElement4("button", { type: "button", className: iconButton, "aria-label": t("close"), onClick: () => chrome.closeDrawer() }, /* @__PURE__ */ createElement4(X, { className: "size-4" }))), annotations.error && /* @__PURE__ */ createElement4("p", { role: "alert", className: "rounded-md bg-destructive/10 px-2 py-1.5 text-xs text-destructive" }, annotations.error), annotations.owner === false && /* @__PURE__ */ createElement4("p", { className: "text-xs text-muted-foreground" }, t("notOwner")), annotations.owner === true && (selected ? /* @__PURE__ */ createElement4(AnnotationRecord, { annotations, meta: selected, detail: annotations.details[selected.id] }) : rows.length === 0 ? /* @__PURE__ */ createElement4("p", { className: "text-xs text-muted-foreground" }, t("empty")) : /* @__PURE__ */ createElement4("div", { className: "space-y-4", "aria-label": t("history") }, [...pages].map(([page, pageRows]) => /* @__PURE__ */ createElement4("section", { key: page, "data-annotation-page": page, className: "space-y-1" }, /* @__PURE__ */ createElement4("h3", { className: "truncate px-2 text-[11px] font-medium text-muted-foreground" }, page), /* @__PURE__ */ createElement4("ul", { className: "space-y-1" }, pageRows.map((row) => {
    const detail = annotations.details[row.id];
    return /* @__PURE__ */ createElement4("li", { key: row.id, className: "group flex items-start gap-1 rounded-md hover:bg-muted" }, /* @__PURE__ */ createElement4("button", { type: "button", "data-annotation-row": row.id, className: "flex min-w-0 flex-1 items-start gap-2 px-2 py-1.5 text-left", onClick: () => annotations.open(row.id) }, /* @__PURE__ */ createElement4(StatusBadge, { meta: row }), /* @__PURE__ */ createElement4("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement4("span", { className: cn2("block truncate text-xs", detail?.comment ? "text-foreground" : "italic text-muted-foreground") }, detail?.comment || t("noComment")), /* @__PURE__ */ createElement4("span", { className: "block truncate text-[11px] text-muted-foreground" }, detail ? annotationElementLabel(detail.page.target) : "…")), row.hasThumbnail && /* @__PURE__ */ createElement4(Image, { "aria-hidden": true, className: "mt-0.5 size-3 shrink-0 text-muted-foreground" })), /* @__PURE__ */ createElement4(
      "button",
      {
        type: "button",
        className: cn2(iconButton, "mt-0.5"),
        disabled: !detail?.page.target.selector || annotations.busy || !annotations.controlled,
        "aria-label": t("showOnPage"),
        title: t("showOnPage"),
        onClick: () => {
          void annotations.highlightAgain(row.id).catch(ignore);
        }
      },
      /* @__PURE__ */ createElement4(Crosshair, { className: "size-3.5" })
    ), /* @__PURE__ */ createElement4(
      "button",
      {
        type: "button",
        className: cn2(iconButton, "mt-0.5"),
        disabled: annotations.busy,
        "aria-label": t("delete"),
        title: t("delete"),
        onClick: () => {
          void annotations.remove(row.id).catch(ignore);
        }
      },
      /* @__PURE__ */ createElement4(Trash2, { className: "size-3.5" })
    ));
  })))))));
}
function BrowserAnnotationLayer() {
  const surface = useBrowserSurface();
  const annotations = useBrowserAnnotations();
  const asking = useRef2(false);
  const next = useRef2(null);
  const frame = useRef2(null);
  const [box, setBox] = useState2({ width: 0, height: 0 });
  const [queue, setQueue] = useState2([]);
  const [open, setOpen] = useState2(null);
  const [error, setError] = useState2(null);
  const openRef = useRef2(open);
  openRef.current = open;
  const preview = annotations?.preview;
  const active = !!surface && !!annotations && !surface.native && !surface.blocked && annotations.owner === true && annotations.live?.active === true;
  const comment = annotations?.comment;
  const remove = annotations?.remove;
  const followIds = active ? [.../* @__PURE__ */ new Set([...queue.map((item) => item.id), ...open ? [open.id] : []])] : [];
  const followed = useFollowedRects(annotations?.follow, followIds);
  const now = (id, pointed) => id in followed ? followed[id] ?? null : pointed;
  useEffect2(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () => setBox((current) => current.width === node.offsetWidth && current.height === node.offsetHeight ? current : { width: node.offsetWidth, height: node.offsetHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);
  useEffect2(() => {
    if (active) return;
    const left = openRef.current;
    if (left?.mode === "new") {
      if (left.text.trim()) void comment?.(left.id, left.text).catch(ignore);
      else void remove?.(left.id).catch(ignore);
    }
    setOpen(null);
    setQueue([]);
    setError(null);
  }, [active, comment, remove]);
  const ask = (point) => {
    if (!preview) return;
    if (asking.current) {
      next.current = point;
      return;
    }
    asking.current = true;
    void preview(point.x, point.y).catch(ignore).finally(() => {
      asking.current = false;
      const queued = next.current;
      next.current = null;
      if (queued) ask(queued);
    });
  };
  if (!active || !surface || !annotations) return /* @__PURE__ */ createElement4("div", { ref: frame, className: "pointer-events-none absolute inset-0" });
  const focusPage = () => {
    frame.current?.closest('[tabindex="0"]')?.focus();
  };
  const close = () => {
    setOpen(null);
    setError(null);
    focusPage();
  };
  const commit = async (bubble, text) => {
    try {
      await annotations.comment(bubble.id, text);
    } catch (failure) {
      setError(failure.message);
      return false;
    }
    setQueue((current) => current.some((item) => item.id === bubble.id) ? current.map((item) => item.id === bubble.id ? { ...item, comment: text.trim() } : item) : [...current, { id: bubble.id, rect: bubble.rect, comment: text.trim(), label: bubble.label }]);
    return true;
  };
  const settle = async () => {
    const left = openRef.current;
    if (!left) return;
    setOpen(null);
    if (left.mode === "new") {
      if (left.text.trim()) await commit(left, left.text);
      else await annotations.remove(left.id).catch(ignore);
    }
  };
  const pickAt = async (point) => {
    const anchor = annotations.hover;
    await settle();
    setError(null);
    const saved = await annotations.pick(point.x, point.y);
    const newest = newestBrowserAnnotation(saved.annotations);
    if (!newest) return;
    const detail = await annotations.read(newest.id).catch(() => null);
    setOpen({
      mode: "new",
      id: newest.id,
      rect: detail?.page.rect ?? anchor,
      text: "",
      label: detail ? annotationElementLabel(detail.page.target) : ""
    });
  };
  const take = (event) => {
    event.preventDefault();
  };
  const press = (event) => {
    take(event);
    focusPage();
  };
  const toSurface = (rect) => rect ? surface.toSurface(rect) : null;
  const visible = (rect) => rect && inViewport(rect, surface.viewport) ? rect : null;
  const openRect = open ? now(open.id, open.rect) ?? open.rect : null;
  const shown = open ? [visible(openRect)] : [annotations.highlight, annotations.hover];
  const rects = shown.filter((rect) => !!rect).map(toSurface).filter((rect) => !!rect);
  const numberOf = (id) => {
    const index = queue.findIndex((item) => item.id === id);
    return index < 0 ? queue.length + 1 : index + 1;
  };
  const send = async (bubble, text) => {
    if (text.trim() && (bubble.mode === "new" || queue.find((item) => item.id === bubble.id)?.comment !== text.trim())) {
      if (!await commit(bubble, text)) return;
    }
    const ids = [.../* @__PURE__ */ new Set([...queue.map((item) => item.id), ...bubble.mode === "new" && text.trim() ? [bubble.id] : []])];
    if (!ids.length) return;
    try {
      await annotations.post({ ids });
    } catch (failure) {
      setOpen({ ...bubble, mode: queue.some((item) => item.id === bubble.id) || text.trim() ? "edit" : bubble.mode, text });
      setError(failure.message);
      return;
    }
    setQueue([]);
    setOpen(null);
    setError(null);
    void annotations.stop().catch(ignore);
  };
  return /* @__PURE__ */ createElement4("div", { ref: frame, className: "pointer-events-none absolute inset-0" }, /* @__PURE__ */ createElement4(
    "div",
    {
      "data-annotation-layer": "",
      className: "pointer-events-auto absolute inset-0 cursor-crosshair",
      onPointerDown: press,
      onPointerMove: (event) => {
        take(event);
        if (open) return;
        const point = surface.toPage(event.clientX, event.clientY);
        if (point) ask(point);
      },
      onPointerUp: (event) => {
        take(event);
        if (event.button !== 0) return;
        const point = surface.toPage(event.clientX, event.clientY);
        if (point && !annotations.busy) void pickAt(point).catch((failure) => setError(failure.message));
      },
      onPointerCancel: take
    },
    rects.map((rect, index) => /* @__PURE__ */ createElement4(
      "div",
      {
        key: index,
        "data-annotation-highlight": "",
        "aria-hidden": true,
        className: "pointer-events-none absolute rounded-sm bg-primary/10 ring-2 ring-primary",
        style: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      }
    ))
  ), queue.map((item, index) => {
    const rect = toSurface(visible(now(item.id, item.rect)));
    if (!rect) return null;
    return /* @__PURE__ */ createElement4(
      AnnotationPin,
      {
        key: item.id,
        number: index + 1,
        rect,
        comment: item.comment,
        onOpen: () => {
          void settle().then(() => setOpen({ mode: "edit", id: item.id, rect: item.rect, label: item.label, text: item.comment }));
        }
      }
    );
  }), open && /* @__PURE__ */ createElement4(
    AnnotationBubble,
    {
      mode: open.mode,
      number: numberOf(open.id),
      label: open.label,
      initial: open.text,
      anchor: toSurface(openRect),
      box,
      queued: queue.length,
      canSend: !!annotations.target,
      busy: annotations.busy,
      error,
      onDraft: (text) => setOpen((current) => current && current.id === open.id ? { ...current, text } : current),
      onAdd: (text) => {
        void commit(open, text).then((ok) => {
          if (ok) close();
        });
      },
      onSend: (text) => {
        void send(open, text);
      },
      onCancel: () => {
        if (open.mode === "new") void annotations.remove(open.id).catch(ignore);
        close();
      },
      onDelete: () => {
        void annotations.remove(open.id).then(() => {
          setQueue((current) => current.filter((item) => item.id !== open.id));
          close();
        }).catch(ignore);
      }
    }
  ));
}
function apply(ctx) {
  const dispose = [
    installPackageStyles(PLUGIN, styles_default),
    ctx.slots.register({ slot: "browser.toolbar" }, scopedToPackage(PLUGIN, BrowserAnnotateControl)),
    ctx.slots.register({ slot: "browser.drawer", key: DRAWER }, scopedToPackage(PLUGIN, BrowserAnnotationsDrawer)),
    ctx.slots.register({ slot: "browser.surface" }, scopedToPackage(PLUGIN, BrowserAnnotationLayer))
  ];
  return () => {
    for (const leave of dispose.reverse()) leave();
  };
}
export {
  BrowserAnnotateControl,
  BrowserAnnotationLayer,
  BrowserAnnotationsDrawer,
  apply
};
