/**
 * The Chromium browsers installed on the machine, their profiles, and how to open a closed one.
 *
 * Why the daemon does this and not the mission: a mission is fenced (no write outside its folders, no window
 * of its own), and only this layer may start a binary. An agent that needs a profile which is closed asks the
 * daemon (`switch_profile`, or any Chrome tool aimed at that profile) and the daemon opens it, then waits for
 * the Timon extension of that profile to connect.
 *
 * Three jobs, all pure except the two that touch the disk or start a process:
 *  - `listChromeProfiles`: reads each browser's `Local State` (`profile.info_cache`: folder → name, account);
 *  - `findProfileOfKey`: the extension keeps a random key in its storage, which Chrome writes under
 *    `<profile>/Local Extension Settings/<extension id>/`; finding it there tells which folder a pairing is;
 *  - `chromeLaunchCommand` / `openChromeProfile`: the command that opens a profile, per system.
 *
 * Windows, and a macOS LaunchDaemon, run outside the user's desktop: a window started from there is invisible
 * or refused. The command is then aimed at the user's own session (`launchctl asuser` on macOS, a one-shot
 * interactive scheduled task on Windows). Linux needs the display variables of the user's session.
 */
import { execFile, spawn } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix, win32 } from 'node:path';
import { detectDesktopSession, type DesktopSession } from './desktop-session.js';

export type ChromeFlavourKey =
  | 'chrome' | 'chrome-beta' | 'chrome-dev' | 'chrome-canary' | 'chrome-for-testing' | 'chromium' | 'brave' | 'edge' | 'vivaldi' | 'arc';

export type ChromeBrowser = {
  key: ChromeFlavourKey;
  /** Shown to the person and to the agent. */
  name: string;
  /** The folder holding `Local State` and the profile folders. */
  userDataDir: string;
  /** macOS application name for `open -a`; Linux executable; Windows App Paths name. */
  launcher: string;
  /** Flags every launch needs: a user-data folder that is not the browser's default, a test extension. */
  extraArgs?: string[];
};

export type ChromeProfile = {
  browser: ChromeBrowser;
  /** The profile's folder name inside the user-data folder ("Default", "Profile 2"). */
  dir: string;
  name: string;
  email: string;
};

export type ChromeEnv = {
  platform: NodeJS.Platform;
  home: string;
  env: NodeJS.ProcessEnv;
};

const realEnv = (): ChromeEnv => ({ platform: process.platform, home: homedir(), env: process.env });

type Row = [key: ChromeFlavourKey, name: string, dataDir: string, launcher: string];

const DARWIN: Row[] = [
  ['chrome', 'Google Chrome', 'Google/Chrome', 'Google Chrome'],
  ['chrome-beta', 'Chrome Beta', 'Google/Chrome Beta', 'Google Chrome Beta'],
  ['chrome-dev', 'Chrome Dev', 'Google/Chrome Dev', 'Google Chrome Dev'],
  ['chrome-canary', 'Chrome Canary', 'Google/Chrome Canary', 'Google Chrome Canary'],
  ['chrome-for-testing', 'Chrome for Testing', 'Google/Chrome for Testing', 'Google Chrome for Testing'],
  ['chromium', 'Chromium', 'Chromium', 'Chromium'],
  ['brave', 'Brave', 'BraveSoftware/Brave-Browser', 'Brave Browser'],
  ['edge', 'Microsoft Edge', 'Microsoft Edge', 'Microsoft Edge'],
  ['vivaldi', 'Vivaldi', 'Vivaldi', 'Vivaldi'],
  ['arc', 'Arc', 'Arc/User Data', 'Arc'],
];
const LINUX: Row[] = [
  ['chrome', 'Google Chrome', 'google-chrome', 'google-chrome'],
  ['chrome-beta', 'Chrome Beta', 'google-chrome-beta', 'google-chrome-beta'],
  ['chrome-dev', 'Chrome Dev', 'google-chrome-unstable', 'google-chrome-unstable'],
  ['chromium', 'Chromium', 'chromium', 'chromium'],
  ['brave', 'Brave', 'BraveSoftware/Brave-Browser', 'brave-browser'],
  ['edge', 'Microsoft Edge', 'microsoft-edge', 'microsoft-edge'],
  ['vivaldi', 'Vivaldi', 'vivaldi', 'vivaldi'],
];
// The last column is the executable name the "App Paths" registry resolves through `start`.
const WINDOWS: Row[] = [
  ['chrome', 'Google Chrome', 'Google/Chrome/User Data', 'chrome'],
  ['chrome-beta', 'Chrome Beta', 'Google/Chrome Beta/User Data', 'chrome'],
  ['chrome-canary', 'Chrome Canary', 'Google/Chrome SxS/User Data', 'chrome'],
  ['chromium', 'Chromium', 'Chromium/User Data', 'chromium'],
  ['brave', 'Brave', 'BraveSoftware/Brave-Browser/User Data', 'brave'],
  ['edge', 'Microsoft Edge', 'Microsoft/Edge/User Data', 'msedge'],
  ['vivaldi', 'Vivaldi', 'Vivaldi/User Data', 'vivaldi'],
];

