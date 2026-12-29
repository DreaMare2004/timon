/**
 * A routine set on a project opens its tasks in that project (#722). The tasks
 * used to carry none: an agent attached to no project then lost the project's
 * roles and their MCP servers, and the dry run announced a project the real
 * run did not have. The checks made before a task opens (the owner's access,
 * the strict verdict) read the same project as the task.
 */
import './test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createTestAccount, grantTestPermissions } from '../tests/helpers/accounts.js';

await import('../tests/helpers/paid-license.js');
await import('../tests/helpers/claude-provider.js');
const { db, dbApi, setTaskProjectResolver } = await import('./db.js');
const { agentDir } = await import('./paths.js');
const { writeRoles } = await import('./projects.js');
const {
  assertRoutineOwnerMayRun, createRoutine, openRoutineTask, routineStrictRefusal, tickRoutines,
} = await import('./routines.js');
const { resolveRoleSpec, taskMcpServers } = await import('./dispatcher.js');
const { runTriggerTest } = await import('./triggers/test-run.js');
const { getTriggerRow, listDeliveries, parseTrigger } = await import('./triggers/store.js');
const { registerProjectMembershipSource } = await import('./users/project-access.js');

const folder = () => mkdtempSync(join(tmpdir(), 'timon-routine-project-'));
const alphaCwd = folder();
dbApi.upsertProject('alpha', { cwd: alphaCwd });
dbApi.upsertProject('beta', { cwd: folder() });

function agent(name: string, config: Record<string, unknown>): void {
  mkdirSync(agentDir(name), { recursive: true });
  writeFileSync(join(agentDir(name), 'config.json'), JSON.stringify(config));
  writeFileSync(join(agentDir(name), 'system-prompt.md'), 'Test agent.');
}
agent('assistant', { cwd: process.env.TIMON_HOME });
agent('alpha.ops', { cwd: alphaCwd, project: 'alpha', role: 'ops' });
writeRoles('alpha', { chore: { agent: 'alpha.ops', mcp_servers: ['mail'] } });
setTaskProjectResolver((project, name) => project || (name.startsWith('alpha.') ? 'alpha' : null));

const routineOf = (agentName: string, project: string | null, extra: Record<string, unknown> = {}) => createRoutine({
  name: `r-${randomUUID().slice(0, 8)}`, agent_name: agentName, prompt: 'Report.', cron_expr: '0 9 * * *', project, ...extra,
});

async function tick(routineId: string) {
  db.prepare('UPDATE triggers SET next_run_at = 1 WHERE id = ?').run(routineId);
  await tickRoutines();
  return dbApi.listTasksByRoutine(routineId);
}

function testRun(routineId: string, execute: boolean) {
  const done = runTriggerTest(parseTrigger(getTriggerRow(routineId)!)!, { execute }, () => null);
  assert.ok('result' in done, JSON.stringify(done));
  const outcome = done.result.status === 'ignored' ? undefined : done.result.outcomes[0];
  assert.ok(outcome?.ok, JSON.stringify(done.result));
  return outcome;
}

for (const project of ['alpha', null]) {
  test(`a routine on ${project ?? 'no project'} opens its task there: directly, at a tick and at a real test run`, async () => {
    const routine = routineOf('assistant', project);

    const direct = randomUUID();
    openRoutineTask(direct, routine);
    assert.equal(dbApi.getTask(direct)?.project, project);
    dbApi.deleteTask(direct);

    const ticked = await tick(routine.id);
    assert.equal(ticked.length, 1);
    assert.equal(ticked[0]!.project, project);

    const preview = testRun(routine.id, false).preview as { project?: string | null };
    const executed = dbApi.getTask(String(testRun(routine.id, true).id));
    assert.equal(executed?.project, project);
    assert.equal(preview.project, executed?.project, 'the dry run announces the project of the real run');
  });
}

test('an agent of no project gets the MCP servers of the role on the routine\'s project', async () => {
  const [task] = await tick(routineOf('assistant', 'alpha').id);
  assert.deepEqual(taskMcpServers(resolveRoleSpec(task!).roleMcpServers, task!), ['mail']);
});

test('the strict verdict reads the routine\'s project, else its agent\'s', async () => {
  assert.equal(routineStrictRefusal({ agent_name: 'alpha.ops' }), null);
  assert.equal(routineStrictRefusal({ agent_name: 'alpha.ops', project: null }), null);
  assert.equal(routineStrictRefusal({ agent_name: 'alpha.ops', project: 'alpha' }), null);
  assert.match(routineStrictRefusal({ agent_name: 'alpha.ops', project: 'beta' }) ?? '', /does not belong to project "beta"/);

  // The tick asks the same: a failed delivery, not a task blocked at every occurrence.
  const routine = routineOf('alpha.ops', 'beta', { strict_agent: true });
  assert.equal((await tick(routine.id)).length, 0);
  assert.match(String(listDeliveries(routine.id)[0]?.reason), /does not belong to project "beta"/);
});

test('an owner removed from the routine\'s project no longer has it run, whatever its agent\'s project', async () => {
  const bob = createTestAccount(dbApi, { email: 'routine-project-bob@example.com', name: 'Bob', passwordHash: 'x' });
  grantTestPermissions(dbApi, bob.id, ['kanban:write']);
  let member = ['alpha', 'beta'];
  const source = registerProjectMembershipSource('acme-team', () => member.map((project) => ({ project, role: 'contributor' as const })));
  try {
    const routine = routineOf('assistant', 'beta', { ownerUserId: bob.id });
    assert.doesNotThrow(() => assertRoutineOwnerMayRun(bob.id, 'assistant', 'beta'));
    assert.equal((await tick(routine.id)).length, 1, 'a member\'s routine runs');

    member = ['alpha'];
    source.invalidate(bob.id);
    const refused = /may no longer launch work/;
    assert.throws(() => assertRoutineOwnerMayRun(bob.id, 'assistant', 'beta'), refused, 'an agent of no project');
    assert.throws(() => assertRoutineOwnerMayRun(bob.id, 'alpha.ops', 'beta'), refused, 'an agent of a project he works on');
    assert.throws(() => assertRoutineOwnerMayRun(bob.id, undefined, 'beta'), refused);
    assert.doesNotThrow(() => assertRoutineOwnerMayRun(bob.id, 'alpha.ops'));
    assert.doesNotThrow(() => assertRoutineOwnerMayRun(bob.id, 'assistant', null));

    assert.equal((await tick(routine.id)).length, 1, 'the next occurrence opens nothing');
    assert.match(String(listDeliveries(routine.id)[0]?.reason), refused);
  } finally {
    source.release();
  }
});
