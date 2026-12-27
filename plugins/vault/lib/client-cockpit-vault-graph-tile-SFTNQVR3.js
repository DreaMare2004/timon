import {
  Maximize2,
  Minimize2,
  Search
} from "/api/ui/plugin-bundles/vault/client-chunk-XTO7BO37.js";
import {
  VaultNotePanel
} from "/api/ui/plugin-bundles/vault/client-chunk-7F7ZDXDI.js";
import {
  PackageScope,
  t
} from "/api/ui/plugin-bundles/vault/client-chunk-ND4OAT2C.js";
import "/api/ui/plugin-bundles/vault/client-chunk-U4N76QLL.js";
import "/api/ui/plugin-bundles/vault/client-chunk-L5S7XGT6.js";

// src/cockpit-vault-graph-tile.tsx
import { createElement as createElement2, Fragment, useEffect as useEffect2, useState as useState2 } from "react";
import { createPortal } from "react-dom";
import { cn, HUD_SURFACE, NativeViewCover } from "@timon/ui";

// src/vault-graph-3d.tsx
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useColorScheme, useSettingsNavigation } from "@timon/system";
var FALLBACK_PRIMARY_HUE = 13;
var FOLDER_HUE_OFFSETS = [0, 6, -6, 12, -10, 18, 3, -3, 22, 9];
var FOLDER_SAT = "72%";
var PALETTES = {
  light: {
    background: "radial-gradient(ellipse at center, #ffffff 0%, #f6f4ef 55%, #e9e5dc 100%)",
    nodeLightness: "48%",
    linkColor: "#5a5a60",
    linkOpacity: 0.13
  },
  dark: {
    background: "radial-gradient(ellipse at center, #1c1714 0%, #131010 55%, #0a0808 100%)",
    nodeLightness: "62%",
    linkColor: "#c9c2b8",
    linkOpacity: 0.16
  }
};
function readPrimaryHue() {
  if (typeof window === "undefined") return FALLBACK_PRIMARY_HUE;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--primary");
  const hue = Number.parseFloat(raw.trim().split(/\s+/)[0] ?? "");
  return Number.isFinite(hue) ? hue : FALLBACK_PRIMARY_HUE;
}
function folderColor(folder, baseHue, lightness) {
  let hash = 0;
  for (let i = 0; i < folder.length; i++) {
    hash = folder.charCodeAt(i) + ((hash << 5) - hash);
  }
  const offset = FOLDER_HUE_OFFSETS[Math.abs(hash) % FOLDER_HUE_OFFSETS.length];
  return `hsl(${baseHue + offset}, ${FOLDER_SAT}, ${lightness})`;
}
var NODE_SIZE_MIN = 0.8;
var NODE_SIZE_MAX = 3;
var NODE_REL_SIZE = 4;
var RENDER_FPS = 12;
var IDLE_RESUME_MS = 1e4;
function scaleNodeSize(degree, maxDegree) {
  if (maxDegree <= 0) return NODE_SIZE_MIN;
  const t2 = degree / maxDegree;
  return NODE_SIZE_MIN + t2 * (NODE_SIZE_MAX - NODE_SIZE_MIN);
}
function VaultGraph3D({
  onNodeClick,
  searchOpen = false,
  onCloseSearch
}) {
  const { open: openSettings } = useSettingsNavigation();
  const [container, setContainer] = useState(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openNoteId, setOpenNoteId] = useState(null);
  const [awake, setAwake] = useState(true);
  const sceneRef = useRef(null);
  const [sceneReady, setSceneReady] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/api/ui/vault/graph").then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    }).then((json) => {
      if (!cancelled) setData(json);
    }).catch((err) => {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : t("ui.unknownError"));
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    const el = container;
    if (!el) return;
    let inViewport = true;
    const recompute = () => {
      setAwake(inViewport && document.visibilityState === "visible");
    };
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((e) => e.isIntersecting);
        recompute();
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    document.addEventListener("visibilitychange", recompute);
    recompute();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", recompute);
    };
  }, [container]);
  useEffect(() => {
    const el = container;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setDimensions({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [container]);
  const maxDegree = useMemo(
    () => data?.nodes.reduce((m, n) => Math.max(m, n.degree), 0) ?? 0,
    [data]
  );
  const sceneGraph = useMemo(() => {
    if (!data) return null;
    return {
      nodes: data.nodes.map((n) => ({
        id: n.id,
        title: n.title,
        folder: n.folder,
        degree: n.degree
      })),
      links: data.links.map((l) => ({ source: l.source, target: l.target }))
    };
  }, [data]);
  const { scheme: resolvedTheme } = useColorScheme();
  const palette = resolvedTheme === "dark" ? PALETTES.dark : PALETTES.light;
  const [primaryHue, setPrimaryHue] = useState(FALLBACK_PRIMARY_HUE);
  useEffect(() => {
    const sync = () => setPrimaryHue(readPrimaryHue());
    sync();
    window.addEventListener("timon:theme-painted", sync);
    return () => window.removeEventListener("timon:theme-painted", sync);
  }, [resolvedTheme]);
  const colorOfNode = useCallback(
    (n) => folderColor(n.folder, primaryHue, palette.nodeLightness),
    [primaryHue, palette]
  );
  const idleTimer = useRef(null);
  const pauseRotation = useCallback(() => {
    sceneRef.current?.setRotation(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      sceneRef.current?.setRotation(true);
    }, IDLE_RESUME_MS);
  }, []);
  useEffect(() => () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
  }, []);
  const hostRef = useRef(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el || loading || error || !sceneGraph || sceneGraph.nodes.length === 0) return;
    let cancelled = false;
    let scene = null;
    void (async () => {
      const { VaultGraphScene: Scene } = await import("/api/ui/plugin-bundles/vault/client-vault-graph-scene-K6O4KCXR.js");
      if (cancelled) return;
      scene = new Scene({
        container: el,
        width: dimensions.width,
        height: dimensions.height,
        // The simulation MUTATES these objects (x/y/z, fx/fy/fz): they are
        // copies of the React data, memoised to survive remounts.
        nodes: sceneGraph.nodes,
        links: sceneGraph.links,
        nodeColor: colorOfNode,
        nodeRadius: (n) => Math.cbrt(scaleNodeSize(n.degree, maxDegree)) * NODE_REL_SIZE,
        linkColor: palette.linkColor,
        linkOpacity: palette.linkOpacity,
        baseFrameRate: RENDER_FPS,
        onClick: (n) => {
          setOpenNoteId(n.id);
          onNodeClick?.({ id: n.id, title: n.title, folder: n.folder });
        },
        onInteract: pauseRotation
      });
      sceneRef.current = scene;
      setSceneReady((n) => n + 1);
    })();
    return () => {
      cancelled = true;
      scene?.destroy();
      if (sceneRef.current === scene) sceneRef.current = null;
    };
  }, [sceneGraph, loading, error, maxDegree, onNodeClick, pauseRotation]);
  useEffect(() => {
    sceneRef.current?.setTheme({
      nodeColor: colorOfNode,
      linkColor: palette.linkColor,
      linkOpacity: palette.linkOpacity
    });
  }, [colorOfNode, palette, sceneReady]);
  useEffect(() => {
    sceneRef.current?.resize(dimensions.width, dimensions.height);
  }, [dimensions, sceneReady]);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !awake) return;
    let stopped = false;
    let raf = 0;
    let timer = null;
    const schedule = () => {
      if (stopped) return;
      const delay = scene.isMoving ? 0 : 1e3 / scene.targetFrameRate;
      timer = setTimeout(() => {
        raf = requestAnimationFrame(() => {
          raf = 0;
          scene.render();
          schedule();
        });
      }, delay);
    };
    schedule();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [awake, sceneReady]);
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
    else setQuery("");
  }, [searchOpen]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !data) return null;
    const ids = /* @__PURE__ */ new Set();
    for (const n of data.nodes) {
      const haystack = `${n.title} ${n.id} ${n.folder} ${(n.tags ?? []).join(" ")}`.toLowerCase();
      if (haystack.includes(q)) ids.add(n.id);
    }
    return ids;
  }, [query, data]);
  useEffect(() => {
    sceneRef.current?.setFilter(matches);
  }, [matches, sceneReady]);
  const followLink = useCallback(
    (target) => {
      const nodes = data?.nodes ?? [];
      const exact = nodes.find((n) => n.id === target);
      if (exact) {
        setOpenNoteId(exact.id);
        return;
      }
      const bn = target.split("/").pop();
      const match = nodes.find((n) => n.id.split("/").pop() === bn);
      if (match) setOpenNoteId(match.id);
    },
    [data]
  );
  if (loading) {
    return /* @__PURE__ */ createElement(
      "div",
      {
        ref: setContainer,
        className: "flex h-full w-full items-center justify-center text-xs text-muted-foreground"
      },
      t("ui.loadingGraph")
    );
  }
  if (error) {
    return /* @__PURE__ */ createElement(
      "div",
      {
        ref: setContainer,
        className: "flex h-full w-full items-center justify-center text-xs text-muted-foreground"
      },
      t("ui.graphUnavailable", { error })
    );
  }
  if (!data || data.nodes.length === 0) {
    return /* @__PURE__ */ createElement(
      "div",
      {
        ref: setContainer,
        className: "flex h-full w-full items-center justify-center text-xs text-muted-foreground"
      },
      data?.configured === false ? /* @__PURE__ */ createElement(
        "a",
        {
          href: "/settings?group=misc",
          className: "underline",
          onClick: (e) => {
            e.preventDefault();
            openSettings({ category: "memory", tab: "obsidian" });
          }
        },
        t("ui.notConfigured")
      ) : t("ui.noNodes")
    );
  }
  return /* @__PURE__ */ createElement("div", { ref: setContainer, className: "relative h-full w-full overflow-hidden" }, /* @__PURE__ */ createElement("div", { "aria-hidden": true, className: "absolute inset-0 z-0", style: { background: palette.background } }), /* @__PURE__ */ createElement("div", { ref: hostRef, className: "absolute inset-0 z-10" }), searchOpen && /* @__PURE__ */ createElement("div", { className: "absolute inset-x-2 top-2 z-20 flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/90 px-2 py-1 backdrop-blur-sm" }, /* @__PURE__ */ createElement(
    "input",
    {
      ref: inputRef,
      value: query,
      onChange: (e) => setQuery(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Escape") onCloseSearch?.();
      },
      placeholder: t("ui.filter"),
      className: "min-w-0 flex-1 bg-transparent text-[11px] text-foreground outline-none placeholder:text-muted-foreground/60 [@media_(pointer:coarse)]:text-[16px]"
    }
  ), /* @__PURE__ */ createElement("span", { className: "shrink-0 tabular-nums text-[10px] text-muted-foreground/70" }, matches ? `${matches.size}/${data.nodes.length}` : data.nodes.length), /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: () => onCloseSearch?.(),
      "aria-label": t("ui.closeSearch"),
      className: "shrink-0 rounded px-1 text-[11px] text-muted-foreground hover:text-foreground"
    },
    "✕"
  )), openNoteId && /* @__PURE__ */ createElement(
    VaultNotePanel,
    {
      noteId: openNoteId,
      onClose: () => setOpenNoteId(null),
      onFollowLink: followLink
    }
  ));
}

