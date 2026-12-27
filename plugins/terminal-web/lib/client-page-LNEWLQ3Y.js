import {
  TerminalView
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-T4X25R6G.js";
import {
  Columns2,
  LoaderCircle,
  PanelsTopLeft,
  PictureInPicture2,
  Plus,
  SquareTerminal,
  TERMINAL_ISLAND_TYPE,
  X,
  createTerminalSession,
  cwdLabel,
  insertStep,
  killTerminalSession,
  t,
  typedAtPrompt
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-XRYYXGNV.js";

// src/page.tsx
import { createElement as createElement2, useEffect as useEffect3, useRef as useRef2, useState as useState3 } from "react";
import { fetchTerminalStatus as fetchTerminalStatus2, openTerminalWindow, scopeFromKey, scopeKey as scopeKey2 } from "@timon/system";
import { cn as cn2 } from "@timon/ui";

// src/use-touch-keyboard.ts
import { useEffect, useState } from "react";
function useTouchKeyboard() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    const read = () => setTouch(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return touch;
}

// src/workspace.tsx
import { createElement, useCallback, useEffect as useEffect2, useRef, useState as useState2 } from "react";
import {
  activateIslandTab,
  fetchTerminalStatus,
  islandTabOf,
  scopeKey,
  settingsPath,
  toast,
  useIslandBus
} from "@timon/system";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn, openInIsland, startIslandDrag } from "@timon/ui";
var SPLIT_EDGES = ["right", "left", "bottom", "top", "center", "float"];
function TerminalWorkspace({
  scope,
  request,
  onRequestHandled,
  autoCreate = true,
  showKeyBar = false,
  active = true
}) {
  const [load, setLoad] = useState2({ phase: "loading" });
  const [sessions, setSessions] = useState2([]);
  const [activeId, setActiveId] = useState2(null);
  const [creating, setCreating] = useState2(false);
  const handledNonce = useRef(null);
  const autoCreated = useRef(false);
  const [insert, setInsert] = useState2(null);
  const insertNonce = useRef(0);
  const [pendingInsert, setPendingInsert] = useState2(null);
  const key = scopeKey(scope);
  const bus = useIslandBus();
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const refresh = useCallback(async () => {
    try {
      const status = await fetchTerminalStatus();
      if (!status.enabled) {
        setLoad({ phase: "unavailable", reason: status.reason });
        setSessions([]);
        return null;
      }
      const mine = status.sessions.filter((s) => (s.scope ?? null) === key);
      setSessions(mine);
      setLoad({ phase: "ready" });
      setActiveId((current2) => current2 && mine.some((s) => s.id === current2) ? current2 : mine.at(-1)?.id ?? null);
      return mine;
    } catch (err) {
      setLoad({ phase: "error", message: err.message });
      return null;
    }
  }, [key]);
  const create = useCallback(async (cwd) => {
    setCreating(true);
    try {
      const session = await createTerminalSession({ ...cwd ? { cwd } : {}, scope: scopeRef.current });
      setSessions((list) => [...list, session]);
      setActiveId(session.id);
      return session;
    } catch (err) {
      toast.error(t("terminal.errors.create", { error: err.message }));
      return null;
    } finally {
      setCreating(false);
    }
  }, []);
  useEffect2(() => {
    let live = true;
    void refresh().then((list) => {
      if (!live || !list || list.length > 0 || !autoCreate || autoCreated.current) return;
      if (request?.cwd) return;
      autoCreated.current = true;
      void create();
    });
    return () => {
      live = false;
    };
  }, [refresh, create, autoCreate, request?.cwd]);
  useEffect2(() => {
    if (!request || handledNonce.current === request.nonce || load.phase !== "ready") return;
    handledNonce.current = request.nonce;
    if (request.sessionId) {
      if (sessions.some((s) => s.id === request.sessionId)) setActiveId(request.sessionId);
    } else if (request.cwd) void create(request.cwd);
    if (request.insert) setPendingInsert(request.insert);
    onRequestHandled?.();
  }, [request, load.phase, sessions, create, onRequestHandled]);
  useEffect2(() => {
    if (pendingInsert === null || load.phase !== "ready") return;
    const step = insertStep(sessions, activeId, creating);
    if (step.kind === "wait") return;
    if (step.kind === "create") {
      void create().then((session) => {
        if (!session) setPendingInsert(null);
      });
      return;
    }
    setPendingInsert(null);
    setActiveId(step.sessionId);
    const shell = sessions.find((s) => s.id === step.sessionId)?.shell;
    setInsert({ nonce: ++insertNonce.current, text: typedAtPrompt(shell, pendingInsert), sessionId: step.sessionId });
  }, [pendingInsert, load.phase, sessions, activeId, creating, create]);
  useEffect2(() => {
    setInsert((pending) => pending && pending.sessionId !== activeId ? null : pending);
  }, [activeId]);
  const close = useCallback(async (id) => {
    try {
      await killTerminalSession(id);
    } catch (err) {
      toast.error(t("terminal.errors.kill", { error: err.message }));
      return;
    }
    setSessions((list) => {
      const next = list.filter((s) => s.id !== id);
      setActiveId((current2) => current2 === id ? next.at(-1)?.id ?? null : current2);
      return next;
    });
  }, []);
  const onEnded = useCallback((id) => {
    window.setTimeout(() => {
      setSessions((list) => list.filter((s) => s.id !== id));
      setActiveId((current2) => current2 === id ? null : current2);
      void refresh();
    }, 4e3);
  }, [refresh]);
  if (load.phase === "loading") {
    return /* @__PURE__ */ createElement("div", { className: "flex h-full items-center justify-center text-muted-foreground" }, /* @__PURE__ */ createElement(LoaderCircle, { className: "size-4 animate-spin" }));
  }
  if (load.phase === "unavailable" || load.phase === "error") {
    const message = load.phase === "error" ? t("terminal.errors.load", { error: load.message }) : t(`terminal.unavailable.${load.reason}`, { settingsPath: settingsPath("interface", "terminal") });
    return /* @__PURE__ */ createElement("div", { className: "flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground" }, /* @__PURE__ */ createElement(SquareTerminal, { className: "size-6" }), /* @__PURE__ */ createElement("p", { className: "max-w-sm" }, message));
  }
  const current = sessions.find((s) => s.id === activeId) ?? null;
  const inIsland = (id) => islandTabOf(bus, TERMINAL_ISLAND_TYPE, (p) => p.sessionId === id);
  const currentIslandTab = current ? inIsland(current.id) : null;
  const draggable = bus.present && !bus.narrow;
  return /* @__PURE__ */ createElement("div", { className: "flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement("div", { className: "flex shrink-0 items-center gap-1 overflow-x-auto px-1.5 py-1", role: "tablist", "aria-label": t("terminal.tabs") }, sessions.map((s) => /* @__PURE__ */ createElement(
    "div",
    {
      key: s.id,
      draggable,
      onDragStart: draggable ? (e) => {
        startIslandDrag(e, { type: TERMINAL_ISLAND_TYPE, params: { scope: key, sessionId: s.id } }, { label: cwdLabel(s.cwd) });
      } : void 0,
      className: cn(
        "group flex shrink-0 items-center gap-1 rounded-md pl-2 pr-1 text-xs transition-colors",
        s.id === activeId ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )
    },
    /* @__PURE__ */ createElement(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": s.id === activeId,
        title: s.cwd,
        onClick: () => setActiveId(s.id),
        className: "flex max-w-40 items-center gap-1 truncate py-1"
      },
      inIsland(s.id) && /* @__PURE__ */ createElement(PanelsTopLeft, { "aria-label": t("terminal.island.marker"), className: "size-3 shrink-0 text-primary" }),
      /* @__PURE__ */ createElement("span", { className: "truncate" }, cwdLabel(s.cwd))
    ),
    bus.present && /* @__PURE__ */ createElement(DropdownMenu, null, /* @__PURE__ */ createElement(
      DropdownMenuTrigger,
      {
        "aria-label": t("islands.openIn.menu"),
        title: t("islands.openIn.menu"),
        className: "rounded p-0.5 opacity-60 hover:bg-muted hover:opacity-100"
      },
      /* @__PURE__ */ createElement(Columns2, { className: "size-3" })
    ), /* @__PURE__ */ createElement(DropdownMenuContent, { align: "start" }, (bus.narrow ? ["center"] : SPLIT_EDGES).map((edge) => /* @__PURE__ */ createElement(
      DropdownMenuItem,
      {
        key: edge,
        onSelect: () => {
          openInIsland({ type: TERMINAL_ISLAND_TYPE, params: { scope: key, sessionId: s.id } }, { edge });
        }
      },
      bus.narrow ? t("islands.openIn.narrow") : t(`islands.openIn.${edge}`)
    )))),
    /* @__PURE__ */ createElement(
      "button",
      {
        type: "button",
        "aria-label": t("terminal.actions.kill", { name: cwdLabel(s.cwd) }),
        title: t("terminal.actions.kill", { name: cwdLabel(s.cwd) }),
        onClick: () => void close(s.id),
        className: "rounded p-0.5 opacity-60 hover:bg-muted hover:opacity-100"
      },
      /* @__PURE__ */ createElement(X, { className: "size-3" })
    )
  )), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => void create(),
      disabled: creating,
      "aria-label": t("terminal.actions.new"),
      title: t("terminal.actions.new"),
      className: "shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
    },
    creating ? /* @__PURE__ */ createElement(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement(Plus, { className: "size-3.5" })
  )), /* @__PURE__ */ createElement("div", { className: "min-h-0 flex-1" }, current && currentIslandTab ? /* @__PURE__ */ createElement("div", { className: "flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground" }, /* @__PURE__ */ createElement(PanelsTopLeft, { className: "size-6" }), /* @__PURE__ */ createElement("p", null, t("terminal.island.openedThere")), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => activateIslandTab(currentIslandTab.id),
      className: "rounded-md bg-muted px-3 py-1.5 text-foreground hover:bg-muted/70"
    },
    t("terminal.island.show")
  )) : current ? /* @__PURE__ */ createElement(
    TerminalView,
    {
      key: current.id,
      sessionId: current.id,
      active,
      showKeyBar,
      insert: insert?.sessionId === current.id ? insert : null,
      onEnded: () => onEnded(current.id)
    }
  ) : /* @__PURE__ */ createElement("div", { className: "flex h-full items-center justify-center p-6" }, /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => void create(),
      disabled: creating,
      className: "flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm hover:bg-muted/70 disabled:opacity-50"
    },
    /* @__PURE__ */ createElement(Plus, { className: "size-4" }),
    t("terminal.actions.new")
  ))));
}

