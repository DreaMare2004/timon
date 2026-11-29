import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DEB_EXECUTABLE, LOADED_LINE, MAC_EXECUTABLE, FORMATS, headlessArgs, healthVerdict, installPlan, instanceId, interfaceLoaded,
  launchEnv, logTails, main, parseArgs, pickInstaller, readBootstrap, smokeFormat, waitForApp,
} from './smoke-package.mjs';

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'smoke-package-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the arguments: one system, its formats only, a bounded timeout', () => {
  const opts = parseArgs(['--os', 'linux', '--installers', 'out', '--timeout', '120']);
  assert.equal(opts.os, 'linux');
  assert.equal(opts.timeoutS, 120);
  assert.equal(opts.format, null);
  assert.deepEqual(FORMATS, { linux: ['deb', 'appimage'], mac: ['pkg'], windows: ['nsis'] });
  assert.throws(() => parseArgs(['--os', 'bsd', '--installers', 'out']), /--os must be one of/);
  assert.throws(() => parseArgs(['--os', 'mac', '--installers', 'out', '--format', 'deb']), /--format must be one of pkg on mac/);
  assert.throws(() => parseArgs(['--os', 'mac']), /--installers is required/);
  assert.throws(() => parseArgs(['--os', 'mac', '--installers', 'out', '--timeout', '0']), /--timeout/);
  assert.throws(() => parseArgs(['--os', 'mac', '--installers', '--timeout']), /requires a value/);
  assert.throws(() => parseArgs(['--os', 'mac', '--installers', 'out', '--keep']), /Unexpected argument/);
});

test('one installer per format, found whatever its case, two refused', (t) => {
  const dir = scratch(t);
  assert.throws(() => pickInstaller(join(dir, 'missing'), 'deb'), /not found/);
  assert.throws(() => pickInstaller(dir, 'deb'), /no \.deb installer/);
  writeFileSync(join(dir, 'Timon-0.1.13.AppImage'), 'x');
  writeFileSync(join(dir, 'timon-desktop_0.1.13_amd64.deb'), 'x');
  writeFileSync(join(dir, 'SHA256SUMS'), 'x');
  assert.equal(pickInstaller(dir, 'appimage'), join(dir, 'Timon-0.1.13.AppImage'));
  assert.equal(pickInstaller(dir, 'deb'), join(dir, 'timon-desktop_0.1.13_amd64.deb'));
  writeFileSync(join(dir, 'other.deb'), 'x');
  assert.throws(() => pickInstaller(dir, 'deb'), /2 \.deb installers/);
});

test('each format installs as a user would, and starts the installed app', () => {
  const deb = installPlan('deb', '/r/timon.deb', '/w');
  assert.deepEqual(deb.install, ['sudo', ['apt-get', 'install', '-y', '--no-install-recommends', '/r/timon.deb']]);
  assert.equal(deb.executable, DEB_EXECUTABLE);
  const pkg = installPlan('pkg', '/r/Timon.pkg', '/w');
  assert.deepEqual(pkg.install, ['sudo', ['installer', '-pkg', '/r/Timon.pkg', '-target', '/']]);
  assert.equal(pkg.executable, MAC_EXECUTABLE);
  const appimage = installPlan('appimage', '/r/Timon.AppImage', '/w');
  assert.equal(appimage.install, null);
  assert.equal(appimage.executable, '/r/Timon.AppImage');
  assert.deepEqual(appimage.args, ['--no-sandbox']);
  assert.equal(appimage.env.APPIMAGE_EXTRACT_AND_RUN, '1');
  const nsis = installPlan('nsis', 'D:\\r\\Timon Setup.exe', join('D:', 'w'));
  assert.equal(nsis.install[0], 'D:\\r\\Timon Setup.exe');
  assert.deepEqual(nsis.install[1], ['/S', `/D=${join('D:', 'w', 'app')}`]);
  assert.equal(nsis.executable, join('D:', 'w', 'app', 'Timon.exe'));
  assert.throws(() => installPlan('nsis', 'setup.exe', join('C:', 'Program Files')), /holds a space/);
});

test('no screen: the headless backend on Linux only, and the app gets a clean environment on its own home', () => {
  assert.deepEqual(headlessArgs('linux', {}), ['--ozone-platform=headless', '--ozone-override-screen-size=1920,1080']);
  assert.deepEqual(headlessArgs('linux', { DISPLAY: ':99' }), []);
  assert.deepEqual(headlessArgs('mac', {}), []);
  const env = launchEnv({ PATH: '/bin', TIMON_HOME: '/real', TIMON_MISSION_ID: 'm', ELECTRON_RUN_AS_NODE: '1', NODE_OPTIONS: '--x', node_options: '--y' }, '/smoke/home', { APPIMAGE_EXTRACT_AND_RUN: '1' });
  assert.deepEqual(env, { PATH: '/bin', APPIMAGE_EXTRACT_AND_RUN: '1', TIMON_HOME: '/smoke/home' });
});

