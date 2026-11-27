import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByWorkspace, filterGroups, relativeTime, isRunning, safeColor } from '../src/home.js';
import { groupAgents } from '../src/api.js';

const ws = (slug, name) => ({ slug, name, color: '#112233' });
const groups = [
  { id: 'p1', name: 'P1', workspace: ws('b', 'Beta'), agents: [{ name: 'Zo\u00e9' }] },
  { id: 'p2', name: 'P2', workspace: null, agents: [{ name: 'Loose' }] },
  { id: 'p3', name: 'P3', workspace: ws('a', 'Alpha'), agents: [{ name: 'ada' }, { name: 'bob' }] },
  { id: 'p4', name: 'P4', workspace: ws('b', 'Beta'), agents: [{ name: 'cy' }] },
];

test('projects group by pole, poles A to Z, projects with no pole last', () => {
  const out = groupByWorkspace(groups);
  assert.deepEqual(out.map((g) => g.workspace?.name ?? null), ['Alpha', 'Beta', null]);
  assert.deepEqual(out[1].projects.map((p) => p.id), ['p1', 'p4']);
  assert.deepEqual(groupByWorkspace([groups[0]]).map((g) => g.workspace.slug), ['b']);
  assert.deepEqual(groupByWorkspace([groups[1]]), [{ workspace: null, projects: [groups[1]] }]);
});

test('search keeps matching agents only, ignoring case and accents', () => {
  assert.deepEqual(filterGroups(groups, 'zoe').map((g) => g.id), ['p1']);
  assert.deepEqual(filterGroups(groups, 'B').flatMap((g) => g.agents.map((a) => a.name)), ['bob']);
  assert.equal(filterGroups(groups, '  '), groups);
  assert.deepEqual(filterGroups(groups, 'nobody'), []);
});

test('relative dates, running status and colours', () => {
  const now = Date.UTC(2026, 10, 28, 12);
  assert.equal(relativeTime(now - 2 * 3600_000, now, 'en'), '2 hours ago');
  assert.equal(relativeTime(now - 3 * 86400_000, now, 'en'), '3 days ago');
  assert.equal(relativeTime(now - 5 * 60_000, now, 'fr'), 'il y a 5 minutes');
  assert.equal(relativeTime(undefined, now, 'en'), '');
  assert.ok(isRunning({ status: 'running' }) && !isRunning({ status: 'completed' }) && !isRunning(undefined));
  assert.equal(safeColor('#a1B2c3'), '#a1B2c3');
  assert.equal(safeColor('red; background:url(x)'), null);
});

test('groupAgents carries each project\'s pole, null when absent or malformed', () => {
  const out = groupAgents(
    [{ slug: 'p', name: 'P', workspace: { slug: 'w', name: 'W', color: '#000000' } }, { slug: 'q', name: 'Q' }, { slug: 'r', name: 'R', workspace: 'x' }],
    [{ name: 'a', project: 'p' }, { name: 'b', project: 'q' }, { name: 'c', project: 'r' }, { name: 'd' }],
  );
  assert.deepEqual(out.map((g) => g.workspace), [{ slug: 'w', name: 'W', color: '#000000' }, null, null, null]);
});
