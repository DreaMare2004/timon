var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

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

// ../../app/node_modules/lucide-react/dist/esm/icons/ban.js
var Ban = createLucideIcon("Ban", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m4.9 4.9 14.2 14.2", key: "1m5liu" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/bot.js
var Bot = createLucideIcon("Bot", [
  ["path", { d: "M12 8V4H8", key: "hb8ula" }],
  ["rect", { width: "16", height: "12", x: "4", y: "8", rx: "2", key: "enze0r" }],
  ["path", { d: "M2 14h2", key: "vft8re" }],
  ["path", { d: "M20 14h2", key: "4cs60a" }],
  ["path", { d: "M15 13v2", key: "1xurst" }],
  ["path", { d: "M9 13v2", key: "rq6x2g" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/braces.js
var Braces = createLucideIcon("Braces", [
  [
    "path",
    { d: "M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1", key: "ezmyqa" }
  ],
  [
    "path",
    {
      d: "M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1",
      key: "e1hn23"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-right.js
var ChevronRight = createLucideIcon("ChevronRight", [
  ["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-alert.js
var CircleAlert = createLucideIcon("CircleAlert", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "12", key: "1pkeuh" }],
  ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16", key: "4dfq90" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/external-link.js
var ExternalLink = createLucideIcon("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/history.js
var History = createLucideIcon("History", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
  ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
  ["path", { d: "M12 7v5l4 2", key: "1fdv2h" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/layers.js
var Layers = createLucideIcon("Layers", [
  [
    "path",
    {
      d: "m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z",
      key: "8b97xw"
    }
  ],
  ["path", { d: "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65", key: "dd6zsq" }],
  ["path", { d: "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65", key: "ep9fru" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/list-checks.js
var ListChecks = createLucideIcon("ListChecks", [
  ["path", { d: "m3 17 2 2 4-4", key: "1jhpwq" }],
  ["path", { d: "m3 7 2 2 4-4", key: "1obspn" }],
  ["path", { d: "M13 6h8", key: "15sg57" }],
  ["path", { d: "M13 12h8", key: "h98zly" }],
  ["path", { d: "M13 18h8", key: "oe0vm4" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/play.js
var Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/redo-2.js
var Redo2 = createLucideIcon("Redo2", [
  ["path", { d: "m15 14 5-5-5-5", key: "12vg1m" }],
  ["path", { d: "M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13", key: "6uklza" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rocket.js
var Rocket = createLucideIcon("Rocket", [
  [
    "path",
    {
      d: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z",
      key: "m3kijz"
    }
  ],
  [
    "path",
    {
      d: "m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z",
      key: "1fmvmk"
    }
  ],
  ["path", { d: "M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0", key: "1f8sc4" }],
  ["path", { d: "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5", key: "qeys4" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/settings-2.js
var Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/sparkles.js
var Sparkles = createLucideIcon("Sparkles", [
  [
    "path",
    {
      d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
      key: "4pj2yx"
    }
  ],
  ["path", { d: "M20 3v4", key: "1olli1" }],
  ["path", { d: "M22 5h-4", key: "1gvqau" }],
  ["path", { d: "M4 17v2", key: "vumght" }],
  ["path", { d: "M5 18H3", key: "zchphs" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/undo-2.js
var Undo2 = createLucideIcon("Undo2", [
  ["path", { d: "M9 14 4 9l5-5", key: "102s5s" }],
  ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11", key: "f3b9sd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/user-check.js
var UserCheck = createLucideIcon("UserCheck", [
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
  ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
  ["polyline", { points: "16 11 18 13 22 9", key: "1pwet4" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/wand-sparkles.js
var WandSparkles = createLucideIcon("WandSparkles", [
  [
    "path",
    {
      d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72",
      key: "ul74o6"
    }
  ],
  ["path", { d: "m14 7 3 3", key: "1r5n42" }],
  ["path", { d: "M5 6v4", key: "ilb8ba" }],
  ["path", { d: "M19 14v4", key: "blhpug" }],
  ["path", { d: "M10 2v2", key: "7u0qdc" }],
  ["path", { d: "M7 8H3", key: "zfb6yr" }],
  ["path", { d: "M21 16h-4", key: "1cnmox" }],
  ["path", { d: "M11 3H9", key: "1obp7u" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/workflow.js
var Workflow = createLucideIcon("Workflow", [
  ["rect", { width: "8", height: "8", x: "3", y: "3", rx: "2", key: "by2w9f" }],
  ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4", key: "xkn7yn" }],
  ["rect", { width: "8", height: "8", x: "13", y: "13", rx: "2", key: "1cgmvn" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-right-left.js
var ArrowRightLeft = createLucideIcon("ArrowRightLeft", [
  ["path", { d: "m16 3 4 4-4 4", key: "1x1c3m" }],
  ["path", { d: "M20 7H4", key: "zbl0bi" }],
  ["path", { d: "m8 21-4-4 4-4", key: "h9nckh" }],
  ["path", { d: "M4 17h16", key: "g4d7ey" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-right.js
var ArrowRight = createLucideIcon("ArrowRight", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/bell.js
var Bell = createLucideIcon("Bell", [
  ["path", { d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", key: "1qo2s2" }],
  ["path", { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0", key: "qgo35s" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/book-open.js
var BookOpen = createLucideIcon("BookOpen", [
  ["path", { d: "M12 7v14", key: "1akyts" }],
  [
    "path",
    {
      d: "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
      key: "ruj8y"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/boxes.js
var Boxes = createLucideIcon("Boxes", [
  [
    "path",
    {
      d: "M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z",
      key: "lc1i9w"
    }
  ],
  ["path", { d: "m7 16.5-4.74-2.85", key: "1o9zyk" }],
  ["path", { d: "m7 16.5 5-3", key: "va8pkn" }],
  ["path", { d: "M7 16.5v5.17", key: "jnp8gn" }],
  [
    "path",
    {
      d: "M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z",
      key: "8zsnat"
    }
  ],
  ["path", { d: "m17 16.5-5-3", key: "8arw3v" }],
  ["path", { d: "m17 16.5 4.74-2.85", key: "8rfmw" }],
  ["path", { d: "M17 16.5v5.17", key: "k6z78m" }],
  [
    "path",
    {
      d: "M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z",
      key: "1xygjf"
    }
  ],
  ["path", { d: "M12 8 7.26 5.15", key: "1vbdud" }],
  ["path", { d: "m12 8 4.74-2.85", key: "3rx089" }],
  ["path", { d: "M12 13.5V8", key: "1io7kd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/calendar-clock.js
var CalendarClock = createLucideIcon("CalendarClock", [
  ["path", { d: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5", key: "1osxxc" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M3 10h5", key: "r794hk" }],
  ["path", { d: "M17.5 17.5 16 16.3V14", key: "akvzfd" }],
  ["circle", { cx: "16", cy: "16", r: "6", key: "qoo3c4" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-down.js
var ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-left.js
var ChevronLeft = createLucideIcon("ChevronLeft", [
  ["path", { d: "m15 18-6-6 6-6", key: "1wnfg3" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/clock-3.js
var Clock3 = createLucideIcon("Clock3", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["polyline", { points: "12 6 12 12 16.5 12", key: "1aq6pp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/flag.js
var Flag = createLucideIcon("Flag", [
  ["path", { d: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z", key: "i9b6wo" }],
  ["line", { x1: "4", x2: "4", y1: "22", y2: "15", key: "1cm3nv" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/git-fork.js
var GitFork = createLucideIcon("GitFork", [
  ["circle", { cx: "12", cy: "18", r: "3", key: "1mpf1b" }],
  ["circle", { cx: "6", cy: "6", r: "3", key: "1lh9wr" }],
  ["circle", { cx: "18", cy: "6", r: "3", key: "1h7g24" }],
  ["path", { d: "M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9", key: "1uq4wg" }],
  ["path", { d: "M12 12v3", key: "158kv8" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/git-merge.js
var GitMerge = createLucideIcon("GitMerge", [
  ["circle", { cx: "18", cy: "18", r: "3", key: "1xkwt0" }],
  ["circle", { cx: "6", cy: "6", r: "3", key: "1lh9wr" }],
  ["path", { d: "M6 21V9a9 9 0 0 0 9 9", key: "7kw0sc" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/globe.js
var Globe = createLucideIcon("Globe", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20", key: "13o1zl" }],
  ["path", { d: "M2 12h20", key: "9i4pu4" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/hourglass.js
var Hourglass = createLucideIcon("Hourglass", [
  ["path", { d: "M5 22h14", key: "ehvnwv" }],
  ["path", { d: "M5 2h14", key: "pdyrp9" }],
  [
    "path",
    {
      d: "M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22",
      key: "1d314k"
    }
  ],
  [
    "path",
    { d: "M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2", key: "1vvvr6" }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/message-square.js
var MessageSquare = createLucideIcon("MessageSquare", [
  ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", key: "1lielz" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/mouse-pointer-click.js
var MousePointerClick = createLucideIcon("MousePointerClick", [
  ["path", { d: "M14 4.1 12 6", key: "ita8i4" }],
  ["path", { d: "m5.1 8-2.9-.8", key: "1go3kf" }],
  ["path", { d: "m6 12-1.9 2", key: "mnht97" }],
  ["path", { d: "M7.2 2.2 8 5.1", key: "1cfko1" }],
  [
    "path",
    {
      d: "M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z",
      key: "s0h3yz"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/pen-line.js
var PenLine = createLucideIcon("PenLine", [
  ["path", { d: "M12 20h9", key: "t2du7b" }],
  [
    "path",
    {
      d: "M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z",
      key: "1ykcvy"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/radio.js
var Radio = createLucideIcon("Radio", [
  ["path", { d: "M4.9 19.1C1 15.2 1 8.8 4.9 4.9", key: "1vaf9d" }],
  ["path", { d: "M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5", key: "u1ii0m" }],
  ["circle", { cx: "12", cy: "12", r: "2", key: "1c9p78" }],
  ["path", { d: "M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5", key: "1j5fej" }],
  ["path", { d: "M19.1 4.9C23 8.8 23 15.1 19.1 19", key: "10b0cb" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/refresh-cw.js
var RefreshCw = createLucideIcon("RefreshCw", [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/search.js
var Search = createLucideIcon("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/split.js
var Split = createLucideIcon("Split", [
  ["path", { d: "M16 3h5v5", key: "1806ms" }],
  ["path", { d: "M8 3H3v5", key: "15dfkv" }],
  ["path", { d: "M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3", key: "1qrqzj" }],
  ["path", { d: "m15 9 6-6", key: "ko1vev" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square-kanban.js
var SquareKanban = createLucideIcon("SquareKanban", [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M8 7v7", key: "1x2jlm" }],
  ["path", { d: "M12 7v4", key: "xawao1" }],
  ["path", { d: "M16 7v9", key: "1hp2iy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square-pen.js
var SquarePen = createLucideIcon("SquarePen", [
  ["path", { d: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", key: "1m0v6g" }],
  [
    "path",
    {
      d: "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",
      key: "ohrbg2"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/terminal.js
var Terminal = createLucideIcon("Terminal", [
  ["polyline", { points: "4 17 10 11 4 5", key: "akl6gq" }],
  ["line", { x1: "12", x2: "20", y1: "19", y2: "19", key: "q2wloq" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/webhook.js
var Webhook = createLucideIcon("Webhook", [
  [
    "path",
    {
      d: "M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2",
      key: "q3hayz"
    }
  ],
  ["path", { d: "m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06", key: "1go1hn" }],
  ["path", { d: "m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8", key: "qlwsc0" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/wrench.js
var Wrench = createLucideIcon("Wrench", [
  [
    "path",
    {
      d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
      key: "cbrjhi"
    }
  ]
]);

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  workflows: {
    agent: "Steuernder Agent",
    agentHint: "Ein bestehender Agent: Er antwortet im Chat der Arbeitsfläche und wird bei jedem Lauf geweckt.",
    agentRequired: "Wähle den Agenten, der diesen Workflow steuert.",
    noAgent: "Kein Agent zugewiesen",
    agentSaveError: "Der Agent konnte nicht geändert werden.",
    runNeedsAgent: "Weise vor dem Ausführen in den Einstellungen einen steuernden Agenten zu.",
    runNeedsPublish: "Veröffentliche den Workflow, um eine Version auszuführen.",
    issuesTitle: "Der Workflow kann noch nicht laufen.",
    issuesHint: "Korrigiere die Knoten unten und veröffentliche oder starte erneut.",
    triggerNativeHint: "Dieser Knoten ist ein nativer Trigger: Sein Protokoll, sein Ratenlimit und sein Filter liegen auf der Seite Trigger.",
    regenerateSecret: "Signaturgeheimnis neu erzeugen",
    secretShownOnce: "Signaturgeheimnis, nur einmal angezeigt: Gib es dem Absender.",
    secretError: "Das Geheimnis konnte nicht neu erzeugt werden.",
    title: "Workflows",
    description: "Autonome Agentenabläufe bauen, ausführen und untersuchen.",
    new: "Neuer Workflow",
    createTitle: "Neuer Workflow",
    create: "Erstellen",
    name: "Name",
    slug: "Workflow-Slug",
    slugHint: "Kleinbuchstaben, Ziffern, Punkte, Bindestriche und Unterstriche.",
    creating: "Wird erstellt…",
    createError: "Der Workflow konnte nicht erstellt werden.",
    notFound: "Dieser Workflow existiert nicht.",
    backToList: "Zurück zu den Workflows",
    emptyTitle: "Noch kein Workflow",
    emptyHint: "Ein Workflow ist ein Graph aus Triggern, Agenten und Bedingungen. Zeichne einen, veröffentliche ihn, und jeder Lauf zeigt, was jeder Agent getan hat.",
    neverRun: "Nie ausgeführt",
    runCount: "{n, plural, one {# Lauf} other {# Läufe}}",
    draftOnly: "Entwurf",
    enabled: "Aktiviert",
    disabled: "Deaktiviert",
    add: "Hinzufügen",
    nodeCount: "{n} Knoten",
    label: "Bezeichnung",
    deleteNode: "Knoten löschen",
    identityRef: "Bestehender Agent",
    identityInline: "Eingebettete Identität",
    agentRef: "Agent",
    agentRefHint: "Seine config.json und sein System-Prompt werden zur Laufzeit gelesen; die Einstellungen unten überschreiben sie.",
    inline: "Eingebettete Identität",
    instructions: "Anweisungen",
    instructionsHint: "System-Prompt des kurzlebigen Agenten, der beim Veröffentlichen erstellt wird.",
    model: "Modell",
    modelInheritRef: "Das Modell des referenzierten Agenten",
    modelInheritPilot: "Das Modell der Mission, die den Workflow ausführt",
    reasoning: "Reasoning",
    permissionMode: "Berechtigungsmodus",
    inherit: "Erben",
    skills: "Skills",
    mcpServers: "MCP-Server",
    allowedTools: "Tools",
    allowedToolsHint: "Kommagetrennte Toolnamen oder Muster, zusammengeführt mit der eigenen Liste des Agenten.",
    noCatalogue: "Noch nichts im Katalog.",
    filter: "Filtern…",
    execution: "Ausführung",
    inputHint: "Briefing an den Agenten. Vorlagen: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Zusätzliche Ausgabeports, die der Agent mit einem ```json timon:output-Block wählen kann (\'{ "route": "…" }\').',
    headersHint: "Ein Tresor-Geheimnis gehört als '{{secrets.NAME}}' in einen Header-Wert, nie in die URL oder den Body.",
    allowPrivateNetworkHint: "Lässt die Anfrage diesen Rechner, das lokale Netz oder Tailscale erreichen. Nur der Workflow eines Administrators darf das einschalten.",
    completionHint: "turn: Der Knoten endet mit dem ersten Turn-Ergebnis. explicit: Der Agent ruft `timon workflow node done` auf.",
    triggerState: "Trigger",
    triggerNotArmed: "Wird beim Veröffentlichen erstellt. Veröffentliche den Workflow, um seinen nativen Trigger zu erhalten.",
    webhookHint: "Sende per POST einen JSON-Body an diese native Route, signiert mit ihrem Geheimnis (standardmäßig Standard Webhooks).",
    copied: "Kopiert",
    nextRun: "Nächster Lauf",
    lastRun: "Letzter Lauf",
    nativeStartedBy: "Gestartet von diesen nativen Triggern:",
    nativeNone: "Kein nativer Trigger startet diesen Knoten. Füge einem Trigger die Aktion „Workflow ausführen“ hinzu:",
    nativeOpen: "Trigger öffnen",
    nativeDisabled: "aus",
    connections: "Verbindungen",
    noConnections: "Noch nicht verbunden. Ziehe von einem Port zu einem anderen Knoten.",
    incoming: "Eingehend",
    outgoing: "Ausgehend",
    removeEdge: "Verbindung entfernen",
    ports: "Ports",
    edge: "Verbindung",
    condition: "Bedingung",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Optional. Pfade, Literale, == != < <= > >= contains matches exists, and / or / not.",
    loopEdge: "Schleifenkante",
    loopHint: "Jedes Mal, wenn diese Kante genommen wird, laufen ihr Ziel und die folgenden Knoten erneut, bis zur maximalen Iterationszahl (höchstens 100).",
    maxIterations: "Max. Iterationen",
    invalidJson: "Ungültiges JSON.",
    tidy: "Aufräumen",
    variables: "Variablen",
    variablesHint: "Als '{{vars.name}}' in jeder Vorlage und Bedingung verfügbar.",
    noVariables: "Noch keine Variable.",
    addVariable: "Variable hinzufügen",
    settings: "Einstellungen",
    settingsHint: "onError: fail stoppt den Lauf beim ersten fehlgeschlagenen Knoten; continue lässt die anderen Zweige fertig laufen. overlap: was ein Trigger tut, solange ein Lauf noch aktiv ist.",
    runs: "Läufe",
    noRuns: "Noch kein Lauf.",
    runVersion: "v{n} ausführen",
    neverPublished: "Nicht veröffentlicht",
    runDraft: "Entwurf ausführen",
    publish: "Veröffentlichen",
    published: "v{n} veröffentlicht",
    publishError: "Der Workflow konnte nicht veröffentlicht werden.",
    runError: "Der Lauf konnte nicht gestartet werden.",
    deleteWorkflow: "Workflow löschen",
    deleteConfirm: "„{name}“ mit allen Versionen und Läufen löschen? Das lässt sich nicht rückgängig machen.",
    deleteError: "Der Workflow konnte nicht gelöscht werden.",
    save: {
      dirty: "Nicht gespeichert",
      saving: "Wird gespeichert…",
      saved: "Gespeichert",
      error: "Speichern fehlgeschlagen"
    },
    trace: "Trace",
    openTrace: "Trace öffnen",
    openRun: "Lauf öffnen",
    wholeRun: "Ganzer Lauf",
    spansTruncated: "Angezeigt werden die letzten {shown} von {total} Spans. Wähle eine Mission, um alle ihre Spans zu durchsuchen.",
    runSpansTruncated: "Angezeigt werden {shown} der {total} Spans dieses Laufs: seine Workflow-Schritte und die neuesten anderen.",
    tracePruned: "{count, plural, one {# älterer Span dieses Traces wurde} other {# ältere Spans dieses Traces wurden}} durch die Aufbewahrungsregel entfernt. Wähle eine Mission, um ihre Zeitleiste neu aufzubauen.",
    noSpans: "Kein Span aufgezeichnet.",
    traceWaiting: "Warte auf den ersten Span…",
    run: "Lauf",
    draft: "Entwurf",
    runNotFound: "Dieser Lauf existiert nicht.",
    backToBuilder: "Zurück zum Editor",
    cancelRun: "Lauf abbrechen",
    cancelConfirm: "Abbruch bestätigen",
    cancelError: "Der Lauf konnte nicht abgebrochen werden.",
    openInBuilder: "Im Editor öffnen",
    noAgentNode: "Dieser Workflow hat keinen Agentenknoten.",
    traceNotFound: "Dieser Trace existiert nicht.",
    backToMissions: "Missionen",
    allMissions: "Alle Missionen",
    tasks: "Aufgaben",
    messages: "Nachrichten",
    mode: {
      graph: "Graph",
      agent: "Agent"
    },
    status: {
      ok: "Abgeschlossen",
      running: "Läuft",
      waiting: "Wartet",
      error: "Fehlgeschlagen",
      cancelled: "Abgebrochen",
      skipped: "Übersprungen",
      idle: "Untätig"
    },
    human: {
      title: "Wartet auf dich",
      stale: "Diese Frage wartet nicht mehr."
    },
    kpi: {
      missions: "Missionen",
      tools: "Tools",
      errors: "Fehler",
      duration: "Dauer",
      tokens: "Tokens",
      cost: "Kosten"
    },
    facets: {
      agent: "Agent",
      instructions: "Anweisungen",
      noInstructions: "Noch keine Anweisungen.",
      refInstructions: "System-Prompt von @{agent} (system-prompt.md).",
      schedule: "Zeitplan",
      noSchedule: "Kein Zeitplan-Trigger.",
      triggers: "Trigger",
      noTriggers: "Kein Trigger verbunden.",
      channels: "Kanäle",
      channelWorkflow: "Von der Workflow-Engine gestartet",
      channelChat: "Nach dem Lauf im Chat fortsetzbar",
      setIdentity: "Identität festlegen",
      memory: "Gedächtnis",
      noMemory: "Kein Gedächtnisknoten in der Nähe.",
      memoryScope: "Gedächtnisbereich",
      tools: "Tools",
      inherited: "Aus der Agentenkonfiguration geerbt.",
      subagents: "Sub-Agenten",
      noSubagents: "Kein Sub-Agent.",
      observed: "im Lauf beobachtet",
      skills: "Skills",
      noSkills: "Kein Skill."
    },
    buildWithAi: "Mit KI bauen",
    resizeChat: "Größe des Workflow-Chats ändern",
    chatAgentError: "Der Workflow-Agent konnte nicht geladen werden.",
    retryChatAgent: "Wiederholen",
    architectError: "Der Architekt ist nicht erreichbar.",
    proposal: "Vorschlag",
    accept: "Annehmen",
    reject: "Ablehnen",
    noDiff: "Keine Änderung vorgeschlagen.",
    nodesAdded: "Hinzugefügt",
    nodesRemoved: "Entfernt",
    nodesModified: "Geändert",
    widget: {
      title: "Workflow-Läufe",
      all: "Alle Workflows",
      empty: "Noch kein Lauf."
    },
    palette: {
      search: "Knoten suchen…",
      hint: "Auf die Arbeitsfläche ziehen oder klicken, um neben der Auswahl hinzuzufügen.",
      noMatch: "Kein passender Knoten."
    },
    cat: {
      trigger: "Trigger",
      agent: "Agenten",
      logic: "Logik",
      action: "Aktionen",
      human: "Mensch",
      memory: "Gedächtnis",
      end: "Ausgabe"
    },
    cron: {
      hourly: "Stündlich",
      daily: "Täglich 9 Uhr",
      night: "Nachts 2 Uhr",
      weekly: "Montag 9 Uhr",
      monthly: "Monatserster"
    },
    summary: {
      manual: "Startknopf, CLI oder API",
      noCron: "Kein Zeitplan gesetzt",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Keine Ereignisart",
      explicit: "expliziter Abschluss",
      noSkill: "Kein Skill gesetzt",
      noExpr: "Kein Ausdruck",
      cases: "{n, plural, one {# Fall} other {# Fälle}}",
      noBin: "Kein Befehl",
      noUrl: "Keine URL",
      parallel: "Verteilung auf jede ausgehende Kante",
      noQuestion: "Keine Frage",
      noDelay: "Keine Verzögerung",
      noTemplate: "Keine Vorlage"
    },
    fields: {
      slug: "Route",
      auth: "Signatur",
      cron: "Cron",
      tz: "Zeitzone",
      kind: "Art",
      filter: "Filter",
      input: "Briefing",
      completion: "Abschluss",
      routes: "Ausgaberouten",
      timeoutMs: "Timeout (ms)",
      retries: "Wiederholungen",
      skillId: "Skill",
      expr: "Ausdruck",
      on: "Wertpfad",
      cases: "Fälle",
      bin: "Befehl",
      url: "URL",
      method: "Methode",
      headers: "Header",
      allowPrivateNetwork: "Privates Netz (Administratoren)",
      args: "Argumente",
      cwd: "Arbeitsverzeichnis",
      env: "Geheimnisse (Namen)",
      mode: "Modus",
      n: "N",
      question: "Frage",
      options: "Optionen",
      type: "Typ",
      title: "Titel",
      body: "Inhalt",
      scope: "Bereich",
      query: "Abfrage",
      text: "Text",
      agent: "Agent",
      project: "Projekt",
      role: "Rolle",
      ms: "Verzögerung (ms)",
      template: "Vorlage",
      name: "Name",
      default: "Standard",
      description: "Beschreibung"
    },
    settingsKeys: {
      maxParallel: "Max. parallele Knoten",
      onError: "Bei Fehler",
      overlap: "Überlappung",
      timeoutMs: "Lauf-Timeout (ms)",
      maxCostUsd: "Max. Kosten (USD)"
    },
    node: {
      trigger_manual: {
        label: "Manueller Start",
        desc: "Startknopf, CLI oder API."
      },
      trigger_schedule: {
        label: "Zeitplan",
        desc: "Ein nativer Zeitplan: Cron-Ausdruck mit Zeitzone."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Eine native, signierte Webhook-Route mit JSON-Body als Eingabe."
      },
      trigger_event: {
        label: "Ereignis",
        desc: "Ein nativer Ereignis-Trigger: Mission beendet, Aufgabe erledigt, TO DO…"
      },
      agent: {
        label: "Agent",
        desc: "Eine Mission auf einem bestehenden oder eingebetteten Agenten."
      },
      skill: {
        label: "Skill",
        desc: "Ein Agent, der einen Skill auf die Eingabe anwendet."
      },
      condition: {
        label: "Bedingung",
        desc: "true / false für einen Ausdruck."
      },
      switch: {
        label: "Switch",
        desc: "Ein Port pro passendem Fall."
      },
      script: {
        label: "Skript",
        desc: "Ein begrenzter Befehl; stdout wird zur Ausgabe."
      },
      http: {
        label: "HTTP-Anfrage",
        desc: "Ein begrenzter Aufruf eines Webdienstes; die Antwort wird zur Ausgabe."
      },
      parallel: {
        label: "Parallel",
        desc: "Verteilung auf jede ausgehende Kante."
      },
      join: {
        label: "Zusammenführen",
        desc: "Zusammenführung: alle, beliebige oder n Zweige."
      },
      human: {
        label: "Mensch",
        desc: "Eine Frage stellen und auf die Antwort warten."
      },
      notify: {
        label: "Benachrichtigen",
        desc: "Ein Bericht oder eine Warnung im Benachrichtigungscenter."
      },
      memory_read: {
        label: "Gedächtnis lesen",
        desc: "Die Gedächtnisregeln durchsuchen."
      },
      memory_write: {
        label: "Gedächtnis schreiben",
        desc: "Eine Erkenntnis oder eine Regel festhalten."
      },
      wait: {
        label: "Warten",
        desc: "Pause für eine Verzögerung, übersteht Neustarts."
      },
      output: {
        label: "Ausgabe",
        desc: "Den Lauf mit einer Ausgabe aus einer Vorlage beenden."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Führt eine Kanban-Pipeline aus und wartet auf ihr Ergebnis."
      }
    },
    noMission: "Keine Mission geöffnet.",
    pipelineBlock: {
      pipeline: "Kanban-Pipeline",
      pickProject: "Wähle zuerst das Projekt: Die Liste zeigt dann, welche Pipelines dort laufen können.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (nicht gefunden)",
      missingHint: "Diese Pipeline existiert nicht mehr oder du kannst sie nicht verwenden: Wähle eine andere.",
      noPipeline: "Keine Pipeline",
      open: "Diese Pipeline öffnen",
      new: "Neue Pipeline…",
      titleHint: "Der Titel der Stammaufgabe auf dem Board. Liest den Lauf wie die Eingabe eines Agenten.",
      base: "Basis-Branch",
      baseHint: "Optional: der Branch, von dem die Kette ausgeht, wie bei timon task create --base.",
      explain: "Der Block startet die Pipeline auf dem Board und wartet auf ihr Ende. Ihre Schritte, deren Agenten und deren Einstellungen kommen aus der Pipeline und dem Projekt."
    },
    pipelineRun: {
      state: {
        running: "Die Pipeline läuft auf dem Board.",
        done: "Die Pipeline ist am Ende angekommen.",
        failed: "Die Pipeline wurde angehalten.",
        cancelled: "Lauf abgebrochen."
      },
      reason: {
        pipeline_unknown: "Die Pipeline existiert nicht, oder der Besitzer des Workflows kann sie nicht verwenden.",
        project_unknown: "Das Projekt existiert nicht.",
        pipeline_unavailable: "Die Pipeline kann in diesem Projekt nicht laufen.",
        not_permitted: "Der Besitzer des Workflows darf diese Pipeline nicht starten.",
        no_agent: "Kein Agent des Projekts kann den ersten Schritt ausführen.",
        task_refused: "Das Board hat die Stammaufgabe abgelehnt.",
        root_deleted: "Die Stammaufgabe wurde gelöscht.",
        root_blocked: "Die Stammaufgabe ist blockiert.",
        step_blocked: "Eine Aufgabe der Kette ist blockiert.",
        chain_stopped: "Die Kette endete vor ihrem letzten Schritt."
      },
      cancelledHint: "Der Abbruch des Laufs hat die Pipeline nicht angehalten: Sie läuft auf dem Board weiter, halte sie dort an.",
      cancelKeepsChain: "Die von diesem Lauf gestarteten Pipelines laufen auf dem Board weiter.",
      merged: "Gemergt als {sha}",
      openTask: "Stammaufgabe auf dem Board öffnen"
    },
    builder: {
      variableName: "Name",
      onError: {
        fail: "fehlschlagen",
        continue: "fortfahren"
      },
      overlap: {
        skip: "überspringen",
        queue: "einreihen",
        parallel: "parallel"
      },
      tokens: "{n} tok",
      undo: "Rückgängig (⌘Z)",
      redo: "Wiederholen (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Neue Unterhaltung"
  },
  browserPanel: {
    native: {
      profile: "Browserprofil"
    }
  },
  common: {
    cancel: "Abbrechen",
    close: "Schließen",
    loading: "Wird geladen…",
    save: "Speichern"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Missions-Trace",
    description: "Der Schritt-für-Schritt-Trace der im Chat geöffneten Mission: ihre Turns und Tool-Aufrufe."
  },
  runsCard: {
    title: "Workflow-Läufe",
    description: "Die letzten Läufe deiner Workflows und wie jeder geendet hat."
  }
};

// locales/en.json
var en_default = {
  workflows: {
    agent: "Pilot agent",
    agentHint: "An existing agent: it answers in the canvas chat and is woken for every run.",
    agentRequired: "Choose the agent that pilots this workflow.",
    noAgent: "No agent assigned",
    agentSaveError: "Could not change the agent.",
    runNeedsAgent: "Assign a pilot agent in Settings before running.",
    runNeedsPublish: "Publish the workflow to run a version.",
    issuesTitle: "The workflow cannot run yet.",
    issuesHint: "Fix the nodes below, then publish or run again.",
    triggerNativeHint: "This node is a native trigger: its journal, rate limit and filter live on the Triggers page.",
    regenerateSecret: "Regenerate the signing secret",
    secretShownOnce: "Signing secret, shown once: give it to the sender.",
    secretError: "Could not regenerate the secret.",
    title: "Workflows",
    description: "Build, run and inspect autonomous agent flows.",
    new: "New workflow",
    createTitle: "New workflow",
    create: "Create",
    name: "Name",
    slug: "Workflow slug",
    slugHint: "Lowercase letters, digits, dots, dashes and underscores.",
    creating: "Creating…",
    createError: "Could not create the workflow.",
    notFound: "This workflow does not exist.",
    backToList: "Back to workflows",
    emptyTitle: "No workflow yet",
    emptyHint: "A workflow is a graph of triggers, agents and conditions. Draw one, publish it, and every run shows what each agent did.",
    neverRun: "Never run",
    runCount: "{n, plural, one {# run} other {# runs}}",
    draftOnly: "Draft",
    enabled: "Enabled",
    disabled: "Disabled",
    add: "Add",
    nodeCount: "{n, plural, one {# node} other {# nodes}}",
    label: "Label",
    deleteNode: "Delete node",
    identityRef: "Existing agent",
    identityInline: "Inline identity",
    agentRef: "Agent",
    agentRefHint: "Its config.json and system prompt are read at run time; the settings below override them.",
    inline: "Inline identity",
    instructions: "Instructions",
    instructionsHint: "System prompt of the ephemeral agent created at publish time.",
    model: "Model",
    modelInheritRef: "The referenced agent's model",
    modelInheritPilot: "The model of the mission running the workflow",
    reasoning: "Reasoning",
    permissionMode: "Permission mode",
    inherit: "Inherit",
    skills: "Skills",
    mcpServers: "MCP servers",
    allowedTools: "Tools",
    allowedToolsHint: "Comma-separated tool names or patterns, merged with the agent's own list.",
    noCatalogue: "Nothing in the catalogue yet.",
    filter: "Filter…",
    execution: "Execution",
    inputHint: "Brief sent to the agent. Templates: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Extra output ports the agent may pick with a ```json timon:output block (\'{ "route": "…" }\').',
    headersHint: "A vault secret goes in a header value as '{{secrets.NAME}}', never in the URL or the body.",
    allowPrivateNetworkHint: "Lets the request reach this machine, the local network or Tailscale. Only an administrator's workflow may turn it on.",
    completionHint: "turn: the node ends on the first turn result. explicit: the agent calls `timon workflow node done`.",
    triggerState: "Trigger",
    triggerNotArmed: "Created at publish time. Publish the workflow to get its native trigger.",
    webhookHint: "POST a JSON body to this native route, signed with its secret (Standard Webhooks by default).",
    copied: "Copied",
    nextRun: "Next run",
    lastRun: "Last run",
    nativeStartedBy: "Started by these native triggers:",
    nativeNone: 'No native trigger starts this node. Add the action "Run a workflow" to a trigger:',
    nativeOpen: "open Triggers",
    nativeDisabled: "off",
    connections: "Connections",
    noConnections: "Not connected yet. Drag from a port to another node.",
    incoming: "Incoming",
    outgoing: "Outgoing",
    removeEdge: "Remove connection",
    ports: "Ports",
    edge: "Connection",
    condition: "Condition",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Optional. Paths, literals, == != < <= > >= contains matches exists, and / or / not.",
    loopEdge: "Loop edge",
    loopHint: "Each time this edge is taken, its target and the nodes after it run again, up to max iterations (100 at most).",
    maxIterations: "Max iterations",
    invalidJson: "Invalid JSON.",
    tidy: "Tidy",
    variables: "Variables",
    variablesHint: "Available as '{{vars.name}}' in every template and condition.",
    noVariables: "No variable yet.",
    addVariable: "Add variable",
    settings: "Settings",
    settingsHint: "onError: fail stops the run at the first failed node; continue lets the other branches finish. overlap: what a trigger does while a run is still active.",
    runs: "Runs",
    noRuns: "No run yet.",
    runVersion: "Run v{n}",
    neverPublished: "Not published",
    runDraft: "Run draft",
    publish: "Publish",
    published: "Published v{n}",
    publishError: "Could not publish the workflow.",
    runError: "Could not start the run.",
    deleteWorkflow: "Delete workflow",
    deleteConfirm: "Delete “{name}” and all its versions and runs? This cannot be undone.",
    deleteError: "Could not delete the workflow.",
    save: {
      dirty: "Unsaved",
      saving: "Saving…",
      saved: "Saved",
      error: "Save failed"
    },
    trace: "Trace",
    openTrace: "Open trace",
    openRun: "Open run",
    wholeRun: "Whole run",
    spansTruncated: "Showing the latest {shown} of {total} spans. Select a mission to browse all of its spans.",
    runSpansTruncated: "Showing {shown} of the {total} spans of this run: its workflow steps and the most recent others.",
    tracePruned: "{count, plural, one {# older span} other {# older spans}} of this trace {count, plural, one {was} other {were}} removed by retention. Select a mission to rebuild its timeline.",
    noSpans: "No span recorded.",
    traceWaiting: "Waiting for the first span…",
    run: "Run",
    draft: "draft",
    runNotFound: "This run does not exist.",
    backToBuilder: "Back to the builder",
    cancelRun: "Cancel run",
    cancelConfirm: "Confirm cancel",
    cancelError: "Could not cancel the run.",
    openInBuilder: "Open in builder",
    noAgentNode: "This workflow has no agent node.",
    traceNotFound: "This trace does not exist.",
    backToMissions: "Missions",
    allMissions: "All missions",
    tasks: "Tasks",
    messages: "Messages",
    mode: {
      graph: "Graph",
      agent: "Agent"
    },
    status: {
      ok: "Completed",
      running: "Running",
      waiting: "Waiting",
      error: "Failed",
      cancelled: "Cancelled",
      skipped: "Skipped",
      idle: "Idle"
    },
    human: {
      title: "Waiting for you",
      stale: "This question is no longer waiting."
    },
    kpi: {
      missions: "Missions",
      tools: "Tools",
      errors: "Errors",
      duration: "Duration",
      tokens: "Tokens",
      cost: "Cost"
    },
    facets: {
      agent: "Agent",
      instructions: "Instructions",
      noInstructions: "No instructions yet.",
      refInstructions: "System prompt of @{agent} (system-prompt.md).",
      schedule: "Schedule",
      noSchedule: "No schedule trigger.",
      triggers: "Triggers",
      noTriggers: "No trigger connected.",
      channels: "Channels",
      channelWorkflow: "Started by the workflow engine",
      channelChat: "Resumable in the chat after the run",
      setIdentity: "Set identity",
      memory: "Memory",
      noMemory: "No memory node nearby.",
      memoryScope: "Memory scope",
      tools: "Tools",
      inherited: "Inherited from the agent config.",
      subagents: "Sub-agents",
      noSubagents: "No sub-agent.",
      observed: "observed in the run",
      skills: "Skills",
      noSkills: "No skill."
    },
    buildWithAi: "Build with AI",
    resizeChat: "Resize workflow chat",
    chatAgentError: "The workflow agent could not be loaded.",
    retryChatAgent: "Retry",
    architectError: "Could not reach the architect.",
    proposal: "Proposal",
    accept: "Accept",
    reject: "Reject",
    noDiff: "No change proposed.",
    nodesAdded: "Added",
    nodesRemoved: "Removed",
    nodesModified: "Modified",
    widget: {
      title: "Workflow runs",
      all: "All workflows",
      empty: "No run yet."
    },
    palette: {
      search: "Search nodes…",
      hint: "Drag onto the canvas, or click to add next to the selection.",
      noMatch: "No node matches."
    },
    cat: {
      trigger: "Triggers",
      agent: "Agents",
      logic: "Logic",
      action: "Actions",
      human: "Human",
      memory: "Memory",
      end: "Output"
    },
    cron: {
      hourly: "Hourly",
      daily: "Daily 9am",
      night: "Nightly 2am",
      weekly: "Monday 9am",
      monthly: "1st of month"
    },
    summary: {
      manual: "Run button, CLI or API",
      noCron: "No schedule set",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "No event kind",
      explicit: "explicit completion",
      noSkill: "No skill set",
      noExpr: "No expression",
      cases: "{n, plural, one {# case} other {# cases}}",
      noBin: "No command",
      noUrl: "No URL",
      parallel: "Fan-out to every outgoing edge",
      noQuestion: "No question",
      noDelay: "No delay",
      noTemplate: "No template"
    },
    fields: {
      slug: "Route",
      auth: "Signature",
      cron: "Cron",
      tz: "Time zone",
      kind: "Kind",
      filter: "Filter",
      input: "Brief",
      completion: "Completion",
      routes: "Output routes",
      timeoutMs: "Timeout (ms)",
      retries: "Retries",
      skillId: "Skill",
      expr: "Expression",
      on: "Value path",
      cases: "Cases",
      bin: "Command",
      url: "URL",
      method: "Method",
      headers: "Headers",
      allowPrivateNetwork: "Private network (administrators)",
      args: "Arguments",
      cwd: "Working directory",
      env: "Secrets (names)",
      mode: "Mode",
      n: "N",
      question: "Question",
      options: "Options",
      type: "Type",
      title: "Title",
      body: "Body",
      scope: "Scope",
      query: "Query",
      text: "Text",
      agent: "Agent",
      project: "Project",
      role: "Role",
      ms: "Delay (ms)",
      template: "Template",
      name: "Name",
      default: "Default",
      description: "Description"
    },
    settingsKeys: {
      maxParallel: "Max parallel nodes",
      onError: "On error",
      overlap: "Overlap",
      timeoutMs: "Run timeout (ms)",
      maxCostUsd: "Max cost (USD)"
    },
    node: {
      trigger_manual: {
        label: "Manual start",
        desc: "Run button, CLI or API."
      },
      trigger_schedule: {
        label: "Schedule",
        desc: "A native schedule: cron expression, with time zone."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "A native webhook route, signed, with a JSON body as input."
      },
      trigger_event: {
        label: "Event",
        desc: "A native event trigger: mission complete, task done, TO DO…"
      },
      agent: {
        label: "Agent",
        desc: "A mission on an existing or inline agent."
      },
      skill: {
        label: "Skill",
        desc: "An agent applying one skill to the input."
      },
      condition: {
        label: "Condition",
        desc: "true / false on an expression."
      },
      switch: {
        label: "Switch",
        desc: "One port per matched case."
      },
      script: {
        label: "Script",
        desc: "A bounded command; stdout becomes output."
      },
      http: {
        label: "HTTP request",
        desc: "One bounded call to a web service; the response becomes output."
      },
      parallel: {
        label: "Parallel",
        desc: "Fan-out to every outgoing edge."
      },
      join: {
        label: "Join",
        desc: "Fan-in: all, any or n branches."
      },
      human: {
        label: "Human",
        desc: "Ask a question and wait for the answer."
      },
      notify: {
        label: "Notify",
        desc: "A report or an alert in the notification center."
      },
      memory_read: {
        label: "Read memory",
        desc: "Search the memory rules."
      },
      memory_write: {
        label: "Write memory",
        desc: "Record a learning or a rule."
      },
      wait: {
        label: "Wait",
        desc: "Pause for a delay, restart-safe."
      },
      output: {
        label: "Output",
        desc: "End the run with a templated output."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Runs a Kanban pipeline and waits for its result."
      }
    },
    noMission: "No mission open.",
    pipelineBlock: {
      pipeline: "Kanban pipeline",
      pickProject: "Pick the project first: the list then shows which pipelines can run there.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (not found)",
      missingHint: "This pipeline no longer exists, or you cannot use it: pick another one.",
      noPipeline: "No pipeline",
      open: "Open this pipeline",
      new: "New pipeline…",
      titleHint: "The title of the root task on the board. Reads the run like an agent's input.",
      base: "Base branch",
      baseHint: "Optional: the branch the chain starts from, as with timon task create --base.",
      explain: "The block starts the pipeline on the board and waits for its end. Its steps, their agents and their settings come from the pipeline and the project."
    },
    pipelineRun: {
      state: {
        running: "The pipeline is running on the board.",
        done: "The pipeline reached its end.",
        failed: "The pipeline stopped.",
        cancelled: "Run cancelled."
      },
      reason: {
        pipeline_unknown: "The pipeline does not exist, or the workflow owner cannot use it.",
        project_unknown: "The project does not exist.",
        pipeline_unavailable: "The pipeline cannot run in this project.",
        not_permitted: "The workflow owner may not start this pipeline.",
        no_agent: "No agent of the project can run the first step.",
        task_refused: "The board refused the root task.",
        root_deleted: "The root task was deleted.",
        root_blocked: "The root task is blocked.",
        step_blocked: "A task of the chain is blocked.",
        chain_stopped: "The chain ended before its last step."
      },
      cancelledHint: "Cancelling the run did not stop the pipeline: it keeps running on the board, stop it there.",
      cancelKeepsChain: "The pipelines this run started keep running on the board.",
      merged: "Merged as {sha}",
      openTask: "Open the root task on the board"
    },
    builder: {
      variableName: "name",
      onError: {
        fail: "fail",
        continue: "continue"
      },
      overlap: {
        skip: "skip",
        queue: "queue",
        parallel: "parallel"
      },
      tokens: "{n} tok",
      undo: "Undo (⌘Z)",
      redo: "Redo (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "New conversation"
  },
  browserPanel: {
    native: {
      profile: "Browser profile"
    }
  },
  common: {
    cancel: "Cancel",
    close: "Close",
    loading: "Loading…",
    save: "Save"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Mission trace",
    description: "The step-by-step trace of the mission open in the chat: its turns and tool calls."
  },
  runsCard: {
    title: "Workflow runs",
    description: "The latest runs of your workflows and how each one ended."
  }
};

// locales/es.json
var es_default = {
  workflows: {
    agent: "Agente piloto",
    agentHint: "Un agente existente: responde en el chat del lienzo y se despierta en cada ejecución.",
    agentRequired: "Elige el agente que pilota este workflow.",
    noAgent: "Sin agente asignado",
    agentSaveError: "No se pudo cambiar el agente.",
    runNeedsAgent: "Asigna un agente piloto en Configuración antes de ejecutar.",
    runNeedsPublish: "Publica el workflow para ejecutar una versión.",
    issuesTitle: "El workflow aún no se puede ejecutar.",
    issuesHint: "Corrige los nodos de abajo y vuelve a publicar o ejecutar.",
    triggerNativeHint: "Este nodo es un disparador nativo: su diario, su límite de frecuencia y su filtro están en la página Disparadores.",
    regenerateSecret: "Regenerar el secreto de firma",
    secretShownOnce: "Secreto de firma, mostrado una sola vez: entrégaselo a quien envía.",
    secretError: "No se pudo regenerar el secreto.",
    title: "Workflows",
    description: "Crea, ejecuta e inspecciona flujos autónomos de agentes.",
    new: "Nuevo workflow",
    createTitle: "Nuevo workflow",
    create: "Crear",
    name: "Nombre",
    slug: "Slug del workflow",
    slugHint: "Letras minúsculas, dígitos, puntos, guiones y guiones bajos.",
    creating: "Creando…",
    createError: "No se pudo crear el workflow.",
    notFound: "Este workflow no existe.",
    backToList: "Volver a los workflows",
    emptyTitle: "Aún no hay workflows",
    emptyHint: "Un workflow es un grafo de disparadores, agentes y condiciones. Dibuja uno, publícalo y cada ejecución muestra lo que hizo cada agente.",
    neverRun: "Nunca ejecutado",
    runCount: "{n, plural, one {# ejecución} other {# ejecuciones}}",
    draftOnly: "Borrador",
    enabled: "Activado",
    disabled: "Desactivado",
    add: "Añadir",
    nodeCount: "{n, plural, one {# nodo} other {# nodos}}",
    label: "Etiqueta",
    deleteNode: "Eliminar nodo",
    identityRef: "Agente existente",
    identityInline: "Identidad en línea",
    agentRef: "Agente",
    agentRefHint: "Su config.json y su prompt de sistema se leen en el momento de la ejecución; los ajustes de abajo los sobrescriben.",
    inline: "Identidad en línea",
    instructions: "Instrucciones",
    instructionsHint: "Prompt de sistema del agente efímero creado al publicar.",
    model: "Modelo",
    modelInheritRef: "El modelo del agente referenciado",
    modelInheritPilot: "El modelo de la misión que ejecuta el workflow",
    reasoning: "Razonamiento",
    permissionMode: "Modo de permisos",
    inherit: "Heredar",
    skills: "Skills",
    mcpServers: "Servidores MCP",
    allowedTools: "Herramientas",
    allowedToolsHint: "Nombres o patrones de herramientas separados por comas, combinados con la lista propia del agente.",
    noCatalogue: "Aún no hay nada en el catálogo.",
    filter: "Filtrar…",
    execution: "Ejecución",
    inputHint: "Encargo enviado al agente. Plantillas: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Puertos de salida adicionales que el agente puede elegir con un bloque ```json timon:output (\'{ "route": "…" }\').',
    headersHint: "Un secreto del almacén va en el valor de una cabecera como '{{secrets.NAME}}', nunca en la URL ni en el cuerpo.",
    allowPrivateNetworkHint: "Permite que la solicitud llegue a esta máquina, a la red local o a Tailscale. Solo el workflow de un administrador puede activarlo.",
    completionHint: "turn: el nodo termina con el primer resultado de turno. explicit: el agente llama a `timon workflow node done`.",
    triggerState: "Disparador",
    triggerNotArmed: "Se crea al publicar. Publica el workflow para obtener su disparador nativo.",
    webhookHint: "Envía con POST un cuerpo JSON a esta ruta nativa, firmado con su secreto (Standard Webhooks por defecto).",
    copied: "Copiado",
    nextRun: "Próxima ejecución",
    lastRun: "Última ejecución",
    nativeStartedBy: "Iniciado por estos disparadores nativos:",
    nativeNone: "Ningún disparador nativo inicia este nodo. Añade la acción «Ejecutar un workflow» a un disparador:",
    nativeOpen: "abrir Disparadores",
    nativeDisabled: "desactivado",
    connections: "Conexiones",
    noConnections: "Aún sin conectar. Arrastra desde un puerto hasta otro nodo.",
    incoming: "Entrantes",
    outgoing: "Salientes",
    removeEdge: "Quitar conexión",
    ports: "Puertos",
    edge: "Conexión",
    condition: "Condición",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Opcional. Rutas, literales, == != < <= > >= contains matches exists y and / or / not.",
    loopEdge: "Conexión de bucle",
    loopHint: "Cada vez que se recorre esta conexión, su destino y los nodos siguientes se ejecutan de nuevo, hasta el máximo de iteraciones (100 como mucho).",
    maxIterations: "Máx. de iteraciones",
    invalidJson: "JSON no válido.",
    tidy: "Ordenar",
    variables: "Variables",
    variablesHint: "Disponibles como '{{vars.name}}' en todas las plantillas y condiciones.",
    noVariables: "Aún no hay variables.",
    addVariable: "Añadir variable",
    settings: "Ajustes",
    settingsHint: "onError: fail detiene la ejecución en el primer nodo fallido; continue deja terminar las demás ramas. overlap: qué hace un disparador mientras una ejecución sigue activa.",
    runs: "Ejecuciones",
    noRuns: "Aún no hay ejecuciones.",
    runVersion: "Ejecutar v{n}",
    neverPublished: "No publicado",
    runDraft: "Ejecutar borrador",
    publish: "Publicar",
    published: "v{n} publicada",
    publishError: "No se pudo publicar el workflow.",
    runError: "No se pudo iniciar la ejecución.",
    deleteWorkflow: "Eliminar workflow",
    deleteConfirm: "¿Eliminar “{name}” con todas sus versiones y ejecuciones? No se puede deshacer.",
    deleteError: "No se pudo eliminar el workflow.",
    save: {
      dirty: "Sin guardar",
      saving: "Guardando…",
      saved: "Guardado",
      error: "Error al guardar"
    },
    trace: "Traza",
    openTrace: "Abrir traza",
    openRun: "Abrir ejecución",
    wholeRun: "Ejecución completa",
    spansTruncated: "Se muestran los últimos {shown} de {total} spans. Selecciona una misión para explorar todos sus spans.",
    runSpansTruncated: "Se muestran {shown} de los {total} spans de esta ejecución: sus pasos de workflow y los demás más recientes.",
    tracePruned: "{count, plural, one {# span anterior de esta traza fue eliminado} other {# spans anteriores de esta traza fueron eliminados}} por la retención. Selecciona una misión para reconstruir su línea de tiempo.",
    noSpans: "Ningún span registrado.",
    traceWaiting: "Esperando el primer span…",
    run: "Ejecución",
    draft: "borrador",
    runNotFound: "Esta ejecución no existe.",
    backToBuilder: "Volver al editor",
    cancelRun: "Cancelar ejecución",
    cancelConfirm: "Confirmar cancelación",
    cancelError: "No se pudo cancelar la ejecución.",
    openInBuilder: "Abrir en el editor",
    noAgentNode: "Este workflow no tiene ningún nodo de agente.",
    traceNotFound: "Esta traza no existe.",
    backToMissions: "Misiones",
    allMissions: "Todas las misiones",
    tasks: "Tareas",
    messages: "Mensajes",
    mode: {
      graph: "Grafo",
      agent: "Agente"
    },
    status: {
      ok: "Completado",
      running: "En ejecución",
      waiting: "En espera",
      error: "Fallido",
      cancelled: "Cancelado",
      skipped: "Omitido",
      idle: "Inactivo"
    },
    human: {
      title: "Esperándote",
      stale: "Esta pregunta ya no está en espera."
    },
    kpi: {
      missions: "Misiones",
      tools: "Herramientas",
      errors: "Errores",
      duration: "Duración",
      tokens: "Tokens",
      cost: "Coste"
    },
    facets: {
      agent: "Agente",
      instructions: "Instrucciones",
      noInstructions: "Aún no hay instrucciones.",
      refInstructions: "Prompt de sistema de @{agent} (system-prompt.md).",
      schedule: "Programación",
      noSchedule: "Ningún disparador de programación.",
      triggers: "Disparadores",
      noTriggers: "Ningún disparador conectado.",
      channels: "Canales",
      channelWorkflow: "Iniciado por el motor de workflows",
      channelChat: "Se puede reanudar en el chat tras la ejecución",
      setIdentity: "Definir identidad",
      memory: "Memoria",
      noMemory: "Ningún nodo de memoria cerca.",
      memoryScope: "Ámbito de la memoria",
      tools: "Herramientas",
      inherited: "Heredado de la configuración del agente.",
      subagents: "Subagentes",
      noSubagents: "Ningún subagente.",
      observed: "observado en la ejecución",
      skills: "Skills",
      noSkills: "Ninguna skill."
    },
    buildWithAi: "Crear con IA",
    resizeChat: "Cambiar el tamaño del chat del workflow",
    chatAgentError: "No se pudo cargar el agente del workflow.",
    retryChatAgent: "Reintentar",
    architectError: "No se pudo contactar con el arquitecto.",
    proposal: "Propuesta",
    accept: "Aceptar",
    reject: "Rechazar",
    noDiff: "Ningún cambio propuesto.",
    nodesAdded: "Añadidos",
    nodesRemoved: "Quitados",
    nodesModified: "Modificados",
    widget: {
      title: "Ejecuciones de workflows",
      all: "Todos los workflows",
      empty: "Aún no hay ejecuciones."
    },
    palette: {
      search: "Buscar nodos…",
      hint: "Arrastra al lienzo o haz clic para añadir junto a la selección.",
      noMatch: "Ningún nodo coincide."
    },
    cat: {
      trigger: "Disparadores",
      agent: "Agentes",
      logic: "Lógica",
      action: "Acciones",
      human: "Humano",
      memory: "Memoria",
      end: "Salida"
    },
    cron: {
      hourly: "Cada hora",
      daily: "Diario 9:00",
      night: "Nocturno 2:00",
      weekly: "Lunes 9:00",
      monthly: "Día 1 del mes"
    },
    summary: {
      manual: "Botón Ejecutar, CLI o API",
      noCron: "Sin programación definida",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Sin tipo de evento",
      explicit: "finalización explícita",
      noSkill: "Sin skill definida",
      noExpr: "Sin expresión",
      cases: "{n, plural, one {# caso} other {# casos}}",
      noBin: "Sin comando",
      noUrl: "Sin URL",
      parallel: "Difusión a todas las conexiones salientes",
      noQuestion: "Sin pregunta",
      noDelay: "Sin retardo",
      noTemplate: "Sin plantilla"
    },
    fields: {
      slug: "Ruta",
      auth: "Firma",
      cron: "Cron",
      tz: "Zona horaria",
      kind: "Tipo",
      filter: "Filtro",
      input: "Encargo",
      completion: "Finalización",
      routes: "Rutas de salida",
      timeoutMs: "Tiempo límite (ms)",
      retries: "Reintentos",
      skillId: "Skill",
      expr: "Expresión",
      on: "Ruta del valor",
      cases: "Casos",
      bin: "Comando",
      url: "URL",
      method: "Método",
      headers: "Cabeceras",
      allowPrivateNetwork: "Red privada (administradores)",
      args: "Argumentos",
      cwd: "Directorio de trabajo",
      env: "Secretos (nombres)",
      mode: "Modo",
      n: "N",
      question: "Pregunta",
      options: "Opciones",
      type: "Tipo",
      title: "Título",
      body: "Cuerpo",
      scope: "Ámbito",
      query: "Consulta",
      text: "Texto",
      agent: "Agente",
      project: "Proyecto",
      role: "Rol",
      ms: "Retardo (ms)",
      template: "Plantilla",
      name: "Nombre",
      default: "Valor por defecto",
      description: "Descripción"
    },
    settingsKeys: {
      maxParallel: "Máx. de nodos en paralelo",
      onError: "Al producirse un error",
      overlap: "Solapamiento",
      timeoutMs: "Tiempo límite de la ejecución (ms)",
      maxCostUsd: "Coste máx. (USD)"
    },
    node: {
      trigger_manual: {
        label: "Inicio manual",
        desc: "Botón Ejecutar, CLI o API."
      },
      trigger_schedule: {
        label: "Programación",
        desc: "Una programación nativa: expresión cron, con zona horaria."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Una ruta de webhook nativa, firmada, con un cuerpo JSON como entrada."
      },
      trigger_event: {
        label: "Evento",
        desc: "Un disparador de eventos nativo: misión completada, tarea terminada, TO DO…"
      },
      agent: {
        label: "Agente",
        desc: "Una misión sobre un agente existente o en línea."
      },
      skill: {
        label: "Skill",
        desc: "Un agente que aplica una skill a la entrada."
      },
      condition: {
        label: "Condición",
        desc: "Verdadero / falso sobre una expresión."
      },
      switch: {
        label: "Switch",
        desc: "Un puerto por cada caso coincidente."
      },
      script: {
        label: "Script",
        desc: "Un comando acotado; la salida estándar se convierte en salida."
      },
      http: {
        label: "Solicitud HTTP",
        desc: "Una llamada acotada a un servicio web; la respuesta se convierte en salida."
      },
      parallel: {
        label: "Paralelo",
        desc: "Difusión a todas las conexiones salientes."
      },
      join: {
        label: "Unión",
        desc: "Convergencia: todas, cualquiera o n ramas."
      },
      human: {
        label: "Humano",
        desc: "Hace una pregunta y espera la respuesta."
      },
      notify: {
        label: "Notificar",
        desc: "Un informe o una alerta en el centro de notificaciones."
      },
      memory_read: {
        label: "Leer memoria",
        desc: "Busca en las reglas de memoria."
      },
      memory_write: {
        label: "Escribir memoria",
        desc: "Registra un aprendizaje o una regla."
      },
      wait: {
        label: "Esperar",
        desc: "Pausa durante un retardo, a prueba de reinicios."
      },
      output: {
        label: "Salida",
        desc: "Termina la ejecución con una salida basada en plantilla."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Ejecuta un pipeline Kanban y espera su resultado."
      }
    },
    noMission: "Ninguna misión abierta.",
    pipelineBlock: {
      pipeline: "Pipeline Kanban",
      pickProject: "Elige primero el proyecto: la lista muestra entonces qué pipelines pueden ejecutarse en él.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (no encontrado)",
      missingHint: "Este pipeline ya no existe, o no puedes usarlo: elige otro.",
      noPipeline: "Ningún pipeline",
      open: "Abrir este pipeline",
      new: "Nuevo pipeline…",
      titleHint: "El título de la tarea raíz en el tablero. Lee la ejecución como la entrada de un agente.",
      base: "Rama base",
      baseHint: "Opcional: la rama de la que parte la cadena, como con timon task create --base.",
      explain: "El bloque inicia el pipeline en el tablero y espera a que termine. Sus pasos, sus agentes y sus ajustes vienen del pipeline y del proyecto."
    },
    pipelineRun: {
      state: {
        running: "El pipeline se está ejecutando en el tablero.",
        done: "El pipeline llegó a su fin.",
        failed: "El pipeline se detuvo.",
        cancelled: "Ejecución cancelada."
      },
      reason: {
        pipeline_unknown: "El pipeline no existe, o el propietario del workflow no puede usarlo.",
        project_unknown: "El proyecto no existe.",
        pipeline_unavailable: "El pipeline no puede ejecutarse en este proyecto.",
        not_permitted: "El propietario del workflow no puede iniciar este pipeline.",
        no_agent: "Ningún agente del proyecto puede ejecutar el primer paso.",
        task_refused: "El tablero rechazó la tarea raíz.",
        root_deleted: "La tarea raíz se eliminó.",
        root_blocked: "La tarea raíz está bloqueada.",
        step_blocked: "Una tarea de la cadena está bloqueada.",
        chain_stopped: "La cadena terminó antes de su último paso."
      },
      cancelledHint: "Cancelar la ejecución no detuvo el pipeline: sigue ejecutándose en el tablero, detenlo allí.",
      cancelKeepsChain: "Los pipelines que inició esta ejecución siguen en marcha en el tablero.",
      merged: "Fusionado como {sha}",
      openTask: "Abrir la tarea raíz en el tablero"
    },
    builder: {
      variableName: "nombre",
      onError: {
        fail: "fallar",
        continue: "continuar"
      },
      overlap: {
        skip: "omitir",
        queue: "poner en cola",
        parallel: "en paralelo"
      },
      tokens: "{n} tok",
      undo: "Deshacer (⌘Z)",
      redo: "Rehacer (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nueva conversación"
  },
  browserPanel: {
    native: {
      profile: "Perfil del navegador"
    }
  },
  common: {
    cancel: "Cancelar",
    close: "Cerrar",
    loading: "Cargando…",
    save: "Guardar"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Traza de la misión",
    description: "La traza paso a paso de la misión abierta en el chat: sus turnos y llamadas a herramientas."
  },
  runsCard: {
    title: "Ejecuciones de workflows",
    description: "Las últimas ejecuciones de tus workflows y cómo terminó cada una."
  }
};

// locales/fr.json
var fr_default = {
  workflows: {
    agent: "Agent pilote",
    agentHint: "Un agent existant : il répond dans le chat du canvas et est réveillé à chaque run.",
    agentRequired: "Choisis l’agent qui pilote ce workflow.",
    noAgent: "Aucun agent assigné",
    agentSaveError: "Impossible de changer l’agent.",
    runNeedsAgent: "Assigne un agent pilote dans les réglages avant de lancer.",
    runNeedsPublish: "Publie le workflow pour lancer une version.",
    issuesTitle: "Le workflow ne peut pas encore tourner.",
    issuesHint: "Corrige les nœuds ci-dessous, puis publie ou relance.",
    triggerNativeHint: "Ce nœud est un trigger natif : journal, limite de débit et filtre vivent sur la page Triggers.",
    regenerateSecret: "Régénérer le secret de signature",
    secretShownOnce: "Secret de signature, affiché une seule fois : donne-le à l’expéditeur.",
    secretError: "Impossible de régénérer le secret.",
    title: "Workflows",
    description: "Construisez, exécutez et inspectez des flux d’agents autonomes.",
    new: "Nouveau workflow",
    createTitle: "Nouveau workflow",
    create: "Créer",
    name: "Nom",
    slug: "Slug du workflow",
    slugHint: "Lettres minuscules, chiffres, points, tirets et underscores.",
    creating: "Création…",
    createError: "Impossible de créer le workflow.",
    notFound: "Ce workflow n’existe pas.",
    backToList: "Retour aux workflows",
    emptyTitle: "Aucun workflow",
    emptyHint: "Un workflow est un graphe de déclencheurs, d’agents et de conditions. Dessinez-le, publiez-le : chaque run montre ce que chaque agent a fait.",
    neverRun: "Jamais exécuté",
    runCount: "{n, plural, one {# run} other {# runs}}",
    draftOnly: "Brouillon",
    enabled: "Actif",
    disabled: "Inactif",
    add: "Ajouter",
    nodeCount: "{n, plural, one {# nœud} other {# nœuds}}",
    label: "Libellé",
    deleteNode: "Supprimer le nœud",
    identityRef: "Agent existant",
    identityInline: "Identité intégrée",
    agentRef: "Agent",
    agentRefHint: "Son config.json et son prompt système sont lus au moment du run ; les réglages ci-dessous les surchargent.",
    inline: "Identité intégrée",
    instructions: "Instructions",
    instructionsHint: "Prompt système de l’agent éphémère créé à la publication.",
    model: "Modèle",
    modelInheritRef: "Le modèle de l’agent référencé",
    modelInheritPilot: "Le modèle de la mission qui exécute le workflow",
    reasoning: "Raisonnement",
    permissionMode: "Mode de permission",
    inherit: "Hérité",
    skills: "Skills",
    mcpServers: "Serveurs MCP",
    allowedTools: "Outils",
    allowedToolsHint: "Noms ou motifs d’outils séparés par des virgules, fusionnés avec la liste de l’agent.",
    noCatalogue: "Rien dans le catalogue pour l’instant.",
    filter: "Filtrer…",
    execution: "Exécution",
    inputHint: "Brief envoyé à l’agent. Gabarits : '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Ports de sortie supplémentaires que l’agent peut choisir via un bloc ```json timon:output (\'{ "route": "…" }\').',
    headersHint: "Un secret du coffre va dans la valeur d’un en-tête sous la forme '{{secrets.NAME}}', jamais dans l’URL ni le corps.",
    allowPrivateNetworkHint: "Permet d’atteindre cette machine, le réseau local ou Tailscale. Seul le workflow d’un administrateur peut l’activer.",
    completionHint: "turn : le nœud se termine au résultat du premier tour. explicit : l’agent appelle `timon workflow node done`.",
    triggerState: "Déclencheur",
    triggerNotArmed: "Créé à la publication. Publie le workflow pour obtenir son trigger natif.",
    webhookHint: "POST un corps JSON sur cette route native, signé avec son secret (Standard Webhooks par défaut).",
    copied: "Copié",
    nextRun: "Prochain run",
    lastRun: "Dernier run",
    nativeStartedBy: "Lancé par ces triggers natifs :",
    nativeNone: "Aucun trigger natif ne lance ce nœud. Ajoutez l’action « Lancer un workflow » à un trigger :",
    nativeOpen: "ouvrir Triggers",
    nativeDisabled: "désactivé",
    connections: "Connexions",
    noConnections: "Pas encore connecté. Tirez depuis un port vers un autre nœud.",
    incoming: "Entrantes",
    outgoing: "Sortantes",
    removeEdge: "Supprimer la connexion",
    ports: "Ports",
    edge: "Connexion",
    condition: "Condition",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Optionnelle. Chemins, littéraux, == != < <= > >= contains matches exists, and / or / not.",
    loopEdge: "Arête de boucle",
    loopHint: "Chaque fois que cette arête est prise, sa cible et les nœuds qui la suivent s’exécutent à nouveau, au plus « Itérations max » fois (100 au maximum).",
    maxIterations: "Itérations max",
    invalidJson: "JSON invalide.",
    tidy: "Ranger",
    variables: "Variables",
    variablesHint: "Disponibles en '{{vars.nom}}' dans chaque gabarit et condition.",
    noVariables: "Aucune variable.",
    addVariable: "Ajouter une variable",
    settings: "Réglages",
    settingsHint: "onError : fail arrête le run au premier nœud en échec ; continue laisse finir les autres branches. overlap : ce que fait un déclencheur pendant qu’un run est encore actif.",
    runs: "Runs",
    noRuns: "Aucun run.",
    runVersion: "Exécuter v{n}",
    neverPublished: "Non publié",
    runDraft: "Exécuter le brouillon",
    publish: "Publier",
    published: "v{n} publiée",
    publishError: "Impossible de publier le workflow.",
    runError: "Impossible de démarrer le run.",
    deleteWorkflow: "Supprimer le workflow",
    deleteConfirm: "Supprimer « {name} », toutes ses versions et ses runs ? Irréversible.",
    deleteError: "Impossible de supprimer le workflow.",
    save: {
      dirty: "Non enregistré",
      saving: "Enregistrement…",
      saved: "Enregistré",
      error: "Échec de l’enregistrement"
    },
    trace: "Trace",
    openTrace: "Ouvrir la trace",
    openRun: "Ouvrir le run",
    wholeRun: "Run entier",
    spansTruncated: "Affichage des {shown} derniers spans sur {total}. Sélectionnez une mission pour parcourir tous ses spans.",
    runSpansTruncated: "{shown} spans affichés sur les {total} de ce run : ses étapes de workflow et les plus récents.",
    tracePruned: "{count, plural, one {# span ancien de cette trace a été retiré} other {# spans anciens de cette trace ont été retirés}} par la rétention. Sélectionnez une mission pour reconstruire sa frise.",
    noSpans: "Aucun span enregistré.",
    traceWaiting: "En attente du premier span…",
    run: "Run",
    draft: "brouillon",
    runNotFound: "Ce run n’existe pas.",
    backToBuilder: "Retour au builder",
    cancelRun: "Annuler le run",
    cancelConfirm: "Confirmer l’annulation",
    cancelError: "Impossible d’annuler le run.",
    openInBuilder: "Ouvrir dans le builder",
    noAgentNode: "Ce workflow n’a aucun nœud agent.",
    traceNotFound: "Cette trace n’existe pas.",
    backToMissions: "Missions",
    allMissions: "Toutes les missions",
    tasks: "Tasks",
    messages: "Messages",
    mode: {
      graph: "Graphe",
      agent: "Agent"
    },
    status: {
      ok: "Terminé",
      running: "En cours",
      waiting: "En attente",
      error: "Échec",
      cancelled: "Annulé",
      skipped: "Ignoré",
      idle: "Inactif"
    },
    human: {
      title: "En attente de vous",
      stale: "Cette question n’est plus en attente."
    },
    kpi: {
      missions: "Missions",
      tools: "Outils",
      errors: "Erreurs",
      duration: "Durée",
      tokens: "Tokens",
      cost: "Coût"
    },
    facets: {
      agent: "Agent",
      instructions: "Instructions",
      noInstructions: "Pas encore d’instructions.",
      refInstructions: "Prompt système de @{agent} (system-prompt.md).",
      schedule: "Planification",
      noSchedule: "Aucun déclencheur planifié.",
      triggers: "Déclencheurs",
      noTriggers: "Aucun déclencheur connecté.",
      channels: "Canaux",
      channelWorkflow: "Lancé par le moteur de workflow",
      channelChat: "Reprenable dans le chat après le run",
      setIdentity: "Définir l’identité",
      memory: "Mémoire",
      noMemory: "Aucun nœud mémoire voisin.",
      memoryScope: "Portée mémoire",
      tools: "Outils",
      inherited: "Hérités de la config de l’agent.",
      subagents: "Sous-agents",
      noSubagents: "Aucun sous-agent.",
      observed: "observé dans le run",
      skills: "Skills",
      noSkills: "Aucun skill."
    },
    buildWithAi: "Construire avec l’IA",
    resizeChat: "Redimensionner le chat du workflow",
    chatAgentError: "Impossible de charger l’agent du workflow.",
    retryChatAgent: "Réessayer",
    architectError: "Impossible de joindre l’architecte.",
    proposal: "Proposition",
    accept: "Accepter",
    reject: "Refuser",
    noDiff: "Aucun changement proposé.",
    nodesAdded: "Ajoutés",
    nodesRemoved: "Retirés",
    nodesModified: "Modifiés",
    widget: {
      title: "Runs de workflow",
      all: "Tous les workflows",
      empty: "Aucun run."
    },
    palette: {
      search: "Chercher un nœud…",
      hint: "Glissez sur le canvas, ou cliquez pour ajouter à côté de la sélection.",
      noMatch: "Aucun nœud ne correspond."
    },
    cat: {
      trigger: "Déclencheurs",
      agent: "Agents",
      logic: "Logique",
      action: "Actions",
      human: "Humain",
      memory: "Mémoire",
      end: "Sortie"
    },
    cron: {
      hourly: "Chaque heure",
      daily: "Chaque jour 9h",
      night: "Chaque nuit 2h",
      weekly: "Lundi 9h",
      monthly: "Le 1er du mois"
    },
    summary: {
      manual: "Bouton Run, CLI ou API",
      noCron: "Aucune planification",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Aucun type d’événement",
      explicit: "complétion explicite",
      noSkill: "Aucun skill",
      noExpr: "Aucune expression",
      cases: "{n} cas",
      noBin: "Aucune commande",
      noUrl: "Aucune URL",
      parallel: "Diffusion sur chaque arête sortante",
      noQuestion: "Aucune question",
      noDelay: "Aucun délai",
      noTemplate: "Aucun gabarit"
    },
    fields: {
      slug: "Route",
      auth: "Signature",
      cron: "Cron",
      tz: "Fuseau horaire",
      kind: "Type",
      filter: "Filtre",
      input: "Brief",
      completion: "Complétion",
      routes: "Routes de sortie",
      timeoutMs: "Délai (ms)",
      retries: "Tentatives",
      skillId: "Skill",
      expr: "Expression",
      on: "Chemin de la valeur",
      cases: "Cas",
      bin: "Commande",
      url: "URL",
      method: "Méthode",
      headers: "En-têtes",
      allowPrivateNetwork: "Réseau privé (administrateurs)",
      args: "Arguments",
      cwd: "Répertoire de travail",
      env: "Secrets (noms)",
      mode: "Mode",
      n: "N",
      question: "Question",
      options: "Options",
      type: "Type",
      title: "Titre",
      body: "Corps",
      scope: "Portée",
      query: "Requête",
      text: "Texte",
      agent: "Agent",
      project: "Projet",
      role: "Rôle",
      ms: "Délai (ms)",
      template: "Gabarit",
      name: "Nom",
      default: "Défaut",
      description: "Description"
    },
    settingsKeys: {
      maxParallel: "Nœuds parallèles max",
      onError: "En cas d’erreur",
      overlap: "Chevauchement",
      timeoutMs: "Délai du run (ms)",
      maxCostUsd: "Coût max (USD)"
    },
    node: {
      trigger_manual: {
        label: "Départ manuel",
        desc: "Bouton Run, CLI ou API."
      },
      trigger_schedule: {
        label: "Planification",
        desc: "Une planification native : expression cron, avec fuseau horaire."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Une route webhook native, signée, avec un corps JSON en entrée."
      },
      trigger_event: {
        label: "Événement",
        desc: "Un trigger natif sur événement : fin de mission, task terminée, TO DO…"
      },
      agent: {
        label: "Agent",
        desc: "Une mission sur un agent existant ou intégré."
      },
      skill: {
        label: "Skill",
        desc: "Un agent qui applique un skill à l’entrée."
      },
      condition: {
        label: "Condition",
        desc: "true / false sur une expression."
      },
      switch: {
        label: "Aiguillage",
        desc: "Un port par cas reconnu."
      },
      script: {
        label: "Script",
        desc: "Une commande bornée ; stdout devient la sortie."
      },
      http: {
        label: "Requête HTTP",
        desc: "Un appel borné à un service web ; la réponse devient la sortie."
      },
      parallel: {
        label: "Parallèle",
        desc: "Diffusion sur chaque arête sortante."
      },
      join: {
        label: "Jonction",
        desc: "Convergence : toutes, une ou n branches."
      },
      human: {
        label: "Humain",
        desc: "Pose une question et attend la réponse."
      },
      notify: {
        label: "Notifier",
        desc: "Un rapport ou une alerte dans le centre de notifications."
      },
      memory_read: {
        label: "Lire la mémoire",
        desc: "Recherche dans les règles mémoire."
      },
      memory_write: {
        label: "Écrire la mémoire",
        desc: "Consigne un apprentissage ou une règle."
      },
      wait: {
        label: "Attendre",
        desc: "Pause d’une durée, robuste au redémarrage."
      },
      output: {
        label: "Sortie",
        desc: "Termine le run avec une sortie gabarit."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Lance un pipeline Kanban et attend son résultat."
      }
    },
    noMission: "Aucune mission ouverte.",
    pipelineBlock: {
      pipeline: "Pipeline Kanban",
      pickProject: "Choisissez d’abord le projet : la liste montre alors les pipelines qui peuvent y tourner.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (introuvable)",
      missingHint: "Ce pipeline n’existe plus, ou vous ne pouvez pas l’utiliser : choisissez-en un autre.",
      noPipeline: "Aucun pipeline",
      open: "Ouvrir ce pipeline",
      new: "Nouveau pipeline…",
      titleHint: "Le titre de la tâche racine sur le tableau. Lit l’exécution comme l’entrée d’un agent.",
      base: "Branche de départ",
      baseHint: "Facultatif : la branche d’où part la chaîne, comme avec timon task create --base.",
      explain: "Le bloc lance le pipeline sur le tableau et attend sa fin. Ses étapes, leurs agents et leurs réglages viennent du pipeline et du projet."
    },
    pipelineRun: {
      state: {
        running: "Le pipeline tourne sur le tableau.",
        done: "Le pipeline est allé au bout.",
        failed: "Le pipeline s’est arrêté.",
        cancelled: "Exécution annulée."
      },
      reason: {
        pipeline_unknown: "Le pipeline n’existe pas, ou le propriétaire du workflow ne peut pas l’utiliser.",
        project_unknown: "Le projet n’existe pas.",
        pipeline_unavailable: "Le pipeline ne peut pas tourner dans ce projet.",
        not_permitted: "Le propriétaire du workflow ne peut pas lancer ce pipeline.",
        no_agent: "Aucun agent du projet ne peut faire la première étape.",
        task_refused: "Le tableau a refusé la tâche racine.",
        root_deleted: "La tâche racine a été supprimée.",
        root_blocked: "La tâche racine est bloquée.",
        step_blocked: "Une tâche de la chaîne est bloquée.",
        chain_stopped: "La chaîne s’est arrêtée avant sa dernière étape."
      },
      cancelledHint: "Annuler l’exécution n’a pas arrêté le pipeline : il continue sur le tableau, arrêtez-le là-bas.",
      cancelKeepsChain: "Les pipelines lancés par cette exécution continuent sur le tableau.",
      merged: "Fusionné en {sha}",
      openTask: "Ouvrir la tâche racine sur le tableau"
    },
    builder: {
      variableName: "nom",
      onError: {
        fail: "échouer",
        continue: "continuer"
      },
      overlap: {
        skip: "ignorer",
        queue: "mettre en file",
        parallel: "en parallèle"
      },
      tokens: "{n} tok",
      undo: "Annuler (⌘Z)",
      redo: "Rétablir (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nouvelle conversation"
  },
  browserPanel: {
    native: {
      profile: "Profil de navigateur"
    }
  },
  common: {
    cancel: "Annuler",
    close: "Fermer",
    loading: "Chargement…",
    save: "Enregistrer"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Trace de la mission",
    description: "La trace pas à pas de la mission ouverte dans le chat : ses tours et appels d'outils."
  },
  runsCard: {
    title: "Exécutions de workflows",
    description: "Les dernières exécutions de vos workflows et leur issue."
  }
};

// locales/it.json
var it_default = {
  workflows: {
    agent: "Agente pilota",
    agentHint: "Un agente esistente: risponde nella chat della tela e viene risvegliato a ogni esecuzione.",
    agentRequired: "Scegli l’agente che pilota questo workflow.",
    noAgent: "Nessun agente assegnato",
    agentSaveError: "Impossibile cambiare l’agente.",
    runNeedsAgent: "Assegna un agente pilota nelle Impostazioni prima di eseguire.",
    runNeedsPublish: "Pubblica il workflow per eseguire una versione.",
    issuesTitle: "Il workflow non può ancora essere eseguito.",
    issuesHint: "Correggi i nodi qui sotto, poi pubblica o esegui di nuovo.",
    triggerNativeHint: "Questo nodo è un trigger nativo: il suo registro, il limite di frequenza e il filtro stanno nella pagina Trigger.",
    regenerateSecret: "Rigenera il segreto di firma",
    secretShownOnce: "Segreto di firma, mostrato una sola volta: consegnalo a chi invia.",
    secretError: "Impossibile rigenerare il segreto.",
    title: "Workflow",
    description: "Crea, esegui e ispeziona flussi autonomi di agenti.",
    new: "Nuovo workflow",
    createTitle: "Nuovo workflow",
    create: "Crea",
    name: "Nome",
    slug: "Slug del workflow",
    slugHint: "Lettere minuscole, cifre, punti, trattini e trattini bassi.",
    creating: "Creazione…",
    createError: "Impossibile creare il workflow.",
    notFound: "Questo workflow non esiste.",
    backToList: "Torna ai workflow",
    emptyTitle: "Ancora nessun workflow",
    emptyHint: "Un workflow è un grafo di trigger, agenti e condizioni. Disegnane uno, pubblicalo, e ogni esecuzione mostra cosa ha fatto ogni agente.",
    neverRun: "Mai eseguito",
    runCount: "{n, plural, one {# esecuzione} other {# esecuzioni}}",
    draftOnly: "Bozza",
    enabled: "Attivo",
    disabled: "Disattivato",
    add: "Aggiungi",
    nodeCount: "{n, plural, one {# nodo} other {# nodi}}",
    label: "Etichetta",
    deleteNode: "Elimina il nodo",
    identityRef: "Agente esistente",
    identityInline: "Identità inline",
    agentRef: "Agente",
    agentRefHint: "Il suo config.json e il prompt di sistema vengono letti al momento dell’esecuzione; le impostazioni qui sotto li sovrascrivono.",
    inline: "Identità inline",
    instructions: "Istruzioni",
    instructionsHint: "Prompt di sistema dell’agente effimero creato alla pubblicazione.",
    model: "Modello",
    modelInheritRef: "Il modello dell’agente referenziato",
    modelInheritPilot: "Il modello della missione che esegue il workflow",
    reasoning: "Ragionamento",
    permissionMode: "Modalità dei permessi",
    inherit: "Eredita",
    skills: "Skill",
    mcpServers: "Server MCP",
    allowedTools: "Strumenti",
    allowedToolsHint: "Nomi o pattern di strumenti separati da virgole, uniti all’elenco proprio dell’agente.",
    noCatalogue: "Ancora niente nel catalogo.",
    filter: "Filtra…",
    execution: "Esecuzione",
    inputHint: "Brief inviato all’agente. Template: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Porte di uscita extra che l’agente può scegliere con un blocco ```json timon:output (\'{ "route": "…" }\').',
    headersHint: "Un segreto dell’archivio va in un valore di header come '{{secrets.NAME}}', mai nell’URL o nel corpo.",
    allowPrivateNetworkHint: "Permette alla richiesta di raggiungere questa macchina, la rete locale o Tailscale. Solo il workflow di un amministratore può attivarlo.",
    completionHint: "turn: il nodo termina al primo risultato del turno. explicit: l’agente chiama `timon workflow node done`.",
    triggerState: "Trigger",
    triggerNotArmed: "Creato alla pubblicazione. Pubblica il workflow per ottenere il suo trigger nativo.",
    webhookHint: "Invia con POST un corpo JSON a questa route nativa, firmato con il suo segreto (Standard Webhooks per impostazione predefinita).",
    copied: "Copiato",
    nextRun: "Prossima esecuzione",
    lastRun: "Ultima esecuzione",
    nativeStartedBy: "Avviato da questi trigger nativi:",
    nativeNone: "Nessun trigger nativo avvia questo nodo. Aggiungi l’azione “Esegui un workflow” a un trigger:",
    nativeOpen: "apri Trigger",
    nativeDisabled: "off",
    connections: "Connessioni",
    noConnections: "Ancora nessuna connessione. Trascina da una porta a un altro nodo.",
    incoming: "In entrata",
    outgoing: "In uscita",
    removeEdge: "Rimuovi la connessione",
    ports: "Porte",
    edge: "Connessione",
    condition: "Condizione",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Facoltativa. Percorsi, letterali, == != < <= > >= contains matches exists, e and / or / not.",
    loopEdge: "Connessione ciclica",
    loopHint: "Ogni volta che questa connessione viene percorsa, la sua destinazione e i nodi successivi vengono eseguiti di nuovo, fino al massimo di iterazioni (100 al massimo).",
    maxIterations: "Iterazioni massime",
    invalidJson: "JSON non valido.",
    tidy: "Riordina",
    variables: "Variabili",
    variablesHint: "Disponibili come '{{vars.name}}' in ogni template e condizione.",
    noVariables: "Ancora nessuna variabile.",
    addVariable: "Aggiungi variabile",
    settings: "Impostazioni",
    settingsHint: "onError: fail ferma l’esecuzione al primo nodo fallito; continue lascia terminare gli altri rami. overlap: cosa fa un trigger mentre un’esecuzione è ancora attiva.",
    runs: "Esecuzioni",
    noRuns: "Ancora nessuna esecuzione.",
    runVersion: "Esegui v{n}",
    neverPublished: "Non pubblicato",
    runDraft: "Esegui la bozza",
    publish: "Pubblica",
    published: "Pubblicata v{n}",
    publishError: "Impossibile pubblicare il workflow.",
    runError: "Impossibile avviare l’esecuzione.",
    deleteWorkflow: "Elimina il workflow",
    deleteConfirm: "Eliminare “{name}” con tutte le sue versioni ed esecuzioni? L’operazione non può essere annullata.",
    deleteError: "Impossibile eliminare il workflow.",
    save: {
      dirty: "Non salvato",
      saving: "Salvataggio…",
      saved: "Salvato",
      error: "Salvataggio non riuscito"
    },
    trace: "Traccia",
    openTrace: "Apri la traccia",
    openRun: "Apri l’esecuzione",
    wholeRun: "Intera esecuzione",
    spansTruncated: "Mostrati gli ultimi {shown} di {total} span. Seleziona una missione per sfogliare tutti i suoi span.",
    runSpansTruncated: "Mostrati {shown} dei {total} span di questa esecuzione: i suoi passaggi di workflow e gli altri più recenti.",
    tracePruned: "{count} span più {count, plural, one {vecchio di questa traccia è stato rimosso} other {vecchi di questa traccia sono stati rimossi}} dalla retention. Seleziona una missione per ricostruire la sua timeline.",
    noSpans: "Nessuno span registrato.",
    traceWaiting: "In attesa del primo span…",
    run: "Esegui",
    draft: "bozza",
    runNotFound: "Questa esecuzione non esiste.",
    backToBuilder: "Torna all’editor",
    cancelRun: "Annulla l’esecuzione",
    cancelConfirm: "Conferma l’annullamento",
    cancelError: "Impossibile annullare l’esecuzione.",
    openInBuilder: "Apri nell’editor",
    noAgentNode: "Questo workflow non ha nessun nodo agente.",
    traceNotFound: "Questa traccia non esiste.",
    backToMissions: "Missioni",
    allMissions: "Tutte le missioni",
    tasks: "Attività",
    messages: "Messaggi",
    mode: {
      graph: "Grafo",
      agent: "Agente"
    },
    status: {
      ok: "Completato",
      running: "In esecuzione",
      waiting: "In attesa",
      error: "Fallito",
      cancelled: "Annullato",
      skipped: "Saltato",
      idle: "Inattivo"
    },
    human: {
      title: "In attesa di te",
      stale: "Questa domanda non è più in attesa."
    },
    kpi: {
      missions: "Missioni",
      tools: "Strumenti",
      errors: "Errori",
      duration: "Durata",
      tokens: "Token",
      cost: "Costo"
    },
    facets: {
      agent: "Agente",
      instructions: "Istruzioni",
      noInstructions: "Ancora nessuna istruzione.",
      refInstructions: "Prompt di sistema di @{agent} (system-prompt.md).",
      schedule: "Pianificazione",
      noSchedule: "Nessun trigger di pianificazione.",
      triggers: "Trigger",
      noTriggers: "Nessun trigger collegato.",
      channels: "Canali",
      channelWorkflow: "Avviato dal motore dei workflow",
      channelChat: "Riprendibile nella chat dopo l’esecuzione",
      setIdentity: "Imposta l’identità",
      memory: "Memoria",
      noMemory: "Nessun nodo di memoria vicino.",
      memoryScope: "Ambito della memoria",
      tools: "Strumenti",
      inherited: "Ereditati dalla configurazione dell’agente.",
      subagents: "Sotto-agenti",
      noSubagents: "Nessun sotto-agente.",
      observed: "osservato nell’esecuzione",
      skills: "Skill",
      noSkills: "Nessuna skill."
    },
    buildWithAi: "Crea con l’IA",
    resizeChat: "Ridimensiona la chat del workflow",
    chatAgentError: "Impossibile caricare l’agente del workflow.",
    retryChatAgent: "Riprova",
    architectError: "Impossibile raggiungere l’architetto.",
    proposal: "Proposta",
    accept: "Accetta",
    reject: "Rifiuta",
    noDiff: "Nessuna modifica proposta.",
    nodesAdded: "Aggiunti",
    nodesRemoved: "Rimossi",
    nodesModified: "Modificati",
    widget: {
      title: "Esecuzioni dei workflow",
      all: "Tutti i workflow",
      empty: "Ancora nessuna esecuzione."
    },
    palette: {
      search: "Cerca nodi…",
      hint: "Trascina sulla tela, oppure fai clic per aggiungere accanto alla selezione.",
      noMatch: "Nessun nodo corrisponde."
    },
    cat: {
      trigger: "Trigger",
      agent: "Agenti",
      logic: "Logica",
      action: "Azioni",
      human: "Umano",
      memory: "Memoria",
      end: "Output"
    },
    cron: {
      hourly: "Ogni ora",
      daily: "Ogni giorno alle 9",
      night: "Ogni notte alle 2",
      weekly: "Lunedì alle 9",
      monthly: "1° del mese"
    },
    summary: {
      manual: "Pulsante Esegui, CLI o API",
      noCron: "Nessuna pianificazione impostata",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Nessun tipo di evento",
      explicit: "completamento esplicito",
      noSkill: "Nessuna skill impostata",
      noExpr: "Nessuna espressione",
      cases: "{n, plural, one {# caso} other {# casi}}",
      noBin: "Nessun comando",
      noUrl: "Nessun URL",
      parallel: "Diramazione su ogni connessione in uscita",
      noQuestion: "Nessuna domanda",
      noDelay: "Nessun ritardo",
      noTemplate: "Nessun template"
    },
    fields: {
      slug: "Route",
      auth: "Firma",
      cron: "Cron",
      tz: "Fuso orario",
      kind: "Tipo",
      filter: "Filtro",
      input: "Brief",
      completion: "Completamento",
      routes: "Percorsi di uscita",
      timeoutMs: "Timeout (ms)",
      retries: "Tentativi",
      skillId: "Skill",
      expr: "Espressione",
      on: "Percorso del valore",
      cases: "Casi",
      bin: "Comando",
      url: "URL",
      method: "Metodo",
      headers: "Header",
      allowPrivateNetwork: "Rete privata (amministratori)",
      args: "Argomenti",
      cwd: "Cartella di lavoro",
      env: "Segreti (nomi)",
      mode: "Modalità",
      n: "N",
      question: "Domanda",
      options: "Opzioni",
      type: "Tipo",
      title: "Titolo",
      body: "Corpo",
      scope: "Ambito",
      query: "Query",
      text: "Testo",
      agent: "Agente",
      project: "Progetto",
      role: "Ruolo",
      ms: "Ritardo (ms)",
      template: "Template",
      name: "Nome",
      default: "Predefinito",
      description: "Descrizione"
    },
    settingsKeys: {
      maxParallel: "Nodi paralleli massimi",
      onError: "In caso di errore",
      overlap: "Sovrapposizione",
      timeoutMs: "Timeout dell’esecuzione (ms)",
      maxCostUsd: "Costo massimo (USD)"
    },
    node: {
      trigger_manual: {
        label: "Avvio manuale",
        desc: "Pulsante Esegui, CLI o API."
      },
      trigger_schedule: {
        label: "Pianificazione",
        desc: "Una pianificazione nativa: espressione cron, con fuso orario."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Una route webhook nativa, firmata, con un corpo JSON come input."
      },
      trigger_event: {
        label: "Evento",
        desc: "Un trigger di eventi nativo: missione completata, attività conclusa, TO DO…"
      },
      agent: {
        label: "Agente",
        desc: "Una missione su un agente esistente o inline."
      },
      skill: {
        label: "Skill",
        desc: "Un agente che applica una skill all’input."
      },
      condition: {
        label: "Condizione",
        desc: "vero / falso su un’espressione."
      },
      switch: {
        label: "Switch",
        desc: "Una porta per ogni caso corrispondente."
      },
      script: {
        label: "Script",
        desc: "Un comando limitato; lo stdout diventa output."
      },
      http: {
        label: "Richiesta HTTP",
        desc: "Una singola chiamata limitata a un servizio web; la risposta diventa output."
      },
      parallel: {
        label: "Parallelo",
        desc: "Diramazione su ogni connessione in uscita."
      },
      join: {
        label: "Unione",
        desc: "Convergenza: tutti, uno qualsiasi o n rami."
      },
      human: {
        label: "Umano",
        desc: "Fai una domanda e attendi la risposta."
      },
      notify: {
        label: "Notifica",
        desc: "Un report o un avviso nel centro notifiche."
      },
      memory_read: {
        label: "Leggi memoria",
        desc: "Cerca tra le regole di memoria."
      },
      memory_write: {
        label: "Scrivi memoria",
        desc: "Registra un apprendimento o una regola."
      },
      wait: {
        label: "Attesa",
        desc: "Pausa per un ritardo, sicura al riavvio."
      },
      output: {
        label: "Output",
        desc: "Termina l’esecuzione con un output da template."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Esegue una pipeline Kanban e ne attende il risultato."
      }
    },
    noMission: "Nessuna missione aperta.",
    pipelineBlock: {
      pipeline: "Pipeline Kanban",
      pickProject: "Scegli prima il progetto: l’elenco mostra poi quali pipeline possono essere eseguite lì.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (non trovata)",
      missingHint: "Questa pipeline non esiste più, o non puoi usarla: scegline un’altra.",
      noPipeline: "Nessuna pipeline",
      open: "Apri questa pipeline",
      new: "Nuova pipeline…",
      titleHint: "Il titolo dell’attività radice sulla bacheca. Legge l’esecuzione come l’input di un agente.",
      base: "Branch di partenza",
      baseHint: "Facoltativo: il branch da cui parte la catena, come con timon task create --base.",
      explain: "Il blocco avvia la pipeline sulla bacheca e ne attende la fine. I suoi passaggi, i loro agenti e le loro impostazioni vengono dalla pipeline e dal progetto."
    },
    pipelineRun: {
      state: {
        running: "La pipeline è in esecuzione sulla bacheca.",
        done: "La pipeline è arrivata alla fine.",
        failed: "La pipeline si è fermata.",
        cancelled: "Esecuzione annullata."
      },
      reason: {
        pipeline_unknown: "La pipeline non esiste, o il proprietario del workflow non può usarla.",
        project_unknown: "Il progetto non esiste.",
        pipeline_unavailable: "La pipeline non può essere eseguita in questo progetto.",
        not_permitted: "Il proprietario del workflow non può avviare questa pipeline.",
        no_agent: "Nessun agente del progetto può eseguire il primo passaggio.",
        task_refused: "La bacheca ha rifiutato l’attività radice.",
        root_deleted: "L’attività radice è stata eliminata.",
        root_blocked: "L’attività radice è bloccata.",
        step_blocked: "Un’attività della catena è bloccata.",
        chain_stopped: "La catena è terminata prima dell’ultimo passaggio."
      },
      cancelledHint: "Annullare l’esecuzione non ha fermato la pipeline: continua sulla bacheca, fermala lì.",
      cancelKeepsChain: "Le pipeline avviate da questa esecuzione continuano sulla bacheca.",
      merged: "Unita come {sha}",
      openTask: "Apri l’attività radice sulla bacheca"
    },
    builder: {
      variableName: "nome",
      onError: {
        fail: "interrompi",
        continue: "continua"
      },
      overlap: {
        skip: "salta",
        queue: "metti in coda",
        parallel: "in parallelo"
      },
      tokens: "{n} tok",
      undo: "Annulla (⌘Z)",
      redo: "Ripeti (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nuova conversazione"
  },
  browserPanel: {
    native: {
      profile: "Profilo del browser"
    }
  },
  common: {
    cancel: "Annulla",
    close: "Chiudi",
    loading: "Caricamento…",
    save: "Salva"
  },
  nav: {
    workflows: "Workflow"
  },
  traceCard: {
    title: "Traccia della missione",
    description: "La traccia passo per passo della missione aperta nella chat: i suoi turni e le chiamate agli strumenti."
  },
  runsCard: {
    title: "Esecuzioni dei workflow",
    description: "Le ultime esecuzioni dei tuoi workflow e come è finita ciascuna."
  }
};

// locales/ja.json
var ja_default = {
  workflows: {
    agent: "パイロットエージェント",
    agentHint: "既存のエージェントです。キャンバスのチャットで応答し、実行のたびに起こされます。",
    agentRequired: "このワークフローを操縦するエージェントを選んでください。",
    noAgent: "エージェント未割り当て",
    agentSaveError: "エージェントを変更できませんでした。",
    runNeedsAgent: "実行する前に、設定でパイロットエージェントを割り当ててください。",
    runNeedsPublish: "バージョンを実行するにはワークフローを公開してください。",
    issuesTitle: "ワークフローはまだ実行できません。",
    issuesHint: "下のノードを修正してから、もう一度公開または実行してください。",
    triggerNativeHint: "このノードはネイティブトリガーです。ログ、レート制限、フィルターは「トリガー」ページにあります。",
    regenerateSecret: "署名シークレットを再生成",
    secretShownOnce: "署名シークレット (一度だけ表示): 送信元に渡してください。",
    secretError: "シークレットを再生成できませんでした。",
    title: "ワークフロー",
    description: "自律的なエージェントフローを構築、実行、検査します。",
    new: "新しいワークフロー",
    createTitle: "新しいワークフロー",
    create: "作成",
    name: "名前",
    slug: "ワークフローのスラッグ",
    slugHint: "小文字の英字、数字、ドット、ハイフン、アンダースコア。",
    creating: "作成中…",
    createError: "ワークフローを作成できませんでした。",
    notFound: "このワークフローは存在しません。",
    backToList: "ワークフロー一覧に戻る",
    emptyTitle: "ワークフローはまだありません",
    emptyHint: "ワークフローは、トリガー、エージェント、条件からなるグラフです。描いて公開すれば、実行ごとに各エージェントが何をしたかが表示されます。",
    neverRun: "未実行",
    runCount: "実行 {n} 回",
    draftOnly: "下書き",
    enabled: "有効",
    disabled: "無効",
    add: "追加",
    nodeCount: "ノード {n} 個",
    label: "ラベル",
    deleteNode: "ノードを削除",
    identityRef: "既存のエージェント",
    identityInline: "インラインのアイデンティティ",
    agentRef: "エージェント",
    agentRefHint: "config.json とシステムプロンプトは実行時に読み込まれ、下の設定がそれらを上書きします。",
    inline: "インラインのアイデンティティ",
    instructions: "指示",
    instructionsHint: "公開時に作成される一時エージェントのシステムプロンプト。",
    model: "モデル",
    modelInheritRef: "参照先エージェントのモデル",
    modelInheritPilot: "ワークフローを実行するミッションのモデル",
    reasoning: "推論",
    permissionMode: "権限モード",
    inherit: "継承",
    skills: "スキル",
    mcpServers: "MCP サーバー",
    allowedTools: "ツール",
    allowedToolsHint: "ツール名またはパターンをカンマ区切りで指定します。エージェント自身のリストと統合されます。",
    noCatalogue: "カタログにはまだ何もありません。",
    filter: "絞り込み…",
    execution: "実行",
    inputHint: "エージェントに送る指示。テンプレート: '{{input.x}}'、'{{vars.x}}'、'{{nodes.<id>.output}}'。",
    routesHint: 'エージェントが ```json timon:output ブロック (\'{ "route": "…" }\') で選べる追加の出力ポート。',
    headersHint: "ボールトのシークレットは '{{secrets.NAME}}' としてヘッダーの値に入れます。URL や本文には決して入れません。",
    allowPrivateNetworkHint: "このマシン、ローカルネットワーク、Tailscale へのリクエストを許可します。有効にできるのは管理者のワークフローだけです。",
    completionHint: "turn: 最初のターン結果でノードが終了します。explicit: エージェントが `timon workflow node done` を呼び出します。",
    triggerState: "トリガー",
    triggerNotArmed: "公開時に作成されます。ネイティブトリガーを得るにはワークフローを公開してください。",
    webhookHint: "このネイティブルートに JSON 本文を POST し、そのシークレットで署名します (既定は Standard Webhooks)。",
    copied: "コピーしました",
    nextRun: "次回の実行",
    lastRun: "前回の実行",
    nativeStartedBy: "次のネイティブトリガーで開始されます:",
    nativeNone: "このノードを開始するネイティブトリガーはありません。トリガーに「ワークフローを実行」アクションを追加してください:",
    nativeOpen: "トリガーを開く",
    nativeDisabled: "オフ",
    connections: "接続",
    noConnections: "まだ接続されていません。ポートから別のノードへドラッグしてください。",
    incoming: "受信",
    outgoing: "送信",
    removeEdge: "接続を削除",
    ports: "ポート",
    edge: "接続",
    condition: "条件",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "任意。パス、リテラル、== != < <= > >= contains matches exists、and / or / not。",
    loopEdge: "ループエッジ",
    loopHint: "このエッジを通るたびに、接続先とその後のノードが再実行されます (最大反復回数まで、上限 100)。",
    maxIterations: "最大反復回数",
    invalidJson: "無効な JSON です。",
    tidy: "整列",
    variables: "変数",
    variablesHint: "すべてのテンプレートと条件で '{{vars.name}}' として使えます。",
    noVariables: "変数はまだありません。",
    addVariable: "変数を追加",
    settings: "設定",
    settingsHint: "onError: fail は最初に失敗したノードで実行を停止し、continue は他のブランチを最後まで実行します。overlap: 実行がまだ有効なときにトリガーがどうするか。",
    runs: "実行",
    noRuns: "実行はまだありません。",
    runVersion: "v{n} を実行",
    neverPublished: "未公開",
    runDraft: "下書きを実行",
    publish: "公開",
    published: "v{n} を公開しました",
    publishError: "ワークフローを公開できませんでした。",
    runError: "実行を開始できませんでした。",
    deleteWorkflow: "ワークフローを削除",
    deleteConfirm: "「{name}」と、そのすべてのバージョンと実行を削除しますか？この操作は元に戻せません。",
    deleteError: "ワークフローを削除できませんでした。",
    save: {
      dirty: "未保存",
      saving: "保存中…",
      saved: "保存済み",
      error: "保存に失敗しました"
    },
    trace: "トレース",
    openTrace: "トレースを開く",
    openRun: "実行を開く",
    wholeRun: "実行全体",
    spansTruncated: "{total} 個のスパンのうち最新の {shown} 個を表示しています。ミッションを選ぶと、そのすべてのスパンを閲覧できます。",
    runSpansTruncated: "この実行の {total} 個のスパンのうち {shown} 個を表示しています: ワークフローのステップと、その他の最新のもの。",
    tracePruned: "このトレースの古いスパン {count} 個が保持期間により削除されました。ミッションを選んでタイムラインを再構築してください。",
    noSpans: "記録されたスパンはありません。",
    traceWaiting: "最初のスパンを待っています…",
    run: "実行",
    draft: "下書き",
    runNotFound: "この実行は存在しません。",
    backToBuilder: "ビルダーに戻る",
    cancelRun: "実行をキャンセル",
    cancelConfirm: "キャンセルを確認",
    cancelError: "実行をキャンセルできませんでした。",
    openInBuilder: "ビルダーで開く",
    noAgentNode: "このワークフローにはエージェントノードがありません。",
    traceNotFound: "このトレースは存在しません。",
    backToMissions: "ミッション",
    allMissions: "すべてのミッション",
    tasks: "タスク",
    messages: "メッセージ",
    mode: {
      graph: "グラフ",
      agent: "エージェント"
    },
    status: {
      ok: "完了",
      running: "実行中",
      waiting: "待機中",
      error: "失敗",
      cancelled: "キャンセル済み",
      skipped: "スキップ",
      idle: "アイドル"
    },
    human: {
      title: "あなたの対応待ち",
      stale: "この質問はもう回答を待っていません。"
    },
    kpi: {
      missions: "ミッション",
      tools: "ツール",
      errors: "エラー",
      duration: "所要時間",
      tokens: "トークン",
      cost: "コスト"
    },
    facets: {
      agent: "エージェント",
      instructions: "指示",
      noInstructions: "指示はまだありません。",
      refInstructions: "@{agent} のシステムプロンプト (system-prompt.md)。",
      schedule: "スケジュール",
      noSchedule: "スケジュールトリガーはありません。",
      triggers: "トリガー",
      noTriggers: "接続されたトリガーはありません。",
      channels: "チャネル",
      channelWorkflow: "ワークフローエンジンが開始",
      channelChat: "実行後にチャットで再開可能",
      setIdentity: "アイデンティティを設定",
      memory: "メモリ",
      noMemory: "近くにメモリノードはありません。",
      memoryScope: "メモリのスコープ",
      tools: "ツール",
      inherited: "エージェントの設定から継承。",
      subagents: "サブエージェント",
      noSubagents: "サブエージェントはありません。",
      observed: "実行中に観測",
      skills: "スキル",
      noSkills: "スキルはありません。"
    },
    buildWithAi: "AI で構築",
    resizeChat: "ワークフローチャットのサイズを変更",
    chatAgentError: "ワークフローエージェントを読み込めませんでした。",
    retryChatAgent: "再試行",
    architectError: "アーキテクトに接続できませんでした。",
    proposal: "提案",
    accept: "承認",
    reject: "却下",
    noDiff: "提案された変更はありません。",
    nodesAdded: "追加",
    nodesRemoved: "削除",
    nodesModified: "変更",
    widget: {
      title: "ワークフローの実行",
      all: "すべてのワークフロー",
      empty: "実行はまだありません。"
    },
    palette: {
      search: "ノードを検索…",
      hint: "キャンバスにドラッグするか、クリックして選択範囲の隣に追加します。",
      noMatch: "一致するノードはありません。"
    },
    cat: {
      trigger: "トリガー",
      agent: "エージェント",
      logic: "ロジック",
      action: "アクション",
      human: "人間",
      memory: "メモリ",
      end: "出力"
    },
    cron: {
      hourly: "毎時",
      daily: "毎日 9:00",
      night: "毎晩 2:00",
      weekly: "月曜 9:00",
      monthly: "毎月 1 日"
    },
    summary: {
      manual: "実行ボタン、CLI、API",
      noCron: "スケジュール未設定",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "イベント種別なし",
      explicit: "明示的な完了",
      noSkill: "スキル未設定",
      noExpr: "式なし",
      cases: "ケース {n} 個",
      noBin: "コマンドなし",
      noUrl: "URL なし",
      parallel: "すべての出力エッジに分岐",
      noQuestion: "質問なし",
      noDelay: "遅延なし",
      noTemplate: "テンプレートなし"
    },
    fields: {
      slug: "ルート",
      auth: "署名",
      cron: "Cron",
      tz: "タイムゾーン",
      kind: "種別",
      filter: "フィルター",
      input: "指示",
      completion: "完了条件",
      routes: "出力ルート",
      timeoutMs: "タイムアウト (ms)",
      retries: "再試行",
      skillId: "スキル",
      expr: "式",
      on: "値のパス",
      cases: "ケース",
      bin: "コマンド",
      url: "URL",
      method: "メソッド",
      headers: "ヘッダー",
      allowPrivateNetwork: "プライベートネットワーク (管理者)",
      args: "引数",
      cwd: "作業ディレクトリ",
      env: "シークレット (名前)",
      mode: "モード",
      n: "N",
      question: "質問",
      options: "選択肢",
      type: "種類",
      title: "タイトル",
      body: "本文",
      scope: "スコープ",
      query: "クエリ",
      text: "テキスト",
      agent: "エージェント",
      project: "プロジェクト",
      role: "ロール",
      ms: "遅延 (ms)",
      template: "テンプレート",
      name: "名前",
      default: "既定値",
      description: "説明"
    },
    settingsKeys: {
      maxParallel: "最大並列ノード数",
      onError: "エラー時",
      overlap: "重複時",
      timeoutMs: "実行のタイムアウト (ms)",
      maxCostUsd: "最大コスト (USD)"
    },
    node: {
      trigger_manual: {
        label: "手動開始",
        desc: "実行ボタン、CLI、API。"
      },
      trigger_schedule: {
        label: "スケジュール",
        desc: "ネイティブのスケジュール: タイムゾーン付きの cron 式。"
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "署名付きのネイティブ Webhook ルート。JSON 本文が入力になります。"
      },
      trigger_event: {
        label: "イベント",
        desc: "ネイティブのイベントトリガー: ミッション完了、タスク完了、TO DO…"
      },
      agent: {
        label: "エージェント",
        desc: "既存またはインラインのエージェントによるミッション。"
      },
      skill: {
        label: "スキル",
        desc: "入力に 1 つのスキルを適用するエージェント。"
      },
      condition: {
        label: "条件",
        desc: "式に対する true / false。"
      },
      switch: {
        label: "スイッチ",
        desc: "一致したケースごとに 1 つのポート。"
      },
      script: {
        label: "スクリプト",
        desc: "制限付きのコマンド。stdout が出力になります。"
      },
      http: {
        label: "HTTP リクエスト",
        desc: "Web サービスへの制限付きの 1 回の呼び出し。レスポンスが出力になります。"
      },
      parallel: {
        label: "並列",
        desc: "すべての出力エッジに分岐します。"
      },
      join: {
        label: "合流",
        desc: "合流: all、any、または n 個のブランチ。"
      },
      human: {
        label: "人間",
        desc: "質問して回答を待ちます。"
      },
      notify: {
        label: "通知",
        desc: "通知センターへのレポートまたはアラート。"
      },
      memory_read: {
        label: "メモリを読む",
        desc: "メモリのルールを検索します。"
      },
      memory_write: {
        label: "メモリに書く",
        desc: "学びやルールを記録します。"
      },
      wait: {
        label: "待機",
        desc: "一定時間停止します。再起動しても安全です。"
      },
      output: {
        label: "出力",
        desc: "テンプレート化した出力で実行を終了します。"
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Kanbanパイプラインを実行し、結果を待ちます。"
      }
    },
    noMission: "開いているミッションはありません。",
    pipelineBlock: {
      pipeline: "Kanbanパイプライン",
      pickProject: "先にプロジェクトを選んでください。そこで実行できるパイプラインが一覧に表示されます。",
      optionUnavailable: "{name} — {reason}",
      missing: "{id}(見つかりません)",
      missingHint: "このパイプラインはもう存在しないか、使用できません。別のものを選んでください。",
      noPipeline: "パイプラインなし",
      open: "このパイプラインを開く",
      new: "新しいパイプライン…",
      titleHint: "ボード上のルートタスクのタイトル。エージェントの入力と同じように、実行の値を読み取ります。",
      base: "ベースブランチ",
      baseHint: "任意: チェーンの開始元となるブランチ。timon task create --baseと同じです。",
      explain: "このブロックは、ボードでパイプラインを開始し、終了を待ちます。手順、担当エージェント、設定は、パイプラインとプロジェクトのものが使われます。"
    },
    pipelineRun: {
      state: {
        running: "パイプラインはボードで実行中です。",
        done: "パイプラインが最後まで完了しました。",
        failed: "パイプラインが停止しました。",
        cancelled: "実行をキャンセルしました。"
      },
      reason: {
        pipeline_unknown: "パイプラインが存在しないか、ワークフローの所有者が使用できません。",
        project_unknown: "プロジェクトが存在しません。",
        pipeline_unavailable: "このプロジェクトではパイプラインを実行できません。",
        not_permitted: "ワークフローの所有者には、このパイプラインを開始する権限がありません。",
        no_agent: "最初の手順を実行できるエージェントがプロジェクトにいません。",
        task_refused: "ボードがルートタスクを拒否しました。",
        root_deleted: "ルートタスクが削除されました。",
        root_blocked: "ルートタスクがブロックされています。",
        step_blocked: "チェーン内のタスクがブロックされています。",
        chain_stopped: "チェーンが最後の手順の前に終了しました。"
      },
      cancelledHint: "実行をキャンセルしてもパイプラインは停止していません。ボードで動き続けているので、ボードで停止してください。",
      cancelKeepsChain: "この実行が開始したパイプラインは、ボードで動き続けます。",
      merged: "{sha}としてマージ済み",
      openTask: "ボードでルートタスクを開く"
    },
    builder: {
      variableName: "名前",
      onError: {
        fail: "失敗にする",
        continue: "続行"
      },
      overlap: {
        skip: "スキップ",
        queue: "キューに追加",
        parallel: "並列実行"
      },
      tokens: "{n} tok",
      undo: "元に戻す(⌘Z)",
      redo: "やり直す(⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "新しい会話"
  },
  browserPanel: {
    native: {
      profile: "ブラウザープロファイル"
    }
  },
  common: {
    cancel: "キャンセル",
    close: "閉じる",
    loading: "読み込み中…",
    save: "保存"
  },
  nav: {
    workflows: "ワークフロー"
  },
  traceCard: {
    title: "ミッションのトレース",
    description: "チャットで開いているミッションの詳細なトレース: ターンとツール呼び出し。"
  },
  runsCard: {
    title: "ワークフローの実行",
    description: "ワークフローの最新の実行と、それぞれの結果。"
  }
};

// locales/ko.json
var ko_default = {
  workflows: {
    agent: "파일럿 에이전트",
    agentHint: "기존 에이전트입니다. 캔버스 채팅에서 답하며 실행될 때마다 깨어납니다.",
    agentRequired: "이 워크플로를 조종할 에이전트를 선택하세요.",
    noAgent: "할당된 에이전트 없음",
    agentSaveError: "에이전트를 변경할 수 없습니다.",
    runNeedsAgent: "실행하기 전에 설정에서 파일럿 에이전트를 할당하세요.",
    runNeedsPublish: "버전을 실행하려면 워크플로를 게시하세요.",
    issuesTitle: "워크플로를 아직 실행할 수 없습니다.",
    issuesHint: "아래 노드를 수정한 뒤 다시 게시하거나 실행하세요.",
    triggerNativeHint: "이 노드는 기본 트리거입니다. 로그, 속도 제한, 필터는 트리거 페이지에 있습니다.",
    regenerateSecret: "서명 시크릿 재생성",
    secretShownOnce: "서명 시크릿 (한 번만 표시됨): 발신자에게 전달하세요.",
    secretError: "시크릿을 재생성할 수 없습니다.",
    title: "워크플로",
    description: "자율 에이전트 흐름을 만들고, 실행하고, 검사합니다.",
    new: "새 워크플로",
    createTitle: "새 워크플로",
    create: "만들기",
    name: "이름",
    slug: "워크플로 슬러그",
    slugHint: "소문자, 숫자, 점, 하이픈, 밑줄.",
    creating: "만드는 중…",
    createError: "워크플로를 만들 수 없습니다.",
    notFound: "이 워크플로는 존재하지 않습니다.",
    backToList: "워크플로 목록으로 돌아가기",
    emptyTitle: "아직 워크플로가 없습니다",
    emptyHint: "워크플로는 트리거, 에이전트, 조건으로 이루어진 그래프입니다. 그리고 게시하면 실행할 때마다 각 에이전트가 한 일이 표시됩니다.",
    neverRun: "실행된 적 없음",
    runCount: "실행 {n}회",
    draftOnly: "초안",
    enabled: "사용",
    disabled: "사용 안 함",
    add: "추가",
    nodeCount: "노드 {n}개",
    label: "레이블",
    deleteNode: "노드 삭제",
    identityRef: "기존 에이전트",
    identityInline: "인라인 정체성",
    agentRef: "에이전트",
    agentRefHint: "config.json과 시스템 프롬프트는 실행 시 읽히며, 아래 설정이 이를 덮어씁니다.",
    inline: "인라인 정체성",
    instructions: "지침",
    instructionsHint: "게시할 때 생성되는 임시 에이전트의 시스템 프롬프트입니다.",
    model: "모델",
    modelInheritRef: "참조된 에이전트의 모델",
    modelInheritPilot: "워크플로를 실행하는 미션의 모델",
    reasoning: "추론",
    permissionMode: "권한 모드",
    inherit: "상속",
    skills: "스킬",
    mcpServers: "MCP 서버",
    allowedTools: "도구",
    allowedToolsHint: "쉼표로 구분한 도구 이름 또는 패턴으로, 에이전트 자체 목록과 합쳐집니다.",
    noCatalogue: "아직 카탈로그에 아무것도 없습니다.",
    filter: "필터…",
    execution: "실행",
    inputHint: "에이전트에 보내는 지시입니다. 템플릿: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: '에이전트가 ```json timon:output 블록(\'{ "route": "…" }\')으로 고를 수 있는 추가 출력 포트입니다.',
    headersHint: "볼트 시크릿은 헤더 값에 '{{secrets.NAME}}'(으)로 넣으며, URL이나 본문에는 절대 넣지 않습니다.",
    allowPrivateNetworkHint: "요청이 이 컴퓨터, 로컬 네트워크 또는 Tailscale에 닿을 수 있게 합니다. 관리자의 워크플로만 켤 수 있습니다.",
    completionHint: "turn: 첫 턴 결과에서 노드가 끝납니다. explicit: 에이전트가 `timon workflow node done`을 호출합니다.",
    triggerState: "트리거",
    triggerNotArmed: "게시할 때 만들어집니다. 기본 트리거를 받으려면 워크플로를 게시하세요.",
    webhookHint: "이 기본 경로로 JSON 본문을 POST하고 해당 시크릿으로 서명하세요 (기본값은 Standard Webhooks).",
    copied: "복사됨",
    nextRun: "다음 실행",
    lastRun: "마지막 실행",
    nativeStartedBy: "다음 기본 트리거로 시작됨:",
    nativeNone: '이 노드를 시작하는 기본 트리거가 없습니다. 트리거에 "워크플로 실행" 동작을 추가하세요:',
    nativeOpen: "트리거 열기",
    nativeDisabled: "꺼짐",
    connections: "연결",
    noConnections: "아직 연결되지 않았습니다. 포트에서 다른 노드로 드래그하세요.",
    incoming: "들어오는 연결",
    outgoing: "나가는 연결",
    removeEdge: "연결 제거",
    ports: "포트",
    edge: "연결",
    condition: "조건",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "선택 사항. 경로, 리터럴, == != < <= > >= contains matches exists, and / or / not.",
    loopEdge: "반복 간선",
    loopHint: "이 간선을 지날 때마다 대상과 그 뒤의 노드가 최대 반복 횟수(최대 100)까지 다시 실행됩니다.",
    maxIterations: "최대 반복 횟수",
    invalidJson: "잘못된 JSON입니다.",
    tidy: "정리",
    variables: "변수",
    variablesHint: "모든 템플릿과 조건에서 '{{vars.name}}'(으)로 사용할 수 있습니다.",
    noVariables: "아직 변수가 없습니다.",
    addVariable: "변수 추가",
    settings: "설정",
    settingsHint: "onError: fail은 처음 실패한 노드에서 실행을 멈추고, continue는 다른 분기를 끝까지 실행합니다. overlap: 실행이 아직 진행 중일 때 트리거가 하는 동작입니다.",
    runs: "실행",
    noRuns: "아직 실행이 없습니다.",
    runVersion: "v{n} 실행",
    neverPublished: "게시되지 않음",
    runDraft: "초안 실행",
    publish: "게시",
    published: "v{n} 게시됨",
    publishError: "워크플로를 게시할 수 없습니다.",
    runError: "실행을 시작할 수 없습니다.",
    deleteWorkflow: "워크플로 삭제",
    deleteConfirm: "“{name}”과(와) 모든 버전 및 실행을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.",
    deleteError: "워크플로를 삭제할 수 없습니다.",
    save: {
      dirty: "저장 안 됨",
      saving: "저장 중…",
      saved: "저장됨",
      error: "저장 실패"
    },
    trace: "추적",
    openTrace: "추적 열기",
    openRun: "실행 열기",
    wholeRun: "실행 전체",
    spansTruncated: "스팬 {total}개 중 최신 {shown}개를 표시합니다. 미션을 선택하면 모든 스팬을 볼 수 있습니다.",
    runSpansTruncated: "이 실행의 스팬 {total}개 중 {shown}개를 표시합니다: 워크플로 단계와 그 밖의 최신 스팬입니다.",
    tracePruned: "이 추적의 이전 스팬 {count}개가 보존 정책에 따라 삭제되었습니다. 미션을 선택해 타임라인을 다시 만드세요.",
    noSpans: "기록된 스팬이 없습니다.",
    traceWaiting: "첫 스팬을 기다리는 중…",
    run: "실행",
    draft: "초안",
    runNotFound: "이 실행은 존재하지 않습니다.",
    backToBuilder: "빌더로 돌아가기",
    cancelRun: "실행 취소",
    cancelConfirm: "취소 확인",
    cancelError: "실행을 취소할 수 없습니다.",
    openInBuilder: "빌더에서 열기",
    noAgentNode: "이 워크플로에는 에이전트 노드가 없습니다.",
    traceNotFound: "이 추적은 존재하지 않습니다.",
    backToMissions: "미션",
    allMissions: "모든 미션",
    tasks: "작업",
    messages: "메시지",
    mode: {
      graph: "그래프",
      agent: "에이전트"
    },
    status: {
      ok: "완료됨",
      running: "실행 중",
      waiting: "대기 중",
      error: "실패",
      cancelled: "취소됨",
      skipped: "건너뜀",
      idle: "유휴"
    },
    human: {
      title: "내 응답 대기 중",
      stale: "이 질문은 더 이상 응답을 기다리지 않습니다."
    },
    kpi: {
      missions: "미션",
      tools: "도구",
      errors: "오류",
      duration: "소요 시간",
      tokens: "토큰",
      cost: "비용"
    },
    facets: {
      agent: "에이전트",
      instructions: "지침",
      noInstructions: "아직 지침이 없습니다.",
      refInstructions: "@{agent}의 시스템 프롬프트 (system-prompt.md).",
      schedule: "일정",
      noSchedule: "일정 트리거가 없습니다.",
      triggers: "트리거",
      noTriggers: "연결된 트리거가 없습니다.",
      channels: "채널",
      channelWorkflow: "워크플로 엔진이 시작함",
      channelChat: "실행 후 채팅에서 재개 가능",
      setIdentity: "정체성 설정",
      memory: "메모리",
      noMemory: "근처에 메모리 노드가 없습니다.",
      memoryScope: "메모리 범위",
      tools: "도구",
      inherited: "에이전트 설정에서 상속됨.",
      subagents: "하위 에이전트",
      noSubagents: "하위 에이전트가 없습니다.",
      observed: "실행 중 관찰됨",
      skills: "스킬",
      noSkills: "스킬이 없습니다."
    },
    buildWithAi: "AI로 만들기",
    resizeChat: "워크플로 채팅 크기 조정",
    chatAgentError: "워크플로 에이전트를 불러올 수 없습니다.",
    retryChatAgent: "다시 시도",
    architectError: "아키텍트에 연결할 수 없습니다.",
    proposal: "제안",
    accept: "수락",
    reject: "거부",
    noDiff: "제안된 변경이 없습니다.",
    nodesAdded: "추가됨",
    nodesRemoved: "제거됨",
    nodesModified: "수정됨",
    widget: {
      title: "워크플로 실행",
      all: "모든 워크플로",
      empty: "아직 실행이 없습니다."
    },
    palette: {
      search: "노드 검색…",
      hint: "캔버스로 드래그하거나 클릭해 선택 항목 옆에 추가하세요.",
      noMatch: "일치하는 노드가 없습니다."
    },
    cat: {
      trigger: "트리거",
      agent: "에이전트",
      logic: "논리",
      action: "동작",
      human: "사람",
      memory: "메모리",
      end: "출력"
    },
    cron: {
      hourly: "매시간",
      daily: "매일 오전 9시",
      night: "매일 밤 2시",
      weekly: "월요일 오전 9시",
      monthly: "매월 1일"
    },
    summary: {
      manual: "실행 버튼, CLI 또는 API",
      noCron: "일정이 설정되지 않음",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "이벤트 종류 없음",
      explicit: "명시적 완료",
      noSkill: "스킬이 설정되지 않음",
      noExpr: "식 없음",
      cases: "케이스 {n}개",
      noBin: "명령 없음",
      noUrl: "URL 없음",
      parallel: "모든 나가는 간선으로 분기",
      noQuestion: "질문 없음",
      noDelay: "지연 없음",
      noTemplate: "템플릿 없음"
    },
    fields: {
      slug: "경로",
      auth: "서명",
      cron: "Cron",
      tz: "시간대",
      kind: "종류",
      filter: "필터",
      input: "지시",
      completion: "완료 방식",
      routes: "출력 경로",
      timeoutMs: "제한 시간 (ms)",
      retries: "재시도",
      skillId: "스킬",
      expr: "식",
      on: "값 경로",
      cases: "케이스",
      bin: "명령",
      url: "URL",
      method: "메서드",
      headers: "헤더",
      allowPrivateNetwork: "사설 네트워크 (관리자)",
      args: "인수",
      cwd: "작업 디렉터리",
      env: "시크릿 (이름)",
      mode: "모드",
      n: "N",
      question: "질문",
      options: "선택지",
      type: "유형",
      title: "제목",
      body: "본문",
      scope: "범위",
      query: "쿼리",
      text: "텍스트",
      agent: "에이전트",
      project: "프로젝트",
      role: "역할",
      ms: "지연 (ms)",
      template: "템플릿",
      name: "이름",
      default: "기본값",
      description: "설명"
    },
    settingsKeys: {
      maxParallel: "최대 병렬 노드 수",
      onError: "오류 시",
      overlap: "겹침 시",
      timeoutMs: "실행 제한 시간 (ms)",
      maxCostUsd: "최대 비용 (USD)"
    },
    node: {
      trigger_manual: {
        label: "수동 시작",
        desc: "실행 버튼, CLI 또는 API."
      },
      trigger_schedule: {
        label: "일정",
        desc: "기본 일정: 시간대가 있는 cron 식."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "서명된 기본 webhook 경로로, JSON 본문이 입력이 됩니다."
      },
      trigger_event: {
        label: "이벤트",
        desc: "기본 이벤트 트리거: 미션 완료, 작업 완료, TO DO…"
      },
      agent: {
        label: "에이전트",
        desc: "기존 에이전트 또는 인라인 에이전트의 미션."
      },
      skill: {
        label: "스킬",
        desc: "입력에 스킬 하나를 적용하는 에이전트."
      },
      condition: {
        label: "조건",
        desc: "식에 대한 true / false."
      },
      switch: {
        label: "스위치",
        desc: "일치한 케이스마다 포트 하나."
      },
      script: {
        label: "스크립트",
        desc: "제한된 명령으로, stdout이 출력이 됩니다."
      },
      http: {
        label: "HTTP 요청",
        desc: "웹 서비스에 대한 제한된 호출 한 번으로, 응답이 출력이 됩니다."
      },
      parallel: {
        label: "병렬",
        desc: "모든 나가는 간선으로 분기합니다."
      },
      join: {
        label: "합류",
        desc: "합류: all, any 또는 n개 분기."
      },
      human: {
        label: "사람",
        desc: "질문하고 답을 기다립니다."
      },
      notify: {
        label: "알림",
        desc: "알림 센터의 보고 또는 경고."
      },
      memory_read: {
        label: "메모리 읽기",
        desc: "메모리 규칙을 검색합니다."
      },
      memory_write: {
        label: "메모리 쓰기",
        desc: "학습 내용이나 규칙을 기록합니다."
      },
      wait: {
        label: "대기",
        desc: "지정한 시간 동안 멈춥니다. 다시 시작해도 안전합니다."
      },
      output: {
        label: "출력",
        desc: "템플릿 출력으로 실행을 끝냅니다."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Kanban 파이프라인을 실행하고 결과를 기다립니다."
      }
    },
    noMission: "열린 미션이 없습니다.",
    pipelineBlock: {
      pipeline: "Kanban 파이프라인",
      pickProject: "먼저 프로젝트를 선택하세요. 그곳에서 실행할 수 있는 파이프라인이 목록에 표시됩니다.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id}(찾을 수 없음)",
      missingHint: "이 파이프라인은 더 이상 없거나 사용할 수 없습니다. 다른 것을 선택하세요.",
      noPipeline: "파이프라인 없음",
      open: "이 파이프라인 열기",
      new: "새 파이프라인…",
      titleHint: "보드에 표시되는 루트 작업의 제목입니다. 에이전트의 입력처럼 실행 값을 읽습니다.",
      base: "기준 브랜치",
      baseHint: "선택 사항: 체인이 시작되는 브랜치로, timon task create --base와 같습니다.",
      explain: "이 블록은 보드에서 파이프라인을 시작하고 끝날 때까지 기다립니다. 단계, 담당 에이전트, 설정은 파이프라인과 프로젝트에서 가져옵니다."
    },
    pipelineRun: {
      state: {
        running: "파이프라인이 보드에서 실행 중입니다.",
        done: "파이프라인이 끝까지 완료되었습니다.",
        failed: "파이프라인이 중지되었습니다.",
        cancelled: "실행이 취소되었습니다."
      },
      reason: {
        pipeline_unknown: "파이프라인이 없거나 워크플로 소유자가 사용할 수 없습니다.",
        project_unknown: "프로젝트가 없습니다.",
        pipeline_unavailable: "이 프로젝트에서는 파이프라인을 실행할 수 없습니다.",
        not_permitted: "워크플로 소유자에게 이 파이프라인을 시작할 권한이 없습니다.",
        no_agent: "첫 단계를 실행할 수 있는 에이전트가 프로젝트에 없습니다.",
        task_refused: "보드가 루트 작업을 거부했습니다.",
        root_deleted: "루트 작업이 삭제되었습니다.",
        root_blocked: "루트 작업이 차단되었습니다.",
        step_blocked: "체인의 작업이 차단되었습니다.",
        chain_stopped: "체인이 마지막 단계 전에 끝났습니다."
      },
      cancelledHint: "실행을 취소해도 파이프라인은 중지되지 않았습니다. 보드에서 계속 실행 중이니 그곳에서 중지하세요.",
      cancelKeepsChain: "이 실행이 시작한 파이프라인은 보드에서 계속 실행됩니다.",
      merged: "{sha}(으)로 병합됨",
      openTask: "보드에서 루트 작업 열기"
    },
    builder: {
      variableName: "이름",
      onError: {
        fail: "실패 처리",
        continue: "계속"
      },
      overlap: {
        skip: "건너뛰기",
        queue: "대기열에 추가",
        parallel: "병렬 실행"
      },
      tokens: "{n} tok",
      undo: "실행 취소(⌘Z)",
      redo: "다시 실행(⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "새 대화"
  },
  browserPanel: {
    native: {
      profile: "브라우저 프로필"
    }
  },
  common: {
    cancel: "취소",
    close: "닫기",
    loading: "불러오는 중…",
    save: "저장"
  },
  nav: {
    workflows: "워크플로"
  },
  traceCard: {
    title: "미션 추적",
    description: "채팅에 열린 미션의 단계별 추적: 턴과 도구 호출."
  },
  runsCard: {
    title: "워크플로 실행",
    description: "워크플로의 최근 실행과 각각의 결과."
  }
};

// locales/nl.json
var nl_default = {
  workflows: {
    agent: "Sturende agent",
    agentHint: "Een bestaande agent: hij antwoordt in de chat van het canvas en wordt bij elke run gewekt.",
    agentRequired: "Kies de agent die deze workflow stuurt.",
    noAgent: "Geen agent toegewezen",
    agentSaveError: "De agent kon niet worden gewijzigd.",
    runNeedsAgent: "Wijs in Instellingen een sturende agent toe voordat je de workflow uitvoert.",
    runNeedsPublish: "Publiceer de workflow om een versie uit te voeren.",
    issuesTitle: "De workflow kan nog niet draaien.",
    issuesHint: "Herstel de nodes hieronder en publiceer of start opnieuw.",
    triggerNativeHint: "Deze node is een native trigger: zijn logboek, limiet en filter staan op de pagina Triggers.",
    regenerateSecret: "Ondertekeningsgeheim opnieuw genereren",
    secretShownOnce: "Ondertekeningsgeheim, eenmalig getoond: geef het aan de afzender.",
    secretError: "Het geheim kon niet opnieuw worden gegenereerd.",
    title: "Workflows",
    description: "Autonome agentflows bouwen, uitvoeren en inspecteren.",
    new: "Nieuwe workflow",
    createTitle: "Nieuwe workflow",
    create: "Aanmaken",
    name: "Naam",
    slug: "Slug van de workflow",
    slugHint: "Kleine letters, cijfers, punten, streepjes en underscores.",
    creating: "Aanmaken…",
    createError: "De workflow kon niet worden aangemaakt.",
    notFound: "Deze workflow bestaat niet.",
    backToList: "Terug naar de workflows",
    emptyTitle: "Nog geen workflow",
    emptyHint: "Een workflow is een graaf van triggers, agents en voorwaarden. Teken er een, publiceer hem, en elke run toont wat elke agent heeft gedaan.",
    neverRun: "Nooit uitgevoerd",
    runCount: "{n, plural, one {# run} other {# runs}}",
    draftOnly: "Concept",
    enabled: "Ingeschakeld",
    disabled: "Uitgeschakeld",
    add: "Toevoegen",
    nodeCount: "{n, plural, one {# node} other {# nodes}}",
    label: "Label",
    deleteNode: "Node verwijderen",
    identityRef: "Bestaande agent",
    identityInline: "Ingebedde identiteit",
    agentRef: "Agent",
    agentRefHint: "Zijn config.json en systeemprompt worden bij het uitvoeren gelezen; de instellingen hieronder overschrijven ze.",
    inline: "Ingebedde identiteit",
    instructions: "Instructies",
    instructionsHint: "Systeemprompt van de tijdelijke agent die bij het publiceren wordt aangemaakt.",
    model: "Model",
    modelInheritRef: "Het model van de verwezen agent",
    modelInheritPilot: "Het model van de missie die de workflow uitvoert",
    reasoning: "Redeneren",
    permissionMode: "Toestemmingsmodus",
    inherit: "Overnemen",
    skills: "Skills",
    mcpServers: "MCP-servers",
    allowedTools: "Tools",
    allowedToolsHint: "Toolnamen of patronen gescheiden door komma's, samengevoegd met de eigen lijst van de agent.",
    noCatalogue: "Nog niets in de catalogus.",
    filter: "Filteren…",
    execution: "Uitvoering",
    inputHint: "Briefing voor de agent. Sjablonen: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Extra uitvoerpoorten die de agent kan kiezen met een ```json timon:output-blok (\'{ "route": "…" }\').',
    headersHint: "Een geheim uit de kluis hoort als '{{secrets.NAME}}' in een headerwaarde, nooit in de URL of de body.",
    allowPrivateNetworkHint: "Laat het verzoek deze machine, het lokale netwerk of Tailscale bereiken. Alleen de workflow van een beheerder mag dit inschakelen.",
    completionHint: "turn: de node eindigt bij het eerste beurtresultaat. explicit: de agent roept `timon workflow node done` aan.",
    triggerState: "Trigger",
    triggerNotArmed: "Wordt bij het publiceren aangemaakt. Publiceer de workflow om zijn native trigger te krijgen.",
    webhookHint: "Stuur met POST een JSON-body naar deze native route, ondertekend met zijn geheim (standaard Standard Webhooks).",
    copied: "Gekopieerd",
    nextRun: "Volgende run",
    lastRun: "Laatste run",
    nativeStartedBy: "Gestart door deze native triggers:",
    nativeNone: "Geen native trigger start deze node. Voeg de actie ‘Een workflow uitvoeren’ toe aan een trigger:",
    nativeOpen: "Triggers openen",
    nativeDisabled: "uit",
    connections: "Verbindingen",
    noConnections: "Nog niet verbonden. Sleep van een poort naar een andere node.",
    incoming: "Inkomend",
    outgoing: "Uitgaand",
    removeEdge: "Verbinding verwijderen",
    ports: "Poorten",
    edge: "Verbinding",
    condition: "Voorwaarde",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Optioneel. Paden, literals, == != < <= > >= contains matches exists, and / or / not.",
    loopEdge: "Lusverbinding",
    loopHint: "Elke keer dat deze verbinding wordt gevolgd, draaien het doel en de nodes erna opnieuw, tot het maximum aantal iteraties (hooguit 100).",
    maxIterations: "Max. iteraties",
    invalidJson: "Ongeldige JSON.",
    tidy: "Ordenen",
    variables: "Variabelen",
    variablesHint: "Beschikbaar als '{{vars.name}}' in elk sjabloon en elke voorwaarde.",
    noVariables: "Nog geen variabele.",
    addVariable: "Variabele toevoegen",
    settings: "Instellingen",
    settingsHint: "onError: fail stopt de run bij de eerste mislukte node; continue laat de andere takken afronden. overlap: wat een trigger doet terwijl een run nog actief is.",
    runs: "Runs",
    noRuns: "Nog geen run.",
    runVersion: "v{n} uitvoeren",
    neverPublished: "Niet gepubliceerd",
    runDraft: "Concept uitvoeren",
    publish: "Publiceren",
    published: "v{n} gepubliceerd",
    publishError: "De workflow kon niet worden gepubliceerd.",
    runError: "De run kon niet worden gestart.",
    deleteWorkflow: "Workflow verwijderen",
    deleteConfirm: "‘{name}’ met alle versies en runs verwijderen? Dit kan niet ongedaan worden gemaakt.",
    deleteError: "De workflow kon niet worden verwijderd.",
    save: {
      dirty: "Niet opgeslagen",
      saving: "Opslaan…",
      saved: "Opgeslagen",
      error: "Opslaan mislukt"
    },
    trace: "Trace",
    openTrace: "Trace openen",
    openRun: "Run openen",
    wholeRun: "Hele run",
    spansTruncated: "De laatste {shown} van {total} spans worden getoond. Kies een missie om al haar spans te bekijken.",
    runSpansTruncated: "{shown} van de {total} spans van deze run worden getoond: de workflowstappen en de recentste andere.",
    tracePruned: "{count, plural, one {# oudere span van deze trace is} other {# oudere spans van deze trace zijn}} door de bewaartermijn verwijderd. Kies een missie om haar tijdlijn opnieuw op te bouwen.",
    noSpans: "Geen span vastgelegd.",
    traceWaiting: "Wachten op de eerste span…",
    run: "Run",
    draft: "concept",
    runNotFound: "Deze run bestaat niet.",
    backToBuilder: "Terug naar de editor",
    cancelRun: "Run annuleren",
    cancelConfirm: "Annuleren bevestigen",
    cancelError: "De run kon niet worden geannuleerd.",
    openInBuilder: "In de editor openen",
    noAgentNode: "Deze workflow heeft geen agentnode.",
    traceNotFound: "Deze trace bestaat niet.",
    backToMissions: "Missies",
    allMissions: "Alle missies",
    tasks: "Taken",
    messages: "Berichten",
    mode: {
      graph: "Graaf",
      agent: "Agent"
    },
    status: {
      ok: "Voltooid",
      running: "Bezig",
      waiting: "Wacht",
      error: "Mislukt",
      cancelled: "Geannuleerd",
      skipped: "Overgeslagen",
      idle: "Inactief"
    },
    human: {
      title: "Wacht op jou",
      stale: "Deze vraag wacht niet meer."
    },
    kpi: {
      missions: "Missies",
      tools: "Tools",
      errors: "Fouten",
      duration: "Duur",
      tokens: "Tokens",
      cost: "Kosten"
    },
    facets: {
      agent: "Agent",
      instructions: "Instructies",
      noInstructions: "Nog geen instructies.",
      refInstructions: "Systeemprompt van @{agent} (system-prompt.md).",
      schedule: "Planning",
      noSchedule: "Geen planningstrigger.",
      triggers: "Triggers",
      noTriggers: "Geen trigger verbonden.",
      channels: "Kanalen",
      channelWorkflow: "Gestart door de workflow-engine",
      channelChat: "Na de run voort te zetten in de chat",
      setIdentity: "Identiteit instellen",
      memory: "Geheugen",
      noMemory: "Geen geheugennode in de buurt.",
      memoryScope: "Geheugenbereik",
      tools: "Tools",
      inherited: "Overgenomen uit de agentconfiguratie.",
      subagents: "Subagents",
      noSubagents: "Geen subagent.",
      observed: "waargenomen in de run",
      skills: "Skills",
      noSkills: "Geen skill."
    },
    buildWithAi: "Bouwen met AI",
    resizeChat: "Grootte van de workflowchat wijzigen",
    chatAgentError: "De workflowagent kon niet worden geladen.",
    retryChatAgent: "Opnieuw proberen",
    architectError: "De architect is niet bereikbaar.",
    proposal: "Voorstel",
    accept: "Accepteren",
    reject: "Afwijzen",
    noDiff: "Geen wijziging voorgesteld.",
    nodesAdded: "Toegevoegd",
    nodesRemoved: "Verwijderd",
    nodesModified: "Gewijzigd",
    widget: {
      title: "Workflowruns",
      all: "Alle workflows",
      empty: "Nog geen run."
    },
    palette: {
      search: "Nodes zoeken…",
      hint: "Sleep naar het canvas, of klik om naast de selectie toe te voegen.",
      noMatch: "Geen node gevonden."
    },
    cat: {
      trigger: "Triggers",
      agent: "Agents",
      logic: "Logica",
      action: "Acties",
      human: "Mens",
      memory: "Geheugen",
      end: "Uitvoer"
    },
    cron: {
      hourly: "Elk uur",
      daily: "Dagelijks 9 uur",
      night: "'s Nachts 2 uur",
      weekly: "Maandag 9 uur",
      monthly: "1e van de maand"
    },
    summary: {
      manual: "Startknop, CLI of API",
      noCron: "Geen planning ingesteld",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Geen gebeurtenistype",
      explicit: "expliciete afronding",
      noSkill: "Geen skill ingesteld",
      noExpr: "Geen expressie",
      cases: "{n, plural, one {# geval} other {# gevallen}}",
      noBin: "Geen opdracht",
      noUrl: "Geen URL",
      parallel: "Verdeling over elke uitgaande verbinding",
      noQuestion: "Geen vraag",
      noDelay: "Geen vertraging",
      noTemplate: "Geen sjabloon"
    },
    fields: {
      slug: "Route",
      auth: "Handtekening",
      cron: "Cron",
      tz: "Tijdzone",
      kind: "Soort",
      filter: "Filter",
      input: "Briefing",
      completion: "Afronding",
      routes: "Uitvoerroutes",
      timeoutMs: "Time-out (ms)",
      retries: "Nieuwe pogingen",
      skillId: "Skill",
      expr: "Expressie",
      on: "Waardepad",
      cases: "Gevallen",
      bin: "Opdracht",
      url: "URL",
      method: "Methode",
      headers: "Headers",
      allowPrivateNetwork: "Privénetwerk (beheerders)",
      args: "Argumenten",
      cwd: "Werkmap",
      env: "Geheimen (namen)",
      mode: "Modus",
      n: "N",
      question: "Vraag",
      options: "Opties",
      type: "Type",
      title: "Titel",
      body: "Inhoud",
      scope: "Bereik",
      query: "Zoekopdracht",
      text: "Tekst",
      agent: "Agent",
      project: "Project",
      role: "Rol",
      ms: "Vertraging (ms)",
      template: "Sjabloon",
      name: "Naam",
      default: "Standaard",
      description: "Beschrijving"
    },
    settingsKeys: {
      maxParallel: "Max. parallelle nodes",
      onError: "Bij fout",
      overlap: "Overlap",
      timeoutMs: "Time-out van de run (ms)",
      maxCostUsd: "Max. kosten (USD)"
    },
    node: {
      trigger_manual: {
        label: "Handmatige start",
        desc: "Startknop, CLI of API."
      },
      trigger_schedule: {
        label: "Planning",
        desc: "Een native planning: cron-expressie, met tijdzone."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Een native, ondertekende webhookroute met een JSON-body als invoer."
      },
      trigger_event: {
        label: "Gebeurtenis",
        desc: "Een native gebeurtenistrigger: missie voltooid, taak klaar, TO DO…"
      },
      agent: {
        label: "Agent",
        desc: "Een missie op een bestaande of ingebedde agent."
      },
      skill: {
        label: "Skill",
        desc: "Een agent die één skill op de invoer toepast."
      },
      condition: {
        label: "Voorwaarde",
        desc: "true / false op een expressie."
      },
      switch: {
        label: "Switch",
        desc: "Eén poort per passend geval."
      },
      script: {
        label: "Script",
        desc: "Een begrensde opdracht; stdout wordt de uitvoer."
      },
      http: {
        label: "HTTP-verzoek",
        desc: "Eén begrensde aanroep van een webdienst; het antwoord wordt de uitvoer."
      },
      parallel: {
        label: "Parallel",
        desc: "Verdeling over elke uitgaande verbinding."
      },
      join: {
        label: "Samenvoegen",
        desc: "Samenvoeging: alle, een willekeurige of n takken."
      },
      human: {
        label: "Mens",
        desc: "Een vraag stellen en op het antwoord wachten."
      },
      notify: {
        label: "Melden",
        desc: "Een rapport of waarschuwing in het meldingencentrum."
      },
      memory_read: {
        label: "Geheugen lezen",
        desc: "De geheugenregels doorzoeken."
      },
      memory_write: {
        label: "Geheugen schrijven",
        desc: "Een inzicht of regel vastleggen."
      },
      wait: {
        label: "Wachten",
        desc: "Pauze voor een vertraging, bestand tegen herstarts."
      },
      output: {
        label: "Uitvoer",
        desc: "De run beëindigen met een uitvoer uit een sjabloon."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Voert een Kanban-pijplijn uit en wacht op het resultaat."
      }
    },
    noMission: "Geen missie geopend.",
    pipelineBlock: {
      pipeline: "Kanban-pijplijn",
      pickProject: "Kies eerst het project: de lijst toont dan welke pijplijnen daar kunnen draaien.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (niet gevonden)",
      missingHint: "Deze pijplijn bestaat niet meer of je kunt hem niet gebruiken: kies een andere.",
      noPipeline: "Geen pijplijn",
      open: "Deze pijplijn openen",
      new: "Nieuwe pijplijn…",
      titleHint: "De titel van de hoofdtaak op het bord. Leest de uitvoering zoals de invoer van een agent.",
      base: "Basisbranch",
      baseHint: "Optioneel: de branch waar de keten begint, zoals met timon task create --base.",
      explain: "Het blok start de pijplijn op het bord en wacht op het einde. De stappen, hun agents en hun instellingen komen uit de pijplijn en het project."
    },
    pipelineRun: {
      state: {
        running: "De pijplijn draait op het bord.",
        done: "De pijplijn is voltooid.",
        failed: "De pijplijn is gestopt.",
        cancelled: "Uitvoering geannuleerd."
      },
      reason: {
        pipeline_unknown: "De pijplijn bestaat niet, of de eigenaar van de workflow kan hem niet gebruiken.",
        project_unknown: "Het project bestaat niet.",
        pipeline_unavailable: "De pijplijn kan niet in dit project draaien.",
        not_permitted: "De eigenaar van de workflow mag deze pijplijn niet starten.",
        no_agent: "Geen agent van het project kan de eerste stap uitvoeren.",
        task_refused: "Het bord heeft de hoofdtaak geweigerd.",
        root_deleted: "De hoofdtaak is verwijderd.",
        root_blocked: "De hoofdtaak is geblokkeerd.",
        step_blocked: "Een taak van de keten is geblokkeerd.",
        chain_stopped: "De keten eindigde vóór de laatste stap."
      },
      cancelledHint: "Het annuleren van de uitvoering heeft de pijplijn niet gestopt: hij draait door op het bord, stop hem daar.",
      cancelKeepsChain: "De pijplijnen die deze uitvoering heeft gestart, draaien door op het bord.",
      merged: "Samengevoegd als {sha}",
      openTask: "Hoofdtaak op het bord openen"
    },
    builder: {
      variableName: "naam",
      onError: {
        fail: "mislukken",
        continue: "doorgaan"
      },
      overlap: {
        skip: "overslaan",
        queue: "in de wachtrij",
        parallel: "parallel"
      },
      tokens: "{n} tok",
      undo: "Ongedaan maken (⌘Z)",
      redo: "Opnieuw (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nieuw gesprek"
  },
  browserPanel: {
    native: {
      profile: "Browserprofiel"
    }
  },
  common: {
    cancel: "Annuleren",
    close: "Sluiten",
    loading: "Laden…",
    save: "Opslaan"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Missietrace",
    description: "De stapsgewijze trace van de missie die in de chat open is: haar beurten en toolaanroepen."
  },
  runsCard: {
    title: "Workflowruns",
    description: "De laatste runs van je workflows en hoe elk is geëindigd."
  }
};

// locales/pl.json
var pl_default = {
  workflows: {
    agent: "Agent pilotujący",
    agentHint: "Istniejący agent: odpowiada w czacie płótna i jest wybudzany przy każdym uruchomieniu.",
    agentRequired: "Wybierz agenta, który pilotuje ten przepływ.",
    noAgent: "Nie przypisano agenta",
    agentSaveError: "Nie udało się zmienić agenta.",
    runNeedsAgent: "Przed uruchomieniem przypisz agenta pilotującego w Ustawieniach.",
    runNeedsPublish: "Opublikuj przepływ, aby uruchomić wersję.",
    issuesTitle: "Przepływu nie można jeszcze uruchomić.",
    issuesHint: "Popraw poniższe węzły, a następnie ponownie opublikuj lub uruchom.",
    triggerNativeHint: "Ten węzeł to natywny wyzwalacz: jego dziennik, limit częstotliwości i filtr są na stronie Wyzwalacze.",
    regenerateSecret: "Wygeneruj ponownie sekret podpisu",
    secretShownOnce: "Sekret podpisu, pokazany jednorazowo: przekaż go nadawcy.",
    secretError: "Nie udało się wygenerować ponownie sekretu.",
    title: "Przepływy",
    description: "Twórz, uruchamiaj i analizuj autonomiczne przepływy agentów.",
    new: "Nowy przepływ",
    createTitle: "Nowy przepływ",
    create: "Utwórz",
    name: "Nazwa",
    slug: "Slug przepływu",
    slugHint: "Małe litery, cyfry, kropki, myślniki i podkreślenia.",
    creating: "Tworzenie…",
    createError: "Nie udało się utworzyć przepływu.",
    notFound: "Ten przepływ nie istnieje.",
    backToList: "Wróć do przepływów",
    emptyTitle: "Brak przepływów",
    emptyHint: "Przepływ to graf wyzwalaczy, agentów i warunków. Narysuj go, opublikuj, a każde uruchomienie pokaże, co zrobił każdy agent.",
    neverRun: "Nigdy nie uruchomiono",
    runCount: "{n} {n, plural, one {uruchomienie} few {uruchomienia} many {uruchomień} other {uruchomienia}}",
    draftOnly: "Szkic",
    enabled: "Włączony",
    disabled: "Wyłączony",
    add: "Dodaj",
    nodeCount: "{n} {n, plural, one {węzeł} few {węzły} many {węzłów} other {węzła}}",
    label: "Etykieta",
    deleteNode: "Usuń węzeł",
    identityRef: "Istniejący agent",
    identityInline: "Tożsamość wbudowana",
    agentRef: "Agent",
    agentRefHint: "Jego config.json i prompt systemowy są wczytywane w chwili uruchomienia; poniższe ustawienia je nadpisują.",
    inline: "Tożsamość wbudowana",
    instructions: "Instrukcje",
    instructionsHint: "Prompt systemowy efemerycznego agenta tworzonego przy publikacji.",
    model: "Model",
    modelInheritRef: "Model wskazanego agenta",
    modelInheritPilot: "Model misji, która uruchamia przepływ",
    reasoning: "Rozumowanie",
    permissionMode: "Tryb uprawnień",
    inherit: "Dziedzicz",
    skills: "Umiejętności",
    mcpServers: "Serwery MCP",
    allowedTools: "Narzędzia",
    allowedToolsHint: "Nazwy narzędzi lub wzorce oddzielone przecinkami, łączone z własną listą agenta.",
    noCatalogue: "Katalog jest jeszcze pusty.",
    filter: "Filtruj…",
    execution: "Wykonanie",
    inputHint: "Instrukcja wysyłana do agenta. Szablony: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Dodatkowe porty wyjściowe, które agent może wybrać blokiem ```json timon:output (\'{ "route": "…" }\').',
    headersHint: "Sekret z sejfu wstawia się w wartość nagłówka jako '{{secrets.NAME}}', nigdy w URL ani w treść.",
    allowPrivateNetworkHint: "Pozwala żądaniu dotrzeć do tej maszyny, sieci lokalnej lub Tailscale. Włączyć to może tylko przepływ administratora.",
    completionHint: "turn: węzeł kończy się na pierwszym wyniku tury. explicit: agent wywołuje `timon workflow node done`.",
    triggerState: "Wyzwalacz",
    triggerNotArmed: "Tworzony przy publikacji. Opublikuj przepływ, aby otrzymać jego natywny wyzwalacz.",
    webhookHint: "Wyślij POST z treścią JSON na tę natywną trasę, podpisaną jej sekretem (domyślnie Standard Webhooks).",
    copied: "Skopiowano",
    nextRun: "Następne uruchomienie",
    lastRun: "Ostatnie uruchomienie",
    nativeStartedBy: "Uruchamiany przez te natywne wyzwalacze:",
    nativeNone: "Żaden natywny wyzwalacz nie uruchamia tego węzła. Dodaj akcję „Uruchom przepływ” do wyzwalacza:",
    nativeOpen: "otwórz Wyzwalacze",
    nativeDisabled: "wył.",
    connections: "Połączenia",
    noConnections: "Jeszcze niepołączony. Przeciągnij z portu do innego węzła.",
    incoming: "Przychodzące",
    outgoing: "Wychodzące",
    removeEdge: "Usuń połączenie",
    ports: "Porty",
    edge: "Połączenie",
    condition: "Warunek",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Opcjonalny. Ścieżki, literały, == != < <= > >= contains matches exists oraz and / or / not.",
    loopEdge: "Krawędź pętli",
    loopHint: "Za każdym razem, gdy ta krawędź zostanie wybrana, jej cel i następujące po nim węzły uruchamiają się ponownie, do maksymalnej liczby iteracji (najwyżej 100).",
    maxIterations: "Maks. iteracji",
    invalidJson: "Nieprawidłowy JSON.",
    tidy: "Uporządkuj",
    variables: "Zmienne",
    variablesHint: "Dostępne jako '{{vars.name}}' w każdym szablonie i warunku.",
    noVariables: "Brak zmiennych.",
    addVariable: "Dodaj zmienną",
    settings: "Ustawienia",
    settingsHint: "onError: fail zatrzymuje uruchomienie na pierwszym nieudanym węźle; continue pozwala dokończyć pozostałe gałęzie. overlap: co robi wyzwalacz, gdy uruchomienie jeszcze trwa.",
    runs: "Uruchomienia",
    noRuns: "Brak uruchomień.",
    runVersion: "Uruchom v{n}",
    neverPublished: "Nieopublikowany",
    runDraft: "Uruchom szkic",
    publish: "Opublikuj",
    published: "Opublikowano v{n}",
    publishError: "Nie udało się opublikować przepływu.",
    runError: "Nie udało się rozpocząć uruchomienia.",
    deleteWorkflow: "Usuń przepływ",
    deleteConfirm: "Usunąć „{name}” wraz ze wszystkimi wersjami i uruchomieniami? Tego nie można cofnąć.",
    deleteError: "Nie udało się usunąć przepływu.",
    save: {
      dirty: "Niezapisane",
      saving: "Zapisywanie…",
      saved: "Zapisano",
      error: "Zapis nie powiódł się"
    },
    trace: "Ślad",
    openTrace: "Otwórz ślad",
    openRun: "Otwórz uruchomienie",
    wholeRun: "Całe uruchomienie",
    spansTruncated: "Pokazano najnowsze odcinki: {shown} z {total}. Wybierz misję, aby przeglądać wszystkie jej odcinki.",
    runSpansTruncated: "Pokazano {shown} z {total} odcinków tego uruchomienia: kroki przepływu i najnowsze pozostałe.",
    tracePruned: "Retencja usunęła starsze odcinki tego śladu: {count}. Wybierz misję, aby odbudować jej oś czasu.",
    noSpans: "Nie zarejestrowano żadnego odcinka.",
    traceWaiting: "Oczekiwanie na pierwszy odcinek…",
    run: "Uruchomienie",
    draft: "szkic",
    runNotFound: "To uruchomienie nie istnieje.",
    backToBuilder: "Wróć do edytora",
    cancelRun: "Anuluj uruchomienie",
    cancelConfirm: "Potwierdź anulowanie",
    cancelError: "Nie udało się anulować uruchomienia.",
    openInBuilder: "Otwórz w edytorze",
    noAgentNode: "Ten przepływ nie ma węzła agenta.",
    traceNotFound: "Ten ślad nie istnieje.",
    backToMissions: "Misje",
    allMissions: "Wszystkie misje",
    tasks: "Zadania",
    messages: "Wiadomości",
    mode: {
      graph: "Graf",
      agent: "Agent"
    },
    status: {
      ok: "Zakończony",
      running: "W toku",
      waiting: "Oczekuje",
      error: "Błąd",
      cancelled: "Anulowany",
      skipped: "Pominięty",
      idle: "Bezczynny"
    },
    human: {
      title: "Czeka na ciebie",
      stale: "To pytanie już nie czeka."
    },
    kpi: {
      missions: "Misje",
      tools: "Narzędzia",
      errors: "Błędy",
      duration: "Czas trwania",
      tokens: "Tokeny",
      cost: "Koszt"
    },
    facets: {
      agent: "Agent",
      instructions: "Instrukcje",
      noInstructions: "Brak instrukcji.",
      refInstructions: "Prompt systemowy @{agent} (system-prompt.md).",
      schedule: "Harmonogram",
      noSchedule: "Brak wyzwalacza harmonogramu.",
      triggers: "Wyzwalacze",
      noTriggers: "Brak połączonego wyzwalacza.",
      channels: "Kanały",
      channelWorkflow: "Uruchamiany przez silnik przepływów",
      channelChat: "Do wznowienia w czacie po uruchomieniu",
      setIdentity: "Ustaw tożsamość",
      memory: "Pamięć",
      noMemory: "Brak węzła pamięci w pobliżu.",
      memoryScope: "Zakres pamięci",
      tools: "Narzędzia",
      inherited: "Dziedziczone z konfiguracji agenta.",
      subagents: "Podagenci",
      noSubagents: "Brak podagentów.",
      observed: "zaobserwowane w uruchomieniu",
      skills: "Umiejętności",
      noSkills: "Brak umiejętności."
    },
    buildWithAi: "Zbuduj z AI",
    resizeChat: "Zmień rozmiar czatu przepływu",
    chatAgentError: "Nie udało się wczytać agenta przepływu.",
    retryChatAgent: "Ponów",
    architectError: "Nie udało się połączyć z architektem.",
    proposal: "Propozycja",
    accept: "Akceptuj",
    reject: "Odrzuć",
    noDiff: "Nie zaproponowano zmian.",
    nodesAdded: "Dodane",
    nodesRemoved: "Usunięte",
    nodesModified: "Zmienione",
    widget: {
      title: "Uruchomienia przepływów",
      all: "Wszystkie przepływy",
      empty: "Brak uruchomień."
    },
    palette: {
      search: "Szukaj węzłów…",
      hint: "Przeciągnij na płótno lub kliknij, aby dodać obok zaznaczenia.",
      noMatch: "Żaden węzeł nie pasuje."
    },
    cat: {
      trigger: "Wyzwalacze",
      agent: "Agenci",
      logic: "Logika",
      action: "Akcje",
      human: "Człowiek",
      memory: "Pamięć",
      end: "Wyjście"
    },
    cron: {
      hourly: "Co godzinę",
      daily: "Codziennie 9:00",
      night: "Co noc 2:00",
      weekly: "Poniedziałek 9:00",
      monthly: "1. dzień miesiąca"
    },
    summary: {
      manual: "Przycisk Uruchom, CLI lub API",
      noCron: "Nie ustawiono harmonogramu",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Brak rodzaju zdarzenia",
      explicit: "zakończenie jawne",
      noSkill: "Nie ustawiono umiejętności",
      noExpr: "Brak wyrażenia",
      cases: "{n} {n, plural, one {przypadek} few {przypadki} many {przypadków} other {przypadku}}",
      noBin: "Brak polecenia",
      noUrl: "Brak URL",
      parallel: "Rozgałęzienie na każdą wychodzącą krawędź",
      noQuestion: "Brak pytania",
      noDelay: "Brak opóźnienia",
      noTemplate: "Brak szablonu"
    },
    fields: {
      slug: "Trasa",
      auth: "Podpis",
      cron: "Cron",
      tz: "Strefa czasowa",
      kind: "Rodzaj",
      filter: "Filtr",
      input: "Instrukcja",
      completion: "Zakończenie",
      routes: "Trasy wyjściowe",
      timeoutMs: "Limit czasu (ms)",
      retries: "Ponowienia",
      skillId: "Umiejętność",
      expr: "Wyrażenie",
      on: "Ścieżka wartości",
      cases: "Przypadki",
      bin: "Polecenie",
      url: "URL",
      method: "Metoda",
      headers: "Nagłówki",
      allowPrivateNetwork: "Sieć prywatna (administratorzy)",
      args: "Argumenty",
      cwd: "Katalog roboczy",
      env: "Sekrety (nazwy)",
      mode: "Tryb",
      n: "N",
      question: "Pytanie",
      options: "Opcje",
      type: "Typ",
      title: "Tytuł",
      body: "Treść",
      scope: "Zakres",
      query: "Zapytanie",
      text: "Tekst",
      agent: "Agent",
      project: "Projekt",
      role: "Rola",
      ms: "Opóźnienie (ms)",
      template: "Szablon",
      name: "Nazwa",
      default: "Domyślnie",
      description: "Opis"
    },
    settingsKeys: {
      maxParallel: "Maks. równoległych węzłów",
      onError: "W razie błędu",
      overlap: "Nakładanie",
      timeoutMs: "Limit czasu uruchomienia (ms)",
      maxCostUsd: "Maks. koszt (USD)"
    },
    node: {
      trigger_manual: {
        label: "Start ręczny",
        desc: "Przycisk Uruchom, CLI lub API."
      },
      trigger_schedule: {
        label: "Harmonogram",
        desc: "Natywny harmonogram: wyrażenie cron ze strefą czasową."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Natywna, podpisana trasa webhooka z treścią JSON jako wejściem."
      },
      trigger_event: {
        label: "Zdarzenie",
        desc: "Natywny wyzwalacz zdarzenia: misja zakończona, zadanie wykonane, TO DO…"
      },
      agent: {
        label: "Agent",
        desc: "Misja na istniejącym lub wbudowanym agencie."
      },
      skill: {
        label: "Umiejętność",
        desc: "Agent stosujący jedną umiejętność do wejścia."
      },
      condition: {
        label: "Warunek",
        desc: "prawda / fałsz dla wyrażenia."
      },
      switch: {
        label: "Przełącznik",
        desc: "Jeden port na każdy dopasowany przypadek."
      },
      script: {
        label: "Skrypt",
        desc: "Ograniczone polecenie; stdout staje się wyjściem."
      },
      http: {
        label: "Żądanie HTTP",
        desc: "Jedno ograniczone wywołanie usługi sieciowej; odpowiedź staje się wyjściem."
      },
      parallel: {
        label: "Równolegle",
        desc: "Rozgałęzienie na każdą wychodzącą krawędź."
      },
      join: {
        label: "Złączenie",
        desc: "Scalenie: wszystkie, dowolna lub n gałęzi."
      },
      human: {
        label: "Człowiek",
        desc: "Zadaj pytanie i poczekaj na odpowiedź."
      },
      notify: {
        label: "Powiadom",
        desc: "Raport lub alert w centrum powiadomień."
      },
      memory_read: {
        label: "Odczyt pamięci",
        desc: "Przeszukaj reguły pamięci."
      },
      memory_write: {
        label: "Zapis pamięci",
        desc: "Zapisz wniosek lub regułę."
      },
      wait: {
        label: "Czekaj",
        desc: "Pauza na określony czas, odporna na restart."
      },
      output: {
        label: "Wyjście",
        desc: "Zakończ uruchomienie wyjściem z szablonu."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Uruchamia potok Kanban i czeka na jego wynik."
      }
    },
    noMission: "Brak otwartej misji.",
    pipelineBlock: {
      pipeline: "Potok Kanban",
      pickProject: "Najpierw wybierz projekt: lista pokaże wtedy, które potoki mogą w nim działać.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (nie znaleziono)",
      missingHint: "Ten potok już nie istnieje lub nie możesz go używać: wybierz inny.",
      noPipeline: "Brak potoku",
      open: "Otwórz ten potok",
      new: "Nowy potok…",
      titleHint: "Tytuł zadania głównego na tablicy. Odczytuje przebieg tak jak dane wejściowe agenta.",
      base: "Gałąź bazowa",
      baseHint: "Opcjonalnie: gałąź, od której zaczyna się łańcuch, jak w timon task create --base.",
      explain: "Blok uruchamia potok na tablicy i czeka na jego koniec. Kroki, ich agenci i ustawienia pochodzą z potoku i projektu."
    },
    pipelineRun: {
      state: {
        running: "Potok działa na tablicy.",
        done: "Potok dotarł do końca.",
        failed: "Potok się zatrzymał.",
        cancelled: "Przebieg anulowany."
      },
      reason: {
        pipeline_unknown: "Potok nie istnieje lub właściciel przepływu nie może go używać.",
        project_unknown: "Projekt nie istnieje.",
        pipeline_unavailable: "Potok nie może działać w tym projekcie.",
        not_permitted: "Właściciel przepływu nie może uruchomić tego potoku.",
        no_agent: "Żaden agent projektu nie może wykonać pierwszego kroku.",
        task_refused: "Tablica odrzuciła zadanie główne.",
        root_deleted: "Zadanie główne zostało usunięte.",
        root_blocked: "Zadanie główne jest zablokowane.",
        step_blocked: "Zadanie z łańcucha jest zablokowane.",
        chain_stopped: "Łańcuch zakończył się przed ostatnim krokiem."
      },
      cancelledHint: "Anulowanie przebiegu nie zatrzymało potoku: nadal działa na tablicy, zatrzymaj go tam.",
      cancelKeepsChain: "Potoki uruchomione przez ten przebieg nadal działają na tablicy.",
      merged: "Scalono jako {sha}",
      openTask: "Otwórz zadanie główne na tablicy"
    },
    builder: {
      variableName: "nazwa",
      onError: {
        fail: "zakończ błędem",
        continue: "kontynuuj"
      },
      overlap: {
        skip: "pomiń",
        queue: "dodaj do kolejki",
        parallel: "równolegle"
      },
      tokens: "{n} tok",
      undo: "Cofnij (⌘Z)",
      redo: "Ponów (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nowa rozmowa"
  },
  browserPanel: {
    native: {
      profile: "Profil przeglądarki"
    }
  },
  common: {
    cancel: "Anuluj",
    close: "Zamknij",
    loading: "Wczytywanie…",
    save: "Zapisz"
  },
  nav: {
    workflows: "Przepływy"
  },
  traceCard: {
    title: "Ślad misji",
    description: "Ślad krok po kroku misji otwartej w czacie: jej tury i wywołania narzędzi."
  },
  runsCard: {
    title: "Uruchomienia przepływów",
    description: "Najnowsze uruchomienia twoich przepływów i jak każde się zakończyło."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  workflows: {
    agent: "Agente piloto",
    agentHint: "Um agente existente: ele responde no chat do canvas e é acordado a cada execução.",
    agentRequired: "Escolha o agente que pilota este workflow.",
    noAgent: "Nenhum agente atribuído",
    agentSaveError: "Não foi possível alterar o agente.",
    runNeedsAgent: "Atribua um agente piloto em Configurações antes de executar.",
    runNeedsPublish: "Publique o workflow para executar uma versão.",
    issuesTitle: "O workflow ainda não pode ser executado.",
    issuesHint: "Corrija os nós abaixo e depois publique ou execute novamente.",
    triggerNativeHint: "Este nó é um gatilho nativo: seu histórico, limite de taxa e filtro ficam na página Gatilhos.",
    regenerateSecret: "Gerar novamente o segredo de assinatura",
    secretShownOnce: "Segredo de assinatura, exibido uma só vez: entregue-o a quem envia.",
    secretError: "Não foi possível gerar o segredo novamente.",
    title: "Workflows",
    description: "Crie, execute e inspecione fluxos autônomos de agentes.",
    new: "Novo workflow",
    createTitle: "Novo workflow",
    create: "Criar",
    name: "Nome",
    slug: "Slug do workflow",
    slugHint: "Letras minúsculas, dígitos, pontos, hifens e sublinhados.",
    creating: "Criando…",
    createError: "Não foi possível criar o workflow.",
    notFound: "Este workflow não existe.",
    backToList: "Voltar aos workflows",
    emptyTitle: "Nenhum workflow ainda",
    emptyHint: "Um workflow é um grafo de gatilhos, agentes e condições. Desenhe um, publique-o e cada execução mostra o que cada agente fez.",
    neverRun: "Nunca executado",
    runCount: "{n, plural, one {# execução} other {# execuções}}",
    draftOnly: "Rascunho",
    enabled: "Ativado",
    disabled: "Desativado",
    add: "Adicionar",
    nodeCount: "{n, plural, one {# nó} other {# nós}}",
    label: "Rótulo",
    deleteNode: "Excluir o nó",
    identityRef: "Agente existente",
    identityInline: "Identidade embutida",
    agentRef: "Agente",
    agentRefHint: "Seu config.json e seu prompt de sistema são lidos na hora da execução; as configurações abaixo os substituem.",
    inline: "Identidade embutida",
    instructions: "Instruções",
    instructionsHint: "Prompt de sistema do agente efêmero criado na publicação.",
    model: "Modelo",
    modelInheritRef: "O modelo do agente referenciado",
    modelInheritPilot: "O modelo da missão que executa o workflow",
    reasoning: "Raciocínio",
    permissionMode: "Modo de permissão",
    inherit: "Herdar",
    skills: "Skills",
    mcpServers: "Servidores MCP",
    allowedTools: "Ferramentas",
    allowedToolsHint: "Nomes ou padrões de ferramentas separados por vírgula, mesclados com a lista do próprio agente.",
    noCatalogue: "Nada no catálogo ainda.",
    filter: "Filtrar…",
    execution: "Execução",
    inputHint: "Briefing enviado ao agente. Modelos: '{{input.x}}', '{{vars.x}}', '{{nodes.<id>.output}}'.",
    routesHint: 'Portas de saída extras que o agente pode escolher com um bloco ```json timon:output (\'{ "route": "…" }\').',
    headersHint: "Um segredo do cofre vai no valor de um cabeçalho como '{{secrets.NAME}}', nunca na URL nem no corpo.",
    allowPrivateNetworkHint: "Permite que a requisição alcance esta máquina, a rede local ou o Tailscale. Somente o workflow de um administrador pode ativar isso.",
    completionHint: "turn: o nó termina no primeiro resultado de turno. explicit: o agente chama `timon workflow node done`.",
    triggerState: "Gatilho",
    triggerNotArmed: "Criado na publicação. Publique o workflow para obter seu gatilho nativo.",
    webhookHint: "Envie um POST com corpo JSON para esta rota nativa, assinado com o segredo dela (Standard Webhooks por padrão).",
    copied: "Copiado",
    nextRun: "Próxima execução",
    lastRun: "Última execução",
    nativeStartedBy: "Iniciado por estes gatilhos nativos:",
    nativeNone: "Nenhum gatilho nativo inicia este nó. Adicione a ação “Executar um workflow” a um gatilho:",
    nativeOpen: "abrir Gatilhos",
    nativeDisabled: "desativado",
    connections: "Conexões",
    noConnections: "Ainda não conectado. Arraste de uma porta até outro nó.",
    incoming: "Entrada",
    outgoing: "Saída",
    removeEdge: "Remover a conexão",
    ports: "Portas",
    edge: "Conexão",
    condition: "Condição",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "Opcional. Caminhos, literais, == != < <= > >= contains matches exists, e and / or / not.",
    loopEdge: "Conexão de laço",
    loopHint: "Cada vez que esta conexão é seguida, seu destino e os nós seguintes são executados de novo, até o máximo de iterações (100 no máximo).",
    maxIterations: "Máximo de iterações",
    invalidJson: "JSON inválido.",
    tidy: "Organizar",
    variables: "Variáveis",
    variablesHint: "Disponíveis como '{{vars.name}}' em todos os modelos e condições.",
    noVariables: "Nenhuma variável ainda.",
    addVariable: "Adicionar variável",
    settings: "Configurações",
    settingsHint: "onError: fail interrompe a execução no primeiro nó com falha; continue deixa as outras ramificações terminarem. overlap: o que um gatilho faz enquanto uma execução ainda está ativa.",
    runs: "Execuções",
    noRuns: "Nenhuma execução ainda.",
    runVersion: "Executar v{n}",
    neverPublished: "Não publicado",
    runDraft: "Executar o rascunho",
    publish: "Publicar",
    published: "v{n} publicada",
    publishError: "Não foi possível publicar o workflow.",
    runError: "Não foi possível iniciar a execução.",
    deleteWorkflow: "Excluir o workflow",
    deleteConfirm: "Excluir “{name}” e todas as suas versões e execuções? Isso não pode ser desfeito.",
    deleteError: "Não foi possível excluir o workflow.",
    save: {
      dirty: "Não salvo",
      saving: "Salvando…",
      saved: "Salvo",
      error: "Falha ao salvar"
    },
    trace: "Trace",
    openTrace: "Abrir o trace",
    openRun: "Abrir a execução",
    wholeRun: "Execução inteira",
    spansTruncated: "Exibindo os {shown} mais recentes de {total} spans. Selecione uma missão para ver todos os spans dela.",
    runSpansTruncated: "Exibindo {shown} dos {total} spans desta execução: seus passos de workflow e os outros mais recentes.",
    tracePruned: "{count, plural, one {# span mais antigo deste trace foi removido} other {# spans mais antigos deste trace foram removidos}} pela retenção. Selecione uma missão para reconstruir a linha do tempo dela.",
    noSpans: "Nenhum span registrado.",
    traceWaiting: "Aguardando o primeiro span…",
    run: "Execução",
    draft: "rascunho",
    runNotFound: "Esta execução não existe.",
    backToBuilder: "Voltar ao editor",
    cancelRun: "Cancelar a execução",
    cancelConfirm: "Confirmar o cancelamento",
    cancelError: "Não foi possível cancelar a execução.",
    openInBuilder: "Abrir no editor",
    noAgentNode: "Este workflow não tem nó de agente.",
    traceNotFound: "Este trace não existe.",
    backToMissions: "Missões",
    allMissions: "Todas as missões",
    tasks: "Tarefas",
    messages: "Mensagens",
    mode: {
      graph: "Grafo",
      agent: "Agente"
    },
    status: {
      ok: "Concluído",
      running: "Em execução",
      waiting: "Aguardando",
      error: "Falhou",
      cancelled: "Cancelado",
      skipped: "Ignorado",
      idle: "Ocioso"
    },
    human: {
      title: "Aguardando você",
      stale: "Esta pergunta não está mais aguardando."
    },
    kpi: {
      missions: "Missões",
      tools: "Ferramentas",
      errors: "Erros",
      duration: "Duração",
      tokens: "Tokens",
      cost: "Custo"
    },
    facets: {
      agent: "Agente",
      instructions: "Instruções",
      noInstructions: "Nenhuma instrução ainda.",
      refInstructions: "Prompt de sistema de @{agent} (system-prompt.md).",
      schedule: "Agendamento",
      noSchedule: "Nenhum gatilho de agendamento.",
      triggers: "Gatilhos",
      noTriggers: "Nenhum gatilho conectado.",
      channels: "Canais",
      channelWorkflow: "Iniciado pelo motor de workflows",
      channelChat: "Retomável no chat após a execução",
      setIdentity: "Definir a identidade",
      memory: "Memória",
      noMemory: "Nenhum nó de memória por perto.",
      memoryScope: "Escopo da memória",
      tools: "Ferramentas",
      inherited: "Herdado da configuração do agente.",
      subagents: "Subagentes",
      noSubagents: "Nenhum subagente.",
      observed: "observado na execução",
      skills: "Skills",
      noSkills: "Nenhuma skill."
    },
    buildWithAi: "Criar com IA",
    resizeChat: "Redimensionar o chat do workflow",
    chatAgentError: "Não foi possível carregar o agente do workflow.",
    retryChatAgent: "Tentar novamente",
    architectError: "Não foi possível alcançar o arquiteto.",
    proposal: "Proposta",
    accept: "Aceitar",
    reject: "Rejeitar",
    noDiff: "Nenhuma alteração proposta.",
    nodesAdded: "Adicionados",
    nodesRemoved: "Removidos",
    nodesModified: "Modificados",
    widget: {
      title: "Execuções de workflows",
      all: "Todos os workflows",
      empty: "Nenhuma execução ainda."
    },
    palette: {
      search: "Buscar nós…",
      hint: "Arraste para o canvas ou clique para adicionar ao lado da seleção.",
      noMatch: "Nenhum nó corresponde."
    },
    cat: {
      trigger: "Gatilhos",
      agent: "Agentes",
      logic: "Lógica",
      action: "Ações",
      human: "Humano",
      memory: "Memória",
      end: "Saída"
    },
    cron: {
      hourly: "A cada hora",
      daily: "Diário às 9h",
      night: "Toda noite às 2h",
      weekly: "Segunda às 9h",
      monthly: "Dia 1º do mês"
    },
    summary: {
      manual: "Botão Executar, CLI ou API",
      noCron: "Nenhum agendamento definido",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "Nenhum tipo de evento",
      explicit: "conclusão explícita",
      noSkill: "Nenhuma skill definida",
      noExpr: "Nenhuma expressão",
      cases: "{n, plural, one {# caso} other {# casos}}",
      noBin: "Nenhum comando",
      noUrl: "Nenhuma URL",
      parallel: "Distribui para todas as conexões de saída",
      noQuestion: "Nenhuma pergunta",
      noDelay: "Nenhum atraso",
      noTemplate: "Nenhum modelo"
    },
    fields: {
      slug: "Rota",
      auth: "Assinatura",
      cron: "Cron",
      tz: "Fuso horário",
      kind: "Tipo",
      filter: "Filtro",
      input: "Briefing",
      completion: "Conclusão",
      routes: "Rotas de saída",
      timeoutMs: "Tempo limite (ms)",
      retries: "Novas tentativas",
      skillId: "Skill",
      expr: "Expressão",
      on: "Caminho do valor",
      cases: "Casos",
      bin: "Comando",
      url: "URL",
      method: "Método",
      headers: "Cabeçalhos",
      allowPrivateNetwork: "Rede privada (administradores)",
      args: "Argumentos",
      cwd: "Diretório de trabalho",
      env: "Segredos (nomes)",
      mode: "Modo",
      n: "N",
      question: "Pergunta",
      options: "Opções",
      type: "Tipo",
      title: "Título",
      body: "Corpo",
      scope: "Escopo",
      query: "Consulta",
      text: "Texto",
      agent: "Agente",
      project: "Projeto",
      role: "Papel",
      ms: "Atraso (ms)",
      template: "Modelo",
      name: "Nome",
      default: "Padrão",
      description: "Descrição"
    },
    settingsKeys: {
      maxParallel: "Máximo de nós em paralelo",
      onError: "Em caso de erro",
      overlap: "Sobreposição",
      timeoutMs: "Tempo limite da execução (ms)",
      maxCostUsd: "Custo máximo (USD)"
    },
    node: {
      trigger_manual: {
        label: "Início manual",
        desc: "Botão Executar, CLI ou API."
      },
      trigger_schedule: {
        label: "Agendamento",
        desc: "Um agendamento nativo: expressão cron, com fuso horário."
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "Uma rota de webhook nativa, assinada, com um corpo JSON como entrada."
      },
      trigger_event: {
        label: "Evento",
        desc: "Um gatilho de evento nativo: missão concluída, tarefa concluída, TO DO…"
      },
      agent: {
        label: "Agente",
        desc: "Uma missão em um agente existente ou embutido."
      },
      skill: {
        label: "Skill",
        desc: "Um agente aplicando uma skill à entrada."
      },
      condition: {
        label: "Condição",
        desc: "verdadeiro / falso em uma expressão."
      },
      switch: {
        label: "Switch",
        desc: "Uma porta para cada caso correspondente."
      },
      script: {
        label: "Script",
        desc: "Um comando limitado; o stdout vira saída."
      },
      http: {
        label: "Requisição HTTP",
        desc: "Uma chamada limitada a um serviço web; a resposta vira saída."
      },
      parallel: {
        label: "Paralelo",
        desc: "Distribui para todas as conexões de saída."
      },
      join: {
        label: "Junção",
        desc: "Reúne ramificações: todas, qualquer uma ou n."
      },
      human: {
        label: "Humano",
        desc: "Faz uma pergunta e aguarda a resposta."
      },
      notify: {
        label: "Notificar",
        desc: "Um relatório ou um alerta na central de notificações."
      },
      memory_read: {
        label: "Ler memória",
        desc: "Busca nas regras de memória."
      },
      memory_write: {
        label: "Escrever memória",
        desc: "Registra um aprendizado ou uma regra."
      },
      wait: {
        label: "Esperar",
        desc: "Pausa por um tempo, resistente a reinicializações."
      },
      output: {
        label: "Saída",
        desc: "Encerra a execução com uma saída baseada em modelo."
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "Executa um pipeline Kanban e aguarda o resultado."
      }
    },
    noMission: "Nenhuma missão aberta.",
    pipelineBlock: {
      pipeline: "Pipeline Kanban",
      pickProject: "Escolha primeiro o projeto: a lista mostra então quais pipelines podem rodar nele.",
      optionUnavailable: "{name} — {reason}",
      missing: "{id} (não encontrado)",
      missingHint: "Este pipeline não existe mais, ou você não pode usá-lo: escolha outro.",
      noPipeline: "Nenhum pipeline",
      open: "Abrir este pipeline",
      new: "Novo pipeline…",
      titleHint: "O título da tarefa raiz no quadro. Lê a execução como a entrada de um agente.",
      base: "Branch de base",
      baseHint: "Opcional: a branch de onde a cadeia parte, como em timon task create --base.",
      explain: "O bloco inicia o pipeline no quadro e aguarda o fim. As etapas, os agentes e as configurações vêm do pipeline e do projeto."
    },
    pipelineRun: {
      state: {
        running: "O pipeline está rodando no quadro.",
        done: "O pipeline chegou ao fim.",
        failed: "O pipeline parou.",
        cancelled: "Execução cancelada."
      },
      reason: {
        pipeline_unknown: "O pipeline não existe, ou o dono do workflow não pode usá-lo.",
        project_unknown: "O projeto não existe.",
        pipeline_unavailable: "O pipeline não pode rodar neste projeto.",
        not_permitted: "O dono do workflow não pode iniciar este pipeline.",
        no_agent: "Nenhum agente do projeto pode executar a primeira etapa.",
        task_refused: "O quadro recusou a tarefa raiz.",
        root_deleted: "A tarefa raiz foi excluída.",
        root_blocked: "A tarefa raiz está bloqueada.",
        step_blocked: "Uma tarefa da cadeia está bloqueada.",
        chain_stopped: "A cadeia terminou antes da última etapa."
      },
      cancelledHint: "Cancelar a execução não parou o pipeline: ele continua rodando no quadro, pare-o lá.",
      cancelKeepsChain: "Os pipelines iniciados por esta execução continuam rodando no quadro.",
      merged: "Mesclado como {sha}",
      openTask: "Abrir a tarefa raiz no quadro"
    },
    builder: {
      variableName: "nome",
      onError: {
        fail: "falhar",
        continue: "continuar"
      },
      overlap: {
        skip: "ignorar",
        queue: "enfileirar",
        parallel: "em paralelo"
      },
      tokens: "{n} tok",
      undo: "Desfazer (⌘Z)",
      redo: "Refazer (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "Nova conversa"
  },
  browserPanel: {
    native: {
      profile: "Perfil do navegador"
    }
  },
  common: {
    cancel: "Cancelar",
    close: "Fechar",
    loading: "Carregando…",
    save: "Salvar"
  },
  nav: {
    workflows: "Workflows"
  },
  traceCard: {
    title: "Rastro da missão",
    description: "O rastro passo a passo da missão aberta no chat: seus turnos e chamadas de ferramentas."
  },
  runsCard: {
    title: "Execuções de workflow",
    description: "As últimas execuções dos seus workflows e como cada uma terminou."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  workflows: {
    agent: "主控智能体",
    agentHint: "选择一个现有智能体。它会在画布聊天中回复，并在每次运行时被唤醒。",
    agentRequired: "请选择负责此工作流的主控智能体。",
    noAgent: "未分配智能体",
    agentSaveError: "无法更换智能体。",
    runNeedsAgent: "运行前，请先在设置中分配主控智能体。",
    runNeedsPublish: "请先发布工作流，再运行已发布的版本。",
    issuesTitle: "工作流暂时无法运行。",
    issuesHint: "请修正以下节点，再重新发布或运行。",
    triggerNativeHint: "此节点是原生触发器。请前往触发器页面查看日志、速率限制和筛选条件。",
    regenerateSecret: "重新生成签名密钥",
    secretShownOnce: "签名密钥仅显示一次，请将它交给发送方。",
    secretError: "无法重新生成密钥。",
    title: "工作流",
    description: "构建、运行和检查由智能体自主执行的工作流。",
    new: "新建工作流",
    createTitle: "新建工作流",
    create: "创建",
    name: "名称",
    slug: "工作流标识",
    slugHint: "仅可使用小写字母、数字、点号、连字符和下划线。",
    creating: "正在创建…",
    createError: "无法创建工作流。",
    notFound: "此工作流不存在。",
    backToList: "返回工作流列表",
    emptyTitle: "暂无工作流",
    emptyHint: "工作流是由触发器、智能体和条件组成的流程图。绘制并发布后，即可在每次运行中查看各智能体的操作。",
    neverRun: "尚未运行",
    runCount: "运行 {n} 次",
    draftOnly: "草稿",
    enabled: "已启用",
    disabled: "已禁用",
    add: "添加",
    nodeCount: "{n} 个节点",
    label: "标签",
    deleteNode: "删除节点",
    identityRef: "现有智能体",
    identityInline: "内联身份",
    agentRef: "智能体",
    agentRefHint: "运行时会读取该智能体的 config.json 和系统提示词，并应用下方的覆盖设置。",
    inline: "内联身份",
    instructions: "指令",
    instructionsHint: "发布时创建的临时智能体所用的系统提示词。",
    model: "模型",
    modelInheritRef: "引用的智能体所用的模型",
    modelInheritPilot: "运行工作流的任务会话所用的模型",
    reasoning: "推理",
    permissionMode: "权限模式",
    inherit: "继承",
    skills: "技能",
    mcpServers: "MCP 服务器",
    allowedTools: "工具",
    allowedToolsHint: "用逗号分隔工具名称或匹配模式。这些工具将与智能体自身的工具列表合并。",
    noCatalogue: "目录中暂无内容。",
    filter: "筛选…",
    execution: "执行",
    inputHint: "发送给智能体的任务说明。模板：'{{input.x}}'、'{{vars.x}}'、'{{nodes.<id>.output}}'。",
    routesHint: '额外的输出端口，智能体可通过 ```json timon:output 代码块（\'{ "route": "…" }\'）选择。',
    headersHint: "请以 '{{secrets.NAME}}' 的形式在请求头的值中引用保管库密钥，切勿放在 URL 或请求体中。",
    allowPrivateNetworkHint: "允许请求访问本机、本地网络或 Tailscale。只有管理员的工作流可以启用此选项。",
    completionHint: "turn：节点在收到首轮结果后结束。explicit：智能体调用 `timon workflow node done` 完成节点。",
    triggerState: "触发器",
    triggerNotArmed: "发布时创建。发布工作流后即可获得其原生触发器。",
    webhookHint: "向此原生路由发送带 JSON 请求体的 POST 请求，并使用其密钥签名（默认采用 Standard Webhooks）。",
    copied: "已复制",
    nextRun: "下次运行",
    lastRun: "上次运行",
    nativeStartedBy: "由以下原生触发器启动：",
    nativeNone: "没有原生触发器启动此节点。请为触发器添加“运行工作流”操作：",
    nativeOpen: "打开触发器",
    nativeDisabled: "已关闭",
    connections: "连接",
    noConnections: "尚未连接。从一个端口拖到另一个节点即可连接。",
    incoming: "传入连接",
    outgoing: "传出连接",
    removeEdge: "移除连接",
    ports: "端口",
    edge: "连接",
    condition: "条件",
    conditionPlaceholder: "nodes.agent-1.output.score > 0.8",
    conditionHint: "可选。支持路径、字面量、== != < <= > >= contains matches exists，以及 and / or / not。",
    loopEdge: "循环连接",
    loopHint: "每次走这条连接时，目标节点及其后续节点都会重新运行，直至达到迭代次数上限（最多 100 次）。",
    maxIterations: "最大迭代次数",
    invalidJson: "JSON 格式无效。",
    tidy: "整理布局",
    variables: "变量",
    variablesHint: "在所有模板和条件中均可通过 '{{vars.name}}' 引用。",
    noVariables: "暂无变量。",
    addVariable: "添加变量",
    settings: "设置",
    settingsHint: "onError：fail 会在首个节点失败时停止运行；continue 允许其他分支继续运行直至结束。overlap：指定已有运行尚未结束时如何处理新的触发。",
    runs: "运行记录",
    noRuns: "暂无运行记录。",
    runVersion: "运行 v{n}",
    neverPublished: "未发布",
    runDraft: "运行草稿",
    publish: "发布",
    published: "已发布 v{n}",
    publishError: "无法发布工作流。",
    runError: "无法启动运行。",
    deleteWorkflow: "删除工作流",
    deleteConfirm: "要删除“{name}”及其所有版本和运行记录吗？此操作无法撤销。",
    deleteError: "无法删除工作流。",
    save: {
      dirty: "未保存",
      saving: "正在保存…",
      saved: "已保存",
      error: "保存失败"
    },
    trace: "追踪",
    openTrace: "打开追踪",
    openRun: "查看运行",
    wholeRun: "整次运行",
    spansTruncated: "共 {total} 条跨度，当前显示最近的 {shown} 条。选择一个任务会话即可查看其中的所有跨度。",
    runSpansTruncated: "本次运行共有 {total} 条跨度，当前显示其中 {shown} 条，包括工作流步骤和最近的其他跨度。",
    tracePruned: "此追踪中有 {count} 条较早的跨度已按保留策略清理。请选择任务会话以重建其时间线。",
    noSpans: "暂无跨度记录。",
    traceWaiting: "正在等待首条跨度记录…",
    run: "运行",
    draft: "草稿",
    runNotFound: "此运行记录不存在。",
    backToBuilder: "返回工作流编辑器",
    cancelRun: "取消运行",
    cancelConfirm: "确认取消运行",
    cancelError: "无法取消运行。",
    openInBuilder: "在工作流编辑器中打开",
    noAgentNode: "此工作流没有智能体节点。",
    traceNotFound: "此追踪不存在。",
    backToMissions: "任务会话",
    allMissions: "所有任务会话",
    tasks: "任务",
    messages: "消息",
    mode: {
      graph: "流程图",
      agent: "智能体"
    },
    status: {
      ok: "已完成",
      running: "运行中",
      waiting: "等待中",
      error: "失败",
      cancelled: "已取消",
      skipped: "已跳过",
      idle: "空闲"
    },
    human: {
      title: "等待你的回应",
      stale: "此问题已不再等待回答。"
    },
    kpi: {
      missions: "任务会话",
      tools: "工具",
      errors: "错误",
      duration: "耗时",
      tokens: "词元",
      cost: "费用"
    },
    facets: {
      agent: "智能体",
      instructions: "指令",
      noInstructions: "暂无指令。",
      refInstructions: "@{agent} 的系统提示词（system-prompt.md）。",
      schedule: "定时计划",
      noSchedule: "没有定时触发器。",
      triggers: "触发器",
      noTriggers: "未连接触发器。",
      channels: "渠道",
      channelWorkflow: "由工作流引擎启动",
      channelChat: "运行结束后可在聊天中继续",
      setIdentity: "设置身份",
      memory: "记忆",
      noMemory: "附近没有记忆节点。",
      memoryScope: "记忆范围",
      tools: "工具",
      inherited: "继承自智能体配置。",
      subagents: "子智能体",
      noSubagents: "没有子智能体。",
      observed: "运行中已观测到",
      skills: "技能",
      noSkills: "没有技能。"
    },
    buildWithAi: "用 AI 构建",
    resizeChat: "调整工作流聊天区域大小",
    chatAgentError: "无法加载工作流智能体。",
    retryChatAgent: "重试",
    architectError: "无法连接到工作流设计智能体。",
    proposal: "提案",
    accept: "接受",
    reject: "拒绝",
    noDiff: "提案未包含改动。",
    nodesAdded: "新增",
    nodesRemoved: "移除",
    nodesModified: "修改",
    widget: {
      title: "工作流运行记录",
      all: "所有工作流",
      empty: "暂无运行记录。"
    },
    palette: {
      search: "搜索节点…",
      hint: "拖到画布上，或点击以添加到所选节点旁。",
      noMatch: "没有匹配的节点。"
    },
    cat: {
      trigger: "触发器",
      agent: "智能体",
      logic: "逻辑",
      action: "操作",
      human: "人工交互",
      memory: "记忆",
      end: "输出"
    },
    cron: {
      hourly: "每小时",
      daily: "每天上午 9 点",
      night: "每天凌晨 2 点",
      weekly: "每周一上午 9 点",
      monthly: "每月 1 日"
    },
    summary: {
      manual: "通过运行按钮、CLI 或 API 启动",
      noCron: "未设置定时计划",
      webhook: "POST /api/triggers/hooks/…",
      noEvent: "未设置事件种类",
      explicit: "显式完成",
      noSkill: "未设置技能",
      noExpr: "未设置表达式",
      cases: "{n} 个匹配分支",
      noBin: "未设置命令",
      noUrl: "未设置 URL",
      parallel: "分流至所有传出连接",
      noQuestion: "未设置问题",
      noDelay: "未设置延迟",
      noTemplate: "未设置模板"
    },
    fields: {
      slug: "路由",
      auth: "签名",
      cron: "Cron",
      tz: "时区",
      kind: "种类",
      filter: "筛选条件",
      input: "任务说明",
      completion: "完成方式",
      routes: "输出路由",
      timeoutMs: "超时（毫秒）",
      retries: "重试次数",
      skillId: "技能",
      expr: "表达式",
      on: "值路径",
      cases: "匹配分支",
      bin: "命令",
      url: "URL",
      method: "请求方法",
      headers: "请求头",
      allowPrivateNetwork: "私有网络（仅管理员）",
      args: "参数",
      cwd: "工作目录",
      env: "密钥（名称）",
      mode: "模式",
      n: "N",
      question: "问题",
      options: "选项",
      type: "类型",
      title: "标题",
      body: "内容",
      scope: "范围",
      query: "查询",
      text: "文本",
      agent: "智能体",
      project: "项目",
      role: "角色",
      ms: "延迟（毫秒）",
      template: "模板",
      name: "名称",
      default: "默认值",
      description: "说明"
    },
    settingsKeys: {
      maxParallel: "最大并行节点数",
      onError: "错误处理",
      overlap: "运行重叠处理",
      timeoutMs: "运行超时（毫秒）",
      maxCostUsd: "费用上限（美元）"
    },
    node: {
      trigger_manual: {
        label: "手动启动",
        desc: "通过运行按钮、CLI 或 API 启动。"
      },
      trigger_schedule: {
        label: "定时计划",
        desc: "原生定时触发器，可设置 Cron 表达式和时区。"
      },
      trigger_webhook: {
        label: "Webhook",
        desc: "带签名验证的原生 Webhook 路由，以 JSON 请求体作为输入。"
      },
      trigger_event: {
        label: "事件",
        desc: "原生事件触发器，支持任务会话完成、任务完成、待办等事件。"
      },
      agent: {
        label: "智能体",
        desc: "使用现有智能体或内联智能体运行任务会话。"
      },
      skill: {
        label: "技能",
        desc: "由智能体使用一项技能处理输入。"
      },
      condition: {
        label: "条件",
        desc: "根据表达式的 true 或 false 结果分流。"
      },
      switch: {
        label: "多路分支",
        desc: "每个匹配的分支对应一个端口。"
      },
      script: {
        label: "脚本",
        desc: "在限制条件下执行命令，并将标准输出作为节点输出。"
      },
      http: {
        label: "HTTP 请求",
        desc: "在限制条件下调用一次 Web 服务，并将响应作为输出。"
      },
      parallel: {
        label: "并行",
        desc: "分流至所有传出连接。"
      },
      join: {
        label: "汇合",
        desc: "等待全部分支、任意一个分支或 N 个分支汇合。"
      },
      human: {
        label: "人工交互",
        desc: "提出问题并等待回答。"
      },
      notify: {
        label: "通知",
        desc: "在通知中心发送报告或提醒。"
      },
      memory_read: {
        label: "读取记忆",
        desc: "搜索记忆中的规则。"
      },
      memory_write: {
        label: "写入记忆",
        desc: "记录一条经验或规则。"
      },
      wait: {
        label: "等待",
        desc: "暂停指定时长，重启后仍可继续等待。"
      },
      output: {
        label: "输出",
        desc: "根据模板生成输出并结束本次运行。"
      },
      kanban_pipeline: {
        label: "Pipeline",
        desc: "运行看板流水线并等待其结果。"
      }
    },
    noMission: "未打开任务会话。",
    pipelineBlock: {
      pipeline: "看板流水线",
      pickProject: "请先选择项目：列表随后会显示可在其中运行的流水线。",
      optionUnavailable: "{name} — {reason}",
      missing: "{id}（未找到）",
      missingHint: "此流水线已不存在，或你无法使用它：请选择其他流水线。",
      noPipeline: "无流水线",
      open: "打开此流水线",
      new: "新建流水线…",
      titleHint: "看板上根任务的标题。与智能体的输入一样，可读取本次运行的值。",
      base: "基础分支",
      baseHint: "可选：链条起始的分支，与 timon task create --base 相同。",
      explain: "此节点在看板上启动流水线并等待其结束。其步骤、智能体和设置均来自流水线和项目。"
    },
    pipelineRun: {
      state: {
        running: "流水线正在看板上运行。",
        done: "流水线已运行到终点。",
        failed: "流水线已停止。",
        cancelled: "运行已取消。"
      },
      reason: {
        pipeline_unknown: "流水线不存在，或工作流所有者无法使用它。",
        project_unknown: "项目不存在。",
        pipeline_unavailable: "流水线无法在此项目中运行。",
        not_permitted: "工作流所有者无权启动此流水线。",
        no_agent: "项目中没有智能体可以执行第一步。",
        task_refused: "看板拒绝了根任务。",
        root_deleted: "根任务已删除。",
        root_blocked: "根任务已阻塞。",
        step_blocked: "链条中的一个任务已阻塞。",
        chain_stopped: "链条在最后一步之前结束。"
      },
      cancelledHint: "取消运行并未停止流水线：它仍在看板上运行，请在那里停止。",
      cancelKeepsChain: "本次运行启动的流水线会继续在看板上运行。",
      merged: "已合并为 {sha}",
      openTask: "在看板上打开根任务"
    },
    builder: {
      variableName: "名称",
      onError: {
        fail: "失败",
        continue: "继续"
      },
      overlap: {
        skip: "跳过",
        queue: "排队",
        parallel: "并行"
      },
      tokens: "{n} tok",
      undo: "撤销 (⌘Z)",
      redo: "重做 (⇧⌘Z)"
    }
  },
  agentChat: {
    newConversation: "新建对话"
  },
  browserPanel: {
    native: {
      profile: "浏览器配置"
    }
  },
  common: {
    cancel: "取消",
    close: "关闭",
    loading: "正在加载…",
    save: "保存"
  },
  nav: {
    workflows: "工作流"
  },
  traceCard: {
    title: "任务会话追踪",
    description: "逐步查看当前聊天中任务会话的对话轮次和工具调用。"
  },
  runsCard: {
    title: "工作流运行记录",
    description: "查看各工作流最近的运行记录和结果。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  __esm,
  __commonJS,
  __export,
  __toESM,
  __toCommonJS,
  ArrowLeft,
  ArrowRightLeft,
  ArrowRight,
  Ban,
  Bell,
  BookOpen,
  Bot,
  Boxes,
  Braces,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Copy,
  ExternalLink,
  Flag,
  GitFork,
  GitMerge,
  Globe,
  History,
  Hourglass,
  Layers,
  ListChecks,
  LoaderCircle,
  MessageSquare,
  MousePointerClick,
  PenLine,
  Play,
  Plus,
  Radio,
  Redo2,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Settings2,
  Sparkles,
  Split,
  SquareKanban,
  SquarePen,
  Terminal,
  Trash2,
  TriangleAlert,
  Undo2,
  UserCheck,
  WandSparkles,
  Webhook,
  Workflow,
  Wrench,
  X,
  t
};
