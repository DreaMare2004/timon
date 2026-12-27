/**
 * Which of an engine's accounts a call opens on: the person's choice, else the
 * usual one, and the next one when a limit is reached, before the call is live or during it.
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { packageSources } from '../package-client-test-dom';
import { callRig, puppet, WHO } from './call-session.fixture';
import { chooseAccount, chosenAccount } from './choice';
import type { VoiceAccount, VoiceErrorCode } from './contract';

const ENGINE = { pluginId: 'acme', engineId: 'puppet' };
const HOUR = 3_600_000;
const home = { id: 'home', label: 'Home', usable: true };
const work = { id: 'work', label: 'Work', usable: true };
const club = { id: 'club', label: 'Club', usable: true };

/** An engine that runs on accounts and refuses those in `refusals`, the way a service does. */
async function rig(t: TestContext, listed: VoiceAccount[] | (() => Promise<VoiceAccount[]>), refusals: Record<string, VoiceErrorCode> = {}) {
  t.mock.method(console, 'warn', () => {});
  const tried: Array<string | null> = [];
  const voice = puppet();
  const { start } = voice.engine;
  voice.engine.accounts = typeof listed === 'function' ? listed : async () => listed;
  voice.engine.start = async (options) => {
    tried.push(options.account);
    const code = options.account === null ? undefined : refusals[options.account];
    if (code) {
      options.onEvent({ type: 'error', code, message: 'raw detail', fatal: true });
      throw new Error('raw detail');
    }
    return start(options);
  };
  const page = await callRig(t, voice.engine);
  t.after(() => chooseAccount('rom', ENGINE, null));
  return { ...page, voice, tried, refusals,
    ended: async () => {
      page.control.start(WHO);
      await page.until(() => page.view()?.phase === 'ended', 'the end');
      return page.view()!.problem!;
    } };
}

test('automatic: the usual account first, and the call says which one it runs on', async (t) => {
  const page = await rig(t, [home, work]);
  await page.live();
  assert.deepEqual(page.tried, ['home']);
  assert.equal(page.view()!.engine.account, 'Home');
  assert.deepEqual(page.infos, [], 'nothing unexpected to say');
});

test('automatic: a usual account known to be exhausted gives way, and the person is told', async (t) => {
  const page = await rig(t, [{ ...home, usable: false, reopensAt: Date.now() + HOUR }, work]);
  await page.live();
  assert.deepEqual(page.tried, ['work']);
  assert.equal(page.view()!.engine.account, 'Work');
  assert.deepEqual(page.infos, ['Home is not available right now. This call runs on Work.']);
});

test('a limit met at the start: the next account, once each, in one call and with one microphone', async (t) => {
  const page = await rig(t, [home, work, club], { home: 'quota', work: 'quota' });
  await page.live();
  assert.deepEqual(page.tried, ['home', 'work', 'club']);
  assert.equal(page.view()!.engine.account, 'Club');
  assert.equal(page.view()!.problem, null, 'a refusal another account made up for is no failure');
  assert.equal(page.posted('/api/ui/call').length, 1);
  assert.equal(page.media.streams.length, 1);
  assert.deepEqual(page.infos, ['Home is not available right now. This call runs on Club.']);
});

test('the chosen account carries the call; exhausted, another of the same person does, and the choice stays', async (t) => {
  const page = await rig(t, [home, work]);
  chooseAccount('rom', ENGINE, work);
  await page.live();
  assert.deepEqual(page.tried, ['work']);
  assert.deepEqual(page.infos, []);
  page.control.stop();

  page.refusals.work = 'quota';
  await page.live();
  assert.deepEqual(page.tried, ['work', 'work', 'home']);
  assert.equal(page.view()!.engine.account, 'Home');
  assert.deepEqual(page.infos, ['Work is not available right now. This call runs on Home.']);
  assert.deepEqual(chosenAccount('rom', ENGINE), { id: 'work', label: 'Work' });
});

test('a chosen account that is gone is said, and the choice goes back to automatic', async (t) => {
  const page = await rig(t, [home, work]);
  chooseAccount('rom', ENGINE, { id: 'old', label: 'Old one' });
  await page.live();
  assert.deepEqual(page.tried, ['home'], 'an account the engine does not offer is never asked for');
  assert.deepEqual(page.infos, ['Old one can no longer be used for calls. The account is now chosen automatically.']);
  assert.equal(chosenAccount('rom', ENGINE), null);
  page.control.stop();
  await page.live();
  assert.equal(page.infos.length, 1, 'said once');
});

test('an account withdrawn between the list and the start gives way too', async (t) => {
  const page = await rig(t, [home, work], { work: 'account' });
  chooseAccount('rom', ENGINE, work);
  await page.live();
  assert.deepEqual(page.tried, ['work', 'home']);
  assert.equal(page.infos.length, 1);
});

