import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardPaste,
  Copy,
  KEY_SEQUENCES,
  LoaderCircle,
  RotateCw,
  ctrlSequence,
  t,
  terminalStreamUrl
} from "/api/ui/plugin-bundles/terminal-web/client-chunk-XRYYXGNV.js";

// src/view.tsx
import { createElement as createElement2, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileContextMenu, copyToClipboard, detectTerminalPlatform, fetchTerminalStatus, installPackageStyles, toast } from "@timon/system";
import { cn as cn2 } from "@timon/ui";

// ../../app/node_modules/@xterm/xterm/css/xterm.css
var xterm_default = `/**
 * Copyright (c) 2014 The xterm.js authors. All rights reserved.
 * Copyright (c) 2012-2013, Christopher Jeffrey (MIT License)
 * https://github.com/chjj/term.js
 * @license MIT
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * Originally forked from (with the author's permission):
 *   Fabrice Bellard's javascript vt100 for jslinux:
 *   http://bellard.org/jslinux/
 *   Copyright (c) 2011 Fabrice Bellard
 *   The original design remains. The terminal itself
 *   has been extended to include xterm CSI codes, among
 *   other features.
 */

/**
 *  Default styles for xterm.js
 */

.xterm {
    cursor: text;
    position: relative;
    user-select: none;
    -ms-user-select: none;
    -webkit-user-select: none;
}

.xterm.focus,
.xterm:focus {
    outline: none;
}

.xterm .xterm-helpers {
    position: absolute;
    top: 0;
    /**
     * The z-index of the helpers must be higher than the canvases in order for
     * IMEs to appear on top.
     */
    z-index: 5;
}

.xterm .xterm-helper-textarea {
    padding: 0;
    border: 0;
    margin: 0;
    /* Move textarea out of the screen to the far left, so that the cursor is not visible */
    position: absolute;
    opacity: 0;
    left: -9999em;
    top: 0;
    width: 0;
    height: 0;
    z-index: -5;
    /** Prevent wrapping so the IME appears against the textarea at the correct position */
    white-space: nowrap;
    overflow: hidden;
    resize: none;
}

.xterm .composition-view {
    /* TODO: Composition position got messed up somewhere */
    background: #000;
    color: #FFF;
    display: none;
    position: absolute;
    white-space: nowrap;
    z-index: 1;
}

.xterm .composition-view.active {
    display: block;
}

.xterm .xterm-viewport {
    /* On OS X this is required in order for the scroll bar to appear fully opaque */
    background-color: #000;
    overflow-y: scroll;
    cursor: default;
    position: absolute;
    right: 0;
    left: 0;
    top: 0;
    bottom: 0;
}

.xterm .xterm-screen {
    position: relative;
}

.xterm .xterm-screen canvas {
    position: absolute;
    left: 0;
    top: 0;
}

.xterm-char-measure-element {
    display: inline-block;
    visibility: hidden;
    position: absolute;
    top: 0;
    left: -9999em;
    line-height: normal;
}

.xterm.enable-mouse-events {
    /* When mouse events are enabled (eg. tmux), revert to the standard pointer cursor */
    cursor: default;
}

.xterm.xterm-cursor-pointer,
.xterm .xterm-cursor-pointer {
    cursor: pointer;
}

.xterm.column-select.focus {
    /* Column selection mode */
    cursor: crosshair;
}

.xterm .xterm-accessibility:not(.debug),
.xterm .xterm-message {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    right: 0;
    z-index: 10;
    color: transparent;
    pointer-events: none;
}

.xterm .xterm-accessibility-tree:not(.debug) *::selection {
  color: transparent;
}

.xterm .xterm-accessibility-tree {
  font-family: monospace;
  user-select: text;
  white-space: pre;
}

.xterm .xterm-accessibility-tree > div {
  transform-origin: left;
  width: fit-content;
}

.xterm .live-region {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
}

.xterm-dim {
    /* Dim should not apply to background, so the opacity of the foreground color is applied
     * explicitly in the generated class and reset to 1 here */
    opacity: 1 !important;
}

.xterm-underline-1 { text-decoration: underline; }
.xterm-underline-2 { text-decoration: double underline; }
.xterm-underline-3 { text-decoration: wavy underline; }
.xterm-underline-4 { text-decoration: dotted underline; }
.xterm-underline-5 { text-decoration: dashed underline; }

.xterm-overline {
    text-decoration: overline;
}

.xterm-overline.xterm-underline-1 { text-decoration: overline underline; }
.xterm-overline.xterm-underline-2 { text-decoration: overline double underline; }
.xterm-overline.xterm-underline-3 { text-decoration: overline wavy underline; }
.xterm-overline.xterm-underline-4 { text-decoration: overline dotted underline; }
.xterm-overline.xterm-underline-5 { text-decoration: overline dashed underline; }

.xterm-strikethrough {
    text-decoration: line-through;
}

.xterm-screen .xterm-decoration-container .xterm-decoration {
	z-index: 6;
	position: absolute;
}

.xterm-screen .xterm-decoration-container .xterm-decoration.xterm-decoration-top-layer {
	z-index: 7;
}

.xterm-decoration-overview-ruler {
    z-index: 8;
    position: absolute;
    top: 0;
    right: 0;
    pointer-events: none;
}

.xterm-decoration-top {
    z-index: 2;
    position: relative;
}



/* Derived from vs/base/browser/ui/scrollbar/media/scrollbar.css */

/* xterm.js customization: Override xterm's cursor style */
.xterm .xterm-scrollable-element > .scrollbar {
    cursor: default;
}

/* Arrows */
.xterm .xterm-scrollable-element > .scrollbar > .scra {
	cursor: pointer;
	font-size: 11px !important;
}

.xterm .xterm-scrollable-element > .visible {
	opacity: 1;

	/* Background rule added for IE9 - to allow clicks on dom node */
	background:rgba(0,0,0,0);

	transition: opacity 100ms linear;
	/* In front of peek view */
	z-index: 11;
}
.xterm .xterm-scrollable-element > .invisible {
	opacity: 0;
	pointer-events: none;
}
.xterm .xterm-scrollable-element > .invisible.fade {
	transition: opacity 800ms linear;
}

/* Scrollable Content Inset Shadow */
.xterm .xterm-scrollable-element > .shadow {
	position: absolute;
	display: none;
}
.xterm .xterm-scrollable-element > .shadow.top {
	display: block;
	top: 0;
	left: 3px;
	height: 3px;
	width: 100%;
	box-shadow: var(--vscode-scrollbar-shadow, #000) 0 6px 6px -6px inset;
}
.xterm .xterm-scrollable-element > .shadow.left {
	display: block;
	top: 3px;
	left: 0;
	height: 100%;
	width: 3px;
	box-shadow: var(--vscode-scrollbar-shadow, #000) 6px 0 6px -6px inset;
}
.xterm .xterm-scrollable-element > .shadow.top-left-corner {
	display: block;
	top: 0;
	left: 0;
	height: 3px;
	width: 3px;
}
.xterm .xterm-scrollable-element > .shadow.top.left {
	box-shadow: var(--vscode-scrollbar-shadow, #000) 6px 0 6px -6px inset;
}
`;

