/**
 * What the agent chats put in the cockpit (package `agent-chat`): one card per
 * instance the daemon stores, each with a place of its own, and the card that
 * creates the others.
 */
import assert from 'node:assert/strict';
import test, { after, before, beforeEach } from 'node:test';
import React from 'react';
import type { BundledClientPlugin } from '@/plugins-client/types';
import { mountBundledClients } from '@/plugins-client/mount';
import { MAIN_AGENT_WIDGET_ID } from './main-agent-card';
import { mergeWorkspaceWidgets } from '../components/widget-host/widget-defaults';
import { buildWidgetCatalog } from '../components/widget-host/widget-catalog';
import { asBundled, packageClient, packagePart } from './package-client-test-dom';
import { register, resetSlotsForTests, slotEntries } from './plugin-host/slots';
import { UI_LAYOUT_CHILD_SLOTS } from './plugin-host/ui-layout';
import { defaultZoneForSlot } from '../components/cockpit/cockpit-zones';
import type * as Instances from '../../../plugins/agent-chat/src/instances';

type AgentChatInstance = Instances.AgentChatInstance;

/** The registrations and the store they follow, out of the same bundle. */
let store: typeof Instances;
let client: BundledClientPlugin;
let leaveDom: () => void;
before(async () => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('', { url: 'http://localhost/' });
  const former = ['window', 'document'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: window.document });
  leaveDom = () => { for (const [key, was] of former) { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); } };
  const piece = await packagePart<typeof Instances & { apply(ctx: unknown): void }>('agent-chat', ['client.tsx', 'instances.ts']);
  store = piece;
  client = asBundled('agent-chat', piece);
});
after(() => { leaveDom(); });
beforeEach(() => { store.resetInstancesForTests(); });

const instance = (over: Partial<AgentChatInstance> & Pick<AgentChatInstance, 'id' | 'agent'>): AgentChatInstance => ({
  title: '', avatar: '', zone: '', subAgents: [], ...over,
});

const Empty = () => React.createElement('div');

function mountLayout(): void {
  resetSlotsForTests();
  register({ slot: 'root', pluginId: '@timon/ui-layout', children: UI_LAYOUT_CHILD_SLOTS }, Empty);
}

/** The host catalogue, computed on the registrations actually mounted. */
function tileCatalog() {
  return buildWidgetCatalog([], slotEntries('cockpit.widget').map((e) => ({ registrationId: e.id, pluginId: e.pluginId, key: e.key, slot: 'cockpit.widget', options: e.widget, official: true })), defaultZoneForSlot);
}

test('the shipped browser half registers the same creation card, at the place it had as a module', async () => {
  mountLayout();
  const unmount = mountBundledClients(null, [await packageClient('agent-chat')]);
  const card = slotEntries('cockpit.widget').find((e) => e.key === 'new');
  assert.deepEqual([card?.pluginId, card?.widget?.title, card?.widget?.height, card?.widget?.minHeight], ['agent-chat', 'New agent chat', 520, 280]);
  assert.deepEqual(card?.widget?.formerIds, ['plugin:@timon/agent-chat:new']);
  unmount();
  assert.equal(slotEntries('cockpit.widget').length, 0);
});

test('the agent chats offer their creation card even with no instance', () => {
  mountLayout();
  mountBundledClients(null, [client]);
  const cards = slotEntries('cockpit.widget').filter((e) => e.pluginId === 'agent-chat');
  assert.deepEqual(cards.map((e) => e.key), ['new']);
});

test('each instance gets its own registration, keyed by its id', async () => {
  mountLayout();
  mountBundledClients(null, [client]);

  await store.saveInstance(instance({
    id: 'alice', agent: 'alice.main', title: 'Alice',
    subAgents: [{ agent: 'Alice.helper' }],
  }));
  await store.saveInstance(instance({ id: 'coder', agent: 'initech.coder' }));

  const cards = slotEntries('cockpit.widget').filter((e) => e.pluginId === 'agent-chat');
  assert.deepEqual(cards.map((e) => e.key), ['new', 'alice', 'coder']);
  // Placement is the couple (plugin, key): two cards of the same widget must
  // not share a spot, or the second would sit on the first at every reload.
  const catalog = tileCatalog().map((e) => e.id);
  assert.ok(catalog.includes('plugin:agent-chat:alice'));
  assert.ok(catalog.includes('plugin:agent-chat:coder'));
  // An untitled card is named after its agent, in the header AND the palette.
  assert.equal(cards.find((e) => e.key === 'coder')?.widget?.title, 'initech.coder');
});

