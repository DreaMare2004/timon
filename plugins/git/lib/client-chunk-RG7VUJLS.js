import {
  t
} from "/api/ui/plugin-bundles/git/client-chunk-6O7PQ5T2.js";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/cloud-upload.js
var CloudUpload = createLucideIcon("CloudUpload", [
  ["path", { d: "M12 13v8", key: "1l5pq0" }],
  ["path", { d: "M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242", key: "1pljnt" }],
  ["path", { d: "m8 17 4-4 4 4", key: "1quai1" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/external-link.js
var ExternalLink = createLucideIcon("ExternalLink", [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/git-branch.js
var GitBranch = createLucideIcon("GitBranch", [
  ["line", { x1: "6", x2: "6", y1: "3", y2: "15", key: "17qcm7" }],
  ["circle", { cx: "18", cy: "6", r: "3", key: "1h7g24" }],
  ["circle", { cx: "6", cy: "18", r: "3", key: "fqmcym" }],
  ["path", { d: "M18 9a9 9 0 0 1-9 9", key: "n2h4wq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/refresh-cw.js
var RefreshCw = createLucideIcon("RefreshCw", [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "v9h5vc" }],
  ["path", { d: "M21 3v5h-5", key: "1q7to0" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "3uifl3" }],
  ["path", { d: "M8 16H3v5", key: "1cv678" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/upload.js
var Upload = createLucideIcon("Upload", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "17 8 12 3 7 8", key: "t8dd8p" }],
  ["line", { x1: "12", x2: "12", y1: "3", y2: "15", key: "widbto" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/cloud-download.js
var CloudDownload = createLucideIcon("CloudDownload", [
  ["path", { d: "M12 13v8l-4-4", key: "1f5nwf" }],
  ["path", { d: "m12 21 4-4", key: "1lfcce" }],
  ["path", { d: "M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284", key: "ui1hmy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/cloud.js
var Cloud = createLucideIcon("Cloud", [
  ["path", { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z", key: "p7xjir" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/copy.js
var Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/folder-git-2.js
var FolderGit2 = createLucideIcon("FolderGit2", [
  [
    "path",
    {
      d: "M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5",
      key: "1w6njk"
    }
  ],
  ["circle", { cx: "13", cy: "12", r: "2", key: "1j92g6" }],
  ["path", { d: "M18 19c-2.8 0-5-2.2-5-5v8", key: "pkpw2h" }],
  ["circle", { cx: "20", cy: "19", r: "2", key: "1obnsp" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/link-2.js
var Link2 = createLucideIcon("Link2", [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2", key: "8i5ue5" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2", key: "1b9ql8" }],
  ["line", { x1: "8", x2: "16", y1: "12", y2: "12", key: "1jonct" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/lock.js
var Lock = createLucideIcon("Lock", [
  ["rect", { width: "18", height: "11", x: "3", y: "11", rx: "2", ry: "2", key: "1w4ew1" }],
  ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4", key: "fwvmzm" }]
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

// ../../app/node_modules/lucide-react/dist/esm/icons/settings-2.js
var Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/tag.js
var Tag = createLucideIcon("Tag", [
  [
    "path",
    {
      d: "M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z",
      key: "vktsd0"
    }
  ],
  ["circle", { cx: "7.5", cy: "7.5", r: ".5", fill: "currentColor", key: "kqv944" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/git-remote-create-dialog.tsx
import { createElement as createElement4, useEffect, useState } from "react";
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input } from "@timon/ui";

// src/dialog-scope.tsx
import { Fragment, createElement as createElement3 } from "react";
import { scopedToPackage } from "@timon/system";
var DialogScope = scopedToPackage("git", ({ children }) => /* @__PURE__ */ createElement3(Fragment, null, children));

// src/git-remote-create-dialog.tsx
function sanitize(name) {
  return name.replace(/[^A-Za-z0-9._-]/g, "-");
}
function GitRemoteCreateDialog({
  open,
  onOpenChange,
  defaultName,
  branch,
  commits,
  ghAccount,
  busy,
  error,
  onSubmit
}) {
  const [name, setName] = useState(defaultName);
  const [isPrivate, setIsPrivate] = useState(true);
  const [description, setDescription] = useState("");
  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);
  const clean = sanitize(name.trim());
  const valid = clean.length > 0;
  return /* @__PURE__ */ createElement4(Dialog, { open, onOpenChange: (o) => !busy && onOpenChange(o) }, /* @__PURE__ */ createElement4(DialogContent, { style: { maxWidth: 440 } }, /* @__PURE__ */ createElement4(DialogScope, null, /* @__PURE__ */ createElement4(DialogHeader, null, /* @__PURE__ */ createElement4(DialogTitle, { className: "text-[15px]" }, t("create.title"))), /* @__PURE__ */ createElement4("div", { className: "space-y-3" }, /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4("label", { className: "text-[11px] uppercase tracking-[0.12em] text-muted-foreground", htmlFor: "repo-name" }, t("create.repoName")), /* @__PURE__ */ createElement4(
    Input,
    {
      id: "repo-name",
      value: name,
      onChange: (e) => setName(e.target.value),
      className: "h-8 text-[12px]",
      autoFocus: true
    }
  ), /* @__PURE__ */ createElement4("p", { className: "text-[11px] text-muted-foreground/70" }, ghAccount ? `${ghAccount}/${clean || "…"}` : clean || "…", clean && clean !== name.trim() && ` · ${t("create.charsReplaced")}`)), /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4("span", { className: "text-[11px] uppercase tracking-[0.12em] text-muted-foreground" }, t("create.visibility")), /* @__PURE__ */ createElement4("div", { className: "flex gap-1.5" }, /* @__PURE__ */ createElement4(
    Button,
    {
      type: "button",
      variant: isPrivate ? "default" : "outline",
      size: "sm",
      className: "h-7 flex-1 gap-1 text-[11px]",
      onClick: () => setIsPrivate(true)
    },
    /* @__PURE__ */ createElement4(Lock, { className: "size-3" }),
    " ",
    t("create.private")
  ), /* @__PURE__ */ createElement4(
    Button,
    {
      type: "button",
      variant: !isPrivate ? "default" : "outline",
      size: "sm",
      className: "h-7 flex-1 gap-1 text-[11px]",
      onClick: () => setIsPrivate(false)
    },
    /* @__PURE__ */ createElement4(Globe, { className: "size-3" }),
    " ",
    t("create.public")
  )), !isPrivate && /* @__PURE__ */ createElement4("p", { className: "text-[11px] text-warning" }, t("create.publicWarning"), " ", /* @__PURE__ */ createElement4("code", { className: "font-mono" }, ".gitignore"), " ", t("create.publicWarningEnd"))), /* @__PURE__ */ createElement4("div", { className: "space-y-1" }, /* @__PURE__ */ createElement4("label", { className: "text-[11px] uppercase tracking-[0.12em] text-muted-foreground", htmlFor: "repo-desc" }, t("create.description"), " ", /* @__PURE__ */ createElement4("span", { className: "normal-case tracking-normal" }, "(", t("create.optional"), ")")), /* @__PURE__ */ createElement4(
    "textarea",
    {
      id: "repo-desc",
      value: description,
      onChange: (e) => setDescription(e.target.value),
      rows: 2,
      className: "flex w-full resize-none rounded-md border border-input bg-field/40 px-3 py-2 text-[12px] placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]"
    }
  )), /* @__PURE__ */ createElement4("div", { className: "rounded border border-border/60 bg-muted/30 p-2 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement4("div", null, t("create.branchPushed"), " : ", /* @__PURE__ */ createElement4("span", { className: "text-foreground/90" }, branch ?? "—"), branch && ` — ${t("create.becomesDefault")}`), commits !== null && /* @__PURE__ */ createElement4("div", null, t("create.commitsWillLeave", { count: commits })), /* @__PURE__ */ createElement4("div", null, t("create.account"), " : ", /* @__PURE__ */ createElement4("span", { className: "text-foreground/90" }, ghAccount ?? t("create.unknown")))), error && /* @__PURE__ */ createElement4("p", { className: "break-words text-[11.5px] text-red-400" }, error)), /* @__PURE__ */ createElement4(DialogFooter, null, /* @__PURE__ */ createElement4(Button, { variant: "ghost", size: "sm", className: "h-7 text-[11px]", disabled: busy, onClick: () => onOpenChange(false) }, t("cancel")), /* @__PURE__ */ createElement4(
    Button,
    {
      size: "sm",
      className: "h-7 text-[11px]",
      disabled: busy || !valid,
      onClick: () => onSubmit({ name: clean, private: isPrivate, description: description.trim() })
    },
    busy ? t("create.creating") : t("create.createAndPush")
  )))));
}

export {
  CloudDownload,
  CloudUpload,
  Cloud,
  Copy,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitMerge,
  Link2,
  Pencil,
  RefreshCw,
  Settings2,
  Tag,
  Trash2,
  Upload,
  X,
  DialogScope,
  GitRemoteCreateDialog
};
