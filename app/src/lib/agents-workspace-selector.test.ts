/**
 * The choices of the canvas's workspace selector: all workspaces first, each
 * workspace with what the canvas lights for it, and "No workspace" only when
 * something is unattached.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveHierarchy } from './hierarchy';
import { ALL_WORKSPACES_KEY, NO_WORKSPACE_KEY, workspaceCardOrder, workspaceChoices } from './agents-workspace-selector';

const labels = { all: 'All workspaces', unassigned: 'No workspace' };

function choices(
  agents: { name: string; project?: string | null; role?: string | null; reports_to?: string | null }[],
  workspaces: { slug: string; name: string; color: string | null; lead_agent: string | null; projects: string[] }[],
  projects: string[],
  main: string | null = 'tim',
) {
  return workspaceChoices({ agents, workspaces, projects, hierarchy: resolveHierarchy(agents, workspaces, main), labels });
}

test('all workspaces comes first and counts everything', () => {
  const list = choices(
    [{ name: 'tim' }, { name: 'shop.main', project: 'shop', role: 'orchestrator' }, { name: 'shop.coder', project: 'shop' }],
    [{ slug: 'sales', name: 'Sales', color: '#ff0000', lead_agent: null, projects: ['shop'] }],
    ['shop'],
  );
  assert.deepEqual(list.map((choice) => choice.key), [ALL_WORKSPACES_KEY, 'sales']);
  assert.deepEqual(list[0], {
    key: '*', kind: 'all', name: 'All workspaces', color: null, projects: 1, agents: 3, members: ['tim', 'shop.main', 'shop.coder'],
  });
  assert.deepEqual(list[1], {
    key: 'sales', kind: 'workspace', name: 'Sales', color: '#ff0000', projects: 1, agents: 2, members: ['shop.main', 'shop.coder'],
  });
});

test('a workspace holds its lead first, its projects and whoever reports into it', () => {
  const list = choices(
    [
      { name: 'tim' },
      { name: 'web.coder', project: 'Web' },
      { name: 'helper', reports_to: 'lead' },
      { name: 'lead' },
    ],
    [{ slug: 'studio', name: 'Studio', color: null, lead_agent: 'lead', projects: ['web', 'ghost'] }],
    ['web'],
  );
  const studio = list.find((choice) => choice.key === 'studio')!;
  assert.deepEqual(studio.members, ['lead', 'web.coder', 'helper']);
  assert.equal(studio.agents, 3);
  // A project the workspace names counts once, whether or not the project list has it.
  assert.equal(studio.projects, 1);
  assert.equal(list.some((choice) => choice.kind === 'unassigned'), false, 'the main agent alone is not unattached');
});

test('no workspace is offered when a project or an agent is unattached', () => {
  const list = choices(
    [{ name: 'tim' }, { name: 'loose' }, { name: 'blog.writer', project: 'blog' }],
    [{ slug: 'sales', name: 'Sales', color: null, lead_agent: null, projects: [] }],
    ['blog', 'empty'],
  );
  assert.deepEqual(list.map((choice) => choice.key), ['*', 'sales', NO_WORKSPACE_KEY]);
  const loose = list[2]!;
  assert.equal(loose.name, 'No workspace');
  assert.equal(loose.projects, 2);
  assert.deepEqual(loose.members, ['loose', 'blog.writer']);
  assert.deepEqual(list[1], { key: 'sales', kind: 'workspace', name: 'Sales', color: null, projects: 0, agents: 0, members: [] });
});

test('nothing at all still offers all workspaces, and a reporting cycle does not hang', () => {
  assert.deepEqual(choices([], [], [], null).map((choice) => choice.key), ['*']);
  const looped = choices([{ name: 'a', reports_to: 'b' }, { name: 'b', reports_to: 'a' }], [], [], null);
  assert.deepEqual(looped.map((choice) => choice.key), ['*', '-']);
  assert.equal(looped[1]!.agents, 2);
});

test('the order of the workspace cards leaves out the cards that filter, in the wheel\'s own order', () => {
  const list = choices(
    [{ name: 'tim' }, { name: 'loose' }, { name: 'shop.main', project: 'shop', role: 'orchestrator' }],
    [
      { slug: 'studio', name: 'Studio', color: null, lead_agent: null, projects: [] },
      { slug: 'sales', name: 'Sales', color: null, lead_agent: null, projects: ['shop'] },
      { slug: 'lab', name: 'Lab', color: null, lead_agent: null, projects: [] },
    ],
    ['shop'],
  );
  assert.deepEqual(list.map((choice) => choice.key), [ALL_WORKSPACES_KEY, 'studio', 'sales', 'lab', NO_WORKSPACE_KEY]);
  assert.deepEqual(workspaceCardOrder(list), ['studio', 'sales', 'lab']);
  assert.deepEqual(workspaceCardOrder([]), []);
});