/** The known browsers for one system, with the folder each keeps its profiles in. Whether they exist is not checked here. */
export function chromeBrowsers(ctx: ChromeEnv = realEnv()): ChromeBrowser[] {
  const rows = (list: Row[], base: string, join_: (...p: string[]) => string): ChromeBrowser[] =>
    list.map(([key, name, dir, launcher]) => ({ key, name, userDataDir: join_(base, ...dir.split('/')), launcher }));
  if (ctx.platform === 'darwin') return rows(DARWIN, posix.join(ctx.home, 'Library', 'Application Support'), posix.join);
  if (ctx.platform === 'win32') {
    const local = ctx.env.LOCALAPPDATA || win32.join(ctx.home, 'AppData', 'Local');
    return rows(WINDOWS, local, win32.join);
  }
  return rows(LINUX, ctx.env.XDG_CONFIG_HOME || posix.join(ctx.home, '.config'), posix.join);
}

/** What `Local State` says about the profiles: folder → name and signed-in account. Unreadable file: nothing. */
export function profilesOfState(browser: ChromeBrowser, stateText: string): ChromeProfile[] {
  let state: unknown;
  try { state = JSON.parse(stateText); } catch { return []; }
  const cache = (state as { profile?: { info_cache?: unknown } } | null)?.profile?.info_cache;
  if (!cache || typeof cache !== 'object') return [];
  const rows: ChromeProfile[] = [];
  for (const [dir, info] of Object.entries(cache as Record<string, unknown>)) {
    // A profile folder is one name, never a path: it is joined to the user-data folder and handed to a command line.
    if (!/^[\w .-]{1,64}$/.test(dir) || dir.startsWith('.')) continue;
    const rec = (info && typeof info === 'object' ? info : {}) as { name?: unknown; user_name?: unknown };
    rows.push({
      browser, dir,
      name: typeof rec.name === 'string' && rec.name ? rec.name.slice(0, 100) : dir,
      email: typeof rec.user_name === 'string' ? rec.user_name.slice(0, 200) : '',
    });
  }
  return rows;
}

export type ProfileFs = {
  readText(file: string): string | null;
  list(dir: string): string[];
  readBytes(file: string): Buffer | null;
};

export const diskProfileFs: ProfileFs = {
  readText: (file) => { try { return readFileSync(file, 'utf8'); } catch { return null; } },
  list: (dir) => { try { return readdirSync(dir); } catch { return []; } },
  readBytes: (file) => {
    try {
      // The storage files are small; a huge one is not an extension's key-value log.
      if (statSync(file).size > 64 * 1024 * 1024) return null;
      return readFileSync(file);
    } catch { return null; }
  },
};

