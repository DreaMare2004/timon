import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chromeBrowsers, chromeBrowsersFor, chromeLaunchCommand, findProfileOfKey, listChromeProfiles, openChromeProfile, profileHasExtension, profilesOfState,
  type ChromeEnv, type ChromeProfile, type ProfileFs,
} from './chrome-profiles.js';

const mac: ChromeEnv = { platform: 'darwin', home: '/Users/sam', env: {} };
const linux: ChromeEnv = { platform: 'linux', home: '/home/sam', env: {} };
const win: ChromeEnv = { platform: 'win32', home: 'C:\\Users\\sam', env: { LOCALAPPDATA: 'C:\\Users\\sam\\AppData\\Local', SystemRoot: 'C:\\Windows' } };

const STATE = JSON.stringify({ profile: { info_cache: {
  Default: { name: 'Personal', user_name: 'sam@home.test' },
  'Profile 2': { name: 'Work', user_name: 'sam@work.test' },
  '../evil': { name: 'Nope' },
} } });

/** A fake disk: file text by path, folder listings derived from the paths. */
function diskOf(files: Record<string, string>): ProfileFs {
  const names = Object.keys(files);
  return {
    readText: (f) => files[f] ?? null,
    readBytes: (f) => (f in files ? Buffer.from(files[f]!) : null),
    list: (dir) => {
      const prefix = dir.endsWith('/') || dir.endsWith('\\') ? dir : dir + (dir.includes('\\') ? '\\' : '/');
      return [...new Set(names.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length).split(/[\\/]/)[0]!))];
    },
  };
}

test('the browsers and their profile folders, per system', () => {
  assert.equal(chromeBrowsers(mac).find((b) => b.key === 'chrome')?.userDataDir, '/Users/sam/Library/Application Support/Google/Chrome');
  assert.equal(chromeBrowsers(mac).find((b) => b.key === 'arc')?.userDataDir, '/Users/sam/Library/Application Support/Arc/User Data');
  assert.equal(chromeBrowsers(linux).find((b) => b.key === 'brave')?.userDataDir, '/home/sam/.config/BraveSoftware/Brave-Browser');
  assert.equal(chromeBrowsers({ ...linux, env: { XDG_CONFIG_HOME: '/cfg' } }).find((b) => b.key === 'edge')?.userDataDir, '/cfg/microsoft-edge');
  assert.equal(chromeBrowsers(win).find((b) => b.key === 'edge')?.userDataDir, 'C:\\Users\\sam\\AppData\\Local\\Microsoft\\Edge\\User Data');
  for (const ctx of [mac, linux, win]) assert.ok(chromeBrowsers(ctx).length >= 6, ctx.platform);
});

test('the inventory reads Local State: folder, name and account; an unsafe folder name is dropped', () => {
  const browser = chromeBrowsers(mac)[0]!;
  const rows = profilesOfState(browser, STATE);
  assert.deepEqual(rows.map((r) => [r.dir, r.name, r.email]), [['Default', 'Personal', 'sam@home.test'], ['Profile 2', 'Work', 'sam@work.test']]);
  assert.deepEqual(profilesOfState(browser, 'not json'), []);
  assert.deepEqual(profilesOfState(browser, '{}'), []);
});

test('listChromeProfiles reads every browser that has a Local State', () => {
  const chrome = '/Users/sam/Library/Application Support/Google/Chrome';
  const fs = diskOf({ [`${chrome}/Local State`]: STATE });
  const rows = listChromeProfiles(mac, fs);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => r.browser.key === 'chrome'));
});

test('TIMON_CHROME_USER_DATA_DIRS replaces the list and makes the launch name the folder', () => {
  const browsers = chromeBrowsersFor({ ...mac, env: { TIMON_CHROME_USER_DATA_DIRS: '/tmp/a:/tmp/b', TIMON_CHROME_LAUNCH_ARGS: '["--load-extension=/x"]' } });
  assert.deepEqual(browsers.map((b) => b.userDataDir), ['/tmp/a', '/tmp/b']);
  assert.deepEqual(browsers[0]!.extraArgs, ['--user-data-dir=/tmp/a', '--load-extension=/x']);
  // A quote in a folder or an argument could break out of a Windows command line.
  assert.deepEqual(chromeBrowsersFor({ ...mac, env: { TIMON_CHROME_USER_DATA_DIRS: '/tmp/"a' } }), []);
  assert.deepEqual(chromeBrowsersFor({ ...mac, env: { TIMON_CHROME_USER_DATA_DIRS: '/t', TIMON_CHROME_LAUNCH_ARGS: '["a\\"b"]' } })[0]!.extraArgs, ['--user-data-dir=/t']);
});

