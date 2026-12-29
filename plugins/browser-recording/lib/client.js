// src/client.tsx
import { createElement as createElement4 } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/circle.js
var Circle = createLucideIcon("Circle", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/eye-off.js
var EyeOff = createLucideIcon("EyeOff", [
  [
    "path",
    {
      d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
      key: "ct8e1f"
    }
  ],
  ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242", key: "151rxh" }],
  [
    "path",
    {
      d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
      key: "13bj9a"
    }
  ],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/graduation-cap.js
var GraduationCap = createLucideIcon("GraduationCap", [
  [
    "path",
    {
      d: "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z",
      key: "j76jl0"
    }
  ],
  ["path", { d: "M22 10v6", key: "1lu8f3" }],
  ["path", { d: "M6 12.5V16a6 3 0 0 0 12 0v-3.5", key: "1r8lef" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/hand.js
var Hand = createLucideIcon("Hand", [
  ["path", { d: "M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2", key: "1fvzgz" }],
  ["path", { d: "M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2", key: "1kc0my" }],
  ["path", { d: "M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8", key: "10h0bg" }],
  [
    "path",
    {
      d: "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15",
      key: "1s1gnw"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/list-video.js
var ListVideo = createLucideIcon("ListVideo", [
  ["path", { d: "M12 12H3", key: "18klou" }],
  ["path", { d: "M16 6H3", key: "1wxfjs" }],
  ["path", { d: "M12 18H3", key: "11ftsu" }],
  ["path", { d: "m16 12 5 3-5 3v-6Z", key: "zpskkp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/message-square.js
var MessageSquare = createLucideIcon("MessageSquare", [
  ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", key: "1lielz" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/puzzle.js
var Puzzle = createLucideIcon("Puzzle", [
  [
    "path",
    {
      d: "M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z",
      key: "w46dr5"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rotate-cw.js
var RotateCw = createLucideIcon("RotateCw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "1p45f6" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/shield-alert.js
var ShieldAlert = createLucideIcon("ShieldAlert", [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ],
  ["path", { d: "M12 8v4", key: "1got3b" }],
  ["path", { d: "M12 16h.01", key: "1drbdi" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square.js
var Square = createLucideIcon("Square", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/variable.js
var Variable = createLucideIcon("Variable", [
  ["path", { d: "M8 21s-4-3-4-9 4-9 4-9", key: "uto9ud" }],
  ["path", { d: "M16 3s4 3 4 9-4 9-4 9", key: "4w2vsq" }],
  ["line", { x1: "15", x2: "9", y1: "9", y2: "15", key: "f7djnv" }],
  ["line", { x1: "9", x2: "15", y1: "9", y2: "15", key: "1shsy8" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/client.tsx
import { cn as cn2, useBrowserRecording as useBrowserRecording2 } from "@timon/ui";
import { installPackageStyles, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-browser-recording]) .sr-only, :where([data-timon-in-browser-recording]).sr-only {\nposition: absolute;\nwidth: 1px;\nheight: 1px;\npadding: 0;\nmargin: -1px;\noverflow: hidden;\nclip: rect(0, 0, 0, 0);\nwhite-space: nowrap;\nborder-width: 0\n}\n:where([data-timon-in-browser-recording]) .mt-0\\.5, :where([data-timon-in-browser-recording]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-browser-recording]) .block, :where([data-timon-in-browser-recording]).block {\ndisplay: block\n}\n:where([data-timon-in-browser-recording]) .flex, :where([data-timon-in-browser-recording]).flex {\ndisplay: flex\n}\n:where([data-timon-in-browser-recording]) .inline-flex, :where([data-timon-in-browser-recording]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-browser-recording]) .size-2, :where([data-timon-in-browser-recording]).size-2 {\nwidth: 0.5rem;\nheight: 0.5rem\n}\n:where([data-timon-in-browser-recording]) .size-2\\.5, :where([data-timon-in-browser-recording]).size-2\\.5 {\nwidth: 0.625rem;\nheight: 0.625rem\n}\n:where([data-timon-in-browser-recording]) .size-3, :where([data-timon-in-browser-recording]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-browser-recording]) .size-3\\.5, :where([data-timon-in-browser-recording]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-browser-recording]) .size-4, :where([data-timon-in-browser-recording]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-browser-recording]) .min-h-full, :where([data-timon-in-browser-recording]).min-h-full {\nmin-height: 100%\n}\n:where([data-timon-in-browser-recording]) .w-full, :where([data-timon-in-browser-recording]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-browser-recording]) .min-w-0, :where([data-timon-in-browser-recording]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-browser-recording]) .flex-1, :where([data-timon-in-browser-recording]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-browser-recording]) .shrink-0, :where([data-timon-in-browser-recording]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-browser-recording]) .transform, :where([data-timon-in-browser-recording]).transform {\ntransform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))\n}\n@keyframes pulse {\n50% {\nopacity: .5\n}\n}\n:where([data-timon-in-browser-recording]) .animate-pulse, :where([data-timon-in-browser-recording]).animate-pulse {\nanimation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-browser-recording]) .animate-spin, :where([data-timon-in-browser-recording]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-browser-recording]) .flex-col, :where([data-timon-in-browser-recording]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-browser-recording]) .flex-wrap, :where([data-timon-in-browser-recording]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-browser-recording]) .items-start, :where([data-timon-in-browser-recording]).items-start {\nalign-items: flex-start\n}\n:where([data-timon-in-browser-recording]) .items-center, :where([data-timon-in-browser-recording]).items-center {\nalign-items: center\n}\n:where([data-timon-in-browser-recording]) .justify-end, :where([data-timon-in-browser-recording]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-browser-recording]) .gap-0\\.5, :where([data-timon-in-browser-recording]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-browser-recording]) .gap-1, :where([data-timon-in-browser-recording]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-browser-recording]) .gap-1\\.5, :where([data-timon-in-browser-recording]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-browser-recording]) .gap-2, :where([data-timon-in-browser-recording]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-browser-recording]) .gap-3, :where([data-timon-in-browser-recording]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-browser-recording]) :is(.space-y-1 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-recording]):is(.space-y-1 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-recording]) :is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-recording]):is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.375rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.375rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-recording]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-browser-recording]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-browser-recording]) .truncate, :where([data-timon-in-browser-recording]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-browser-recording]) .break-words, :where([data-timon-in-browser-recording]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-browser-recording]) .break-all, :where([data-timon-in-browser-recording]).break-all {\nword-break: break-all\n}\n:where([data-timon-in-browser-recording]) .rounded-full, :where([data-timon-in-browser-recording]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-browser-recording]) .rounded-lg, :where([data-timon-in-browser-recording]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-browser-recording]) .rounded-md, :where([data-timon-in-browser-recording]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-browser-recording]) .border, :where([data-timon-in-browser-recording]).border {\nborder-width: 1px\n}\n:where([data-timon-in-browser-recording]) .border-input, :where([data-timon-in-browser-recording]).border-input {\nborder-color: hsl(var(--input))\n}\n:where([data-timon-in-browser-recording]) .bg-background, :where([data-timon-in-browser-recording]).bg-background {\nbackground-color: hsl(var(--background))\n}\n:where([data-timon-in-browser-recording]) .bg-destructive, :where([data-timon-in-browser-recording]).bg-destructive {\nbackground-color: hsl(var(--destructive))\n}\n:where([data-timon-in-browser-recording]) .bg-destructive\\/10, :where([data-timon-in-browser-recording]).bg-destructive\\/10 {\nbackground-color: hsl(var(--destructive) / 0.1)\n}\n:where([data-timon-in-browser-recording]) .bg-field-page, :where([data-timon-in-browser-recording]).bg-field-page {\n--tw-bg-opacity: 1;\nbackground-color: hsl(var(--field, var(--background)) / var(--field-alpha, var(--tw-bg-opacity, 1)))\n}\n:where([data-timon-in-browser-recording]) .bg-muted\\/40, :where([data-timon-in-browser-recording]).bg-muted\\/40 {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-browser-recording]) .bg-muted\\/60, :where([data-timon-in-browser-recording]).bg-muted\\/60 {\nbackground-color: hsl(var(--muted) / 0.6)\n}\n:where([data-timon-in-browser-recording]) .bg-primary, :where([data-timon-in-browser-recording]).bg-primary {\nbackground-color: hsl(var(--primary))\n}\n:where([data-timon-in-browser-recording]) .bg-primary\\/10, :where([data-timon-in-browser-recording]).bg-primary\\/10 {\nbackground-color: hsl(var(--primary) / 0.1)\n}\n:where([data-timon-in-browser-recording]) .bg-warning\\/10, :where([data-timon-in-browser-recording]).bg-warning\\/10 {\nbackground-color: hsl(var(--warning) / 0.1)\n}\n:where([data-timon-in-browser-recording]) .fill-current, :where([data-timon-in-browser-recording]).fill-current {\nfill: currentColor\n}\n:where([data-timon-in-browser-recording]) .fill-destructive, :where([data-timon-in-browser-recording]).fill-destructive {\nfill: hsl(var(--destructive))\n}\n:where([data-timon-in-browser-recording]) .p-1\\.5, :where([data-timon-in-browser-recording]).p-1\\.5 {\npadding: 0.375rem\n}\n:where([data-timon-in-browser-recording]) .p-2, :where([data-timon-in-browser-recording]).p-2 {\npadding: 0.5rem\n}\n:where([data-timon-in-browser-recording]) .p-3, :where([data-timon-in-browser-recording]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-browser-recording]) .px-1\\.5, :where([data-timon-in-browser-recording]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-browser-recording]) .px-2, :where([data-timon-in-browser-recording]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-browser-recording]) .px-2\\.5, :where([data-timon-in-browser-recording]).px-2\\.5 {\npadding-left: 0.625rem;\npadding-right: 0.625rem\n}\n:where([data-timon-in-browser-recording]) .py-0\\.5, :where([data-timon-in-browser-recording]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-browser-recording]) .py-1, :where([data-timon-in-browser-recording]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-browser-recording]) .pl-2, :where([data-timon-in-browser-recording]).pl-2 {\npadding-left: 0.5rem\n}\n:where([data-timon-in-browser-recording]) .pr-0\\.5, :where([data-timon-in-browser-recording]).pr-0\\.5 {\npadding-right: 0.125rem\n}\n:where([data-timon-in-browser-recording]) .text-left, :where([data-timon-in-browser-recording]).text-left {\ntext-align: left\n}\n:where([data-timon-in-browser-recording]) .text-\\[10px\\], :where([data-timon-in-browser-recording]).text-\\[10px\\] {\nfont-size: 10px\n}\n:where([data-timon-in-browser-recording]) .text-\\[11px\\], :where([data-timon-in-browser-recording]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-browser-recording]) .text-sm, :where([data-timon-in-browser-recording]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-browser-recording]) .text-xs, :where([data-timon-in-browser-recording]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-browser-recording]) .font-medium, :where([data-timon-in-browser-recording]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-browser-recording]) .font-normal, :where([data-timon-in-browser-recording]).font-normal {\nfont-weight: 400\n}\n:where([data-timon-in-browser-recording]) .tabular-nums, :where([data-timon-in-browser-recording]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-browser-recording]) .text-destructive, :where([data-timon-in-browser-recording]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-browser-recording]) .text-muted-foreground, :where([data-timon-in-browser-recording]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-browser-recording]) .text-primary, :where([data-timon-in-browser-recording]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-browser-recording]) .text-primary-foreground, :where([data-timon-in-browser-recording]).text-primary-foreground {\ncolor: hsl(var(--primary-foreground))\n}\n:where([data-timon-in-browser-recording]) .text-warning, :where([data-timon-in-browser-recording]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-browser-recording]) .ring-1, :where([data-timon-in-browser-recording]).ring-1 {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-browser-recording]) .ring-warning\\/50, :where([data-timon-in-browser-recording]).ring-warning\\/50 {\n--tw-ring-color: hsl(var(--warning) / 0.5)\n}\n:where([data-timon-in-browser-recording]) .filter, :where([data-timon-in-browser-recording]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-browser-recording]) .hover\\:bg-background\\/60:hover, :where([data-timon-in-browser-recording]).hover\\:bg-background\\/60:hover {\nbackground-color: hsl(var(--background) / 0.6)\n}\n:where([data-timon-in-browser-recording]) .hover\\:bg-muted:hover, :where([data-timon-in-browser-recording]).hover\\:bg-muted:hover {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-browser-recording]) .hover\\:bg-primary\\/90:hover, :where([data-timon-in-browser-recording]).hover\\:bg-primary\\/90:hover {\nbackground-color: hsl(var(--primary) / 0.9)\n}\n:where([data-timon-in-browser-recording]) .hover\\:text-foreground:hover, :where([data-timon-in-browser-recording]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-browser-recording]) .disabled\\:opacity-40:disabled, :where([data-timon-in-browser-recording]).disabled\\:opacity-40:disabled {\nopacity: 0.4\n}\n@media (pointer:coarse) {\n:is([data-timon-in-browser-recording]) .\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\], :is([data-timon-in-browser-recording]).\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\] {\nfont-size: 16px\n}\n}";

