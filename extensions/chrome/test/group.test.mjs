import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANSWER_MAX, answersOf, holderOf, planHandOver, summaryDue, summaryPrompt } from '../src/group.js';
import { completeMention, isGroupMention, parseMentions, suggestMentions } from '../src/mention.js';
import { sendGroup, errorLabel, ApiError } from '../src/api.js';

const agents = [{ name: 'ada' }, { name: 'bob' }, { name: 'marbles.coder' }];
const projects = [{ id: 'shop', name: 'The Shop' }, { id: 'blog', name: 'Blog' }];

test('several leading mentions are all read, agents and projects, without duplicates', () => {
  const p = parseMentions('@ada @Bob @ada @shop plan the launch', agents, projects);
  assert.deepEqual(p.agents.map((a) => a.name), ['ada', 'bob']);
  assert.deepEqual(p.projects.map((x) => x.id), ['shop']);
  assert.deepEqual(p.unknown, []);
  assert.equal(p.text, 'plan the launch');
  assert.equal(isGroupMention(p), true);
});

test('a project is named by its id, or by its name without spaces', () => {
  assert.deepEqual(parseMentions('@TheShop hi', agents, projects).projects.map((x) => x.id), ['shop']);
  assert.deepEqual(parseMentions('@SHOP hi', agents, projects).projects.map((x) => x.id), ['shop']);
});

test('an agent wins over a project of the same name; an unknown name is reported, not dropped', () => {
  const p = parseMentions('@ada @nobody hello', agents, [{ id: 'ada', name: 'Ada project' }]);
  assert.deepEqual(p.agents.map((a) => a.name), ['ada']);
  assert.deepEqual(p.projects, []);
  assert.deepEqual(p.unknown, ['nobody']);
});

test('one agent alone is not a group; a lone project is; no mention is nothing', () => {
  assert.equal(isGroupMention(parseMentions('@ada hi', agents, projects)), false);
  assert.equal(isGroupMention(parseMentions('@shop hi', agents, projects)), true);
  assert.deepEqual(parseMentions(' plain text ', agents, projects), { agents: [], projects: [], unknown: [], text: 'plain text' });
  // A mention that is not at the start is just text.
  assert.equal(parseMentions('hello @ada', agents, projects).agents.length, 0);
});

test('suggestions complete the last partial mention and skip the ones already chosen', () => {
  assert.deepEqual(suggestMentions('@ma', agents, projects).map((s) => s.name), ['marbles.coder']);
  assert.deepEqual(suggestMentions('@ada @', agents, projects).map((s) => s.name), ['bob', 'marbles.coder', 'shop', 'blog']);
  assert.deepEqual(suggestMentions('@ada @b', agents, projects).map((s) => `${s.kind}:${s.name}`), ['agent:bob', 'project:blog']);
  assert.deepEqual(suggestMentions('@ada hello', agents, projects), []);
  assert.equal(completeMention('@ada @b', 'bob'), '@ada @bob ');
});

test('the tab is held by whoever has it; handing it over lets the holder go first', () => {
  const lent = new Set(['ada']);
  assert.equal(holderOf(['ada', 'bob'], (n) => lent.has(n)), 'ada');
  assert.equal(holderOf(['ada', 'bob'], () => false), null);
  assert.deepEqual(planHandOver('ada', 'bob'), { revoke: 'ada', lend: 'bob' });
  assert.deepEqual(planHandOver(null, 'bob'), { revoke: null, lend: 'bob' });
  assert.deepEqual(planHandOver('bob', 'bob'), { revoke: null, lend: null });
});

