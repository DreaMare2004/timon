/**
 * `ctx.missions.lineage` and `ctx.kanban.lineage` (API 40), as a third-party
 * plugin calls them: what a mission or a task comes from and leads to, the facts
 * that show its progress, and above all what stays out: a project the account
 * does not reach, another account's conversation, a permission not declared.
 *
 * `npm test -- src/plugins/lineage.test.ts`
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import type { PluginMissionLineage, PluginTaskLineage } from './sdk-contract/lineage.js';
import type { PluginMissionEvent } from './sdk-contract/missions.js';

await import('../../tests/helpers/paid-license.js');
await import('../../tests/helpers/claude-provider.js');
const { createTestAccount, grantTestPermissions } = await import('../../tests/helpers/accounts.js');
const { bus } = await import('../bus.js');
const { db, dbApi } = await import('../db.js');
const { agentDir } = await import('../paths.js');
const { createProject } = await import('../projects.js');
const { registerProjectMembershipSource } = await import('../users/project-access.js');
const { installTaskProjectResolver } = await import('../kanban/project-fence.js');
const { TimonConfigSchema } = await import('../config/schema.js');
const { setConfig, resetConfig } = await import('../config/load.js');
const { runPluginRequest } = await import('./als.js');
const { createPluginContext, daemonHost, PluginPermissionError } = await import('./context.js');
const { PLUGIN_API_VERSION, readManifest } = await import('./manifest.js');
const { PluginMissionError } = await import('./missions-facade.js');
const { PluginTaskError } = await import('./tasks-facade.js');
const { declareOutcome, reconcileMissionReturns, recordTurnInput } = await import('../mission-return.js');
const { handleMissionTurnComplete } = await import('../wake.js');

const PLUGIN = 'acme-follow';
const READS = ['missions:read', 'kanban:read'];
const account = (name: string) => {
  const user = createTestAccount(dbApi, { email: `lineage-${name}@test.local`, name, passwordHash: 'unused' });
  grantTestPermissions(dbApi, user.id, [`plugin:${PLUGIN}`, ...READS]);
  return user;
};
const ada = account('ada');
const bob = account('bob');

for (const slug of ['x', 'y', 'z']) {
  createProject(slug, { name: slug.toUpperCase() });
  mkdirSync(agentDir(`${slug}-coder`), { recursive: true });
  writeFileSync(join(agentDir(`${slug}-coder`), 'config.json'), JSON.stringify({ cwd: process.env.TIMON_HOME, project: slug }));
}
installTaskProjectResolver();
// Ada reaches X and Z. She started work in Y before she was removed from it.
registerProjectMembershipSource('acme-team', (userId) => (userId === ada.id
  ? [{ project: 'x', role: 'contributor' }, { project: 'z', role: 'contributor' }] : [{ project: 'x', role: 'reader' }]));

let clock = Date.now() - 1_000_000;
const missionAt = db.prepare('UPDATE missions SET started_at = ?, title = ? WHERE id = ?');
const taskAt = db.prepare('UPDATE tasks SET created_at = ? WHERE id = ?');
type MissionOptions = { owner?: string; parent?: string; task?: string; pilot?: boolean };
function mission(slug: string, title: string, { owner = ada.id, parent, task: taskId, pilot }: MissionOptions = {}): string {
  const id = randomUUID();
  dbApi.createMission(id, `${slug}-coder`, `BRIEF of ${title}`, { channel: 'agent' }, owner);
  if (parent || taskId) dbApi.setMissionLineage(id, { parentMissionId: parent, parentAgent: pilot ? 'x-lead' : undefined, taskId });
  missionAt.run(clock += 1_000, title, id);
  return id;
}
function task(slug: string, title: string, opts: Parameters<typeof dbApi.createTask>[3] = {}): string {
  const id = randomUUID();
  dbApi.createTask(id, title, `${slug}-coder`, { ownerUserId: ada.id, project: slug, ...opts });
  taskAt.run(clock += 1_000, id);
  return id;
}

async function pluginWith(permissions: string[]) {
  const root = new Context();
  let inner!: Context;
  await root.plugin({ name: 'plugin-holder', apply(ctx: Context) { inner = ctx; } });
  const res = readManifest({ timon: { id: PLUGIN, apiVersion: PLUGIN_API_VERSION, permissions } });
  if (!res.ok) throw new Error(res.message);
  const plugin = createPluginContext(inner, { manifest: res.manifest, version: '1.0.0' }, daemonHost(root));
  test.after(() => root.fiber.dispose());
  return plugin;
}
const as = <T>(user: typeof ada, fn: () => Promise<T>) => runPluginRequest({
  viewer: { id: user.id, isSuperadmin: false, permissions: dbApi.listPermissionsForUser(user.id) },
  user: { id: user.id, email: user.email, name: user.name, is_superadmin: false },
  ownerUserId: user.id,
}, fn);
const anonymous = <T>(fn: () => Promise<T>) => runPluginRequest({ viewer: null, user: undefined, ownerUserId: null }, fn);

const reader = await pluginWith(READS);
const ofMission = async (id: string, opts?: Parameters<typeof reader.missions.lineage>[1]) =>
  await as(ada, () => reader.missions.lineage(id, opts)) as PluginMissionLineage;
const ofTask = async (id: string, opts?: Parameters<typeof reader.kanban.lineage>[1]) =>
  await as(ada, () => reader.kanban.lineage(id, opts)) as PluginTaskLineage;
const titles = (rows: readonly { title: string | null }[]) => rows.map((row) => row.title);

test('both reads must be declared, and nobody reads anonymously', async () => {
  const id = mission('x', 'Lead');
  const card = task('x', 'Card');
  for (const missing of READS) {
    const plugin = await pluginWith(READS.filter((permission) => permission !== missing));
    await assert.rejects(as(ada, () => plugin.missions.lineage(id)), PluginPermissionError, `missions.lineage without ${missing}`);
    await assert.rejects(as(ada, () => plugin.kanban.lineage(card)), PluginPermissionError, `kanban.lineage without ${missing}`);
  }
  await assert.rejects(anonymous(() => reader.missions.lineage(id)), (err) => err instanceof PluginMissionError && err.code === 'forbidden');
  await assert.rejects(anonymous(() => reader.kanban.lineage(card)), (err) => err instanceof PluginTaskError && err.code === 'forbidden');
  await assert.rejects(ofMission(''), (err) => err instanceof PluginMissionError && err.code === 'invalid');
});

test('a mission: its parent, its child missions, its tasks with their follow-ups, its series', async () => {
  const lead = mission('x', 'Lead');
  const pilot = mission('x', 'Pilot', { parent: lead });
  const child = mission('z', 'Child', { parent: pilot });
  const code = task('x', 'Code', { creatorMissionId: pilot, type: 'code' });
  const run = mission('x', 'Run', { parent: pilot, task: code });
  db.prepare('UPDATE tasks SET mission_id = ? WHERE id = ?').run(run, code);
  const review = task('x', 'Review', { parentTaskId: code, type: 'review', deps: [code] });
  // A hand-made follow-up, tied by its dependency alone.
  const merge = task('x', 'Merge', { type: 'merge', deps: [review] });

  const lineage = await ofMission(pilot);
  assert.deepEqual([lineage.mission.title, lineage.mission.project, lineage.mission.agent], ['Pilot', 'x', 'x-coder']);
  assert.equal(lineage.parent?.id, lead);
  assert.deepEqual(titles(lineage.children.items), ['Child', 'Run']);
  assert.deepEqual([lineage.children.items[0]!.id, lineage.children.items[0]!.project], [child, 'z'], 'another project in reach');
  assert.equal(lineage.children.items[1]!.taskId, code);
  assert.deepEqual(titles(lineage.tasks.items), ['Code', 'Review', 'Merge']);
  assert.deepEqual(lineage.tasks.items.map((t) => t.followsTaskId), [null, code, review]);
  assert.equal(lineage.tasks.items[0]!.missionId, run);
  assert.deepEqual([lineage.series?.id, lineage.series?.pilot?.id], [pilot, pilot]);
  assert.ok(titles(lineage.series!.tasks.items).includes('Code'));
  assert.ok(!JSON.stringify(lineage).includes('BRIEF'), 'the brief is not a progress fact');
  assert.ok(!JSON.stringify(lineage).includes('asked'), 'nor is who asked');
  assert.equal((await ofMission(run)).series?.id, pilot, 'the series of the task it runs');
  assert.equal((await ofMission(lead)).parent, null);

  const fromMerge = await ofTask(merge);
  assert.deepEqual(titles(fromMerge.chain.items), ['Code', 'Review', 'Merge']);
  const fromCode = await ofTask(code);
  assert.equal(fromCode.creator?.id, pilot);
  assert.equal(fromCode.series?.id, pilot);
});

test('a project out of reach ends the lineage: no title, no id, no hint', async () => {
  const hiddenLead = mission('y', 'SECRET lead');
  const pilot = mission('x', 'Pilot', { parent: hiddenLead });
  const hiddenChild = mission('y', 'SECRET child', { parent: pilot, pilot: true });
  const behind = mission('x', 'Behind', { parent: hiddenChild });
  const code = task('x', 'Code', { creatorMissionId: pilot });
  const hiddenTask = task('y', 'SECRET task', { creatorMissionId: pilot });
  // Behind the hidden task, and not created by the mission itself.
  const beyond = task('x', 'Beyond', { parentTaskId: hiddenTask, type: 'review' });
  db.prepare('UPDATE tasks SET creator_mission_id = NULL WHERE id = ?').run(beyond);
  const waiting = task('x', 'Waiting', { creatorMissionId: pilot, deps: [hiddenTask, code] });
  const alone = task('x', 'Alone', { creatorMissionId: pilot, deps: [hiddenTask] });

  const lineage = await ofMission(pilot, { limit: 3 });
  assert.equal(lineage.parent, null);
  assert.deepEqual(lineage.children, { items: [], next: null });
  assert.deepEqual(titles(lineage.tasks.items), ['Code', 'Waiting', 'Alone']);
  assert.equal(lineage.tasks.next, null, 'a full page does not betray the row left out');
  assert.deepEqual(lineage.mission.waitsFor.map((w) => w.id).sort(), [code, waiting, alone].sort());
  assert.deepEqual(lineage.tasks.items.map((t) => t.waitsFor.map((w) => w.id)), [[], [code], []]);
  const text = JSON.stringify(lineage);
  for (const secret of ['SECRET', hiddenLead, hiddenChild, hiddenTask, behind, beyond]) assert.ok(!text.includes(secret));

  assert.equal(await ofMission(hiddenChild), undefined);
  assert.equal(await ofTask(hiddenTask), undefined);
  assert.equal(await ofMission(randomUUID()), undefined, 'the answer of a mission that does not exist');
  const orphan = await ofTask(beyond);
  assert.deepEqual([orphan.task.followsTaskId, titles(orphan.chain.items)], [null, ['Beyond']]);
});

test('another account sees the shared board of its projects, never the missions nor the series behind it', async () => {
  const pilot = mission('x', 'PRIVATE conversation');
  const shared = task('x', 'Shared card', { creatorMissionId: pilot });
  assert.equal(await as(bob, () => reader.missions.lineage(pilot)), undefined);
  const lineage = await as(bob, () => reader.kanban.lineage(shared)) as PluginTaskLineage;
  assert.equal(lineage.task.title, 'Shared card');
  assert.deepEqual([lineage.creator, lineage.series], [null, null]);
  assert.ok(!JSON.stringify(lineage).includes(pilot));
});

test('a job reads its own missions, its own tasks and the projects the operator granted', async () => {
  const own = `plugin:${PLUGIN}`;
  const pilot = mission('x', 'Job', { owner: own });
  const granted = task('z', 'Granted', { creatorMissionId: pilot });
  const refused = task('x', 'Refused', { creatorMissionId: pilot });
  const mine = task('x', 'Mine', { creatorMissionId: pilot, ownerUserId: own });
  setConfig(TimonConfigSchema.parse({ pluginPolicy: { kanban: { projects: { [PLUGIN]: ['z'] } } } }));
  try {
    const plugin = await pluginWith([...READS, 'kanban:read:project']);
    const lineage = await plugin.missions.lineage(pilot) as PluginMissionLineage;
    assert.deepEqual(titles(lineage.tasks.items), ['Granted', 'Mine']);
    assert.equal((await plugin.kanban.lineage(granted) as PluginTaskLineage).creator?.id, pilot);
    assert.equal(await plugin.kanban.lineage(refused), undefined);
    const undeclared = await reader.missions.lineage(pilot) as PluginMissionLineage;
    assert.deepEqual(undeclared.tasks.items.map((t) => t.id), [mine], 'the grant without the manifest permission');
    assert.equal(await plugin.missions.lineage(mission('x', 'Of Ada')), undefined);
  } finally { resetConfig(); }
});

test('what a task waits for: a dependency, the rest of its chain, a person, a date', async () => {
  const pilot = mission('x', 'Pilot');
  const code = task('x', 'Code', { creatorMissionId: pilot, type: 'code' });
  const review = task('x', 'Review', { creatorMissionId: pilot, parentTaskId: code, type: 'review', deps: [code] });
  const until = Date.now() + 3_600_000;
  const next = task('x', 'Next', { creatorMissionId: pilot, deps: [code], scheduledAt: until });
  const waits = async (id: string) => (await ofTask(id)).task.waitsFor.map((w) => [w.kind, w.id, w.until]);
  assert.deepEqual(await waits(review), [['task', code, null]]);
  dbApi.updateTaskStatus(code, 'DONE', { doneComment: 'Delivered' });
  assert.deepEqual(await waits(review), [], 'the next step of a chain follows its dependency alone');
  assert.deepEqual(await waits(next), [['task', code, null], ['schedule', null, until]], 'the chain of its dependency goes on');
  dbApi.updateTaskStatus(review, 'DONE', { doneComment: 'verdict: pass' });
  assert.deepEqual(await waits(next), [['schedule', null, until]]);
  dbApi.createPublicationApproval({ id: randomUUID(), taskId: next, stepId: 'publish' });
  assert.deepEqual(await waits(next), [['person', null, null], ['schedule', null, until]]);

  dbApi.updateTaskStatus(next, 'BLOCKED', { blockedReason: 'No key' });
  const { task: blocked } = await ofTask(next);
  assert.deepEqual([blocked.status, blocked.outcome, blocked.blockedReason, blocked.waitsFor], ['BLOCKED', 'blocked', 'No key', []]);
});

/** A mission its pilot delegated, in its first turn. */
function delegated(pilot: string): string {
  const id = mission('x', 'Delegated', { parent: pilot, pilot: true });
  dbApi.openMissionTurn(id);
  const origin = { kind: 'agent' as const, from: 'x-lead', mission_id: pilot };
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Go' }, origin });
  recordTurnInput(id, origin);
  return id;
}
function endTurn(id: string, text?: string): void {
  if (text) dbApi.insertEvent(id, 'assistant', { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });
  dbApi.insertEvent(id, 'result', { type: 'result', subtype: 'success' });
  handleMissionTurnComplete(id);
}
const outcomeOf = async (id: string) => {
  const { mission: m } = await ofMission(id);
  return [m.working, m.outcome, m.blockedReason];
};

