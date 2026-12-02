/**
 * "Add to all my profiles": the person's one gesture to have the Timon extension offered in every profile of the Chromium
 * browsers on this computer, through the browsers' own "external extensions" entry (`host/chrome-external-extensions.ts`
 * writes it). The browser then asks the person, once per profile, to enable the extension; as each profile does, it pairs by
 * itself (the same pairing as "Add to this profile", with no click).
 *
 * It needs a store: the entry points at the Chrome Web Store item, so nothing is written while no store id is configured
 * (`extension-id.ts`). The profiles that are not connected yet are then watched in the background, for a long while, so a
 * profile the person enables hours later still connects; one they never enable simply stays "not added".
 *
 * Removing takes the entry away (new profiles and new installs are no longer offered it). An extension already installed stays
 * until the person removes it from Chrome: Timon cannot, and says so.
 */
import { homedir } from 'node:os';
import {
  externalExtensionsState, offerFor, placeExternalExtensions, removeExternalExtensions, systemExternalExtensionsIo,
  type ExternalBrowserState, type ExternalExtensionsIo,
} from '../host/chrome-external-extensions.js';
import type { ChromeEnv, ChromeFlavourKey } from '../host/chrome-profiles.js';
import { addExtensionToProfile, profileSetupList } from './autonomous.js';
import { webStoreExtensionId } from './extension-id.js';

export type EverywhereStatus = {
  /** A store id is configured: the entry can be written. Otherwise the button waits for the publication. */
  available: boolean;
  /** The entry is in place for every browser that can take it (and there is at least one). */
  placed: boolean;
  browsers: ExternalBrowserState[];
};

type Env = { ctx?: ChromeEnv; io?: ExternalExtensionsIo };
const realCtx = (): ChromeEnv => ({ platform: process.platform, home: homedir(), env: process.env });

/** How long the profiles are watched after the entry was written: Chrome only offers it at its next start, and the person decides when. */
export const EVERYWHERE_WATCH_MS = 6 * 60 * 60 * 1000;
const EVERYWHERE_POLL_MS = 5_000;

export async function everywhereStatus(opts: Env = {}): Promise<EverywhereStatus> {
  const ctx = opts.ctx ?? realCtx();
  const available = webStoreExtensionId(ctx.env) !== null;
  if (!available) return { available: false, placed: false, browsers: [] };
  const browsers = await externalExtensionsState(ctx, opts.io ?? systemExternalExtensionsIo);
  return { available, placed: browsers.length > 0 && browsers.every((b) => b.placed), browsers };
}

export class EverywhereError extends Error {
  constructor(readonly code: 'no_store_id' | 'no_browser', message: string) { super(message); }
}

/** Writes the entry, then watches every profile that is not connected. Returns at once; `watching` settles when the watching ends (tests). */
export async function connectEverywhere(userId: string, opts: Env & { watchMs?: number; pollMs?: number } = {}): Promise<EverywhereStatus & { profiles: number; watching: Promise<void> }> {
  const ctx = opts.ctx ?? realCtx();
  if (webStoreExtensionId(ctx.env) === null) {
    throw new EverywhereError('no_store_id', 'The Timon extension is not on the Chrome Web Store yet, so there is nothing for the browsers to install. Use "Add to this profile" on a profile in the meantime.');
  }
  const browsers = await placeExternalExtensions(ctx, opts.io ?? systemExternalExtensionsIo);
  if (browsers.length === 0) throw new EverywhereError('no_browser', 'No Chromium browser that can install the extension was found on this computer.');
  const todo = profileSetupList(userId).filter((p) => p.state !== 'connected' && p.state !== 'paired' && offerFor({ key: p.id.split('|')[0] as ChromeFlavourKey }, ctx.env) !== null);
  const jobs = todo.map((p) => addExtensionToProfile(userId, p.id, { openInstallPage: false, installWaitMs: opts.watchMs ?? EVERYWHERE_WATCH_MS, pollMs: opts.pollMs ?? EVERYWHERE_POLL_MS })?.done ?? Promise.resolve());
  return { ...(await everywhereStatus(opts)), profiles: todo.length, watching: Promise.all(jobs).then(() => undefined) };
}

/** Takes the entry away. The extension already installed in a profile stays: the person removes it from Chrome. */
export async function disconnectEverywhere(opts: Env = {}): Promise<EverywhereStatus> {
  const ctx = opts.ctx ?? realCtx();
  if (webStoreExtensionId(ctx.env) !== null) await removeExternalExtensions(ctx, opts.io ?? systemExternalExtensionsIo);
  return everywhereStatus(opts);
}
