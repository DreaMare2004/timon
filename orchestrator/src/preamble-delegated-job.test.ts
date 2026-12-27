/**
 * The preamble tells a delegated mission how to report the outcome of its job
 * (`mission_report`), from its first turn, and says nothing of it to any other.
 *
 * `npm test -- src/preamble-delegated-job.test.ts`
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import type { PromptLaunch } from './agent.js';

const { launches, LIVE } = await import('../tests/helpers/fake-cli.js');
const { buildPromptSegments, killAgent, loadConfig, spawnAgent, upsertAgent } = await import('./agent.js');
const { getBackend } = await import('./backends/index.js');
const { registerDialect, registerProfile } = await import('./backends/registry.js');
const { dbApi } = await import('./db.js');
const { isDelegatedJob } = await import('./mission-return.js');
const { buildInjections } = await import('./prompt-injections.js');

const AGENT = 'dj.worker';
const PILOT = 'dj.main';
upsertAgent({ name: AGENT, system_prompt: 'Test agent.',
  config: { cwd: process.env.TIMON_HOME, role: 'coder', backend: LIVE, skills: [], mcp_servers: [], memory_scope: 'NONE' } });

const OWNER = 'preamble-delegated-job-test';
registerDialect(OWNER, 'dj-no-tools', {
  defaultCmd: 'echo', persistentProcess: false, finishMissionOnExit: false, sessionResumable: true, sessionStore: 'global',
  permissionModel: 'none', rateLimitReporting: 'none', hostedConnectors: false,
  capabilities: { worktree: false, timonMcp: false, attachments: false },
  async buildSpawn(_opts, profile) { return { cmd: profile.cmd, args: [], initialStdin: null }; },
  writeUserInput() { /* one-shot */ },
  parseLine() { return []; },
  extractSessionId() { return null; },
});
registerProfile(OWNER, { id: 'dj-no-tools', dialect: 'dj-no-tools', label: 'No tools', custom: true, defaultModel: null, models: [] });

const promptFor = (launch: PromptLaunch, backend = LIVE) =>
  buildPromptSegments(AGENT, loadConfig(AGENT), getBackend(backend), '', [], {}, launch).map((s) => s.text).join('');

test('only a delegated mission that has the tool is told about it, once', () => {
  for (const preamble of ['full', 'minimal'] as const) {
    const told = promptFor({ preamble, delegated: true });
    assert.equal(told.split('`mission_report`').length, 2, preamble);
    assert.match(told, /once \(`done`, `blocked` or `needs_decision`\)/);
    const added = told.length - promptFor({ preamble }).length;
    assert.ok(added > 0 && added < 400, `${added} characters`);
    assert.doesNotMatch(promptFor({ preamble }), /mission_report/);
    assert.doesNotMatch(promptFor({ preamble, delegated: true, readOnly: true }), /mission_report/);
    assert.doesNotMatch(promptFor({ preamble, delegated: true }, 'dj-no-tools'), /mission_report/);
  }
  assert.doesNotMatch(promptFor({ preamble: 'none', delegated: true }), /mission_report/);
});

test('the first turn already carries it, before the launcher has filled the lineage', async () => {
  const parent = randomUUID();
  dbApi.createMission(parent, PILOT, 'Delegate.', { channel: 'chat' });
  const started: string[] = [];
  const promptOf = async (source: Parameters<typeof spawnAgent>[2]) => {
    started.push(await spawnAgent(AGENT, 'Do the job.', source, { explicitResume: null }));
    return launches.at(-1)!.systemPrompt;
  };
  assert.match(await promptOf({ channel: 'agent', meta: { parent_mission_id: parent, parent_agent: PILOT } }), /mission_report/);
  const task = randomUUID();
  dbApi.createTask(task, 'Kanban work', AGENT);
  for (const source of [
    undefined,
    { channel: 'chat' },
    { channel: 'dispatcher', meta: { task_id: task } },
    { channel: 'agent', meta: { parent_mission_id: parent, parent_agent: PILOT, task_id: task } },
    { channel: 'agent', meta: { parent_agent: AGENT } },
    { channel: 'agent' },
  ]) assert.doesNotMatch(await promptOf(source), /mission_report/, JSON.stringify(source));
  for (const id of started) killAgent(id, { source: 'test' });
});

test('the view of the prompt shows what the mission was sent', () => {
  const id = randomUUID();
  dbApi.createMission(id, AGENT, 'Do the job.', { channel: 'agent', meta: { parent_agent: PILOT } });
  const mission = dbApi.getMission(id)!;
  const shown = (delegated: boolean) =>
    buildInjections(AGENT, '', { ...mission, delegated }).blocks.find((block) => block.id === 'preamble')!.content;
  assert.match(shown(isDelegatedJob(mission)), /mission_report/);
  assert.doesNotMatch(shown(false), /mission_report/);
});