/** Every profile of every browser installed. `TIMON_CHROME_USER_DATA_DIRS` replaces the list (tests, portable installs). */
export function listChromeProfiles(ctx: ChromeEnv = realEnv(), fs: ProfileFs = diskProfileFs, browsers: ChromeBrowser[] = chromeBrowsersFor(ctx)): ChromeProfile[] {
  const pathJoin = ctx.platform === 'win32' ? win32.join : posix.join;
  return browsers.flatMap((browser) => {
    const text = fs.readText(pathJoin(browser.userDataDir, 'Local State'));
    return text === null ? [] : profilesOfState(browser, text);
  });
}

/** The browsers to look at: the override from the environment, else the known list for this system. */
export function chromeBrowsersFor(ctx: ChromeEnv = realEnv()): ChromeBrowser[] {
  const override = ctx.env.TIMON_CHROME_USER_DATA_DIRS;
  if (!override) return chromeBrowsers(ctx);
  const sep = ctx.platform === 'win32' ? ';' : ':';
  const extra = parseArgs(ctx.env.TIMON_CHROME_LAUNCH_ARGS);
  return override.split(sep).filter((dir) => dir && !/["\r\n\0]/.test(dir)).map((dir, i) => ({
    key: 'chrome-for-testing' as const, name: i === 0 ? 'Chrome for Testing' : `Chrome for Testing ${i + 1}`, userDataDir: dir,
    launcher: ctx.env.TIMON_CHROME_LAUNCHER || 'Google Chrome for Testing',
    // The folder is not the browser's default, so the launch has to name it.
    extraArgs: [`--user-data-dir=${dir}`, ...extra],
  }));
}

/** `TIMON_CHROME_LAUNCH_ARGS` is a JSON array of strings; anything else is ignored. */
function parseArgs(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) && value.every((v) => typeof v === 'string' && v.length < 1000 && !/["\r\n\0]/.test(v)) ? value.slice(0, 20) : [];
  } catch { return []; }
}

/**
 * The profile whose extension storage holds `key`: the random key the Timon extension keeps in its own storage.
 * Chrome writes it to `<profile>/Local Extension Settings/<extension id>/*.log|*.ldb` as soon as it is stored. Every
 * extension folder is searched, so the extension's id (different when unpacked or from the Web Store) is not needed.
 */
export function findProfileOfKey(key: string, ctx: ChromeEnv = realEnv(), fs: ProfileFs = diskProfileFs, profiles: ChromeProfile[] = listChromeProfiles(ctx, fs)): ChromeProfile | null {
  if (!/^[\w-]{16,100}$/.test(key)) return null;
  const needle = Buffer.from(key);
  const pathJoin = ctx.platform === 'win32' ? win32.join : posix.join;
  for (const profile of profiles) {
    const root = pathJoin(profile.browser.userDataDir, profile.dir, 'Local Extension Settings');
    for (const extension of fs.list(root)) {
      const folder = pathJoin(root, extension);
      for (const file of fs.list(folder)) {
        if (!/\.(log|ldb)$/.test(file)) continue;
        if (fs.readBytes(pathJoin(folder, file))?.includes(needle)) return profile;
      }
    }
  }
  return null;
}

/**
 * Whether a preferences entry describes an installation. Chrome keeps the key of an uninstalled extension in Secure
 * Preferences (its MAC fingerprints), emptied of path, state, location and manifest: that shell is not an install.
 */
function isRealInstall(entry: unknown): boolean {
  if (typeof entry !== 'object' || entry === null) return false;
  const e = entry as Record<string, unknown>;
  return ['path', 'location', 'manifest', 'state'].some((k) => e[k] !== undefined && e[k] !== null && e[k] !== '');
}

/**
 * Whether one of the extension ids is installed in a profile, read from the profile's folder: an extension folder
 * (Web Store or packed install), its storage folder (any install, once it stored something), or its entry in the
 * profile's preferences (an unpacked install, which has no extension folder). Chrome writes the preferences a few
 * seconds after an install, so "not installed" can lag a fresh install; the caller that waits simply asks again.
 */
