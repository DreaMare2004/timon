/**
 * An agent shared by several projects (`project: null`) runs a Kanban task in a
 * worktree whose path names no project: the task does. Its recall, what its
 * mission teaches and the removal of a rule it was told must all follow that
 * project (#636), and an agent attached to a project must keep its own.
 *
 * `npm test -- src/memory-shared-agent.test.ts`
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

await import('../tests/helpers/claude-provider.js');

const { resetActiveModules, setPackagedStates } = await import('./kernel/module-state.js');
const { collectMemoryInjection, loadConfig, upsertAgent } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { captureMission } = await import('./memory-capture.js');
const { addMemoryRule } = await import('./memory-rule-add.js');
const { agentsReachedByRule } = await import('./memory-session-fence.js');
const { TIMON_HOME } = await import('./paths.js');
const { buildInjections } = await import('./prompt-injections.js');

setPackagedStates(new Map([['@timon/memory', { active: true, reason: null, options: {} }]]));
after(() => resetActiveModules());

const SHARED = 'memory-shared';
const OWNED = 'memory-owned';
const WORKTREE = join(TIMON_HOME, 'worktrees', 'memory-task-p');

upsertAgent({ name: SHARED, system_prompt: '# shared\n', config: { skills: [], role: 'coder' } });
upsertAgent({ name: OWNED, system_prompt: '# owned\n', config: { skills: [], role: 'coder', project: 'memory-q' } });
for (const p of ['p', 'q']) {
  addMemoryRule({ scope: 'project', project: `memory-${p}`, tier: 'core', kind: 'pitfall', text: `core rule of ${p}` });
  addMemoryRule({ scope: 'project', project: `memory-${p}`, tier: 'normal', kind: 'pitfall', text: `normal rule of ${p}` });
}
dbApi.createTask('memory-task-p', 'work on P', SHARED, { type: 'code', project: 'memory-p' });
dbApi.createTask('memory-task-none', 'work on nothing', SHARED, { type: 'code' });

/** A mission as the dispatcher leaves it: the task in its source meta, then on its row once `linked`. */
function mission(agent: string, opts: { channel?: string; taskId?: string; linked?: boolean; cwd?: string } = {}): string {
  const id = randomUUID();
  dbApi.createMission(id, agent, 'work', { channel: opts.channel ?? 'dispatcher', meta: opts.taskId ? { task_id: opts.taskId } : {} });
  if (opts.taskId && opts.linked) dbApi.setMissionLineage(id, { taskId: opts.taskId });
  if (opts.cwd) dbApi.setMissionCwdOverride(id, opts.cwd);
  return id;
}

test('the recall of a shared agent in a worktree holds the rules of its task\'s project', () => {
  const recalled = (agent: string, taskProject?: string | null) => {
    const inj = collectMemoryInjection(agent, { ...loadConfig(agent), cwd: WORKTREE }, '', taskProject);
    return { slug: inj.slug, rules: inj.rules.map((r) => r.text).sort() };
  };
  const ofP = { slug: 'memory-p', rules: ['core rule of p', 'normal rule of p'] };
  const ofQ = { slug: 'memory-q', rules: ['core rule of q', 'normal rule of q'] };
  assert.deepEqual(recalled(SHARED, 'memory-p'), ofP);
  assert.deepEqual(recalled(SHARED, null), { slug: null, rules: [] }, 'no task project, no project rule');
  assert.deepEqual(recalled(SHARED), { slug: null, rules: [] });
  assert.deepEqual(recalled(OWNED), ofQ);
  assert.deepEqual(recalled(OWNED, 'memory-p'), ofQ, 'an agent attached to a project keeps it');
});

test('the prompt of a mission carries its task\'s project rules, from its first turn on', () => {
  const cases: Array<[string, string, boolean]> = [
    ['a task not linked yet', mission(SHARED, { taskId: 'memory-task-p' }), true],
    ['a linked task', mission(SHARED, { taskId: 'memory-task-p', linked: true }), true],
    ['a task without a project', mission(SHARED, { taskId: 'memory-task-none', linked: true }), false],
    ['a chat', mission(SHARED, { channel: 'web' }), false],
    ['another source naming the task', mission(SHARED, { channel: 'web', taskId: 'memory-task-p' }), false],
  ];
  for (const [label, id, expected] of cases) {
    const shown = JSON.stringify(buildInjections(SHARED, '', dbApi.getMission(id)!).blocks);
    assert.equal(shown.includes('core rule of p'), expected, label);
    assert.ok(!shown.includes('core rule of q'), label);
  }
});

