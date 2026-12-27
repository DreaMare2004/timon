import { createElement, type ReactElement } from 'react';
import { KANBAN_CARD_SLOT, KanbanCardProvider, SlotSingle, useSlotEntries, type KanbanCardValue } from '@timon/system';
import { ProductKanbanCard } from './product-kanban-card.js';

/**
 * One item's tile: the occupant of `kanban.card` — the plugin that took it,
 * else the product's card. The product's card is painted directly while no
 * plugin claims the slot: a host still has a tile with the Kanban module off,
 * and the registered fallback, loaded on demand, never leaves a board of
 * empty tiles while its chunk arrives.
 */
export function KanbanCardHost({ value }: { value: KanbanCardValue }): ReactElement {
  const occupant = useSlotEntries(KANBAN_CARD_SLOT)[0];
  return (
    <KanbanCardProvider value={value}>
      {occupant && !occupant.fallback ? <SlotSingle name={KANBAN_CARD_SLOT} /> : <ProductKanbanCard />}
    </KanbanCardProvider>
  );
}