export function profileHasExtension(profile: ChromeProfile, ids: readonly string[], ctx: ChromeEnv = realEnv(), fs: ProfileFs = diskProfileFs): boolean {
  const pathJoin = ctx.platform === 'win32' ? win32.join : posix.join;
  const root = pathJoin(profile.browser.userDataDir, profile.dir);
  const folders = new Set([...fs.list(pathJoin(root, 'Extensions')), ...fs.list(pathJoin(root, 'Local Extension Settings'))]);
  if (ids.some((id) => folders.has(id))) return true;
  for (const file of ['Secure Preferences', 'Preferences']) {
    const text = fs.readText(pathJoin(root, file));
    if (text === null) continue;
    try {
      const settings = (JSON.parse(text) as { extensions?: { settings?: Record<string, unknown> } }).extensions?.settings;
      if (settings && ids.some((id) => isRealInstall(settings[id]))) return true;
    } catch { /* a half-written preferences file: ask again later */ }
  }
  return false;
}

// ── Opening a closed profile ────────────────────────────────────────────────

export type ChromeLaunch = {
  file: string;
  args: string[];
  windowsVerbatimArguments?: boolean;
  /** Extra environment (Linux: the user's display). */
  env?: Record<string, string>;
  /** How the window gets onto the person's screen: a note for the logs and the tests. */
  via: 'open' | 'launchctl-asuser' | 'executable' | 'start' | 'scheduled-task';
};

export type LaunchContext = ChromeEnv & {
  session: DesktopSession;
  /** The person's user id (macOS console owner, Linux), when known. */
  uid?: number | null;
  /** Windows: `DOMAIN\user` of the account the daemon runs as. */
  windowsUser?: string | null;
};

/** The argument that selects the profile. The folder was validated when the profile was listed. */
const profileArg = (dir: string): string => `--profile-directory=${dir}`;