// src/review.tsx
import { createElement as createElement3, Fragment, useCallback, useEffect, useState } from "react";
import { apiErrorMessage, cn, formatDateTime, useBrowserChrome, useBrowserRecording } from "@timon/ui";
import { openChat, replaceBrowserRecording, useAgentLabels } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  record: "Aufnehmen",
  recordTitle: "Aufnehmen, was du in diesem Browser tust, um es als Skill beizubringen",
  needsControl: "Nutze den Browser in diesem Fenster zum Aufnehmen: Ein anderes Gerät steuert ihn",
  recording: "Aufnahme läuft",
  ended: "Aufnahme beendet",
  steps: "{count, plural, one {# Schritt} other {# Schritte}}",
  stop: "Stoppen",
  stopTitle: "Aufnahme stoppen und Schritte prüfen",
  review: "Prüfen",
  reviewTitle: "Aufnahme abholen und ihre Schritte prüfen",
  recordings: "Aufnahmen",
  reviewHeading: "Aufgenommene Schritte",
  allRecordings: "Alle Aufnahmen",
  notOwner: "Nur der Eigentümer dieses Browserprofils kann seine Aufnahmen prüfen.",
  empty: "Noch keine Aufnahme. Drücke ● in der Adressleiste, um aufzunehmen, was du tust.",
  flaggedCount: "{count} zu prüfen",
  missionUnavailable: "Die Umwandlungsmission kann nicht geöffnet werden.",
  status: {
    draft: "Entwurf",
    reviewed: "Geprüft",
    learned: "Gelernt"
  },
  titleLabel: "Titel der Aufnahme",
  truncated: "Die Aufnahme hat ihr Schrittlimit erreicht: Die letzten Schritte wurden nicht behalten.",
  flaggedNotice: "{count, plural, one {# Schritt könnte} other {# Schritte könnten}} ein Geheimnis enthalten (Schlüssel, Token, Kartennummer). Maskiere, behalte oder lösche jeden vor dem Lernen: Vorher wird nichts an ein Modell gesendet.",
  stepsGone: "Die Schritte dieser Aufnahme wurden nach dem Lernen gelöscht; der Skill ist geblieben.",
  learn: "Lernen",
  learnHint: "Eine Mission macht aus diesen Schritten einen Skill, den ein Agent wiederholen kann.",
  learnBlockedFlagged: "Kläre zuerst {count, plural, one {den markierten Schritt} other {die # markierten Schritte}}.",
  learnBlockedEmpty: "Diese Aufnahme hat keinen Schritt zum Lernen.",
  autoSubmit: "Den Skill den letzten Schritt ohne Rückfrage absenden lassen",
  autoSubmitHint: "Aus: Der Skill fragt vor dem Senden, Bestellen oder Veröffentlichen nach.",
  learnAgent: "Agent",
  learnAgentHint: "Nur Agenten, deren Backend ohne Shell und ohne Dateischreibzugriff laufen kann, werden angeboten.",
  learnAgentsLoading: "Suche einen Agenten, der die Umwandlung ausführen kann…",
  noSafeAgent: "Kein Agent kann diese Umwandlung sicher ausführen: Nötig ist ein Agent, dessen Backend ohne Shell und ohne Dateischreibzugriff laufen kann.",
  startLearning: "Lernen starten",
  deleteRecording: "Aufnahme löschen",
  confirmDelete: "Löschen bestätigen",
  secretKind: {
    password: "Passwort (maskiert)",
    otp: "Einmalcode (maskiert)",
    card: "Kartendaten (maskiert)"
  },
  step: {
    click: "Klicken",
    input: "Tippen",
    secret: "Geheimes Feld",
    enter: "Enter drücken",
    navigate: "Aufrufen",
    newTab: "Neuer Tab",
    switchTab: "Tab wechseln",
    closeTab: "Tab schließen",
    credential: "Gespeicherte Anmeldung",
    frame: "Manueller Schritt: eingebetteter Rahmen ({origin})"
  },
  paramBadge: "Parameter: {name}",
  flagged: "Mögliches Geheimnis",
  frameUnknownOrigin: "Manueller Schritt: eingebetteter Rahmen",
  frameNotice: "Timon sieht nicht, was Sie in einem eingebetteten Rahmen tun (Zahlungsformular, Captcha, Anmeldefeld). Der gelernte Skill hält hier an und bittet Sie, diesen Teil selbst zu erledigen; er braucht also jemanden vor dem Bildschirm.",
  paramName: "Parametername",
  stepName: "Schrittname",
  save: "Speichern",
  paramNameRule: "Mit einem Buchstaben beginnen; nur Buchstaben, Ziffern, - und _.",
  mask: "Wert maskieren",
  keep: "Unverändert lassen",
  param: "Zum Parameter machen",
  rename: "Umbenennen",
  deleteStep: "Löschen",
  deleteStepLabel: "Schritt {n} löschen",
  learnedHeading: "Gelernter Skill",
  learning: "Die Umwandlungsmission schreibt den Skill.",
  learnedDone: "Die Umwandlungsmission ist fertig.",
  openMission: "Mission öffnen",
  noSkillYet: "Kein von dieser Mission geschriebener Skill gefunden.",
  refresh: "Aktualisieren",
  noAgentWithProfile: "Kein Agent nutzt dieses Browserprofil: Hänge den Skill in den Einstellungen eines Agenten an.",
  attach: "An {agent} anhängen",
  attached: "An {agent} angehängt",
  alreadySaved: "Diese Aufnahme war bereits von selbst beendet und gespeichert: Hier sind ihre Schritte.",
  cancel: "Abbrechen",
  close: "Schließen"
};

// locales/en.json
var en_default = {
  record: "Record",
  recordTitle: "Record what you do in this browser, to teach it as a skill",
  needsControl: "Use the browser from this window to record: another device holds it",
  recording: "Recording",
  ended: "Recording ended",
  steps: "{count, plural, one {# step} other {# steps}}",
  stop: "Stop",
  stopTitle: "Stop recording and review the steps",
  review: "Review",
  reviewTitle: "Collect the recording and review its steps",
  recordings: "Recordings",
  reviewHeading: "Recorded steps",
  allRecordings: "All recordings",
  notOwner: "Only the owner of this browser profile can review its recordings.",
  empty: "No recording yet. Press ● in the address bar to record what you do.",
  flaggedCount: "{count} to check",
  missionUnavailable: "The conversion mission cannot be opened.",
  status: {
    draft: "Draft",
    reviewed: "Reviewed",
    learned: "Learned"
  },
  titleLabel: "Recording title",
  truncated: "The recording reached its step limit: the last steps were not kept.",
  flaggedNotice: "{count, plural, one {# step may} other {# steps may}} hold a secret (a key, a token, a card number). Mask, keep or delete each one before Learn: nothing is sent to a model before.",
  stepsGone: "The steps of this recording were deleted after learning; the skill is what remains.",
  learn: "Learn",
  learnHint: "A mission turns these steps into a skill an agent can replay.",
  learnBlockedFlagged: "Settle the {count, plural, one {flagged step} other {# flagged steps}} first.",
  learnBlockedEmpty: "This recording has no step to learn.",
  autoSubmit: "Let the skill submit the final step without asking",
  autoSubmitHint: "Off: the skill asks for confirmation before sending, ordering or publishing anything.",
  learnAgent: "Agent",
  learnAgentHint: "Only agents whose backend can run without a shell or file writes are offered.",
  learnAgentsLoading: "Looking for an agent that can run the conversion…",
  noSafeAgent: "No agent can run this conversion safely: it needs an agent whose backend can run without a shell or file writes.",
  startLearning: "Start learning",
  deleteRecording: "Delete recording",
  confirmDelete: "Confirm deletion",
  secretKind: {
    password: "Password (masked)",
    otp: "One-time code (masked)",
    card: "Card details (masked)"
  },
  step: {
    click: "Click",
    input: "Type",
    secret: "Secret field",
    enter: "Press Enter",
    navigate: "Go to",
    newTab: "New tab",
    switchTab: "Switch tab",
    closeTab: "Close tab",
    credential: "Saved login",
    frame: "Manual step: embedded frame ({origin})"
  },
  paramBadge: "Parameter: {name}",
  flagged: "Possible secret",
  frameUnknownOrigin: "Manual step: embedded frame",
  frameNotice: "Timon cannot see what you do inside an embedded frame (a payment form, a captcha, a sign-in box). The learned skill will pause here and ask you to do this part yourself, so it needs someone in front of the screen.",
  paramName: "Parameter name",
  stepName: "Step name",
  save: "Save",
  paramNameRule: "Start with a letter; letters, digits, - and _ only.",
  mask: "Mask value",
  keep: "Keep as is",
  param: "Make a parameter",
  rename: "Rename",
  deleteStep: "Delete",
  deleteStepLabel: "Delete step {n}",
  learnedHeading: "Learned skill",
  learning: "The conversion mission is writing the skill.",
  learnedDone: "The conversion mission is done.",
  openMission: "Open the mission",
  noSkillYet: "No skill written by this mission was found.",
  refresh: "Refresh",
  noAgentWithProfile: "No agent uses this browser profile: attach the skill from an agent's settings.",
  attach: "Attach to {agent}",
  attached: "Attached to {agent}",
  alreadySaved: "This recording had already ended on its own and been saved: here are its steps.",
  cancel: "Cancel",
  close: "Close"
};

