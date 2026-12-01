/**
 * What the gallery and the agent screens read from a team pack: the agents a
 * document names (never more than it says), and which installation an agent
 * comes from.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { NAVIGATE_EVENT } from './navigate-proposals';
import type { PluginPublic } from './plugin-gallery';
import {
  ADD_TEAM_EVENT, enabledTeamPacks, isPureTeam, openTeamAssistant, openTeamAssistantOnFirstEnable, provenanceByAgent, teamAgentsOf, type PackInstallation } from './team-packs';

test('teamAgentsOf keeps the named agents and their suggested role, and drops what it cannot read', () => {
  const doc = JSON.stringify({
    agents: [
      { displayName: 'Ava', hints: { role: 'editor' } },
      { displayName: 'Atlas' },
      { displayName: '' },
      { title: 'no name' },
      null,
    ],
  });
  assert.deepEqual(teamAgentsOf(doc), [
    { displayName: 'Ava', role: 'editor' },
    { displayName: 'Atlas', role: null },
  ]);
  assert.deepEqual(teamAgentsOf('not json'), []);
  assert.deepEqual(teamAgentsOf('{"agents":"nope"}'), []);
});

test('isPureTeam is true for a pack that is only a team', () => {
  assert.equal(isPureTeam(['team']), true);
  assert.equal(isPureTeam(['team', 'page']), false);
  assert.equal(isPureTeam([]), false);
});

test('provenanceByAgent maps each created agent to its installation', () => {
  const base = { version: '1.0.0', author: null, label: 'Writing team', installedAt: 0 };
  const first: PackInstallation = { ...base, id: 'team-writing', installation: 1, project: 'blog', agents: [{ name: 'team-writing-ava' }] };
  const second: PackInstallation = { ...base, id: 'team-writing', installation: 2, project: 'docs', agents: [{ name: 'team-writing-2-ava' }] };
  const map = provenanceByAgent([first, second]);
  assert.equal(map.get('team-writing-ava'), first);
  assert.equal(map.get('team-writing-2-ava'), second);
  assert.equal(map.get('someone-else'), undefined);
});

test('openTeamAssistant sends the agent import its add-team event with a load that fetches the pack document', async (t) => {
  // The contract of the agent import's ADD_TEAM_EVENT: a wrong name or a missing `load` and the assistant never opens.
  assert.equal(ADD_TEAM_EVENT, 'timon:agent-import:add-team');
  const target = new EventTarget();
  const served = { pluginId: 'writing-team', version: '1.0.0', sha256: 'abc', document: '{}' };
  const urls: string[] = [];
  const scope = globalThis as { window?: unknown };
  scope.window = target;
  t.after(() => { delete scope.window; });
  t.mock.method(globalThis, 'fetch', async (url: string) => { urls.push(url); return new Response(JSON.stringify(served)); });
  let detail: { plugin?: unknown; label?: unknown; installation?: unknown; load?: unknown } | null = null;
  target.addEventListener(ADD_TEAM_EVENT, (event) => { detail = (event as CustomEvent).detail; });

  let navigatedTo: unknown = null;
  target.addEventListener(NAVIGATE_EVENT, (event) => { navigatedTo = (event as CustomEvent).detail; });

  openTeamAssistant('writing-team', 'Writing team', 'new');

  assert.ok(detail);
  const { plugin, label, installation, load } = detail as NonNullable<typeof detail>;
  assert.deepEqual({ plugin, label, installation }, { plugin: 'writing-team', label: 'Writing team', installation: 'new' });
  assert.equal(navigatedTo, '/agents', 'the assistant paints on the Agents page');
  assert.equal(typeof load, 'function');
  assert.deepEqual(await (load as () => Promise<unknown>)(), served);
  assert.deepEqual(urls, ['/api/ui/plugins/writing-team/-/team']);
});

async function firstEnable(t: TestContext, packs: Response): Promise<{ opened: boolean; details: unknown[] }> {
  const target = new EventTarget();
  const scope = globalThis as { window?: unknown };
  scope.window = target;
  t.after(() => { delete scope.window; });
  t.mock.method(globalThis, 'fetch', async () => packs);
  const details: unknown[] = [];
  target.addEventListener(ADD_TEAM_EVENT, (event) => { details.push((event as CustomEvent).detail); });
  const opened = await openTeamAssistantOnFirstEnable('writing-team', 'Writing team');
  return { opened, details };
}

const INSTALLED = { id: 'writing-team', version: '1.0.0', author: null, label: 'Writing team', installation: 1, project: 'blog', installedAt: 0, agents: [] };

test('first enable of a team pack: the assistant opens for the first installation', async (t) => {
  const { opened, details } = await firstEnable(t, Response.json({ installations: [{ ...INSTALLED, id: 'other-team' }] }));
  assert.equal(opened, true);
  assert.equal(details.length, 1);
  const detail = details[0] as { plugin: string; installation?: unknown };
  assert.equal(detail.plugin, 'writing-team');
  assert.equal('installation' in detail, false, 'the first installation, never another one');
});

test('enabling a team pack again when it is installed opens nothing', async (t) => {
  const { opened, details } = await firstEnable(t, Response.json({ installations: [INSTALLED] }));
  assert.equal(opened, false);
  assert.deepEqual(details, []);
});

test('nothing opens when the agent import cannot list the installations', async (t) => {
  const { opened, details } = await firstEnable(t, new Response('{}', { status: 403 }));
  assert.equal(opened, false);
  assert.deepEqual(details, []);
});

test('the picker offers the active team packs only, by label', () => {
  const plugin = (id: string, kind: string[], state: string, label: string | null) => ({ id, kind, state, label }) as unknown as PluginPublic;
  assert.deepEqual(enabledTeamPacks([
    plugin('writing-team', ['team'], 'active', 'Writing team'),
    plugin('ops-team', ['team', 'page'], 'active', 'Ops team'),
    plugin('off-team', ['team'], 'disabled', 'Off team'),
    plugin('kanban', ['page'], 'active', 'Kanban'),
    plugin('nameless-team', ['team'], 'active', null),
  ]), [
    { id: 'nameless-team', label: 'nameless-team' },
    { id: 'ops-team', label: 'Ops team' },
    { id: 'writing-team', label: 'Writing team' },
  ]);
});

test('every installation removed: turning the pack on again opens the assistant for a first one', async (t) => {
  const { opened, details } = await firstEnable(t, Response.json({ installations: [] }));
  assert.equal(opened, true);
  assert.equal(details.length, 1);
});

test('two tabs turning the pack on at once each open the assistant: the daemon keeps it to one installation', async (t) => {
  // Each tab reads the list before either installs; `applyPack` refuses the second first installation (409 already_installed).
  const target = new EventTarget();
  const scope = globalThis as { window?: unknown };
  scope.window = target;
  t.after(() => { delete scope.window; });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ installations: [] }));
  let events = 0;
  target.addEventListener(ADD_TEAM_EVENT, () => { events += 1; });
  assert.deepEqual(await Promise.all([
    openTeamAssistantOnFirstEnable('writing-team', 'Writing team'),
    openTeamAssistantOnFirstEnable('writing-team', 'Writing team'),
  ]), [true, true]);
  assert.equal(events, 2);
});

test('a malformed list of installations never throws: the switch and the cards stay usable', async (t) => {
  // The answer comes from a plugin; a bad entry must not reject the enable nor crash an Agents page render.
  const { opened } = await firstEnable(t, Response.json({ installations: [null, { id: 'other-team' }] }));
  assert.equal(opened, true, 'no installation of this pack among what can be read');
  assert.doesNotThrow(() => provenanceByAgent([{ ...INSTALLED, agents: undefined } as unknown as PackInstallation]));
});