test('the declared outcome outlives the return, its words need the transcript permission', async () => {
  const id = delegated(mission('x', 'Pilot'));
  assert.deepEqual(await outcomeOf(id), [true, null, null]);
  declareOutcome(id, { outcome: 'needs_decision', summary: 'SECRET choice' });
  endTurn(id, 'Long text.');
  assert.equal(dbApi.getMission(id)?.outcome, null, 'the pilot was told');
  assert.deepEqual(await outcomeOf(id), [false, 'needs_decision', null]);
  const listener = await pluginWith([...READS, 'missions:transcript']);
  const seen = await as(ada, () => listener.missions.lineage(id)) as PluginMissionLineage;
  assert.equal(seen.mission.blockedReason, 'SECRET choice');

  dbApi.openMissionTurn(id);
  const origin = { kind: 'agent' as const, from: 'x-lead', mission_id: null };
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Take the first' }, origin });
  recordTurnInput(id, origin);
  assert.deepEqual(await outcomeOf(id), [true, null, null], 'a new instruction reopens the job');
  endTurn(id, 'Done with it.');
  assert.deepEqual(await outcomeOf(id), [false, null, null], 'a plain return declares nothing');
});

test('a declared outcome and a job gone quiet are announced, with their origin, where the account may look', async () => {
  const plugin = await pluginWith([...READS, 'events:subscribe']);
  const seen: PluginMissionEvent[] = [];
  const undeclared = await pluginWith(['kanban:read', 'events:subscribe']);
  for (const kind of ['mission_outcome', 'mission_quiet'] as const) {
    plugin.events.on(kind, (ev) => { seen.push(ev); });
    assert.throws(() => undeclared.events.on(kind, () => undefined), PluginPermissionError);
  }
  const pilot = mission('x', 'Pilot');
  const told = delegated(pilot);
  declareOutcome(told, { outcome: 'blocked', summary: 'SECRET reason' });
  endTurn(told);
  const quiet = delegated(pilot);
  endTurn(quiet);
  // Ada's, in a project she left.
  const hidden = delegated(pilot);
  db.prepare("UPDATE missions SET agent_name = 'y-coder' WHERE id = ?").run(hidden);
  declareOutcome(hidden, { outcome: 'done', summary: 'SECRET' });
  endTurn(hidden);
  reconcileMissionReturns();
  await new Promise((done) => { setTimeout(done, 40); });
  assert.deepEqual(seen.map(({ ...ev }) => ('at' in ev ? { ...ev, at: typeof ev.at } : ev)), [
    { kind: 'mission_outcome', missionId: told, agent: 'x-coder', outcome: 'blocked', at: 'number', origin: { kind: 'agent', id: told } },
    { kind: 'mission_quiet', missionId: quiet, agent: 'x-coder', at: 'number', origin: { kind: 'system', id: null } },
  ]);
  assert.equal((await ofMission(quiet)).mission.outcome, 'no_conclusion');
  assert.ok(!JSON.stringify(seen).includes('SECRET'));
});

