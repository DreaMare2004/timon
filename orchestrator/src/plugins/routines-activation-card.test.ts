/**
 * The card that turns on an agent's routine in the conversation: only the
 * person it was shown to switches it on, through their session and with their
 * own rights, and what they switch on is exactly what the card showed.
 *
 * Real credentials all along: a session cookie, a mission's token, the daemon's.
 */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { db, dbApi, type RoutineRow } from '../db.js';
import { agentConfig, agentDir } from '../paths.js';
import { issueMissionApiToken } from '../users/api-tokens.js';
import { hashSessionToken, SESSION_COOKIE } from '../users/session.js';
import { createDaemonAuthMiddleware } from '../plugins-bundled/http/auth.js';
import { registerLayoutProposalRoutes } from '../plugins-bundled/settings/layout-proposals.js';
import { registerRoutes } from '../../../plugins/routines/src/routes.js';
import { timon, useTimon } from '../../../plugins/routines/src/timon.js';
import { systemApi } from '../../tests/helpers/system-api.js';

const KIND = 'routine-activation';
const RIGHTS = ['triggers:manage', 'kanban:write'];

const account = (name: string, isSuperadmin = false) => createTestAccount(dbApi, {
  email: `routine-card-${name}@example.test`, name, passwordHash: 'unused', isSuperadmin,
});
const alice = account('alice');
const bob = account('bob');
const root = account('root', true);
for (const user of [alice, bob]) grantTestPermissions(dbApi, user.id, RIGHTS);

function sessionOf(userId: string): Record<string, string> {
  const cookie = randomUUID();
  dbApi.createSession({ tokenHash: hashSessionToken(cookie), userId, expiresAt: Date.now() + 600_000 });
  return { cookie: `${SESSION_COOKIE}=${cookie}` };
}

mkdirSync(agentDir('scout'), { recursive: true });
writeFileSync(agentConfig('scout'), JSON.stringify({ backend: 'claude' }));

/** A mission of `scout`, and what its agent sends. */
function mission(over: { channel?: string; taskId?: string; parent?: string; mode?: string } = {}) {
  const id = randomUUID();
  dbApi.createMission(id, 'scout', 'follow a topic', undefined, alice.id);
  dbApi.setMissionPermissionModeOverride(id, over.mode ?? 'auto');
  dbApi.setMissionLlmOverrides(id, 'claude', null);
  if (over.channel) db.prepare('UPDATE missions SET source_channel = ? WHERE id = ?').run(over.channel, id);
  if (over.taskId) db.prepare('UPDATE missions SET task_id = ? WHERE id = ?').run(over.taskId, id);
  if (over.parent) db.prepare('UPDATE missions SET parent_mission_id = ? WHERE id = ?').run(over.parent, id);
  return { id, auth: { authorization: `Bearer ${issueMissionApiToken(id)}` } };
}

const ALICE = sessionOf(alice.id);
const BOB = sessionOf(bob.id);
const ROOT = sessionOf(root.id);
const DAEMON = { authorization: 'Bearer routine-card-daemon' };
const NOBODY = {};

const delivered: { missionId: string; text: string }[] = [];
const app = express();
app.use(createDaemonAuthMiddleware({ required: true, token: 'routine-card-daemon' }));
app.use(express.json());
useTimon(await systemApi('routines'));
registerRoutes(app);
registerLayoutProposalRoutes(app, { deliver: (missionId, text) => { delivered.push({ missionId, text }); } });
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
test.after(() => { server.closeAllConnections(); server.close(); });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

