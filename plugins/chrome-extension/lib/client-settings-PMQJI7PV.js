import {
  ConnectChromePanel,
  EXTENSION_NAME_MAX,
  authorizeExtension,
  canMessageExtension,
  extensionIdFromSearch,
  formatDate,
  isExtensionId,
  listExtensionTokens,
  revokeExtensionToken
} from "/api/ui/plugin-bundles/chrome-extension/client-chunk-6TRHB7CR.js";
import {
  t
} from "/api/ui/plugin-bundles/chrome-extension/client-chunk-CZOG56YB.js";

// src/settings.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { Button } from "@timon/ui";
import { toast } from "@timon/system";
var INPUT = "h-8 w-full min-w-0 rounded-md border border-border bg-field-page px-2 text-[12.5px] [@media_(pointer:coarse)]:text-[16px]";
function TokenList({ tokens, failed, onRevoke }) {
  return /* @__PURE__ */ createElement("section", { className: "space-y-2" }, /* @__PURE__ */ createElement("h3", { className: "text-[13px] font-medium" }, t("list.title")), failed && /* @__PURE__ */ createElement("p", { role: "alert", className: "text-[12px] text-destructive" }, t("list.loadError")), tokens !== null && tokens.length === 0 && /* @__PURE__ */ createElement("p", { className: "text-[12px] text-muted-foreground" }, t("list.empty")), tokens !== null && tokens.length > 0 && /* @__PURE__ */ createElement("ul", { className: "space-y-2" }, tokens.map((row) => /* @__PURE__ */ createElement("li", { key: row.id, className: "flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between" }, /* @__PURE__ */ createElement("div", { className: "min-w-0 space-y-0.5" }, /* @__PURE__ */ createElement("p", { className: "truncate text-[13px] font-medium" }, row.name), row.remote_origin && /* @__PURE__ */ createElement("p", { className: "break-all text-[11px] text-muted-foreground", "data-testid": "token-remote-origin" }, t("list.remote", { origin: row.remote_origin })), /* @__PURE__ */ createElement("p", { className: "break-all text-[11px] text-muted-foreground" }, t("list.extensionId", { id: row.extension_id })), /* @__PURE__ */ createElement("p", { className: "text-[11px] text-muted-foreground" }, row.last_seen_at === null ? t("list.neverSeen") : t("list.lastSeen", { date: formatDate(row.last_seen_at) }))), /* @__PURE__ */ createElement(Button, { type: "button", size: "sm", variant: "outline", className: "h-7 text-[12px]", onClick: () => onRevoke(row.id) }, t("list.revoke"))))));
}
function ChromeExtensionSettings() {
  const [extensionId, setExtensionId] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [tokens, setTokens] = useState(null);
  const [listFailed, setListFailed] = useState(false);
  const refresh = useCallback(async () => {
    const rows = await listExtensionTokens();
    setListFailed(rows === null);
    if (rows !== null) setTokens(rows);
  }, []);
  useEffect(() => {
    setExtensionId(extensionIdFromSearch(window.location.search));
    void refresh();
  }, [refresh]);
  const idTrimmed = extensionId.trim();
  const idInvalid = idTrimmed !== "" && !isExtensionId(idTrimmed);
  const authorize = async (event) => {
    event.preventDefault();
    if (!isExtensionId(idTrimmed)) return;
    setBusy(true);
    setError(null);
    const result = await authorizeExtension({ extensionId: idTrimmed, name });
    setBusy(false);
    await refresh();
    if (result.ok) {
      toast.success(t("authorize.success"));
      return;
    }
    setError(t(`authorize.errors.${result.reason}`));
  };
  const revoke = async (id) => {
    if (await revokeExtensionToken(id)) toast.success(t("list.revoked"));
    else toast.error(t("list.revokeError"));
    await refresh();
  };
  return /* @__PURE__ */ createElement("div", { className: "space-y-6" }, /* @__PURE__ */ createElement(ConnectChromePanel, null), /* @__PURE__ */ createElement("details", { className: "group space-y-4 rounded-md bg-muted/20 px-4 py-3" }, /* @__PURE__ */ createElement("summary", { className: "cursor-pointer text-[13px] font-medium" }, t("connect.advanced.title")), /* @__PURE__ */ createElement("p", { className: "mt-2 max-w-[65ch] text-[12px] leading-snug text-muted-foreground" }, t("connect.advanced.hint")), /* @__PURE__ */ createElement("div", { className: "mt-4 space-y-6" }, /* @__PURE__ */ createElement("p", { className: "max-w-[65ch] text-[13px] leading-snug text-muted-foreground" }, t("description")), /* @__PURE__ */ createElement("form", { onSubmit: (event) => void authorize(event), "aria-label": t("authorize.title"), className: "space-y-3 rounded-md bg-muted/30 px-4 py-3" }, /* @__PURE__ */ createElement("h3", { className: "text-[13px] font-medium" }, t("authorize.title")), !canMessageExtension() && /* @__PURE__ */ createElement("p", { className: "text-[12px] text-muted-foreground" }, t("authorize.notChrome")), /* @__PURE__ */ createElement("label", { className: "block space-y-1 text-[12px]" }, /* @__PURE__ */ createElement("span", null, t("authorize.idLabel")), /* @__PURE__ */ createElement(
    "input",
    {
      className: INPUT,
      spellCheck: false,
      autoComplete: "off",
      maxLength: 32,
      "aria-invalid": idInvalid,
      value: extensionId,
      onChange: (event) => setExtensionId(event.target.value)
    }
  ), idInvalid && /* @__PURE__ */ createElement("span", { role: "alert", className: "block text-[11px] text-destructive" }, t("authorize.errors.invalid_id"))), /* @__PURE__ */ createElement("label", { className: "block space-y-1 text-[12px]" }, /* @__PURE__ */ createElement("span", null, t("authorize.nameLabel")), /* @__PURE__ */ createElement("input", { className: INPUT, maxLength: EXTENSION_NAME_MAX, placeholder: t("authorize.namePlaceholder"), value: name, onChange: (event) => setName(event.target.value) })), error && /* @__PURE__ */ createElement("p", { role: "alert", className: "text-[12px] text-destructive" }, error), /* @__PURE__ */ createElement(Button, { type: "submit", size: "sm", className: "h-7 text-[12px]", disabled: busy || !isExtensionId(idTrimmed) }, busy ? t("authorize.working") : t("authorize.submit"))), /* @__PURE__ */ createElement(TokenList, { tokens, failed: listFailed, onRevoke: (id) => void revoke(id) }))));
}
export {
  ChromeExtensionSettings
};