test('no account left: each was tried once, and the person knows when to call again', async (t) => {
  const soon = Date.now() + HOUR;
  const page = await rig(t, [{ ...home, usable: false, reopensAt: soon + HOUR }, { ...work, usable: false, reopensAt: soon }], { home: 'quota', work: 'quota' });
  assert.equal((await page.ended()).code, 'quota');
  assert.deepEqual(page.tried, ['home', 'work'], 'what is known of a limit may be out of date: they are asked');
  const { whenText } = (await packageSources('call', ['client/accounts']))['client/accounts'] as unknown as { whenText(at: number): string };
  await page.until(() => /You can call again from/.test(page.view()?.problem?.message ?? ''), 'the time');
  assert.equal(page.view()!.problem!.message, `The usage limit is reached. You can call again from ${whenText(soon)}.`);
  assert.equal(page.track().readyState, 'ended');
});

test('no account left and no time known: the limit alone is said, even when the last refusal is another one', async (t) => {
  const page = await rig(t, [home, work], { home: 'quota', work: 'account' });
  const problem = await page.ended();
  assert.deepEqual([problem.code, problem.message], ['quota', 'The usage limit of the voice service is reached.']);
});

test('a failure that is not the account’s is not tried on another one', async (t) => {
  const page = await rig(t, [home, work], { home: 'network' });
  assert.equal((await page.ended()).code, 'network');
  assert.deepEqual(page.tried, ['home']);
});

const spent = { type: 'error', code: 'quota', message: 'raw detail', fatal: true } as const;

test('a limit reached during the call: the same call goes on with the next account, and the person is told', async (t) => {
  const page = await rig(t, [home, work]);
  await page.live();
  const first = page.voice.state.options!;
  page.voice.heard('and then');
  page.voice.tell(spent);
  assert.equal(page.voice.state.stopped, 1, 'the refused session is closed');
  await page.until(() => page.tried.length === 2 && page.view()?.phase === 'live', 'the next account');
  assert.deepEqual(page.tried, ['home', 'work']);
  assert.equal(page.view()!.engine.account, 'Work');
  assert.equal(page.view()!.problem, null);
  assert.deepEqual(page.infos, ['Home is not available right now. This call runs on Work.']);
  assert.equal(page.voice.state.options!.callId, first.callId);
  assert.equal(page.posted('/api/ui/call').length, 1);
  assert.equal(page.media.streams.length, 1);
  assert.equal(page.track().readyState, 'live');
  // What the first session still says is about a session nobody listens to.
  first.onEvent({ type: 'ended', reason: 'error' });
  assert.equal(page.view()!.phase, 'live');
});

test('a limit reached during the call, and no other account that can answer: the call ends on that limit, with the time', async (t) => {
  const soon = Date.now() + HOUR;
  let listed: VoiceAccount[] = [home, work];
  const page = await rig(t, async () => listed);
  await page.live();
  listed = [{ ...home, usable: false, reopensAt: soon }, { ...work, usable: false, reopensAt: soon + HOUR }];
  page.voice.tell(spent);
  await page.until(() => /You can call again from/.test(page.view()?.problem?.message ?? ''), 'the time');
  assert.deepEqual(page.tried, ['home'], 'an account known to be exhausted would only cut the call again');
  assert.equal(page.view()!.phase, 'ended');
  assert.equal(page.track().readyState, 'ended');
});

test('each account is tried once a call, so two exhausted ones never take turns', async (t) => {
  const page = await rig(t, [home, work]);
  await page.live();
  page.voice.tell(spent);
  await page.until(() => page.tried.length === 2 && page.view()?.phase === 'live', 'the next account');
  page.voice.tell(spent);
  await page.until(() => page.view()?.phase === 'ended', 'the end');
  assert.deepEqual(page.tried, ['home', 'work']);
  assert.equal(page.view()!.problem!.code, 'quota');
});

test('one account is no choice; an engine that declares none, or does not answer, starts as before', async (t) => {
  const page = await rig(t, [home]);
  await page.live();
  assert.deepEqual(page.tried, [null]);
  assert.equal(page.view()!.engine.account, null);
  page.control.stop();

  page.voice.engine.accounts = async () => { throw new Error('unreachable'); };
  await page.live();
  assert.deepEqual(page.tried, [null, null]);
  page.control.stop();

  delete page.voice.engine.accounts;
  await page.live();
  assert.deepEqual(page.tried, [null, null, null]);
  assert.deepEqual(page.infos, []);
});

test('a list that cannot be read does not drop the person’s choice: the engine checks it', async (t) => {
  const page = await rig(t, async () => { throw new Error('unreachable'); }, { work: 'account' });
  chooseAccount('rom', ENGINE, work);
  const problem = await page.ended();
  assert.deepEqual(page.tried, ['work']);
  assert.match(problem.message, /account chosen for your calls cannot be used/);
  assert.deepEqual(chosenAccount('rom', ENGINE), { id: 'work', label: 'Work' });
});