test('a pairing is matched to its profile folder through the key the extension stored', () => {
  const chrome = '/Users/sam/Library/Application Support/Google/Chrome';
  const key = 'timon-0123456789abcdef0123';
  const fs = diskOf({
    [`${chrome}/Local State`]: STATE,
    [`${chrome}/Default/Local Extension Settings/abc/000003.log`]: 'nothing here',
    [`${chrome}/Profile 2/Local Extension Settings/abc/000003.log`]: `\u0001\u0001timon.agents.profile_key"${key}"`,
    [`${chrome}/Profile 2/Local Extension Settings/abc/LOCK`]: key, // not a storage file
  });
  const found = findProfileOfKey(key, mac, fs);
  assert.equal(found?.dir, 'Profile 2');
  assert.equal(found?.name, 'Work');
  assert.equal(findProfileOfKey('timon-ffffffffffffffffffff', mac, fs), null);
  assert.equal(findProfileOfKey('short', mac, fs), null, 'a key that cannot be ours is not searched for');
});

const work = (ctx: ChromeEnv): ChromeProfile => ({ browser: chromeBrowsers(ctx).find((b) => b.key === 'chrome')!, dir: 'Profile 2', name: 'Work', email: '' });

test('macOS: open -na in the user session, launchctl asuser from a LaunchDaemon', () => {
  const inSession = chromeLaunchCommand(work(mac), { ...mac, session: 'graphical', uid: 501 });
  assert.deepEqual([inSession.file, inSession.args, inSession.via], ['/usr/bin/open', ['-na', 'Google Chrome', '--args', '--profile-directory=Profile 2'], 'open']);
  const daemon = chromeLaunchCommand(work(mac), { ...mac, session: 'none', uid: 501 });
  assert.deepEqual([daemon.file, daemon.args.slice(0, 3), daemon.via], ['/bin/launchctl', ['asuser', '501', '/usr/bin/open'], 'launchctl-asuser']);
  assert.equal(daemon.args.at(-1), '--profile-directory=Profile 2');
});

test('Linux: the browser executable, with the display of the person when the service has none', () => {
  const withDisplay = chromeLaunchCommand(work(linux), { ...linux, env: { DISPLAY: ':1' }, session: 'unknown', uid: 1000 });
  assert.deepEqual([withDisplay.file, withDisplay.args, withDisplay.env], ['google-chrome', ['--profile-directory=Profile 2'], {}]);
  const service = chromeLaunchCommand(work(linux), { ...linux, session: 'unknown', uid: 1000 });
  assert.deepEqual(service.env, { DISPLAY: ':0', XDG_RUNTIME_DIR: '/run/user/1000' });
});

test('Windows: start in the user session; from session 0 a one-shot interactive task', () => {
  const inSession = chromeLaunchCommand(work(win), { ...win, session: 'graphical', windowsUser: 'PC\\sam' });
  assert.equal(inSession.via, 'start');
  assert.equal(inSession.file, 'C:\\Windows\\System32\\cmd.exe');
  assert.deepEqual(inSession.args, ['/d', '/c', 'start "" chrome "--profile-directory=Profile 2"']);
  const service = chromeLaunchCommand(work(win), { ...win, session: 'none', windowsUser: 'PC\\sam' });
  assert.equal(service.via, 'scheduled-task');
  assert.match(service.args[2]!, /schtasks \/Create \/F \/TN TimonOpenChromeProfile \/SC ONCE \/ST 00:00 \/IT \/RU "PC\\sam" \/TR "cmd\.exe \/d \/c start \\"\\" chrome \\"--profile-directory=Profile 2\\""/);
  assert.match(service.args[2]!, /&& schtasks \/Run \/TN TimonOpenChromeProfile$/);
  assert.throws(() => chromeLaunchCommand(work(win), { ...win, session: 'none', windowsUser: null }), /unknown/);
  assert.throws(() => chromeLaunchCommand(work(win), { ...win, session: 'none', windowsUser: 'a"b' }), /unknown/);
});

