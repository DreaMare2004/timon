#!/usr/bin/env node
/**
 * Installs one built package on the runner of its system, starts it with no
 * screen to look at, and checks that it really runs: the daemon answers
 * `/api/health` for the home it was given, and the window has loaded the
 * interface. The release workflow publishes nothing unless every package
 * passed (`smoke-packages.yml`); the nightly build runs the same check, so a
 * break shows up the morning after it lands, not on the day of a release.
 *
 *   node scripts/release/smoke-package.mjs --os <linux|mac|windows> --installers <dir>
 *                                          [--format <deb|appimage|pkg|nsis>] [--timeout <seconds>] [--logs <dir>]
 *
 * Without --format, every format of the system is checked in turn: the .deb
 * and the AppImage on Linux (the two the one-line installer picks from), the
 * .pkg on macOS, the setup program on Windows. The .dmg holds the same app as
 * the .pkg and is not installed.
 *
 *  1. installs the package as a user would, silently: `apt-get install` of
 *     the .deb, `installer -pkg` of the .pkg, the setup program with `/S` into
 *     a folder of the runner. The AppImage runs where it is;
 *  2. starts the installed app on a fresh home (`TIMON_HOME`, a temporary
 *     folder), as a first launch: no configuration, so the app starts its own
 *     daemon and opens the onboarding. On Linux with no display, Chromium's
 *     headless backend; the workflow gives it a virtual display instead;
 *  3. waits, until the deadline, for the ports the app picked
 *     (`desktop-bootstrap.json`), a `/api/health` that names Timon, this home
 *     and a packaged daemon, an interface port that answers, and the line the
 *     shell logs once its window has loaded the interface;
 *  4. stops the app and its children, and copies the home's logs into --logs
 *     for the workflow to keep when it failed.
 *
 * Runs on a disposable CI runner: it installs system-wide (sudo on Linux and
 * macOS). Refused inside a Timon mission, where it would install over the
 * user's own Timon.
 */
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const SYSTEMS = ['linux', 'mac', 'windows'];
export const FORMATS = { linux: ['deb', 'appimage'], mac: ['pkg'], windows: ['nsis'] };
const EXTENSIONS = { deb: '.deb', appimage: '.appimage', pkg: '.pkg', nsis: '.exe' };
/** Where each installer puts the app (electron-builder.yml: productName Timon, the deb's executable timon-desktop). */
export const DEB_EXECUTABLE = '/opt/Timon/timon-desktop';
export const MAC_EXECUTABLE = '/Applications/Timon.app/Contents/MacOS/Timon';
export const WINDOWS_EXECUTABLE = 'Timon.exe';
/** The line `desktop/src/main.ts` logs once the window has loaded the interface. */
export const LOADED_LINE = '[desktop] interface loaded: ';
/** The daemon's own id in `/api/health` (`desktop/src/health.ts`). */
export const SERVICE_ID = 'timon';
export const DEFAULT_TIMEOUT_S = 300;
const POLL_MS = 1_000;
const STOP_GRACE_MS = 15_000;
const USAGE = 'Usage: node scripts/release/smoke-package.mjs --os <linux|mac|windows> --installers <dir> [--format <deb|appimage|pkg|nsis>] [--timeout <seconds>] [--logs <dir>]';
const PREFIX = 'smoke: ';

export function parseArgs(args) {
  const opts = { os: '', installers: '', format: null, timeoutS: DEFAULT_TIMEOUT_S, logs: null };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!['--os', '--installers', '--format', '--timeout', '--logs'].includes(arg)) throw new Error(`Unexpected argument: ${arg}\n${USAGE}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value\n${USAGE}`);
    if (arg === '--os') opts.os = value;
    else if (arg === '--installers') opts.installers = resolve(value);
    else if (arg === '--format') opts.format = value;
    else if (arg === '--logs') opts.logs = resolve(value);
    else {
      if (!/^[1-9]\d{0,3}$/.test(value)) throw new Error('--timeout must be 1 to 9999 seconds');
      opts.timeoutS = Number(value);
    }
  }
  if (!SYSTEMS.includes(opts.os)) throw new Error(`--os must be one of ${SYSTEMS.join(', ')}\n${USAGE}`);
  if (!opts.installers) throw new Error(`--installers is required\n${USAGE}`);
  if (opts.format !== null && !FORMATS[opts.os].includes(opts.format)) throw new Error(`--format must be one of ${FORMATS[opts.os].join(', ')} on ${opts.os}`);
  return opts;
}