// locales/es.json
var es_default = {
  record: "Grabar",
  recordTitle: "Graba lo que haces en este navegador para enseñarlo como skill",
  needsControl: "Usa el navegador desde esta ventana para grabar: otro dispositivo lo tiene",
  recording: "Grabando",
  ended: "Grabación terminada",
  steps: "{count, plural, one {# paso} other {# pasos}}",
  stop: "Detener",
  stopTitle: "Detener la grabación y revisar los pasos",
  review: "Revisar",
  reviewTitle: "Recoger la grabación y revisar sus pasos",
  recordings: "Grabaciones",
  reviewHeading: "Pasos grabados",
  allRecordings: "Todas las grabaciones",
  notOwner: "Solo el propietario de este perfil de navegador puede revisar sus grabaciones.",
  empty: "Aún no hay grabaciones. Pulsa ● en la barra de direcciones para grabar lo que haces.",
  flaggedCount: "{count} por comprobar",
  missionUnavailable: "No se puede abrir la misión de conversión.",
  status: {
    draft: "Borrador",
    reviewed: "Revisada",
    learned: "Aprendida"
  },
  titleLabel: "Título de la grabación",
  truncated: "La grabación alcanzó su límite de pasos: los últimos pasos no se conservaron.",
  flaggedNotice: "{count, plural, one {# paso podría} other {# pasos podrían}} contener un secreto (una clave, un token, un número de tarjeta). Enmascara, conserva o elimina cada uno antes de Aprender: antes no se envía nada a un modelo.",
  stepsGone: "Los pasos de esta grabación se eliminaron tras aprender; lo que queda es la skill.",
  learn: "Aprender",
  learnHint: "Una misión convierte estos pasos en una skill que un agente puede reproducir.",
  learnBlockedFlagged: "Resuelve primero {count, plural, one {el paso marcado} other {los # pasos marcados}}.",
  learnBlockedEmpty: "Esta grabación no tiene ningún paso que aprender.",
  autoSubmit: "Dejar que la skill envíe el último paso sin preguntar",
  autoSubmitHint: "Desactivado: la skill pide confirmación antes de enviar, pedir o publicar cualquier cosa.",
  learnAgent: "Agente",
  learnAgentHint: "Solo se ofrecen los agentes cuyo backend puede ejecutarse sin shell ni escritura de archivos.",
  learnAgentsLoading: "Buscando un agente que pueda ejecutar la conversión…",
  noSafeAgent: "Ningún agente puede ejecutar esta conversión de forma segura: hace falta un agente cuyo backend pueda ejecutarse sin shell ni escritura de archivos.",
  startLearning: "Empezar a aprender",
  deleteRecording: "Eliminar grabación",
  confirmDelete: "Confirmar eliminación",
  secretKind: {
    password: "Contraseña (enmascarada)",
    otp: "Código de un solo uso (enmascarado)",
    card: "Datos de tarjeta (enmascarados)"
  },
  step: {
    click: "Clic",
    input: "Escribir",
    secret: "Campo secreto",
    enter: "Pulsar Enter",
    navigate: "Ir a",
    newTab: "Nueva pestaña",
    switchTab: "Cambiar de pestaña",
    closeTab: "Cerrar pestaña",
    credential: "Inicio de sesión guardado",
    frame: "Paso manual: marco incrustado ({origin})"
  },
  paramBadge: "Parámetro: {name}",
  flagged: "Posible secreto",
  frameUnknownOrigin: "Paso manual: marco incrustado",
  frameNotice: "Timon no ve lo que hace dentro de un marco incrustado (un formulario de pago, un captcha, un cuadro de inicio de sesión). La skill aprendida se detendrá aquí y le pedirá que haga esta parte usted mismo, así que necesita a alguien frente a la pantalla.",
  paramName: "Nombre del parámetro",
  stepName: "Nombre del paso",
  save: "Guardar",
  paramNameRule: "Empieza con una letra; solo letras, dígitos, - y _.",
  mask: "Enmascarar valor",
  keep: "Conservar tal cual",
  param: "Convertir en parámetro",
  rename: "Renombrar",
  deleteStep: "Eliminar",
  deleteStepLabel: "Eliminar el paso {n}",
  learnedHeading: "Skill aprendida",
  learning: "La misión de conversión está escribiendo la skill.",
  learnedDone: "La misión de conversión ha terminado.",
  openMission: "Abrir la misión",
  noSkillYet: "No se encontró ninguna skill escrita por esta misión.",
  refresh: "Actualizar",
  noAgentWithProfile: "Ningún agente usa este perfil de navegador: adjunta la skill desde la configuración de un agente.",
  attach: "Adjuntar a {agent}",
  attached: "Adjuntada a {agent}",
  alreadySaved: "Esta grabación ya había terminado por sí sola y se guardó: aquí están sus pasos.",
  cancel: "Cancelar",
  close: "Cerrar"
};

// locales/fr.json
var fr_default = {
  record: "Enregistrer",
  recordTitle: "Enregistrer ce que vous faites dans ce navigateur, pour l'apprendre comme un skill",
  needsControl: "Utilisez le navigateur depuis cette fenêtre pour enregistrer : un autre appareil le tient",
  recording: "Enregistrement",
  ended: "Enregistrement terminé",
  steps: "{count, plural, one {# étape} other {# étapes}}",
  stop: "Arrêter",
  stopTitle: "Arrêter l'enregistrement et relire les étapes",
  review: "Relire",
  reviewTitle: "Récupérer l'enregistrement et relire ses étapes",
  recordings: "Enregistrements",
  reviewHeading: "Étapes enregistrées",
  allRecordings: "Tous les enregistrements",
  notOwner: "Seul le propriétaire de ce profil de navigateur peut relire ses enregistrements.",
  empty: "Aucun enregistrement. Appuyez sur ● dans la barre d'adresse pour enregistrer ce que vous faites.",
  flaggedCount: "{count} à vérifier",
  missionUnavailable: "La mission de conversion ne peut pas être ouverte.",
  status: {
    draft: "Brouillon",
    reviewed: "Relu",
    learned: "Appris"
  },
  titleLabel: "Titre de l'enregistrement",
  truncated: "L'enregistrement a atteint sa limite d'étapes : les dernières n'ont pas été gardées.",
  flaggedNotice: "{count, plural, one {# étape peut} other {# étapes peuvent}} contenir un secret (clé, jeton, numéro de carte). Masquez, gardez ou supprimez chacune avant Apprendre : rien n'est envoyé à un modèle avant.",
  stepsGone: "Les étapes de cet enregistrement ont été supprimées après l'apprentissage ; il en reste le skill.",
  learn: "Apprendre",
  learnHint: "Une mission transforme ces étapes en un skill qu'un agent peut rejouer.",
  learnBlockedFlagged: "Traitez d'abord {count, plural, one {l'étape signalée} other {les # étapes signalées}}.",
  learnBlockedEmpty: "Cet enregistrement n'a aucune étape à apprendre.",
  autoSubmit: "Laisser le skill valider la dernière étape sans demander",
  autoSubmitHint: "Désactivé : le skill demande confirmation avant d'envoyer, de commander ou de publier quoi que ce soit.",
  learnAgent: "Agent",
  learnAgentHint: "Seuls les agents dont le backend peut tourner sans shell ni écriture de fichiers sont proposés.",
  learnAgentsLoading: "Recherche d'un agent capable de mener la conversion…",
  noSafeAgent: "Aucun agent ne peut mener cette conversion en sécurité : il faut un agent dont le backend peut tourner sans shell ni écriture de fichiers.",
  startLearning: "Lancer l'apprentissage",
  deleteRecording: "Supprimer l'enregistrement",
  confirmDelete: "Confirmer la suppression",
  secretKind: {
    password: "Mot de passe (masqué)",
    otp: "Code à usage unique (masqué)",
    card: "Données de carte (masquées)"
  },
  step: {
    click: "Clic",
    input: "Saisie",
    secret: "Champ secret",
    enter: "Touche Entrée",
    navigate: "Aller à",
    newTab: "Nouvel onglet",
    switchTab: "Changer d'onglet",
    closeTab: "Fermer l'onglet",
    credential: "Identifiant enregistré",
    frame: "Étape manuelle : cadre intégré ({origin})"
  },
  paramBadge: "Paramètre : {name}",
  flagged: "Secret possible",
  frameUnknownOrigin: "Étape manuelle : cadre intégré",
  frameNotice: "Timon ne voit pas ce que vous faites dans un cadre intégré (formulaire de paiement, captcha, fenêtre de connexion). Le skill appris s'arrêtera ici et vous demandera de faire cette partie vous-même : il a besoin de quelqu'un devant l'écran.",
  paramName: "Nom du paramètre",
  stepName: "Nom de l'étape",
  save: "Enregistrer",
  paramNameRule: "Commence par une lettre ; lettres, chiffres, - et _ uniquement.",
  mask: "Masquer la valeur",
  keep: "Garder tel quel",
  param: "En faire un paramètre",
  rename: "Renommer",
  deleteStep: "Supprimer",
  deleteStepLabel: "Supprimer l'étape {n}",
  learnedHeading: "Skill appris",
  learning: "La mission de conversion écrit le skill.",
  learnedDone: "La mission de conversion est terminée.",
  openMission: "Ouvrir la mission",
  noSkillYet: "Aucun skill écrit par cette mission n'a été trouvé.",
  refresh: "Actualiser",
  noAgentWithProfile: "Aucun agent n'utilise ce profil de navigateur : attachez le skill depuis les réglages d'un agent.",
  attach: "Attacher à {agent}",
  attached: "Attaché à {agent}",
  alreadySaved: "Cet enregistrement s'était déjà arrêté tout seul et avait été sauvegardé : voici ses étapes.",
  cancel: "Annuler",
  close: "Fermer"
};

