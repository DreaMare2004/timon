import {
  t
} from "/api/ui/plugin-bundles/dreams/client-chunk-KNVMG3DH.js";

// src/cockpit-dreams-tile.tsx
import { createElement, useCallback, useEffect, useState } from "react";
import { Link } from "@timon/system";
import { cn, formatAgeShort, HUD_SURFACE, Tile } from "@timon/ui";
function fmtAge(ms) {
  return formatAgeShort(Math.max(0, Date.now() - ms));
}
var KIND_ICON = {
  improve: "🔧",
  opportunity: "💡"
};
function CockpitDreamsTile({ handle, className }) {
  const [dreams, setDreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/ui/dreams?status=active", { cache: "no-store" });
      const j = await r.json();
      setDreams((j.dreams ?? []).slice(0, 5));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return /* @__PURE__ */ createElement(
    Tile,
    {
      title: t("heading"),
      subtitle: loading ? "…" : t("widget.pending", { count: dreams.length }),
      className: cn(HUD_SURFACE, className),
      actions: handle
    },
    loading ? /* @__PURE__ */ createElement("div", { className: "flex items-center justify-center py-6" }, /* @__PURE__ */ createElement("span", { className: "text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground/50" }, t("loading"))) : dreams.length === 0 ? /* @__PURE__ */ createElement("div", { className: "flex flex-col items-center justify-center gap-1.5 py-6" }, /* @__PURE__ */ createElement("span", { className: "text-lg" }, "🌙"), /* @__PURE__ */ createElement("span", { className: "text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground/50" }, t("widget.empty"))) : /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-1" }, dreams.map((d) => /* @__PURE__ */ createElement("li", { key: d.id }, /* @__PURE__ */ createElement(
      Link,
      {
        href: "/dreams",
        className: cn(
          "group flex items-center gap-2 rounded-lg px-2.5 py-2",
          "transition-colors hover:bg-primary/10"
        )
      },
      /* @__PURE__ */ createElement("span", { className: "shrink-0 text-[13px] leading-none" }, KIND_ICON[d.kind] ?? "•"),
      /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate text-[11.5px] leading-snug text-foreground/85" }, d.title),
      /* @__PURE__ */ createElement("span", { className: "shrink-0 text-[10px] uppercase tracking-[0.1em] text-muted-foreground/60" }, fmtAge(d.created_at))
    ))))
  );
}
export {
  CockpitDreamsTile as default
};
