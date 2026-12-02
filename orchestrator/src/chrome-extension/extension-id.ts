/**
 * The identifier of the Timon Chrome extension, the same in every profile of every browser.
 *
 * An unpacked extension gets an id derived from its folder's path, so it would differ per machine (and per
 * checkout). `extensions/chrome/manifest.json` carries a `key` (the public half of an RSA key, never a secret): Chrome
 * derives the id from it, so loading that folder anywhere gives `TIMON_EXTENSION_ID`. A test recomputes the id from the
 * manifest's key and fails if the two ever drift.
 *
 * The Chrome Web Store assigns the published item its own id (its key is Google's). Put it in
 * `WEB_STORE_EXTENSION_ID` when the listing exists; both ids are then accepted for the automatic pairing.
 */
import { createHash } from 'node:crypto';

export const TIMON_EXTENSION_ID = 'ilpelimkemhnfbmplblingkmhjencclf';
/**
 * Empty until the extension is published on the Chrome Web Store. Maintainers set it, once, when the listing exists
 * (`extensions/chrome/store/PUBLISHING.md`): the app and the daemon then send people to the store page instead of the
 * provisional developer-mode instructions.
 */
export const WEB_STORE_EXTENSION_ID = '';
/**
 * The Microsoft Edge Add-ons store is not the Chrome Web Store: an extension listed there has its own id and its own update
 * address. Empty until it is published there; Edge is only given the extension when this is set.
 */
export const EDGE_ADDONS_EXTENSION_ID = '';

const ID_RE = /^[a-p]{32}$/;

/**
 * The Chrome Web Store id in force: `TIMON_CHROME_WEB_STORE_ID` (tests, an unpublished or private listing) when it is a valid
 * id, else the constant above. The one place every part of Timon reads it from, so setting it once turns on everything that
 * waits for the store: the store page, the "add to all my profiles" button, the pairing of the store's extension.
 */
export function webStoreExtensionId(env: NodeJS.ProcessEnv = process.env): string | null {
  const fromEnv = env.TIMON_CHROME_WEB_STORE_ID?.trim() ?? '';
  if (ID_RE.test(fromEnv)) return fromEnv;
  return ID_RE.test(WEB_STORE_EXTENSION_ID) ? WEB_STORE_EXTENSION_ID : null;
}

/** The Edge Add-ons id in force: `TIMON_EDGE_ADDONS_ID` when valid, else the constant, else `null`. */
export function edgeAddonsExtensionId(env: NodeJS.ProcessEnv = process.env): string | null {
  const fromEnv = env.TIMON_EDGE_ADDONS_ID?.trim() ?? '';
  if (ID_RE.test(fromEnv)) return fromEnv;
  return ID_RE.test(EDGE_ADDONS_EXTENSION_ID) ? EDGE_ADDONS_EXTENSION_ID : null;
}

/** The extension ids the automatic pairing serves. `TIMON_CHROME_EXTENSION_IDS` (comma-separated) adds some: forks, test builds. */
export function knownExtensionIds(env: NodeJS.ProcessEnv = process.env): string[] {
  const extra = (env.TIMON_CHROME_EXTENSION_IDS ?? '').split(',').map((s) => s.trim()).filter((s) => ID_RE.test(s));
  const published = [webStoreExtensionId(env), edgeAddonsExtensionId(env)].filter((id): id is string => id !== null);
  return [...new Set([TIMON_EXTENSION_ID, ...published, ...extra])];
}

export function isKnownExtensionId(id: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return knownExtensionIds(env).includes(id);
}

/** The id Chrome derives from a manifest `key` (base64 of the DER public key): the first 128 bits of its SHA-256, as letters a–p. */
export function extensionIdOfKey(keyBase64: string): string {
  const hex = createHash('sha256').update(Buffer.from(keyBase64, 'base64')).digest('hex').slice(0, 32);
  return [...hex].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
}

/** The store page that adds the extension to a profile, or null while the extension is not published. */
export function webStoreUrl(id: string | null = webStoreExtensionId()): string | null {
  return id !== null && ID_RE.test(id) ? `https://chromewebstore.google.com/detail/${id}` : null;
}