// locales/it.json
var it_default = {
  record: "Registra",
  recordTitle: "Registra ciò che fai in questo browser, per insegnarlo come skill",
  needsControl: "Usa il browser da questa finestra per registrare: un altro dispositivo lo sta usando",
  recording: "Registrazione",
  ended: "Registrazione terminata",
  steps: "{count, plural, one {# passaggio} other {# passaggi}}",
  stop: "Ferma",
  stopTitle: "Ferma la registrazione e rivedi i passaggi",
  review: "Rivedi",
  reviewTitle: "Raccogli la registrazione e rivedi i suoi passaggi",
  recordings: "Registrazioni",
  reviewHeading: "Passaggi registrati",
  allRecordings: "Tutte le registrazioni",
  notOwner: "Solo il proprietario di questo profilo del browser può rivedere le sue registrazioni.",
  empty: "Ancora nessuna registrazione. Premi ● nella barra degli indirizzi per registrare ciò che fai.",
  flaggedCount: "{count} da verificare",
  missionUnavailable: "Impossibile aprire la missione di conversione.",
  status: {
    draft: "Bozza",
    reviewed: "Rivista",
    learned: "Appresa"
  },
  titleLabel: "Titolo della registrazione",
  truncated: "La registrazione ha raggiunto il limite di passaggi: gli ultimi passaggi non sono stati conservati.",
  flaggedNotice: "{count, plural, one {# passaggio potrebbe} other {# passaggi potrebbero}} contenere un segreto (una chiave, un token, un numero di carta). Maschera, conserva o elimina ciascuno prima di Apprendi: prima non viene inviato nulla a un modello.",
  stepsGone: "I passaggi di questa registrazione sono stati eliminati dopo l’apprendimento; resta la skill.",
  learn: "Apprendi",
  learnHint: "Una missione trasforma questi passaggi in una skill che un agente può riprodurre.",
  learnBlockedFlagged: "Risolvi prima {count, plural, one {il passaggio segnalato} other {i # passaggi segnalati}}.",
  learnBlockedEmpty: "Questa registrazione non ha passaggi da apprendere.",
  autoSubmit: "Lascia che la skill esegua l’ultimo passaggio senza chiedere",
  autoSubmitHint: "Disattivato: la skill chiede conferma prima di inviare, ordinare o pubblicare qualsiasi cosa.",
  learnAgent: "Agente",
  learnAgentHint: "Vengono proposti solo gli agenti il cui backend può funzionare senza shell né scrittura di file.",
  learnAgentsLoading: "Ricerca di un agente in grado di eseguire la conversione…",
  noSafeAgent: "Nessun agente può eseguire questa conversione in sicurezza: serve un agente il cui backend possa funzionare senza shell né scrittura di file.",
  startLearning: "Avvia l’apprendimento",
  deleteRecording: "Elimina la registrazione",
  confirmDelete: "Conferma l’eliminazione",
  secretKind: {
    password: "Password (mascherata)",
    otp: "Codice monouso (mascherato)",
    card: "Dati della carta (mascherati)"
  },
  step: {
    click: "Clic",
    input: "Scrivi",
    secret: "Campo segreto",
    enter: "Premi Enter",
    navigate: "Vai a",
    newTab: "Nuova scheda",
    switchTab: "Cambia scheda",
    closeTab: "Chiudi la scheda",
    credential: "Accesso salvato",
    frame: "Passaggio manuale: riquadro incorporato ({origin})"
  },
  paramBadge: "Parametro: {name}",
  flagged: "Possibile segreto",
  frameUnknownOrigin: "Passaggio manuale: riquadro incorporato",
  frameNotice: "Timon non vede cosa fai all'interno di un riquadro incorporato (un modulo di pagamento, un captcha, una finestra di accesso). La skill appresa si fermerà qui e ti chiederà di fare questa parte da solo, quindi serve qualcuno davanti allo schermo.",
  paramName: "Nome del parametro",
  stepName: "Nome del passaggio",
  save: "Salva",
  paramNameRule: "Inizia con una lettera; solo lettere, cifre, - e _.",
  mask: "Maschera il valore",
  keep: "Mantieni così",
  param: "Rendi un parametro",
  rename: "Rinomina",
  deleteStep: "Elimina",
  deleteStepLabel: "Elimina il passaggio {n}",
  learnedHeading: "Skill appresa",
  learning: "La missione di conversione sta scrivendo la skill.",
  learnedDone: "La missione di conversione è terminata.",
  openMission: "Apri la missione",
  noSkillYet: "Nessuna skill scritta da questa missione è stata trovata.",
  refresh: "Aggiorna",
  noAgentWithProfile: "Nessun agente usa questo profilo del browser: collega la skill dalle impostazioni di un agente.",
  attach: "Collega a {agent}",
  attached: "Collegata a {agent}",
  alreadySaved: "Questa registrazione era già terminata da sola ed è stata salvata: ecco i suoi passaggi.",
  cancel: "Annulla",
  close: "Chiudi"
};

// locales/ja.json
var ja_default = {
  record: "記録",
  recordTitle: "このブラウザーでの操作を記録し、スキルとして学習させます",
  needsControl: "記録するにはこのウィンドウからブラウザーを操作してください。別のデバイスが操作中です",
  recording: "記録中",
  ended: "記録終了",
  steps: "{count} ステップ",
  stop: "停止",
  stopTitle: "記録を停止してステップを確認",
  review: "確認",
  reviewTitle: "記録を取り込んでステップを確認",
  recordings: "記録",
  reviewHeading: "記録されたステップ",
  allRecordings: "すべての記録",
  notOwner: "このブラウザープロファイルの記録を確認できるのは所有者だけです。",
  empty: "まだ記録はありません。アドレスバーの ● を押すと操作を記録します。",
  flaggedCount: "要確認 {count}",
  missionUnavailable: "変換ミッションを開けません。",
  status: {
    draft: "下書き",
    reviewed: "確認済み",
    learned: "学習済み"
  },
  titleLabel: "記録のタイトル",
  truncated: "記録がステップ数の上限に達したため、最後のステップは保持されませんでした。",
  flaggedNotice: "{count} 個のステップにシークレット (キー、トークン、カード番号) が含まれている可能性があります。「学習」の前にそれぞれをマスク、保持、または削除してください。それまでモデルには何も送信されません。",
  stepsGone: "この記録のステップは学習後に削除されました。残っているのはスキルです。",
  learn: "学習",
  learnHint: "ミッションがこれらのステップを、エージェントが再生できるスキルに変換します。",
  learnBlockedFlagged: "まず、フラグ付きの {count} 個のステップを処理してください。",
  learnBlockedEmpty: "この記録には学習するステップがありません。",
  autoSubmit: "最後のステップの送信を確認なしでスキルに任せる",
  autoSubmitHint: "オフ: スキルは送信、注文、公開の前に確認を求めます。",
  learnAgent: "エージェント",
  learnAgentHint: "シェルやファイル書き込みなしで実行できるバックエンドのエージェントだけが表示されます。",
  learnAgentsLoading: "変換を実行できるエージェントを探しています…",
  noSafeAgent: "この変換を安全に実行できるエージェントがありません。シェルやファイル書き込みなしで実行できるバックエンドのエージェントが必要です。",
  startLearning: "学習を開始",
  deleteRecording: "記録を削除",
  confirmDelete: "削除を確認",
  secretKind: {
    password: "パスワード (マスク済み)",
    otp: "ワンタイムコード (マスク済み)",
    card: "カード情報 (マスク済み)"
  },
  step: {
    click: "クリック",
    input: "入力",
    secret: "シークレットフィールド",
    enter: "Enter を押す",
    navigate: "移動先",
    newTab: "新しいタブ",
    switchTab: "タブを切り替え",
    closeTab: "タブを閉じる",
    credential: "保存されたログイン情報",
    frame: "手動ステップ: 埋め込みフレーム ({origin})"
  },
  paramBadge: "パラメーター: {name}",
  flagged: "シークレットの可能性",
  frameUnknownOrigin: "手動ステップ: 埋め込みフレーム",
  frameNotice: "埋め込みフレーム (支払いフォーム、CAPTCHA、ログイン欄) の中での操作は Timon には見えません。学習したスキルはここで一時停止し、この部分をご自身で行うよう求めるため、画面の前に人がいる必要があります。",
  paramName: "パラメーター名",
  stepName: "ステップ名",
  save: "保存",
  paramNameRule: "英字で始め、英字、数字、- と _ のみ使用してください。",
  mask: "値をマスク",
  keep: "そのまま保持",
  param: "パラメーターにする",
  rename: "名前を変更",
  deleteStep: "削除",
  deleteStepLabel: "ステップ {n} を削除",
  learnedHeading: "学習したスキル",
  learning: "変換ミッションがスキルを書いています。",
  learnedDone: "変換ミッションが完了しました。",
  openMission: "ミッションを開く",
  noSkillYet: "このミッションが書いたスキルは見つかりませんでした。",
  refresh: "更新",
  noAgentWithProfile: "このブラウザープロファイルを使うエージェントはありません。エージェントの設定からスキルを割り当ててください。",
  attach: "{agent} に割り当て",
  attached: "{agent} に割り当て済み",
  alreadySaved: "この記録はすでに自動で終了し、保存されていました。そのステップは次のとおりです。",
  cancel: "キャンセル",
  close: "閉じる"
};

// locales/ko.json
var ko_default = {
  record: "녹화",
  recordTitle: "이 브라우저에서 하는 작업을 녹화해 스킬로 학습시킵니다",
  needsControl: "녹화하려면 이 창에서 브라우저를 사용하세요. 다른 기기가 제어 중입니다",
  recording: "녹화 중",
  ended: "녹화 종료됨",
  steps: "{count}단계",
  stop: "중지",
  stopTitle: "녹화를 중지하고 단계 검토",
  review: "검토",
  reviewTitle: "녹화를 가져와 단계 검토",
  recordings: "녹화",
  reviewHeading: "녹화된 단계",
  allRecordings: "모든 녹화",
  notOwner: "이 브라우저 프로필의 녹화는 소유자만 검토할 수 있습니다.",
  empty: "아직 녹화가 없습니다. 주소 표시줄의 ●를 눌러 작업을 녹화하세요.",
  flaggedCount: "확인 필요 {count}",
  missionUnavailable: "변환 미션을 열 수 없습니다.",
  status: {
    draft: "초안",
    reviewed: "검토됨",
    learned: "학습됨"
  },
  titleLabel: "녹화 제목",
  truncated: "녹화가 단계 한도에 도달해 마지막 단계는 보관되지 않았습니다.",
  flaggedNotice: "{count}개 단계에 시크릿(키, 토큰, 카드 번호)이 있을 수 있습니다. 학습 전에 각 단계를 가리거나, 유지하거나, 삭제하세요. 그 전에는 모델로 아무것도 전송되지 않습니다.",
  stepsGone: "이 녹화의 단계는 학습 후 삭제되었습니다. 남은 것은 스킬입니다.",
  learn: "학습",
  learnHint: "미션이 이 단계들을 에이전트가 재생할 수 있는 스킬로 바꿉니다.",
  learnBlockedFlagged: "먼저 표시된 {count}개 단계를 처리하세요.",
  learnBlockedEmpty: "이 녹화에는 학습할 단계가 없습니다.",
  autoSubmit: "마지막 단계를 묻지 않고 스킬이 제출하도록 허용",
  autoSubmitHint: "꺼짐: 스킬이 전송, 주문, 게시 전에 확인을 요청합니다.",
  learnAgent: "에이전트",
  learnAgentHint: "셸이나 파일 쓰기 없이 실행할 수 있는 백엔드의 에이전트만 표시됩니다.",
  learnAgentsLoading: "변환을 실행할 수 있는 에이전트를 찾는 중…",
  noSafeAgent: "이 변환을 안전하게 실행할 수 있는 에이전트가 없습니다. 셸이나 파일 쓰기 없이 실행할 수 있는 백엔드의 에이전트가 필요합니다.",
  startLearning: "학습 시작",
  deleteRecording: "녹화 삭제",
  confirmDelete: "삭제 확인",
  secretKind: {
    password: "비밀번호 (가려짐)",
    otp: "일회용 코드 (가려짐)",
    card: "카드 정보 (가려짐)"
  },
  step: {
    click: "클릭",
    input: "입력",
    secret: "시크릿 필드",
    enter: "Enter 누르기",
    navigate: "이동",
    newTab: "새 탭",
    switchTab: "탭 전환",
    closeTab: "탭 닫기",
    credential: "저장된 로그인",
    frame: "수동 단계: 삽입된 프레임 ({origin})"
  },
  paramBadge: "매개변수: {name}",
  flagged: "시크릿일 수 있음",
  frameUnknownOrigin: "수동 단계: 삽입된 프레임",
  frameNotice: "삽입된 프레임(결제 양식, 캡차, 로그인 창) 안에서 하는 작업은 Timon이 볼 수 없습니다. 학습된 스킬은 여기서 멈추고 이 부분을 직접 하도록 요청하므로, 화면 앞에 사람이 있어야 합니다.",
  paramName: "매개변수 이름",
  stepName: "단계 이름",
  save: "저장",
  paramNameRule: "문자로 시작하고 문자, 숫자, -, _만 사용하세요.",
  mask: "값 가리기",
  keep: "그대로 유지",
  param: "매개변수로 만들기",
  rename: "이름 바꾸기",
  deleteStep: "삭제",
  deleteStepLabel: "{n}단계 삭제",
  learnedHeading: "학습한 스킬",
  learning: "변환 미션이 스킬을 작성하고 있습니다.",
  learnedDone: "변환 미션이 완료되었습니다.",
  openMission: "미션 열기",
  noSkillYet: "이 미션이 작성한 스킬을 찾지 못했습니다.",
  refresh: "새로 고침",
  noAgentWithProfile: "이 브라우저 프로필을 사용하는 에이전트가 없습니다. 에이전트 설정에서 스킬을 연결하세요.",
  attach: "{agent}에 연결",
  attached: "{agent}에 연결됨",
  alreadySaved: "이 녹화는 이미 자동으로 종료되어 저장되었습니다. 단계는 다음과 같습니다.",
  cancel: "취소",
  close: "닫기"
};