export const inMission = (env = process.env) => Boolean(env.TIMON_MISSION_ID);

/** The one installer of `format` in `dir`; none, or two, is an error: the smoke test must name what it checked. */
export function pickInstaller(dir, format) {
  if (!existsSync(dir)) throw new Error(`${dir} not found: download the build there first`);
  const extension = EXTENSIONS[format];
  const found = readdirSync(dir).filter((name) => name.toLowerCase().endsWith(extension)).sort();
  if (found.length === 0) throw new Error(`no ${extension} installer in ${dir}`);
  if (found.length > 1) throw new Error(`${found.length} ${extension} installers in ${dir} (${found.join(', ')}): the smoke test checks one`);
  return join(dir, found[0]);
}

/**
 * How `format` is installed and started: the install command (null when the
 * package runs where it is), the installed executable, the arguments and the
 * environment it needs.
 */
export function installPlan(format, installer, workDir) {
  switch (format) {
    case 'deb':
      // apt-get resolves the package's dependencies, which `dpkg -i` would not.
      return { install: ['sudo', ['apt-get', 'install', '-y', '--no-install-recommends', installer]], executable: DEB_EXECUTABLE, args: [], env: {} };
    case 'appimage':
      // No FUSE on the runner: the AppImage unpacks itself and runs. Its
      // sandbox helper cannot be setuid, so it runs as the launcher of the
      // AppImage's desktop entry starts it.
      return { install: null, executable: installer, args: ['--no-sandbox'], env: { APPIMAGE_EXTRACT_AND_RUN: '1' } };
    case 'pkg':
      return { install: ['sudo', ['installer', '-pkg', installer, '-target', '/']], executable: MAC_EXECUTABLE, args: [], env: {} };
    case 'nsis': {
      // NSIS reads /D= raw, as the last argument, with no quotes: a folder
      // with a space in it would be cut there.
      const target = join(workDir, 'app');
      if (/\s/.test(target)) throw new Error(`the install folder ${target} holds a space, which the setup program's /D= cannot take`);
      return { install: [installer, ['/S', `/D=${target}`]], executable: join(target, WINDOWS_EXECUTABLE), args: [], env: {} };
    }
    default:
      throw new Error(`unknown format ${format}`);
  }
}

/** Chromium's headless backend on Linux when there is no display; elsewhere the runner's own desktop. */
export function headlessArgs(os, env) {
  return os === 'linux' && !env.DISPLAY && !env.WAYLAND_DISPLAY
    ? ['--ozone-platform=headless', '--ozone-override-screen-size=1920,1080']
    : [];
}

/** The runner's environment for the app: none of the variables that would turn it into Node or point it elsewhere. */
export function launchEnv(env, home, extra = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(env)) {
    const upper = key.toUpperCase();
    if (upper.startsWith('TIMON_') || ['ELECTRON_RUN_AS_NODE', 'NODE_OPTIONS', 'ELECTRON_NO_ATTACH_CONSOLE'].includes(upper)) continue;
    clean[key] = value;
  }
  return { ...clean, ...extra, TIMON_HOME: home };
}

/** The daemon's instance for a home, as `desktop/src/service.ts` derives it. */
export const instanceId = (home) => createHash('sha256').update(resolve(home)).digest('hex').slice(0, 24);

/** The two ports a first launch picked (`desktop/src/bootstrap.ts`), or null until it has written them. */
export function readBootstrap(home) {
  const file = join(home, 'desktop-bootstrap.json');
  if (!existsSync(file)) return null;
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
  const port = (value) => (Number.isInteger(value) && value > 0 && value < 65536 ? value : null);
  const daemonPort = port(data?.daemonPort);
  const appPort = port(data?.appPort);
  return daemonPort && appPort ? { daemonPort, appPort } : null;
}

/** What `/api/health` must say: Timon, this home, a packaged daemon. A reason when it does not. */
export function healthVerdict(status, body, home) {
  if (status !== 200) return `answered ${status}`;
  if (!body || typeof body !== 'object') return 'answered something other than JSON';
  if (body.service !== SERVICE_ID) return `names ${JSON.stringify(body.service)}, not ${SERVICE_ID}`;
  if (body.instance !== instanceId(home)) return 'is the daemon of another home';
  if (body.packaged === false) return 'is not a packaged daemon';
  return null;
}

