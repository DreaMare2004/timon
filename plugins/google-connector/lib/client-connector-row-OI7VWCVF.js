import {
  ChevronRight,
  GoogleMark,
  connectorStatus,
  t,
  useGoogleAccounts
} from "/api/ui/plugin-bundles/google-connector/client-chunk-EAVZFMGC.js";
import {
  GOOGLE_CONNECTOR_ROUTE,
  connectorAbsent
} from "/api/ui/plugin-bundles/google-connector/client-chunk-HRLPETO7.js";

// src/connector-row.tsx
import { createElement } from "react";
import { TonePill, usePageAddress } from "@timon/system";
import { useMcpTab } from "@timon/ui";
function googleRowMatches(query) {
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  const words = ["google", t("title"), t("service.gmail"), t("service.calendar"), t("service.drive")];
  return words.some((w) => fold(w).includes(q));
}
function GoogleConnectorRow() {
  const { go } = usePageAddress();
  const tab = useMcpTab();
  const { state } = useGoogleAccounts();
  if (tab?.category || state.kind !== "ready" || connectorAbsent(state.answer.connector) || !googleRowMatches(tab?.query ?? "")) return null;
  const connected = state.answer.accounts.length > 0;
  if (tab && (tab.connectedOnly ? !connected : connected && !tab.query)) return null;
  const status = connectorStatus(state.answer);
  return /* @__PURE__ */ createElement("section", { "aria-labelledby": "mcp-google-connector", className: tab?.connectedOnly ? void 0 : "mb-8", "data-google-connector-row": true }, /* @__PURE__ */ createElement(
    "h2",
    {
      id: "mcp-google-connector",
      "data-toc": tab?.connectedOnly ? void 0 : t("title"),
      className: tab?.connectedOnly ? "sr-only" : "m-0 mb-3 text-[18px] font-semibold -tracking-[0.01em]"
    },
    t("title")
  ), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => go(GOOGLE_CONNECTOR_ROUTE),
      className: "flex w-full items-center gap-3 rounded-[20px] bg-card p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ createElement("span", { className: "grid size-11 shrink-0 place-items-center rounded-[26%] bg-muted" }, /* @__PURE__ */ createElement(GoogleMark, { className: "size-5" })),
    /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 space-y-0.5" }, /* @__PURE__ */ createElement("span", { className: "block truncate text-[14.5px] font-semibold" }, t("rowTitle")), /* @__PURE__ */ createElement(TonePill, { tone: status.tone }, status.text)),
    /* @__PURE__ */ createElement(ChevronRight, { "aria-hidden": true, className: "size-4 shrink-0 text-muted-foreground" })
  ));
}
export {
  GoogleConnectorRow,
  googleRowMatches
};