// locales/nl.json
var nl_default = {
  record: "Opnemen",
  recordTitle: "Neem op wat je in deze browser doet, om het als skill aan te leren",
  needsControl: "Gebruik de browser vanuit dit venster om op te nemen: een ander apparaat bestuurt hem",
  recording: "Opname loopt",
  ended: "Opname beëindigd",
  steps: "{count, plural, one {# stap} other {# stappen}}",
  stop: "Stoppen",
  stopTitle: "Opname stoppen en de stappen nakijken",
  review: "Nakijken",
  reviewTitle: "Opname ophalen en de stappen nakijken",
  recordings: "Opnamen",
  reviewHeading: "Opgenomen stappen",
  allRecordings: "Alle opnamen",
  notOwner: "Alleen de eigenaar van dit browserprofiel kan de opnamen nakijken.",
  empty: "Nog geen opname. Druk op ● in de adresbalk om op te nemen wat je doet.",
  flaggedCount: "{count} na te kijken",
  missionUnavailable: "De omzettingsmissie kan niet worden geopend.",
  status: {
    draft: "Concept",
    reviewed: "Nagekeken",
    learned: "Aangeleerd"
  },
  titleLabel: "Titel van de opname",
  truncated: "De opname heeft haar stappenlimiet bereikt: de laatste stappen zijn niet bewaard.",
  flaggedNotice: "{count, plural, one {# stap kan} other {# stappen kunnen}} een geheim bevatten (een sleutel, een token, een kaartnummer). Maskeer, bewaar of verwijder elke stap vóór Aanleren: daarvoor wordt niets naar een model gestuurd.",
  stepsGone: "De stappen van deze opname zijn na het aanleren verwijderd; de skill is wat overblijft.",
  learn: "Aanleren",
  learnHint: "Een missie maakt van deze stappen een skill die een agent kan herhalen.",
  learnBlockedFlagged: "Handel eerst {count, plural, one {de gemarkeerde stap} other {de # gemarkeerde stappen}} af.",
  learnBlockedEmpty: "Deze opname heeft geen stap om aan te leren.",
  autoSubmit: "De skill de laatste stap zonder vragen laten verzenden",
  autoSubmitHint: "Uit: de skill vraagt om bevestiging voordat hij iets verzendt, bestelt of publiceert.",
  learnAgent: "Agent",
  learnAgentHint: "Alleen agents waarvan de backend zonder shell en zonder schrijven naar bestanden kan draaien, worden aangeboden.",
  learnAgentsLoading: "Een agent zoeken die de omzetting kan uitvoeren…",
  noSafeAgent: "Geen agent kan deze omzetting veilig uitvoeren: er is een agent nodig waarvan de backend zonder shell en zonder schrijven naar bestanden kan draaien.",
  startLearning: "Aanleren starten",
  deleteRecording: "Opname verwijderen",
  confirmDelete: "Verwijderen bevestigen",
  secretKind: {
    password: "Wachtwoord (gemaskeerd)",
    otp: "Eenmalige code (gemaskeerd)",
    card: "Kaartgegevens (gemaskeerd)"
  },
  step: {
    click: "Klikken",
    input: "Typen",
    secret: "Geheim veld",
    enter: "Op Enter drukken",
    navigate: "Naar",
    newTab: "Nieuw tabblad",
    switchTab: "Tabblad wisselen",
    closeTab: "Tabblad sluiten",
    credential: "Opgeslagen login",
    frame: "Handmatige stap: ingesloten frame ({origin})"
  },
  paramBadge: "Parameter: {name}",
  flagged: "Mogelijk geheim",
  frameUnknownOrigin: "Handmatige stap: ingesloten frame",
  frameNotice: "Timon ziet niet wat je in een ingesloten frame doet (een betaalformulier, een captcha, een inlogvak). De geleerde skill pauzeert hier en vraagt je dit deel zelf te doen, dus er moet iemand achter het scherm zitten.",
  paramName: "Parameternaam",
  stepName: "Stapnaam",
  save: "Opslaan",
  paramNameRule: "Begin met een letter; alleen letters, cijfers, - en _.",
  mask: "Waarde maskeren",
  keep: "Zo laten",
  param: "Parameter van maken",
  rename: "Hernoemen",
  deleteStep: "Verwijderen",
  deleteStepLabel: "Stap {n} verwijderen",
  learnedHeading: "Aangeleerde skill",
  learning: "De omzettingsmissie schrijft de skill.",
  learnedDone: "De omzettingsmissie is klaar.",
  openMission: "Missie openen",
  noSkillYet: "Geen skill gevonden die door deze missie is geschreven.",
  refresh: "Vernieuwen",
  noAgentWithProfile: "Geen agent gebruikt dit browserprofiel: koppel de skill via de instellingen van een agent.",
  attach: "Aan {agent} koppelen",
  attached: "Gekoppeld aan {agent}",
  alreadySaved: "Deze opname was al vanzelf beëindigd en opgeslagen: hier zijn de stappen.",
  cancel: "Annuleren",
  close: "Sluiten"
};

// locales/pl.json
var pl_default = {
  record: "Nagrywaj",
  recordTitle: "Nagraj, co robisz w tej przeglądarce, aby nauczyć tego jako umiejętności",
  needsControl: "Aby nagrywać, używaj przeglądarki z tego okna: steruje nią inne urządzenie",
  recording: "Nagrywanie",
  ended: "Nagrywanie zakończone",
  steps: "{count} {count, plural, one {krok} few {kroki} many {kroków} other {kroku}}",
  stop: "Zatrzymaj",
  stopTitle: "Zatrzymaj nagrywanie i przejrzyj kroki",
  review: "Przejrzyj",
  reviewTitle: "Pobierz nagranie i przejrzyj jego kroki",
  recordings: "Nagrania",
  reviewHeading: "Nagrane kroki",
  allRecordings: "Wszystkie nagrania",
  notOwner: "Tylko właściciel tego profilu przeglądarki może przeglądać jego nagrania.",
  empty: "Brak nagrań. Naciśnij ● na pasku adresu, aby nagrać, co robisz.",
  flaggedCount: "do sprawdzenia: {count}",
  missionUnavailable: "Nie można otworzyć misji konwersji.",
  status: {
    draft: "Szkic",
    reviewed: "Przejrzane",
    learned: "Nauczone"
  },
  titleLabel: "Tytuł nagrania",
  truncated: "Nagranie osiągnęło limit kroków: ostatnie kroki nie zostały zachowane.",
  flaggedNotice: "Kroki, które mogą zawierać sekret (klucz, token, numer karty): {count}. Przed Naucz zamaskuj, zachowaj lub usuń każdy z nich: wcześniej nic nie jest wysyłane do modelu.",
  stepsGone: "Kroki tego nagrania usunięto po nauce; pozostaje umiejętność.",
  learn: "Naucz",
  learnHint: "Misja zamienia te kroki w umiejętność, którą agent może odtworzyć.",
  learnBlockedFlagged: "Najpierw rozstrzygnij oznaczone kroki ({count}).",
  learnBlockedEmpty: "To nagranie nie ma kroków do nauczenia.",
  autoSubmit: "Pozwól umiejętności wykonać ostatni krok bez pytania",
  autoSubmitHint: "Wyłączone: umiejętność prosi o potwierdzenie przed wysłaniem, zamówieniem lub opublikowaniem czegokolwiek.",
  learnAgent: "Agent",
  learnAgentHint: "Proponowani są tylko agenci, których backend może działać bez powłoki i bez zapisu plików.",
  learnAgentsLoading: "Szukanie agenta, który może wykonać konwersję…",
  noSafeAgent: "Żaden agent nie może bezpiecznie wykonać tej konwersji: potrzebny jest agent, którego backend może działać bez powłoki i bez zapisu plików.",
  startLearning: "Rozpocznij naukę",
  deleteRecording: "Usuń nagranie",
  confirmDelete: "Potwierdź usunięcie",
  secretKind: {
    password: "Hasło (zamaskowane)",
    otp: "Kod jednorazowy (zamaskowany)",
    card: "Dane karty (zamaskowane)"
  },
  step: {
    click: "Kliknięcie",
    input: "Wpisanie",
    secret: "Pole sekretu",
    enter: "Naciśnij Enter",
    navigate: "Przejdź do",
    newTab: "Nowa karta",
    switchTab: "Zmiana karty",
    closeTab: "Zamknięcie karty",
    credential: "Zapisane logowanie",
    frame: "Krok ręczny: osadzona ramka ({origin})"
  },
  paramBadge: "Parametr: {name}",
  flagged: "Możliwy sekret",
  frameUnknownOrigin: "Krok ręczny: osadzona ramka",
  frameNotice: "Timon nie widzi, co robisz wewnątrz osadzonej ramki (formularz płatności, captcha, okno logowania). Nauczona umiejętność zatrzyma się tutaj i poprosi Cię o wykonanie tej części samodzielnie, więc ktoś musi być przy ekranie.",
  paramName: "Nazwa parametru",
  stepName: "Nazwa kroku",
  save: "Zapisz",
  paramNameRule: "Zacznij od litery; tylko litery, cyfry, - i _.",
  mask: "Zamaskuj wartość",
  keep: "Zachowaj bez zmian",
  param: "Zrób z tego parametr",
  rename: "Zmień nazwę",
  deleteStep: "Usuń",
  deleteStepLabel: "Usuń krok {n}",
  learnedHeading: "Nauczona umiejętność",
  learning: "Misja konwersji pisze umiejętność.",
  learnedDone: "Misja konwersji zakończona.",
  openMission: "Otwórz misję",
  noSkillYet: "Nie znaleziono umiejętności napisanej przez tę misję.",
  refresh: "Odśwież",
  noAgentWithProfile: "Żaden agent nie używa tego profilu przeglądarki: dołącz umiejętność z ustawień agenta.",
  attach: "Dołącz do {agent}",
  attached: "Dołączono do {agent}",
  alreadySaved: "To nagranie zakończyło się już samo i zostało zapisane: oto jego kroki.",
  cancel: "Anuluj",
  close: "Zamknij"
};