/** True once a desktop log of the home holds the line of a window that loaded the interface on `appPort`. */
export function interfaceLoaded(home, appPort) {
  const dir = join(home, 'tmp');
  if (!existsSync(dir)) return false;
  const wanted = `${LOADED_LINE}http://127.0.0.1:${appPort}`;
  for (const name of readdirSync(dir)) {
    if (!name.startsWith('desktop') || !name.endsWith('.log')) continue;
    let text = '';
    try { text = readFileSync(join(dir, name), 'utf8'); } catch { continue; }
    if (text.split(/\r?\n/).some((line) => line.includes(wanted))) return true;
  }
  return false;
}

/** The last lines of every log of the home, for a failure report. */
export function logTails(home, lines = 60) {
  const dir = join(home, 'tmp');
  if (!existsSync(dir)) return `(no log folder in ${home})`;
  const parts = [];
  for (const name of readdirSync(dir).filter((file) => file.endsWith('.log')).sort()) {
    let text = '';
    try { text = readFileSync(join(dir, name), 'utf8'); } catch { continue; }
    parts.push(`--- ${name} (last ${lines} lines)\n${text.split(/\r?\n/).slice(-lines).join('\n')}`);
  }
  return parts.length ? parts.join('\n') : `(no log in ${dir})`;
}

async function getJson(fetchImpl, url) {
  const response = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(3_000) });
  let body = null;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

async function answers(fetchImpl, url) {
  try {
    const response = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(3_000) });
    await response.arrayBuffer().catch(() => undefined);
    return response.status < 500;
  } catch { return false; }
}

const sleep = (ms) => new Promise((wake) => setTimeout(wake, ms));

/**
 * Waits until the started app passes every check, or fails with the first one
 * it never passed. `child` is the started process: its exit ends the wait.
 */
export async function waitForApp({ home, child, timeoutMs, fetch: fetchImpl = globalThis.fetch, now = Date.now, wait = sleep, say = () => {} }) {
  const deadline = now() + timeoutMs;
  let exited = null;
  child.once('exit', (code, signal) => { exited = { code, signal }; });
  const reached = { ports: null, health: null, ui: false, loaded: false };
  let lastHealth = 'did not answer';
  while (now() < deadline) {
    if (exited) throw new Error(`the app exited (code ${exited.code}, signal ${exited.signal}) before ${pending(reached)}`);
    if (!reached.ports) {
      reached.ports = readBootstrap(home);
      if (reached.ports) say(`ports: daemon ${reached.ports.daemonPort}, interface ${reached.ports.appPort}`);
    }
    if (reached.ports && !reached.health) {
      try {
        const { status, body } = await getJson(fetchImpl, `http://127.0.0.1:${reached.ports.daemonPort}/api/health`);
        const refusal = healthVerdict(status, body, home);
        if (refusal) lastHealth = refusal;
        else { reached.health = body; say(`the daemon answers /api/health (version ${body.version ?? 'unknown'})`); }
      } catch (error) { lastHealth = `did not answer (${error?.cause?.code ?? error?.name ?? 'error'})`; }
    }
    if (reached.health && !reached.ui) {
      reached.ui = await answers(fetchImpl, `http://127.0.0.1:${reached.ports.appPort}/`);
      if (reached.ui) say('the interface answers');
    }
    if (reached.ui && !reached.loaded) {
      reached.loaded = interfaceLoaded(home, reached.ports.appPort);
      if (reached.loaded) say('the window loaded the interface');
    }
    if (reached.loaded) return reached;
    await wait(POLL_MS);
  }
  const detail = reached.ports && !reached.health ? `: /api/health ${lastHealth}` : '';
  throw new Error(`no ${pending(reached)} within ${Math.round(timeoutMs / 1000)} s${detail}`);
}

function pending(reached) {
  if (!reached.ports) return 'ports written by the app (desktop-bootstrap.json)';
  if (!reached.health) return 'healthy daemon';
  if (!reached.ui) return 'answer from the interface';
  return 'window that loaded the interface';
}

function run(command, args, say) {
  say(`$ ${[command, ...args].join(' ')}`);
  const result = spawnSync(command, args, { stdio: 'inherit', timeout: 15 * 60_000, windowsHide: true });
  if (result.error) throw new Error(`${command} could not run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${command} ${args[0] ?? ''} ended with code ${result.status}`);
}

