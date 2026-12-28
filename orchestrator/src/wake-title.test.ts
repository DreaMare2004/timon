import './test-home.js';
import '../tests/helpers/no-load-gate.js';
/**
 * A wake nested under a mission is named after it, as a delegated mission is:
 * at once when the parent has a title, once the parent gets one otherwise.
 *
 * `npm test -- src/wake-title.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { randomUUID } from 'node:crypto';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { getHost } = await import('./host/index.js');
await import('../tests/helpers/claude-provider.js');

const { upsertAgent } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { startMissionTitles } = await import('./mission-titles.js');
const { startWake } = await import('./wake.js');

const ASKER = 'title.asker';

function agent(name: string, role?: string): string {
  upsertAgent({
    name,
    system_prompt: 'Test agent.',
    config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE', role },
  });
  return name;
}
agent(ASKER);

/** Runs `body` with the wake loop on and no real CLI; `onSpawn` sees each mission as its process starts. */
async function withWakeLoop(body: () => Promise<void>, onSpawn: (missionId: string) => void = () => {}): Promise<void> {
  const host = getHost();
  const original = host.spawn;
  const children: ChildProcessWithoutNullStreams[] = [];
  host.spawn = ((_cmd, _args, options) => {
    const child = new EventEmitter() as ChildProcessWithoutNullStreams;
    child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
    child.pid = 4242;
    child.kill = () => { child.emit('exit', 0); child.emit('close', 0); return true; };
    children.push(child);
    onSpawn(String(options?.env?.TIMON_MISSION_ID));
    return child;
  }) as typeof host.spawn;
  const stop = startWake();
  try {
    await body();
  } finally {
    stop();
    for (const child of children) child.kill();
    host.spawn = original;
  }
}

function askingMission(title: string | null, channel = 'web'): string {
  const id = randomUUID();
  dbApi.createMission(id, ASKER, 'brief', { channel });
  if (title) dbApi.setMissionTitle(id, title);
  return id;
}

/** Sends a request from `from` and returns the wake mission that answers it. */
async function wakeAnswering(from: string, to: string) {
  const request = dbApi.enqueueMessage({
    id: randomUUID(), fromMission: from, fromAgent: ASKER, toAgent: to, kind: 'request', payload: 'Which branch is the base?',
  });
  // Picked right after the wake is placed under its parent and named.
  const deadline = Date.now() + 8000;
  while (dbApi.getMessage(request.id)?.status !== 'picked') {
    if (Date.now() > deadline) throw new Error('Timed out waiting for the request to be picked');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  const [wake, ...others] = dbApi.listMissions(50, [to]);
  assert.equal(others.length, 0, 'one wake only');
  assert.equal(wake?.source_channel, 'wake');
  return wake;
}

const titleOf = (id: string) => [dbApi.getMission(id)?.title ?? null, dbApi.getMission(id)?.title_source ?? null];

test('a wake under a titled mission is named after it, for placement only', { timeout: 20000 }, async () => {
  const to = agent('title.titled', 'coder');
  await withWakeLoop(async () => {
    const parent = askingMission('Release plan');
    const wake = await wakeAnswering(parent, to);
    assert.equal(wake.parent_mission_id, parent);
    assert.equal(wake.parent_agent, null, 'no delegation return');
    assert.deepEqual(titleOf(wake.id), ['Release plan – coder – #1', 'preset']);
  });
});

test('a wake under an untitled mission is named once that mission gets its title', { timeout: 20000 }, async () => {
  const to = agent('title.later', 'coder');
  const titles = startMissionTitles({ resolveLlm: () => 'off' });
  try {
    await withWakeLoop(async () => {
      const parent = askingMission(null);
      const wake = await wakeAnswering(parent, to);
      assert.equal(wake.parent_mission_id, parent);
      assert.deepEqual(titleOf(wake.id), [null, null]);
      dbApi.setMissionTitleIfUnclaimed(parent, 'Release plan', 'generated');
      await titles.idle();
      assert.deepEqual(titleOf(wake.id), ['Release plan – coder – #1', 'preset']);
    });
  } finally {
    titles.stop();
  }
});

test('a wake with no parent stays unnamed', { timeout: 20000 }, async () => {
  const to = agent('title.orphan', 'coder');
  await withWakeLoop(async () => {
    // The daemon's own mission is no conversation: nothing is nested under it.
    const wake = await wakeAnswering(askingMission('Daemon', 'system'), to);
    assert.equal(wake.parent_mission_id, null);
    assert.deepEqual(titleOf(wake.id), [null, null]);
  });
});

test('a wake renamed while it starts keeps that name', { timeout: 20000 }, async () => {
  const to = agent('title.renamed', 'coder');
  await withWakeLoop(async () => {
    const parent = askingMission('Release plan');
    const wake = await wakeAnswering(parent, to);
    assert.equal(wake.parent_mission_id, parent);
    assert.deepEqual(titleOf(wake.id), ['My own name', 'manual']);
  }, (missionId) => dbApi.setMissionTitle(missionId, 'My own name'));
});
