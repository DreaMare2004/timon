import {
  ProductKanbanCard
} from "/api/ui/plugin-bundles/kanban/client-chunk-3CSFSN46.js";

// src/kanban-card-slot.tsx
import { createElement } from "react";
import { KANBAN_CARD_SLOT, KanbanCardProvider, SlotSingle, useSlotEntries } from "@timon/system";
function KanbanCardHost({ value }) {
  const occupant = useSlotEntries(KANBAN_CARD_SLOT)[0];
  return /* @__PURE__ */ createElement(KanbanCardProvider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement(SlotSingle, { name: KANBAN_CARD_SLOT }) : /* @__PURE__ */ createElement(ProductKanbanCard, null));
}

export {
  KanbanCardHost
};
