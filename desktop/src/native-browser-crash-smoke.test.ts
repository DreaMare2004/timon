import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Script } from 'node:vm';
import { writeEngine } from './native-browser-smoke.fixture.js';
import { smokeArgs, smokeElectron, smokeEnv } from './electron-binary.fixture.js';

/** Opt-in because this starts a real Electron process, even though all its windows stay hidden. */
test('real Chromium: a tab whose renderer is killed fails its waiting command at once and comes back by itself', {
  skip: process.env.TIMON_ELECTRON_SMOKE !== '1', timeout: 45_000,
}, async () => {
  const root = await mkdtemp(join(tmpdir(), 'timon-native-browser-crash-smoke-'));
  try {
    await writeEngine(root);
    const smoke = `
const { app } = require('electron');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { join } = require('node:path');
const home = process.env.TIMON_HOME;
app.setPath('userData', join(home, 'shell'));
app.on('window-all-closed', () => {});
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const fail = error => { require('node:fs').writeSync(2, String(error?.stack ?? error) + '\\n'); app.exit(1); };
process.on('unhandledRejection', fail);
(async () => {
  await app.whenReady();
  app.dock?.hide();
  const { NativeBrowserEngine } = await import('./native-browser.js');
  const engine = new NativeBrowserEngine(home);
  const server = createServer((_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><title>Crash</title><p id="alive">alive</p>'); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const command = (action, params = {}) => engine.command({ profileId: 'crash', action, ...params });
  const evaluate = async expression => (await command('evaluate', { expression })).result;
  const alive = async () => {
    for (let i = 0; i < 100; i++) {
      try { if (await evaluate('!!document.getElementById("alive")')) return; } catch {}
      await delay(50);
    }
    throw new Error('The page never came back');
  };
  try {
    await command('start');
    await command('navigate', { url });
    await alive();
    await evaluate('window.marker = 1; true');
    // A command the renderer will never answer, cut by the crash rather than by its own timeout.
    const waiting = evaluate('new Promise(() => {})');
    await delay(200);
    const crashedAt = Date.now();
    engine.mediaSource('crash').webContents.forcefullyCrashRenderer();
    await assert.rejects(waiting, /crashed and is reloading/);
    assert.ok(Date.now() - crashedAt < 3000, 'the waiting command fails at once, not after its timeout');
    await alive();
    assert.equal(await evaluate('window.marker ?? null'), null, 'the tab reloaded a fresh document');
    const screenshot = await command('screenshot');
    assert.ok(screenshot.data.length > 100, 'the reloaded tab paints again');
    console.log('NATIVE_BROWSER_CRASH_SMOKE_OK');
  } finally {
    await engine.close();
    await new Promise(resolve => server.close(resolve));
  }
  app.exit(0);
})().catch(fail);
`;
    new Script(smoke, { filename: 'smoke.cjs' });
    await writeFile(join(root, 'smoke.cjs'), smoke);
    const env = { ...process.env, TIMON_HOME: root };
    delete env.ELECTRON_RUN_AS_NODE;
    const { stdout } = await promisify(execFile)(smokeElectron(), smokeArgs(join(root, 'smoke.cjs')), { env: smokeEnv(env), timeout: 30_000, killSignal: 'SIGKILL' })
      .catch((error) => { throw new Error(`Electron smoke failed (${error.code ?? error.signal}): ${error.stdout}\n${error.stderr}`); });
    assert.match(stdout, /NATIVE_BROWSER_CRASH_SMOKE_OK/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
