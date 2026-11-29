import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-everywhere-'));
const { connectEverywhere, disconnectEverywhere, everywhereStatus, EverywhereError } = await import('./everywhere.js');
const auto = await import('./autonomous.js');

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const chrome = { key: 'chrome' as const, name: 'Google Chrome', userDataDir: '/h/Library/Application Support/Google/Chrome', launcher: 'Google Chrome' };
const files = new Map<string, string>();
const io = {
  detected: (b: { key: string }) => b.key === 'chrome',
  readFile: (p: string) => files.get(p) ?? null,
  writeFile: (p: string, c: string) => { files.set(p, c); },
  removeFile: (p: string) => { files.delete(p); },
  regGet: async () => null, regSet: async () => {}, regDelete: async () => {},
};
const env: NodeJS.ProcessEnv = {};
const ctx = { platform: 'darwin' as const, home: '/h', env };

test('no store id: the status says so, and nothing is written', async () => {
  assert.deepEqual(await everywhereStatus({ ctx, io }), { available: false, placed: false, browsers: [] });
  await assert.rejects(connectEverywhere('u', { ctx, io }), (e: unknown) => e instanceof EverywhereError && e.code === 'no_store_id');
  assert.equal(files.size, 0);
});

test('with a store id: the entry is written for each profile\'s browser, the unconnected profiles are watched, and removal is clean', async () => {
  env.TIMON_CHROME_WEB_STORE_ID = ID;
  const installed = new Set<string>();
  const opened: Array<string | undefined> = [];
  auto.setProfileHost({
    list: () => [{ browser: chrome, dir: 'Default', name: 'Home', email: '' }],
    find: () => null,
    open: async (_p, url) => { opened.push(url); },
    installed: (p) => installed.has(p.dir),
  });
  try {
    const result = await connectEverywhere('u', { ctx, io, watchMs: 400, pollMs: 20 });
    assert.equal(result.placed, true);
    assert.equal(result.profiles, 1);
    assert.deepEqual(opened, [], 'no install page is opened: the browser offers the extension itself');
    assert.deepEqual([...files.keys()], [`${chrome.userDataDir}/External Extensions/${ID}.json`]);
    // The person never enables it here: the watching ends on its own, the row can still be retried by hand.
    await result.watching;
    assert.equal(auto.profileSetupList('u')[0]!.failed, 'timeout');
    assert.equal((await disconnectEverywhere({ ctx, io })).placed, false);
    assert.equal(files.size, 0);
  } finally {
    auto.resetAutonomous();
    auto.setProfileHost(null);
    delete env.TIMON_CHROME_WEB_STORE_ID;
  }
});
