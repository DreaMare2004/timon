import {
  PackageScope,
  t
} from "/api/ui/plugin-bundles/vault/client-chunk-ND4OAT2C.js";

// src/vault-note-panel.tsx
import { createElement, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { mdToSafeHtml } from "@timon/system";
import { NativeViewCover } from "@timon/ui";

// src/vault-frontmatter.ts
function wikilinkTarget(value) {
  const m = /^\[\[([^\]]+)\]\]$/.exec(value.trim());
  if (!m) return null;
  const inner = m[1] ?? "";
  const target = (inner.split("|")[0] ?? "").split(/[#^]/)[0]?.trim();
  return target ? target : null;
}
function wikilinkLabel(value) {
  const m = /^\[\[([^\]]+)\]\]$/.exec(value.trim());
  if (!m) return value;
  const inner = m[1] ?? "";
  const [target, alias] = inner.split("|");
  return (alias ?? target ?? value).trim();
}
function unquote(s) {
  const t2 = s.trim();
  if (t2.length > 1 && (t2.startsWith('"') && t2.endsWith('"') || t2.startsWith("'") && t2.endsWith("'"))) {
    return t2.slice(1, -1);
  }
  return t2;
}
function splitInline(raw) {
  const out = [];
  let cur = "";
  let depth = 0;
  let quote = null;
  for (const ch of raw) {
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === "[") depth++;
    if (ch === "]") depth--;
    if (ch === "," && depth <= 0) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out.map(unquote).filter((v) => v !== "");
}
function parseVaultNote(raw) {
  const text = raw.replace(/^﻿/, "");
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!m) return { props: [], body: text };
  const props = [];
  let current = null;
  for (const line of (m[1] ?? "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && current) {
      const v = unquote(item[1] ?? "");
      if (v) current.values.push(v);
      current.list = true;
      continue;
    }
    const kv = /^([^:\s][^:]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const key = (kv[1] ?? "").trim();
    const rest = (kv[2] ?? "").trim();
    if (rest.startsWith("[") && rest.endsWith("]")) {
      current = { key, values: splitInline(rest.slice(1, -1)), list: true };
    } else if (rest === "") {
      current = { key, values: [], list: false };
    } else {
      current = { key, values: [unquote(rest)], list: false };
    }
    props.push(current);
  }
  return {
    props: props.filter((p) => p.values.length > 0),
    body: text.slice(m[0].length)
  };
}

// src/vault-note-panel.tsx
function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;");
}
var TAG_KEYS = /* @__PURE__ */ new Set(["tags", "tag", "keywords"]);
function NoteProperties({
  props,
  onFollowLink
}) {
  if (props.length === 0) return null;
  const renderValue = (key, value, i) => {
    const target = wikilinkTarget(value);
    if (target) {
      return /* @__PURE__ */ createElement(
        "button",
        {
          key: `${value}-${i}`,
          type: "button",
          onClick: () => onFollowLink(target),
          className: "max-w-full truncate rounded text-[11px] text-primary underline decoration-dotted underline-offset-2 hover:decoration-solid"
        },
        wikilinkLabel(value)
      );
    }
    if (TAG_KEYS.has(key.toLowerCase())) {
      return /* @__PURE__ */ createElement(
        "span",
        {
          key: `${value}-${i}`,
          className: "rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] text-muted-foreground"
        },
        "#",
        value.replace(/^#/, "")
      );
    }
    return /* @__PURE__ */ createElement("span", { key: `${value}-${i}`, className: "text-[11px] text-foreground" }, value);
  };
  return /* @__PURE__ */ createElement("dl", { className: "grid grid-cols-[minmax(72px,auto)_1fr] gap-x-4 gap-y-1.5 bg-muted/20 px-4 py-3" }, props.map((prop) => /* @__PURE__ */ createElement("div", { key: prop.key, className: "contents" }, /* @__PURE__ */ createElement("dt", { className: "truncate pt-0.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground" }, prop.key), /* @__PURE__ */ createElement("dd", { className: "flex min-w-0 flex-wrap items-center gap-1.5" }, prop.values.map((v, i) => renderValue(prop.key, v, i))))));
}
function VaultNotePanel({ noteId, vaultId, onClose, onFollowLink }) {
  const [note, setNote] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let cancelled = false;
    setNote(null);
    setError(null);
    fetch(`/api/ui/vault/note?id=${encodeURIComponent(noteId)}${vaultId && vaultId !== "all" ? `&vault=${encodeURIComponent(vaultId)}` : ""}`).then((res) => {
      if (!res.ok) throw new Error(res.status === 404 ? t("ui.noteNotFound") : `HTTP ${res.status}`);
      return res.json();
    }).then((json) => {
      if (!cancelled) setNote(json);
    }).catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : t("ui.unknownError"));
    });
    return () => {
      cancelled = true;
    };
  }, [noteId, vaultId]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const { props, body } = parseVaultNote(note?.content ?? "");
  const html = note ? mdToSafeHtml(body).replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_m, target, label) => `<a href="#" data-wikilink="${encodeURIComponent(target.split(/[#^]/)[0].trim())}">${escapeHtml(label ?? target)}</a>`
  ) : "";
  return createPortal(
    /* @__PURE__ */ createElement(PackageScope, null, /* @__PURE__ */ createElement(
      "div",
      {
        className: "timon-window-layer fixed inset-0 z-50 grid place-items-center bg-background/60 p-6 backdrop-blur-sm",
        onClick: onClose
      },
      /* @__PURE__ */ createElement(NativeViewCover, null),
      /* @__PURE__ */ createElement(
        "div",
        {
          onClick: (e) => e.stopPropagation(),
          className: "flex max-h-[85vh] w-[min(760px,92vw)] flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-elev-3"
        },
        /* @__PURE__ */ createElement("header", { className: "flex items-start justify-between gap-3 px-4 py-3" }, /* @__PURE__ */ createElement("div", { className: "min-w-0" }, /* @__PURE__ */ createElement("div", { className: "truncate text-sm text-foreground" }, note?.title ?? noteId.split("/").pop()), /* @__PURE__ */ createElement("div", { className: "truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground" }, noteId)), /* @__PURE__ */ createElement(
          "button",
          {
            type: "button",
            onClick: onClose,
            "aria-label": t("ui.closeNote"),
            className: "shrink-0 rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          },
          "✕"
        )),
        note && /* @__PURE__ */ createElement(NoteProperties, { props, onFollowLink }),
        /* @__PURE__ */ createElement(
          "div",
          {
            className: "chat-bubble min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm text-foreground [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_a]:break-words [&_code]:break-words",
            onClick: (e) => {
              const target = e.target.closest("[data-wikilink]");
              if (!target) return;
              e.preventDefault();
              const id = target.getAttribute("data-wikilink");
              if (id) onFollowLink(decodeURIComponent(id));
            },
            dangerouslySetInnerHTML: {
              __html: error ? `<p style="opacity:.5">${escapeHtml(error)}</p>` : note ? html : `<p style="opacity:.5">${escapeHtml(t("ui.loadingNote"))}</p>`
            }
          }
        )
      )
    )),
    document.body
  );
}

export {
  VaultNotePanel
};