// src/key-bar.tsx
import { createElement } from "react";
import { cn } from "@timon/ui";
var SYMBOLS = ["|", "/", "-", "~", ">", "&", "*"];
function TerminalKeyBar({ ctrlArmed, canCopy = false, onCtrl, onKey, onCopy }) {
  const key = (label, sequence, aria) => /* @__PURE__ */ createElement(
    "button",
    {
      key: aria ?? String(label),
      type: "button",
      "aria-label": aria,
      onPointerDown: (e) => {
        e.preventDefault();
        onKey(sequence);
      },
      className: "min-w-9 shrink-0 rounded-md bg-muted px-2.5 py-1.5 text-xs font-medium tabular-nums text-foreground active:bg-primary/30"
    },
    label
  );
  return /* @__PURE__ */ createElement("div", { className: "flex shrink-0 gap-1 overflow-x-auto bg-muted/40 px-2 py-1.5", role: "toolbar", "aria-label": t("terminal.keys.toolbar") }, canCopy && onCopy && // Copied on click, not on pointerdown: a touch only grants the
  // clipboard access once the finger is lifted.
  /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onPointerDown: (e) => e.preventDefault(),
      onClick: onCopy,
      className: "flex shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground active:bg-primary/80"
    },
    /* @__PURE__ */ createElement(Copy, { className: "size-3.5" }),
    t("terminal.keys.copy")
  ), key("Esc", KEY_SEQUENCES.esc), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "aria-pressed": ctrlArmed,
      onPointerDown: (e) => {
        e.preventDefault();
        onCtrl();
      },
      className: cn(
        "min-w-9 shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium",
        ctrlArmed ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
      )
    },
    "Ctrl"
  ), key("Tab", KEY_SEQUENCES.tab), key(/* @__PURE__ */ createElement(ArrowUp, { className: "size-3.5" }), KEY_SEQUENCES.up, t("terminal.keys.up")), key(/* @__PURE__ */ createElement(ArrowDown, { className: "size-3.5" }), KEY_SEQUENCES.down, t("terminal.keys.down")), key(/* @__PURE__ */ createElement(ArrowLeft, { className: "size-3.5" }), KEY_SEQUENCES.left, t("terminal.keys.left")), key(/* @__PURE__ */ createElement(ArrowRight, { className: "size-3.5" }), KEY_SEQUENCES.right, t("terminal.keys.right")), SYMBOLS.map((symbol) => key(symbol, symbol)));
}