// locales/pt-BR.json
var pt_BR_default = {
  record: "Gravar",
  recordTitle: "Grave o que você faz neste navegador para ensiná-lo como uma skill",
  needsControl: "Use o navegador desta janela para gravar: outro dispositivo o está controlando",
  recording: "Gravando",
  ended: "Gravação encerrada",
  steps: "{count, plural, one {# passo} other {# passos}}",
  stop: "Parar",
  stopTitle: "Parar a gravação e revisar os passos",
  review: "Revisar",
  reviewTitle: "Coletar a gravação e revisar seus passos",
  recordings: "Gravações",
  reviewHeading: "Passos gravados",
  allRecordings: "Todas as gravações",
  notOwner: "Somente o dono deste perfil de navegador pode revisar suas gravações.",
  empty: "Nenhuma gravação ainda. Pressione ● na barra de endereço para gravar o que você faz.",
  flaggedCount: "{count} para verificar",
  missionUnavailable: "Não foi possível abrir a missão de conversão.",
  status: {
    draft: "Rascunho",
    reviewed: "Revisada",
    learned: "Aprendida"
  },
  titleLabel: "Título da gravação",
  truncated: "A gravação atingiu o limite de passos: os últimos passos não foram mantidos.",
  flaggedNotice: "{count, plural, one {# passo pode} other {# passos podem}} conter um segredo (uma chave, um token, um número de cartão). Oculte, mantenha ou exclua cada um antes de Aprender: nada é enviado a um modelo antes disso.",
  stepsGone: "Os passos desta gravação foram excluídos após o aprendizado; a skill é o que resta.",
  learn: "Aprender",
  learnHint: "Uma missão transforma estes passos em uma skill que um agente pode reproduzir.",
  learnBlockedFlagged: "Resolva primeiro {count, plural, one {o passo sinalizado} other {os # passos sinalizados}}.",
  learnBlockedEmpty: "Esta gravação não tem nenhum passo para aprender.",
  autoSubmit: "Deixar a skill enviar o passo final sem perguntar",
  autoSubmitHint: "Desativado: a skill pede confirmação antes de enviar, pedir ou publicar qualquer coisa.",
  learnAgent: "Agente",
  learnAgentHint: "Somente agentes cujo backend pode rodar sem shell nem gravação de arquivos são oferecidos.",
  learnAgentsLoading: "Procurando um agente que possa executar a conversão…",
  noSafeAgent: "Nenhum agente pode executar esta conversão com segurança: é preciso um agente cujo backend possa rodar sem shell nem gravação de arquivos.",
  startLearning: "Iniciar o aprendizado",
  deleteRecording: "Excluir a gravação",
  confirmDelete: "Confirmar a exclusão",
  secretKind: {
    password: "Senha (oculta)",
    otp: "Código de uso único (oculto)",
    card: "Dados do cartão (ocultos)"
  },
  step: {
    click: "Clicar",
    input: "Digitar",
    secret: "Campo secreto",
    enter: "Pressionar Enter",
    navigate: "Ir para",
    newTab: "Nova aba",
    switchTab: "Trocar de aba",
    closeTab: "Fechar a aba",
    credential: "Login salvo",
    frame: "Etapa manual: quadro incorporado ({origin})"
  },
  paramBadge: "Parâmetro: {name}",
  flagged: "Possível segredo",
  frameUnknownOrigin: "Etapa manual: quadro incorporado",
  frameNotice: "O Timon não vê o que você faz dentro de um quadro incorporado (um formulário de pagamento, um captcha, uma caixa de login). A skill aprendida vai pausar aqui e pedir que você faça essa parte, então precisa de alguém diante da tela.",
  paramName: "Nome do parâmetro",
  stepName: "Nome do passo",
  save: "Salvar",
  paramNameRule: "Comece com uma letra; somente letras, dígitos, - e _.",
  mask: "Ocultar o valor",
  keep: "Manter como está",
  param: "Transformar em parâmetro",
  rename: "Renomear",
  deleteStep: "Excluir",
  deleteStepLabel: "Excluir o passo {n}",
  learnedHeading: "Skill aprendida",
  learning: "A missão de conversão está escrevendo a skill.",
  learnedDone: "A missão de conversão foi concluída.",
  openMission: "Abrir a missão",
  noSkillYet: "Nenhuma skill escrita por esta missão foi encontrada.",
  refresh: "Atualizar",
  noAgentWithProfile: "Nenhum agente usa este perfil de navegador: anexe a skill pelas configurações de um agente.",
  attach: "Anexar a {agent}",
  attached: "Anexada a {agent}",
  alreadySaved: "Esta gravação já havia terminado sozinha e sido salva: aqui estão seus passos.",
  cancel: "Cancelar",
  close: "Fechar"
};