// src/cockpit-vault-graph-tile.tsx
function CockpitVaultGraphTile({ handle, className }) {
  const [searchOpen, setSearchOpen] = useState2(false);
  const [fullscreen, setFullscreen] = useState2(false);
  useEffect2(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (searchOpen) setSearchOpen(false);
      else setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, searchOpen]);
  const graph = /* @__PURE__ */ createElement2(
    VaultGraph3D,
    {
      searchOpen,
      onCloseSearch: () => setSearchOpen(false)
    }
  );
  const buttons = /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => setSearchOpen((v) => !v),
      "aria-label": t("ui.filterNotes"),
      "aria-pressed": searchOpen,
      className: cn(
        "grid size-6 place-items-center rounded transition-colors",
        searchOpen ? "bg-muted text-foreground" : "text-muted-foreground/70 hover:bg-muted hover:text-foreground"
      )
    },
    /* @__PURE__ */ createElement2(Search, { className: "size-3.5" })
  ), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => setFullscreen((v) => !v),
      "aria-label": fullscreen ? t("ui.exitFullscreen") : t("ui.enterFullscreen"),
      className: "grid size-6 place-items-center rounded text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
    },
    fullscreen ? /* @__PURE__ */ createElement2(Minimize2, { className: "size-3.5" }) : /* @__PURE__ */ createElement2(Maximize2, { className: "size-3.5" })
  ));
  return /* @__PURE__ */ createElement2("section", { className: cn("flex min-h-0 flex-col overflow-hidden rounded-2xl border", HUD_SURFACE, className) }, /* @__PURE__ */ createElement2("header", { className: "flex items-center gap-2.5 px-4 pt-3 pb-2.5" }, /* @__PURE__ */ createElement2("span", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("ui.heading")), /* @__PURE__ */ createElement2("span", { className: "text-[11px] text-muted-foreground/50" }, t("ui.graph3d")), /* @__PURE__ */ createElement2("div", { className: "ml-auto flex items-center gap-1.5" }, buttons, handle)), /* @__PURE__ */ createElement2("div", { className: "min-h-0 flex-1" }, fullscreen ? /* @__PURE__ */ createElement2("div", { className: "grid h-full w-full place-items-center px-4 text-center text-[11px] text-muted-foreground/60" }, t("ui.openFullscreen")) : graph), fullscreen && createPortal(
    /* @__PURE__ */ createElement2(PackageScope, null, /* @__PURE__ */ createElement2("div", { className: "timon-below-window-band timon-window-layer fixed inset-0 z-50 flex flex-col bg-background/95 p-4 backdrop-blur-sm" }, /* @__PURE__ */ createElement2(NativeViewCover, null), /* @__PURE__ */ createElement2("header", { className: "flex shrink-0 items-center gap-2.5 pb-3 pl-[var(--timon-window-lights-w,0px)]" }, /* @__PURE__ */ createElement2("span", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("ui.heading")), /* @__PURE__ */ createElement2("span", { className: "text-[11px] text-muted-foreground/50" }, t("ui.graph3d")), /* @__PURE__ */ createElement2("div", { className: "ml-auto flex items-center gap-1.5" }, buttons)), /* @__PURE__ */ createElement2("div", { className: "min-h-0 flex-1 overflow-hidden rounded-xl border border-border" }, graph))),
    document.body
  ));
}
export {
  CockpitVaultGraphTile as default
};
