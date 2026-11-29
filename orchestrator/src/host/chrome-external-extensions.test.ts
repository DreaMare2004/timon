import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromeBrowsers, type ChromeEnv } from './chrome-profiles.js';
import {
  EDGE_ADDONS_UPDATE_URL, externalExtensionsState, externalPrefsContent, externalTargets, offerFor, placeExternalExtensions,
  removeExternalExtensions, systemExternalExtensionsIo, WEB_STORE_UPDATE_URL, type ExternalExtensionsIo,
} from './chrome-external-extensions.js';

const CHROME_ID = 'abcdefghijklmnopabcdefghijklmnop';
const EDGE_ID = 'ponmlkjihgfedcbaponmlkjihgfedcba';
const mac: ChromeEnv = { platform: 'darwin', home: '/Users/sam', env: { TIMON_CHROME_WEB_STORE_ID: CHROME_ID } };
const linux: ChromeEnv = { platform: 'linux', home: '/home/sam', env: { TIMON_CHROME_WEB_STORE_ID: CHROME_ID } };
const windows: ChromeEnv = { platform: 'win32', home: 'C:\\Users\\sam', env: { TIMON_CHROME_WEB_STORE_ID: CHROME_ID, LOCALAPPDATA: 'C:\\Users\\sam\\AppData\\Local' } };

/** A fake disk and registry: which browsers are installed, what is written. Never a real home. */
function memory(installed: string[]) {
  const files = new Map<string, string>();
  const registry = new Map<string, string>();
  const io: ExternalExtensionsIo = {
    detected: (b) => installed.includes(b.key),
    readFile: (p) => files.get(p) ?? null,
    writeFile: (p, c) => { files.set(p, c); },
    removeFile: (p) => { files.delete(p); },
    regGet: async (k) => registry.get(k) ?? null,
    regSet: async (k, v) => { registry.set(k, v); },
    regDelete: async (k) => { registry.delete(k); },
  };
  return { io, files, registry };
}

test('no store id: no offer for any browser, so nothing can be written', () => {
  const none: ChromeEnv = { ...mac, env: {} };
  assert.equal(offerFor({ key: 'chrome' }, none.env), null);
  assert.deepEqual(externalTargets(none, chromeBrowsers(none)), []);
});

test('the file content is exactly what Chrome reads', () => {
  assert.deepEqual(JSON.parse(externalPrefsContent({ id: CHROME_ID, updateUrl: WEB_STORE_UPDATE_URL })), { external_update_url: 'https://clients2.google.com/service/update2/crx' });
});

test('macOS: one file per browser, in its External Extensions folder, named by the extension id', () => {
  const paths = Object.fromEntries(externalTargets(mac, chromeBrowsers(mac)).map((t) => [t.browser.key, t.kind === 'file' ? t.path : null]));
  assert.equal(paths.chrome, `/Users/sam/Library/Application Support/Google/Chrome/External Extensions/${CHROME_ID}.json`);
  assert.equal(paths.brave, `/Users/sam/Library/Application Support/BraveSoftware/Brave-Browser/External Extensions/${CHROME_ID}.json`);
  assert.equal(paths.chromium, `/Users/sam/Library/Application Support/Chromium/External Extensions/${CHROME_ID}.json`);
  assert.equal(paths.vivaldi, `/Users/sam/Library/Application Support/Vivaldi/External Extensions/${CHROME_ID}.json`);
  assert.equal(paths.arc, `/Users/sam/Library/Application Support/Arc/User Data/External Extensions/${CHROME_ID}.json`);
  assert.equal(paths.edge, undefined, 'Edge has its own store: nothing without its own id');
});

test('Linux: the files follow XDG_CONFIG_HOME, else ~/.config', () => {
  const t = externalTargets(linux, chromeBrowsers(linux)).find((x) => x.browser.key === 'chrome')!;
  assert.equal(t.kind === 'file' && t.path, `/home/sam/.config/google-chrome/External Extensions/${CHROME_ID}.json`);
  const xdg: ChromeEnv = { ...linux, env: { ...linux.env, XDG_CONFIG_HOME: '/data/cfg' } };
  const x = externalTargets(xdg, chromeBrowsers(xdg)).find((y) => y.browser.key === 'brave')!;
  assert.equal(x.kind === 'file' && x.path, `/data/cfg/BraveSoftware/Brave-Browser/External Extensions/${CHROME_ID}.json`);
});

test('Windows: a per-user registry key per browser with an update_url, and only for the browsers whose key is known', () => {
  const targets = externalTargets(windows, chromeBrowsers(windows));
  const keys = Object.fromEntries(targets.map((t) => [t.browser.key, t.kind === 'registry' ? `${t.key} = ${t.value}` : null]));
  assert.equal(keys.chrome, `HKCU\\Software\\Google\\Chrome\\Extensions\\${CHROME_ID} = ${WEB_STORE_UPDATE_URL}`);
  assert.equal(keys.brave, `HKCU\\Software\\BraveSoftware\\Brave-Browser\\Extensions\\${CHROME_ID} = ${WEB_STORE_UPDATE_URL}`);
  assert.equal(keys.vivaldi, undefined);
  assert.ok(targets.every((t) => t.kind === 'registry'));
});

