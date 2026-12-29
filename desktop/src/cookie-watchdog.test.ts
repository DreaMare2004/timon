import assert from 'node:assert/strict';
import test from 'node:test';
import { COOKIE_WATCHDOG_COOLDOWN_MS, startCookieWatchdog, type CookieWatchdogDeps } from './cookie-watchdog.js';

function watchdog(overrides: Partial<CookieWatchdogDeps> & { probe: CookieWatchdogDeps['probe'] }) {
  const lines: string[] = [];
  let relaunches = 0;
  const dog = startCookieWatchdog({
    relaunch: () => { relaunches += 1; }, log: (line) => lines.push(line), intervalMs: 3_600_000, timeoutMs: 20, ...overrides,
  });
  return { dog, lines, relaunches: () => relaunches };
}

const stuck = (): Promise<unknown> => new Promise(() => {});

test('a store that answers never relaunches the shell', async () => {
  const { dog, relaunches } = watchdog({ probe: () => Promise.resolve([]) });
  for (let i = 0; i < 5; i += 1) assert.equal(await dog.tick(), 'ok');
  assert.equal(relaunches(), 0);
  dog.stop();
});

test('two missed probes in a row relaunch once, one is not enough', async () => {
  const { dog, relaunches, lines } = watchdog({ probe: stuck });
  assert.equal(await dog.tick(), 'failed');
  assert.equal(relaunches(), 0);
  assert.equal(await dog.tick(), 'relaunched');
  assert.equal(relaunches(), 1);
  assert.equal(await dog.tick(), 'skipped', 'nothing is probed after the relaunch was asked for');
  assert.equal(relaunches(), 1);
  assert.match(lines.join('\n'), /probe 1\/2 failed .*the cookie store did not answer within 20 ms/);
});

test('a slow answer between two failures resets the count', async () => {
  let call = 0;
  const { dog, relaunches } = watchdog({ probe: () => (++call === 2 ? Promise.resolve([]) : stuck()) });
  assert.equal(await dog.tick(), 'failed');
  assert.equal(await dog.tick(), 'ok');
  assert.equal(await dog.tick(), 'failed');
  assert.equal(relaunches(), 0);
  dog.stop();
});

test('a store that refuses counts like one that does not answer', async () => {
  const { dog, relaunches } = watchdog({ probe: () => Promise.reject(new Error('network service crashed')) });
  await dog.tick();
  assert.equal(await dog.tick(), 'relaunched');
  assert.equal(relaunches(), 1);
});

/** A relaunched shell whose store and clock the test drives: each tick comes `afterMs` later, on a store that answers or not. */
function relaunchedShell(cooldownMs?: number) {
  let time = 1_000_000;
  let healthy = true;
  const shell = watchdog({
    probe: () => (healthy ? Promise.resolve([]) : stuck()), alreadyRelaunched: true, now: () => time, cooldownMs,
  });
  const tick = (answers: boolean, afterMs = 0) => { healthy = answers; time += afterMs; return shell.dog.tick(); };
  return { ...shell, tick };
}

test('right after a relaunch the same fault is reported, not relaunched again', async () => {
  const { dog, relaunches, lines } = watchdog({ probe: stuck, alreadyRelaunched: true });
  assert.equal(await dog.tick(), 'failed');
  assert.equal(await dog.tick(), 'reported');
  assert.equal(await dog.tick(), 'skipped');
  assert.equal(relaunches(), 0);
  assert.match(lines.join('\n'), /still stuck after a relaunch/);
});

test('a store healthy for the whole cooldown after a relaunch earns a new relaunch', async () => {
  const { tick, relaunches, lines } = relaunchedShell();
  assert.equal(await tick(true), 'ok');
  for (let i = 0; i < 20; i += 1) assert.equal(await tick(true, COOKIE_WATCHDOG_COOLDOWN_MS / 20), 'ok');
  assert.equal(lines.filter((line) => line.includes('stayed healthy since the relaunch')).length, 1);
  assert.equal(await tick(false, 30_000), 'failed');
  assert.equal(await tick(false, 30_000), 'relaunched');
  assert.equal(relaunches(), 1);
});

test('a store healthy for less than the cooldown is still only reported', async () => {
  const { tick, relaunches } = relaunchedShell(1_000);
  assert.equal(await tick(true), 'ok');
  assert.equal(await tick(true, 999), 'ok');
  assert.equal(await tick(false, 1), 'failed');
  assert.equal(await tick(false, 1_000), 'reported', 'the time spent stuck does not count');
  assert.equal(relaunches(), 0);
});

test('one missed probe restarts the cooldown', async () => {
  const { tick, relaunches } = relaunchedShell(1_000);
  assert.equal(await tick(true), 'ok');
  assert.equal(await tick(true, 900), 'ok');
  assert.equal(await tick(false, 50), 'failed');
  assert.equal(await tick(true, 50), 'ok');
  assert.equal(await tick(true, 900), 'ok', '1900 ms after the first healthy probe, 900 ms after the miss');
  assert.equal(await tick(false, 50), 'failed');
  assert.equal(await tick(false, 50), 'reported');
  assert.equal(relaunches(), 0);
});

test('nothing is probed while a quit, an update or an uninstall is under way', async () => {
  let probes = 0;
  let paused = true;
  const { dog } = watchdog({ probe: () => { probes += 1; return stuck(); }, paused: () => paused });
  assert.equal(await dog.tick(), 'skipped');
  assert.equal(probes, 0);
  paused = false;
  assert.equal(await dog.tick(), 'failed');
  dog.stop();
});

test('probes never overlap', async () => {
  let probes = 0;
  const { dog } = watchdog({ probe: () => { probes += 1; return stuck(); }, timeoutMs: 50 });
  const [first, second] = await Promise.all([dog.tick(), dog.tick()]);
  assert.deepEqual([first, second].sort(), ['failed', 'skipped']);
  assert.equal(probes, 1);
  dog.stop();
});

test('the timer probes on its own and stops when asked', async () => {
  let probes = 0;
  const dog = startCookieWatchdog({ probe: () => { probes += 1; return Promise.resolve(); }, relaunch: () => {}, log: () => {}, intervalMs: 10 });
  await new Promise((resolve) => setTimeout(resolve, 80));
  dog.stop();
  const seen = probes;
  assert.ok(seen >= 2, `probed ${seen} time(s)`);
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(probes, seen);
});