test('the end of a job reaches its owner alone, where they may look, with both reads declared', async () => {
  const plugin = await pluginWith([...READS, 'events:subscribe']);
  const seen: PluginMissionEvent[] = [];
  plugin.events.on('job_settled', (ev) => { seen.push(ev); });
  for (const missing of READS) {
    const undeclared = await pluginWith([...READS, 'events:subscribe'].filter((permission) => permission !== missing));
    assert.throws(() => undeclared.events.on('job_settled', () => undefined), PluginPermissionError, missing);
  }
  const pilot = mission('x', 'Pilot');
  const settled = (missionId: string, jobId: string, kind: 'task' | 'mission' = 'task') => bus.publish({
    kind: 'job_settled', missionId, job: { kind, id: jobId }, agent: 'x-coder', title: 'Export', outcome: 'done',
    merged: true, summary: 'It exports.', at: 1,
  });
  const job = task('x', 'Export', { creatorMissionId: pilot });
  settled(pilot, job);
  settled(pilot, mission('x', 'Delegated', { parent: pilot }), 'mission');
  // Work of hers in a project she left, started from a mission she still reads, then the reverse.
  settled(pilot, task('y', 'Left behind', { creatorMissionId: pilot }));
  settled(mission('y', 'Pilot of Y'), job);
  const stranger = createTestAccount(dbApi, { email: 'lineage-eve@test.local', name: 'eve', passwordHash: 'unused' });
  settled(mission('x', 'Of an account without the plugin', { owner: stranger.id }), job);
  await new Promise((done) => { setTimeout(done, 40); });
  assert.deepEqual(seen.map((ev) => ev.kind === 'job_settled' && ev.job.kind), ['task', 'mission']);
  assert.deepEqual(seen[0], {
    kind: 'job_settled', missionId: pilot, job: { kind: 'task', id: job }, agent: 'x-coder', title: 'Export', outcome: 'done',
    merged: true, summary: 'It exports.', at: 1, origin: { kind: 'system', id: null },
  });
});

