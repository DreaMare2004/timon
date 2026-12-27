import {
  t
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-C7TBGLG2.js";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-down.js
var ArrowDown = createLucideIcon("ArrowDown", [
  ["path", { d: "M12 5v14", key: "s699le" }],
  ["path", { d: "m19 12-7 7-7-7", key: "1idqje" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/arrow-up.js
var ArrowUp = createLucideIcon("ArrowUp", [
  ["path", { d: "m5 12 7-7 7 7", key: "hav0vg" }],
  ["path", { d: "M12 19V5", key: "x0mq9r" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-user-round.js
var CircleUserRound = createLucideIcon("CircleUserRound", [
  ["path", { d: "M18 20a6 6 0 0 0-12 0", key: "1qehca" }],
  ["circle", { cx: "12", cy: "10", r: "4", key: "1h16sb" }],
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/crown.js
var Crown = createLucideIcon("Crown", [
  [
    "path",
    {
      d: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z",
      key: "1vdc57"
    }
  ],
  ["path", { d: "M5 21h14", key: "11awu3" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/octagon-x.js
var OctagonX = createLucideIcon("OctagonX", [
  ["path", { d: "m15 9-6 6", key: "1uzhvr" }],
  [
    "path",
    {
      d: "M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z",
      key: "2d38gg"
    }
  ],
  ["path", { d: "m9 9 6 6", key: "z0biqf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/plus.js
var Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/search.js
var Search = createLucideIcon("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/settings-2.js
var Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/user-pen.js
var UserPen = createLucideIcon("UserPen", [
  ["path", { d: "M11.5 15H7a4 4 0 0 0-4 4v2", key: "15lzij" }],
  [
    "path",
    {
      d: "M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z",
      key: "1817ys"
    }
  ],
  ["circle", { cx: "10", cy: "7", r: "4", key: "e45bow" }]
]);

// src/agent-picker.tsx
import { createElement as createElement3, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn, compareText } from "@timon/ui";
import { agentFace, agentLabel, findProject, foldText, FramedFace } from "@timon/system";
function filterAgents(agents, projects, query) {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  return agents.filter((a) => !a.ephemeral).filter((a) => {
    if (words.length === 0) return true;
    const project = findProject(projects, a.project);
    const haystack = foldText([agentLabel(a), a.name, a.role ?? "", a.project ?? "", project?.name ?? "", a.team ?? ""].join(" "));
    return words.every((word) => haystack.includes(word));
  }).sort((a, b) => compareText(agentLabel(a), agentLabel(b)) || compareText(a.name, b.name));
}
function AgentPicker({
  agents,
  projects,
  excluded,
  onPick,
  onEscape,
  open: alwaysOpen = false,
  autoFocus = false
}) {
  const id = useId();
  const listId = `${id}-list`;
  const field = useRef(null);
  const list = useRef(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const visible = alwaysOpen || expanded;
  const candidates = useMemo(() => filterAgents(agents, projects, query), [agents, projects, query]);
  const pickable = (i) => {
    const a = candidates[i];
    return a !== void 0 && !excluded.has(a.name.toLowerCase());
  };
  useEffect(() => {
    setActive(candidates.findIndex((a) => !excluded.has(a.name.toLowerCase())));
  }, [candidates, excluded]);
  useEffect(() => {
    if (autoFocus) field.current?.focus();
  }, [autoFocus]);
  useEffect(() => {
    if (!visible || active < 0) return;
    const option = list.current?.querySelector(`[data-index="${active}"]`);
    option?.scrollIntoView?.({ block: "nearest" });
  }, [active, visible]);
  const pick = (i) => {
    const a = candidates[i];
    if (!a || !pickable(i)) return;
    onPick(a.name);
    setQuery("");
  };
  const next = (from, step) => {
    const n = candidates.length;
    for (let k = 1; k <= n; k += 1) {
      const i = ((from + step * k) % n + n) % n;
      if (pickable(i)) return i;
    }
    return -1;
  };
  const handleKey = (e) => {
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (!visible) {
          setExpanded(true);
          return;
        }
        const step = e.key === "ArrowDown" ? 1 : -1;
        setActive((i) => next(i >= 0 ? i : step === 1 ? -1 : 0, step));
        return;
      }
      case "Enter":
        e.preventDefault();
        if (visible) pick(active);
        return;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        if (!alwaysOpen && expanded) setExpanded(false);
        else onEscape?.();
        return;
      case "Tab":
        setExpanded(false);
        return;
      default:
        return;
    }
  };
  const optionId = (i) => `${id}-option-${i}`;
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement3("div", { className: "relative" }, /* @__PURE__ */ createElement3(Search, { "aria-hidden": true, className: "pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/70" }), /* @__PURE__ */ createElement3(
    "input",
    {
      ref: field,
      type: "text",
      role: "combobox",
      "aria-expanded": visible,
      "aria-controls": listId,
      "aria-autocomplete": "list",
      "aria-activedescendant": visible && active >= 0 ? optionId(active) : void 0,
      "aria-label": t("agentChat.picker.label"),
      placeholder: t("agentChat.picker.placeholder"),
      autoComplete: "off",
      spellCheck: false,
      value: query,
      onChange: (e) => {
        setQuery(e.target.value);
        setExpanded(true);
      },
      onFocus: () => setExpanded(true),
      onBlur: () => setExpanded(false),
      onClick: () => setExpanded(true),
      onKeyDown: handleKey,
      className: "w-full rounded-lg border border-border bg-background/60 py-1.5 pl-8 pr-2.5 text-[12px] outline-none focus:border-primary/60 [@media_(pointer:coarse)]:text-[16px]"
    }
  )), visible && /* @__PURE__ */ createElement3(
    "ul",
    {
      ref: list,
      id: listId,
      role: "listbox",
      "aria-label": t("agentChat.picker.label"),
      className: cn(
        "scrollbar-thin flex max-h-56 flex-col gap-px overflow-y-auto",
        // In the popover the list already sits in a framed box.
        alwaysOpen ? "p-0.5" : "rounded-lg border border-border bg-popover p-1"
      )
    },
    candidates.length === 0 ? /* @__PURE__ */ createElement3("li", { role: "presentation", className: "px-2 py-1.5 text-[11.5px] text-muted-foreground/80" }, t("agentChat.picker.empty")) : candidates.map((a, i) => {
      const isExcluded = excluded.has(a.name.toLowerCase());
      const project = findProject(projects, a.project);
      return /* @__PURE__ */ createElement3(
        "li",
        {
          key: a.name,
          id: optionId(i),
          "data-index": i,
          role: "option",
          "aria-selected": i === active,
          "aria-disabled": isExcluded || void 0,
          onMouseDown: (e) => e.preventDefault(),
          onMouseMove: () => {
            if (!isExcluded && i !== active) setActive(i);
          },
          onClick: () => pick(i),
          className: cn(
            "flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px]",
            isExcluded ? "cursor-default opacity-45" : "cursor-pointer",
            i === active && "bg-primary/15 text-foreground"
          )
        },
        /* @__PURE__ */ createElement3(FramedFace, { visage: agentFace(a.name, agents, projects), className: "size-6", glyphClassName: "text-[10px]" }),
        /* @__PURE__ */ createElement3("span", { className: "min-w-0 flex-1 truncate" }, agentLabel(a)),
        /* @__PURE__ */ createElement3("span", { className: "max-w-[45%] shrink-0 truncate text-[10.5px] text-muted-foreground/75" }, isExcluded ? t("agentChat.picker.onCard") : project?.name || a.project || "")
      );
    })
  ));
}

export {
  ArrowDown,
  ArrowUp,
  CircleUserRound,
  Copy,
  Crown,
  OctagonX,
  Plus,
  Settings2,
  Trash2,
  UserPen,
  X,
  AgentPicker
};
