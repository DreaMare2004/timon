import {
  ExternalLink,
  t
} from "/api/ui/plugin-bundles/workflows/client-chunk-4ZWGBD2M.js";

// src/chat-trace-widget.tsx
import { createElement } from "react";
import { Link, MissionSpansTimeline, useChatRail } from "@timon/system";
function ChatTraceWidget() {
  const chat = useChatRail();
  const missionId = chat?.currentMissionId ?? null;
  if (!chat) return null;
  if (!missionId) return /* @__PURE__ */ createElement("p", { className: "px-3 py-4 text-[11px] text-muted-foreground" }, t("workflows.noMission"));
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement("div", { className: "flex justify-end px-3 pt-2" }, /* @__PURE__ */ createElement(Link, { prefetch: false, href: `/trace/${encodeURIComponent(missionId)}`, className: "inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline" }, /* @__PURE__ */ createElement(ExternalLink, { className: "size-3" }), t("workflows.openTrace"))), /* @__PURE__ */ createElement(MissionSpansTimeline, { missionId, live: true, filterable: false, emptyLabel: t("workflows.noSpans"), followTail: true }));
}
export {
  ChatTraceWidget
};
