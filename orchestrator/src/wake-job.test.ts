/** A delegated batch through the wake loop, automatic chain and Jobs reader.
 * Only the agent turns and the dispatcher picking tasks are scripted. */
import './test-home.js';
import '../tests/helpers/isolated-git.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import { createTestAccount } from '../tests/helpers/accounts.js';
import { readJobs } from '../../plugins/jobs/src/jobs.js';

process.env.TIMON_WAKE_PAIR_MAX_MESSAGES = '1000';
const { emit, finishTurn, ONE_SHOT, sleep, until } = await import('../tests/helpers/fake-cli.js');
const { assertCanStart, childrenOf, fixtureRepo, mkAgent } = await import('../tests/helpers/kanban-chain.js');
const { spawnAgent, respawnWithResume, sweepZombieMissions, upsertAgent } = await import('./agent.js');
const { db, dbApi, CHAIN_DONE } = await import('./db.js');
const { declareOutcome } = await import('./mission-return.js');
const { QUIET_MS } = await import('./mission-wait.js');
const { startTaskChain } = await import('./task-chain.js');
const { startWake } = await import('./wake.js');
const { createPluginContext, daemonHost } = await import('./plugins/context.js');
const { runPluginRequest } = await import('./plugins/als.js');
const { integrationRequestIdentity } = await import('./plugins/integration-host.js');
const { readManifest } = await import('./plugins/manifest.js');

const root = new Context();
const pkg = (await import('../../plugins/jobs/package.json', { with: { type: 'json' } })).default;
const manifest = readManifest(pkg);
assert.ok(manifest.ok);
const jobs = createPluginContext(root, { manifest: manifest.manifest, version: pkg.version }, daemonHost(root));
const owner = createTestAccount(dbApi, { email: 'pilot@example.test', name: 'Pilot', passwordHash: 'unused', isSuperadmin: true });

const top = 'batch.lead';
const project = 'batch.planner';
const helper = 'batch.writer';
const { repo, headSha } = fixtureRepo();
for (const name of [top, project, helper]) {
  upsertAgent({ name, system_prompt: 'Test agent.', config: {
    cwd: repo, backend: ONE_SHOT, skills: [], mcp_servers: [], memory_scope: 'NONE',
    role: name === helper ? 'coder' : 'orchestrator',
  } });
}
for (const role of ['coder', 'reviewer', 'merger']) mkAgent('work.' + role, repo, role, 'work');

let stopWake = startWake();
const stopChain = startTaskChain();
after(async () => { stopWake(); stopChain(); await root.fiber.dispose(); });

async function checkJob(id: string, state: string, done: number, total: number) {
  const job = await runPluginRequest(integrationRequestIdentity('jobs', owner.id),
    () => readJobs(jobs, { kind: 'mission', id }));
  assert.ok(job && 'state' in job);
  assert.equal(job.state, state);
  assert.deepEqual(job.progress, { done, total });
}

async function launch(name: string, parent?: string) {
  const id = await spawnAgent(name, 'Deliver the request.', parent ? {
    channel: 'agent', meta: { parent_agent: top, parent_mission_id: parent },
  } : undefined, { explicitResume: null, ownerUserId: owner.id, parentMissionId: parent });
  emit(id, { type: 'system', payload: { subtype: 'init', session_id: randomUUID() } });
  await until(() => !!dbApi.getMission(id)?.session_id, 'a resumable conversation');
  return id;
}

function code(creatorMissionId: string, groupId: string | null, title: string) {
  const id = randomUUID();
  dbApi.createTask(id, title, 'work.coder', {
    type: 'code', pipeline: 'full', project: 'work', creatorMissionId, groupId, ownerUserId: owner.id,
  });
  dbApi.setTaskWorktree(id, repo, 'feat', 'main');
  return id;
}

async function close(id: string, blocked = false) {
  const task = dbApi.getTask(id)!;
  assertCanStart(id);
  const runner = randomUUID();
  dbApi.createMission(runner, task.agent_name, task.title, { channel: 'dispatcher' }, owner.id);
  dbApi.assignTaskMission(id, runner);
  dbApi.setMissionLineage(runner, { parentMissionId: task.creator_mission_id, parentAgent: project, taskId: id });
  if (blocked) {
    dbApi.updateTaskStatus(id, 'BLOCKED', { blockedReason: 'Missing input' });
    return;
  }
  if (task.type === 'merge') dbApi.setTaskMergedSha(id, headSha);
  dbApi.updateTaskStatus(id, 'DONE', { doneComment: task.type === 'review' ? 'verdict: pass' : task.title });
  await until(() => dbApi.getTask(id)?.chain_ran === CHAIN_DONE, 'the ' + task.type + ' chain');
}

function child(id: string, kind: 'review' | 'merge') {
  const rows = childrenOf(id, kind);
  assert.equal(rows.length, 1, 'one automatic ' + kind);
  return rows[0]!.id;
}