test('Edge takes its own store id and update address, and only when that id exists', () => {
  const withEdge: ChromeEnv = { ...mac, env: { ...mac.env, TIMON_EDGE_ADDONS_ID: EDGE_ID } };
  const edge = externalTargets(withEdge, chromeBrowsers(withEdge)).find((t) => t.browser.key === 'edge')!;
  assert.equal(edge.kind === 'file' && edge.path, `/Users/sam/Library/Application Support/Microsoft Edge/External Extensions/${EDGE_ID}.json`);
  assert.equal(edge.kind === 'file' && JSON.parse(edge.content).external_update_url, EDGE_ADDONS_UPDATE_URL);
  const win = externalTargets({ ...windows, env: { ...windows.env, TIMON_EDGE_ADDONS_ID: EDGE_ID } }, chromeBrowsers(windows)).find((t) => t.browser.key === 'edge')!;
  assert.equal(win.kind === 'registry' && win.key, `HKCU\\Software\\Microsoft\\Edge\\Extensions\\${EDGE_ID}`);
});

test('place and remove are idempotent, touch only detected browsers, and leave other files alone', async () => {
  const { io, files } = memory(['chrome', 'brave']);
  files.set('/Users/sam/Library/Application Support/Google/Chrome/External Extensions/someotherextensionidxxxxxxxxxxx.json', '{}');
  const first = await placeExternalExtensions(mac, io);
  assert.deepEqual(first.map((b) => [b.key, b.placed]), [['chrome', true], ['brave', true]]);
  assert.equal(files.size, 3);
  const writes: string[] = [];
  const counting: ExternalExtensionsIo = { ...io, writeFile: (p, c) => { writes.push(p); io.writeFile(p, c); } };
  await placeExternalExtensions(mac, counting);
  assert.deepEqual(writes, [], 'a second placement writes nothing');
  await removeExternalExtensions(mac, io);
  await removeExternalExtensions(mac, io);
  assert.deepEqual([...files.keys()], ['/Users/sam/Library/Application Support/Google/Chrome/External Extensions/someotherextensionidxxxxxxxxxxx.json']);
  assert.deepEqual((await externalExtensionsState(mac, io)).map((b) => b.placed), [false, false]);
});

test('a changed entry is rewritten; Windows place and remove go through the registry', async () => {
  const m = memory(['chrome']);
  await placeExternalExtensions(mac, m.io);
  const path = [...m.files.keys()][0]!;
  m.files.set(path, '{"external_update_url":"https://elsewhere.test"}');
  assert.equal((await externalExtensionsState(mac, m.io))[0]!.placed, false);
  await placeExternalExtensions(mac, m.io);
  assert.equal(m.files.get(path), externalPrefsContent({ id: CHROME_ID, updateUrl: WEB_STORE_UPDATE_URL }));

  const w = memory(['chrome', 'edge']);
  const placed = await placeExternalExtensions(windows, w.io);
  assert.deepEqual(placed.map((b) => b.key), ['chrome'], 'Edge has no id: skipped');
  assert.equal(w.registry.size, 1);
  await removeExternalExtensions(windows, w.io);
  assert.equal(w.registry.size, 0);
});

test('on a real throwaway profile folder: the file lands in External Extensions next to Local State, and goes away again', { skip: process.platform === 'win32' }, async () => {
  const userData = mkdtempSync(join(tmpdir(), 'timon-external-'));
  writeFileSync(join(userData, 'Local State'), '{}');
  // The override list is how tests and portable installs aim at a profile folder that is not a browser's default one.
  const ctx: ChromeEnv = { platform: process.platform, home: userData, env: { TIMON_CHROME_WEB_STORE_ID: CHROME_ID, TIMON_CHROME_USER_DATA_DIRS: userData } };
  const file = join(userData, 'External Extensions', `${CHROME_ID}.json`);
  assert.equal(existsSync(file), false);
  const placed = await placeExternalExtensions(ctx, systemExternalExtensionsIo);
  assert.deepEqual(placed.map((b) => b.placed), [true]);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { external_update_url: WEB_STORE_UPDATE_URL });
  mkdirSync(join(userData, 'External Extensions', 'keep'), { recursive: true });
  await removeExternalExtensions(ctx, systemExternalExtensionsIo);
  assert.equal(existsSync(file), false);
  assert.equal(existsSync(join(userData, 'External Extensions', 'keep')), true, 'only the Timon entry is removed');
});
