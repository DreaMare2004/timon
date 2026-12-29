import {
  useTerminalInsert
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-X4U6Z6TZ.js";
import {
  TerminalView
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-T4X25R6G.js";
import {
  cwdLabel,
  newTerminalTab,
  t
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-XRYYXGNV.js";

// src/island.tsx
import { createElement, useEffect, useRef, useState } from "react";
import { fetchTerminalStatus } from "@timon/system";
import { useIslandContent } from "@timon/ui";
function TerminalIsland() {
  const { params, active, close, setTitle, setParams } = useIslandContent();
  const sessionId = typeof params.sessionId === "string" ? params.sessionId : "";
  const fresh = params.fresh === true && !sessionId;
  const [ended, setEnded] = useState(false);
  const insert = useTerminalInsert(sessionId);
  const starting = useRef(false);
  useEffect(() => {
    if (!fresh || starting.current) return;
    starting.current = true;
    const scope = typeof params.scope === "string" ? params.scope : null;
    void newTerminalTab({ scope }).then((next) => {
      if (next) setParams(next);
      else setEnded(true);
    });
  }, [fresh, params.scope, setParams]);
  useEffect(() => {
    if (fresh) return;
    let alive = true;
    setEnded(false);
    void fetchTerminalStatus().then((status) => {
      if (!alive || !status.enabled) return;
      const session = status.sessions.find((s) => s.id === sessionId);
      if (!session) setEnded(true);
      else setTitle(cwdLabel(session.cwd));
    }).catch(() => {
    });
    return () => {
      alive = false;
    };
  }, [fresh, sessionId, setTitle]);
  return /* @__PURE__ */ createElement("div", { className: "relative flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1" }, sessionId && /* @__PURE__ */ createElement(TerminalView, { key: sessionId, sessionId, active, insert, onEnded: () => setEnded(true) })), ended && /* @__PURE__ */ createElement("div", { className: "flex shrink-0 items-center justify-between gap-2 px-3 py-2 text-xs text-muted-foreground" }, /* @__PURE__ */ createElement("span", null, t("terminal.state.ended")), /* @__PURE__ */ createElement("button", { type: "button", onClick: close, className: "rounded-md bg-muted px-2.5 py-1 text-foreground hover:bg-muted/70" }, t("islands.close"))));
}
export {
  TerminalIsland as default
};
