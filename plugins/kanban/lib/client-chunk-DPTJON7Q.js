import {
  subscribeProjectTodoChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-YR7OHWHJ.js";
import {
  KanbanCardHost
} from "/api/ui/plugin-bundles/kanban/client-chunk-45RBI3XU.js";
import {
  movesTodoLanding,
  useLandingChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import {
  UntypedBadge,
  UrgencyBadge
} from "/api/ui/plugin-bundles/kanban/client-chunk-EMF3ANAS.js";
import {
  GitPullRequest,
  GitPullRequestDraft,
  Lightbulb,
  Plus,
  Settings2
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/project-todo-tile.tsx
import { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  countByUrgency,
  Dropdown,
  filterByLanding,
  filterByUrgency,
  handOffIdea,
  LANDING_FILTER_KEYS,
  sharedGet,
  showLandingFilter,
  statusTotal,
  TODO_SURFACE_LIMIT,
  TodoFormModal,
  toggleUrgency,
  URGENCY_FILTER_KEYS,
  useStoredLayout,
  visibleUrgencyKeys,
  WidgetButton,
  widgetButtonClass,
  widgetSegmentClass
} from "@timon/system";
import { cn, HUD_SURFACE, NativeViewCover, t, Tile } from "@timon/ui";

// src/project-todo-display.ts
var TODO_DISPLAY_SCOPE = "project-todo.display";
var DEFAULT_TODO_DISPLAY = { showId: true, showAuthor: true };
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readTodoDisplay(raw, widget) {
  const entry = isRecord(raw) && isRecord(raw[widget]) ? raw[widget] : {};
  return {
    showId: typeof entry.showId === "boolean" ? entry.showId : DEFAULT_TODO_DISPLAY.showId,
    showAuthor: typeof entry.showAuthor === "boolean" ? entry.showAuthor : DEFAULT_TODO_DISPLAY.showAuthor
  };
}
function writeTodoDisplay(raw, widget, next) {
  const other = widget === "all" ? "project" : "all";
  return {
    v: 1,
    ...isRecord(raw) && isRecord(raw[other]) ? { [other]: readTodoDisplay(raw, other) } : {},
    [widget]: { showId: next.showId, showAuthor: next.showAuthor }
  };
}

// src/project-todo-tile.tsx
var SEGMENT_COMPACT = "h-6 gap-1 px-1.5";
var STATUSES = ["open", "done", "promoted"];
function countsFromRows(rows) {
  const byUrgency = Object.fromEntries(
    STATUSES.map((status) => [status, countByUrgency(rows.filter((r) => r.status === status))])
  );
  const byStatus = Object.fromEntries(
    STATUSES.map((status) => [status, rows.filter((r) => r.status === status).length])
  );
  return { byStatus, byUrgency };
}
var NO_CHIPS = Object.fromEntries(URGENCY_FILTER_KEYS.map((k) => [k, 0]));
function ProjectTodoTile({
  scope,
  realtime,
  titre,
  entete,
  handle,
  className,
  editing = false
}) {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState(null);
  const [tronque, setTronque] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [vueChoisie, setVue] = useState("open");
  const [creation, setCreation] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const detail = detailId === null ? null : items.find((i) => i.id === detailId) ?? null;
  const affichage = useStoredLayout(TODO_DISPLAY_SCOPE);
  const display = readTodoDisplay(affichage.raw, scope.kind);
  const setDisplay = (patch2) => {
    if (!affichage.ready) return;
    void affichage.update((raw) => writeTodoDisplay(raw, scope.kind, { ...readTodoDisplay(raw, scope.kind), ...patch2 }));
  };
  const [types, setTypes] = useState(() => /* @__PURE__ */ new Set());
  const [landing, setLanding] = useState(null);
  const projet = scope.kind === "project" ? scope.slug : null;
  const inerte = scope.kind === "project" && !projet;
  const totalFaits = statusTotal(counts, "done");
  const vue = totalFaits > 0 ? vueChoisie : "open";
  const typesKey = [...types].sort().join(",");
  const derniere = useRef(0);
  const load = useCallback(async () => {
    const tour = ++derniere.current;
    if (inerte) {
      setItems([]);
      setCounts(null);
      setTronque(false);
      setChargement(false);
      return;
    }
    try {
      const query = new URLSearchParams({ status: vue });
      if (projet) query.set("project", projet);
      if (typesKey) query.set("urgency", typesKey);
      if (landing) query.set("landing", landing);
      query.set("limit", String(TODO_SURFACE_LIMIT));
      const r = await sharedGet(`/api/ui/project-todo?${query.toString()}`);
      const j = await r.json();
      if (tour !== derniere.current) return;
      setItems(j.items ?? []);
      setCounts(j.counts ?? countsFromRows(j.items ?? []));
      setTronque(j.truncated === true);
    } catch {
    } finally {
      if (tour === derniere.current) setChargement(false);
    }
  }, [inerte, projet, vue, typesKey, landing]);
  useEffect(() => {
    const unsubscribe = subscribeProjectTodoChanges(realtime, () => {
      void load();
    });
    void load();
    return unsubscribe;
  }, [load, realtime]);
  useLandingChanges(() => {
    void load();
  }, movesTodoLanding);
  const patch = async (id, fields) => {
    await fetch(`/api/ui/project-todo/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(fields)
    });
    await load();
  };
  const supprimer = async (id) => {
    await fetch(`/api/ui/project-todo/${id}`, { method: "DELETE" });
    await load();
  };
  const visibles = useMemo(
    () => filterByLanding(filterByUrgency(items.filter((i) => i.status === vue), types), landing),
    [items, vue, types, landing]
  );
  const ouvertsFiltres = counts?.byStatus.open ?? 0;
  const faitsFiltres = counts?.byStatus.done ?? 0;
  const parType = counts?.byUrgency[vue] ?? NO_CHIPS;
  const puces = visibleUrgencyKeys(parType, types);
  const montrerFiltre = puces.length > 1 || types.size > 0;
  const filtrant = types.size > 0 || landing !== null;
  const filtreVide = visibles.length === 0 && filtrant && (landing !== null || statusTotal(counts, vue) > 0);
  const montrerLanding = showLandingFilter(items, landing);
  const clearFilters = () => {
    setTypes(/* @__PURE__ */ new Set());
    setLanding(null);
  };
  return /* @__PURE__ */ createElement(
    Tile,
    {
      title: titre,
      className: cn(HUD_SURFACE, className),
      bodyClassName: "overflow-hidden p-0",
      actions: /* @__PURE__ */ createElement(Fragment, null, editing && /* @__PURE__ */ createElement(Dropdown.Root, null, /* @__PURE__ */ createElement(Dropdown.Trigger, { asChild: true }, /* @__PURE__ */ createElement("button", { type: "button", title: t("projectTodo.displayOptions"), "aria-label": t("projectTodo.displayOptions"), className: widgetButtonClass({ iconOnly: true }) }, /* @__PURE__ */ createElement(Settings2, { className: "size-3" }))), /* @__PURE__ */ createElement(Dropdown.Portal, null, /* @__PURE__ */ createElement(Dropdown.Content, { sideOffset: 6, align: "end", className: "z-50 min-w-44 rounded-lg border border-border bg-popover p-1 text-xs text-popover-foreground shadow-elev-2" }, /* @__PURE__ */ createElement(NativeViewCover, null), /* @__PURE__ */ createElement(Dropdown.Label, { className: "px-2 py-1.5 font-medium" }, t("projectTodo.displayOptions")), [["showId", "projectTodo.showId"], ["showAuthor", "projectTodo.showAuthor"]].map(([key, label]) => /* @__PURE__ */ createElement(
        Dropdown.CheckboxItem,
        {
          key,
          checked: display[key],
          disabled: !affichage.ready,
          onSelect: (e) => e.preventDefault(),
          onCheckedChange: (v) => setDisplay({ [key]: v === true }),
          className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 outline-none focus:bg-muted data-[disabled]:opacity-50"
        },
        /* @__PURE__ */ createElement("span", { className: "w-3" }, display[key] ? "✓" : ""),
        t(label)
      ))))), entete, /* @__PURE__ */ createElement(
        WidgetButton,
        {
          primary: true,
          onClick: () => setCreation(true),
          title: t("projectTodo.newIdea"),
          disabled: inerte,
          icon: /* @__PURE__ */ createElement(Plus, { className: "size-3" }),
          label: t("projectTodo.add")
        }
      ), handle)
    },
    /* @__PURE__ */ createElement("div", { className: "flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 px-3 py-1.5" }, /* @__PURE__ */ createElement("span", { role: "group", "aria-label": t("projectTodo.filter"), className: "inline-flex items-center gap-0.5" }, /* @__PURE__ */ createElement("button", { type: "button", "aria-pressed": vue === "open", onClick: () => setVue("open"), className: cn(widgetSegmentClass(vue === "open"), SEGMENT_COMPACT) }, t("projectTodo.open"), /* @__PURE__ */ createElement("span", { className: "tabular-nums" }, chargement ? "…" : ouvertsFiltres)), /* @__PURE__ */ createElement("button", { type: "button", "aria-pressed": vue === "done", disabled: totalFaits === 0, onClick: () => setVue("done"), className: cn(widgetSegmentClass(vue === "done"), SEGMENT_COMPACT) }, t("projectTodo.done"), /* @__PURE__ */ createElement("span", { className: "tabular-nums" }, chargement ? "…" : faitsFiltres))), montrerLanding && /* @__PURE__ */ createElement("span", { role: "group", "aria-label": t("projectTodo.filterLanding"), className: "inline-flex items-center gap-0.5" }, LANDING_FILTER_KEYS.map((k) => {
      const actif = landing === k;
      const Icon = k === "open" ? GitPullRequest : GitPullRequestDraft;
      return /* @__PURE__ */ createElement(
        "button",
        {
          key: k,
          type: "button",
          "aria-pressed": actif,
          "data-landing-filter": k,
          onClick: () => setLanding(actif ? null : k),
          className: cn(widgetSegmentClass(actif), SEGMENT_COMPACT)
        },
        /* @__PURE__ */ createElement(Icon, { className: "size-3", "aria-hidden": true }),
        t(`projectTodo.landingFilter.${k}`)
      );
    })), montrerFiltre && /* @__PURE__ */ createElement("span", { role: "group", "aria-label": t("projectTodo.filterType"), className: "ml-auto flex flex-wrap items-center gap-0.5" }, puces.map((k) => {
      const actif = types.has(k);
      const libelle = k === "none" ? t("projectTodo.urgencyNone") : t(`projectTodo.urgency.${k}`);
      const compte = /* @__PURE__ */ createElement("span", { className: "tabular-nums opacity-80" }, parType[k]);
      return /* @__PURE__ */ createElement(
        "button",
        {
          key: k,
          type: "button",
          "aria-pressed": actif,
          title: libelle,
          "aria-label": t("projectTodo.filterChip", { type: libelle, count: parType[k] }),
          onClick: () => setTypes((s) => toggleUrgency(s, k)),
          className: cn(
            "rounded-md outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring",
            actif ? "opacity-100" : "opacity-45 hover:opacity-80"
          )
        },
        k === "none" ? /* @__PURE__ */ createElement(UntypedBadge, { compact: true }, compte) : /* @__PURE__ */ createElement(UrgencyBadge, { value: k, compact: true }, compte)
      );
    }))),
    /* @__PURE__ */ createElement("div", { className: "scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto px-1.5 pb-6 pt-2 [mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)]" }, visibles.length === 0 && !chargement ? /* @__PURE__ */ createElement("div", { className: "flex flex-col items-center justify-center gap-2 py-6" }, /* @__PURE__ */ createElement(Lightbulb, { className: "size-4 text-muted-foreground/60", "aria-hidden": true }), /* @__PURE__ */ createElement("span", { className: "text-center text-[12.5px] text-muted-foreground" }, inerte ? t("projectTodo.chooseProject") : filtreVide ? t(landing ? "projectTodo.emptyLandingFilter" : "projectTodo.emptyFilter") : projet ? t("projectTodo.emptyProject", { project: projet }) : t("projectTodo.empty")), filtreVide && /* @__PURE__ */ createElement(WidgetButton, { onClick: clearFilters, label: t(landing ? "projectTodo.clearAllFilters" : "projectTodo.clearFilter") })) : /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-0.5" }, visibles.map((it) => /* @__PURE__ */ createElement(
      KanbanCardHost,
      {
        key: it.id,
        value: {
          kind: "todo",
          density: "row",
          item: it,
          show: { id: display.showId, author: display.showAuthor, project: scope.kind === "all" },
          open: () => setDetailId(it.id),
          toggleDone: () => void patch(it.id, { status: it.status === "done" ? "open" : "done" }),
          handoff: it.project ? () => void handOffIdea(it.id) : null,
          remove: () => void supprimer(it.id)
        }
      }
    ))), tronque && visibles.length > 0 && /* @__PURE__ */ createElement("p", { className: "px-2 pt-2 text-center text-[11.5px] text-muted-foreground" }, t("projectTodo.truncated", { shown: visibles.length, total: counts?.byStatus[vue] ?? visibles.length }))),
    creation && /* @__PURE__ */ createElement(TodoFormModal, { defaultProject: projet, onSaved: load, onClose: () => setCreation(false) }),
    detail && /* @__PURE__ */ createElement(TodoFormModal, { item: detail, onSaved: load, onClose: () => setDetailId(null) })
  );
}

export {
  ProjectTodoTile
};
