// src/kanban-column-header.tsx
import { createElement } from "react";
import { cn } from "@timon/ui";
function KanbanColumnHeader({ label, count, dotClass, pulse }) {
  return /* @__PURE__ */ createElement("header", { className: "flex items-center gap-2 px-3 pb-1.5 pt-3" }, /* @__PURE__ */ createElement("span", { "aria-hidden": true, className: cn("size-2 flex-none rounded-full", dotClass, pulse && "animate-pulse") }), /* @__PURE__ */ createElement("h2", { className: "m-0 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground" }, label), /* @__PURE__ */ createElement("span", { className: "ml-auto text-[12px] tabular-nums text-muted-foreground" }, count));
}
function KanbanColumnEmpty({ children }) {
  return /* @__PURE__ */ createElement("p", { className: "m-0 px-2 py-5 text-center text-[12.5px] text-muted-foreground" }, children);
}

// src/kanban-filters-context.tsx
import { createContext, useContext } from "react";
import { DEFAULT_KANBAN_FILTERS } from "@timon/system";
var KanbanFiltersContext = createContext(DEFAULT_KANBAN_FILTERS);
function useKanbanFilters() {
  return useContext(KanbanFiltersContext);
}

export {
  KanbanColumnHeader,
  KanbanColumnEmpty,
  KanbanFiltersContext,
  useKanbanFilters
};
