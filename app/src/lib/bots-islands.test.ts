/**
 * `/bots` in two islands: the seeded tree (rail beside the route's chat) and
 * where a pick in the rail goes — `?agent=` on `/bots`, the chat brought to
 * the view everywhere else, never a page change.
 */
import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { CHAT_ISLAND_TYPE } from '@/lib/chat-island-params';
import { HOST_ROUTE, allLeaves, normalizeIslandTree, readIslandTree } from '@/lib/island-tree';
import { packagePart } from '@/lib/package-client-test-dom';
import type * as Islands from '../../../plugins/bots/src/bots-islands';

let islands: typeof Islands;
before(async () => { islands = await packagePart<typeof Islands>('bots', ['bots-islands.ts']); });

test('the seeded tree puts the rail on the left and focuses the chat', () => {
  const tree = islands.botsSeedTree();
  assert.equal(tree.root.kind, 'split');
  if (tree.root.kind !== 'split') return;
  assert.equal(tree.root.dir, 'row');
  const [rail, chat] = allLeaves(tree);
  assert.ok(rail && chat);
  assert.ok(islands.isBotsRailTab(rail.tabs[0]!.content));
  assert.equal(chat.tabs[0]!.content.type, HOST_ROUTE);
  assert.equal(tree.focus, chat.id);
  assert.ok(Math.abs(tree.root.ratios.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('the seeded tree survives the stored-tree reader unchanged', () => {
  const tree = islands.botsSeedTree();
  assert.deepEqual(readIslandTree(JSON.parse(JSON.stringify(tree))), normalizeIslandTree(tree));
});

test('the rail island is a widget card holding the rail widget', () => {
  assert.deepEqual(islands.botsRailContent(), { type: islands.WIDGET_CARD_TYPE, params: { widget: islands.BOTS_RAIL_WIDGET } });
  assert.equal(islands.isBotsRailTab({ type: islands.WIDGET_CARD_TYPE, params: { widget: 'plugin:@timon/missions:Missions' } }), false);
  assert.equal(islands.isBotsRailTab({ type: islands.WIDGET_CARD_TYPE, params: { widget: 'plugin:@timon/bots:rail' } }), true, 'an arrangement stored while the page was a module');
});

const base = { agent: 'ada', workspace: true, tabs: [], inIsland: true };

test('on /bots a pick follows ?agent=', () => {
  assert.deepEqual(islands.routeBotPick({ ...base, pathname: '/bots' }), { kind: 'route', href: '/bots?agent=ada' });
  assert.deepEqual(islands.routeBotPick({ ...base, agent: 'a b', pathname: '/bots' }), { kind: 'route', href: '/bots?agent=a%20b' });
});

test('elsewhere an open chat of the bot is activated, not duplicated', () => {
  const tabs = [{ id: 't1', content: { type: CHAT_ISLAND_TYPE, params: { agent: 'ada', missionId: 'm1', fresh: false } } }];
  assert.deepEqual(islands.routeBotPick({ ...base, pathname: '/kanban', tabs }), { kind: 'activate', tabId: 't1' });
});

test('elsewhere a new chat opens beside the rail island, or in the active island', () => {
  const content = { type: CHAT_ISLAND_TYPE, params: { agent: 'ada', missionId: null, fresh: false } };
  assert.deepEqual(islands.routeBotPick({ ...base, pathname: '/' }), { kind: 'open', content, edge: 'right' });
  assert.deepEqual(islands.routeBotPick({ ...base, pathname: '/', inIsland: false }), { kind: 'open', content, edge: 'center' });
});

test('without a workspace the pick falls back on /bots', () => {
  assert.deepEqual(islands.routeBotPick({ ...base, pathname: '/', workspace: false }), { kind: 'route', href: '/bots?agent=ada' });
});

test('elsewhere the chat the rail drives is re-targeted instead of a new one', () => {
  const chat = (id: string, agent: string) => ({ id, content: { type: CHAT_ISLAND_TYPE, params: { agent, missionId: 'm', fresh: false } } });
  const tabs = [chat('mine', 'ada'), chat('theirs', 'cy')];
  const params = { agent: 'bob', missionId: null, fresh: false };
  assert.deepEqual(islands.routeBotPick({ ...base, agent: 'bob', pathname: '/', tabs, driven: 'mine' }), { kind: 'retarget', tabId: 'mine', params });
  // A chat of the picked bot already open wins over the driven one.
  assert.deepEqual(islands.routeBotPick({ ...base, agent: 'cy', pathname: '/', tabs, driven: 'mine' }), { kind: 'activate', tabId: 'theirs' });
  // The driven chat closed, or a tab that is not a chat: a new chat opens.
  assert.equal(islands.routeBotPick({ ...base, agent: 'bob', pathname: '/', tabs, driven: 'closed' }).kind, 'open');
  const board = [{ id: 'b', content: { type: 'fixture:board', params: {} } }];
  assert.equal(islands.routeBotPick({ ...base, agent: 'bob', pathname: '/', tabs: board, driven: 'b' }).kind, 'open');
  // On /bots the route still follows ?agent=, whatever the rail drives elsewhere.
  assert.equal(islands.routeBotPick({ ...base, agent: 'bob', pathname: '/bots', tabs, driven: 'mine' }).kind, 'route');
});
