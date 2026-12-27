/**
 * A one-shot backend whose process outlives its `result` keeps its returns.
 *
 * Tester incident (Copilot, Windows): `turn_complete` leaves on the `result`
 * line, while the process stays registered until it exits. The wake that
 * followed one second later found no turn in progress, got `turn_in_flight`
 * from `sendToAgent`, then a refused resume ("still alive"), logged "not
 * resumable (no session)" and spawned a rescue `.main` mission that handled
 * the returns outside the pilot's conversation.
 *
 * The pilot here prints `result`, then exits 1.5 s later — past the 1 s wake
 * debounce. Its returns must wait, then land IN the pilot once it has exited.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';

const {
  deliveredInto, emit, exitClean, exitWith, finishTurn, launches, LIVE, ONE_SHOT: BACKEND, sleep, until,
} = await import('../tests/helpers/fake-cli.js');
const { isRunning, killAgent, oneShotStillExiting, reapStaleMissions, sendToAgent, spawnAgent, steerMission, upsertAgent } = await import('./agent.js');
const { db, dbApi } = await import('./db.js');
const { stopScope } = await import('./scope-stop.js');
const { settingNum } = await import('./settings.js');
const { openChainBarrier } = await import('./chain-barrier.js');
const { recordRequestDelivery } = await import('./agent-request-replies.js');
const { bus } = await import('./bus.js');
const { handleMissionTurnComplete, startWake } = await import('./wake.js');
const PILOT_AGENT = 'ow.main';
const PROJECT = 'ow.project';
const SESSION = 'pilot-session';

upsertAgent({ name: PILOT_AGENT, system_prompt: 'Test agent.',
  config: { cwd: process.env.TIMON_HOME, backend: BACKEND, skills: [], mcp_servers: [], memory_scope: 'NONE' } });
upsertAgent({ name: PROJECT, system_prompt: 'Test agent.',
  config: { cwd: process.env.TIMON_HOME, backend: BACKEND, skills: [], mcp_servers: [], memory_scope: 'NONE' } });
upsertAgent({ name: 'ow.reviewer', system_prompt: 'Test agent.',
  config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE' } });

test('a return waits for a one-shot pilot to exit after its result, then lands in it', { timeout: 30000 }, async () => {
  const pilot = await spawnAgent(PILOT_AGENT, 'Plan the series.');
  emit(pilot, { type: 'system', payload: { subtype: 'init', session_id: SESSION } });
  await until(() => dbApi.getMission(pilot)?.session_id === SESSION, 'the pilot session');

  const taskId = randomUUID();
  dbApi.createTask(taskId, 'review of the series', 'ow.reviewer', { type: 'review', creatorMissionId: pilot });
  const sibling = randomUUID();
  dbApi.createTask(sibling, 'next step of the series', 'ow.reviewer', { type: 'code', creatorMissionId: pilot });
  const taskMission = randomUUID();
  dbApi.createMission(taskMission, 'ow.reviewer', 'review of the series', { channel: 'dispatcher' });
  dbApi.assignTaskMission(taskId, taskMission);
  dbApi.setMissionLineage(taskMission, { parentMissionId: pilot, parentAgent: PILOT_AGENT, taskId });

  const stop = startWake();
  try {
    // The return arrives while the pilot's turn runs: deferred, as before.
    dbApi.updateTaskStatus(taskId, 'DONE', { doneComment: 'verdict: changes_requested\n- missing null check' });
    await sleep(1500);
    assert.ok(!deliveredInto(pilot, 'missing null check'));

    // The turn ends; the process keeps running past the wake debounce.
    emit(pilot, { type: 'result', payload: { subtype: 'success', is_error: false, result: 'Tasks queued.' } });
    await until(() => oneShotStillExiting(pilot), 'the turn to end');
    await sleep(1500);
    assert.equal(dbApi.listMissions(50, [PILOT_AGENT]).length, 1, 'no rescue wake mission while the process exits');
    assert.ok(!deliveredInto(pilot, 'missing null check'), 'nothing is written to a process on its way out');
    assert.equal(launches.length, 1);

    // The close wakes the agent again: the deferred return goes out at once,
    // well before the recurring sweep, by resuming the pilot's own session.
    exitClean(pilot);
    await until(() => deliveredInto(pilot, 'missing null check'), 'the return in the pilot');
    assert.equal(dbApi.listMissions(50, [PILOT_AGENT]).length, 1, 'the pilot is resumed, not replaced');
    assert.equal(launches.length, 2);
    assert.equal(launches[1]!.resume, SESSION, 'resumed in the pilot session');
    assert.match(launches[1]!.message, /missing null check/);
    assert.equal(dbApi.listInbox(PILOT_AGENT, { status: 'pending', limit: 50 }).length, 0, 'nothing left pending');
    assert.equal(dbApi.getTask(sibling)?.creator_mission_id, pilot, 'the series keeps its pilot');

    emit(pilot, { type: 'result', payload: { subtype: 'success', is_error: false, result: 'Handled.' } });
    exitClean(pilot);
    await until(() => !isRunning(pilot), 'the resumed turn to exit');
  } finally {
    stop();
  }
});

test('a repeated child completion delivers its report into the parent exactly once', async () => {
  const pilot = await spawnAgent(PILOT_AGENT, 'Delegate a check.');
  emit(pilot, { type: 'system', payload: { subtype: 'init', session_id: SESSION } });
  emit(pilot, { type: 'result', payload: { subtype: 'success', result: 'Delegated.' } });
  await until(() => oneShotStillExiting(pilot), 'the pilot to finish');
  exitClean(pilot);
  await until(() => !isRunning(pilot), 'the pilot to exit');

  const child = randomUUID();
  dbApi.createMission(child, 'ow.reviewer', 'Check', { channel: 'agent' });
  dbApi.setMissionLineage(child, { parentMissionId: pilot, parentAgent: PILOT_AGENT });
  const report = 'Unique verification report';
  dbApi.insertEvent(child, 'assistant', { message: { role: 'assistant', content: [{ type: 'text', text: report }] } });
  const stop = startWake();
  // The inbox publishes synchronously. Retry while the first enqueue is still on the stack.
  const retry = (event: { kind: string }) => {
    if (event.kind !== 'agent_message') return;
    bus.off('event', retry);
    handleMissionTurnComplete(child);
  };
  bus.on('event', retry);
  try {
    handleMissionTurnComplete(child);
    await until(() => deliveredInto(pilot, report), 'the report in the parent');
    handleMissionTurnComplete(child);
    const messages = dbApi.listInbox(PILOT_AGENT).filter((m) => m.from_mission === child);
    assert.deepEqual(messages.map((m) => [m.to_mission, m.status]), [[pilot, 'picked']]);
    assert.equal(launches.at(-1)!.message.split(report).length - 1, 1);
  } finally {
    bus.off('event', retry);
    stop();
    if (isRunning(pilot)) exitClean(pilot);
  }
});

async function delegateProject(backendOverride = BACKEND) {
  const pilot = await spawnAgent(PILOT_AGENT, 'Delegate.', undefined, { explicitResume: null });
  emit(pilot, { type: 'system', payload: { subtype: 'init', session_id: randomUUID() } });
  await finishTurn(pilot, 'Delegated.');
  const project = await spawnAgent(PROJECT, 'Organize the work.', {
    channel: 'agent', meta: { parent_agent: PILOT_AGENT, parent_mission_id: pilot },
  }, { parentMissionId: pilot, explicitResume: null, backendOverride });
  emit(project, { type: 'system', payload: { subtype: 'init', session_id: randomUUID() } });
  await until(() => !!dbApi.getMission(project)?.session_id, 'the project session');
  const returns = () => dbApi.listInbox(PILOT_AGENT).filter((m) => m.from_mission === project);
  return { pilot, project, returns };
}

test('one project report after three coders, an idle reap, wake restart and a final blockage', { timeout: 30000 }, async () => {
  let stop = startWake();
  try {
    const { pilot, project, returns } = await delegateProject();
    // Each in its own series: one series would hold the first two for the third.
    const tasks = ['First', 'Second', 'Third'].map((title) => {
      const id = randomUUID();
      dbApi.createTask(id, title, 'ow.reviewer', { type: 'code', creatorMissionId: project, seriesId: randomUUID() });
      return id;
    });
    await finishTurn(project, 'Coders started.');
    assert.equal(returns().length, 0);
    reapStaleMissions([], Date.now() + 3600_000);
    assert.equal(dbApi.getMission(project)?.status, 'terminated');
    assert.equal(dbApi.isMissionReturnNotified(project), false);
    stop();
    stop = startWake();
    dbApi.updateTaskStatus(tasks[0]!, 'DONE', { doneComment: 'First delivery' });
    await until(() => deliveredInto(project, 'First delivery'), 'the resumed project');
    await finishTurn(project, 'First handled.');
    assert.equal(returns().length, 0);
    dbApi.updateTaskStatus(tasks[1]!, 'DONE', { doneComment: 'Second delivery' });
    await until(() => deliveredInto(project, 'Second delivery'), 'the second return');
    // The last coder blocks during this turn. Its recap still needs to land.
    dbApi.updateTaskStatus(tasks[2]!, 'BLOCKED', { blockedReason: 'Missing input' });
    await finishTurn(project, 'Second handled.');
    assert.equal(returns().length, 0);
    await until(() => deliveredInto(project, 'Missing input'), 'the blockage');
    await finishTurn(project, 'Two delivered, one blocked.');
    await until(() => deliveredInto(pilot, 'Two delivered, one blocked.'), 'the sole report');
    assert.deepEqual(returns().map((m) => [m.to_mission, m.status]), [[pilot, 'picked']]);
    await finishTurn(pilot, 'Received.');
  } finally { stop(); }
});

test('a simple delegated turn reports once and a person continuing the session stays private', async () => {
  const stop = startWake();
  try {
    const { pilot, project, returns } = await delegateProject();
    await finishTurn(project, 'Direct result.');
    await until(() => deliveredInto(pilot, 'Direct result.'), 'the direct result');
    await finishTurn(pilot, 'Received.');
    assert.equal(await sendToAgent(project, 'Organize the work.'), 'delivered');
    await finishTurn(project, 'Private answer.');
    reapStaleMissions([], Date.now() + 3600_000);
    assert.equal(dbApi.isMissionReturnNotified(project), false);
    assert.deepEqual(returns().map((m) => JSON.parse(m.payload).final_text), ['Direct result.']);
  } finally { stop(); }
});

for (const method of ['live', 'restart'] as const) {
  test(`a human ${method} steer keeps the delegated opener`, async () => {
    const stop = startWake();
    try {
      const { project, returns } = await delegateProject(method === 'live' ? LIVE : BACKEND);
      assert.deepEqual(await steerMission(project, 'Change direction.'), { outcome: 'steered', method });
      assert.equal(returns().length, 0);
      emit(project, { type: 'assistant', payload: { message: { content: [{ type: 'text', text: 'Revised.' }] } } });
      emit(project, { type: 'result', payload: { subtype: 'success', result: 'Revised.' } });
      await until(() => dbApi.missionTurnEnded(project), 'the steered result');
      exitClean(project);
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).final_text), ['Revised.']);
      dbApi.expirePendingMessages(returns().map((m) => m.id));
    } finally { stop(); }
  });
}

test('a child taken over by a person releases the waiting parent without forwarding the private answer', async () => {
  const stop = startWake();
  try {
    const { project, returns } = await delegateProject();
    const child = randomUUID();
    dbApi.createMission(child, 'ow.reviewer', 'Check', { channel: 'agent' });
    dbApi.setMissionLineage(child, { parentMissionId: project, parentAgent: PROJECT });
    await finishTurn(project, 'Review started.');
    assert.equal(returns().length, 0);
    dbApi.insertEvent(child, 'turn_interrupted', { resumable: true });
    dbApi.insertEvent(child, 'user', { type: 'user', message: { content: 'Private question' } });
    dbApi.insertEvent(child, 'result', { subtype: 'success', result: 'Private answer.' });
    bus.publish({ kind: 'turn_complete', missionId: child });
    await until(() => returns().length > 0, 'the parent report');
    assert.equal(dbApi.isMissionReturnNotified(child), false);
    assert.deepEqual(returns().map((m) => JSON.parse(m.payload).final_text), ['Review started.']);
    dbApi.expirePendingMessages(returns().map((m) => m.id));
  } finally { stop(); }
});

for (const action of ['done', 'blocked by person', 'deleted', 'restart', 'scope stop', 'pilot stop'] as const) {
  test(`a silent task settlement after idle reap: ${action}`, async () => {
    let stop = startWake();
    try {
      const { project, returns } = await delegateProject();
      const task = randomUUID();
      dbApi.createTask(task, 'Check', action === 'scope stop' ? 'ow.reviewer' : PROJECT, { creatorMissionId: project });
      await finishTurn(project, 'Work queued.');
      reapStaleMissions([], Date.now() + 3600_000);
      assert.equal(dbApi.getMission(project)?.status, 'terminated');
      assert.equal(returns().length, 0);
      if (action === 'restart') stop();
      if (action === 'blocked by person') dbApi.updateTaskStatus(task, 'BLOCKED', { byPerson: true });
      else if (action === 'deleted') assert.equal(dbApi.deleteTask(task).result, 'deleted');
      else if (action === 'scope stop' || action === 'pilot stop') {
        stopScope({ agent: action === 'scope stop' ? 'ow.reviewer' : PROJECT }, { owner: undefined, by: 'test' });
      } else dbApi.updateTaskStatus(task, 'DONE');
      if (action === 'restart') {
        assert.equal(returns().length, 0);
        stop = startWake();
      }
      await Promise.resolve();
      const expected = action === 'pilot stop' ? [] : ['completed'];
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).status), expected);
      stop();
      stop = startWake();
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).status), expected);
      dbApi.expirePendingMessages(returns().map((m) => m.id));
    } finally { stop(); }
  });
}

test('a silent task closing waits for the follow-up decision', async () => {
  const stop = startWake();
  const task = randomUUID();
  const release = openChainBarrier(task);
  try {
    const { project, returns } = await delegateProject();
    dbApi.createTask(task, 'Code', PROJECT, { creatorMissionId: project });
    await finishTurn(project, 'Work queued.');
    dbApi.updateTaskStatus(task, 'DONE');
    await Promise.resolve();
    assert.equal(returns().length, 0);
    const review = randomUUID();
    dbApi.createTask(review, 'Review', PROJECT, { type: 'review', parentTaskId: task });
    release();
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(returns().length, 0);
    dbApi.updateTaskStatus(review, 'DONE');
    await Promise.resolve();
    assert.equal(returns().length, 1);
    dbApi.expirePendingMessages(returns().map((m) => m.id));
  } finally { release(); stop(); }
});

for (const sweep of [false, true]) {
  test(`an expired request releases its sender on ${sweep ? 'the recurring sweep' : 'expiry'}`, async (t) => {
    if (sweep) t.mock.timers.enable({ apis: ['setInterval'] });
    const stop = startWake();
    try {
      const { project, returns } = await delegateProject();
      const request = dbApi.enqueueMessage({ id: randomUUID(), fromMission: project, fromAgent: PROJECT,
        toAgent: 'ow.reviewer', kind: 'request', payload: 'Ready?' });
      await finishTurn(project, 'Asked.');
      assert.equal(returns().length, 0);
      if (sweep) {
        db.prepare("UPDATE agent_messages SET status = 'expired' WHERE id = ?").run(request.id);
        t.mock.timers.tick(settingNum('TIMON_WAKE_SWEEP_MS'));
        await Promise.resolve();
      } else {
        dbApi.expirePendingMessages([request.id]);
        await Promise.resolve();
      }
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).final_text), ['Asked.']);
      dbApi.expirePendingMessages(returns().map((m) => m.id));
    } finally { stop(); }
  });
}

test('stopping a recipient settles pending and delivered requests without a reply', async () => {
  const stop = startWake();
  try {
    const { project, returns } = await delegateProject();
    const peer = randomUUID();
    dbApi.createMission(peer, 'ow.reviewer', 'Answer', { channel: 'wake' });
    const ask = () => dbApi.enqueueMessage({ id: randomUUID(), fromMission: project, fromAgent: PROJECT,
      toAgent: 'ow.reviewer', kind: 'request', payload: 'Ready?' });
    const pending = ask();
    const picked = ask();
    dbApi.pickMessage(picked.id);
    const input = dbApi.insertEvent(peer, 'user', { type: 'user', message: { content: 'Ready?' } });
    recordRequestDelivery(peer, input.id, [picked.id]);
    await finishTurn(project, 'Asked.');
    assert.equal(returns().length, 0);
    stopScope({ agent: 'ow.reviewer' }, { owner: undefined, by: 'test' });
    await Promise.resolve();
    assert.equal(dbApi.getMessage(pending.id)?.status, 'expired');
    assert.equal(dbApi.getMessage(`request-reply:${picked.id}`), undefined);
    assert.equal(returns().length, 1);
    dbApi.expirePendingMessages(returns().map((m) => m.id));
  } finally { stop(); }
});

for (const failure of ['crash', 'kill'] as const) {
  test(`a ${failure} after a human turn with outstanding work still reports once`, async () => {
    const stop = startWake();
    try {
      const { project, returns } = await delegateProject(LIVE);
      dbApi.createTask(randomUUID(), 'Waiting', 'ow.reviewer', { creatorMissionId: project });
      emit(project, { type: 'result', payload: { subtype: 'success', result: 'Delegated.' } });
      await until(() => dbApi.missionTurnEnded(project), 'the delegated turn');
      assert.equal(await sendToAgent(project, 'Private question'), 'delivered');
      emit(project, { type: 'assistant', payload: { message: { content: [{ type: 'text', text: 'Private reply' }] } } });
      emit(project, { type: 'result', payload: { subtype: 'success', result: 'Private reply' } });
      await until(() => dbApi.missionTurnEnded(project), 'the private turn');
      assert.equal(returns().length, 0);
      if (failure === 'kill') killAgent(project, { source: 'test' });
      else {
        exitWith(project, 1);
      }
      await until(() => returns().length > 0, 'the interrupted report');
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).status), [failure === 'kill' ? 'terminated' : 'failed']);
      assert.equal(JSON.parse(returns()[0]!.payload).final_text, null);
      dbApi.expirePendingMessages(returns().map((m) => m.id));
    } finally { stop(); }
  });
}

for (const failure of ['crash', 'quota'] as const) {
  test(`a ${failure} while waiting reaches the pilot once`, async () => {
    const stop = startWake();
    try {
      const { project, returns } = await delegateProject();
      dbApi.createTask(randomUUID(), 'Waiting', 'ow.reviewer', { creatorMissionId: project });
      if (failure === 'quota') {
        emit(project, { type: 'rate_limit_event', payload: { rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour' } } });
        await until(() => dbApi.listEvents(project).some((e) => e.type === 'rate_limit_event'), 'the quota event');
      }
      exitWith(project, 1);
      await until(() => returns().length > 0, 'the failure return');
      assert.deepEqual(returns().map((m) => JSON.parse(m.payload).status), ['failed']);
      if (failure === 'quota') assert.equal(dbApi.getMission(project)?.status, 'running');
      dbApi.expirePendingMessages(returns().map((m) => m.id));
    } finally { stop(); }
  });
}
