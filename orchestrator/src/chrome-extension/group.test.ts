/** Groups: who belongs, what each member is told, who holds a tab. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { GROUP_MEMBERS_MAX, groupGuidance, orchestratorOf, registerGroup, resetGroups, siblingsOf } from './group.js';
import { announce, holderOfTab, PRESENCE_TTL_MS, resetLeases } from './tab-lease.js';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const G = '99999999-9999-4999-8999-999999999999';
afterEach(() => { resetGroups(); resetLeases(); });

test('a group links the conversations of its members, and only those', () => {
  assert.equal(registerGroup(G, 'u1', [{ agent: 'ann', mission: A }, { agent: 'bob', mission: B }]), true);
  assert.deepEqual(siblingsOf(A), [B]);
  assert.deepEqual(siblingsOf(B), [A]);
  assert.deepEqual(siblingsOf(C), []);
  // Continuing the group with one more member keeps the others.
  registerGroup(G, 'u1', [{ agent: 'cid', mission: C }]);
  assert.deepEqual(siblingsOf(A).sort(), [B, C].sort());
});

test('a group id belongs to the person who made it', () => {
  registerGroup(G, 'u1', [{ agent: 'ann', mission: A }]);
  assert.equal(registerGroup(G, 'u2', [{ agent: 'bob', mission: B }]), false);
  assert.deepEqual(siblingsOf(B), []);
});

test('the project orchestrator is the first agent of that project with the role', () => {
  const agents = [{ name: 'w', project: 'p', role: 'coder' }, { name: 'o', project: 'p', role: 'orchestrator' }, { name: 'x', project: 'q', role: 'orchestrator' }];
  assert.equal(orchestratorOf(agents, 'p')?.name, 'o');
  assert.equal(orchestratorOf(agents, 'none'), null);
  assert.equal(orchestratorOf([{ name: 'w', project: 'p', role: 'coder' }], 'p'), null);
});

test('each member is told who else answers; the orchestrator is told it will summarise', () => {
  const roster = [{ agent: 'ann', lead: false }, { agent: 'orc', lead: true }];
  const ann = groupGuidance('ann', roster);
  assert.match(ann, /others are: orc/);
  assert.doesNotMatch(ann, /orchestrator/);
  const orc = groupGuidance('orc', roster, 'Shop');
  assert.match(orc, /orchestrator of the project "Shop"/);
  assert.match(orc, /final summary/);
  // Alone, nobody else is named and no summary is announced.
  assert.doesNotMatch(groupGuidance('orc', [{ agent: 'orc', lead: true }]), /final summary|others are/);
  assert.equal(GROUP_MEMBERS_MAX, 6);
});

test('a tab is held by one conversation: the holder is found, a stale lease or another token is not', () => {
  const tab = { tabId: 4, url: 'https://a.test/', title: 'a' };
  announce('tok', A, 'ann', [tab], 1_000);
  assert.deepEqual(holderOfTab('tok', [A, B], 4, 2_000), { missionId: A, agent: 'ann' });
  assert.equal(holderOfTab('tok', [B], 4, 2_000), null);
  assert.equal(holderOfTab('other-token', [A], 4, 2_000), null);
  assert.equal(holderOfTab('tok', [A], 5, 2_000), null);
  assert.equal(holderOfTab('tok', [A], 4, 1_000 + PRESENCE_TTL_MS + 1), null);
});