const inputs = (id: string) => dbApi.listEvents(id).filter(e => e.type === 'user');
const reports = (id: string) => db.prepare(
  "SELECT payload FROM agent_messages WHERE to_mission = ? AND kind = 'notification'",
).pluck().all(id) as string[];

const JOBS = [
  ...['success', 'blocked', 'decision', 'person', 'restart', 'silent', 'simple'].map((variant) => ({ variant, batch: true })),
  // Two parts with neither a batch nor a dependency: the series holds them together.
  ...['success', 'blocked', 'restart'].map((variant) => ({ variant, batch: false })),
];
for (const { variant, batch } of JOBS) {
  test(`one turn at the top of a delegated job: ${variant}${batch ? '' : ', independent parts'}`, { timeout: 30_000 }, async () => {
    const lead = await launch(top);
    const simple = variant === 'simple';
    const pilot = await launch(simple ? helper : project, lead);
    await finishTurn(lead, 'Delegated.');
    const blocked = variant === 'blocked';
    const decision = variant === 'decision';
    const state = blocked ? 'blocked' : decision ? 'waiting' : variant === 'silent' ? 'no_conclusion' : 'done';
    const noReturn = () => {
      assert.deepEqual(reports(lead), []);
      assert.equal(inputs(lead).length, 1);
    };
    if (!simple) {
      const group = batch ? randomUUID() : null;
      const first = code(pilot, group, 'First part');
      const second = code(pilot, group, 'Second part');
      // An ordinary report uses the last answer, even from an earlier turn.
      await finishTurn(pilot, variant === 'silent' ? '' : 'Work queued.');
      await checkJob(lead, 'working', 0, 2);
      await close(first);
      await checkJob(lead, 'working', 1, 3);
      const review = child(first, 'review');
      await close(review);
      await checkJob(lead, 'working', 2, 4);
      await close(child(review, 'merge'));
      await sleep(1300); // Past the wake debounce with the second chain still open.
      noReturn();
      assert.equal(inputs(pilot).length, 1);
      await checkJob(lead, 'working', 3, 4);

      if (variant === 'restart') {
        stopWake();
        sweepZombieMissions();
        assert.equal(dbApi.getMission(pilot)?.status, 'terminated');
        stopWake = startWake();
        await checkJob(lead, 'working', 3, 4);
      }
      if (variant === 'person') {
        assert.ok(await respawnWithResume(pilot, 'A private question'));
        await finishTurn(pilot, 'Private answer');
        noReturn();
        await checkJob(lead, 'working', 3, 4);
      }
      await close(second, blocked);
      if (!blocked) {
        const lastReview = child(second, 'review');
        await checkJob(lead, 'working', 4, 5);
        await close(lastReview);
        await checkJob(lead, 'working', 5, 6);
        await close(child(lastReview, 'merge'));
      }
      await until(() => dbApi.missionTurnOpen(pilot), 'the project recap');
      noReturn();
      assert.match(inputs(pilot).at(-1)!.payload, /First part/);
      await checkJob(lead, blocked ? 'blocked' : 'working', blocked ? 3 : 6, blocked ? 4 : 6);
      if (decision || blocked) {
        assert.ok(declareOutcome(pilot, { outcome: blocked ? 'blocked' : 'needs_decision', summary: 'Choose a path.' }).ok);
      }
    }
    await finishTurn(pilot, variant === 'silent' ? '' : 'Final report.');
    await until(() => dbApi.missionTurnOpen(lead), 'the single return');
    await finishTurn(lead, 'Received.');
    await sleep(1300);
    assert.equal(inputs(lead).length, 2);
    assert.equal(reports(lead).length, 1);
    const report = JSON.parse(reports(lead)[0]!);
    assert.equal(report.mission_id, pilot);
    assert.equal(report.outcome, decision ? 'needs_decision' : state === 'done' ? null : state);
    if (state === 'done') assert.equal(report.final_text, 'Final report.');
    assert.doesNotMatch(inputs(lead)[1]!.payload, /Private answer/);
    await checkJob(lead, state, simple ? 0 : blocked ? 3 : 6, simple ? 0 : blocked ? 4 : 6);
    if (decision) {
      // Once a person takes over a stuck job the pilot needs a separate
      // notice if the conversation goes quiet, without the private text.
      assert.ok(await respawnWithResume(pilot, 'I will take over.'));
      await finishTurn(pilot, 'Private answer');
      assert.equal(reports(lead).length, 1);
      stopWake();
      db.prepare('UPDATE events SET timestamp = timestamp - ? WHERE mission_id = ?').run(QUIET_MS + 1000, pilot);
      stopWake = startWake();
      await until(() => dbApi.missionTurnOpen(lead), 'notice after the quiet period');
      await finishTurn(lead, 'Noted.');
      assert.equal(reports(lead).length, 2);
      assert.match(inputs(lead).at(-1)!.payload, /Stopped without a conclusion/);
      assert.doesNotMatch(inputs(lead).at(-1)!.payload, /Private answer/);
      await checkJob(lead, 'no_conclusion', 6, 6);
    }
  });
}
