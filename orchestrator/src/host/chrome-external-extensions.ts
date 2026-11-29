/**
 * Chrome's "external extensions": the browsers' own, official way for an application installed on the machine to offer an
 * extension that is listed on a store. Timon drops one small entry per browser; the browser then offers the extension in EVERY
 * profile and asks the person, once per profile, to enable it. No administrator rights, no policy, nothing outlives removing
 * the entry (an extension already installed stays until the person removes it from the browser).
 *
 *  - macOS and Linux: a file `<extension id>.json` holding `{ "external_update_url": "<store update address>" }` in the
 *    browser's `External Extensions` folder, which sits in its user-data folder (the same one that holds `Local State`).
 *  - Windows: the registry key `HKCU\Software\<vendor>\<browser>\Extensions\<extension id>` with the value `update_url`.
 *
 * Only an extension hosted on a store works: Chrome refuses a local .crx on macOS and Windows, and refuses a store the browser
 * does not know. So the Chrome Web Store id serves every Chrome-family browser that installs from that store; Microsoft Edge
 * has its own store and its own id, and is skipped until one is configured. Nothing is written without a store id.
 *
 * Which browsers: the ones found on this computer (their `Local State` exists). Chrome, Chromium and Brave are documented or
 * known to read the entry; Vivaldi and Arc are Chromium builds that keep the same loader and are written to on a best-effort
 * basis; Windows is covered for the browsers whose registry location is known. The builders are pure, so every system's paths
 * and contents are tested on any machine; `placeExternalExtensions` / `removeExternalExtensions` are the only parts that touch
 * the disk or the registry, through `ExternalExtensionsIo`.
 */
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { chromeBrowsersFor, type ChromeBrowser, type ChromeEnv, type ChromeFlavourKey } from './chrome-profiles.js';
import { edgeAddonsExtensionId, webStoreExtensionId } from '../chrome-extension/extension-id.js';

export const WEB_STORE_UPDATE_URL = 'https://clients2.google.com/service/update2/crx';
/** The Microsoft Edge Add-ons update address: Edge does not install from the Chrome Web Store through this loader. */
export const EDGE_ADDONS_UPDATE_URL = 'https://edge.microsoft.com/extensionwebstorebase/v1/crx';

const FOLDER = 'External Extensions';

/** Windows registry location of the `Extensions` key, under HKCU, for the browsers whose location is known. */
const WINDOWS_KEY: Partial<Record<ChromeFlavourKey, string>> = {
  chrome: 'Software\\Google\\Chrome\\Extensions',
  chromium: 'Software\\Chromium\\Extensions',
  brave: 'Software\\BraveSoftware\\Brave-Browser\\Extensions',
  edge: 'Software\\Microsoft\\Edge\\Extensions',
};

/** What Timon offers one browser: which store the extension comes from there. */
export type ExternalOffer = { id: string; updateUrl: string };

/** The offer for a browser, or `null` when the browser has nothing to install from (Edge before its listing exists). */
export function offerFor(browser: Pick<ChromeBrowser, 'key'>, env: NodeJS.ProcessEnv = process.env): ExternalOffer | null {
  if (browser.key === 'edge') {
    const id = edgeAddonsExtensionId(env);
    return id ? { id, updateUrl: EDGE_ADDONS_UPDATE_URL } : null;
  }
  const id = webStoreExtensionId(env);
  return id ? { id, updateUrl: WEB_STORE_UPDATE_URL } : null;
}

export type ExternalTarget =
  | { kind: 'file'; browser: ChromeBrowser; path: string; content: string }
  | { kind: 'registry'; browser: ChromeBrowser; key: string; value: string };

/** The file content: Chrome reads exactly this shape. */
export const externalPrefsContent = (offer: ExternalOffer): string => `${JSON.stringify({ external_update_url: offer.updateUrl }, null, 2)}\n`;

/** Where each browser's entry lives and what it holds, for the browsers given. A browser with nothing to offer yields no target. */
export function externalTargets(ctx: ChromeEnv, browsers: readonly ChromeBrowser[], env: NodeJS.ProcessEnv = ctx.env): ExternalTarget[] {
  return browsers.flatMap((browser): ExternalTarget[] => {
    const offer = offerFor(browser, env);
    if (!offer) return [];
    if (ctx.platform === 'win32') {
      const base = WINDOWS_KEY[browser.key];
      return base ? [{ kind: 'registry', browser, key: `HKCU\\${base}\\${offer.id}`, value: offer.updateUrl }] : [];
    }
    return [{ kind: 'file', browser, path: posix.join(browser.userDataDir, FOLDER, `${offer.id}.json`), content: externalPrefsContent(offer) }];
  });
}