// locales/zh-CN.json
var zh_CN_default = {
  record: "录制",
  recordTitle: "录制你在此浏览器中的操作，用于生成技能",
  needsControl: "另一台设备正在控制浏览器。请在此窗口接管后再录制。",
  recording: "正在录制",
  ended: "录制已结束",
  steps: "{count} 个步骤",
  stop: "停止",
  stopTitle: "停止录制并检查步骤",
  review: "检查",
  reviewTitle: "收集录制内容并检查步骤",
  recordings: "录制记录",
  reviewHeading: "已录制的步骤",
  allRecordings: "所有录制记录",
  notOwner: "只有此浏览器配置的所有者才能检查录制记录。",
  empty: "尚无录制记录。点击地址栏中的 ● 即可录制操作。",
  flaggedCount: "{count} 项待检查",
  missionUnavailable: "无法打开用于转换的任务会话。",
  status: {
    draft: "草稿",
    reviewed: "已检查",
    learned: "已生成技能"
  },
  titleLabel: "录制标题",
  truncated: "录制已达到步骤上限，最后的步骤未保存。",
  flaggedNotice: "有 {count} 个步骤可能包含敏感信息（如密钥、令牌或银行卡号）。开始学习前，请逐一遮盖、保留或删除；在此之前，不会向模型发送任何内容。",
  stepsGone: "学习完成后，录制步骤已删除，仅保留生成的技能。",
  learn: "学习",
  learnHint: "任务会话会将这些步骤转化为智能体可以复现的技能。",
  learnBlockedFlagged: "请先处理标记的 {count} 个步骤。",
  learnBlockedEmpty: "此录制没有可供学习的步骤。",
  autoSubmit: "允许技能直接提交最后一步，无需确认",
  autoSubmitHint: "关闭后，技能会在发送、下单或发布前请求确认。",
  learnAgent: "智能体",
  learnAgentHint: "仅列出后端无需 Shell 或写入文件即可运行的智能体。",
  learnAgentsLoading: "正在查找可以执行转换的智能体…",
  noSafeAgent: "没有智能体可以安全地执行此转换：需要后端无需 Shell 或写入文件即可运行的智能体。",
  startLearning: "开始学习",
  deleteRecording: "删除录制记录",
  confirmDelete: "确认删除",
  secretKind: {
    password: "密码（已遮盖）",
    otp: "一次性验证码（已遮盖）",
    card: "银行卡信息（已遮盖）"
  },
  step: {
    click: "点击",
    input: "输入",
    secret: "敏感字段",
    enter: "按 Enter",
    navigate: "前往",
    newTab: "新建标签页",
    switchTab: "切换标签页",
    closeTab: "关闭标签页",
    credential: "已保存的登录凭据",
    frame: "手动步骤：嵌入框架 ({origin})"
  },
  paramBadge: "参数：{name}",
  flagged: "可能含敏感信息",
  frameUnknownOrigin: "手动步骤：嵌入框架",
  frameNotice: "Timon 看不到你在嵌入框架（支付表单、验证码、登录框）中的操作。学到的技能会在此暂停，请你亲自完成这一部分，因此需要有人在屏幕前。",
  paramName: "参数名称",
  stepName: "步骤名称",
  save: "保存",
  paramNameRule: "须以字母开头，只能包含字母、数字、- 和 _。",
  mask: "遮盖内容",
  keep: "保留原样",
  param: "设为参数",
  rename: "重命名",
  deleteStep: "删除",
  deleteStepLabel: "删除第 {n} 步",
  learnedHeading: "生成的技能",
  learning: "转换会话正在编写技能。",
  learnedDone: "转换会话已完成。",
  openMission: "打开任务会话",
  noSkillYet: "未找到此会话编写的技能。",
  refresh: "刷新",
  noAgentWithProfile: "没有智能体使用此浏览器配置。请在智能体的设置中添加此技能。",
  attach: "添加到 {agent}",
  attached: "已添加到 {agent}",
  alreadySaved: "录制已自动结束并保存，以下是录制的步骤。",
  cancel: "取消",
  close: "关闭"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/steps.ts
function stepCount(count) {
  return t("steps", { count });
}
var PARAMETER_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
var SECRET_PLACEHOLDER = /^\{SECRET:[^{}]*\}$/;
function isMaskedValue(value) {
  return typeof value === "string" && SECRET_PLACEHOLDER.test(value);
}
function maskableValue(step) {
  if (step.value !== void 0 && step.value !== "") return isMaskedValue(step.value) ? null : step.value;
  if (step.text && !isMaskedValue(step.text)) return step.text;
  return null;
}

// src/review.tsx
var iconButton = "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";
var action = "inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-xs hover:bg-muted disabled:opacity-40";
var primary = "inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40";
var field = "min-w-0 rounded-md border border-input bg-field-page px-2 py-1 text-xs [@media_(pointer:coarse)]:text-[16px]";
var FINISHED_MISSION = /* @__PURE__ */ new Set(["completed", "failed", "terminated"]);
async function getJson(url, init) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...init });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(apiErrorMessage(value, { status: response.status }));
  return value;
}
var recordingUrl = (id) => `/api/ui/native-browser/recordings/${encodeURIComponent(id)}`;
async function openLearnMission(missionId) {
  const mission = await getJson(`/api/ui/missions/${encodeURIComponent(missionId)}?view=status`);
  if (typeof mission.agent_name !== "string") throw new Error(t("missionUnavailable"));
  openChat(mission.agent_name, missionId);
}
function formatDate(ms) {
  return formatDateTime(ms, { dateStyle: "medium", timeStyle: "short" });
}
function statusLabel(meta) {
  return t(`status.${meta.status}`);
}
function BrowserRecordingReview() {
  const chrome = useBrowserChrome();
  const recording = useBrowserRecording();
  if (!chrome || !recording) return null;
  const selected = recording.selectedId;
  return /* @__PURE__ */ createElement3("div", { "data-browser-recording-review": "", className: "flex min-h-full flex-col gap-3 p-3" }, /* @__PURE__ */ createElement3("header", { className: "flex items-center gap-2" }, selected && /* @__PURE__ */ createElement3("button", { type: "button", className: iconButton, "aria-label": t("allRecordings"), onClick: () => recording.openReview(null) }, /* @__PURE__ */ createElement3(ArrowLeft, { className: "size-4" })), /* @__PURE__ */ createElement3("h2", { className: "flex-1 text-sm font-medium" }, t("reviewHeading")), /* @__PURE__ */ createElement3("button", { type: "button", className: iconButton, "aria-label": t("close"), onClick: chrome.closeDrawer }, /* @__PURE__ */ createElement3(X, { className: "size-4" }))), recording.owner === false ? /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t("notOwner")) : selected ? /* @__PURE__ */ createElement3(RecordingDetail, { key: selected, id: selected }) : /* @__PURE__ */ createElement3(RecordingList, null));
}
function RecordingList() {
  const recording = useBrowserRecording();
  if (!recording) return null;
  if (recording.recordings.length === 0) return /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t("empty"));
  return /* @__PURE__ */ createElement3("ul", { className: "space-y-2" }, recording.recordings.map((meta) => /* @__PURE__ */ createElement3("li", { key: meta.id }, /* @__PURE__ */ createElement3("button", { type: "button", className: "flex w-full flex-col gap-0.5 rounded-lg bg-muted/40 p-2 text-left hover:bg-muted", onClick: () => recording.openReview(meta.id) }, /* @__PURE__ */ createElement3("span", { className: "truncate text-xs font-medium" }, meta.title), /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground tabular-nums" }, formatDate(meta.createdAt), " · ", stepCount(meta.steps), " · ", statusLabel(meta)), meta.flagged > 0 && /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-warning" }, t("flaggedCount", { count: meta.flagged }))))));
}
function RecordingDetail({ id }) {
  const labelOf = useAgentLabels();
  const recording = useBrowserRecording();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [working, setWorking] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState("");
  const [confirmLearn, setConfirmLearn] = useState(false);
  const [autoSubmit, setAutoSubmit] = useState(false);
  const [learnAgents, setLearnAgents] = useState(null);
  const [learnAgent, setLearnAgent] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const read = recording?.read;
  useEffect(() => {
    if (!confirmLearn) return;
    let live = true;
    setLearnAgents(null);
    getJson(`${recordingUrl(id)}/learn-agents`).then(({ agents }) => {
      if (!live) return;
      setLearnAgents(agents);
      setLearnAgent(agents[0]?.name ?? "");
    }, (err) => {
      if (live) {
        setLearnAgents([]);
        setError(err.message);
      }
    });
    return () => {
      live = false;
    };
  }, [confirmLearn, id]);
  useEffect(() => {
    if (!read) return;
    let live = true;
    read(id).then((value) => {
      if (live) {
        setDetail(value);
        setTitle(value.recording.title);
      }
    }, (err) => {
      if (live) setError(err.message);
    });
    return () => {
      live = false;
    };
  }, [id, read]);
  const patch = recording?.patch;
  const apply2 = useCallback(async (ops) => {
    if (!patch) return;
    setWorking(true);
    setError(null);
    try {
      const next = await patch(id, ops);
      setDetail(next);
      setTitle(next.recording.title);
      setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }, [id, patch]);
  if (!recording) return null;
  if (!detail) return error ? /* @__PURE__ */ createElement3("p", { role: "alert", className: "text-xs text-destructive" }, error) : /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-4 animate-spin text-muted-foreground" });
  const meta = detail.recording;
  const editable = meta.status !== "learned" && !!detail.steps;
  const learnBlocked = meta.flagged > 0 ? t("learnBlockedFlagged", { count: meta.flagged }) : meta.steps === 0 ? t("learnBlockedEmpty") : null;
  const learn = async () => {
    setWorking(true);
    setError(null);
    try {
      const learned = await recording.learn(id, { autoSubmit, agent: learnAgent });
      setDetail({ recording: learned.recording, steps: detail.steps });
      setConfirmLearn(false);
      await openLearnMission(learned.missionId);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  };
  const remove = async () => {
    setWorking(true);
    setError(null);
    try {
      await recording.remove(id);
    } catch (err) {
      setError(err.message);
      setWorking(false);
    }
  };
  const saveTitle = () => {
    const next = title.trim();
    if (editable && next && next !== meta.title) void apply2([{ op: "rename", title: next }]);
  };
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-3" }, /* @__PURE__ */ createElement3("div", { className: "space-y-1" }, /* @__PURE__ */ createElement3(
    "input",
    {
      className: cn(field, "w-full text-sm font-medium"),
      "aria-label": t("titleLabel"),
      value: title,
      disabled: !editable || working,
      maxLength: 120,
      onChange: (event) => setTitle(event.target.value),
      onBlur: saveTitle,
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          saveTitle();
        }
      }
    }
  ), /* @__PURE__ */ createElement3("p", { className: "truncate text-[11px] text-muted-foreground tabular-nums", title: meta.startUrl }, formatDate(meta.createdAt), " · ", stepCount(meta.steps), " · ", statusLabel(meta), meta.startUrl ? ` · ${meta.startUrl}` : ""), meta.truncated && /* @__PURE__ */ createElement3("p", { className: "text-[11px] text-muted-foreground" }, t("truncated"))), recording.alreadySaved && recording.selectedId === id && /* @__PURE__ */ createElement3("p", { role: "status", "data-already-saved": "", className: "rounded-md bg-muted/60 p-2 text-xs text-muted-foreground" }, t("alreadySaved")), error && /* @__PURE__ */ createElement3("p", { role: "alert", className: "rounded-md bg-destructive/10 p-2 text-xs text-destructive" }, error), meta.flagged > 0 && editable && /* @__PURE__ */ createElement3("p", { "data-flagged-notice": "", className: "flex items-start gap-2 rounded-lg bg-warning/10 p-2 text-xs text-warning" }, /* @__PURE__ */ createElement3(ShieldAlert, { className: "mt-0.5 size-4 shrink-0" }), t("flaggedNotice", { count: meta.flagged })), detail.steps ? /* @__PURE__ */ createElement3("ol", { className: "space-y-2" }, detail.steps.map((step) => /* @__PURE__ */ createElement3(
    StepCard,
    {
      key: step.n,
      step,
      editable,
      working,
      editing: editing?.step === step.n ? editing : null,
      setEditing,
      apply: apply2
    }
  ))) : /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t("stepsGone")), meta.status === "learned" ? /* @__PURE__ */ createElement3(LearnedCard, { meta }) : editable && /* @__PURE__ */ createElement3("section", { "aria-label": t("learn"), className: "space-y-2 rounded-lg bg-muted/40 p-2" }, !confirmLearn ? /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement3("button", { type: "button", className: primary, disabled: !!learnBlocked || working, onClick: () => setConfirmLearn(true) }, /* @__PURE__ */ createElement3(GraduationCap, { className: "size-3.5" }), t("learn")), /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground" }, learnBlocked ?? t("learnHint"))) : /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("label", { className: "flex items-start gap-2 text-xs" }, /* @__PURE__ */ createElement3("input", { type: "checkbox", className: "mt-0.5", checked: autoSubmit, onChange: (event) => setAutoSubmit(event.target.checked) }), /* @__PURE__ */ createElement3("span", null, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t("autoSubmit")), /* @__PURE__ */ createElement3("span", { className: "block text-[11px] text-muted-foreground" }, t("autoSubmitHint")))), learnAgents === null ? /* @__PURE__ */ createElement3("p", { className: "flex items-center gap-2 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }), t("learnAgentsLoading")) : learnAgents.length === 0 ? /* @__PURE__ */ createElement3("p", { role: "status", "data-no-safe-agent": "", className: "rounded-md bg-warning/10 p-2 text-xs text-warning" }, t("noSafeAgent")) : /* @__PURE__ */ createElement3("label", { className: "flex flex-col gap-1 text-xs" }, /* @__PURE__ */ createElement3("span", { className: "font-medium" }, t("learnAgent")), /* @__PURE__ */ createElement3("select", { className: field, value: learnAgent, disabled: working, onChange: (event) => setLearnAgent(event.target.value) }, learnAgents.map((agent) => /* @__PURE__ */ createElement3("option", { key: agent.name, value: agent.name }, labelOf(agent.name)))), /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground" }, t("learnAgentHint"))), /* @__PURE__ */ createElement3("div", { className: "flex gap-2" }, /* @__PURE__ */ createElement3("button", { type: "button", className: primary, disabled: !!learnBlocked || working || !learnAgent, onClick: () => void learn() }, working ? /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement3(GraduationCap, { className: "size-3.5" }), t("startLearning")), /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => setConfirmLearn(false) }, t("cancel"))))), /* @__PURE__ */ createElement3("div", { className: "flex justify-end" }, !confirmDelete ? /* @__PURE__ */ createElement3("button", { type: "button", className: cn(action, "text-destructive"), disabled: working, onClick: () => setConfirmDelete(true) }, /* @__PURE__ */ createElement3(Trash2, { className: "size-3.5" }), t("deleteRecording")) : /* @__PURE__ */ createElement3("button", { type: "button", className: cn(action, "bg-destructive/10 text-destructive"), disabled: working, onClick: () => void remove() }, /* @__PURE__ */ createElement3(Trash2, { className: "size-3.5" }), t("confirmDelete"))));
}
function stepDetail(step) {
  if (step.type === "input") return step.value ?? null;
  if (step.type === "navigate" || step.type === "newTab") return step.url ?? null;
  if (step.type === "credential") return step.origin ?? null;
  if (step.type === "secret") return step.secret ? t(`secretKind.${step.secret}`) : null;
  return null;
}
function stepTitle(step) {
  if (step.type === "frame") {
    return step.origin ? t("step.frame", { origin: step.origin }) : t("frameUnknownOrigin");
  }
  return t(`step.${step.type}`);
}
function StepCard({ step, editable, working, editing, setEditing, apply: apply2 }) {
  const flagged = !!step.flagged;
  const manual = step.type === "frame";
  const label = step.name || step.text || step.selector || "";
  const detail = stepDetail(step);
  const maskable = maskableValue(step) !== null;
  const nameValid = editing?.kind === "param" ? PARAMETER_NAME.test(editing.value) : true;
  const save = () => {
    if (!editing || !nameValid) return;
    void apply2([editing.kind === "param" ? { op: "param", step: step.n, name: editing.value } : { op: "rename", step: step.n, name: editing.value }]);
  };
  return /* @__PURE__ */ createElement3(
    "li",
    {
      "data-step": step.n,
      "data-flagged": flagged ? step.flagged : void 0,
      "data-manual-step": manual ? "" : void 0,
      className: cn("space-y-1.5 rounded-lg p-2 text-xs", flagged || manual ? "bg-warning/10 ring-1 ring-warning/50" : "bg-muted/40")
    },
    /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap items-center gap-1.5" }, /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground tabular-nums" }, step.n), manual && /* @__PURE__ */ createElement3(Hand, { className: "size-3.5 text-warning" }), /* @__PURE__ */ createElement3("span", { className: "break-all font-medium" }, stepTitle(step)), step.param && /* @__PURE__ */ createElement3("span", { className: "rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary" }, t("paramBadge", { name: step.param })), flagged && /* @__PURE__ */ createElement3("span", { className: "inline-flex items-center gap-1 rounded-full bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning" }, /* @__PURE__ */ createElement3(ShieldAlert, { className: "size-3" }), t("flagged"))),
    label && /* @__PURE__ */ createElement3("p", { className: "break-words" }, label),
    manual && /* @__PURE__ */ createElement3("p", { role: "note", className: "text-warning" }, t("frameNotice")),
    detail && /* @__PURE__ */ createElement3("p", { className: "break-all text-muted-foreground" }, detail),
    editing && /* @__PURE__ */ createElement3("form", { className: "flex flex-wrap items-center gap-1.5", onSubmit: (event) => {
      event.preventDefault();
      save();
    } }, /* @__PURE__ */ createElement3(
      "input",
      {
        autoFocus: true,
        className: cn(field, "flex-1"),
        "aria-label": editing.kind === "param" ? t("paramName") : t("stepName"),
        value: editing.value,
        maxLength: editing.kind === "param" ? 64 : 120,
        onChange: (event) => setEditing({ ...editing, value: event.target.value })
      }
    ), /* @__PURE__ */ createElement3("button", { type: "submit", className: primary, disabled: working || !nameValid }, /* @__PURE__ */ createElement3(Check, { className: "size-3.5" }), t("save")), /* @__PURE__ */ createElement3("button", { type: "button", className: action, onClick: () => setEditing(null) }, t("cancel")), !nameValid && /* @__PURE__ */ createElement3("span", { className: "w-full text-[11px] text-destructive" }, t("paramNameRule"))),
    editable && !editing && /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-1.5" }, flagged ? /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3("button", { type: "button", className: primary, disabled: working, onClick: () => void apply2([{ op: "mask", step: step.n }]) }, /* @__PURE__ */ createElement3(EyeOff, { className: "size-3.5" }), t("mask")), /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => void apply2([{ op: "unmask", step: step.n }]) }, t("keep")), step.type === "input" && /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => setEditing({ step: step.n, kind: "param", value: "" }) }, /* @__PURE__ */ createElement3(Variable, { className: "size-3.5" }), t("param"))) : /* @__PURE__ */ createElement3(Fragment, null, maskable && /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => void apply2([{ op: "mask", step: step.n }]) }, /* @__PURE__ */ createElement3(EyeOff, { className: "size-3.5" }), t("mask")), step.type === "input" && !step.param && /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => setEditing({ step: step.n, kind: "param", value: "" }) }, /* @__PURE__ */ createElement3(Variable, { className: "size-3.5" }), t("param")), /* @__PURE__ */ createElement3("button", { type: "button", className: action, disabled: working, onClick: () => setEditing({ step: step.n, kind: "rename", value: step.name ?? "" }) }, /* @__PURE__ */ createElement3(Pencil, { className: "size-3.5" }), t("rename"))), /* @__PURE__ */ createElement3("button", { type: "button", className: cn(action, "text-destructive"), disabled: working, "aria-label": t("deleteStepLabel", { n: step.n }), onClick: () => void apply2([{ op: "drop", step: step.n }]) }, /* @__PURE__ */ createElement3(Trash2, { className: "size-3.5" }), t("deleteStep")))
  );
}
function LearnedCard({ meta }) {
  const labelOf = useAgentLabels();
  const missionId = meta.learnMissionId;
  const [mission, setMission] = useState(null);
  const [skillId, setSkillId] = useState(meta.learnedSkillId ?? null);
  const [noSkill, setNoSkill] = useState(false);
  const [skill, setSkill] = useState(null);
  const [agents, setAgents] = useState([]);
  const [error, setError] = useState(null);
  const [attaching, setAttaching] = useState(null);
  const [round, setRound] = useState(0);
  const finished = !!skillId || !!mission && (mission.turn_complete === true || FINISHED_MISSION.has(mission.status ?? ""));
  useEffect(() => {
    if (!missionId || finished) return;
    let live = true;
    let timer;
    const poll = () => {
      getJson(`/api/ui/missions/${encodeURIComponent(missionId)}?view=status`).then((value) => {
        if (live) setMission(value);
      }, (err) => {
        if (live) setError(err.message);
      }).finally(() => {
        if (live) timer = setTimeout(poll, 3e3);
      });
    };
    poll();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [missionId, finished]);
  useEffect(() => {
    if (!finished || skillId) return;
    let live = true;
    getJson(recordingUrl(meta.id)).then(({ recording }) => {
      if (!live) return;
      replaceBrowserRecording(recording.profileId, recording);
      setSkillId(recording.learnedSkillId ?? null);
      setNoSkill(!recording.learnedSkillId);
    }, (err) => {
      if (live) setError(err.message);
    });
    return () => {
      live = false;
    };
  }, [finished, skillId, meta.id, round]);
  useEffect(() => {
    if (!skillId) return;
    let live = true;
    Promise.all([getJson("/api/ui/skills"), getJson("/api/ui/agents")]).then(([skillList, agentList]) => {
      if (!live) return;
      setSkill(skillList.skills.find((row) => row.id === skillId) ?? { id: skillId, title: skillId });
      setAgents(agentList.agents.filter((agent) => agent.browser_profile_id === meta.profileId));
    }, (err) => {
      if (live) setError(err.message);
    });
    return () => {
      live = false;
    };
  }, [skillId, meta.profileId]);
  const attach = async (skill2, agent) => {
    setAttaching(`${skill2}:${agent.name}`);
    setError(null);
    const next = [.../* @__PURE__ */ new Set([...agent.skills ?? [], skill2])];
    try {
      await getJson(`/api/ui/agents/${encodeURIComponent(agent.name)}/config`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ skills: next })
      });
      setAgents((rows) => rows.map((row) => row.name === agent.name ? { ...row, skills: next } : row));
    } catch (err) {
      setError(err.message);
    } finally {
      setAttaching(null);
    }
  };
  return /* @__PURE__ */ createElement3("section", { "aria-label": t("learnedHeading"), "data-learned-card": "", className: "space-y-2 rounded-lg bg-muted/40 p-2 text-xs" }, /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement3(GraduationCap, { className: "size-4 text-muted-foreground" }), /* @__PURE__ */ createElement3("p", { className: "flex-1" }, finished ? t("learnedDone") : t("learning")), !finished && /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin text-muted-foreground" }), missionId && /* @__PURE__ */ createElement3("button", { type: "button", className: action, onClick: () => {
    void openLearnMission(missionId).catch((err) => setError(err.message));
  } }, /* @__PURE__ */ createElement3(MessageSquare, { className: "size-3.5" }), t("openMission"))), error && /* @__PURE__ */ createElement3("p", { role: "alert", className: "text-destructive" }, error), noSkill && !skillId && /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-2 text-muted-foreground" }, /* @__PURE__ */ createElement3("p", { className: "flex-1" }, t("noSkillYet")), /* @__PURE__ */ createElement3("button", { type: "button", className: action, onClick: () => setRound((value) => value + 1) }, /* @__PURE__ */ createElement3(RotateCw, { className: "size-3.5" }), t("refresh"))), skill && /* @__PURE__ */ createElement3("div", { "data-skill": skill.id, className: "space-y-1.5 rounded-md bg-background p-2" }, /* @__PURE__ */ createElement3("p", { className: "flex items-center gap-1.5 font-medium" }, /* @__PURE__ */ createElement3(Puzzle, { className: "size-3.5 text-muted-foreground" }), skill.title, /* @__PURE__ */ createElement3("span", { className: "font-normal text-muted-foreground" }, skill.id)), agents.length === 0 ? /* @__PURE__ */ createElement3("p", { className: "text-muted-foreground" }, t("noAgentWithProfile")) : /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-1.5" }, agents.map((agent) => {
    const attached = agent.skills?.includes(skill.id) === true;
    return /* @__PURE__ */ createElement3("button", { key: agent.name, type: "button", className: attached ? action : primary, disabled: attached || attaching !== null, onClick: () => void attach(skill.id, agent) }, attached ? /* @__PURE__ */ createElement3(Check, { className: "size-3.5" }) : attaching === `${skill.id}:${agent.name}` && /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }), attached ? t("attached", { agent: labelOf(agent.name) }) : t("attach", { agent: labelOf(agent.name) }));
  }))));
}

