import {
  t
} from "/api/ui/plugin-bundles/browser-embedded/client-chunk-DJUSDZ67.js";

// src/island.tsx
import { createElement as createElement8, useEffect as useEffect7 } from "react";
import { useIslandContent } from "@timon/ui";

// src/view.tsx
import { createElement as createElement7, Fragment as Fragment2, useCallback, useEffect as useEffect6, useLayoutEffect, useMemo, useRef as useRef5, useState as useState5 } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/app-window.js
var AppWindow = createLucideIcon("AppWindow", [
  ["rect", { x: "2", y: "4", width: "20", height: "16", rx: "2", key: "izxlao" }],
  ["path", { d: "M10 4v4", key: "pp8u80" }],
  ["path", { d: "M2 8h20", key: "d11cs7" }],
  ["path", { d: "M6 4v4", key: "1svtjw" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-left.js
var ArrowLeft = createLucideIcon("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-right.js
var ArrowRight = createLucideIcon("ArrowRight", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "m12 5 7 7-7 7", key: "xquz4c" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/clipboard-paste.js
var ClipboardPaste = createLucideIcon("ClipboardPaste", [
  [
    "path",
    { d: "M15 2H9a1 1 0 0 0-1 1v2c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V3c0-.6-.4-1-1-1Z", key: "1pp7kr" }
  ],
  [
    "path",
    {
      d: "M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2M16 4h2a2 2 0 0 1 2 2v2M11 14h10",
      key: "2ik1ml"
    }
  ],
  ["path", { d: "m17 10 4 4-4 4", key: "vp2hj1" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/download.js
var Download = createLucideIcon("Download", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "7 10 12 15 17 10", key: "2ggqvy" }],
  ["line", { x1: "12", x2: "12", y1: "15", y2: "3", key: "1vk2je" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/key-round.js
var KeyRound = createLucideIcon("KeyRound", [
  [
    "path",
    {
      d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",
      key: "1s6t7t"
    }
  ],
  ["circle", { cx: "16.5", cy: "7.5", r: ".5", fill: "currentColor", key: "w0ekpg" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/log-in.js
var LogIn = createLucideIcon("LogIn", [
  ["path", { d: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4", key: "u53s6r" }],
  ["polyline", { points: "10 17 15 12 10 7", key: "1ail0h" }],
  ["line", { x1: "15", x2: "3", y1: "12", y2: "12", key: "v6grx8" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/monitor.js
var Monitor = createLucideIcon("Monitor", [
  ["rect", { width: "20", height: "14", x: "2", y: "3", rx: "2", key: "48i651" }],
  ["line", { x1: "8", x2: "16", y1: "21", y2: "21", key: "1svkeh" }],
  ["line", { x1: "12", x2: "12", y1: "17", y2: "21", key: "vw1qmm" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/mouse-pointer-2.js
var MousePointer2 = createLucideIcon("MousePointer2", [
  [
    "path",
    {
      d: "M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z",
      key: "edeuup"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/power.js
var Power = createLucideIcon("Power", [
  ["path", { d: "M12 2v10", key: "mnfbl" }],
  ["path", { d: "M18.4 6.6a9 9 0 1 1-12.77.04", key: "obofu9" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/rotate-cw.js
var RotateCw = createLucideIcon("RotateCw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "1p45f6" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/smartphone.js
var Smartphone = createLucideIcon("Smartphone", [
  ["rect", { width: "14", height: "20", x: "5", y: "2", rx: "2", ry: "2", key: "1yt0o3" }],
  ["path", { d: "M12 18h.01", key: "mhygvu" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/user.js
var User = createLucideIcon("User", [
  ["path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", key: "975kel" }],
  ["circle", { cx: "12", cy: "7", r: "4", key: "17ys0d" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/volume-2.js
var Volume2 = createLucideIcon("Volume2", [
  [
    "path",
    {
      d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
      key: "uqj9uw"
    }
  ],
  ["path", { d: "M16 9a5 5 0 0 1 0 6", key: "1q6k2b" }],
  ["path", { d: "M19.364 18.364a9 9 0 0 0 0-12.728", key: "ijwkga" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/volume-x.js
var VolumeX = createLucideIcon("VolumeX", [
  [
    "path",
    {
      d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
      key: "uqj9uw"
    }
  ],
  ["line", { x1: "22", x2: "16", y1: "9", y2: "15", key: "1ewh16" }],
  ["line", { x1: "16", x2: "22", y1: "9", y2: "15", key: "5ykzw1" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/view.tsx
import {
  activeMachineId,
  apiErrorMessageOrNull,
  BROWSER_DRAWER_SLOT,
  BROWSER_PANEL_NAVIGATE,
  BrowserChromeProvider,
  BrowserDrawerSlot,
  BrowserToolbarSlot,
  cachedUiZoom,
  desktopBridge,
  LOCAL_MACHINE_ID,
  nativeBrowserRequest as nativeBrowserRequest4,
  openAgentEditor,
  PLUGIN_DRAWER_PREFIX,
  readUiZoom,
  slotEntry,
  subscribeUiZoom,
  takePendingBrowserUrl,
  useChatConversation,
  useIslandGesture,
  useIslandUnderPopup,
  useNativeViewsCovered,
  useSlotEntry,
  useWorkspaceLayout
} from "@timon/system";
import { apiErrorMessage, cn, getLocale } from "@timon/ui";

// src/browser.ts
import { nativeBrowserRequest } from "@timon/system";
function profileOwnerLabel(owner) {
  if (!owner || owner.kind === "you") return t("native.ownerYou");
  if (owner.kind === "plugin") return t("native.ownerPlugin", { name: owner.name ?? "?" });
  if (owner.kind === "system") return t("native.ownerSystem");
  return owner.name ?? t("native.ownerAccount");
}
function profileOptionLabel(profile) {
  return !profile.owner || profile.owner.kind === "you" ? profile.name : `${profile.name} · ${profileOwnerLabel(profile.owner)}`;
}
var MAIN_BROWSER_LANE = "main";
var SHARED_ORIGIN_WARNING = "shared_origin";
var BROWSER_LANE_COMMANDS = /* @__PURE__ */ new Set([
  "status",
  "screenshot",
  "presentation",
  "claimControl",
  "releaseControl",
  "navigate",
  "back",
  "forward",
  "reload",
  "resize",
  "input",
  "newTab",
  "activateTab",
  "closeTab",
  "dialogRespond",
  "permissionRespond",
  "contextMenuDismiss",
  "clipboardRead",
  "clipboardPaste",
  "audio",
  "fileUploadBegin",
  "fileUploadChunk",
  "fileUploadCommit",
  "fileUploadCancel",
  "mediaStart",
  "mediaOffer",
  "mediaRead",
  "mediaStop",
  "mediaRenew"
]);
var LANE_FOLLOW_QUIET_MS = 4e3;
function laneToFollow(input) {
  const { missionLane, lanes, lane, declined } = input;
  if (!missionLane || missionLane === MAIN_BROWSER_LANE || lane !== MAIN_BROWSER_LANE || declined === missionLane) return null;
  return lanes.some((each) => each.id === missionLane) ? missionLane : null;
}
function laneCommandInput(action, lane, input) {
  return lane !== MAIN_BROWSER_LANE && BROWSER_LANE_COMMANDS.has(action) ? { ...input, laneId: lane } : input;
}
function laneLabel(lane) {
  if (lane.id === MAIN_BROWSER_LANE) return t("native.lanes.yours");
  return lane.agent ?? t("native.lanes.agent");
}
function sharedLaneSites(lanes) {
  const seen = /* @__PURE__ */ new Map();
  for (const lane of lanes ?? []) for (const origin of new Set(lane.origins)) seen.set(origin, (seen.get(origin) ?? 0) + 1);
  return [...seen].filter(([, count]) => count > 1).map(([origin]) => {
    try {
      return new URL(origin).host;
    } catch {
      return origin;
    }
  });
}
function detachedFrame(answer) {
  if (!answer || typeof answer !== "object" || !("frame" in answer)) return null;
  const frame = answer.frame;
  if (!frame || typeof frame !== "object") return null;
  const { data, mimeType, width, height } = frame;
  if (typeof data !== "string" || !data || mimeType !== "image/jpeg" && mimeType !== "image/png") return null;
  if (typeof width !== "number" || typeof height !== "number" || !(width > 0) || !(height > 0)) return null;
  return { data, mimeType, width, height };
}
function browserPanelBounds(rect, windowSize, zoom = 1) {
  const scale = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const maxW = Math.floor(windowSize.width * scale);
  const maxH = Math.floor(windowSize.height * scale);
  const x = Math.max(0, Math.min(maxW, Math.ceil(rect.left * scale)));
  const y = Math.max(0, Math.min(maxH, Math.ceil(rect.top * scale)));
  const right = Math.max(x, Math.min(maxW, Math.floor((rect.left + rect.width) * scale)));
  const bottom = Math.max(y, Math.min(maxH, Math.floor((rect.top + rect.height) * scale)));
  return { x, y, width: right - x, height: bottom - y };
}
async function nativeBrowserCommand(profileId, action, input = {}, signal) {
  const response = await nativeBrowserRequest(`${encodeURIComponent(profileId)}/command`, { ...input, action }, signal);
  return response.result;
}
function browserPointer(clientX, clientY, bounds, viewport, frame = viewport) {
  if (bounds.width <= 0 || bounds.height <= 0 || viewport.width <= 0 || viewport.height <= 0 || frame.width <= 0 || frame.height <= 0) return null;
  const scale = Math.min(bounds.width / frame.width, bounds.height / frame.height);
  const x = (clientX - bounds.left - (bounds.width - frame.width * scale) / 2) / (frame.width * scale) * viewport.width;
  const y = (clientY - bounds.top - (bounds.height - frame.height * scale) / 2) / (frame.height * scale) * viewport.height;
  if (x < 0 || y < 0 || x >= viewport.width || y >= viewport.height) return null;
  return { x: Math.floor(x), y: Math.floor(y) };
}
function browserRectOnSurface(rect, box, viewport, frame = viewport) {
  if (box.width <= 0 || box.height <= 0 || viewport.width <= 0 || viewport.height <= 0 || frame.width <= 0 || frame.height <= 0) return null;
  const scale = Math.min(box.width / frame.width, box.height / frame.height);
  const pictureWidth = frame.width * scale;
  const pictureHeight = frame.height * scale;
  const offsetX = (box.width - pictureWidth) / 2;
  const offsetY = (box.height - pictureHeight) / 2;
  const x0 = Math.max(0, rect.x);
  const y0 = Math.max(0, rect.y);
  const x1 = Math.min(viewport.width, rect.x + rect.width);
  const y1 = Math.min(viewport.height, rect.y + rect.height);
  if (x1 - x0 <= 0 || y1 - y0 <= 0) return null;
  const sx = pictureWidth / viewport.width;
  const sy = pictureHeight / viewport.height;
  return { left: offsetX + x0 * sx, top: offsetY + y0 * sy, width: (x1 - x0) * sx, height: (y1 - y0) * sy };
}
function browserModifiers(event) {
  return [event.altKey && "Alt", event.ctrlKey && "Control", event.metaKey && "Meta", event.shiftKey && "Shift"].filter((value) => !!value);
}
function addressBarTarget(input) {
  const text = input.trim();
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return text;
  if (/\s/.test(text)) return `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  const host = text.replace(/^\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "");
  const hostLike = host.includes(".") || host.toLowerCase() === "localhost" || /^\[[0-9a-f:]+\]$/i.test(host);
  return hostLike ? `https://${text.replace(/^\/\//, "")}` : `https://www.google.com/search?q=${encodeURIComponent(text)}`;
}
function shouldAutoClaim(input) {
  return input.holder === null && input.visible && input.hasProfile && input.running;
}

// src/chrome-signin.tsx
import { createElement as createElement3, useEffect, useRef, useState } from "react";
import { nativeBrowserRequest as nativeBrowserRequest2 } from "@timon/system";
var actionClass = "rounded border border-border px-2 py-1.5 text-xs hover:bg-muted disabled:opacity-40";
function chromeSigninReport(status) {
  if (status.state === "finished") {
    return status.imported ? t("native.chromeSigninCopied", { count: status.imported }) : t("native.chromeSigninNothing");
  }
  return status.state === "failed" ? status.error ?? t("native.chromeSigninNothing") : null;
}
function BrowserChromeSignin({ controlled, command, close, startUrl, reason = "manual", onSignedIn }) {
  const [capability, setCapability] = useState(null);
  const [status, setStatus] = useState({ state: "idle" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const commandRef = useRef(command);
  commandRef.current = command;
  const signedInRef = useRef(onSignedIn);
  signedInRef.current = onSignedIn;
  const sawOpen = useRef(false);
  const reported = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void nativeBrowserRequest2("capabilities", void 0, controller.signal).then((value) => {
      if (!controller.signal.aborted && value.chrome) setCapability(value.chrome);
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, []);
  const open = status.state === "open";
  useEffect(() => {
    if (status.state === "open") {
      sawOpen.current = true;
      return;
    }
    if (status.state === "finished" && status.imported && sawOpen.current && !reported.current) {
      reported.current = true;
      signedInRef.current?.(status);
    }
  }, [status]);
  useEffect(() => {
    let alive = true;
    const read = () => commandRef.current("chromeSigninStatus").then((value) => {
      if (alive) setStatus(value);
    }).catch(() => {
    });
    void read();
    if (!open) return () => {
      alive = false;
    };
    const timer = setInterval(() => void read(), 2e3);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [open]);
  const act = async (action) => {
    setBusy(true);
    setError(null);
    try {
      setStatus(await command(action, action === "chromeSigninStart" && startUrl ? { url: startUrl } : {}));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const report = chromeSigninReport(status);
  const missing = !capability || capability.available ? null : capability.reason === "confined" ? t("native.chromeConfined") : capability.reason === "none" ? t("native.chromeMissing") : capability.message;
  return /* @__PURE__ */ createElement3("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.chromeSignin"), className: "absolute inset-0 z-20 flex flex-col overflow-hidden bg-card p-3" }, /* @__PURE__ */ createElement3("div", { className: "mb-3 flex items-center gap-2" }, /* @__PURE__ */ createElement3(LogIn, { className: "size-4" }), /* @__PURE__ */ createElement3("h2", { className: "min-w-0 flex-1 text-sm font-medium" }, t("native.chromeSignin")), /* @__PURE__ */ createElement3("button", { type: "button", className: actionClass, "aria-label": t("native.close"), onClick: close }, /* @__PURE__ */ createElement3(X, { className: "size-4" }))), /* @__PURE__ */ createElement3("div", { className: "min-h-0 flex-1 space-y-3 overflow-y-auto" }, reason !== "manual" && /* @__PURE__ */ createElement3("p", { className: "rounded bg-muted p-2 text-xs font-medium" }, t(reason === "rejectedSite" ? "native.chromeSigninRejectedSite" : "native.chromeSigninRejected")), /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t("native.chromeSigninHint")), missing && /* @__PURE__ */ createElement3("p", { role: "alert", className: "rounded bg-destructive/10 p-2 text-xs text-destructive" }, missing), error && /* @__PURE__ */ createElement3("p", { role: "alert", className: "text-xs text-destructive" }, error), open && /* @__PURE__ */ createElement3("p", { className: "flex items-center gap-2 text-xs" }, /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }), t("native.chromeSigninOpenNow")), !open && report && /* @__PURE__ */ createElement3("p", { role: "status", className: "text-xs" }, report), /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-2" }, !open && /* @__PURE__ */ createElement3("button", { type: "button", className: actionClass, disabled: busy || !controlled || !!missing || !capability, onClick: () => void act("chromeSigninStart") }, capability?.available ? `${t("native.chromeSigninOpen")} (${capability.name})` : t("native.chromeSigninOpen")), open && /* @__PURE__ */ createElement3("button", { type: "button", className: actionClass, disabled: busy, onClick: () => void act("chromeSigninFinish") }, t("native.chromeSigninDone")), open && /* @__PURE__ */ createElement3("button", { type: "button", className: actionClass, disabled: busy, onClick: () => void act("chromeSigninCancel") }, t("native.chromeSigninCancel"))), /* @__PURE__ */ createElement3("p", { className: "text-[11px] text-muted-foreground" }, t("native.chromeSigninKept"))));
}

// src/credentials.tsx
import { createElement as createElement4, useEffect as useEffect2, useState as useState2 } from "react";
import { nativeBrowserRequest as nativeBrowserRequest3 } from "@timon/system";
var inputClass = "w-full rounded border border-input bg-background px-2 py-1.5 text-xs [@media_(pointer:coarse)]:text-[16px]";
var actionClass2 = "rounded border border-border px-2 py-1.5 text-xs hover:bg-muted disabled:opacity-40";
function credentialOrigin(url) {
  try {
    const value = new URL(url);
    return /^https?:$/.test(value.protocol) ? value.origin : "";
  } catch {
    return "";
  }
}
function BrowserCredentials({ profileId, url, controlled, command, close }) {
  const [credentials, setCredentials] = useState2([]);
  const [error, setError] = useState2(null);
  const [busy, setBusy] = useState2(false);
  const currentOrigin = credentialOrigin(url);
  const [origin, setOrigin] = useState2(currentOrigin);
  const [label, setLabel] = useState2("");
  const [username, setUsername] = useState2("");
  const [password, setPassword] = useState2("");
  const [revision, setRevision] = useState2(0);
  const base = `${encodeURIComponent(profileId)}/credentials`;
  useEffect2(() => {
    const controller = new AbortController();
    void nativeBrowserRequest3(base, void 0, controller.signal).then((result) => setCredentials(result.credentials)).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [base, revision]);
  const act = async (operation) => {
    setBusy(true);
    setError(null);
    try {
      await operation();
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ createElement4("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.credentials"), className: "absolute inset-0 z-20 flex flex-col overflow-hidden bg-card p-3" }, /* @__PURE__ */ createElement4("div", { className: "mb-3 flex items-center gap-2" }, /* @__PURE__ */ createElement4(KeyRound, { className: "size-4" }), /* @__PURE__ */ createElement4("h2", { className: "min-w-0 flex-1 text-sm font-medium" }, t("native.credentials")), /* @__PURE__ */ createElement4("button", { type: "button", className: actionClass2, "aria-label": t("native.close"), onClick: close }, /* @__PURE__ */ createElement4(X, { className: "size-4" }))), /* @__PURE__ */ createElement4("div", { className: "min-h-0 flex-1 space-y-3 overflow-y-auto" }, /* @__PURE__ */ createElement4("p", { className: "text-xs text-muted-foreground" }, t("native.credentialsHint")), error && /* @__PURE__ */ createElement4("p", { role: "alert", className: "text-xs text-destructive" }, error), credentials.length === 0 && /* @__PURE__ */ createElement4("p", { className: "rounded border border-dashed border-border p-3 text-xs text-muted-foreground" }, t("native.noCredentials")), credentials.map((credential) => /* @__PURE__ */ createElement4("div", { key: credential.id, className: "space-y-1 rounded border border-border p-2" }, /* @__PURE__ */ createElement4("p", { className: "text-xs font-medium" }, credential.label || credential.origin), /* @__PURE__ */ createElement4("p", { className: "break-all text-[11px] text-muted-foreground" }, credential.origin, " · ", credential.usernameHint), /* @__PURE__ */ createElement4("div", { className: "flex gap-2" }, /* @__PURE__ */ createElement4("button", { type: "button", className: actionClass2, disabled: busy || !controlled || credential.origin !== currentOrigin, onClick: () => void act(() => command("fillCredential", { credentialId: credential.id })) }, t("native.fillCredential")), /* @__PURE__ */ createElement4("button", { type: "button", className: actionClass2, disabled: busy, "aria-label": t("native.deleteCredential"), onClick: () => void act(() => nativeBrowserRequest3(`${base}/${encodeURIComponent(credential.id)}`, void 0, void 0, "DELETE")) }, /* @__PURE__ */ createElement4(Trash2, { className: "size-3.5" }))))), /* @__PURE__ */ createElement4("button", { type: "button", className: actionClass2, disabled: !controlled || !currentOrigin || busy, onClick: () => void act(() => command("saveCredentialFromPage", { label: label.trim() || void 0 })) }, t("native.savePageCredential")), /* @__PURE__ */ createElement4("form", { className: "space-y-2 rounded border border-border p-3", autoComplete: "off", onSubmit: (event) => {
    event.preventDefault();
    void act(async () => {
      await nativeBrowserRequest3(base, { origin, label: label.trim(), username, password });
      setPassword("");
      setUsername("");
      setLabel("");
    });
  } }, /* @__PURE__ */ createElement4("h3", { className: "text-xs font-medium" }, t("native.addCredential")), /* @__PURE__ */ createElement4("label", { className: "block space-y-1 text-xs" }, t("native.origin"), /* @__PURE__ */ createElement4("input", { required: true, type: "url", className: inputClass, value: origin, onChange: (event) => setOrigin(event.target.value), placeholder: "https://service.example" })), /* @__PURE__ */ createElement4("label", { className: "block space-y-1 text-xs" }, t("native.credentialLabel"), /* @__PURE__ */ createElement4("input", { className: inputClass, value: label, onChange: (event) => setLabel(event.target.value) })), /* @__PURE__ */ createElement4("label", { className: "block space-y-1 text-xs" }, t("native.username"), /* @__PURE__ */ createElement4("input", { required: true, autoComplete: "off", className: inputClass, value: username, onChange: (event) => setUsername(event.target.value) })), /* @__PURE__ */ createElement4("label", { className: "block space-y-1 text-xs" }, t("native.password"), /* @__PURE__ */ createElement4("input", { required: true, type: "password", autoComplete: "new-password", className: inputClass, value: password, onChange: (event) => setPassword(event.target.value) })), /* @__PURE__ */ createElement4("button", { type: "submit", className: actionClass2, disabled: busy || !password || !username || !credentialOrigin(origin) }, t("native.save")))));
}

// src/display.ts
var DESKTOP_RES = { width: 1366, height: 768 };

// src/google-signin.ts
var GOOGLE_ACCOUNTS_HOST = "accounts.google.com";
var REJECTED_PATH = /^\/(?:v\d+\/)?signin(?:\/v\d+)?\/rejected\/?$/;
var OAUTH_PATH = /^\/(?:o\/oauth2|(?:v\d+\/)?signin\/oauth)(?:\/|$)/;
var MAX_NESTING = 4;
var GOOGLE_ACCOUNT_HOME = "https://myaccount.google.com/";
function parse(value) {
  if (!value) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}
function isWebUrl(url) {
  return url !== null && (url.protocol === "https:" || url.protocol === "http:");
}
function isGoogleAccountsPage(value) {
  const url = parse(value);
  return url !== null && url.protocol === "https:" && url.hostname === GOOGLE_ACCOUNTS_HOST;
}
function isGoogleSigninRejected(value) {
  return isGoogleAccountsPage(value) && REJECTED_PATH.test(new URL(value).pathname);
}
function googleSigninContinue(value) {
  if (!isGoogleAccountsPage(value)) return null;
  const target = parse(new URL(value).searchParams.get("continue"));
  return target?.protocol === "https:" ? target.href : null;
}
function chain(value) {
  const urls = [];
  let current = parse(value);
  while (current && urls.length < MAX_NESTING && current.hostname === GOOGLE_ACCOUNTS_HOST) {
    urls.push(current);
    current = parse(current.searchParams.get("continue"));
  }
  return urls;
}
function isGoogleOAuthFlow(value) {
  if (!isGoogleAccountsPage(value)) return false;
  return chain(value).some((url) => OAUTH_PATH.test(url.pathname) || /oauth/i.test(url.searchParams.get("flowName") ?? "") || url.searchParams.has("client_id") || url.searchParams.has("redirect_uri"));
}
function oauthRedirectOrigin(value) {
  if (!isGoogleAccountsPage(value)) return null;
  for (const url of chain(value)) {
    const target = parse(url.searchParams.get("redirect_uri"));
    if (isWebUrl(target) && target.hostname !== GOOGLE_ACCOUNTS_HOST) return `${target.origin}/`;
  }
  return null;
}
function googleSigninStartUrl(continueUrl) {
  const url = new URL(`https://${GOOGLE_ACCOUNTS_HOST}/ServiceLogin`);
  const target = parse(continueUrl);
  if (target?.protocol === "https:") url.searchParams.set("continue", target.href);
  return url.href;
}
var EMPTY_TAB_TRAIL = { site: {}, opener: {}, seen: [], activeTabId: null, userTabs: 0 };
function noteUserTab(trail) {
  return { ...trail, userTabs: trail.userTabs + 1 };
}
function trackBrowserTabs(trail, status) {
  const ids = new Set(status.tabs.map((tab) => tab.id));
  const site = {};
  const opener = {};
  for (const [id, url] of Object.entries(trail.site)) if (ids.has(id)) site[id] = url;
  for (const [id, from] of Object.entries(trail.opener)) if (ids.has(id)) opener[id] = from;
  const seen = new Set(trail.seen.filter((id) => ids.has(id)));
  const first = trail.seen.length === 0;
  let userTabs = trail.userTabs;
  for (const tab of status.tabs) {
    if (!seen.has(tab.id)) {
      if (userTabs > 0) userTabs -= 1;
      else if (!first && trail.activeTabId && trail.activeTabId !== tab.id && ids.has(trail.activeTabId)) opener[tab.id] = trail.activeTabId;
      seen.add(tab.id);
    }
    const url = parse(tab.url);
    if (isWebUrl(url) && url.hostname !== GOOGLE_ACCOUNTS_HOST) site[tab.id] = url.href;
  }
  return { site, opener, seen: [...seen], activeTabId: status.activeTabId, userTabs };
}
function googleSigninPlan(trail, tabId, url) {
  const continueUrl = googleSigninContinue(url);
  const ownSite = tabId ? trail.site[tabId] : void 0;
  const openerId = tabId ? trail.opener[tabId] : void 0;
  const openerSite = openerId ? trail.site[openerId] : void 0;
  const oauth = isGoogleOAuthFlow(url) || !!openerSite;
  if (!oauth) {
    return { oauth, startUrl: googleSigninStartUrl(continueUrl), returnUrl: continueUrl ?? GOOGLE_ACCOUNT_HOME, returnTabId: tabId, closeTabId: null };
  }
  const site = openerSite ?? ownSite ?? null;
  const startUrl = site ?? continueUrl ?? void 0;
  const returnUrl = site ?? oauthRedirectOrigin(url) ?? continueUrl ?? GOOGLE_ACCOUNT_HOME;
  const popup = !!openerSite;
  return { oauth, startUrl, returnUrl, returnTabId: popup ? openerId : tabId, closeTabId: popup ? tabId : null };
}

// src/input.ts
function browserInputQueue(send, onError) {
  let queue = [];
  let draining = false;
  let cancelled = false;
  async function drain() {
    if (draining || cancelled) return;
    draining = true;
    try {
      while (queue.length && !cancelled) await send(queue.shift());
    } catch (error) {
      queue = [];
      if (!cancelled) onError(error);
    } finally {
      draining = false;
    }
  }
  return {
    push(input) {
      if (cancelled) return;
      const previous = queue.at(-1);
      if (input.type === "move" && previous?.type === "move") queue[queue.length - 1] = input;
      else if (input.type === "wheel" && previous?.type === "wheel") queue[queue.length - 1] = { ...input, deltaX: Number(previous.deltaX ?? 0) + Number(input.deltaX ?? 0), deltaY: Number(previous.deltaY ?? 0) + Number(input.deltaY ?? 0) };
      else queue.push(input);
      void drain();
    },
    cancel() {
      cancelled = true;
      queue = [];
    }
  };
}
function mouseButton(button3) {
  return button3 === 2 ? "right" : button3 === 1 ? "middle" : "left";
}
function clipboardShortcut(event) {
  const key = event.key.toLowerCase();
  if (event.altKey) return null;
  if (event.ctrlKey || event.metaKey) {
    if (key === "c") return "copy";
    if (key === "x") return "cut";
    if (key === "v") return "paste";
    if (key === "insert" && event.ctrlKey && !event.shiftKey) return "copy";
  }
  if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
    if (key === "insert") return "paste";
    if (key === "delete") return "cut";
  }
  return null;
}
async function uploadBrowserFiles(files, chooserId, command, progress, signal) {
  if (!files.length || files.length > 20) throw new Error("Choose between 1 and 20 files.");
  if (files.some((file) => file.size > 100 * 1024 * 1024)) throw new Error("Each file must be at most 100 MiB.");
  const total = files.reduce((sum, file) => sum + file.size, 0);
  let done = 0;
  const uploadIds = [];
  const check = () => {
    if (signal?.aborted) throw new DOMException("Upload cancelled", "AbortError");
  };
  for (const file of files) {
    check();
    const upload = await command("fileUploadBegin", { chooserId, name: file.name, size: file.size });
    uploadIds.push(upload.uploadId);
    for (let offset = 0; offset < file.size; ) {
      check();
      const bytes = new Uint8Array(await file.slice(offset, offset + 128 * 1024).arrayBuffer());
      const data = bytesToBase64(bytes);
      const result = await command("fileUploadChunk", { uploadId: upload.uploadId, offset, data });
      if (result.offset !== offset + bytes.length) throw new Error("Upload offset mismatch.");
      offset = result.offset;
      done += bytes.length;
      progress(done, total);
    }
  }
  check();
  await command("fileUploadCommit", { chooserId, uploadIds });
}
function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
function base64ToBytes(value) {
  const decoded = atob(value);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes;
}

// src/prompts.tsx
import { createElement as createElement5, Fragment, useEffect as useEffect3, useRef as useRef2, useState as useState3 } from "react";
var button = "rounded border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-40";
function BrowserPrompts({ status, controlled, command }) {
  const [promptText, setPromptText] = useState3("");
  const [error, setError] = useState3(null);
  const [busy, setBusy] = useState3(false);
  const [progress, setProgress] = useState3(null);
  const upload = useRef2(null);
  const fileInput = useRef2(null);
  useEffect3(() => {
    setPromptText(status.dialog?.defaultPrompt ?? "");
    setError(null);
  }, [status.dialog?.id, status.dialog?.defaultPrompt]);
  useEffect3(() => {
    setProgress(null);
    return () => {
      upload.current?.abort();
    };
  }, [status.fileChooser?.id]);
  const act = async (action, data) => {
    setBusy(true);
    setError(null);
    try {
      await command(action, data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const permission = status.permissions?.[0];
  const dialog = status.dialog;
  const chooser = status.fileChooser;
  if (!dialog && !permission && !chooser) return null;
  return /* @__PURE__ */ createElement5("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.pageRequest"), className: "absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-3" }, /* @__PURE__ */ createElement5("div", { className: "w-full max-w-md space-y-3 rounded-lg border border-border bg-card p-4 shadow-xl" }, /* @__PURE__ */ createElement5("h2", { className: "text-sm font-medium" }, t("native.pageRequest")), error && /* @__PURE__ */ createElement5("p", { role: "alert", className: "text-xs text-destructive" }, error), !controlled && /* @__PURE__ */ createElement5("p", { className: "text-xs text-muted-foreground" }, t("native.requestControlHint")), dialog ? /* @__PURE__ */ createElement5(Fragment, null, /* @__PURE__ */ createElement5("p", { className: "break-all text-[11px] text-muted-foreground" }, dialog.url), /* @__PURE__ */ createElement5("p", { className: "whitespace-pre-wrap break-words text-sm" }, dialog.message), dialog.type === "prompt" && /* @__PURE__ */ createElement5("input", { autoFocus: true, value: promptText, disabled: !controlled, "aria-label": t("native.dialogAnswer"), onChange: (event) => setPromptText(event.target.value), className: "w-full rounded border border-input bg-field-page px-2 py-1.5 text-sm [@media_(pointer:coarse)]:text-[16px]" }), /* @__PURE__ */ createElement5("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement5("button", { type: "button", className: button, disabled: !controlled || busy, onClick: () => void act("dialogRespond", { dialogId: dialog.id, accept: false }) }, t("native.cancel")), /* @__PURE__ */ createElement5("button", { type: "button", className: button, disabled: !controlled || busy, onClick: () => void act("dialogRespond", { dialogId: dialog.id, accept: true, promptText }) }, t("native.accept")))) : permission ? /* @__PURE__ */ createElement5(Fragment, null, /* @__PURE__ */ createElement5("p", { className: "break-all text-xs font-medium" }, permission.origin), /* @__PURE__ */ createElement5("p", { className: "text-sm" }, t("native.permissionRequest", { permission: permission.permission })), permission.hostDevices && /* @__PURE__ */ createElement5("p", { className: "rounded bg-muted p-2 text-xs" }, t("native.hostDevices", { devices: permission.mediaTypes?.join(", ") || permission.permission })), /* @__PURE__ */ createElement5("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement5("button", { type: "button", className: button, disabled: !controlled || busy, onClick: () => void act("permissionRespond", { permissionId: permission.id, allow: false }) }, t("native.deny")), /* @__PURE__ */ createElement5("button", { type: "button", className: button, disabled: !controlled || busy, onClick: () => void act("permissionRespond", { permissionId: permission.id, allow: true }) }, t("native.allow")))) : chooser ? /* @__PURE__ */ createElement5(Fragment, null, /* @__PURE__ */ createElement5("p", { className: "text-xs" }, t("native.uploadHint")), /* @__PURE__ */ createElement5("input", { ref: fileInput, type: "file", multiple: chooser.multiple, disabled: !controlled || busy, "aria-label": t("native.chooseFiles"), className: "w-full text-xs", onChange: (event) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    const controller = new AbortController();
    upload.current = controller;
    setBusy(true);
    setError(null);
    void uploadBrowserFiles(files, chooser.id, command, (done, total) => setProgress({ done, total }), controller.signal).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    }).finally(() => {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    });
  } }), progress && /* @__PURE__ */ createElement5("div", null, /* @__PURE__ */ createElement5("progress", { className: "w-full", value: progress.done, max: Math.max(1, progress.total) }), /* @__PURE__ */ createElement5("p", { className: "text-[11px] text-muted-foreground" }, Math.round(progress.done / Math.max(1, progress.total) * 100), "%")), /* @__PURE__ */ createElement5("div", { className: "flex justify-end" }, /* @__PURE__ */ createElement5("button", { type: "button", className: button, disabled: !controlled, onClick: () => {
    upload.current?.abort();
    void act("fileUploadCancel", { chooserId: chooser.id });
  } }, t("native.cancel")))) : null));
}

// src/remote-surface.tsx
import { createElement as createElement6, useEffect as useEffect4, useRef as useRef3 } from "react";
import { BrowserSurfaceSlot } from "@timon/system";
function BrowserRemoteSurface({ surface, video, overlay, controlled, blocked, running, viewport, screenshot, useScreenshot, agentPointer = null, dragTouch, sendInput, children, onClipboard }) {
  const press = useRef3(null);
  const cursor = useRef3(null);
  const previousClick = useRef3({ x: -100, y: -100, at: 0, count: 0 });
  const frame = () => useScreenshot ? screenshot ?? viewport : video.current?.videoWidth ? { width: video.current.videoWidth, height: video.current.videoHeight } : viewport;
  const point = (x, y, clamp = false) => {
    const bounds = surface.current?.getBoundingClientRect();
    if (!bounds) return null;
    const source = frame();
    const mapped = browserPointer(x, y, bounds, viewport, source);
    if (mapped || !clamp) return mapped;
    const scale = Math.min(bounds.width / source.width, bounds.height / source.height);
    const left = bounds.left + (bounds.width - source.width * scale) / 2;
    const top = bounds.top + (bounds.height - source.height * scale) / 2;
    return { x: Math.min(viewport.width - 1, Math.max(0, Math.floor((x - left) / (source.width * scale) * viewport.width))), y: Math.min(viewport.height - 1, Math.max(0, Math.floor((y - top) / (source.height * scale) * viewport.height))) };
  };
  const interactive = !overlay && controlled && !blocked && running;
  const clipboardReady = !overlay && !blocked && running;
  const hideCursor = () => {
    if (cursor.current) cursor.current.style.visibility = "hidden";
    if (surface.current) surface.current.style.cursor = "";
  };
  const updateCursor = (event) => {
    if (!interactive || event.pointerType === "touch" || !point(event.clientX, event.clientY)) {
      hideCursor();
      return;
    }
    const bounds = surface.current.getBoundingClientRect();
    surface.current.style.cursor = "none";
    if (cursor.current) {
      cursor.current.style.transform = `translate(${event.clientX - bounds.left}px, ${event.clientY - bounds.top}px)`;
      cursor.current.style.visibility = "visible";
    }
  };
  useEffect4(() => {
    hideCursor();
  }, [interactive, useScreenshot]);
  const layers = {
    native: overlay,
    blocked: blocked || !running,
    viewport,
    toPage: (x, y) => point(x, y),
    toSurface: (rect) => {
      const bounds = surface.current?.getBoundingClientRect();
      return bounds ? browserRectOnSurface(rect, bounds, viewport, frame()) : null;
    }
  };
  const taken = (event) => {
    if (!event.defaultPrevented) return false;
    hideCursor();
    return true;
  };
  const inLayer = (event) => event.target !== event.currentTarget && !!event.target.closest?.("[data-browser-surface]");
  const notTheSurface = (event) => event.target !== event.currentTarget;
  return /* @__PURE__ */ createElement6(
    "div",
    {
      ref: surface,
      tabIndex: interactive ? 0 : -1,
      "aria-label": t("native.page"),
      className: "relative min-h-0 flex-1 touch-none overflow-hidden bg-black outline-none",
      onPointerEnter: updateCursor,
      onPointerLeave: hideCursor,
      onBlur: hideCursor,
      onContextMenu: (event) => event.preventDefault(),
      onPointerDown: (event) => {
        if (taken(event)) return;
        if (inLayer(event)) {
          hideCursor();
          return;
        }
        updateCursor(event);
        if (!interactive) return;
        const mapped = point(event.clientX, event.clientY);
        if (!mapped) return;
        event.preventDefault();
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        const last = previousClick.current;
        const count = event.button === 0 && Date.now() - last.at < 500 && Math.hypot(mapped.x - last.x, mapped.y - last.y) < 6 ? Math.min(2, last.count + 1) : 1;
        const button3 = mouseButton(event.button);
        const remoteDown = event.pointerType !== "touch" || dragTouch;
        press.current = { x: event.clientX, y: event.clientY, originalX: event.clientX, originalY: event.clientY, moved: false, pointerId: event.pointerId, button: button3, count, remoteDown };
        if (remoteDown) sendInput({ type: "down", ...mapped, button: button3, buttons: event.buttons, clickCount: count, modifiers: browserModifiers(event) });
      },
      onPointerMove: (event) => {
        if (taken(event)) return;
        if (inLayer(event)) {
          hideCursor();
          return;
        }
        updateCursor(event);
        if (!interactive) return;
        const down = press.current;
        const mapped = point(event.clientX, event.clientY, !!down);
        if (!mapped) return;
        if (down && Math.hypot(event.clientX - down.originalX, event.clientY - down.originalY) > 5) down.moved = true;
        if (event.pointerType === "touch" && down && !down.remoteDown) {
          if (Math.hypot(event.clientX - down.originalX, event.clientY - down.originalY) > 5 || down.moved) {
            down.moved = true;
            sendInput({ type: "wheel", ...mapped, deltaX: down.x - event.clientX, deltaY: down.y - event.clientY });
            down.x = event.clientX;
            down.y = event.clientY;
          }
        } else {
          const buttons = event.buttons | (down?.remoteDown ? { left: 1, right: 2, middle: 4 }[down.button] : 0);
          sendInput({ type: "move", ...mapped, buttons, button: down?.button ?? (buttons ? mouseButton(buttons & 2 ? 2 : buttons & 4 ? 1 : 0) : "none"), modifiers: browserModifiers(event) });
        }
      },
      onPointerUp: (event) => {
        if (taken(event)) return;
        if (inLayer(event) && !press.current) return;
        const down = press.current;
        press.current = null;
        if (!interactive || !down || down.pointerId !== event.pointerId) return;
        const mapped = point(event.clientX, event.clientY, down.remoteDown);
        if (!mapped) return;
        if (down.remoteDown) sendInput({ type: "up", ...mapped, button: down.button, buttons: 0, clickCount: down.count, modifiers: browserModifiers(event) });
        else if (!down.moved) sendInput({ type: "click", ...mapped, button: down.button, clickCount: down.count });
        if (!down.moved) previousClick.current = { ...mapped, at: Date.now(), count: down.count };
      },
      onPointerCancel: (event) => {
        const down = press.current;
        press.current = null;
        if (interactive && down?.remoteDown) {
          const mapped = point(event.clientX, event.clientY, true);
          if (mapped) sendInput({ type: "up", ...mapped, button: down.button, buttons: 0 });
        }
      },
      onWheel: (event) => {
        if (!interactive) return;
        const mapped = point(event.clientX, event.clientY);
        if (mapped) sendInput({ type: "wheel", ...mapped, deltaX: event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.height : 1), deltaY: event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.height : 1) });
      },
      onKeyDown: (event) => {
        if (!interactive || notTheSurface(event) || event.nativeEvent.isComposing) return;
        if (clipboardShortcut(event)) return;
        event.preventDefault();
        sendInput(event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey ? { type: "text", text: event.key } : { type: "key", key: event.key, modifiers: browserModifiers(event) });
      },
      onPaste: (event) => {
        if (!clipboardReady || event.target !== event.currentTarget) return;
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain");
        if (text) onClipboard({ kind: "paste", text });
      },
      onCopy: (event) => {
        if (!clipboardReady || event.target !== event.currentTarget) return;
        event.preventDefault();
        onClipboard({ kind: "copy" });
      },
      onCut: (event) => {
        if (!clipboardReady || event.target !== event.currentTarget) return;
        event.preventDefault();
        onClipboard({ kind: "cut" });
      }
    },
    /* @__PURE__ */ createElement6("video", { ref: video, playsInline: true, autoPlay: true, disablePictureInPicture: true, disableRemotePlayback: true, className: `pointer-events-none absolute inset-0 h-full w-full object-contain ${overlay || useScreenshot || !running ? "hidden" : ""}` }),
    !overlay && useScreenshot && screenshot && running && /* @__PURE__ */ createElement6("img", { alt: t("native.page"), draggable: false, src: `data:${screenshot.mimeType};base64,${screenshot.data}`, className: "pointer-events-none absolute inset-0 h-full w-full select-none object-contain" }),
    /* @__PURE__ */ createElement6("svg", { ref: cursor, "data-browser-cursor": true, "aria-hidden": "true", width: "18", height: "24", viewBox: "0 0 18 24", className: "pointer-events-none absolute left-0 top-0 z-10", style: { visibility: "hidden" } }, /* @__PURE__ */ createElement6("path", { d: "M1 1L1 19L5.5 14.5L9 22L12.5 20.5L9 13L16 13Z", fill: "white", stroke: "black", strokeWidth: "1.5", strokeLinejoin: "round" })),
    agentPointer && !overlay && running && viewport.width > 0 && viewport.height > 0 && /* @__PURE__ */ createElement6("div", { "aria-hidden": true, className: "pointer-events-none absolute inset-0 z-10 flex items-center justify-center [container-type:size]" }, /* @__PURE__ */ createElement6("div", { className: "relative", style: { width: `min(100cqw, calc(100cqh * ${viewport.width / viewport.height}))`, aspectRatio: `${viewport.width} / ${viewport.height}` } }, /* @__PURE__ */ createElement6(
      "svg",
      {
        "data-browser-agent-pointer": true,
        width: "18",
        height: "24",
        viewBox: "0 0 18 24",
        className: "absolute transition-[left,top] duration-200 ease-linear motion-reduce:transition-none",
        style: { left: `${Math.min(100, Math.max(0, agentPointer.x / viewport.width * 100))}%`, top: `${Math.min(100, Math.max(0, agentPointer.y / viewport.height * 100))}%` }
      },
      /* @__PURE__ */ createElement6("path", { d: "M1 1L1 19L5.5 14.5L9 22L12.5 20.5L9 13L16 13Z", className: "fill-primary", stroke: "white", strokeWidth: "1.5", strokeLinejoin: "round" })
    ))),
    /* @__PURE__ */ createElement6(BrowserSurfaceSlot, { value: layers }),
    children
  );
}

// src/use-media.ts
import { useEffect as useEffect5, useRef as useRef4, useState as useState4 } from "react";

// src/media-formats.ts
var ENCODED_AUDIO_TYPES = [
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  // Chromium has no AAC encoder on Linux: MP4 with Opus is the only MP4 a Linux host records with sound.
  "video/mp4;codecs=avc1.42E01E,opus",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2"
];
var ENCODED_VIDEO_TYPES = ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/mp4;codecs=avc1.42E01E"];
function encodedMimeTypes(audio, isTypeSupported) {
  const candidates = audio ? [...ENCODED_AUDIO_TYPES, ...ENCODED_VIDEO_TYPES] : ENCODED_VIDEO_TYPES;
  return candidates.filter((type) => isTypeSupported(type));
}

// src/use-media.ts
var initial = { phase: "idle", transport: null, error: null, stats: "", autoplayBlocked: false };
function eventUntil(target, event, ready, signal, timeout) {
  if (ready()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      clearTimeout(timer);
      target.removeEventListener(event, check);
      signal.removeEventListener("abort", cancel);
      error ? reject(error) : resolve();
    };
    const check = () => {
      if (ready()) finish();
    };
    const cancel = () => finish(new DOMException("Media closed", "AbortError"));
    const timer = setTimeout(() => finish(new Error("Video connection timed out")), timeout);
    target.addEventListener(event, check);
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
  });
}
function useBrowserMedia(videoRef, enabled, profileId, tabId, audio, command, revision) {
  const [state, setState] = useState4(initial);
  const closedSession = useRef4(Promise.resolve());
  useEffect5(() => {
    const element = videoRef.current;
    if (!enabled || !profileId || !tabId || !element) {
      setState(initial);
      return;
    }
    const video = element;
    const abort = new AbortController();
    let peer = null;
    let mediaId = null;
    let objectUrl = null;
    let renew = null;
    let statsTimer = null;
    let watchdog = null;
    let offerPending = null;
    let startPending = null;
    let mse = null;
    let fallbackStarted = false;
    const patch = (value) => {
      if (!abort.signal.aborted) setState((old) => ({ ...old, ...value }));
    };
    const stopSession = () => {
      const id = mediaId;
      mediaId = null;
      if (renew) {
        clearInterval(renew);
        renew = null;
      }
      if (id) closedSession.current = closedSession.current.then(async () => {
        await command("mediaStop", { mediaId: id }).catch(() => {
        });
      });
      return closedSession.current;
    };
    const renewSession = (id) => {
      if (abort.signal.aborted) {
        void command("mediaStop", { mediaId: id }).catch(() => {
        });
        return;
      }
      mediaId = id;
      if (renew) clearInterval(renew);
      renew = setInterval(() => {
        void command("mediaRenew", { mediaId: id }).catch((err) => {
          if (watchdog) {
            clearInterval(watchdog);
            watchdog = null;
          }
          if (statsTimer) {
            clearInterval(statsTimer);
            statsTimer = null;
          }
          peer?.close();
          void stopSession();
          patch({ phase: "error", error: err.message });
        });
      }, 2e4);
    };
    const play = () => {
      const attempt = video.play();
      void attempt?.catch(() => patch({ autoplayBlocked: true }));
    };
    video.muted = !audio;
    patch({ phase: "connecting", error: null, stats: "", transport: null, autoplayBlocked: false });
    async function encoded() {
      if (fallbackStarted || abort.signal.aborted) return;
      fallbackStarted = true;
      peer?.close();
      peer = null;
      if (watchdog) {
        clearInterval(watchdog);
        watchdog = null;
      }
      const pending = offerPending;
      if (pending) {
        const offered = await pending.catch(() => null);
        if (offered && mediaId !== offered.mediaId) await command("mediaStop", { mediaId: offered.mediaId }).catch(() => {
        });
      }
      await stopSession();
      if (abort.signal.aborted) return;
      if (statsTimer) {
        clearInterval(statsTimer);
        statsTimer = null;
      }
      patch({ phase: "connecting", transport: "https", stats: "" });
      try {
        const MediaSourceConstructor = globalThis.MediaSource ?? globalThis.ManagedMediaSource;
        if (!MediaSourceConstructor) throw new Error("This browser does not support live video playback.");
        const supportedMimeTypes = encodedMimeTypes(audio, (type) => MediaSourceConstructor.isTypeSupported(type));
        if (!supportedMimeTypes.length) throw new Error("This browser does not support the available live video formats.");
        startPending = command("mediaStart", { audio, supportedMimeTypes });
        const result = await startPending;
        startPending = null;
        renewSession(result.mediaId);
        if (abort.signal.aborted) return;
        if (!MediaSourceConstructor.isTypeSupported(result.mimeType)) throw new Error(`Unsupported video format: ${result.mimeType}`);
        mse = new MediaSourceConstructor();
        video.srcObject = null;
        objectUrl = URL.createObjectURL(mse);
        video.src = objectUrl;
        await eventUntil(mse, "sourceopen", () => mse?.readyState === "open", abort.signal, 8e3);
        if (abort.signal.aborted) return;
        const buffer = mse.addSourceBuffer(result.mimeType);
        let sequence = -1;
        let bytes = 0;
        let statsAt = Date.now();
        const updateBuffer = (operation) => new Promise((resolve, reject) => {
          const cleanup = () => {
            buffer.removeEventListener("updateend", done);
            buffer.removeEventListener("error", failed);
            abort.signal.removeEventListener("abort", cancelled);
          };
          const done = () => {
            cleanup();
            resolve();
          };
          const failed = () => {
            cleanup();
            reject(new Error("Video decoder rejected a segment"));
          };
          const cancelled = () => {
            cleanup();
            reject(new DOMException("Media closed", "AbortError"));
          };
          buffer.addEventListener("updateend", done, { once: true });
          buffer.addEventListener("error", failed, { once: true });
          abort.signal.addEventListener("abort", cancelled, { once: true });
          try {
            operation();
          } catch (err) {
            cleanup();
            reject(err);
          }
        });
        while (!abort.signal.aborted) {
          const chunk = await command("mediaRead", { mediaId: result.mediaId });
          if (abort.signal.aborted) break;
          if (chunk.eof) throw new Error("Video stream ended.");
          if (!chunk.data) continue;
          if (chunk.sequence !== sequence + 1) throw new Error("Video stream lost a segment. Reconnect to continue.");
          sequence = chunk.sequence;
          const data = base64ToBytes(chunk.data);
          bytes += data.byteLength;
          if (buffer.buffered.length && video.currentTime > 15) {
            const from = buffer.buffered.start(0);
            const until = Math.max(0, video.currentTime - 10);
            if (until > from) await updateBuffer(() => buffer.remove(from, until));
          }
          await updateBuffer(() => buffer.appendBuffer(data));
          if (buffer.buffered.length) {
            const end = buffer.buffered.end(buffer.buffered.length - 1);
            if (end - video.currentTime > 2) video.currentTime = Math.max(buffer.buffered.start(0), end - 0.4);
            patch({ phase: "live", error: null });
            play();
            if (Date.now() - statsAt >= 1e3) {
              patch({ stats: `${Math.round(bytes * 8 / (Date.now() - statsAt))} kb/s · ${Math.max(0, end - video.currentTime).toFixed(1)} s` });
              statsAt = Date.now();
              bytes = 0;
            }
          }
        }
      } catch (err) {
        if (!abort.signal.aborted) {
          await stopSession();
          patch({ phase: "error", error: err.message });
        }
      }
    }
    async function rtc() {
      try {
        await closedSession.current;
        if (abort.signal.aborted) return;
        if (typeof RTCPeerConnection === "undefined") throw new Error("WebRTC unavailable");
        peer = new RTCPeerConnection({ iceServers: [] });
        const activePeer = peer;
        const stream = new MediaStream();
        peer.addTransceiver("video", { direction: "recvonly" });
        if (audio) peer.addTransceiver("audio", { direction: "recvonly" });
        peer.ontrack = (event) => {
          stream.addTrack(event.track);
          if (!abort.signal.aborted) {
            video.srcObject = stream;
            play();
          }
        };
        peer.onconnectionstatechange = () => {
          if (activePeer.connectionState === "failed") void encoded();
        };
        await peer.setLocalDescription(await peer.createOffer());
        await eventUntil(peer, "icegatheringstatechange", () => activePeer.iceGatheringState === "complete", abort.signal, 4e3);
        if (abort.signal.aborted) return;
        offerPending = command("mediaOffer", { offer: peer.localDescription?.toJSON(), audio });
        const result = await offerPending;
        offerPending = null;
        if (abort.signal.aborted || fallbackStarted) {
          await command("mediaStop", { mediaId: result.mediaId }).catch(() => {
          });
          return;
        }
        renewSession(result.mediaId);
        await peer.setRemoteDescription(result.answer);
        await eventUntil(peer, "connectionstatechange", () => activePeer.connectionState === "connected", abort.signal, 8e3);
        if (abort.signal.aborted || fallbackStarted) return;
        patch({ phase: "live", transport: "webrtc", error: null });
        const connectedAt = Date.now();
        let disconnectedAt = 0;
        let decoded = false;
        watchdog = setInterval(() => {
          if (video.videoWidth > 0 && video.readyState >= 2) decoded = true;
          if (activePeer.connectionState === "disconnected") disconnectedAt ||= Date.now();
          else disconnectedAt = 0;
          if (!decoded && Date.now() - connectedAt > 1e4 || disconnectedAt && Date.now() - disconnectedAt > 5e3) void encoded();
        }, 1e3);
        let previous = { at: performance.now(), bytes: 0 };
        statsTimer = setInterval(() => {
          void activePeer.getStats().then((report) => {
            report.forEach((row) => {
              if (row.type === "inbound-rtp" && (row.kind === "video" || row.mediaType === "video")) {
                const at = performance.now();
                const rate = Math.max(0, Math.round((Number(row.bytesReceived) - previous.bytes) * 8 / Math.max(1, at - previous.at)));
                previous = { at, bytes: Number(row.bytesReceived) };
                patch({ stats: `${Math.round(Number(row.framesPerSecond ?? 0))} fps · ${rate} kb/s` });
              }
            });
          }).catch(() => {
          });
        }, 2e3);
      } catch {
        if (!abort.signal.aborted) await encoded();
      }
    }
    void rtc();
    return () => {
      abort.abort();
      if (renew) clearInterval(renew);
      if (statsTimer) clearInterval(statsTimer);
      if (watchdog) clearInterval(watchdog);
      peer?.close();
      void stopSession();
      const pending = offerPending ?? startPending;
      if (pending) closedSession.current = closedSession.current.then(async () => {
        const result = await pending.catch(() => null);
        if (result) await command("mediaStop", { mediaId: result.mediaId }).catch(() => {
        });
      });
      video.srcObject = null;
      video.removeAttribute("src");
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [enabled, profileId, tabId, audio, command, revision, videoRef]);
  return { ...state, resume: () => {
    void videoRef.current?.play().then(() => setState((old) => ({ ...old, autoplayBlocked: false }))).catch((err) => setState((old) => ({ ...old, autoplayBlocked: true, error: err.message })));
  } };
}

// src/view.tsx
var button2 = "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";
var menuButton = "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs hover:bg-muted disabled:opacity-40";
var field = "min-w-0 rounded-md border border-input bg-field-page px-2 py-1.5 text-xs [@media_(pointer:coarse)]:text-[16px]";
function useNativeBrowserCapability() {
  const [provider, setProvider] = useState5("checking");
  const [error, setError] = useState5(null);
  const [attempt, setAttempt] = useState5(0);
  useEffect6(() => {
    const controller = new AbortController();
    setError(null);
    void nativeBrowserRequest4("capabilities", void 0, controller.signal).then((value) => {
      if (controller.signal.aborted) return;
      if (value.available) setProvider("native");
      else {
        setProvider("checking");
        setError(apiErrorMessageOrNull(value.refusal) || value.reason || t("native.unavailable"));
      }
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [attempt]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { available: provider === "native", error, retry };
}
function NativeBrowserView({ agent, visible, available, capabilityError, retryCapability, display, onDisplay, placement, trackPosition = false }) {
  const workspace = useWorkspaceLayout();
  const [narrow, setNarrow] = useState5(false);
  const chat = useChatConversation(agent);
  const mission = chat?.missionId ?? null;
  const conversation = useMemo(() => chat ? { agent, mission: chat.missionId, ...chat.missionId ? {} : { fresh: true } } : { agent, mission: null }, [agent, chat]);
  const conversationRef = useRef5(conversation);
  conversationRef.current = conversation;
  const bindingKey = JSON.stringify([workspace.owner, agent, mission, workspace.project]);
  const [missionForeign, setMissionForeign] = useState5(false);
  const missionBound = !!mission && !missionForeign;
  const [loadedBinding, setLoadedBinding] = useState5(null);
  const [boundProfile, setProfile] = useState5(null);
  const profile = loadedBinding === bindingKey ? boundProfile : null;
  const [profiles, setProfiles] = useState5([]);
  const [boundStatus, setStatus] = useState5(null);
  const status = loadedBinding === bindingKey ? boundStatus : null;
  const [clientId] = useState5(() => crypto.randomUUID());
  const [lane, setLane] = useState5(MAIN_BROWSER_LANE);
  const watchingLane = lane !== MAIN_BROWSER_LANE;
  const [missionLane, setMissionLane] = useState5(null);
  const [declinedLane, setDeclinedLane] = useState5(null);
  const [laneStreamFailed, setLaneStreamFailed] = useState5(null);
  const lastGesture = useRef5(0);
  const [laneNotice, setLaneNotice] = useState5(null);
  useEffect6(() => {
    if (!laneNotice) return;
    const timer = setTimeout(() => setLaneNotice(null), 6e3);
    return () => clearTimeout(timer);
  }, [laneNotice]);
  const mainCommand = useCallback((id, action, data = {}, signal) => nativeBrowserCommand(id, action, { ...data, clientId }, signal), [clientId]);
  const browserCommand = useCallback((id, action, data = {}, signal) => nativeBrowserCommand(id, action, laneCommandInput(action, lane, { ...data, clientId }), signal), [clientId, lane]);
  const [error, setError] = useState5(null);
  const [busy, setBusy] = useState5(false);
  const [revision, setRevision] = useState5(0);
  const [failedNativeBinding, setFailedNativeBinding] = useState5(null);
  const [shot, setShot] = useState5(null);
  const [frozen, setFrozen] = useState5(null);
  const [url, setUrl] = useState5("");
  const [textInput, setTextInput] = useState5("");
  const [newProfileName, setNewProfileName] = useState5("");
  const [creating, setCreating] = useState5(false);
  const [area, setArea] = useState5({ x: 0, y: 0, width: 0, height: 0 });
  const surface = useRef5(null);
  const nativeViewRef = useRef5(false);
  const measureSurface = useCallback(() => {
    const rect = surface.current?.getBoundingClientRect();
    if (!rect) return null;
    const next = browserPanelBounds(rect, { width: window.innerWidth, height: window.innerHeight }, nativeViewRef.current ? cachedUiZoom() : 1);
    setArea((old) => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    return next;
  }, []);
  const video = useRef5(null);
  const [audioEnabled, setAudioEnabled] = useState5(false);
  const [screenshotMode, setScreenshotMode] = useState5(false);
  const [mediaRevision, setMediaRevision] = useState5(0);
  const [dragTouch, setDragTouch] = useState5(false);
  const [drawer, setDrawer] = useState5(null);
  const pluginDrawer = drawer?.startsWith(PLUGIN_DRAWER_PREFIX) ? drawer.slice(PLUGIN_DRAWER_PREFIX.length) : null;
  const pluginDrawerEntry = useSlotEntry(BROWSER_DRAWER_SLOT, pluginDrawer ?? "");
  useEffect6(() => {
    if (pluginDrawer && !pluginDrawerEntry) setDrawer(null);
  }, [pluginDrawer, pluginDrawerEntry]);
  const [clipboardText, setClipboardText] = useState5("");
  const [clipboardWaiting, setClipboardWaiting] = useState5(false);
  const [clipboardNotice, setClipboardNotice] = useState5(null);
  useEffect6(() => {
    if (!clipboardNotice || drawer) return;
    const timer = setTimeout(() => setClipboardNotice(null), 6e3);
    return () => clearTimeout(timer);
  }, [clipboardNotice, drawer]);
  useEffect6(() => {
    if (drawer !== "clipboard") return;
    return () => setClipboardNotice(null);
  }, [drawer]);
  const optionsTrigger = useRef5(null);
  useEffect6(() => {
    if (!drawer) return;
    const close = (event) => {
      if (event.key === "Escape") {
        setDrawer(null);
        optionsTrigger.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [drawer]);
  const nativeViewQueue = useRef5(Promise.resolve());
  const hostAudioProfile = useRef5(null);
  const reattach = useRef5(null);
  const queueNativeView = useCallback((operation) => {
    const next = nativeViewQueue.current.catch(() => {
    }).then(async () => {
      await operation();
    });
    nativeViewQueue.current = next;
    return next;
  }, []);
  const keepView = useRef5(null);
  const presentedSize = useRef5(null);
  const unmounted = useRef5(false);
  useEffect6(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);
  const leaveNativeView = useCallback(async (bridge) => {
    presentedSize.current = null;
    const frame = detachedFrame(await bridge.detach());
    if (!unmounted.current) setFrozen(frame);
  }, []);
  const muteOwnedHostAudio = useCallback((profileId) => queueNativeView(async () => {
    if (hostAudioProfile.current !== profileId) return;
    hostAudioProfile.current = null;
    await browserCommand(profileId, "audio", { muted: true });
  }), [browserCommand, queueNativeView]);
  const commandEpoch = useRef5(0);
  const controlled = status?.control?.holder === "you";
  const electron = !!desktopBridge()?.browser && activeMachineId() === LOCAL_MACHINE_ID && failedNativeBinding !== bindingKey;
  useLayoutEffect(() => {
    nativeViewRef.current = electron;
  }, [electron]);
  useEffect6(() => {
    measureSurface();
    if (!electron) return;
    void readUiZoom().then(() => {
      measureSurface();
    });
    return subscribeUiZoom(() => {
      measureSurface();
    });
  }, [electron, measureSurface]);
  const mobileViewport = display === "mobile" || display === "auto" && narrow && !electron;
  const viewport = display === "desktop" ? DESKTOP_RES : { width: Math.min(display === "mobile" ? 430 : 3840, Math.max(240, area.width)), height: Math.min(2160, Math.max(240, area.height)) };
  const islandDragging = useIslandGesture();
  const appCovered = useNativeViewsCovered();
  const underPopup = useIslandUnderPopup();
  const modal = !!drawer || !!status?.dialog || !!status?.fileChooser || !!status?.permissions?.length || !!status?.contextMenu || electron && (islandDragging || appCovered || underPopup);
  const overlay = !watchingLane && controlled && !modal && electron && display !== "desktop" && viewport.width === area.width && viewport.height === area.height;
  const useShots = screenshotMode || watchingLane && laneStreamFailed === lane;
  const overlayRef = useRef5(overlay);
  overlayRef.current = overlay;
  const mediaEnabled = visible && !!status?.running && !overlay && !useShots && !modal;
  const mediaAllowed = useRef5(mediaEnabled);
  mediaAllowed.current = mediaEnabled;
  keepView.current = visible && profile && status?.running && overlay && area.width && area.height ? profile.id : null;
  const currentProfileId = useRef5(null);
  currentProfileId.current = profile?.id ?? null;
  const currentBindingKey = useRef5(bindingKey);
  currentBindingKey.current = bindingKey;
  const execute = useCallback(async (action, data = {}) => {
    if (!profile || currentProfileId.current !== profile.id || currentBindingKey.current !== bindingKey) throw new Error("Browser profile changed.");
    return browserCommand(profile.id, action, data);
  }, [profile, bindingKey, browserCommand]);
  const mediaCommand = useCallback(async (action, data = {}) => {
    if (!profile) throw new Error("Browser profile unavailable.");
    if (action === "mediaOffer" || action === "mediaStart") {
      await nativeViewQueue.current.catch(() => {
      });
      if (!mediaAllowed.current) throw new DOMException("Browser presentation paused", "AbortError");
    }
    return browserCommand(profile.id, action, data);
  }, [profile, browserCommand]);
  const viewportRevision = `${mediaRevision}:${status?.width}:${status?.height}:${status?.mobile}`;
  const media = useBrowserMedia(video, mediaEnabled, profile?.id ?? null, status?.activeTabId ?? null, audioEnabled, mediaCommand, viewportRevision);
  const streamTriedOn = useRef5(null);
  useEffect6(() => {
    if (media.phase === "connecting") streamTriedOn.current = lane;
    else if (media.phase === "error" && watchingLane && streamTriedOn.current === lane) setLaneStreamFailed(lane);
  }, [watchingLane, media.phase, lane]);
  const queuedInput = useMemo(() => browserInputQueue(({ tabId, ...event }) => execute("input", tabId ? { event, tabId } : { event }), (err) => {
    if (err.code !== "browser_tab_changed") setError(err.message);
  }), [execute]);
  useEffect6(() => () => queuedInput.cancel(), [queuedInput]);
  useEffect6(() => {
    const resize = () => setNarrow(window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches);
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect6(() => {
    if (!visible || !available || !workspace.owner) return;
    const controller = new AbortController();
    setLoadedBinding(bindingKey);
    setFailedNativeBinding(null);
    setBusy(true);
    setError(null);
    setProfile(null);
    setStatus(null);
    setShot(null);
    setFrozen(null);
    setTextInput("");
    setCreating(false);
    setDrawer(null);
    setClipboardText("");
    setClipboardNotice(null);
    setClipboardWaiting(false);
    setScreenshotMode(false);
    setMissionForeign(false);
    setLane(MAIN_BROWSER_LANE);
    setLaneNotice(null);
    setMissionLane(null);
    setDeclinedLane(null);
    setLaneStreamFailed(null);
    const query = new URLSearchParams({ agent });
    if (mission) query.set("mission", mission);
    if (workspace.project) query.set("project", workspace.project);
    void (async () => {
      const [resolved, catalogue] = await Promise.all([
        nativeBrowserRequest4(`resolve?${query}`, void 0, controller.signal),
        nativeBrowserRequest4("profiles", void 0, controller.signal)
      ]);
      if (controller.signal.aborted) return;
      setProfiles(catalogue.profiles);
      setProfile(resolved.profile);
      setMissionForeign(resolved.missionForeign === true);
      setMissionLane(typeof resolved.lane === "string" && resolved.lane !== MAIN_BROWSER_LANE ? resolved.lane : null);
      if (resolved.profile) {
        const result = await mainCommand(resolved.profile.id, "start", {}, controller.signal);
        if (!controller.signal.aborted) setStatus(result);
      }
    })().catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => controller.abort();
  }, [visible, available, workspace.owner, workspace.project, agent, mission, bindingKey, revision, mainCommand]);
  const [placed, setPlaced] = useState5(false);
  useEffect6(() => {
    if (placement) {
      setPlaced(true);
      measureSurface();
    }
  }, [placement, measureSurface]);
  useEffect6(() => {
    if (!visible || !surface.current) return;
    measureSurface();
    const observer = new ResizeObserver(measureSurface);
    observer.observe(surface.current);
    window.addEventListener("resize", measureSurface);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measureSurface);
    };
  }, [visible, placed, busy, profile?.id, measureSurface]);
  useEffect6(() => {
    if (!visible || !trackPosition) return;
    const timer = setInterval(measureSurface, 400);
    return () => clearInterval(timer);
  }, [visible, trackPosition, measureSurface]);
  useEffect6(() => {
    if (!visible || !profile || !status?.running || !controlled || modal || watchingLane || !area.width || !area.height) return;
    let cancelled = false;
    let refresh;
    const bridge = desktopBridge()?.browser;
    const stillMeasured = () => !cancelled && JSON.stringify(measureSurface()) === JSON.stringify(area);
    const attach = async () => {
      if (!overlay || !bridge || !stillMeasured()) return;
      const result = await browserCommand(profile.id, "presentation");
      const scheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
      if (!stillMeasured()) return;
      try {
        const shown = await bridge.attach({ profileId: profile.id, viewToken: result.viewToken, bounds: area, conversation: conversationRef.current, locale: getLocale(), scheme });
        if (shown && typeof shown === "object" && "attached" in shown && shown.attached === false) {
          if (stillMeasured()) setFailedNativeBinding(bindingKey);
        } else presentedSize.current = { width: area.width, height: area.height };
      } catch {
        if (stillMeasured()) setFailedNativeBinding(bindingKey);
      }
    };
    reattach.current = () => queueNativeView(attach);
    void queueNativeView(async () => {
      if (!stillMeasured()) return;
      const size = presentedSize.current;
      if (bridge && size && (size.width !== viewport.width || size.height !== viewport.height)) await leaveNativeView(bridge);
      await browserCommand(profile.id, "resize", { ...viewport, mobile: mobileViewport });
      await attach();
    }).then(() => {
      if (!cancelled && overlay) refresh = setInterval(() => {
        void queueNativeView(attach).catch((err) => {
          if (stillMeasured()) setError(err.message);
        });
      }, 25e3);
    }).catch((err) => {
      if (stillMeasured()) setError(err.message);
    });
    return () => {
      cancelled = true;
      reattach.current = null;
      if (refresh) clearInterval(refresh);
      if (!overlay || !bridge) return;
      void queueNativeView(async () => {
        if (!unmounted.current && keepView.current === profile.id) return;
        await leaveNativeView(bridge);
      }).catch(() => {
      });
    };
  }, [visible, profile?.id, status?.running, controlled, modal, watchingLane, area.x, area.y, area.width, area.height, overlay, mobileViewport, viewport.width, viewport.height, browserCommand, queueNativeView, leaveNativeView, measureSurface, bindingKey]);
  const conversationKey = `${conversation.agent}|${conversation.mission ?? ""}|${"fresh" in conversation ? "fresh" : ""}`;
  useEffect6(() => {
    void reattach.current?.().catch(() => {
    });
  }, [conversationKey]);
  useEffect6(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void reattach.current?.().catch(() => {
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  useEffect6(() => {
    if (!visible || !profile || !overlay || !audioEnabled) return;
    let cancelled = false;
    void queueNativeView(async () => {
      if (cancelled) return;
      hostAudioProfile.current = profile.id;
      await browserCommand(profile.id, "audio", { muted: false });
    }).catch((err) => {
      if (!cancelled) setError(err.message);
    });
    return () => {
      cancelled = true;
      void muteOwnedHostAudio(profile.id).catch(() => {
      });
    };
  }, [visible, profile?.id, overlay, audioEnabled, browserCommand, queueNativeView, muteOwnedHostAudio]);
  useEffect6(() => {
    if (!visible || !profile || !status?.running) return;
    const controller = new AbortController();
    let timer;
    const poll = async () => {
      const epoch = commandEpoch.current;
      try {
        const nextStatus = await browserCommand(profile.id, "status", {}, controller.signal);
        if (controller.signal.aborted) return;
        if (watchingLane && !nextStatus.running) {
          ++commandEpoch.current;
          setShot(null);
          setLane(MAIN_BROWSER_LANE);
          setLaneNotice(t("native.lanes.ended"));
          return;
        }
        if (epoch === commandEpoch.current) setStatus(nextStatus);
        if (nextStatus.running && !overlay && useShots && !modal && !nextStatus.dialog && !nextStatus.fileChooser && !nextStatus.permissions?.length && !nextStatus.contextMenu) {
          const nextShot = await browserCommand(profile.id, "screenshot", {}, controller.signal);
          if (!controller.signal.aborted && epoch === commandEpoch.current) setShot(nextShot);
        }
        timer = setTimeout(() => void poll(), useShots && !overlay ? 450 : watchingLane ? 250 : 1e3);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
          timer = setTimeout(() => void poll(), 1500);
        }
      }
    };
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [visible, profile?.id, status?.running, overlay, useShots, watchingLane, modal, browserCommand]);
  useEffect6(() => {
    if (!visible || !profile || !controlled) return;
    return () => {
      void queueNativeView(() => browserCommand(profile.id, "releaseControl")).catch(() => {
      });
    };
  }, [visible, profile?.id, controlled, browserCommand, queueNativeView]);
  const activeTab = status?.tabs.find((tab) => tab.id === status.activeTabId);
  useEffect6(() => {
    setUrl(activeTab?.url === "about:blank" ? "" : activeTab?.url ?? "");
  }, [activeTab?.url]);
  const tabTrail = useRef5(EMPTY_TAB_TRAIL);
  useEffect6(() => {
    tabTrail.current = status ? trackBrowserTabs(tabTrail.current, status) : EMPTY_TAB_TRAIL;
  }, [status]);
  const [signin, setSignin] = useState5({ plan: null, reason: "manual" });
  const [signinNotice, setSigninNotice] = useState5(null);
  useEffect6(() => {
    if (!signinNotice) return;
    const timer = setTimeout(() => setSigninNotice(null), 6e3);
    return () => clearTimeout(timer);
  }, [signinNotice]);
  const openChromeSignin = useCallback(() => {
    const page = activeTab && isGoogleAccountsPage(activeTab.url) ? activeTab : null;
    const plan = page ? googleSigninPlan(tabTrail.current, page.id, page.url) : null;
    const reason = page && isGoogleSigninRejected(page.url) ? plan?.oauth ? "rejectedSite" : "rejected" : "manual";
    setSignin({ plan, reason });
    setDrawer("chromeSignin");
  }, [activeTab]);
  const autoOpened = useRef5(/* @__PURE__ */ new Set());
  const refusedUrl = !watchingLane && activeTab && isGoogleSigninRejected(activeTab.url) ? activeTab.url : null;
  useEffect6(() => {
    if (!refusedUrl || drawer || !visible || !profile || !status?.running || autoOpened.current.has(refusedUrl)) return;
    autoOpened.current.add(refusedUrl);
    openChromeSignin();
  }, [refusedUrl, drawer, visible, profile, status?.running, openChromeSignin]);
  const command = useCallback(async (action, data = {}) => {
    if (!profile || currentProfileId.current !== profile.id || currentBindingKey.current !== bindingKey) return;
    const id = profile.id;
    const epoch = ++commandEpoch.current;
    try {
      if (action === "releaseControl" || action === "stop") await muteOwnedHostAudio(id);
      const result = await browserCommand(id, action, data);
      if (currentProfileId.current !== id || currentBindingKey.current !== bindingKey || epoch !== commandEpoch.current) return;
      if (result?.warningCode === SHARED_ORIGIN_WARNING) setLaneNotice(t("native.lanes.sharedSiteNow"));
      if (result && typeof result.running === "boolean") setStatus(result);
      else {
        const next = await browserCommand(id, "status");
        if (currentProfileId.current === id && currentBindingKey.current === bindingKey && epoch === commandEpoch.current) setStatus(next);
      }
    } catch (err) {
      if (currentProfileId.current === id && currentBindingKey.current === bindingKey && epoch === commandEpoch.current) setError(err.message);
    }
  }, [profile, browserCommand, bindingKey, muteOwnedHostAudio]);
  useEffect6(() => {
    const take = () => {
      if (!visible || !profile || !status?.running || !controlled) return;
      const url2 = takePendingBrowserUrl();
      if (url2) void command("navigate", { url: url2 });
    };
    take();
    window.addEventListener(BROWSER_PANEL_NAVIGATE, take);
    return () => window.removeEventListener(BROWSER_PANEL_NAVIGATE, take);
  }, [visible, profile, status?.running, controlled, command]);
  const returnFromSignin = async (result) => {
    setDrawer(null);
    setSigninNotice(chromeSigninReport(result));
    const plan = signin.plan;
    const open = new Set(status?.tabs.map((tab) => tab.id) ?? []);
    if (!plan) {
      await command("reload");
      return;
    }
    const back = plan.returnTabId && open.has(plan.returnTabId) ? plan.returnTabId : null;
    if (back && back !== status?.activeTabId) await command("activateTab", { tabId: back });
    if (plan.closeTabId && plan.closeTabId !== back && open.has(plan.closeTabId)) await command("closeTab", { tabId: plan.closeTabId });
    await command("navigate", { url: plan.returnUrl });
  };
  const holder = status?.control?.holder ?? null;
  const claimWhenFree = shouldAutoClaim({ holder, visible: !!visible, hasProfile: !!profile, running: !!status?.running });
  useEffect6(() => {
    if (claimWhenFree) void command("claimControl");
  }, [claimWhenFree, command]);
  const takeOver = () => {
    lastGesture.current = Date.now();
    if (holder === "other" && status?.running) void command("claimControl");
  };
  const aimedTabId = status?.activeTabId;
  const sendInput = useCallback((event) => {
    if (controlled) queuedInput.push(event.type === "move" || event.type === "up" ? event : { ...event, tabId: aimedTabId });
  }, [queuedInput, controlled, aimedTabId]);
  const runAction = useCallback(async (action, data = {}) => {
    const result = await execute(action, data);
    if (action === "fileUploadBegin" || action === "fileUploadChunk") return result;
    const next = await execute("status");
    if (currentBindingKey.current === bindingKey) setStatus(next);
    return result;
  }, [execute, bindingKey]);
  const chrome = useMemo(() => ({
    profileId: profile?.id ?? null,
    status,
    controlled,
    conversation,
    command: runAction,
    drawer: pluginDrawer,
    openDrawer: (key) => {
      if (slotEntry(BROWSER_DRAWER_SLOT, key)) setDrawer(`${PLUGIN_DRAWER_PREFIX}${key}`);
    },
    closeDrawer: () => setDrawer(null)
  }), [profile?.id, status, controlled, conversation, runAction, pluginDrawer]);
  const clipboardGuard = () => {
    if (controlled) return true;
    setClipboardNotice(t("native.clipboardNeedsControl"));
    return false;
  };
  const pasteText = async (text) => {
    if (!clipboardGuard()) return;
    if (!text) {
      setClipboardNotice(t("native.clipboardEmpty"));
      return;
    }
    try {
      await execute("clipboardPaste", { text });
    } catch (err) {
      setClipboardText(text);
      setDrawer("clipboard");
      setError(err.message);
    }
  };
  const copySelection = async (cut) => {
    if (!clipboardGuard()) return;
    try {
      const result = await execute("clipboardRead", { cut });
      setClipboardText(result.text);
      try {
        await navigator.clipboard.writeText(result.text);
      } catch {
        setClipboardNotice(t("native.copyDenied"));
        setDrawer("clipboard");
      }
    } catch (err) {
      setClipboardText("");
      setDrawer("clipboard");
      setError(err.message);
    }
  };
  const pasteFromDevice = async () => {
    if (!clipboardGuard()) return;
    setClipboardWaiting(true);
    let text;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      setClipboardWaiting(false);
      setClipboardText("");
      setClipboardNotice(t("native.pasteDenied"));
      setDrawer("clipboard");
      return;
    }
    setClipboardWaiting(false);
    await pasteText(text);
  };
  const lanes = status?.lanes ?? [];
  const sharedSites = sharedLaneSites(lanes);
  const watched = lanes.find((each) => each.id === lane);
  const showLanes = lanes.length > 1 || watchingLane;
  const missionLaneInfo = missionLane ? lanes.find((each) => each.id === missionLane) : void 0;
  const missionLaneOpen = !!missionLaneInfo;
  const missionLaneName = missionLaneInfo ? laneLabel(missionLaneInfo) : t("native.lanes.agent");
  const chooseLane = async (next, by = "user") => {
    if (by === "user") {
      setDrawer(null);
      setDeclinedLane(missionLane && next !== missionLane ? missionLane : null);
    }
    if (!profile || next === lane) return;
    const id = profile.id;
    const epoch = ++commandEpoch.current;
    try {
      const nextStatus = await nativeBrowserCommand(id, "status", laneCommandInput("status", next, { clientId }));
      if (currentProfileId.current !== id || epoch !== commandEpoch.current) return;
      setShot(null);
      setError(null);
      setLane(next);
      setStatus(nextStatus);
    } catch (err) {
      if (currentProfileId.current === id) setError(err.message);
    }
  };
  const chooseLaneRef = useRef5(chooseLane);
  chooseLaneRef.current = chooseLane;
  const laneIds = lanes.map((each) => each.id).join(" ");
  useEffect6(() => {
    if (declinedLane && status && !laneIds.split(" ").includes(declinedLane)) setDeclinedLane(null);
  }, [declinedLane, laneIds, status]);
  const follow = laneToFollow({ missionLane, lanes, lane, declined: declinedLane });
  useEffect6(() => {
    if (!follow || !visible || drawer) return;
    let timer;
    const attempt = () => {
      const quiet = lastGesture.current + LANE_FOLLOW_QUIET_MS - Date.now();
      const typingInPage = nativeViewRef.current && overlayRef.current && !document.hasFocus();
      if (quiet > 0 || typingInPage) {
        timer = setTimeout(attempt, Math.max(quiet, 1e3));
        return;
      }
      void chooseLaneRef.current(follow, "auto");
    };
    attempt();
    return () => clearTimeout(timer);
  }, [follow, visible, drawer]);
  const chooseProfile = async (id) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/ui/agents/${encodeURIComponent(agent)}/config`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ browser_profile_id: id })
      });
      if (!response.ok) {
        const value = await response.json();
        throw new Error(apiErrorMessage(value, { status: response.status }));
      }
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const createProfile = async () => {
    if (!newProfileName.trim()) return;
    try {
      const result = await nativeBrowserRequest4("profiles", { name: newProfileName.trim(), scope_kind: "custom" });
      setCreating(false);
      setNewProfileName("");
      await chooseProfile(result.profile.id);
    } catch (err) {
      setError(err.message);
    }
  };
  return /* @__PURE__ */ createElement7(BrowserChromeProvider, { value: chrome }, /* @__PURE__ */ createElement7("div", { "aria-label": t("aria.embeddedBrowser"), className: "flex h-full flex-col", onPointerDownCapture: takeOver, onKeyDownCapture: takeOver }, /* @__PURE__ */ createElement7("form", { "data-browser-chrome": "controls", className: "flex h-10 shrink-0 items-center gap-0.5 px-1.5", onSubmit: (event) => {
    event.preventDefault();
    if (event.nativeEvent.submitter?.closest("[data-browser-toolbar]")) return;
    if (url.trim()) void command("navigate", { url: addressBarTarget(url) });
  } }, /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !status?.running || !controlled, "aria-label": t("native.back"), title: t("native.back"), onClick: () => void command("back") }, /* @__PURE__ */ createElement7(ArrowLeft, { className: "size-3.5" })), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !status?.running || !controlled, "aria-label": t("native.forward"), title: t("native.forward"), onClick: () => void command("forward") }, /* @__PURE__ */ createElement7(ArrowRight, { className: "size-3.5" })), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !status?.running || !controlled, "aria-label": t("native.reload"), title: t("native.reload"), onClick: () => void command("reload") }, /* @__PURE__ */ createElement7(RotateCw, { className: "size-3.5" })), /* @__PURE__ */ createElement7("div", { className: "relative flex min-w-0 flex-1" }, showLanes && /* @__PURE__ */ createElement7("button", { type: "button", className: cn("absolute inset-y-0 left-0.5 my-auto flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground", (drawer === "lanes" || watchingLane) && "text-foreground"), "aria-label": watchingLane ? t("native.lanes.watching", { agent: watched ? laneLabel(watched) : t("native.lanes.agent") }) : t("native.lanes.choose"), title: watchingLane ? t("native.lanes.watching", { agent: watched ? laneLabel(watched) : t("native.lanes.agent") }) : t("native.lanes.choose"), "aria-haspopup": "dialog", "aria-expanded": drawer === "lanes", onClick: () => setDrawer(drawer === "lanes" ? null : "lanes") }, watchingLane ? /* @__PURE__ */ createElement7(Bot, { className: "size-3.5" }) : /* @__PURE__ */ createElement7(Layers, { className: "size-3.5" }), sharedSites.length > 0 && /* @__PURE__ */ createElement7("span", { "aria-hidden": true, className: "absolute right-0.5 top-0.5 size-1.5 rounded-full bg-warning" })), /* @__PURE__ */ createElement7("input", { className: cn(field, "h-7 w-full", showLanes && "pl-8"), disabled: !status?.running || !controlled, value: url, onChange: (event) => setUrl(event.target.value), "aria-label": t("native.address"), placeholder: "https://", autoCapitalize: "none", autoCorrect: "off", spellCheck: false })), !watchingLane && /* @__PURE__ */ createElement7(BrowserToolbarSlot, null), /* @__PURE__ */ createElement7("button", { ref: optionsTrigger, type: "button", className: cn(button2, "relative flex shrink-0 items-center gap-1", drawer === "options" && "bg-muted text-foreground"), "aria-label": t("native.options"), title: `${t("native.options")} · ${profile ? t("native.profileOwner", { profile: profile.name, owner: profileOwnerLabel(profile.owner) }) : t("native.noAccess")}`, "aria-haspopup": "dialog", "aria-expanded": drawer === "options", onClick: () => setDrawer(drawer === "options" ? null : "options") }, /* @__PURE__ */ createElement7(Settings2, { className: "size-4" }), (error || capabilityError || media.phase === "error") && /* @__PURE__ */ createElement7("span", { role: "alert", className: "absolute -right-0.5 -top-0.5 rounded-full bg-card text-destructive" }, /* @__PURE__ */ createElement7(TriangleAlert, { className: "size-3" }), /* @__PURE__ */ createElement7("span", { className: "sr-only" }, error || capabilityError || media.error)))), /* @__PURE__ */ createElement7("div", { "aria-label": t("native.tabs"), "data-browser-chrome": "tabs", className: "flex h-9 shrink-0 gap-1 overflow-x-auto px-1.5 py-1" }, status?.tabs.map((tab) => /* @__PURE__ */ createElement7("div", { key: tab.id, className: cn("flex max-w-40 shrink-0 items-center rounded text-xs", tab.id === status.activeTabId ? "bg-muted" : "text-muted-foreground") }, /* @__PURE__ */ createElement7("button", { type: "button", className: "min-w-0 truncate px-2 py-1", disabled: !controlled, onClick: () => void command("activateTab", { tabId: tab.id }) }, tab.title || tab.url || t("native.newTab")), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !controlled, "aria-label": t("native.closeTab"), onClick: () => void command("closeTab", { tabId: tab.id }) }, /* @__PURE__ */ createElement7(X, { className: "size-3" })))), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !status?.running || !controlled, "aria-label": t("native.newTab"), onClick: () => {
    tabTrail.current = noteUserTab(tabTrail.current);
    void command("newTab");
  } }, /* @__PURE__ */ createElement7(Plus, { className: "size-3.5" }))), watchingLane && /* @__PURE__ */ createElement7("div", { "data-browser-chrome": "watching", className: "flex h-7 shrink-0 items-center gap-1.5 pl-2.5 pr-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement7(Bot, { className: "size-3 shrink-0" }), /* @__PURE__ */ createElement7("span", { role: "status", className: "min-w-0 flex-1 truncate" }, t("native.lanes.watching", { agent: watched ? laneLabel(watched) : t("native.lanes.agent") })), /* @__PURE__ */ createElement7("button", { type: "button", className: "flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-foreground hover:bg-muted", "aria-label": t("native.lanes.backToYours"), title: t("native.lanes.backToYours"), onClick: () => void chooseLane(MAIN_BROWSER_LANE) }, /* @__PURE__ */ createElement7(User, { className: "size-3" }), t("native.lanes.yours"))), !watchingLane && missionLane && /* @__PURE__ */ createElement7("div", { "data-browser-chrome": "agent-tabs", className: "flex h-7 shrink-0 items-center px-1.5 text-[11px]" }, /* @__PURE__ */ createElement7("button", { type: "button", disabled: !missionLaneOpen, className: "flex min-w-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent", onClick: () => void chooseLane(missionLane) }, /* @__PURE__ */ createElement7(Bot, { className: "size-3 shrink-0" }), /* @__PURE__ */ createElement7("span", { className: "truncate" }, t("native.lanes.showAgent", { agent: missionLaneName })))), (sharedSites.length > 0 || laneNotice) && /* @__PURE__ */ createElement7("div", { "data-browser-chrome": "lanes", role: "status", title: sharedSites.length > 0 ? t("native.lanes.sharedSiteHint") : void 0, className: "flex h-6 shrink-0 items-center gap-1.5 px-2.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement7(TriangleAlert, { className: "size-3 shrink-0" }), /* @__PURE__ */ createElement7("span", { className: "min-w-0 flex-1 truncate" }, sharedSites.length > 0 ? t("native.lanes.sharedSite", { site: sharedSites[0] }) : laneNotice)), (signinNotice || profile && status?.running && refusedUrl && drawer !== "chromeSignin") && /* @__PURE__ */ createElement7("div", { "data-browser-chrome": "signin", className: "flex min-h-8 shrink-0 items-center gap-2 bg-muted px-2.5 py-1 text-xs" }, signinNotice ? /* @__PURE__ */ createElement7("span", { role: "status", className: "min-w-0 flex-1" }, signinNotice) : /* @__PURE__ */ createElement7(Fragment2, null, /* @__PURE__ */ createElement7(LogIn, { className: "size-3.5 shrink-0 text-muted-foreground" }), /* @__PURE__ */ createElement7("span", { className: "min-w-0 flex-1" }, t("native.googleSigninBanner")), /* @__PURE__ */ createElement7("button", { type: "button", className: "shrink-0 rounded px-2 py-0.5 font-medium hover:bg-background disabled:opacity-40", disabled: !controlled, onClick: openChromeSignin }, t("native.chromeSignin")))), /* @__PURE__ */ createElement7(BrowserRemoteSurface, { surface, video, overlay, controlled, blocked: modal || !useShots && media.phase !== "live", running: !!status?.running, viewport: status?.width && status?.height ? { width: status.width, height: status.height } : viewport, screenshot: shot, useScreenshot: useShots, agentPointer: watchingLane ? status?.agentPointer ?? null : null, dragTouch, sendInput, onClipboard: (action) => {
    if (action.kind === "paste") void pasteText(action.text);
    else void copySelection(action.kind === "cut");
  } }, frozen && status?.running && !useShots && !watchingLane && !(mediaEnabled && media.phase === "live") && /* @__PURE__ */ createElement7("img", { "data-browser-frozen": true, alt: "", "aria-hidden": true, draggable: false, src: `data:${frozen.mimeType};base64,${frozen.data}`, className: "pointer-events-none absolute inset-0 h-full w-full select-none object-contain" }), (busy || !available && !capabilityError || !overlay && !useShots && media.phase === "connecting") && /* @__PURE__ */ createElement7("div", { className: "pointer-events-none absolute inset-0 grid place-items-center text-white/70" }, /* @__PURE__ */ createElement7(LoaderCircle, { className: "size-6 animate-spin" })), !busy && available && !profile && !error && /* @__PURE__ */ createElement7("div", { className: "absolute inset-0 grid place-items-center p-8 text-center text-xs text-white/70" }, t("native.noAccessHint")), !busy && profile && status && !status.running && !watchingLane && /* @__PURE__ */ createElement7("div", { className: "absolute inset-0 grid place-items-center text-xs text-white/70" }, /* @__PURE__ */ createElement7("button", { type: "button", className: "rounded border border-white/30 px-3 py-2", onClick: () => void command("start") }, t("native.start"))), media.autoplayBlocked && !overlay && !useShots && /* @__PURE__ */ createElement7("button", { type: "button", className: "absolute bottom-3 left-3 rounded bg-card px-3 py-2 text-xs", onClick: media.resume }, t("native.playVideo")), !drawer && (clipboardWaiting || clipboardNotice) && /* @__PURE__ */ createElement7("div", { role: "status", className: "pointer-events-none absolute inset-x-3 top-3 z-10 rounded-lg bg-card px-3 py-2 text-xs shadow-xl" }, clipboardWaiting ? t("native.pasteWaiting") : clipboardNotice), status && /* @__PURE__ */ createElement7(BrowserPrompts, { status, controlled, command: runAction }), drawer === "lanes" && /* @__PURE__ */ createElement7("div", { className: "absolute inset-0 z-20", onPointerDown: (event) => {
    if (event.target === event.currentTarget) setDrawer(null);
  } }, /* @__PURE__ */ createElement7("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.lanes.title"), className: "absolute left-1 top-1 flex w-[calc(100%_-_0.5rem)] max-w-[18rem] flex-col gap-1 rounded-lg border border-border bg-card p-1.5 shadow-xl" }, /* @__PURE__ */ createElement7("h2", { className: "px-2 pb-0.5 pt-1 text-xs font-medium" }, t("native.lanes.title")), lanes.map((each) => {
    const shared = each.origins.some((origin) => lanes.some((other) => other !== each && other.origins.includes(origin)));
    const sites = each.origins.map((origin) => {
      try {
        return new URL(origin).host;
      } catch {
        return origin;
      }
    }).join(", ");
    return /* @__PURE__ */ createElement7("button", { key: each.id, type: "button", className: cn(menuButton, "items-start py-1.5", each.id === lane && "bg-muted"), "aria-pressed": each.id === lane, onClick: () => void chooseLane(each.id) }, each.id === MAIN_BROWSER_LANE ? /* @__PURE__ */ createElement7(User, { className: "mt-0.5 size-4 shrink-0" }) : /* @__PURE__ */ createElement7(Bot, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ createElement7("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement7("span", { className: "block truncate" }, laneLabel(each)), /* @__PURE__ */ createElement7("span", { className: "block truncate text-[10px] text-muted-foreground" }, t("native.lanes.tabCount", { count: each.tabCount }), sites ? ` · ${sites}` : "")), shared && /* @__PURE__ */ createElement7(TriangleAlert, { className: "mt-0.5 size-3.5 shrink-0", "aria-label": t("native.lanes.sharedSiteNow") }));
  }))), drawer === "options" && /* @__PURE__ */ createElement7("div", { className: "absolute inset-0 z-20", onPointerDown: (event) => {
    if (event.target === event.currentTarget) setDrawer(null);
  } }, /* @__PURE__ */ createElement7("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.options"), className: "absolute inset-y-1 right-1 flex w-[calc(100%_-_0.5rem)] max-w-[22rem] flex-col rounded-lg border border-border bg-card shadow-xl" }, /* @__PURE__ */ createElement7("div", { className: "flex shrink-0 items-center gap-2 p-2" }, /* @__PURE__ */ createElement7(Settings2, { className: "size-4 text-muted-foreground" }), /* @__PURE__ */ createElement7("h2", { className: "flex-1 text-xs font-medium" }, t("native.options")), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, "aria-label": t("native.close"), onClick: () => {
    setDrawer(null);
    optionsTrigger.current?.focus();
  } }, /* @__PURE__ */ createElement7(X, { className: "size-4" }))), /* @__PURE__ */ createElement7("div", { className: "min-h-0 flex-1 space-y-2 overflow-y-auto p-2" }, /* @__PURE__ */ createElement7("div", { className: "space-y-1 rounded border border-border p-2" }, /* @__PURE__ */ createElement7("div", { className: "flex items-end gap-1" }, /* @__PURE__ */ createElement7("label", { className: "min-w-0 flex-1 text-[10px] text-muted-foreground" }, missionBound ? t("native.missionProfile") : t("native.agentProfile", { agent }), /* @__PURE__ */ createElement7("select", { "aria-label": t("native.profile"), value: profile?.id ?? "__none__", disabled: busy || !available || missionBound, className: cn(field, "mt-0.5 w-full text-foreground"), onChange: (event) => void chooseProfile(event.target.value === "__none__" ? null : event.target.value) }, /* @__PURE__ */ createElement7("option", { value: "__none__" }, t("native.noAccess")), profile && !profiles.some((value) => value.id === profile.id) && /* @__PURE__ */ createElement7("option", { value: profile.id }, profileOptionLabel(profile)), profiles.map((value) => /* @__PURE__ */ createElement7("option", { key: value.id, value: value.id }, profileOptionLabel(value))))), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !available || missionBound, "aria-label": t("native.createProfile"), title: t("native.createProfile"), onClick: () => setCreating(!creating) }, /* @__PURE__ */ createElement7(Plus, { className: "size-4" }))), profile && /* @__PURE__ */ createElement7("p", { className: "px-2 pt-1 text-[10px] text-muted-foreground" }, t("native.profileOwner", { profile: profile.name, owner: profileOwnerLabel(profile.owner) })), missionForeign && /* @__PURE__ */ createElement7("p", { role: "status", className: "px-2 py-1 text-[10px] text-muted-foreground" }, t("native.foreignMission")), missionBound && /* @__PURE__ */ createElement7("p", { className: "px-2 py-1 text-[10px] text-muted-foreground" }, t("native.frozenProfile"), " ", /* @__PURE__ */ createElement7("a", { className: "underline", href: `/edit?agent=${encodeURIComponent(agent)}`, onClick: (e) => {
    e.preventDefault();
    openAgentEditor({ agent });
  } }, t("native.editAgent"))), creating && /* @__PURE__ */ createElement7("form", { className: "flex gap-1 p-1.5", onSubmit: (event) => {
    event.preventDefault();
    void createProfile();
  } }, /* @__PURE__ */ createElement7("input", { className: cn(field, "flex-1"), autoFocus: true, placeholder: t("native.profileName"), "aria-label": t("native.profileName"), value: newProfileName, onChange: (event) => setNewProfileName(event.target.value) }), /* @__PURE__ */ createElement7("button", { type: "submit", className: button2, disabled: !newProfileName.trim() }, t("native.create")))), (error || capabilityError) && /* @__PURE__ */ createElement7("div", { className: "rounded bg-destructive/10 p-2 text-xs text-destructive" }, /* @__PURE__ */ createElement7("p", null, error || capabilityError), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, onClick: () => {
    setDrawer(null);
    if (capabilityError) retryCapability();
    else setRevision((value) => value + 1);
  } }, t("native.retry"))), /* @__PURE__ */ createElement7("div", { className: "grid grid-cols-3 gap-1" }, [{ mode: "auto", label: "normal", Icon: AppWindow }, { mode: "mobile", label: "mobile", Icon: Smartphone }, { mode: "desktop", label: "desktop", Icon: Monitor }].map(({ mode, label, Icon: Icon2 }) => /* @__PURE__ */ createElement7("button", { key: mode, type: "button", className: cn(button2, "flex flex-col items-center gap-1 text-[10px]", display === mode && "bg-muted text-foreground"), disabled: !controlled || watchingLane, "aria-label": t(`native.${label}`), "aria-pressed": display === mode, onClick: () => {
    onDisplay(mode);
    setDrawer(null);
  } }, /* @__PURE__ */ createElement7(Icon2, { className: "size-4" }), /* @__PURE__ */ createElement7("span", null, t(`native.${label}`))))), /* @__PURE__ */ createElement7("div", { className: "rounded bg-muted/30 py-1" }, /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !profile || watchingLane, onClick: () => setDrawer("credentials") }, /* @__PURE__ */ createElement7(KeyRound, { className: "size-4" }), t("native.credentials")), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !profile || !status?.running || watchingLane, onClick: openChromeSignin }, /* @__PURE__ */ createElement7(LogIn, { className: "size-4" }), t("native.chromeSignin")), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !profile, onClick: () => setDrawer("downloads") }, /* @__PURE__ */ createElement7(Download, { className: "size-4" }), t("native.downloads")), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, "aria-pressed": audioEnabled, onClick: () => {
    setAudioEnabled(!audioEnabled);
    setDrawer(null);
  } }, audioEnabled ? /* @__PURE__ */ createElement7(Volume2, { className: "size-4" }) : /* @__PURE__ */ createElement7(VolumeX, { className: "size-4" }), t("native.audio"))), /* @__PURE__ */ createElement7("div", { className: "grid grid-cols-2 gap-1" }, /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !controlled, onClick: () => {
    setDrawer(null);
    void copySelection(false);
  } }, /* @__PURE__ */ createElement7(Copy, { className: "size-4 shrink-0" }), t("native.copy")), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !controlled, onClick: () => {
    setDrawer(null);
    void pasteFromDevice();
  } }, /* @__PURE__ */ createElement7(ClipboardPaste, { className: "size-4 shrink-0" }), t("native.paste"))), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !controlled, "aria-pressed": dragTouch, onClick: () => {
    setDragTouch(!dragTouch);
    setDrawer(null);
  } }, /* @__PURE__ */ createElement7(MousePointer2, { className: "size-4" }), t("native.dragTouch")), /* @__PURE__ */ createElement7("label", { className: "block text-[10px] text-muted-foreground" }, t("native.typeText")), /* @__PURE__ */ createElement7("form", { className: "flex gap-1 p-1.5", onSubmit: (event) => {
    event.preventDefault();
    if (textInput) {
      sendInput({ type: "text", text: textInput });
      setTextInput("");
      setDrawer(null);
    }
  } }, /* @__PURE__ */ createElement7("input", { value: textInput, onChange: (event) => setTextInput(event.target.value), disabled: !status?.running || !controlled, className: cn(field, "flex-1"), "aria-label": t("native.typeText"), placeholder: t("native.typeText") }), /* @__PURE__ */ createElement7("button", { type: "submit", disabled: !textInput || !status?.running || !controlled, className: button2, "aria-label": t("native.sendText") }, /* @__PURE__ */ createElement7(Send, { className: "size-4" })), /* @__PURE__ */ createElement7("button", { type: "button", disabled: !status?.running || !controlled, className: cn(button2, "text-xs"), onClick: () => {
    if (textInput) {
      sendInput({ type: "text", text: textInput });
      setTextInput("");
      setDrawer(null);
    }
    sendInput({ type: "key", key: "Enter" });
  } }, "↵"), /* @__PURE__ */ createElement7("button", { type: "button", disabled: !status?.running || !controlled, className: cn(button2, "text-xs"), "aria-label": t("native.backspace"), onClick: () => sendInput({ type: "key", key: "Backspace" }) }, "⌫")), /* @__PURE__ */ createElement7("div", { className: "rounded bg-muted/30 py-1" }, !controlled && /* @__PURE__ */ createElement7("p", { className: "px-2 py-1 text-[10px] text-muted-foreground" }, holder === "other" ? t("native.otherControl") : t("native.viewer")), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, disabled: !profile || busy || watchingLane || !!status?.running && !controlled, onClick: () => {
    void command(status?.running ? "stop" : "start");
    setDrawer(null);
  } }, /* @__PURE__ */ createElement7(Power, { className: "size-4" }), status?.running ? t("native.stop") : t("native.start")), /* @__PURE__ */ createElement7("p", { className: "px-2 text-[10px] text-muted-foreground" }, useShots ? t("native.screenshotMode") : media.phase === "error" ? media.error : electron && display !== "desktop" && controlled ? t("native.localView") : media.transport === "webrtc" ? "WebRTC" : "HTTPS"), /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, onClick: () => {
    setScreenshotMode(false);
    setLaneStreamFailed(null);
    setMediaRevision((value) => value + 1);
    setDrawer(null);
  } }, t("native.retryVideo")), !screenshotMode && /* @__PURE__ */ createElement7("button", { type: "button", className: menuButton, onClick: () => {
    setScreenshotMode(true);
    setDrawer(null);
  } }, t("native.useScreenshots")))))), drawer === "credentials" && profile && /* @__PURE__ */ createElement7(BrowserCredentials, { key: profile.id, profileId: profile.id, url: activeTab?.url ?? "", controlled, command: runAction, close: () => setDrawer(null) }), drawer === "chromeSignin" && profile && /* @__PURE__ */ createElement7(BrowserChromeSignin, { key: profile.id, controlled, command: runAction, close: () => setDrawer(null), startUrl: signin.plan?.startUrl, reason: signin.reason, onSignedIn: (result) => void returnFromSignin(result) }), drawer === "downloads" && profile && /* @__PURE__ */ createElement7("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.downloads"), className: "absolute inset-0 z-20 space-y-3 overflow-y-auto bg-card p-3" }, /* @__PURE__ */ createElement7("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ createElement7("h2", { className: "text-sm font-medium" }, t("native.downloads")), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, "aria-label": t("native.close"), onClick: () => setDrawer(null) }, /* @__PURE__ */ createElement7(X, { className: "size-4" }))), !status?.downloads?.length && /* @__PURE__ */ createElement7("p", { className: "text-xs text-muted-foreground" }, t("native.noDownloads")), status?.downloads?.map((download) => /* @__PURE__ */ createElement7("div", { key: download.id, className: "space-y-1 rounded border border-border p-2 text-xs" }, /* @__PURE__ */ createElement7("p", { className: "break-all font-medium" }, download.name), /* @__PURE__ */ createElement7("p", { className: "text-muted-foreground" }, download.state, " · ", Math.round(download.receivedBytes / 1024), " / ", Math.round(download.size / 1024), " KiB"), /* @__PURE__ */ createElement7("div", { className: "flex gap-2" }, download.state === "completed" && /* @__PURE__ */ createElement7("a", { className: "rounded border border-border px-2 py-1", download: true, href: `/api/ui/native-browser/${encodeURIComponent(profile.id)}/downloads/${encodeURIComponent(download.id)}?clientId=${encodeURIComponent(clientId)}` }, t("native.downloadToDevice")), download.state === "progressing" ? /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !controlled, onClick: () => void command("downloadCancel", { downloadId: download.id }) }, t("native.cancel")) : /* @__PURE__ */ createElement7("button", { type: "button", className: button2, disabled: !controlled, onClick: () => void command("downloadDelete", { downloadId: download.id }) }, t("native.delete")))))), pluginDrawer && /* @__PURE__ */ createElement7(BrowserDrawerSlot, { entryKey: pluginDrawer, label: t("native.pluginDrawer") }), drawer === "clipboard" && /* @__PURE__ */ createElement7("section", { role: "dialog", "aria-modal": "true", "aria-label": t("native.clipboard"), className: "absolute inset-0 z-20 space-y-3 bg-card p-3" }, /* @__PURE__ */ createElement7("div", { className: "flex justify-between" }, /* @__PURE__ */ createElement7("h2", { className: "text-sm font-medium" }, t("native.clipboard")), /* @__PURE__ */ createElement7("button", { type: "button", className: button2, "aria-label": t("native.close"), onClick: () => setDrawer(null) }, /* @__PURE__ */ createElement7(X, { className: "size-4" }))), clipboardNotice && /* @__PURE__ */ createElement7("p", { role: "status", className: "text-xs text-destructive" }, clipboardNotice), /* @__PURE__ */ createElement7("p", { className: "text-xs text-muted-foreground" }, t("native.clipboardHint")), /* @__PURE__ */ createElement7("textarea", { "aria-label": t("native.clipboard"), className: "h-40 w-full rounded border border-input bg-field-page p-2 text-sm [@media_(pointer:coarse)]:text-[16px]", value: clipboardText, onChange: (event) => setClipboardText(event.target.value) }), /* @__PURE__ */ createElement7("button", { type: "button", className: "rounded border border-border px-3 py-2 text-xs", disabled: !controlled, onClick: () => {
    void execute("clipboardPaste", { text: clipboardText }).then(() => setDrawer(null)).catch((err) => setError(err.message));
  } }, t("native.paste"))), !drawer && status?.contextMenu && /* @__PURE__ */ createElement7("div", { role: "menu", className: "absolute bottom-3 left-3 z-10 flex max-w-[90%] flex-col gap-1 rounded border border-border bg-card p-2 shadow-xl" }, status.contextMenu.selectionText && /* @__PURE__ */ createElement7("button", { type: "button", role: "menuitem", className: button2, disabled: !controlled, onClick: () => {
    void copySelection(false);
    void command("contextMenuDismiss");
  } }, t("native.copy")), status.contextMenu.isEditable && /* @__PURE__ */ createElement7(Fragment2, null, /* @__PURE__ */ createElement7("button", { type: "button", role: "menuitem", className: button2, disabled: !controlled, onClick: () => {
    void copySelection(true);
    void command("contextMenuDismiss");
  } }, t("native.cut")), /* @__PURE__ */ createElement7("button", { type: "button", role: "menuitem", className: button2, disabled: !controlled, onClick: () => {
    void pasteFromDevice();
    void command("contextMenuDismiss");
  } }, t("native.paste"))), status.contextMenu.linkURL && /* @__PURE__ */ createElement7("button", { type: "button", role: "menuitem", className: button2, disabled: !controlled, onClick: () => {
    void command("newTab", { url: status.contextMenu.linkURL });
    void command("contextMenuDismiss");
  } }, t("native.openLink")), /* @__PURE__ */ createElement7("button", { type: "button", role: "menuitem", className: button2, disabled: !controlled, onClick: () => void command("contextMenuDismiss") }, t("native.close"))))));
}

// src/island.tsx
function BrowserIsland() {
  const { params, setParams, setTitle, active } = useIslandContent();
  const agent = typeof params.agent === "string" ? params.agent : "";
  const display = params.display === "mobile" || params.display === "desktop" ? params.display : "auto";
  const { available, error, retry } = useNativeBrowserCapability();
  useEffect7(() => {
    setTitle(t("windowTitle", { agent }));
  }, [agent, setTitle]);
  return /* @__PURE__ */ createElement8("div", { className: "relative flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement8(
    NativeBrowserView,
    {
      agent,
      visible: active,
      available,
      capabilityError: error,
      retryCapability: retry,
      display,
      onDisplay: (next) => setParams({ ...params, display: next }),
      placement: 0,
      trackPosition: true
    }
  ));
}
export {
  BrowserIsland
};