test('the summary is asked once, only when every member has finished and someone besides the orchestrator answered', () => {
  const m = (agent, lead, finished, text = '') => ({ agent, lead, finished, text });
  assert.equal(summaryDue([m('orc', true, true, 'plan'), m('ada', false, true, 'found it')], false), true);
  assert.equal(summaryDue([m('orc', true, true, 'plan'), m('ada', false, true, 'found it')], true), false, 'already asked');
  assert.equal(summaryDue([m('orc', true, false), m('ada', false, true, 'x')], false), false, 'the orchestrator is still writing');
  assert.equal(summaryDue([m('orc', true, true), m('ada', false, false)], false), false, 'ada is still writing');
  assert.equal(summaryDue([m('orc', true, true, 'x'), m('ada', false, true, '')], false), false, 'nobody answered');
  assert.equal(summaryDue([m('ada', false, true, 'x'), m('bob', false, true, 'y')], false), false, 'no orchestrator, no summary');
  assert.equal(summaryDue([m('orc', true, true, 'x')], false), false, 'an orchestrator alone has nothing to summarise');
});

test('the summary prompt carries each answer under its agent, and cuts a very long one', () => {
  const members = [{ agent: 'orc', lead: true, text: 'mine' }, { agent: 'ada', lead: false, text: 'A' }, { agent: 'bob', lead: false, text: 'B'.repeat(ANSWER_MAX + 50) }, { agent: 'cid', lead: false, text: '' }];
  const answers = answersOf(members);
  assert.deepEqual(answers.map((a) => a.agent), ['ada', 'bob']);
  const prompt = summaryPrompt(answers, (k) => `[${k}]`);
  assert.ok(prompt.startsWith('[groupSummaryPrompt]\n\n### ada\nA\n\n### bob\n'));
  assert.ok(prompt.endsWith('…'));
  assert.ok(prompt.length < ANSWER_MAX + 200);
});

const conn = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
const withFetch = async (impl, fn) => {
  const real = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = real; }
};

test('sendGroup posts to the group route and reads each member, delivered or not', async () => {
  let seen;
  const reply = { group_id: 'g1', page_truncated: true, members: [
    { agent: 'ada', mission_id: 'm1', spawned: true, lead: false },
    { agent: 'orc', mission_id: 'm2', spawned: true, lead: true, project: 'shop' },
    { agent: 'bob', lead: false, error: { code: 'backend_exhausted', message: 'out of credit' } },
  ] };
  const out = await withFetch(async (url, init) => { seen = { url, init }; return new Response(JSON.stringify(reply), { status: 201 }); },
    () => sendGroup(conn, { agents: ['ada', 'bob'], projects: ['shop'], text: 'hi', missions: { ada: 'old' }, groupId: 'g0', pageContext: { url: 'u' } }));
  assert.equal(seen.url, 'http://127.0.0.1:3000/api/chrome-extension/messages/group');
  assert.equal(seen.init.method, 'POST');
  assert.equal(seen.init.headers.authorization, `Bearer ${conn.token}`);
  assert.deepEqual(JSON.parse(seen.init.body), { agents: ['ada', 'bob'], projects: ['shop'], message: 'hi', group_id: 'g0', missions: { ada: 'old' }, page_context: { url: 'u' } });
  assert.equal(out.groupId, 'g1');
  assert.equal(out.pageTruncated, true);
  assert.deepEqual(out.members.map((m) => [m.agent, m.mission, m.lead, m.project]), [['ada', 'm1', false, null], ['orc', 'm2', true, 'shop'], ['bob', null, false, null]]);
  assert.deepEqual(out.members[2].error, { code: 'backend_exhausted', message: 'out of credit' });
});

test('sendGroup rejects a body that is not a group answer, and the new codes have a label', async () => {
  await withFetch(async () => new Response('{"members":[]}', { status: 200 }), async () => {
    await assert.rejects(sendGroup(conn, { agents: ['a'], text: 'x' }), (e) => e instanceof ApiError);
  });
  await withFetch(async () => new Response(JSON.stringify({ code: 'group_send_failed' }), { status: 502 }), async () => {
    await assert.rejects(sendGroup(conn, { agents: ['a'], text: 'x' }), (e) => e.kind === 'http' && e.code === 'group_send_failed');
  });
  for (const code of ['project_not_found', 'project_without_orchestrator', 'group_too_large', 'group_send_failed', 'tab_locked', 'agent_not_found']) assert.ok(errorLabel(code), code);
});