/** Stops the app and what it started: its process group on Linux and macOS, its process tree on Windows. */
async function stopApp(child, os, say) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const gone = new Promise((done) => child.once('exit', done));
  // The timer is cleared once the app is gone: left running, it would hold
  // the script for the whole grace period.
  const within = (ms) => new Promise((done) => {
    const timer = setTimeout(() => done(false), ms);
    void gone.then(() => { clearTimeout(timer); done(true); });
  });
  if (os === 'windows') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T'], { stdio: 'ignore', windowsHide: true }); // portability: Windows branch
    if (await within(STOP_GRACE_MS)) return;
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); // portability: Windows branch
  } else {
    // Detached at spawn: the group is the app's, never this script's.
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
    if (await within(STOP_GRACE_MS)) return;
    say('the app did not stop within 15 s: killed');
    try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
  }
  await within(5_000);
}

/** One format: install, start, check, stop. Throws with the reason and the logs' tails. */
export async function smokeFormat({ os, format, installers, timeoutS, logs, env = process.env }, { print = console.log, fetch: fetchImpl = globalThis.fetch } = {}) {
  const say = (text) => print(`${PREFIX}${os}/${format}: ${text}`);
  const installer = pickInstaller(installers, format);
  // The runner's own temporary folder when there is one: on Windows, the
  // system's is an 8.3 short path under the user's profile.
  const workDir = realpathSync(mkdtempSync(join(env.RUNNER_TEMP || tmpdir(), `timon-smoke-${format}-`)));
  const home = join(workDir, 'home');
  mkdirSync(home, { recursive: true });
  const plan = installPlan(format, installer, workDir);
  say(`installer ${installer}`);
  if (plan.install) run(plan.install[0], plan.install[1], say);
  if (format === 'appimage') chmodSync(plan.executable, 0o755);
  if (!existsSync(plan.executable)) throw new Error(`${plan.executable} is missing after the install`);
  const args = [...plan.args, ...headlessArgs(os, env)];
  say(`starting ${plan.executable}${args.length ? ` ${args.join(' ')}` : ''} on the home ${home}`);
  const child = spawn(plan.executable, args, {
    env: launchEnv(env, home, plan.env), cwd: workDir, stdio: ['ignore', 'pipe', 'pipe'], detached: os !== 'windows', windowsHide: false,
  });
  // The shell also writes its log into the home; the console is kept for a
  // crash before the log exists.
  const output = [];
  const keep = (chunk) => { output.push(String(chunk)); if (output.length > 400) output.shift(); };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  const started = Date.now();
  try {
    await waitForApp({ home, child, timeoutMs: timeoutS * 1000, fetch: fetchImpl, say });
    say(`passed in ${Math.round((Date.now() - started) / 1000)} s`);
  } catch (error) {
    throw new Error(`${os}/${format}: ${error.message}\n${logTails(home)}\n--- console of the app (last lines)\n${output.join('').split(/\r?\n/).slice(-60).join('\n')}`);
  } finally {
    await stopApp(child, os, say);
    // The daemon is spawned in its own process group with the app's stdout
    // and stderr: it can outlive the app and keep these pipes open, which
    // holds this script alive after the last format passed.
    child.stdout.destroy();
    child.stderr.destroy();
    if (logs) {
      const target = join(logs, format);
      mkdirSync(target, { recursive: true });
      if (existsSync(join(home, 'tmp'))) cpSync(join(home, 'tmp'), target, { recursive: true });
    }
    try { rmSync(workDir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* a file still held on Windows: the runner is disposable */ }
  }
}

export async function main(args = process.argv.slice(2), { env = process.env, print = console.log } = {}) {
  const opts = parseArgs(args);
  if (inMission(env)) throw new Error('Refused inside a Timon mission: the smoke test installs the package system-wide, over the Timon of this machine');
  const formats = opts.format ? [opts.format] : FORMATS[opts.os];
  for (const format of formats) await smokeFormat({ ...opts, format, env }, { print });
  print(`${PREFIX}${opts.os}: ${formats.join(', ')} installed, started, healthy, interface loaded`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  // Exits explicitly: a process the app left behind must not hold the job
  // until its timeout once the verdict is printed.
  main().then(
    () => process.exit(0),
    (error) => { console.error(`::error title=Package smoke test::${String(error.message).split('\n')[0]}`); console.error(error.message); process.exit(1); },
  );
}