/** Test and tooling seam: the disk and the registry. */
export type ExternalExtensionsIo = {
  /** The browser is installed and has been run: its `Local State` exists. */
  detected(browser: ChromeBrowser): boolean;
  readFile(path: string): string | null;
  writeFile(path: string, content: string): void;
  removeFile(path: string): void;
  /** The `update_url` of a registry key, or `null` when the key or value is absent. */
  regGet(key: string): Promise<string | null>;
  regSet(key: string, value: string): Promise<void>;
  regDelete(key: string): Promise<void>;
};

export type ExternalBrowserState = { key: ChromeFlavourKey; name: string; placed: boolean };

/** The detected browsers of this computer that Timon can offer the extension to. */
export function offeredBrowsers(ctx: ChromeEnv, io: ExternalExtensionsIo): ChromeBrowser[] {
  return chromeBrowsersFor(ctx).filter((b) => io.detected(b));
}

const targetsOf = (ctx: ChromeEnv, io: ExternalExtensionsIo): ExternalTarget[] => externalTargets(ctx, offeredBrowsers(ctx, io));

async function isPlaced(target: ExternalTarget, io: ExternalExtensionsIo): Promise<boolean> {
  if (target.kind === 'file') return io.readFile(target.path) === target.content;
  return (await io.regGet(target.key).catch(() => null)) === target.value;
}

/** Whether the entry is in place for each browser that has one to offer. */
export async function externalExtensionsState(ctx: ChromeEnv, io: ExternalExtensionsIo): Promise<ExternalBrowserState[]> {
  const targets = targetsOf(ctx, io);
  return Promise.all(targets.map(async (t) => ({ key: t.browser.key, name: t.browser.name, placed: await isPlaced(t, io) })));
}

/** Drops the entry for every detected browser. Idempotent: an entry already in place is left as it is. Returns the new state. */
export async function placeExternalExtensions(ctx: ChromeEnv, io: ExternalExtensionsIo): Promise<ExternalBrowserState[]> {
  for (const target of targetsOf(ctx, io)) {
    if (await isPlaced(target, io)) continue;
    if (target.kind === 'file') io.writeFile(target.path, target.content);
    else await io.regSet(target.key, target.value);
  }
  return externalExtensionsState(ctx, io);
}

/**
 * Takes the entry away again, from the browsers where Timon wrote it. Idempotent: nothing there, nothing done. It removes the
 * entry only, never an extension already installed (that is the browser's, removed by the person from the browser).
 */
export async function removeExternalExtensions(ctx: ChromeEnv, io: ExternalExtensionsIo): Promise<ExternalBrowserState[]> {
  for (const target of targetsOf(ctx, io)) {
    if (target.kind === 'file') {
      if (io.readFile(target.path) !== null) io.removeFile(target.path);
    } else if ((await io.regGet(target.key).catch(() => null)) !== null) await io.regDelete(target.key);
  }
  return externalExtensionsState(ctx, io);
}

// ── The real disk and registry ──────────────────────────────────────────────

const reg = (args: string[]): Promise<{ code: number; stdout: string }> => new Promise((resolve) => {
  execFile('reg.exe', args, { timeout: 15_000, windowsHide: true }, (error, stdout) => {
    resolve({ code: error ? (typeof (error as { code?: unknown }).code === 'number' ? (error as { code: number }).code : 1) : 0, stdout: String(stdout ?? '') });
  });
});

export const systemExternalExtensionsIo: ExternalExtensionsIo = {
  detected: (browser) => {
    try { readFileSync(join(browser.userDataDir, 'Local State')); return true; } catch { return false; }
  },
  readFile: (path) => { try { return readFileSync(path, 'utf8'); } catch { return null; } },
  writeFile: (path, content) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content, { mode: 0o644 }); },
  removeFile: (path) => { rmSync(path, { force: true }); },
  regGet: async (key) => {
    const out = await reg(['query', key, '/v', 'update_url']);
    if (out.code !== 0) return null;
    const m = /update_url\s+REG_SZ\s+(.*?)\s*$/m.exec(out.stdout);
    return m ? m[1]! : null;
  },
  regSet: async (key, value) => { await reg(['add', key, '/v', 'update_url', '/t', 'REG_SZ', '/d', value, '/f']); },
  regDelete: async (key) => { await reg(['delete', key, '/f']); },
};
