import {
  subscribeProjectTodoChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-YR7OHWHJ.js";
import {
  KanbanColumnEmpty,
  KanbanColumnHeader,
  useKanbanFilters
} from "/api/ui/plugin-bundles/kanban/client-chunk-LAE2LADE.js";
import {
  KanbanCardHost
} from "/api/ui/plugin-bundles/kanban/client-chunk-45RBI3XU.js";
import {
  movesTodoLanding,
  useLandingChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-3CSFSN46.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-LAFDJLG4.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-EMF3ANAS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-YJNI4BIH.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-W42TNDDN.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/kanban-todo-column.tsx
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_FILTER,
  filterTodoItems,
  handOffIdea,
  TODO_SURFACE_LIMIT,
  TodoFormModal
} from "@timon/system";
import { formatNumber, t } from "@timon/ui";
function KanbanTodoColumn({ realtime }) {
  const filters = useKanbanFilters();
  const [all, setItems] = useState([]);
  const items = useMemo(
    () => filterTodoItems(all, filters),
    [all, filters]
  );
  const [total, setTotal] = useState(null);
  const [tronque, setTronque] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [detailId, setDetailId] = useState(null);
  const detail = detailId === null ? null : items.find((i) => i.id === detailId) ?? null;
  const projet = filters.project === ALL_FILTER ? null : filters.project;
  const derniere = useRef(0);
  const load = useCallback(async () => {
    const tour = ++derniere.current;
    try {
      const query = new URLSearchParams({ status: "open" });
      if (projet) query.set("project", projet);
      query.set("limit", String(TODO_SURFACE_LIMIT));
      const r = await fetch(`/api/ui/project-todo?${query.toString()}`, { cache: "no-store" });
      const j = await r.json();
      if (tour !== derniere.current) return;
      setItems(j.items ?? []);
      setTotal(j.counts?.byStatus.open ?? null);
      setTronque(j.truncated === true);
    } catch {
    } finally {
      if (tour === derniere.current) setChargement(false);
    }
  }, [projet]);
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
  return /* @__PURE__ */ createElement("section", { "aria-label": t("kanbanPage.columns.todo"), className: "timon-island flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement(
    KanbanColumnHeader,
    {
      label: t("kanbanPage.columns.todo"),
      count: chargement ? "…" : formatNumber(filters.q.trim() || total === null ? items.length : total),
      dotClass: "bg-muted-foreground/60"
    }
  ), /* @__PURE__ */ createElement("div", { className: "flex flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden p-2 pb-6 [mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)]" }, items.length === 0 ? /* @__PURE__ */ createElement(KanbanColumnEmpty, null, chargement ? t("kanbanPage.columns.todoLoading") : t("kanbanPage.columns.todoEmpty")) : items.map((it) => /* @__PURE__ */ createElement(
    KanbanCardHost,
    {
      key: it.id,
      value: {
        kind: "todo",
        density: "card",
        item: it,
        show: { id: true, author: true, project: true },
        open: () => setDetailId(it.id),
        // An idea ticked done leaves the column, which lists the open ones.
        toggleDone: () => void patch(it.id, { status: it.status === "done" ? "open" : "done" }),
        handoff: it.project ? () => void handOffIdea(it.id) : null,
        remove: () => void supprimer(it.id)
      }
    }
  )), tronque && items.length > 0 && total !== null && /* @__PURE__ */ createElement("p", { className: "px-1 pt-1 text-center text-[11.5px] text-muted-foreground" }, t("projectTodo.truncated", { shown: all.length, total }))), detail && /* @__PURE__ */ createElement(TodoFormModal, { item: detail, onSaved: load, onClose: () => setDetailId(null) }));
}
export {
  KanbanTodoColumn
};
