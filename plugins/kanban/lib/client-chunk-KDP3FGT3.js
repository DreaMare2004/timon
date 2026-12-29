import {
  DIFF_LINE_CLASS
} from "/api/ui/plugin-bundles/kanban/client-chunk-UALQXE7V.js";
import {
  diffLineKind
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import {
  Check,
  GitMerge,
  LoaderCircle,
  Send
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-conflict-dialog.tsx
import { createElement, Fragment, useMemo, useState } from "react";
import { Textarea, WidgetButton } from "@timon/system";
import { cn, Dialog, DialogContent, DialogDescription, DialogTitle, t } from "@timon/ui";

// src/conflict-dialog-context.ts
import { createContext, useContext } from "react";
var ConflictDialogContext = createContext(null);
function useConflictDialog() {
  return useContext(ConflictDialogContext);
}

// src/conflict-model.ts
function conflictBlocks(merged) {
  if (!merged) return 0;
  let n = 0;
  for (const line of merged.split("\n")) if (line.startsWith("<<<<<<<")) n++;
  return n;
}
function hasConflictMarkers(text) {
  return /^(?:<{7}(?: |$)|>{7}(?: |$)|\|{7}(?: |$)|={7}\r?$)/m.test(text);
}
var CONTEXT = 3;
var MAX_SHOWN_LINES = 600;
function condense(rows, keep, shown) {
  const wanted = new Uint8Array(rows.length);
  rows.forEach((row, i) => {
    if (!keep(row)) return;
    for (let k = Math.max(0, i - CONTEXT); k <= Math.min(rows.length - 1, i + CONTEXT); k++) wanted[k] = 1;
  });
  const out = [];
  let skipped = 0;
  rows.forEach((row, i) => {
    if (wanted[i]) {
      if (skipped) {
        out.push({ kind: "gap", count: skipped });
        skipped = 0;
      }
      out.push(shown(row, i));
    } else skipped++;
  });
  if (skipped) out.push({ kind: "gap", count: skipped });
  return out;
}
function conflictHunks(merged) {
  const rows = [];
  let side = "same";
  for (const text of merged.split("\n")) {
    if (text.startsWith("<<<<<<<")) {
      rows.push({ text, kind: "marker" });
      side = "ours";
      continue;
    }
    if (side === "ours" && text.startsWith("|||||||")) {
      rows.push({ text, kind: "marker" });
      side = "base";
      continue;
    }
    if (side !== "same" && /^={7}\r?$/.test(text)) {
      rows.push({ text, kind: "marker" });
      side = "theirs";
      continue;
    }
    if (side !== "same" && text.startsWith(">>>>>>>")) {
      rows.push({ text, kind: "marker" });
      side = "same";
      continue;
    }
    rows.push({ text, kind: side });
  }
  return condense(rows, (r) => r.kind !== "same", (r, i) => ({ kind: r.kind, text: r.text, line: i + 1 }));
}
var MAX_DIFF_CELLS = 4e6;
function lineDiff(before, after) {
  const a = before.split("\n");
  const b = after.split("\n");
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  const out = a.slice(0, head).map((text) => ({ kind: "same", text }));
  if (midA.length * midB.length > MAX_DIFF_CELLS) {
    for (const text of midA) out.push({ kind: "del", text });
    for (const text of midB) out.push({ kind: "add", text });
  } else {
    const cols = midB.length + 1;
    const lcs = new Uint32Array((midA.length + 1) * cols);
    const cell = (i2, j2) => lcs[i2 * cols + j2] ?? 0;
    for (let i2 = midA.length - 1; i2 >= 0; i2--) {
      for (let j2 = midB.length - 1; j2 >= 0; j2--) {
        lcs[i2 * cols + j2] = midA[i2] === midB[j2] ? cell(i2 + 1, j2 + 1) + 1 : Math.max(cell(i2 + 1, j2), cell(i2, j2 + 1));
      }
    }
    let i = 0;
    let j = 0;
    while (i < midA.length && j < midB.length) {
      const left = midA[i] ?? "";
      const right = midB[j] ?? "";
      if (left === right) {
        out.push({ kind: "same", text: left });
        i++;
        j++;
      } else if (cell(i + 1, j) >= cell(i, j + 1)) {
        out.push({ kind: "del", text: left });
        i++;
      } else {
        out.push({ kind: "add", text: right });
        j++;
      }
    }
    for (; i < midA.length; i++) out.push({ kind: "del", text: midA[i] ?? "" });
    for (; j < midB.length; j++) out.push({ kind: "add", text: midB[j] ?? "" });
  }
  for (const text of a.slice(a.length - tail)) out.push({ kind: "same", text });
  return out;
}
function shownDiff(before, after) {
  const diff = lineDiff(before, after);
  if (!diff.some((d) => d.kind !== "same")) return [];
  let line = 0;
  const rows = diff.map((d) => ({ ...d, line: d.kind === "del" ? null : ++line }));
  return condense(rows, (d) => d.kind !== "same", (d) => ({ kind: d.kind, text: d.text, line: d.line }));
}
function capLines(lines) {
  if (lines.length <= MAX_SHOWN_LINES) return { lines: [...lines], hidden: 0 };
  return { lines: lines.slice(0, MAX_SHOWN_LINES), hidden: lines.length - MAX_SHOWN_LINES };
}

// src/product-conflict-dialog.tsx
var ISLAND = "rounded-lg bg-foreground/[0.035]";
var CHIP = "inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[10.5px] font-medium";
var WARNING = "bg-warning/10 text-warning";
var GREEN = "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
var MUTED = "bg-foreground/[0.06] text-muted-foreground";
var ERROR = "text-[11.5px] text-red-600 dark:text-red-400";
var PRESSED = "aria-pressed:bg-primary/15 aria-pressed:text-foreground";
var LINE_CLASS = {
  same: DIFF_LINE_CLASS.context,
  add: DIFF_LINE_CLASS.add,
  del: DIFF_LINE_CLASS.del,
  marker: "text-warning",
  ours: DIFF_LINE_CLASS.context,
  base: "text-muted-foreground",
  theirs: DIFF_LINE_CLASS.context
};
function CodeLines({ lines, label }) {
  const { lines: shown, hidden } = capLines(lines);
  return /* @__PURE__ */ createElement("div", { className: "flex min-w-0 flex-col gap-1" }, /* @__PURE__ */ createElement("pre", { "aria-label": label, className: "scrollbar-thin max-h-[40vh] w-full overflow-auto rounded-md bg-background/60 py-1.5 font-mono text-[11px] leading-[1.5]" }, /* @__PURE__ */ createElement("div", { className: "w-max min-w-full" }, shown.map((line, i) => line.kind === "gap" ? /* @__PURE__ */ createElement("div", { key: i, "data-line": "gap", className: "px-2 font-sans italic text-muted-foreground" }, t("forgeConflict.gap", { count: line.count })) : /* @__PURE__ */ createElement("div", { key: i, "data-line": line.kind, className: cn("whitespace-pre px-2", LINE_CLASS[line.kind]) }, line.kind === "add" ? "+ " : line.kind === "del" ? "- " : "  ", line.text || " ")))), hidden > 0 && /* @__PURE__ */ createElement("p", { className: "text-[11px] text-muted-foreground" }, t("forgeConflict.hidden", { count: hidden })));
}
function Row({ label, children }) {
  return /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-baseline justify-between gap-3 text-xs" }, /* @__PURE__ */ createElement("dt", { className: "min-w-0 text-muted-foreground" }, label), /* @__PURE__ */ createElement("dd", { className: "min-w-0 shrink-0 truncate text-right" }, children));
}
function resolvedText(file) {
  const r = file.resolution;
  if (!r) return null;
  if (r.choice === "contributor") return file.contributor;
  if (r.choice === "target") return file.target;
  return r.text;
}
function FileBlock({ file, base, open, busy, editing, suggestion, onChoose, onEdit, onEditText, onCancelEdit, onSaveText, onSuggest, onApply, onIgnore }) {
  const blocks = conflictBlocks(file.merged);
  const choice = file.resolution?.choice ?? null;
  const working = busy !== null;
  const state = choice === null ? "todo" : choice;
  const resolved = resolvedText(file);
  const resolution = useMemo(
    () => resolved !== null && file.contributor !== null ? shownDiff(file.contributor, resolved) : null,
    [resolved, file.contributor]
  );
  const suggested = useMemo(
    () => suggestion !== void 0 && file.contributor !== null ? shownDiff(file.contributor, suggestion) : null,
    [suggestion, file.contributor]
  );
  const hunks = useMemo(() => file.merged !== null ? conflictHunks(file.merged) : null, [file.merged]);
  const markersLeft = editing !== void 0 && hasConflictMarkers(editing);
  return /* @__PURE__ */ createElement("section", { "data-conflict-file": file.path, className: cn(ISLAND, "flex min-w-0 flex-col gap-2 p-3"), "aria-label": file.path }, /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-center gap-2" }, /* @__PURE__ */ createElement("h3", { className: "min-w-0 truncate text-[12px] font-medium text-foreground", title: file.path }, file.path, /* @__PURE__ */ createElement("span", { className: "font-normal text-muted-foreground" }, " · ", t("forgeConflict.file.blocks", { count: blocks }))), file.sensitive && /* @__PURE__ */ createElement("span", { "data-conflict-sensitive": "", title: t("forgeConflict.file.sensitiveHint"), className: cn(CHIP, WARNING) }, t("forgeConflict.file.sensitive")), /* @__PURE__ */ createElement("span", { "data-conflict-state": state, className: cn(CHIP, "ml-auto", choice === null ? MUTED : GREEN) }, t(`forgeConflict.file.state.${state}`, { base }))), editing !== void 0 ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    Textarea,
    {
      className: "scrollbar-thin min-h-48 resize-y font-mono text-[11.5px] leading-[1.5]",
      "data-conflict-editor": "",
      value: editing,
      onChange: (e) => onEditText(e.target.value),
      rows: 14,
      autoFocus: true,
      spellCheck: false,
      "aria-label": t("forgeConflict.file.editLabel", { path: file.path })
    }
  ), markersLeft && /* @__PURE__ */ createElement("p", { className: ERROR }, t("forgeConflict.file.markersLeft")), /* @__PURE__ */ createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement(WidgetButton, { onClick: onCancelEdit, disabled: working, label: t("forgeConflict.file.cancel") }), /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-conflict-save": "",
      onClick: onSaveText,
      disabled: working || markersLeft || editing.trim() === "",
      label: busy?.what === "file" && busy.path === file.path ? t("forgeConflict.file.saving") : t("forgeConflict.file.save")
    }
  ))) : suggestion !== void 0 ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.suggestion")), suggested === null ? /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.unreadable")) : suggested.length === 0 ? /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.noChange")) : /* @__PURE__ */ createElement(CodeLines, { lines: suggested, label: t("forgeConflict.file.suggestion") }), /* @__PURE__ */ createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement(WidgetButton, { "data-conflict-ignore": "", onClick: onIgnore, disabled: working, label: t("forgeConflict.file.ignore") }), /* @__PURE__ */ createElement(WidgetButton, { "data-conflict-apply": "", onClick: onApply, disabled: working, label: t("forgeConflict.file.apply") }))) : choice !== null ? /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.resolutionDiff")), resolution === null ? /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.unreadable")) : resolution.length === 0 ? /* @__PURE__ */ createElement("p", { "data-conflict-no-change": "", className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.noChange")) : /* @__PURE__ */ createElement(CodeLines, { lines: resolution, label: t("forgeConflict.file.resolutionDiff") })) : hunks === null ? /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.file.unreadable")) : /* @__PURE__ */ createElement(CodeLines, { lines: hunks, label: file.path }), open && editing === void 0 && suggestion === void 0 && /* @__PURE__ */ createElement("div", { className: "flex flex-wrap gap-2" }, /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-conflict-keep": "contributor",
      "aria-pressed": choice === "contributor",
      className: PRESSED,
      onClick: () => onChoose({ choice: "contributor" }),
      disabled: working || file.contributor === null,
      label: t("forgeConflict.file.keepContributor")
    }
  ), /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-conflict-keep": "target",
      "aria-pressed": choice === "target",
      className: PRESSED,
      onClick: () => onChoose({ choice: "target" }),
      disabled: working || file.target === null,
      label: t("forgeConflict.file.keepTarget", { base })
    }
  ), /* @__PURE__ */ createElement(WidgetButton, { "data-conflict-edit": "", onClick: onEdit, disabled: working, label: t("forgeConflict.file.edit") }), /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-conflict-suggest": "",
      onClick: onSuggest,
      disabled: working,
      icon: busy?.what === "suggest" && busy.path === file.path ? /* @__PURE__ */ createElement(LoaderCircle, { className: "size-3.5 animate-spin" }) : void 0,
      label: busy?.what === "suggest" && busy.path === file.path ? t("forgeConflict.file.suggesting") : t("forgeConflict.file.suggest")
    }
  )));
}
function StepItem({ index, label, state }) {
  return /* @__PURE__ */ createElement(
    "li",
    {
      "data-conflict-step": index,
      "data-state": state,
      "aria-current": state === "current" ? "step" : void 0,
      className: cn("flex items-center gap-2.5 rounded-md px-2 py-2 text-[12.5px]", state === "current" ? "bg-foreground/[0.06] text-foreground" : "text-muted-foreground")
    },
    /* @__PURE__ */ createElement("span", { className: cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] tabular-nums", state === "done" ? GREEN : "bg-foreground/[0.06]") }, state === "done" ? /* @__PURE__ */ createElement(Check, { className: "size-3", "aria-hidden": true }) : index),
    label
  );
}
function PreviewDiff({ diff }) {
  if (!diff) return /* @__PURE__ */ createElement("p", { className: "text-[11.5px] text-muted-foreground" }, t("forgeConflict.preview.unavailable"));
  const lines = diff.text.split("\n");
  return /* @__PURE__ */ createElement("div", { className: "flex min-w-0 flex-col gap-1" }, /* @__PURE__ */ createElement("pre", { "data-conflict-preview": "", className: "scrollbar-thin max-h-[48vh] w-full overflow-auto rounded-md bg-background/60 py-1.5 font-mono text-[11px] leading-[1.5]" }, /* @__PURE__ */ createElement("div", { className: "w-max min-w-full" }, lines.slice(0, 3e3).map((line, i) => /* @__PURE__ */ createElement("div", { key: i, className: cn("whitespace-pre px-2", DIFF_LINE_CLASS[diffLineKind(line)]) }, line || " ")))), (diff.truncated || lines.length > 3e3) && /* @__PURE__ */ createElement("p", { className: "text-[11px] text-muted-foreground" }, t("forgeConflict.preview.cut")));
}
function ProductConflictDialog() {
  const host = useConflictDialog();
  const [editing, setEditing] = useState({});
  if (!host) return null;
  const { pull, load, conflict, diff, account, busy, error, suggestions, close: onClose } = host;
  const without = (map, path) => {
    const next = { ...map };
    delete next[path];
    return next;
  };
  const choose = async (path, resolution) => {
    if (await host.resolve(path, resolution)) setEditing((m) => without(m, path));
  };
  const files = conflict?.files ?? [];
  const left = files.filter((f) => !f.resolution).length;
  const step = !conflict || conflict.state === "open" ? 2 : conflict.state === "proposed" ? 3 : 4;
  const branch = conflict ? `${conflict.head.repository.split("/")[0] ?? ""}:${conflict.head.ref}` : "";
  const base = conflict?.base.ref ?? "main";
  const working = busy !== null;
  const stepState = (i) => i < step ? "done" : i === step ? "current" : "next";
  return /* @__PURE__ */ createElement(Dialog, { open: true, onOpenChange: (o) => {
    if (!o && !working) onClose();
  } }, /* @__PURE__ */ createElement(DialogContent, { "data-conflict-dialog": "", className: "flex max-h-[88vh] max-w-[900px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ createElement(DialogTitle, { className: "flex min-w-0 items-center gap-2 text-sm" }, /* @__PURE__ */ createElement(GitMerge, { className: "size-4 shrink-0 text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement("span", { className: "truncate" }, conflict ? t("forgeConflict.title", { number: pull.number, branch }) : t("forgeConflict.titleLoading", { number: pull.number })), conflict && /* @__PURE__ */ createElement("span", { "data-conflict-count": "", className: cn(CHIP, WARNING) }, t("forgeConflict.files", { count: files.length }))), /* @__PURE__ */ createElement(DialogDescription, { className: "sr-only" }, pull.title), load.kind === "loading" ? /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 py-10 text-xs text-muted-foreground" }, /* @__PURE__ */ createElement(LoaderCircle, { className: "size-3.5 animate-spin", "aria-hidden": true }), t("forgeConflict.preparing")) : load.kind === "error" || !conflict ? /* @__PURE__ */ createElement("p", { "data-conflict-load-error": "", className: cn(ERROR, "py-6") }, load.kind === "error" ? load.message : t("forgeConflict.preparing")) : /* @__PURE__ */ createElement("div", { className: "grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[14rem_minmax(0,1fr)]" }, /* @__PURE__ */ createElement("section", { className: cn(ISLAND, "p-3"), "aria-label": t("forgeConflict.steps.title") }, /* @__PURE__ */ createElement("h3", { className: "px-2 pb-1.5 text-[11.5px] font-medium text-muted-foreground" }, t("forgeConflict.steps.title")), /* @__PURE__ */ createElement("ol", { className: "flex flex-col gap-0.5" }, /* @__PURE__ */ createElement(StepItem, { index: 1, label: t("forgeConflict.steps.checks"), state: "done" }), /* @__PURE__ */ createElement(StepItem, { index: 2, label: t("forgeConflict.steps.resolution"), state: stepState(2) }), /* @__PURE__ */ createElement(StepItem, { index: 3, label: t("forgeConflict.steps.preview"), state: stepState(3) }), /* @__PURE__ */ createElement(StepItem, { index: 4, label: t("forgeConflict.steps.publish"), state: stepState(4) }))), /* @__PURE__ */ createElement("div", { className: "scrollbar-thin flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto" }, /* @__PURE__ */ createElement("section", { className: cn(ISLAND, "flex flex-col gap-2 p-3"), "aria-label": t("forgeConflict.checks.title") }, /* @__PURE__ */ createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("forgeConflict.checks.title")), /* @__PURE__ */ createElement("dl", { className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement(Row, { label: t("forgeConflict.checks.account") }, account ?? /* @__PURE__ */ createElement("span", { className: "text-red-600 dark:text-red-400" }, t("forgeConflict.checks.noAccount"))), /* @__PURE__ */ createElement(Row, { label: t("forgeConflict.checks.method") }, t("forgeConflict.checks.methodValue")))), step === 2 ? files.map((file) => /* @__PURE__ */ createElement(
    FileBlock,
    {
      key: file.path,
      file,
      base,
      open: true,
      busy,
      editing: editing[file.path],
      suggestion: suggestions[file.path],
      onChoose: (r) => {
        void choose(file.path, r);
      },
      onEdit: () => setEditing((m) => ({ ...m, [file.path]: file.resolution?.choice === "text" && file.resolution.text !== null ? file.resolution.text : file.merged ?? "" })),
      onEditText: (text) => setEditing((m) => ({ ...m, [file.path]: text })),
      onCancelEdit: () => setEditing((m) => without(m, file.path)),
      onSaveText: () => {
        void choose(file.path, { choice: "text", text: editing[file.path] ?? "" });
      },
      onSuggest: () => {
        void host.suggest(file.path);
      },
      onApply: () => {
        void choose(file.path, { choice: "text", text: suggestions[file.path] ?? "" });
      },
      onIgnore: () => host.ignoreSuggestion(file.path)
    }
  )) : /* @__PURE__ */ createElement("section", { className: cn(ISLAND, "flex min-w-0 flex-col gap-2 p-3"), "aria-label": t("forgeConflict.preview.title") }, /* @__PURE__ */ createElement("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t("forgeConflict.preview.title")), conflict.commit_sha && /* @__PURE__ */ createElement("dl", null, /* @__PURE__ */ createElement(Row, { label: t("forgeConflict.preview.commit") }, /* @__PURE__ */ createElement("span", { className: "tabular-nums", title: conflict.commit_sha }, conflict.commit_sha.slice(0, 12)))), /* @__PURE__ */ createElement(PreviewDiff, { diff })))), error && /* @__PURE__ */ createElement("p", { "data-conflict-error": "", className: ERROR }, error), /* @__PURE__ */ createElement("div", { className: "flex flex-wrap items-center justify-end gap-2" }, /* @__PURE__ */ createElement("p", { className: "mr-auto text-[11.5px] text-muted-foreground" }, t("forgeConflict.note")), conflict && step < 4 && /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-conflict-discard": "",
      onClick: () => {
        void host.discard();
      },
      disabled: working,
      label: busy?.what === "discard" ? t("forgeConflict.discarding") : t("forgeConflict.discard")
    }
  ), /* @__PURE__ */ createElement(WidgetButton, { "data-conflict-close": "", onClick: onClose, disabled: working, label: t("forgeConflict.close") }), step === 2 && conflict && /* @__PURE__ */ createElement(
    WidgetButton,
    {
      primary: true,
      "data-conflict-next": "",
      onClick: () => {
        void host.propose();
      },
      disabled: working || left > 0,
      title: left > 0 ? t("forgeConflict.left", { count: left }) : void 0,
      icon: busy?.what === "propose" ? /* @__PURE__ */ createElement(LoaderCircle, { className: "size-3.5 animate-spin" }) : void 0,
      label: busy?.what === "propose" ? t("forgeConflict.committing") : t("forgeConflict.next")
    }
  ), step === 3 && conflict?.proposal_id && /* @__PURE__ */ createElement(
    WidgetButton,
    {
      primary: true,
      "data-conflict-publish": "",
      onClick: host.publish,
      icon: /* @__PURE__ */ createElement(Send, { className: "size-3.5" }),
      label: t("forgeConflict.publish")
    }
  ))));
}

export {
  ConflictDialogContext,
  ProductConflictDialog
};
