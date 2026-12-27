/**
 * A voice call against a fake app-server: what it is asked, what never reaches
 * it, and that no process or folder outlives the call, however it ends.
 */
import { spawn } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CodexAccount } from '../../../plugins/gpt-live/src/codex/accounts.js';
import { linkLine } from '../../../plugins/gpt-live/src/codex/app-server.js';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-voice-calls-'));
process.env.TIMON_API_TOKEN = 'mission-token';
process.env.OPENAI_API_KEY = 'sk-must-not-leak';
process.env.ANTHROPIC_AUTH_TOKEN = 'must-not-leak';
process.env.CODEX_HOME = '/nowhere';

const {
  APP_SERVER_ARGS, createCodexVoice, olderThan, parseCodexVersion, toInitialItems,
} = await import('../../../plugins/gpt-live/src/codex/calls.js');
const { readReopening } = await import('../../../plugins/gpt-live/src/codex/accounts.js');
const { VoiceError } = await import('../../../plugins/gpt-live/src/codex/errors.js');
const { useTimon } = await import('../../../plugins/gpt-live/src/timon.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
useTimon(await systemApi('gpt-live'));

const FAKE = fileURLToPath(new URL('../../tests/fixtures/fake-app-server.mjs', import.meta.url));
const FAST = { rpcMs: 3_000, answerMs: 400, reopeningMs: 200, sweepMs: 20, retainMs: 5_000 };

type Entry = {
  boot?: { pid: number; env: string[]; home: string; cwd: string; config: boolean; auth: boolean };
  message?: { id?: number; method?: string; params?: Record<string, unknown>; error?: unknown };
};

const INPUT = { sdp: 'v=0 offer', prompt: 'Be the voice.', history: [{ role: 'user' as const, text: 'Code name ORION.' }], account: null };
let started = 0;

function signIn(authFile: string, token: string): string {
  writeFileSync(authFile, JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: token }, last_refresh: '2026-01-01T00:00:00Z' }));
  return authFile;
}
const tokenOf = (authFile: string): string => (JSON.parse(readFileSync(authFile, 'utf8')) as { tokens: { access_token: string } }).tokens.access_token;
const account = (id: string, authFile: string, over: Partial<CodexAccount> = {}): CodexAccount =>
  ({ id, label: id, authFile, exhausted: false, reopensAt: null, ...over });

function rig(scenario = 'ok', limits: Record<string, number> = {}, over: { version?: string | null; accounts?: (user: string) => CodexAccount[] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'voice-rig-'));
  const log = join(dir, 'log.jsonl');
  const authFile = signIn(join(dir, 'auth.json'), 'first');
  const homeRoot = join(dir, 'runs');
  const spawned: string[][] = [];
  const changed: string[] = [];
  const voice = createCodexVoice({
    launcher: {
      version: async () => (over.version === undefined ? 'codex-cli 0.179.0' : over.version),
      spawn: (args, options) => {
        spawned.push(args);
        return spawn(process.execPath, [FAKE, scenario, log], { ...options, stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
      },
    },
    accounts: over.accounts ?? (() => [account('codex', authFile)]),
    homeRoot,
    changed: (user, callId) => { changed.push(`${user} ${callId}`); },
    limits: { ...FAST, ...limits },
  });
  /** Starts a session for a call of `userId`, one more unless named. */
  const start = async (userId: string, callId = `call-${started += 1}`, on: string | null = null): Promise<{ callId: string; sdp: string }> =>
    ({ callId, sdp: await voice.start(userId, callId, { ...INPUT, account: on }) });
  const entries = (): Entry[] => existsSync(log)
    ? readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Entry)
    : [];
  return {
    voice,
    start,
    authFile,
    spawned,
    changed,
    entries,
    sent: (method: string) => entries().filter((e) => e.message?.method === method).map((e) => e.message!.params!),
    boots: () => entries().flatMap((e) => (e.boot ? [e.boot] : [])),
    homes: () => (existsSync(homeRoot) ? readdirSync(homeRoot) : []),
  };
}

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