test('an absolute launcher is started directly, and a profile or launcher that is not plain text is refused', () => {
  const portable = { ...work(linux), browser: { ...work(linux).browser, launcher: '/opt/chrome/chrome', extraArgs: ['--user-data-dir=/tmp/p'] } };
  const direct = chromeLaunchCommand(portable, { ...mac, session: 'graphical' });
  assert.deepEqual([direct.file, direct.args, direct.via], ['/opt/chrome/chrome', ['--user-data-dir=/tmp/p', '--profile-directory=Profile 2'], 'executable']);
  assert.throws(() => chromeLaunchCommand({ ...work(mac), dir: 'x" & calc' }, { ...mac, session: 'graphical' }), /invalid/);
  assert.throws(() => chromeLaunchCommand({ ...work(mac), browser: { ...work(mac).browser, launcher: 'Chrome"; rm' } }, { ...mac, session: 'graphical' }), /invalid/);
});

test('openChromeProfile builds the command and hands it to the runner: no browser is started in a test', async () => {
  const seen: string[] = [];
  const launch = await openChromeProfile(work(mac), { ctx: mac, session: 'graphical', uid: 501, run: async (l) => { seen.push(`${l.file} ${l.args.join(' ')}`); } });
  assert.equal(launch.via, 'open');
  assert.deepEqual(seen, ['/usr/bin/open -na Google Chrome --args --profile-directory=Profile 2']);
});

test('a launch can start on a page, per system, and refuses an address that is not a plain http one', () => {
  const page = 'http://127.0.0.1:3100/api/chrome-extension/pages/autopair#c=ABCDE-FGHJK';
  const mac = { platform: 'darwin' as const, home: '/Users/sam', env: {} };
  const onMac = chromeLaunchCommand(work(mac), { ...mac, session: 'graphical', uid: 501 }, page);
  assert.deepEqual(onMac.args.slice(-2), ['--profile-directory=Profile 2', page]);
  const win = { platform: 'win32' as const, home: 'C:\\Users\\sam', env: { SystemRoot: 'C:\\Windows' } };
  const onWin = chromeLaunchCommand(work(win), { ...win, session: 'graphical', uid: null }, page);
  assert.match(onWin.args.join(' '), /"--profile-directory=Profile 2" "http:\/\/127\.0\.0\.1:3100\/api\/chrome-extension\/pages\/autopair#c=ABCDE-FGHJK"/);
  const linux = { platform: 'linux' as const, home: '/home/sam', env: { DISPLAY: ':0' } };
  assert.equal(chromeLaunchCommand(work(linux), { ...linux, session: 'graphical', uid: 1000 }, page).args.at(-1), page);
  for (const bad of ['file:///etc/passwd', 'http://x/" & calc', 'http://x/a b', 'javascript:alert(1)', 'http://x/%41']) {
    assert.throws(() => chromeLaunchCommand(work(mac), { ...mac, session: 'graphical', uid: 501 }, bad), /invalid start page/, bad);
  }
});

test('profileHasExtension: an extension folder, its storage, or a preferences entry; nothing else', () => {
  const ID = 'ilpelimkemhnfbmplblingkmhjencclf';
  const profile = listChromeProfiles(mac, diskOf({ '/Users/sam/Library/Application Support/Google/Chrome/Local State': STATE }))[0]!;
  const root = '/Users/sam/Library/Application Support/Google/Chrome/Default';
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({})), false);
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({ [`${root}/Extensions/otherotherotherotherotherotherothe/1.0/manifest.json`]: '{}' })), false);
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({ [`${root}/Extensions/${ID}/1.0/manifest.json`]: '{}' })), true);
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({ [`${root}/Local Extension Settings/${ID}/000003.log`]: 'x' })), true);
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({ [`${root}/Secure Preferences`]: JSON.stringify({ extensions: { settings: { [ID]: { path: '/x' } } } }) })), true, 'unpacked');
  assert.equal(profileHasExtension(profile, [ID], mac, diskOf({ [`${root}/Preferences`]: '{ half written' })), false);
  const prefs = (entry: unknown) => diskOf({ [`${root}/Secure Preferences`]: JSON.stringify({ extensions: { settings: { [ID]: entry } } }) });
  assert.equal(profileHasExtension(profile, [ID], mac, prefs({})), false, 'empty shell left after an uninstall');
  assert.equal(profileHasExtension(profile, [ID], mac, prefs(null)), false);
  assert.equal(profileHasExtension(profile, [ID], mac, prefs({ location: 4, manifest: { version: '1' }, state: 1 })), true, 'store install');
  assert.equal(profileHasExtension(profile, [ID], mac, prefs({ path: '/x', location: 4, state: 0 })), true, 'unpacked, disabled');
});