// src/client.tsx
var PLUGIN = "browser-recording";
var DRAWER = "recording-review";
var iconButton2 = "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";
var pillButton = "rounded-full px-1.5 py-0.5 font-medium hover:bg-background/60 disabled:opacity-40";
function BrowserRecordControl() {
  const recording = useBrowserRecording2();
  if (!recording?.profileId) return null;
  const { live, owner } = recording;
  const failure = recording.error && /* @__PURE__ */ createElement4("span", { role: "alert", title: recording.error, className: "text-destructive" }, /* @__PURE__ */ createElement4(TriangleAlert, { className: "size-3.5" }), /* @__PURE__ */ createElement4("span", { className: "sr-only" }, recording.error));
  const stop = () => {
    void recording.stop().catch(() => {
    });
  };
  if (live?.active || live?.stoppedReason) {
    const ended = !live.active;
    return /* @__PURE__ */ createElement4("div", { role: "status", "data-browser-recording": ended ? "ended" : "active", className: "flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 py-0.5 pl-2 pr-0.5 text-[11px] text-destructive" }, /* @__PURE__ */ createElement4("span", { "aria-hidden": true, className: cn2("size-2 rounded-full bg-destructive", !ended && "animate-pulse") }), /* @__PURE__ */ createElement4("span", { className: "tabular-nums" }, ended ? t("ended") : t("recording"), " · ", stepCount(live.steps)), owner === true && /* @__PURE__ */ createElement4("button", { type: "button", className: cn2(pillButton, "flex items-center gap-1"), disabled: recording.busy, onClick: stop, title: ended ? t("reviewTitle") : t("stopTitle") }, recording.busy ? /* @__PURE__ */ createElement4(LoaderCircle, { className: "size-3 animate-spin" }) : !ended && /* @__PURE__ */ createElement4(Square, { className: "size-2.5 fill-current" }), ended ? t("review") : t("stop")), failure);
  }
  if (owner !== true) return null;
  const why = !recording.controlled ? t("needsControl") : t("recordTitle");
  return /* @__PURE__ */ createElement4("div", { className: "flex shrink-0 items-center gap-0.5" }, /* @__PURE__ */ createElement4("button", { type: "button", className: iconButton2, disabled: !recording.canStart, "aria-label": t("record"), title: why, onClick: () => {
    void recording.start().catch(() => {
    });
  } }, recording.busy ? /* @__PURE__ */ createElement4(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement4(Circle, { className: "size-3.5 fill-destructive text-destructive" })), recording.recordings.length > 0 && /* @__PURE__ */ createElement4("button", { type: "button", className: cn2(iconButton2, "flex items-center gap-0.5 text-[10px] tabular-nums"), "aria-label": t("recordings"), title: t("recordings"), onClick: () => recording.openReview(null) }, /* @__PURE__ */ createElement4(ListVideo, { className: "size-3.5" }), recording.recordings.length), failure);
}
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.slots.register({ slot: "browser.toolbar" }, scopedToPackage(PLUGIN, BrowserRecordControl));
  ctx.slots.register({ slot: "browser.drawer", key: DRAWER }, scopedToPackage(PLUGIN, BrowserRecordingReview));
}
export {
  apply
};