test('the ports come from the bootstrap file, once it holds two valid ones', (t) => {
  const home = scratch(t);
  assert.equal(readBootstrap(home), null);
  writeFileSync(join(home, 'desktop-bootstrap.json'), '{"daemonPort":');
  assert.equal(readBootstrap(home), null);
  writeFileSync(join(home, 'desktop-bootstrap.json'), JSON.stringify({ daemonPort: 3001, appPort: 0 }));
  assert.equal(readBootstrap(home), null);
  writeFileSync(join(home, 'desktop-bootstrap.json'), JSON.stringify({ daemonPort: 3001, appPort: 3100 }));
  assert.deepEqual(readBootstrap(home), { daemonPort: 3001, appPort: 3100 });
});

test('a healthy daemon names Timon, this home, and a packaged build', () => {
  const home = join(tmpdir(), 'smoke-home');
  const ok = { service: 'timon', instance: instanceId(home), packaged: true };
  assert.equal(healthVerdict(200, ok, home), null);
  assert.equal(healthVerdict(200, { ...ok, packaged: undefined }, home), null, 'a daemon before 0.1.6 does not say');
  assert.match(healthVerdict(401, ok, home), /answered 401/);
  assert.match(healthVerdict(200, null, home), /other than JSON/);
  assert.match(healthVerdict(200, { ...ok, service: 'other' }, home), /names "other"/);
  assert.match(healthVerdict(200, { ...ok, instance: instanceId(join(tmpdir(), 'other')) }, home), /another home/);
  assert.match(healthVerdict(200, { ...ok, packaged: false }, home), /not a packaged daemon/);
});

test('the window counts as open once a desktop log holds the line for this interface port', (t) => {
  const home = scratch(t);
  assert.equal(interfaceLoaded(home, 3100), false);
  mkdirSync(join(home, 'tmp'));
  writeFileSync(join(home, 'tmp', 'daemon-2026-11-29.log'), `${LOADED_LINE}http://127.0.0.1:3100\n`);
  assert.equal(interfaceLoaded(home, 3100), false, 'only the desktop log counts');
  writeFileSync(join(home, 'tmp', 'desktop-2026-11-29.log'), `[10:00:00] ${LOADED_LINE}http://127.0.0.1:3999\r\n`);
  assert.equal(interfaceLoaded(home, 3100), false, 'another port is not this interface');
  writeFileSync(join(home, 'tmp', 'desktop-2026-11-29.log'), `[10:00:00] ${LOADED_LINE}http://127.0.0.1:3100\r\n`);
  assert.equal(interfaceLoaded(home, 3100), true);
  assert.match(logTails(home), /--- desktop-2026-11-29\.log/);
});

/** A started app, as far as the wait sees it: files in its home and answers on its ports. */
function fakeApp(home, script) {
  const child = new EventEmitter();
  let clock = 0;
  let step = 0;
  const fetchImpl = async (url) => {
    const { port, pathname } = new URL(url);
    if (port === '3001' && pathname === '/api/health') {
      if (step < script.healthyAt) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } });
      return Response.json(script.health ?? { service: 'timon', instance: instanceId(home), packaged: true, version: '0.1.13' });
    }
    if (port === '3100') return new Response('<html></html>', { status: 200 });
    throw new Error(`unexpected ${url}`);
  };
  const wait = async (ms) => {
    clock += ms;
    step++;
    if (step === script.portsAt) writeFileSync(join(home, 'desktop-bootstrap.json'), JSON.stringify({ daemonPort: 3001, appPort: 3100 }));
    if (step === script.loadedAt) {
      mkdirSync(join(home, 'tmp'), { recursive: true });
      writeFileSync(join(home, 'tmp', 'desktop-2026-11-29.log'), `${LOADED_LINE}http://127.0.0.1:3100\n`);
    }
    if (step === script.exitAt) child.emit('exit', 1, null);
  };
  return { child, fetch: fetchImpl, wait, now: () => clock };
}

test('the wait passes once the ports, the health, the interface and the loaded window are there, in that order', async (t) => {
  const home = scratch(t);
  const app = fakeApp(home, { portsAt: 2, healthyAt: 4, loadedAt: 6 });
  const said = [];
  const reached = await waitForApp({ home, child: app.child, timeoutMs: 60_000, fetch: app.fetch, wait: app.wait, now: app.now, say: (line) => said.push(line) });
  assert.deepEqual(reached.ports, { daemonPort: 3001, appPort: 3100 });
  assert.equal(reached.loaded, true);
  assert.deepEqual(said, ['ports: daemon 3001, interface 3100', 'the daemon answers /api/health (version 0.1.13)', 'the interface answers', 'the window loaded the interface']);
});

