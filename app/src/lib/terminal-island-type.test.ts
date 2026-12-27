/** A saved layout names the terminal's content by the id it had as a module: the package keeps it, and nobody else can take it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { islandContentTypes, ISLAND_CONTENT_SLOT } from '@/components/islands/island-content';
import * as slots from '@/lib/plugin-host/slots';

const island = { title: 'Terminal', parseParams: () => ({}), typeId: '@timon/terminal-web:session' };
const types = () => [...islandContentTypes(slots.slotEntries(ISLAND_CONTENT_SLOT)).keys()];

test('a package of the product keeps the type id written in layouts', () => {
  slots.resetSlotsForTests();
  slots.declareSlot(ISLAND_CONTENT_SLOT, 'list');
  slots.register({ slot: ISLAND_CONTENT_SLOT, pluginId: 'terminal-web', key: 'session', official: true, island }, () => null);
  assert.deepEqual(types(), ['@timon/terminal-web:session']);
});

test('a third-party plugin that names it gets its own type', () => {
  slots.resetSlotsForTests();
  slots.declareSlot(ISLAND_CONTENT_SLOT, 'list');
  slots.register({ slot: ISLAND_CONTENT_SLOT, pluginId: 'acme', key: 'session', island }, () => null);
  assert.deepEqual(types(), ['acme:session']);
});