test('a long series is read page by page, with as many queries as a short one', async () => {
  const pilot = mission('x', 'Pilot');
  const added: string[] = [];
  const grow = (count: number) => {
    for (let n = 0; n < count; n += 1) added.push(task('x', `Task ${added.length}`, { creatorMissionId: pilot, deps: added.slice(-2) }));
  };
  const statement = Object.getPrototypeOf(db.prepare('SELECT 1')) as Record<'all' | 'get', (...args: unknown[]) => unknown>;
  const queriesOf = async (read: () => Promise<unknown>): Promise<number> => {
    const original = { all: statement.all, get: statement.get };
    let count = 0;
    for (const method of ['all', 'get'] as const) {
      statement[method] = function counted(...args) { count += 1; return original[method].apply(this, args); };
    }
    try { await read(); } finally { Object.assign(statement, original); }
    return count;
  };
  grow(3);
  const short = await queriesOf(() => ofMission(pilot, { limit: 100 }));
  grow(117);
  assert.equal(await queriesOf(() => ofMission(pilot, { limit: 100 })), short);

  const seen: string[] = [];
  let next: string | undefined;
  do {
    const { tasks, series } = await ofMission(pilot, { limit: 50, after: { tasks: next } });
    assert.ok(tasks.items.length <= 50);
    assert.equal(series?.tasks.items.length, 50, 'the other lists start again');
    seen.push(...tasks.items.map((t) => t.id));
    next = tasks.next ?? undefined;
  } while (next);
  assert.deepEqual(seen, added);
  assert.equal((await ofMission(pilot, { limit: 5_000 })).tasks.items.length, 100, 'the cap');
  for (const opts of [{ limit: 0 }, { limit: Number.NaN }, { after: { tasks: "1' OR 1=1" } }]) {
    await assert.rejects(ofMission(pilot, opts), (err) => err instanceof PluginMissionError && err.code === 'invalid');
  }
  await assert.rejects(ofTask(added[0]!, { after: { chain: 'x' } }), (err) => err instanceof PluginTaskError && err.code === 'invalid');
});

test('the walk of a lineage uses its indexes', () => {
  const plan = (sql: string) => (db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as { detail: string }[]).map((row) => row.detail).join('\n');
  assert.match(plan("SELECT id FROM tasks WHERE creator_mission_id = 'a'"), /idx_tasks_creator/);
  assert.match(plan("SELECT id FROM tasks WHERE parent_task_id = 'a'"), /idx_tasks_parent/);
  assert.match(plan(`SELECT t.id FROM tasks t WHERE CASE WHEN json_valid(t.deps) THEN json_extract(t.deps, '$[0]') END = 'a'
    AND t.parent_task_id IS NULL AND t.verification_root_id IS NULL AND t.type IN ('review', 'merge', 'doc')`), /idx_tasks_followed_dep/);
});