/** An http(s) address with nothing a shell or a command line could read as something else. */
const SAFE_URL = /^https?:\/\/[\w.[\]:-]{1,255}(?:\/[\w./=#?~-]{0,512})?$/;
const SAFE_LAUNCHER = /^[\w .+-]{1,64}$/;
/** An absolute path to the browser binary (portable installs, Chrome for Testing): started directly, on every system. */
const isAbsoluteLauncher = (launcher: string): boolean => (posix.isAbsolute(launcher) || win32.isAbsolute(launcher)) && !/["\r\n\0]/.test(launcher);

/**
 * The command that opens `profile`. Pure: nothing is started here, so every system's command is tested on any machine.
 * Throws on a profile or launcher name that is not plain text: they end up on a command line.
 */
export function chromeLaunchCommand(profile: ChromeProfile, ctx: LaunchContext, url?: string): ChromeLaunch {
  const { browser, dir } = profile;
  // The page to open (the pairing page of the daemon): a plain http address, it ends up on a command line.
  if (url !== undefined && !SAFE_URL.test(url)) throw new Error('invalid start page');
  const page = url === undefined ? [] : [url];
  const direct = isAbsoluteLauncher(browser.launcher);
  if ((!direct && !SAFE_LAUNCHER.test(browser.launcher)) || !/^[\w .-]{1,64}$/.test(dir)) throw new Error('invalid browser or profile name');
  const extra = browser.extraArgs ?? [];
  if (direct) return { file: browser.launcher, args: [...extra, profileArg(dir), ...page], via: 'executable' };
  if (ctx.platform === 'darwin') {
    const open = '/usr/bin/open'; // portability: macOS-only branch, absolute path on purpose
    const args = ['-na', browser.launcher, '--args', ...extra, profileArg(dir), ...page];
    // A LaunchDaemon lives in the System domain: `open` there has no screen. `asuser` (root only) borrows the console user's.
    if (ctx.session !== 'graphical' && ctx.uid != null) {
      return { file: '/bin/launchctl', args: ['asuser', String(ctx.uid), open, ...args], via: 'launchctl-asuser' }; // portability: macOS-only branch
    }
    return { file: open, args, via: 'open' };
  }
  if (ctx.platform === 'win32') {
    const startLine = `start "" ${browser.launcher} ${[...extra, profileArg(dir), ...page].map((a) => `"${a}"`).join(' ')}`;
    const cmd = win32.join(ctx.env.SystemRoot || ctx.env.windir || 'C:\\Windows', 'System32', 'cmd.exe');
    if (ctx.session === 'graphical') {
      return { file: cmd, args: ['/d', '/c', startLine], windowsVerbatimArguments: true, via: 'start' };
    }
    // Session 0 (the daemon as a background task) cannot show a window. A one-shot task that runs only in the user's
    // interactive session, created and started at once, can. The same task name is replaced at each use.
    if (!ctx.windowsUser || /["\r\n]/.test(ctx.windowsUser)) throw new Error('the account the daemon runs as is unknown');
    const taskName = 'TimonOpenChromeProfile';
    const script = [
      `schtasks /Create /F /TN ${taskName} /SC ONCE /ST 00:00 /IT /RU "${ctx.windowsUser}" /TR "cmd.exe /d /c ${startLine.replace(/"/g, '\\"')}"`,
      `schtasks /Run /TN ${taskName}`,
    ].join(' && ');
    return { file: cmd, args: ['/d', '/c', script], windowsVerbatimArguments: true, via: 'scheduled-task' };
  }
  // Linux: a systemd user service has no DISPLAY. The person's own session usually answers on :0 / wayland-0.
  const env: Record<string, string> = {};
  if (!ctx.env.DISPLAY && !ctx.env.WAYLAND_DISPLAY) {
    env.DISPLAY = ':0';
    if (ctx.uid != null && !ctx.env.XDG_RUNTIME_DIR) env.XDG_RUNTIME_DIR = `/run/user/${ctx.uid}`;
  }
  return { file: browser.launcher, args: [...extra, profileArg(dir), ...page], env, via: 'executable' };
}

export type LaunchRunner = (launch: ChromeLaunch) => Promise<void>;

const LAUNCH_TIMEOUT_MS = 15_000;

/** Starts the command. `open`, `schtasks` and `start` return at once; a browser executable keeps running, so it is detached. */
export const runChromeLaunch: LaunchRunner = (launch) => new Promise((resolve, reject) => {
  if (launch.via === 'executable') {
    const child = spawn(launch.file, launch.args, { detached: true, stdio: 'ignore', env: { ...process.env, ...launch.env } });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
    return;
  }
  execFile(launch.file, launch.args, { timeout: LAUNCH_TIMEOUT_MS, windowsHide: true, windowsVerbatimArguments: launch.windowsVerbatimArguments === true }, (error) => {
    if (error) reject(error); else resolve();
  });
});

/** The console user on macOS: the person at the screen, whoever the daemon runs as. */
function consoleUid(ctx: ChromeEnv): number | null {
  if (ctx.platform === 'darwin') {
    try { return statSync('/dev/console').uid; } catch { return null; } // portability: macOS-only branch
  }
  return typeof process.getuid === 'function' ? process.getuid() : null;
}

export type OpenOptions = {
  ctx?: ChromeEnv;
  session?: DesktopSession;
  run?: LaunchRunner;
  uid?: number | null;
  windowsUser?: string | null;
};

/** Opens one profile in the person's session. Rejects with a reason fit for the agent when the browser cannot be started. */
export async function openChromeProfile(profile: ChromeProfile, options: OpenOptions = {}, url?: string): Promise<ChromeLaunch> {
  const ctx = options.ctx ?? realEnv();
  const session = options.session ?? await detectDesktopSession(ctx.platform);
  const user = options.windowsUser ?? (ctx.env.USERDOMAIN && ctx.env.USERNAME ? `${ctx.env.USERDOMAIN}\\${ctx.env.USERNAME}` : ctx.env.USERNAME ?? null);
  const launch = chromeLaunchCommand(profile, { ...ctx, session, uid: options.uid === undefined ? consoleUid(ctx) : options.uid, windowsUser: user }, url);
  await (options.run ?? runChromeLaunch)(launch);
  return launch;
}