async function until(check: () => boolean, what: string): Promise<void> {
  const limit = Date.now() + 5_000;
  while (!check()) {
    assert.ok(Date.now() < limit, `timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

async function refusal(promise: Promise<unknown>): Promise<InstanceType<typeof VoiceError>> {
  try {
    await promise;
  } catch (error) {
    assert.ok(error instanceof VoiceError, String(error));
    return error;
  }
  return assert.fail('expected a refusal');
}

test('the status names what is missing', async () => {
  const state = async (over: Parameters<typeof rig>[2], userId = 'u') => {
    const r = rig('ok', {}, over);
    const answer = await r.voice.status(userId);
    await r.voice.dispose();
    return answer.state;
  };
  assert.equal(await state({ version: null }), 'cli_missing');
  assert.equal(await state({ version: 'codex-cli 0.178.9' }), 'cli_outdated');
  const signedOut = account('codex', join(tmpdir(), 'no-such-auth.json'));
  assert.equal(await state({ accounts: () => [signedOut] }), 'signed_out');
  assert.equal(await state({ accounts: () => [] }), 'no_account');
  assert.equal(await state({ accounts: () => [signedOut, account('codex@b', rig().authFile)] }), 'ready', 'one signed in is enough');
  assert.equal(await state({}), 'ready');
});

test('the call opens a locked-down session and hands back the SDP answer', async () => {
  const r = rig();
  const { sdp } = await r.start('ada');
  assert.equal(sdp, 'v=0 answer to v=0 offer');

  assert.deepEqual(r.spawned, [APP_SERVER_ARGS]);
  for (const feature of ['shell_tool', 'unified_exec', 'apps', 'plugins']) {
    assert.equal(APP_SERVER_ARGS[APP_SERVER_ARGS.indexOf(feature) - 1], '--disable', feature);
  }
  const [boot] = r.boots();
  assert.deepEqual(boot!.env.filter((key) => /^(TIMON|OPENAI|ANTHROPIC|CODEX)_/i.test(key)), ['CODEX_HOME']);
  assert.ok(boot!.config && boot!.auth);
  assert.ok(boot!.cwd.startsWith(boot!.home) || boot!.cwd.endsWith(join('work')));
  assert.deepEqual(readdirSync(boot!.cwd), []);
  assert.ok(lstatSync(join(boot!.home, 'auth.json')).isSymbolicLink() || process.platform === 'win32');

  const [thread] = r.sent('thread/start');
  assert.equal(thread!.ephemeral, true);
  assert.equal(thread!.sandbox, 'read-only');
  assert.equal(thread!.approvalPolicy, 'never');
  assert.deepEqual(thread!.environments, []);
  const [realtime] = r.sent('thread/realtime/start');
  assert.equal(realtime!.version, 'v3');
  assert.equal(realtime!.clientManagedHandoffs, true);
  assert.equal(realtime!.includeStartupContext, false);
  assert.equal(realtime!.prompt, 'Be the voice.');
  assert.deepEqual(realtime!.initialItems, INPUT.history);
  assert.deepEqual(realtime!.transport, { type: 'webrtc', sdp: 'v=0 offer' });

  await r.voice.dispose();
  assert.equal(alive(boot!.pid), false);
  assert.deepEqual(r.homes(), []);
});

test('a turn is interrupted, a server request refused, a delegation told once', async (t) => {
  const logged: string[] = [];
  t.mock.method(console, 'info', (line: string) => { logged.push(line); });
  const r = rig('delegates');
  const { callId } = await r.start('ada');
  await until(() => r.entries().some((e) => e.message?.id === 900), 'the refusal of the server request');
  await until(() => r.sent('turn/interrupt').length === 1, 'the interrupt');
  assert.deepEqual(r.sent('turn/interrupt'), [{ threadId: 't1', turnId: 'turn-1' }]);
  assert.ok(r.entries().find((e) => e.message?.id === 900)!.message!.error);

  assert.deepEqual(r.changed, [`ada ${callId}`, `ada ${callId}`], 'the page is told of each');
  const first = r.voice.poll('ada', callId, 0);
  assert.deepEqual(first.events.map((e) => [e.id, e.request]), [['h1', 'run the tests'], ['h2', 'a <b>']]);
  assert.equal(first.ended, null);
  assert.deepEqual(r.voice.poll('ada', callId, 2).events, []);
  assert.deepEqual(logged, ['[gpt-live] unknown codex event type somethingNew']);
  await r.voice.dispose();
});

test('what the page brings is said aloud', async () => {
  const r = rig();
  const { callId } = await r.start('ada');
  await r.voice.speak('ada', callId, 'All green.');
  assert.deepEqual(r.sent('thread/realtime/appendSpeech'), [{ threadId: 't1', text: 'All green.' }]);
  await r.voice.dispose();
});

test('a call answers to its owner alone', async () => {
  const r = rig();
  const { callId } = await r.start('ada');
  for (const attempt of [
    async () => r.voice.poll('bob', callId, 0),
    () => r.voice.speak('bob', callId, 'x'),
    async () => r.voice.stop('bob', callId),
  ]) {
    assert.equal((await refusal(attempt())).code, 'gpt_live_codex_call_not_found');
  }
  assert.equal(r.sent('thread/realtime/stop').length, 0);
  assert.ok(alive(r.boots()[0]!.pid));
  await r.voice.dispose();
});

test('what the call package brings is said, or refused so the page may say it', async (t) => {
  const warned: string[] = [];
  t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
  const r = rig();
  const { callId } = await r.start('ada');
  assert.equal(await r.voice.say(callId, { text: 'All green.', kind: 'answer' }), true);
  assert.equal(await r.voice.say(callId, { text: 'Read me as I am.', kind: 'notice' }), true);
  assert.equal(await r.voice.say(callId, { text: 'Typed meanwhile.', kind: 'note' }), true);
  assert.equal(await r.voice.say('another', { text: 'x', kind: 'answer' }), false);
  // The answer to a typed message is a note: said like the others, or nobody hears it.
  assert.deepEqual(r.sent('thread/realtime/appendSpeech').map((params) => params.text), ['All green.', 'Read me as I am.', 'Typed meanwhile.']);
  assert.deepEqual(r.sent('thread/realtime/appendText'), []);
  r.voice.stop('ada', callId);
  assert.equal(await r.voice.say(callId, { text: 'Too late.', kind: 'answer' }), false);
  await r.voice.dispose();
  assert.deepEqual(warned, []);
});

test('a session lives until the call package ends it, whoever polls', async () => {
  const r = rig();
  await r.start('ada', 'given');
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(alive(r.boots()[0]!.pid));
  r.voice.release('given');
  r.voice.release('given');
  await r.voice.settled();
  assert.equal(alive(r.boots()[0]!.pid), false);
  // A call that starts again under the same id is not forgotten with the first.
  await r.start('ada', 'given');
  assert.equal(r.voice.poll('ada', 'given', 0).ended, null);
  await r.voice.dispose();
});

test('hanging up stops the session, ends the process and removes its folder', async () => {
  const r = rig();
  const { callId } = await r.start('ada');
  r.voice.stop('ada', callId);
  await r.voice.settled();
  assert.deepEqual(r.sent('thread/realtime/stop'), [{ threadId: 't1' }]);
  assert.equal(alive(r.boots()[0]!.pid), false);
  assert.deepEqual(r.homes(), []);
  assert.deepEqual(r.voice.poll('ada', callId, 0).ended, { error: null });
  assert.equal((await refusal(r.voice.speak('ada', callId, 'x'))).status, 404);
  await r.voice.dispose();
});

test('one call per user: a new one ends the previous one, another user keeps theirs', async () => {
  const r = rig();
  await r.start('bob');
  await r.start('ada');
  await r.start('ada');
  await r.voice.settled();
  const [bob, first, second] = r.boots().map((boot) => boot.pid);
  assert.deepEqual([alive(bob!), alive(first!), alive(second!)], [true, false, true]);
  assert.equal(r.homes().length, 2);
  await r.voice.dispose();
  assert.deepEqual([alive(bob!), alive(second!)], [false, false]);
  assert.deepEqual(r.homes(), []);
});

test('two starts at once keep a single process', async () => {
  const r = rig();
  const results = await Promise.allSettled([r.start('ada'), r.start('ada')]);
  assert.deepEqual(results.map((result) => result.status), ['rejected', 'fulfilled']);
  await r.voice.settled();
  assert.equal(r.boots().filter((boot) => alive(boot.pid)).length, 1);
  await r.voice.dispose();
});

for (const [name, scenario, limits, code] of [
  ['the maximum duration', 'ok', { maxCallMs: 100 }, 'gpt_live_codex_max_duration'],
  ['the death of the process', 'dies', {}, 'gpt_live_codex_stopped'],
  ['a session closed for its usage', 'closes', {}, 'gpt_live_codex_usage_limit'],
  ['a session closed without a word, its account full,', 'spent', {}, 'gpt_live_codex_usage_limit'],
  ['a session closed without a word, its account not full,', 'drops', {}, 'gpt_live_codex_closed'],
] as const) {
  test(`${name} ends the call and says why`, async (t) => {
    const warned: string[] = [];
    t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
    const r = rig(scenario, limits);
    const { callId } = await r.start('ada');
    await until(() => !alive(r.boots()[0]!.pid) && r.homes().length === 0, 'the end of the call');
    assert.deepEqual(r.voice.poll('ada', callId, 0).ended?.error?.code, code);
    assert.ok(warned.some((line) => line.includes('into a call')), 'the log says what ended it');
    assert.ok(!warned.join('\n').includes('v=0'));
    if (scenario === 'dies') assert.match(warned.join('\n'), /the codex process stopped \(code 1\) \[codex: realtime websocket received close frame: code=1000\]/);
    await r.voice.dispose();
  });
}

test('of what the CLI logs, only how the link was lost is read', () => {
  assert.equal(linkLine('2026 INFO codex_api::x: said aloud'), null);
  assert.equal(linkLine('WARN live sideband transport lost; reconnecting: closed call_id=rtc_1'), 'live sideband transport lost; reconnecting: closed');
  assert.equal(linkLine("thread 'main' panicked at src/a.rs:1:2: said aloud"), 'panicked at src/a.rs:1:2:');
});

test('what a page reports is logged on one line, without a token, and a few times only', async (t) => {
  const warned: string[] = [];
  t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
  const r = rig();
  const { callId } = await r.start('ada');
  for (let n = 0; n < 20; n += 1) r.voice.report('ada', callId, 'an error\u001b[2J Bearer abc\nsecond');
  const told = warned.filter((line) => line.includes('told by its page'));
  assert.equal(told.length, 10);
  assert.match(told[0]!, /told by its page: an error \[2J \[hidden\]$/);
  await r.voice.dispose();
});

test('an error told by a session that does not close is logged, and the call goes on', async (t) => {
  const warned: string[] = [];
  t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
  const r = rig('stumbles');
  const { callId } = await r.start('ada');
  await until(() => warned.some((line) => line.includes('the stream broke')), 'the log line');
  assert.equal(r.voice.poll('ada', callId, 0).ended, null);
  assert.equal(await r.voice.say(callId, { text: 'Done.', kind: 'answer' }), true);
  await r.voice.dispose();
});

test('a process that ignores the hang-up is killed', async () => {
  const r = rig('stubborn');
  const { callId } = await r.start('ada');
  r.voice.stop('ada', callId);
  await r.voice.settled();
  assert.equal(alive(r.boots()[0]!.pid), false);
  await r.voice.dispose();
});

for (const [scenario, code] of [
  ['usage', 'gpt_live_codex_usage_limit'],
  ['refused', 'gpt_live_codex_refused'],
  ['incompatible', 'gpt_live_codex_incompatible'],
  ['silent', 'gpt_live_codex_failed'],
  ['apikey', 'gpt_live_codex_signed_out'],
] as const) {
  test(`a ${scenario} start is a clear refusal that leaves nothing behind`, async (t) => {
    const warned: string[] = [];
    t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
    const r = rig(scenario);
    assert.equal((await refusal(r.start('ada'))).code, code);
    await r.voice.settled();
    assert.equal(alive(r.boots()[0]!.pid), false);
    assert.deepEqual(r.homes(), []);
    assert.ok(!warned.join('\n').includes('v=0'));
    await r.voice.dispose();
  });
}

test('a CLI that cannot start is refused, not a crash', async () => {
  const voice = createCodexVoice({
    launcher: {
      version: async () => 'codex-cli 0.179.0',
      spawn: (_args, options) => spawn(join(tmpdir(), 'no-such-codex'), [], { ...options, stdio: ['pipe', 'pipe', 'pipe'] }),
    },
    accounts: () => [account('codex', rig().authFile)],
    homeRoot: mkdtempSync(join(tmpdir(), 'voice-runs-')),
    changed: () => {},
    limits: FAST,
  });
  assert.equal((await refusal(voice.start('ada', 'call', INPUT))).code, 'gpt_live_codex_failed');
  await voice.dispose();
});

test('a sign-in refreshed during a call goes back to its account', async () => {
  const r = rig('refresh');
  await r.start('ada');
  await until(() => readFileSync(r.authFile, 'utf8').includes('refreshed'), 'the write-back');
  await r.voice.dispose();
  assert.deepEqual(r.homes(), []);
});

test('refused for its usage, an account says when it reopens; the next one takes the same call, and each gets its own sign-in back', async (t) => {
  const warned: string[] = [];
  t.mock.method(console, 'warn', (line: string) => { warned.push(line); });
  const dir = mkdtempSync(join(tmpdir(), 'voice-accounts-'));
  const spent = signIn(join(dir, 'spent.json'), 'spent');
  const spare = signIn(join(dir, 'spare.json'), 'spare');
  const other = signIn(join(dir, 'other.json'), 'other');
  const r = rig('accounts', {}, { accounts: () => [account('codex', spent, { label: null }), account('codex@b', spare), account('codex@c', other)] });
  const listed = () => r.voice.accounts('ada').map(({ id, usable, reopensAt }) => [id, usable, reopensAt]);
  assert.deepEqual(listed(), [['codex', true, null], ['codex@b', true, null], ['codex@c', true, null]]);

  assert.equal((await refusal(r.start('ada', 'same'))).code, 'gpt_live_codex_usage_limit');
  assert.deepEqual(listed()[0], ['codex', false, 4_000_000_000_000]);
  await r.start('ada', 'same', 'codex@b');
  await r.voice.settled();
  assert.equal(r.voice.poll('ada', 'same', 0).ended, null, 'the end of the first attempt leaves the second alone');
  assert.equal(r.sent('account/rateLimits/read').length, 1, 'asked once, after the refusal');
  await r.voice.dispose();
  assert.deepEqual([tokenOf(spent), tokenOf(spare), tokenOf(other)], ['spent renewed', 'spare renewed', 'other']);
  assert.deepEqual(r.homes(), []);
  assert.ok(!warned.join('\n').includes(dir) && !warned.join('\n').includes('codex@'));
});

test('an account that answers again is no longer said to be exhausted', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const dir = mkdtempSync(join(tmpdir(), 'voice-accounts-'));
  const file = signIn(join(dir, 'auth.json'), 'spent');
  const r = rig('accounts', {}, { accounts: () => [account('codex', file)] });
  await refusal(r.start('ada'));
  assert.equal(r.voice.accounts('ada')[0]!.usable, false);
  await r.voice.settled();
  signIn(file, 'topped up');
  await r.start('ada');
  assert.equal(r.voice.accounts('ada')[0]!.usable, true);
  await r.voice.dispose();
});

test('only an account of the caller\'s own list opens a call, read again at each start', async () => {
  const first = rig().authFile;
  let granted = true;
  const own: Record<string, () => CodexAccount[]> = {
    ada: () => [account('codex@a', first), ...(granted ? [account('codex@b', first)] : [])],
    bob: () => [account('codex@z', first)],
  };
  const r = rig('ok', {}, { accounts: (user) => own[user]!() });
  const refusals = async (...ids: string[]) => {
    for (const id of ids) {
      const { status, body } = await refusal(r.start('ada', undefined, id));
      assert.deepEqual([status, body], [409, { error: 'this ChatGPT account cannot be used for this call', code: 'gpt_live_codex_account_unavailable' }], id);
    }
  };
  await refusals('codex@z', 'codex@never', 'codex');
  await r.start('ada', undefined, 'codex@b');
  granted = false;
  await refusals('codex@b');
  assert.equal(r.boots().length, 1, 'no process for a refused account');
  await r.voice.dispose();
});

test('the reopening is the last of the full windows, and unknown unless each one says it', () => {
  const read = (primary: unknown, secondary?: unknown) => readReopening({ rateLimits: { primary, secondary } });
  const full = (resetsAt?: number | null) => ({ usedPercent: 100, resetsAt });
  assert.equal(read(full(10), { usedPercent: 99, resetsAt: 20 }), 10_000);
  assert.equal(read(full(10), full(20)), 20_000);
  for (const [primary, secondary] of [[full(10), full(null)], [full(), null], [{ usedPercent: 5, resetsAt: 10 }, null], [null, null]]) {
    assert.equal(read(primary, secondary), null);
  }
  for (const answer of [null, {}, { rateLimits: null }, { rateLimits: { primary: { usedPercent: 'full' } } }]) assert.equal(readReopening(answer), null);
});

test('the history fits the session: newest whole messages, oldest first, 128 at most', () => {
  // Two bytes a character: the budget counts bytes.
  const big = Array.from({ length: 10 }, (_, i) => ({ role: 'user' as const, text: `${i}${'\u00e9'.repeat(2_000)}` }));
  const kept = toInitialItems(big);
  assert.equal(kept.length, 5);
  assert.ok(kept[0]!.text.startsWith('5') && kept.at(-1)!.text.startsWith('9'));
  assert.equal(toInitialItems(Array.from({ length: 200 }, () => ({ role: 'user' as const, text: 'x' }))).length, 128);
});

test('versions are compared number by number', () => {
  assert.equal(parseCodexVersion('codex-cli 0.179.0\n'), '0.179.0');
  assert.equal(parseCodexVersion('nothing'), null);
  assert.equal(olderThan('0.9.0', '0.179.0'), true);
  assert.equal(olderThan('0.179.0', '0.179.0'), false);
  assert.equal(olderThan('1.0.0', '0.179.0'), false);
});