test('an app that exits fails the wait at once, naming what it never reached', async (t) => {
  const home = scratch(t);
  const app = fakeApp(home, { portsAt: 1, healthyAt: 99, exitAt: 3 });
  await assert.rejects(waitForApp({ home, child: app.child, timeoutMs: 60_000, fetch: app.fetch, wait: app.wait, now: app.now }),
    /the app exited \(code 1, signal null\) before healthy daemon/);
});

test('the deadline fails the wait with the last health refusal', async (t) => {
  const home = scratch(t);
  const app = fakeApp(home, { portsAt: 1, healthyAt: 0, health: { service: 'timon', instance: 'someone-else' } });
  await assert.rejects(waitForApp({ home, child: app.child, timeoutMs: 10_000, fetch: app.fetch, wait: app.wait, now: app.now }),
    /no healthy daemon within 10 s: \/api\/health is the daemon of another home/);
  const silent = scratch(t);
  const never = fakeApp(silent, { healthyAt: 99 });
  await assert.rejects(waitForApp({ home: silent, child: never.child, timeoutMs: 5_000, fetch: never.fetch, wait: never.wait, now: never.now }),
    /no ports written by the app \(desktop-bootstrap\.json\) within 5 s/);
  const unloaded = scratch(t);
  const noWindow = fakeApp(unloaded, { portsAt: 1, healthyAt: 0 });
  await assert.rejects(waitForApp({ home: unloaded, child: noWindow.child, timeoutMs: 5_000, fetch: noWindow.fetch, wait: noWindow.wait, now: noWindow.now }),
    /no window that loaded the interface within 5 s/);
});

test('refused inside a Timon mission: it installs over the machine\'s Timon', async () => {
  await assert.rejects(main(['--os', 'linux', '--installers', 'out'], { env: { TIMON_MISSION_ID: 'm' }, print: () => {} }), /Refused inside a Timon mission/);
});

// A stand-in for the AppImage: a real process that does what a first launch
// does (ports file, health, interface, the loaded line), then waits to be stopped.
const FAKE_APP = `#!/usr/bin/env node
const { createHash } = require('node:crypto');
const { createServer } = require('node:http');
const { mkdirSync, writeFileSync, appendFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const home = process.env.TIMON_HOME;
const instance = createHash('sha256').update(resolve(home)).digest('hex').slice(0, 24);
const healthy = process.argv.includes('--no-sandbox') && process.env.APPIMAGE_EXTRACT_AND_RUN === '1';
const daemon = createServer((req, res) => {
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ service: 'timon', instance: healthy ? instance : 'wrong', packaged: true, version: '0.0.1' }));
}).listen(0, '127.0.0.1', () => {
  const ui = createServer((req, res) => res.end('<html></html>')).listen(0, '127.0.0.1', () => {
    writeFileSync(join(home, 'desktop-bootstrap.json'), JSON.stringify({ daemonPort: daemon.address().port, appPort: ui.address().port }));
    mkdirSync(join(home, 'tmp'), { recursive: true });
    appendFileSync(join(home, 'tmp', 'desktop-2026-11-29.log'), '[desktop] interface loaded: http://127.0.0.1:' + ui.address().port + '\\n');
  });
});
process.on('SIGTERM', () => { appendFileSync(join(process.env.STOPPED_MARK), 'stopped'); process.exit(0); });
`;

test('a real start: the app is launched on a fresh home, checked, then stopped with its process group', { skip: process.platform === 'win32' && 'POSIX process groups' }, async (t) => {
  const dir = scratch(t);
  const installers = join(dir, 'installers');
  mkdirSync(installers);
  writeFileSync(join(installers, 'Fake.AppImage'), FAKE_APP);
  const runnerTemp = join(dir, 'runner');
  mkdirSync(runnerTemp);
  const mark = join(dir, 'stopped');
  const logs = join(dir, 'logs');
  const said = [];
  await smokeFormat({ os: 'linux', format: 'appimage', installers, timeoutS: 60, logs, env: { ...process.env, DISPLAY: ':0', RUNNER_TEMP: runnerTemp, STOPPED_MARK: mark, TIMON_HOME: '/never' } }, { print: (line) => said.push(line) });
  assert.ok(said.some((line) => /linux\/appimage: passed in \d+ s/.test(line)), said.join('\n'));
  assert.ok(existsSync(mark), 'the app got SIGTERM');
  assert.deepEqual(readdirSync(join(logs, 'appimage')), ['desktop-2026-11-29.log']);
  assert.deepEqual(readdirSync(runnerTemp), [], 'the work folder is removed');
});