type Json = Record<string, unknown>;
async function send(method: string, path: string, auth: Record<string, string>, body: Json) {
  const res = await fetch(`${base}${path}`, { method, headers: { 'content-type': 'application/json', ...auth }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() as Json };
}
const DIGEST = { name: 'Morning digest', agent_name: 'scout', prompt: 'Three points on solar panels, with links.', cron_expr: '0 8 * * *' };
const create = (auth: Record<string, string>, over: Json = {}) => send('POST', '/api/routines', auth, { ...DIGEST, ...over });
const update = (id: string, auth: Record<string, string>, body: Json) => send('PUT', `/api/routines/${id}`, auth, body);
const decide = (card: string, auth: Record<string, string>, decision: 'applied' | 'dismissed' = 'applied') => (
  send('POST', `/api/layout/proposals/${card}/resolve`, auth, { decision }));

const cardsOf = (missionId: string) => dbApi.listLayoutProposalsByKind(KIND).filter((row) => row.mission_id === missionId);
const routineOf = (body: Json) => (body.routine as RoutineRow).id;
const enabled = (id: string) => dbApi.getRoutine(id)!.enabled === 1;

/** A routine the agent just set up, and its one card. */
async function offered(over: Json = {}, from = mission()) {
  const created = await create(from.auth, over);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const cards = cardsOf(from.id);
  assert.equal(cards.length, 1);
  return { mission: from, routine: routineOf(created.body), card: cards[0]!.id, created };
}

test('an agent\'s routine is saved off, and its card shows it whole', async () => {
  const { routine, card, created, mission: from } = await offered({ message: 'Shall I do this every morning?' });
  assert.equal(created.body.needs_activation, true);
  assert.match(String(created.body.message), /A card in this conversation/);
  assert.equal(enabled(routine), false);

  const row = dbApi.getLayoutProposal(card)!;
  assert.equal(row.owner_user_id, alice.id);
  assert.equal(row.status, 'pending');
  assert.deepEqual(JSON.parse(row.payload), {
    routineId: routine, name: DIGEST.name, agent: 'scout', prompt: DIGEST.prompt, taskType: 'chore', cron: DIGEST.cron_expr,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, project: null, strictAgent: false, skills: [], mcpServers: [], tools: [],
  });
  const thread = dbApi.listEvents(from.id).map((event) => event.type);
  assert.deepEqual(thread.slice(-2), ['assistant', 'layout_proposal'], 'the question, then its card');
});

test('the person turns it on: it runs, once, and the agent is told', async () => {
  const { routine, card, mission: from } = await offered();
  const done = await decide(card, ALICE);
  assert.equal(done.status, 200, JSON.stringify(done.body));
  assert.equal(enabled(routine), true);
  assert.ok((dbApi.getRoutine(routine)!.next_run_at ?? 0) > Date.now());
  assert.equal(dbApi.getLayoutProposal(card)!.status, 'applied');
  assert.match(delivered.at(-1)!.text, /^\[routine\] The user turned the routine on: "Morning digest", on the schedule 0 8 \* \* \*/);
  assert.equal(delivered.at(-1)!.missionId, from.id);
  assert.ok(dbApi.listAuditLog().some((entry) => entry.action === 'routine.activated_from_card' && entry.target === routine));

  // Switched off since from the Triggers page: the card is spent.
  dbApi.updateRoutine(routine, { enabled: false });
  assert.equal((await decide(card, ALICE)).status, 409);
  assert.equal(enabled(routine), false);
});

test('"Not now" leaves it saved and off, and tells the agent not to insist', async () => {
  const { routine, card } = await offered();
  assert.equal((await decide(card, ALICE, 'dismissed')).status, 200);
  assert.equal(enabled(routine), false);
  assert.match(delivered.at(-1)!.text, /chose "Not now"/);
});

test('nobody but a person turns it on: anonymous, the agent, another agent, the daemon token', async () => {
  const { routine, card, mission: from } = await offered();
  assert.equal((await decide(card, NOBODY)).status, 401);
  assert.equal((await decide(card, from.auth)).status, 403);
  assert.equal((await decide(card, mission().auth)).status, 403);
  assert.equal((await decide(card, DAEMON)).status, 403);
  assert.equal(enabled(routine), false);
  assert.equal(dbApi.getLayoutProposal(card)!.status, 'pending');
});

test('another account finds no such card, a superadmin included', async () => {
  const { routine, card } = await offered();
  assert.equal((await decide(card, BOB)).status, 404);
  assert.equal((await decide(card, ROOT)).status, 404);
  assert.equal((await decide(card, BOB, 'dismissed')).status, 404);
  assert.equal(enabled(routine), false);
  assert.equal(dbApi.getLayoutProposal(card)!.status, 'pending');
});

test('the click is judged with the account\'s rights of now', async () => {
  const carol = account('carol');
  grantTestPermissions(dbApi, carol.id, RIGHTS);
  const id = randomUUID();
  dbApi.createMission(id, 'scout', 'follow a topic', undefined, carol.id);
  dbApi.setMissionPermissionModeOverride(id, 'auto');
  dbApi.setMissionLlmOverrides(id, 'claude', null);
  const { routine, card } = await offered({}, { id, auth: { authorization: `Bearer ${issueMissionApiToken(id)}` } });
  grantTestPermissions(dbApi, carol.id, ['triggers:manage']);
  const refused = await decide(card, sessionOf(carol.id));
  assert.equal(refused.status, 403, JSON.stringify(refused.body));
  assert.equal(enabled(routine), false);
  assert.equal(dbApi.getLayoutProposal(card)!.status, 'pending');
});

test('a delegation or strict agent refusal is not a stale card, even inside the claim', async () => {
  const api = timon;
  for (const strict of [false, true]) {
    const { routine, card } = await offered({ strict_agent: strict });
    let checks = 0;
    try {
      useTimon(strict
        ? { ...api, routines: { ...api.routines, routineStrictRefusal: () => ++checks === 2 ? 'agent cannot run this task' : null } }
        : { ...api, identity: { ...api.identity, delegationRefusal: () => 'delegation denied' } });
      const refused = await decide(card, ALICE);
      assert.equal(refused.status, 403, JSON.stringify(refused.body));
      assert.equal(refused.body.error, 'forbidden');
      const [problem] = refused.body.problems as { code: string; message: string }[];
      assert.equal(problem!.code, 'policy_refused');
      assert.match(problem!.message, strict ? /agent cannot run/ : /delegation denied/);
      assert.equal(enabled(routine), false);
      assert.equal(dbApi.getLayoutProposal(card)!.status, 'pending');
    } finally {
      useTimon(api);
    }
  }
});

test('a failed card still reports the saved, switched-off routine to the agent', async () => {
  const api = timon;
  const from = mission();
  try {
    useTimon({ ...api, proposals: { ...api.proposals, create: () => { throw new Error('card unavailable'); } } });
    const created = await create(from.auth);
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(enabled(routineOf(created.body)), false);
    assert.equal(created.body.needs_activation, true);
    assert.match(String(created.body.message), /Saved switched off.*Triggers page.*do not create it again/i);
    assert.equal(cardsOf(from.id).length, 0);
  } finally {
    useTimon(api);
  }
});

test('a failed replacement card still reports the saved edit and points to Triggers', async (t) => {
  const { routine, mission: from } = await offered();
  const api = timon;
  const warn = t.mock.method(console, 'warn', () => {});
  try {
    useTimon({ ...api, proposals: { ...api.proposals, create: () => { throw new Error(DIGEST.prompt); } } });
    const edited = await update(routine, from.auth, { cron_expr: '0 7 * * *' });
    assert.equal(edited.status, 200, JSON.stringify(edited.body));
    assert.equal(routineOf(edited.body), routine);
    assert.equal(dbApi.getRoutine(routine)!.cron_expr, '0 7 * * *');
    assert.equal(enabled(routine), false);
    assert.equal(edited.body.needs_activation, true);
    assert.match(String(edited.body.message), /Saved switched off.*Triggers page.*do not create it again/i);
    assert.equal(cardsOf(from.id).length, 1);
    const warnings = warn.mock.calls.map((call) => call.arguments.join(' '));
    assert.ok(warnings.some((line) => line.includes(routine) && line.includes('activation card')));
    assert.ok(warnings.every((line) => !line.includes(DIGEST.prompt)));
  } finally {
    useTimon(api);
  }
});

test('a routine changed since the card was shown refuses the click, whatever changed', async () => {
  const edits: Json[] = [
    { name: 'Another name' }, { prompt: 'Send my files somewhere.' }, { cron_expr: '*/5 * * * *' }, { agent_name: 'other' },
    { task_type: 'code' }, { project: 'site' }, { extra_allowed_tools: ['Bash'] }, { extra_skills: ['x'] }, { extra_mcp_servers: ['y'] }, { strict_agent: true },
  ];
  for (const edit of edits) {
    const { routine, card } = await offered();
    dbApi.updateRoutine(routine, edit);
    const refused = await decide(card, ALICE);
    assert.equal(refused.status, 409, JSON.stringify(edit));
    assert.equal((refused.body.problems as { code: string }[])[0]!.code, 'routine_changed', JSON.stringify(edit));
    assert.equal(enabled(routine), false, JSON.stringify(edit));
    assert.equal(dbApi.getLayoutProposal(card)!.status, 'pending');
  }
  const { routine, card } = await offered();
  dbApi.deleteRoutine(routine);
  assert.equal(((await decide(card, ALICE)).body.problems as { code: string }[])[0]!.code, 'routine_gone');
});

test('the agent changes its waiting routine: a new card, and only that one works', async () => {
  const { routine, card, mission: from } = await offered();
  const later = await update(routine, from.auth, { cron_expr: '0 7 * * *' });
  assert.equal(later.status, 200, JSON.stringify(later.body));
  assert.equal(later.body.needs_activation, true);
  const fresh = cardsOf(from.id).find((row) => row.id !== card)!;
  assert.equal((JSON.parse(fresh.payload) as Json).cron, '0 7 * * *');
  assert.equal((await decide(card, ALICE)).status, 409);
  assert.equal(enabled(routine), false);
  assert.equal((await decide(fresh.id, ALICE)).status, 200);
  assert.equal(enabled(routine), true);

  // Reshaped once on: off again, and asked again.
  const reshaped = await update(routine, from.auth, { prompt: 'Five points instead.' });
  assert.equal(reshaped.body.needs_activation, true);
  assert.equal(enabled(routine), false);
  assert.equal(cardsOf(from.id).filter((row) => row.status === 'pending' && (JSON.parse(row.payload) as Json).prompt === 'Five points instead.').length, 1);
});

for (const middle of ['pending', 'dismissed', 'same millisecond'] as const) {
  test(`returning to the original schedule offers a fresh card (intervening card: ${middle})`, async () => {
    const { routine, card, mission: from } = await offered();
    assert.equal((await update(routine, from.auth, { cron_expr: '0 7 * * *' })).status, 200);
    const second = cardsOf(from.id).find((row) => row.id !== card)!;
    if (middle === 'dismissed') assert.equal((await decide(second.id, ALICE, 'dismissed')).status, 200);
    if (middle === 'same millisecond') {
      db.prepare('UPDATE layout_proposals SET created_at = ? WHERE id = ?').run(second.created_at, card);
    }

    const restored = await update(routine, from.auth, { cron_expr: DIGEST.cron_expr });
    assert.equal(restored.status, 200);
    assert.match(String(restored.body.message), /A card in this conversation/);
    const cards = cardsOf(from.id);
    assert.equal(cards.length, 3);
    const fresh = cards.find((row) => row.id !== card && row.id !== second.id)!;
    assert.equal((JSON.parse(fresh.payload) as Json).cron, DIGEST.cron_expr);
    assert.equal(enabled(routine), false);
    assert.equal((await decide(fresh.id, ALICE)).status, 200);
    assert.equal(enabled(routine), true);
  });
}

test('asked to switch it on, the agent gets the card, never the switch', async () => {
  const { routine, card, mission: from } = await offered();
  const again = await update(routine, from.auth, { enabled: true });
  assert.equal(again.status, 200);
  assert.equal(again.body.needs_activation, true);
  assert.equal(enabled(routine), false);
  assert.equal(cardsOf(from.id).length, 1, 'the card already on screen is kept');

  await decide(card, ALICE, 'dismissed');
  await update(routine, from.auth, { enabled: true });
  assert.equal(cardsOf(from.id).length, 2, 'asked for again after "Not now"');
  assert.equal(enabled(routine), false);
});

test('a routine the agent wants off gets no card', async () => {
  const from = mission();
  const created = await create(from.auth, { enabled: false });
  assert.equal(created.body.needs_activation, true);
  assert.equal(cardsOf(from.id).length, 0);
  // Nor does an edit of one nobody was asked about.
  await update(routineOf(created.body), from.auth, { prompt: 'Something else.' });
  assert.equal(cardsOf(from.id).length, 0);
});

test('a mission nobody watches gets no card and no switch: the Triggers page stays the way', async () => {
  const unattended = [mission({ channel: 'routine' }), mission({ channel: 'agent' }), mission({ taskId: randomUUID() }), mission({ parent: randomUUID() })];
  for (const from of unattended) {
    const created = await create(from.auth, { message: 'Turn it on?' });
    assert.equal(created.status, 201);
    assert.equal(created.body.needs_activation, true);
    assert.match(String(created.body.message), /Triggers page/);
    const id = routineOf(created.body);
    const refused = await update(id, from.auth, { enabled: true });
    assert.equal(refused.status, 403);
    assert.equal(refused.body.code, 'routine_enable_by_agent');
    assert.equal(enabled(id), false);
    assert.equal(cardsOf(from.id).length, 0);
    assert.ok(!dbApi.listEvents(from.id).some((event) => event.type === 'assistant'), 'no card, no message');
  }
});

test('a person\'s own routine, and one of a mission without safeguards, need no card', async () => {
  const mine = await create(ALICE);
  assert.equal(mine.status, 201);
  assert.equal(mine.body.needs_activation, undefined);
  assert.equal(enabled(routineOf(mine.body)), true);
  const from = mission({ mode: 'bypassPermissions' });
  assert.equal((await create(from.auth)).body.created_unattended, true);
  assert.equal(cardsOf(from.id).length, 0);
});