test('renaming a card keeps its placement; removing it takes the card away', async () => {
  mountLayout();
  mountBundledClients(null, [client]);

  await store.saveInstance(instance({ id: 'alice', agent: 'alice.main', title: 'Alice' }));
  await store.saveInstance(instance({ id: 'alice', agent: 'alice.main', title: 'Pilote' }));

  const card = slotEntries('cockpit.widget').find((e) => e.key === 'alice');
  assert.equal(card?.widget?.title, 'Pilote');
  assert.equal(
    slotEntries('cockpit.widget').filter((e) => e.key === 'alice').length,
    1,
    'a re-registration replaces the card, it does not add a second one',
  );

  await store.deleteInstance('alice');
  assert.equal(slotEntries('cockpit.widget').some((e) => e.key === 'alice'), false);
});

test('a renamed agent follows its cards without replacing their placement keys', async () => {
  mountLayout();
  const unmount = mountBundledClients(null, [client]);
  try {
    await store.saveInstance(instance({ id: 'lead', agent: 'alice.main' }));
    await store.saveInstance(instance({
      id: 'helper', agent: 'other', subAgents: [{ agent: 'alice.main', label: 'Lead' }],
    }));
    store.renameInstanceAgents({ oldName: 'alice.main', newName: 'atlas.lead' });
    assert.equal(slotEntries('cockpit.widget').find((e) => e.key === 'lead')?.widget?.title, 'atlas.lead');
    assert.deepEqual(store.currentInstances().map(({ id, agent, subAgents }) => ({ id, agent, subAgents })), [
      { id: 'lead', agent: 'atlas.lead', subAgents: [] },
      { id: 'helper', agent: 'other', subAgents: [{ agent: 'atlas.lead', label: 'Lead' }] },
    ]);
  } finally {
    unmount();
    store.resetInstancesForTests();
  }
});

test('unmounting the halves stops the instance store from putting cards back', async () => {
  mountLayout();
  const unmount = mountBundledClients(null, [client]);
  await store.saveInstance(instance({ id: 'alice', agent: 'alice.main' }));
  unmount();
  await store.saveInstance(instance({ id: 'autre', agent: 'other.main' }));
  assert.deepEqual(slotEntries('cockpit.widget'), []);
});

test('the seeded card opens in the cockpit centre, and removing it takes the card away', async () => {
  mountLayout();
  mountBundledClients(null, [client]);
  const seed = store.seedForAgent('Nova');
  await store.saveInstance(seed);
  const registered = slotEntries('cockpit.widget').find((e) => e.key === seed.id);
  assert.equal(registered?.widget?.zone, 'centre');
  const placedEntry = tileCatalog().find((e) => e.id === `plugin:agent-chat:${seed.id}`);
  assert.equal(placedEntry?.defaultZone, 'centre');
  await store.deleteInstance(seed.id);
  assert.equal(slotEntries('cockpit.widget').some((e) => e.key === seed.id), false);
});

test('the main agent\'s chat keeps the place a stored cockpit gave it while it was a module', async () => {
  mountLayout();
  mountBundledClients(null, [client]);
  await store.saveInstance(store.seedForAgent('Nova'));
  const former = 'plugin:@timon/agent-chat:main';
  const placed = (stored: unknown) => mergeWorkspaceWidgets(stored, tileCatalog(), '/').find((w) => w.id === MAIN_AGENT_WIDGET_ID);
  assert.equal(placed(null)?.rail, 'centre', 'a cockpit nobody arranged');
  const moved = placed([{ id: former, rail: 'gauche', rang: 2, hauteur: 444 }]);
  assert.deepEqual([moved?.rail, moved?.hauteur, moved?.removed], ['gauche', 444, undefined]);
  assert.equal(placed([{ id: former, rail: 'centre', rang: 0, hauteur: 520, removed: true }])?.removed, true, 'taken off the cockpit: still off');
});