// src/page.tsx
function useHeightAboveKeyboard(el, enabled) {
  const [height, setHeight] = useState3(null);
  useEffect3(() => {
    if (!enabled || !el) {
      setHeight(null);
      return;
    }
    const vv = window.visualViewport;
    const read = () => {
      const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      setHeight(Math.max(160, Math.floor(bottom - el.getBoundingClientRect().top - 8)));
    };
    read();
    vv?.addEventListener("resize", read);
    vv?.addEventListener("scroll", read);
    window.addEventListener("resize", read);
    return () => {
      vv?.removeEventListener("resize", read);
      vv?.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [el, enabled]);
  return height;
}
function scopeName(key) {
  const scope = scopeFromKey(key);
  if (!scope) return t("terminal.scopes.none");
  return scope.kind === "project" ? scope.slug : scope.name;
}
function preselectedScope() {
  if (typeof window === "undefined") return null;
  const project = new URLSearchParams(window.location.search).get("project");
  return project ? scopeKey2({ kind: "project", slug: project }) : null;
}
function TerminalPage() {
  const touch = useTouchKeyboard();
  const [initial] = useState3(preselectedScope);
  const [scopes, setScopes] = useState3(() => [.../* @__PURE__ */ new Set([null, initial])]);
  const [selected, setSelected] = useState3(initial);
  useEffect3(() => {
    void fetchTerminalStatus2().then((status) => {
      const keys = /* @__PURE__ */ new Set([null, initial]);
      for (const s of status.sessions) keys.add(s.scope ?? null);
      setScopes([...keys]);
    }).catch(() => {
    });
  }, [initial]);
  const frame = useRef2(null);
  const [frameEl, setFrameEl] = useState3(null);
  useEffect3(() => setFrameEl(frame.current), []);
  const height = useHeightAboveKeyboard(frameEl, touch);
  return /* @__PURE__ */ createElement2("div", { className: "flex min-h-0 flex-1 flex-col gap-2 p-2 md:p-4" }, /* @__PURE__ */ createElement2("div", { className: "flex shrink-0 items-center justify-between gap-2" }, /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 items-center gap-2" }, /* @__PURE__ */ createElement2("h1", { className: "shrink-0 text-base font-semibold" }, t("terminal.title")), /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 gap-1 overflow-x-auto", role: "tablist", "aria-label": t("terminal.scopes.label") }, scopes.map((key) => /* @__PURE__ */ createElement2(
    "button",
    {
      key: key ?? "",
      type: "button",
      role: "tab",
      "aria-selected": key === selected,
      onClick: () => setSelected(key),
      className: cn2(
        "shrink-0 rounded-full px-2.5 py-1 text-xs transition-colors",
        key === selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
      )
    },
    scopeName(key)
  )))), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => openTerminalWindow(),
      className: "hidden items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground md:flex"
    },
    /* @__PURE__ */ createElement2(PictureInPicture2, { className: "size-3.5" }),
    t("terminal.actions.popOut")
  )), /* @__PURE__ */ createElement2(
    "div",
    {
      ref: frame,
      style: height ? { height, flex: "none" } : void 0,
      className: "min-h-0 flex-1 overflow-hidden rounded-xl bg-card ring-1 ring-border"
    },
    /* @__PURE__ */ createElement2(TerminalWorkspace, { key: selected ?? "", scope: scopeFromKey(selected), showKeyBar: touch })
  ));
}
export {
  TerminalPage as default
};
