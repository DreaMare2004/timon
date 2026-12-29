/**
 * The welcome as it is launched, on a witness CLI: what its mission is granted
 * for the preset, the answer it starts on, and what a reload, a dead mission and
 * a skip make of it.
 */
import { createTestAccount } from '../tests/helpers/accounts.js';
import './test-home.js';
import { test, after, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import type { Dialect, NormalizedEvent } from './backends/types.js';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
await import('../tests/helpers/paid-license.js');
const { witnessCli } = await import('../tests/helpers/witness-cli.js');
const WITNESS_CLI = witnessCli(tmpdir(), 'welcome-witness-cli');

const {
  upsertAgent, patchAgentConfig, getTurnState, killAgent, isRunning, loadConfig, missionToolRules, sendToAgent, spawnAgent,
} = await import('./agent.js');
const { clearBackendCooldown, noteBackendRateLimit } = await import('./backend-fallback.js');
const { missionUsageLimit } = await import('./mission-usage-limit.js');
const { getHost } = await import('./host/index.js');
const { dbApi } = await import('./db.js');
const { registerDialect, registerProfile } = await import('./backends/registry.js');
const { MAIN_AGENT_KEY } = await import('./main-agent.js');
const { TEAM_STATE_KEY } = await import('./onboarding-team-state.js');
const { forgetMainAgentAiChoice, forgetWelcome, mainAgentAiChosen } = await import('./onboarding-ai-choice.js');
const { mainAgentOnboardingPending, noteMainAgentAiChoice, skipMainAgent } = await import('./onboarding-main-agent.js');
const { firstAnswer, forgetFirstAnswer } = await import('./onboarding-first-answer.js');
const { SETUP_CHANNEL, SetupChatFailed, setupChatMission, startSetupChat, stopSetupChat } = await import('./onboarding-main-agent-chat.js');

const { seedBundledSkills } = await import('./skills.js');
seedBundledSkills();

/** What each launch was given: its backend, its grants, its mode and its first message. */
const launches: Array<{ backend: string | undefined; allowed: readonly string[]; mode: string | undefined; message: string; resume: string | null | undefined }> = [];

type Result = { subtype: string; is_error: boolean; result?: string; error?: string; api_error_status?: number };
const OK: Result = { subtype: 'success', is_error: false, result: 'ok' };
const LIMIT: Result = { subtype: 'error', is_error: true, error: 'The free quota is used up', api_error_status: 429 };
/** How the first turn ends on a backend; the next one always meets the quota, which is back for the ones after. */
const firstTurn = new Map<string, Result>();

const script = (first: Result): string => `
const out = (e) => console.log(JSON.stringify(e));
let turns = 0;
out({ type: 'system', payload: { subtype: 'init', session_id: 'welcome-session' } });
out({ type: 'result', payload: ${JSON.stringify(first)} });
process.stdin.on('data', () => out({ type: 'result', payload: turns++ ? ${JSON.stringify(OK)} : ${JSON.stringify(LIMIT)} }));
`;

const dialect: Dialect = {
  defaultCmd: WITNESS_CLI, persistentProcess: true, finishMissionOnExit: false,
  sessionResumable: true, sessionStore: 'global', permissionModel: 'mcp-bridge', rateLimitReporting: 'none', hostedConnectors: false,
  async buildSpawn(opts) {
    const { backend } = opts.cfg;
    launches.push({ backend, allowed: [...(opts.cfg.allowed_tools ?? [])], mode: opts.cfg.permission_mode, message: opts.message, resume: opts.resumeSession });
    return { cmd: WITNESS_CLI, args: ['-e', script(firstTurn.get(backend ?? '') ?? OK)], cwd: opts.cfg.cwd, initialStdin: null };
  },
  writeUserInput(proc, text) { proc.stdin.write(`${text.replace(/\n/g, ' ')}\n`); },
  parseLine(line) { return [JSON.parse(line) as NormalizedEvent]; },
  extractSessionId(event) { const payload = event.payload as { session_id?: string }; return payload.session_id ?? null; },
};
const removeDialect = registerDialect('welcome-launch-test', 'welcome-launch', dialect);
const removeProfile = registerProfile('welcome-launch-test', {
  id: 'welcome-launch', dialect: 'welcome-launch', label: 'Welcome', vendor: 'Test', custom: true,
  defaultModel: 'witness', models: [{ slug: 'witness', label: 'Witness' }],
});
// The other CLI found on the machine, under the name the seeding order knows: the witness too, never the real one.
const removeOther = registerProfile('welcome-launch-test', {
  id: 'claude', dialect: 'welcome-launch', label: 'Other', vendor: 'Test', fallbackRank: 1,
  defaultModel: 'other', models: [{ slug: 'other', label: 'Other' }],
}, { trusted: true });

const AGENT = 'Nova';
upsertAgent({
  name: AGENT,
  system_prompt: 'You are a witness.',
  config: { backend: 'welcome-launch', cwd: tmpdir(), skills: [], mcp_servers: [], memory_scope: 'NONE', permission_mode: 'auto', role: 'orchestrator' },
});
dbApi.setSetting(MAIN_AGENT_KEY, AGENT);
dbApi.setSetting(TEAM_STATE_KEY, JSON.stringify({ status: 'pending' }));
const admin = createTestAccount(dbApi, { email: 'welcome@example.com', name: 'Camille', passwordHash: 'x', isSuperadmin: true });

after(() => {
  stopSetupChat({ source: 'test' });
  removeOther();
  removeProfile();
  removeDialect();
});

async function until(check: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 5000;
  while (!check()) {
    if (Date.now() > deadline) assert.fail(`timed out waiting for: ${what}`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

const ANSWER = { question: 'Bonjour Camille ! Quel projet regardons-nous ?', options: ['Le projet de démonstration', 'Un dossier'], choice: 'Un dossier', text: '~/code/app' }; // french-ok: what a French reader answered
const start = (more: { restart?: boolean } = {}) =>
  startSetupChat({ ownerUserId: admin.id, locale: 'fr', answer: ANSWER, ...more }, { firstTurnMs: 5_000 });
/** A page that knows no answer: a reload, or a second tab. */
const reopen = (more: { retry?: boolean } = {}) => startSetupChat({ ownerUserId: admin.id, locale: 'fr', ...more }, { firstTurnMs: 5_000 });
const PROJECT = ['mcp__timon__project_create', 'mcp__timon__project_demo_create'];

test('the welcome is launched with the tools of its preset, in the agent\'s own mode, and reopened by a reload', async () => {
  assert.equal(mainAgentOnboardingPending(), true);
  patchAgentConfig(AGENT, { directives: 'Onboarding preset: code\nYou pair on code.' });
  await assert.rejects(reopen(), /answer_needed/);
  assert.equal(launches.length, 0, 'no model before the person answered');
  const first = await start();
  assert.equal(first.resumed, false);
  const launch = launches.at(-1)!;
  assert.match(launch.message, /Their answer/, 'the first turn is the skill, expanded');
  assert.match(launch.message, /Your preset is `code`/);
  assert.match(launch.message, /They picked choice 2: "Un dossier"/);
  assert.match(launch.message, /~\/code\/app/);
  // The thread opens on the card and its answer, before the instruction it hides.
  const [asked, given, ...rest] = dbApi.listEvents(first.missionId);
  assert.deepEqual([asked?.type, given?.type], ['permission_request', 'permission_resolved']);
  assert.equal((JSON.parse(asked!.payload) as { input: { questions: Array<{ question: string }> } }).input.questions[0]?.question, ANSWER.question);
  assert.deepEqual((JSON.parse(given!.payload) as { decision: { updatedInput: { answers: unknown } } }).decision.updatedInput.answers,
    { [ANSWER.question]: { choice: ANSWER.choice, text: ANSWER.text } });
  assert.ok(rest.some((e) => e.type === 'user'));
  assert.equal(launch.mode, 'auto', 'the welcome never widens the permission mode');
  for (const tool of PROJECT) assert.ok(launch.allowed.includes(tool), tool);
  assert.equal(launch.allowed.includes('WebSearch'), false);
  // Recorded on the mission, not on the agent: its other conversations keep their cards.
  assert.deepEqual(missionToolRules(first.missionId, AGENT).allowed.filter((t) => PROJECT.includes(t)), PROJECT);
  dbApi.createMission('welcome-plain', AGENT, 'hello', undefined, admin.id);
  assert.equal(missionToolRules('welcome-plain', AGENT).allowed.some((t) => PROJECT.includes(t)), false);

  const count = launches.length;
  // A reload, and a second tab whose own answer comes late.
  for (const again of [await reopen(), await start()]) assert.deepEqual(again, { missionId: first.missionId, agent: AGENT, resumed: true });
  assert.equal(launches.length, count, 'a reload launches nothing');
});

test('a dead welcome is come back to, and starts over on a click, on the preset as it reads now', async () => {
  const dead = (await start()).missionId;
  killAgent(dead, { source: 'test' });
  await until(() => !isRunning(dead), 'the end of the mission');
  assert.equal(mainAgentOnboardingPending(), true, 'a dead mission does not answer the step');
  patchAgentConfig(AGENT, { directives: 'Onboarding preset: watch\nYou follow topics.' });
  const count = launches.length;
  assert.deepEqual(await reopen(), { missionId: dead, agent: AGENT, resumed: true });
  assert.equal(launches.length, count, 'a reload never sends the answer a second time');
  const again = await startSetupChat({ ownerUserId: admin.id, locale: 'fr', restart: true }, { firstTurnMs: 5_000 });
  assert.equal(again.resumed, false);
  assert.match(launches.at(-1)!.message, /They picked choice 2/, 'from the same answer');
  assert.equal(launches.at(-1)!.resume ?? null, null, 'in a session of its own');
  assert.notEqual(again.missionId, dead);
  const launch = launches.at(-1)!;
  assert.ok(launch.allowed.includes('WebSearch'));
  assert.equal(launch.allowed.some((t) => PROJECT.includes(t)), false);
});

/** A main agent on the witness, no welcome open, `claude` the only other CLI found. */
async function fresh(t: TestContext, model: string | null | undefined, first: Result): Promise<void> {
  const open = dbApi.listRunningMissions().map((m) => m.id).filter(isRunning);
  stopSetupChat({ source: 'test' });
  await until(() => !open.some(isRunning), 'the end of the open welcomes');
  forgetMainAgentAiChoice();
  forgetWelcome();
  forgetFirstAnswer();
  for (const backend of ['welcome-launch', 'claude']) clearBackendCooldown(backend);
  firstTurn.clear();
  firstTurn.set('welcome-launch', first);
  launches.length = 0;
  patchAgentConfig(AGENT, { backend: 'welcome-launch', model: model as string | undefined, permission_mode: 'acceptEdits' });
  const bin = getHost().bin.bind(getHost());
  t.mock.method(getHost(), 'bin', (name: string) => {
    if (name === 'claude' || name === WITNESS_CLI) return bin(WITNESS_CLI);
    throw new Error(`${name} not found`);
  });
}
const chosen = () => { const { backend, model, permission_mode: mode } = loadConfig(AGENT); return { backend, model, mode }; };
const ran = () => launches.map((l) => l.backend);

test('an AI the person chose is never replaced when its first turn fails, with or without a model', async (t) => {
  for (const model of ['witness', null]) {
    await fresh(t, model, LIMIT);
    noteMainAgentAiChoice(AGENT);
    const before = chosen();
    await assert.rejects(start(), (error: unknown) => {
      assert.ok(error instanceof SetupChatFailed);
      assert.deepEqual([error.ai, error.reason, error.cli], ['Welcome', 'limit', WITNESS_CLI]);
      return true;
    });
    assert.deepEqual(chosen(), before);
    // Trying again, the quota back: the same AI, the same model.
    clearBackendCooldown('welcome-launch');
    await until(() => !dbApi.listRunningMissions().some((m) => isRunning(m.id)), 'the end of the failed welcome');
    firstTurn.set('welcome-launch', OK);
    assert.deepEqual(firstAnswer(admin.id), ANSWER, 'the answer outlives the failure');
    assert.equal((await reopen({ retry: true })).resumed, false);
    assert.match(launches.at(-1)!.message, /They picked choice 2/, 'and leaves with the next start');
    assert.deepEqual(chosen(), before);
    assert.deepEqual(ran(), ['welcome-launch', 'welcome-launch'], 'no other AI met the person');
  }
});

test('an agent seeded without a choice still falls back on another CLI of the machine', async (t) => {
  await fresh(t, undefined, { subtype: 'error', is_error: true, error: 'boom' });
  assert.equal((await start()).resumed, false);
  assert.deepEqual(ran(), ['welcome-launch', 'claude']);
  assert.equal(chosen().backend, 'claude');
});

test('a quota met later in the welcome does not move a chosen AI either, and moves one nobody chose', async (t) => {
  await fresh(t, 'witness', OK);
  const seeded = (await start()).missionId;
  await sendToAgent(seeded, 'hello');
  await until(() => ran().includes('claude'), 'the fallback of a conversation nobody chose an AI for');

  await fresh(t, 'witness', OK);
  noteMainAgentAiChoice(AGENT);
  const { missionId } = await start();
  await sendToAgent(missionId, 'hello');
  await until(() => !!dbApi.getBackendCooldown('welcome-launch'), 'the quota met');
  await new Promise((r) => setTimeout(r, 200));
  assert.deepEqual(ran(), ['welcome-launch']);
  assert.equal(dbApi.getMission(missionId)?.backend_override ?? null, null);
});

const limitOf = (id: string) => {
  const mission = dbApi.getMission(id);
  assert.ok(mission);
  return missionUsageLimit(mission, getTurnState(id)?.turnActive ?? false);
};
const retry = () => startSetupChat({ ownerUserId: admin.id, locale: 'fr', retry: true, answer: ANSWER }, { firstTurnMs: 5_000 });
const liveWelcomes = () => dbApi.listRunningMissions().filter((m) => m.source_channel === SETUP_CHANNEL).map((m) => m.id);
/** What the "Choose your AI" step does. */
async function choose(backend: string): Promise<void> {
  // The choice is dated to the millisecond: later than the start it follows.
  await new Promise((r) => setTimeout(r, 5));
  patchAgentConfig(AGENT, { backend, model: undefined });
  noteMainAgentAiChoice(AGENT);
}
/** A welcome on the AI the person chose, whose second turn met the quota. */
async function cutWelcome(t: TestContext): Promise<string> {
  await fresh(t, undefined, OK);
  noteMainAgentAiChoice(AGENT);
  const { missionId } = await start();
  await sendToAgent(missionId, 'hello');
  await until(() => limitOf(missionId) !== null, 'the usage limit of the welcome');
  return missionId;
}
const retries = (id: string) => dbApi.listEvents(id).filter((e) => e.type === 'user' && e.payload.includes('asks you to try again'));
const asked = (id: string) => retries(id).length;

test('a first-turn 429 permits one explicit trial, without opening the backend to other launches', async (t) => {
  await fresh(t, 'witness', LIMIT);
  noteMainAgentAiChoice(AGENT);
  await assert.rejects(start(), SetupChatFailed);
  const latest = dbApi.listActiveMissions(0).filter((m) => m.source_channel === SETUP_CHANNEL)
    .sort((a, b) => b.started_at - a.started_at)[0];
  assert.equal(latest?.status, 'failed', 'stopping a refused greeting is not a successful finish');
  await assert.rejects(start(), SetupChatFailed);
  assert.equal(ran().length, 1, 'a reload is not a click');
  await assert.rejects(retry(), SetupChatFailed);
  assert.equal(ran().length, 2, 'one more call even if still limited');
  await assert.rejects(spawnAgent(AGENT, 'automatic', undefined, { ownerUserId: admin.id }), /turn refused before spawn/);
  firstTurn.set('welcome-launch', OK);
  await retry();
  assert.deepEqual(ran(), Array(3).fill('welcome-launch'));
});

test('the first-turn card carries the announced time and an early click respects it', async (t) => {
  await fresh(t, 'witness', OK);
  noteMainAgentAiChoice(AGENT);
  const resetsAt = Date.now() + 60_000;
  noteBackendRateLimit('welcome-launch', { kind: 'rate_limit', window: 'five_hour', resetsAt, source: 'event', pending: false });
  await assert.rejects(retry(), { reason: 'limit', resetsAt });
  assert.deepEqual(ran(), []);
});

test('a retry on a live conversation with an estimated limit sends just one turn', async (t) => {
  const id = await cutWelcome(t);
  await Promise.all([retry(), retry()]);
  assert.equal(asked(id), 1);
  await until(() => limitOf(id) === null && dbApi.missionTurnEnded(id), 'the next reply');
});
/** The retry is written for the agent, in English: the thread folds it whole, under a title it translates. */
function assertFolded(id: string): void {
  for (const event of retries(id)) {
    const { message, origin } = JSON.parse(event.payload) as { message: { content: string }; origin: { presentation?: unknown } };
    assert.deepEqual(origin.presentation, { version: 1, parts: [{ kind: 'instruction', label: 'welcomeRetry', text: message.content }] });
  }
}

test('a welcome cut by the limit says which AI and when it reopens, and goes on with the same one', async (t) => {
  const missionId = await cutWelcome(t);
  assert.deepEqual(limitOf(missionId), { ai: 'Welcome', resets_at: null }, 'no time announced: none invented');
  const resetsAt = Date.now() + 3_600_000;
  noteBackendRateLimit('welcome-launch', { kind: 'rate_limit', window: 'five_hour', resetsAt, source: 'event', pending: false });
  assert.deepEqual(limitOf(missionId), { ai: 'Welcome', resets_at: resetsAt });

  // Back from the AI step without a change, then with the same AI picked again.
  const same = { missionId, agent: AGENT, resumed: true };
  assert.deepEqual(await start(), same);
  await choose('welcome-launch');
  assert.deepEqual(await start(), same);
  assert.equal(asked(missionId), 0, 'coming back asks the AI nothing');

  // Still dry: the same conversation, still cut.
  assert.deepEqual(await retry(), same);
  assert.ok(limitOf(missionId));

  clearBackendCooldown('welcome-launch');
  assert.deepEqual(await Promise.all([retry(), retry()]), [same, same]);
  await until(() => limitOf(missionId) === null && dbApi.missionTurnEnded(missionId), 'the welcome going on');
  assert.equal(asked(missionId), 1, 'clicked twice, asked once');
  assertFolded(missionId);
  assert.deepEqual(await retry(), same);
  assert.equal(asked(missionId), 1, 'a welcome that goes on is asked nothing');
  assert.deepEqual(ran(), ['welcome-launch']);
});

test('the process freed while the limit lasted, the same conversation is still the one to come back to', async (t) => {
  const missionId = await cutWelcome(t);
  killAgent(missionId, { source: 'test: idle reap' });
  await until(() => !isRunning(missionId), 'the end of the process');
  assert.ok(limitOf(missionId), 'a reload still reads the limit');
  assert.deepEqual(await start(), { missionId, agent: AGENT, resumed: true });
  assert.equal(isRunning(missionId), false, 'coming back starts nothing');
  assert.deepEqual(await retry(), { missionId, agent: AGENT, resumed: true });
  await until(() => isRunning(missionId) && limitOf(missionId) === null, 'the welcome resumed');
  assert.equal(asked(missionId), 1);
  assertFolded(missionId);
  assert.deepEqual(liveWelcomes(), [missionId]);
});

test('another AI chosen after the limit replaces the welcome: one alive, the card kept, the person\'s own missions untouched', async (t) => {
  const old = await cutWelcome(t);
  clearBackendCooldown('welcome-launch');
  const own = await spawnAgent(AGENT, 'my own work', undefined, { ownerUserId: admin.id });
  // Whatever fails below: a process left alive would hold the whole file.
  t.after(async () => {
    killAgent(own, { source: 'test' });
    await until(() => !isRunning(own), 'the end of the other mission');
  });
  await until(() => dbApi.missionTurnEnded(own), 'the turn of the other mission');
  const look = { shape: 'hex', color: '#d4a373', eyes: 'pill', acc: 'none' } as const;
  patchAgentConfig(AGENT, { directives: 'Onboarding preset: watch\nYou follow topics.', look });

  assert.equal((await start()).missionId, old, 'no other AI without a choice');
  await choose('claude');
  const [first, second] = await Promise.all([start(), start()]);
  assert.notEqual(first.missionId, old);
  assert.equal(second.missionId, first.missionId, 'two tabs asking together meet one agent');
  assert.equal(isRunning(old), false);
  assert.deepEqual(liveWelcomes(), [first.missionId]);
  assert.equal(isRunning(own), true);
  const launch = launches.at(-1)!;
  assert.equal(launch.backend, 'claude');
  assert.match(launch.message, /Your name is "Nova"/);
  assert.match(launch.message, /Your preset is `watch`/);
  assert.match(launch.message, /You follow topics\./);
  assert.deepEqual(loadConfig(AGENT).look, look);
  // Another tab still showing the old conversation asks to try again: the new one, left alone.
  assert.deepEqual(await retry(), { missionId: first.missionId, agent: AGENT, resumed: true });
  assert.equal(asked(first.missionId) + asked(old), 0);
});

test('another interruption is no limit, and a conversation Timon itself moved is not started over', async (t) => {
  await fresh(t, undefined, OK);
  noteMainAgentAiChoice(AGENT);
  const { missionId } = await start();
  for (const reason of ['stopped', 'crash', 'backend_unavailable', 'overloaded'] as const) {
    dbApi.setMissionInterrupted(missionId, reason);
    assert.equal(limitOf(missionId), null, reason);
    assert.equal((await retry()).missionId, missionId);
  }
  assert.equal(asked(missionId), 0);
  // Dead of it: started over, as before.
  killAgent(missionId, { source: 'test' });
  await until(() => !isRunning(missionId), 'the end of the mission');
  assert.equal((await start({ restart: true })).resumed, false);

  await fresh(t, undefined, OK);
  const seeded = (await start()).missionId;
  await sendToAgent(seeded, 'hello');
  await until(() => ran().includes('claude') && isRunning(seeded), 'the fallback nobody chose');
  assert.deepEqual(await start(), { missionId: seeded, agent: AGENT, resumed: true });
});

test('a skipped welcome closes the step: its mission may not finish it a second time, nor start another', async (t) => {
  await fresh(t, undefined, OK);
  noteMainAgentAiChoice(AGENT);
  const { missionId } = await start();
  assert.equal(setupChatMission(dbApi.getMission(missionId)).ok, true);
  skipMainAgent();
  assert.equal(firstAnswer(admin.id), null, 'nothing waits for a welcome that is over');
  assert.deepEqual(setupChatMission(dbApi.getMission(missionId)), { ok: false, reason: 'step_not_pending' });
  await assert.rejects(start(), /step_not_pending/);
  assert.equal(mainAgentAiChosen(), false, 'the conversation goes on as a plain one, fallbacks included');
  noteMainAgentAiChoice(AGENT);
  assert.equal(mainAgentAiChosen(), false, 'an AI set later, from the editor, is no onboarding choice');
});