// src/keys.ts
function letterOf(event) {
  if (/^[a-z]$/i.test(event.key)) return event.key.toLowerCase();
  const physical = /^Key([A-Z])$/.exec(event.code);
  return physical ? physical[1].toLowerCase() : null;
}
function terminalClipboardAction(event, platform, hasSelection) {
  if (event.altKey) return null;
  const letter = letterOf(event);
  if (letter !== "c" && letter !== "v") return null;
  if (platform === "mac") {
    if (!event.metaKey || event.ctrlKey || event.shiftKey) return null;
    if (letter === "v") return "paste";
    return hasSelection ? "copy" : null;
  }
  if (!event.ctrlKey || event.metaKey) return null;
  if (event.shiftKey) return letter === "c" ? "copy" : "paste";
  if (letter === "c" && platform === "windows" && hasSelection) return "copy";
  return null;
}

// src/view.tsx
var RETRY_DELAYS_MS = [500, 1e3, 2e3, 5e3, 1e4];
var TERMINAL_BACKGROUND = "#111114";
var TERMINAL_THEME = {
  background: TERMINAL_BACKGROUND,
  foreground: "#e6e6e6",
  cursor: "#e6e6e6",
  cursorAccent: TERMINAL_BACKGROUND,
  selectionBackground: "rgba(160, 170, 190, 0.35)",
  black: "#1e1e22",
  red: "#f07178",
  green: "#a6d189",
  yellow: "#e5c07b",
  blue: "#82aaff",
  magenta: "#c792ea",
  cyan: "#89ddff",
  white: "#d0d0d0",
  brightBlack: "#6b6b76",
  brightRed: "#ff8b92",
  brightGreen: "#c3e88d",
  brightYellow: "#ffd68a",
  brightBlue: "#a5c3ff",
  brightMagenta: "#ddb3ff",
  brightCyan: "#a8ebff",
  brightWhite: "#ffffff"
};
var SYMBOL_FONT = "Timon Nerd Symbols";
var TERMINAL_FONT_FAMILY = `ui-monospace, "JetBrains Mono", "SF Mono", Menlo, Consolas, "Liberation Mono", "${SYMBOL_FONT}", monospace`;
var SYMBOL_FONT_WAIT_MS = 1500;
function loadSymbolFont() {
  const fonts = typeof document === "undefined" ? void 0 : document.fonts;
  if (!fonts) return Promise.resolve();
  return Promise.race([
    fonts.load(`13px "${SYMBOL_FONT}"`, "").catch(() => void 0),
    new Promise((resolve) => setTimeout(resolve, SYMBOL_FONT_WAIT_MS))
  ]);
}
function TerminalView({
  sessionId,
  active = true,
  showKeyBar = false,
  onEnded,
  insert = null
}) {
  const hostRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const wsRef = useRef(null);
  const retryRef = useRef(0);
  const retryTimer = useRef(null);
  const endedRef = useRef(false);
  const ctrlRef = useRef(false);
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const [state, setState] = useState("connecting");
  const [exitCode, setExitCode] = useState(null);
  const [ctrlArmed, setCtrlArmed] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [menu, setMenu] = useState(null);
  const send = useCallback((message) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  }, []);
  const sendInput = useCallback((data) => {
    if (ctrlRef.current) {
      ctrlRef.current = false;
      setCtrlArmed(false);
      const seq = ctrlSequence(data);
      if (seq) {
        send({ type: "input", data: seq });
        return;
      }
    }
    send({ type: "input", data });
  }, [send]);
  const copyText = useCallback(async (text, confirm) => {
    const ok = await copyToClipboard(text);
    termRef.current?.focus();
    if (!ok) toast.error(t("terminal.clipboard.copyFailed"));
    else if (confirm) toast.success(t("terminal.clipboard.copied"));
  }, []);
  const refit = useCallback(() => {
    const term = termRef.current;
    const fit = fitRef.current;
    if (!term || !fit || !hostRef.current?.offsetParent) return;
    try {
      fit.fit();
    } catch {
      return;
    }
    send({ type: "resize", cols: term.cols, rows: term.rows });
  }, [send]);
  const connect = useCallback(() => {
    if (endedRef.current || !termRef.current) return;
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
    const previous = wsRef.current;
    if (previous && (previous.readyState === WebSocket.OPEN || previous.readyState === WebSocket.CONNECTING)) return;
    setState(retryRef.current === 0 ? "connecting" : "retrying");
    const ws = new WebSocket(terminalStreamUrl(sessionId));
    wsRef.current = ws;
    let replayed = false;
    ws.onopen = () => {
      retryRef.current = 0;
      setState("open");
      refit();
    };
    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      const term = termRef.current;
      if (!term) return;
      if (msg.type === "output" && typeof msg.data === "string") {
        if (!replayed) {
          term.reset();
          replayed = true;
        }
        term.write(msg.data);
      } else if (msg.type === "exit") {
        endedRef.current = true;
        setExitCode(msg.code ?? null);
        setState("ended");
        onEndedRef.current?.(msg.code ?? null);
      }
    };
    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      if (endedRef.current) return;
      void fetchTerminalStatus().then((status) => {
        if (endedRef.current) return;
        if (!status.enabled && status.reason === "unauthorized") {
          setState("unauthorized");
          return;
        }
        if (status.enabled && !status.sessions.some((s) => s.id === sessionId)) {
          endedRef.current = true;
          setState("ended");
          onEndedRef.current?.(null);
          return;
        }
        scheduleRetry();
      }).catch(() => scheduleRetry());
    };
    function scheduleRetry() {
      const delay = RETRY_DELAYS_MS[Math.min(retryRef.current, RETRY_DELAYS_MS.length - 1)];
      retryRef.current += 1;
      setState("retrying");
      retryTimer.current = setTimeout(connect, delay);
    }
  }, [sessionId, refit]);
  useLayoutEffect(() => installPackageStyles("terminal-web/xterm", xterm_default), []);
  useEffect(() => {
    let disposed = false;
    endedRef.current = false;
    retryRef.current = 0;
    void (async () => {
      const [{ Terminal: XTerm }, { FitAddon: Fit }] = await Promise.all([
        import("/api/ui/plugin-bundles/terminal-web/client-xterm-IAMCYCI2.js"),
        import("/api/ui/plugin-bundles/terminal-web/client-addon-fit-PWZPDIYK.js"),
        loadSymbolFont()
      ]);
      const host = hostRef.current;
      if (disposed || !host) return;
      const term = new XTerm({
        cursorBlink: true,
        fontFamily: TERMINAL_FONT_FAMILY,
        fontSize: window.innerWidth < 768 ? 12 : 13,
        scrollback: 5e3,
        theme: TERMINAL_THEME
      });
      const fit = new Fit();
      term.loadAddon(fit);
      term.open(host);
      term.onData((data) => sendInput(data));
      const platform = detectTerminalPlatform();
      term.attachCustomKeyEventHandler((event) => {
        const action = terminalClipboardAction(event, platform, term.hasSelection());
        if (!action) return true;
        if (action === "copy" && event.type === "keydown") {
          event.preventDefault();
          const text = term.getSelection();
          if (platform === "windows" && !event.shiftKey) term.clearSelection();
          if (text) void copyText(text, false);
        }
        return false;
      });
      term.onSelectionChange(() => setHasSelection(term.hasSelection()));
      termRef.current = term;
      fitRef.current = fit;
      try {
        fit.fit();
      } catch {
      }
      connect();
    })();
    return () => {
      disposed = true;
      if (retryTimer.current) clearTimeout(retryTimer.current);
      const ws = wsRef.current;
      wsRef.current = null;
      ws?.close();
      termRef.current?.dispose();
      termRef.current = null;
      fitRef.current = null;
      setHasSelection(false);
      setMenu(null);
    };
  }, [sessionId, connect, sendInput, copyText]);
  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refit);
    });
    observer.observe(host);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [refit]);
  useEffect(() => {
    if (!active) return;
    refit();
    termRef.current?.focus();
  }, [active, refit]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      retryRef.current = 0;
      connect();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [connect]);
  const insertedNonce = useRef(null);
  useEffect(() => {
    if (!insert || state !== "open" || insertedNonce.current === insert.nonce) return;
    insertedNonce.current = insert.nonce;
    send({ type: "input", data: insert.text });
    termRef.current?.focus();
  }, [insert, state, send]);
  const toggleCtrl = useCallback(() => {
    ctrlRef.current = !ctrlRef.current;
    setCtrlArmed(ctrlRef.current);
    termRef.current?.focus();
  }, []);
  const pressKey = useCallback((sequence) => {
    sendInput(sequence);
    termRef.current?.focus();
  }, [sendInput]);
  const copySelection = useCallback(() => {
    const text = termRef.current?.getSelection();
    if (text) void copyText(text, true);
  }, [copyText]);
  const pasteClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) termRef.current?.paste(text);
    } catch {
      toast.error(t("terminal.clipboard.pasteFailed"));
    }
    termRef.current?.focus();
  }, []);
  const openMenu = useCallback((event) => {
    const term = termRef.current;
    const canPaste = typeof navigator.clipboard?.readText === "function";
    if (!term || !term.hasSelection() && !canPaste) return;
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  }, []);
  const closeMenu = useCallback(() => {
    setMenu(null);
    termRef.current?.focus();
  }, []);
  const menuItems = [];
  if (menu && termRef.current?.hasSelection()) {
    menuItems.push({ key: "copy", label: t("terminal.clipboard.copy"), icon: /* @__PURE__ */ createElement2(Copy, { className: "size-3.5" }), onSelect: copySelection });
  }
  if (menu && typeof navigator.clipboard?.readText === "function") {
    menuItems.push({ key: "paste", label: t("terminal.clipboard.paste"), icon: /* @__PURE__ */ createElement2(ClipboardPaste, { className: "size-3.5" }), onSelect: () => {
      void pasteClipboard();
    } });
  }
  return /* @__PURE__ */ createElement2("div", { className: "flex h-full min-h-0 flex-col" }, /* @__PURE__ */ createElement2("div", { className: "relative min-h-0 flex-1" }, /* @__PURE__ */ createElement2("div", { ref: hostRef, style: { background: TERMINAL_BACKGROUND }, className: "absolute inset-0 px-2 py-1.5", onClick: () => termRef.current?.focus(), onContextMenu: openMenu }), state !== "open" && /* @__PURE__ */ createElement2("div", { className: cn2(
    "pointer-events-none absolute right-2 top-2 flex items-center gap-1.5 rounded-md bg-muted/90 px-2 py-1 text-xs text-muted-foreground",
    (state === "ended" || state === "unauthorized") && "pointer-events-auto"
  ) }, (state === "connecting" || state === "retrying") && /* @__PURE__ */ createElement2(LoaderCircle, { className: "size-3 animate-spin" }), state === "connecting" && t("terminal.state.connecting"), state === "retrying" && t("terminal.state.retrying"), state === "unauthorized" && t("terminal.state.unauthorized"), state === "ended" && (exitCode === null ? t("terminal.state.ended") : t("terminal.state.exited", { code: exitCode })), state === "retrying" && /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      className: "pointer-events-auto rounded p-0.5 hover:text-foreground",
      "aria-label": t("terminal.actions.reconnect"),
      onClick: () => {
        retryRef.current = 0;
        connect();
      }
    },
    /* @__PURE__ */ createElement2(RotateCw, { className: "size-3" })
  ))), menu && menuItems.length > 0 && /* @__PURE__ */ createElement2(FileContextMenu, { x: menu.x, y: menu.y, label: t("terminal.clipboard.menu"), items: menuItems, onClose: closeMenu }), showKeyBar && /* @__PURE__ */ createElement2(TerminalKeyBar, { ctrlArmed, canCopy: hasSelection, onCtrl: toggleCtrl, onKey: pressKey, onCopy: copySelection }));
}

export {
  TerminalView
};