test('the facts of a mission are stored under its task\'s project', async () => {
  const folder = 'memory-shared-folder';
  upsertAgent({ name: folder, system_prompt: '# folder\n', config: { skills: [], cwd: '/srv/projects/memory-folder' } });
  const cases: Array<[string, string, string, string | null]> = [
    ['a shared agent in a worktree', SHARED, mission(SHARED, { taskId: 'memory-task-p', linked: true, cwd: WORKTREE }), 'memory-p'],
    ['a shared agent in a chat', SHARED, mission(SHARED, { channel: 'web' }), null],
    ['an agent attached to a project', OWNED, mission(OWNED, { taskId: 'memory-task-p', linked: true, cwd: WORKTREE }), 'memory-q'],
    ['a shared agent whose folder is another project', folder,
      mission(folder, { taskId: 'memory-task-p', linked: true, cwd: WORKTREE }), 'memory-p'],
    ['the same agent in a chat', folder, mission(folder, { channel: 'web' }), 'memory-folder'],
    ['the same agent in a chat run elsewhere', folder, mission(folder, { channel: 'web', cwd: WORKTREE }), 'memory-folder'],
  ];
  for (const [label, agent, id, expected] of cases) {
    for (const text of ['do it', 'and that', 'thanks']) {
      dbApi.insertEvent(id, 'user', { type: 'user', message: { role: 'user', content: text } });
    }
    await captureMission(id, async () => JSON.stringify([{ kind: 'pitfall', text: `learned by ${id}` }]));
    const stored = dbApi.listRawLearnings(null).filter((l) => l.mission_id === id);
    assert.deepEqual(stored.map((l) => [l.agent, l.project]), [[agent, expected]], label);
  }
});

test('removing a project rule reaches the shared agents that ran a task of the project', () => {
  const idle = 'memory-shared-idle';
  upsertAgent({ name: idle, system_prompt: '# idle\n', config: { skills: [], role: 'coder' } });
  mission(SHARED, { taskId: 'memory-task-p', linked: true });
  mission(OWNED, { taskId: 'memory-task-p', linked: true });
  const project = (slug: string) => agentsReachedByRule({ scope: 'project', project: slug, agent: null, role: null });
  assert.ok(project('memory-p').includes(SHARED));
  assert.ok(!project('memory-p').includes(idle), 'never worked on it');
  assert.ok(!project('memory-p').includes(OWNED), 'was told the rules of its own project');
  assert.deepEqual(project('memory-q'), [OWNED]);
  const role = (name: string) => agentsReachedByRule({ scope: 'role', project: 'memory-p', agent: null, role: name });
  assert.ok(role('coder').includes(SHARED));
  assert.ok(!role('reviewer').includes(SHARED));
});

test('a shared agent running a task gets the project\'s rules, without those limited to attended missions', () => {
  const agent = 'memory-shared-unattended';
  const project = 'memory-r';
  upsertAgent({ name: agent, system_prompt: '# unattended\n', config: { skills: [], role: 'coder' } });
  dbApi.createTask('memory-task-r', 'work on R', agent, { type: 'code', project });
  const always: string[] = [];
  const limited: string[] = [];
  for (const tier of ['core', 'normal']) {
    always.push(addMemoryRule({ scope: 'project', project, tier, text: `${tier} rule for every mission` }).text);
    limited.push(addMemoryRule({ scope: 'project', project, tier, text: `${tier} rule for attended missions`, attended_only: true }).text);
  }

  const id = mission(agent, { taskId: 'memory-task-r', linked: true, cwd: WORKTREE });
  const attended = dbApi.missionAttended(id);
  assert.equal(attended, false);
  const recalled = (withPerson: boolean) =>
    collectMemoryInjection(agent, { ...loadConfig(agent), cwd: WORKTREE }, '', project, withPerson).rules.map((r) => r.text).sort();
  assert.deepEqual(recalled(attended), [...always].sort());
  assert.deepEqual(recalled(true), [...always, ...limited].sort(), 'a person in the mission brings the others');

  const shown = JSON.stringify(buildInjections(agent, '', { ...dbApi.getMission(id)!, attended }).blocks);
  for (const text of always) assert.ok(shown.includes(text), text);
  for (const text of limited) assert.ok(!shown.includes(text), text);

  // The fence follows the recall: removing a rule the agent never saw keeps its conversation.
  const reached = (attended_only: number) => agentsReachedByRule({ scope: 'project', project, agent: null, role: null, attended_only });
  assert.deepEqual(reached(0), [agent]);
  assert.deepEqual(reached(1), []);
  mission(agent, { channel: 'web' });
  assert.deepEqual(reached(1), [agent], 'a person talked to it');
});
