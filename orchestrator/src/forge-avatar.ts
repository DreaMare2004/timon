/**
 * A GitHub picture fetched by the daemon for the app, so the window of a pull
 * request shows faces while the app's content policy stays
 * `img-src 'self' data: blob:`: the browser never talks to GitHub, and the
 * reader's address never reaches it.
 *
 * Fetching on a browser's behalf makes the daemon the one asking, so the
 * address is the first thing checked: only `githubAvatarUrl` addresses
 * (`avatars.githubusercontent.com`, its two path forms, its known query keys),
 * rebuilt from their parts. The transport is `fetchRemoteMedia`'s (public
 * addresses only, pinned connection, bytes sniffed, size capped while
 * streaming), with its name resolution narrowed to that one host, so a
 * redirect elsewhere fails too. An image only, a small one, kept a few
 * minutes; nothing logs the address.
 */
import { fetchRemoteMedia, MediaFetchError, systemResolve, type FetchDeps } from './chat-media-fetch.js';
import { AVATAR_HOST, githubAvatarUrl } from './host/forge-pull-view.js';

/** A 40 px picture weighs a few kilobytes; a large one is refused. */
export const AVATAR_MAX_BYTES = 256 * 1024;
/** How long a picture is served again without asking GitHub. */
export const AVATAR_CACHE_MS = 10 * 60_000;
/** Most pictures kept: a page names a few dozen people at most. */
const AVATAR_CACHE_SIZE = 300;
const AVATAR_TIMEOUT_MS = 10_000;

export type ForgeAvatar = { bytes: Buffer; mime: string };

export type AvatarOutcome =
  | { ok: true; avatar: ForgeAvatar; cached: boolean }
  | { ok: false; status: 400; code: 'avatar_url_refused'; reason: string }
  | { ok: false; status: 502; code: 'avatar_unavailable'; reason: string };

export type AvatarDeps = {
  /** Stands in for the transport in tests: nothing in the suite reaches GitHub. */
  fetchDeps?: FetchDeps;
  now?: () => number;
};

type Entry = { at: number; avatar: ForgeAvatar };
const cache = new Map<string, Entry>();
/** One fetch per address at a time: a page names the same person many times. */
const inFlight = new Map<string, Promise<ForgeAvatar>>();

export function forgetForgeAvatars(): void {
  cache.clear();
  inFlight.clear();
}

function remember(key: string, entry: Entry): void {
  cache.delete(key);
  cache.set(key, entry);
  while (cache.size > AVATAR_CACHE_SIZE) cache.delete(cache.keys().next().value as string);
}

async function fetchAvatar(url: string, deps: FetchDeps): Promise<ForgeAvatar> {
  const resolve = deps.resolve ?? systemResolve;
  const fetched = await fetchRemoteMedia(url, {
    timeoutMs: AVATAR_TIMEOUT_MS,
    ...deps,
    // Each hop is resolved here: a redirect off the picture host fails.
    resolve: (host) => (host.toLowerCase() === AVATAR_HOST ? resolve(host) : Promise.reject(new MediaFetchError('host_refused'))),
    maxImageBytes: AVATAR_MAX_BYTES,
    maxVideoBytes: 0,
  });
  if (fetched.media.kind !== 'image') throw new MediaFetchError('content_type_refused');
  return { bytes: fetched.bytes, mime: fetched.media.mime };
}

export async function readForgeAvatar(raw: string, deps: AvatarDeps = {}): Promise<AvatarOutcome> {
  const url = githubAvatarUrl(raw);
  if (!url) return { ok: false, status: 400, code: 'avatar_url_refused', reason: `only a picture of ${AVATAR_HOST} is served` };
  const now = (deps.now ?? Date.now)();
  const known = cache.get(url);
  if (known && now - known.at < AVATAR_CACHE_MS) return { ok: true, avatar: known.avatar, cached: true };
  let pending = inFlight.get(url);
  if (!pending) {
    pending = fetchAvatar(url, deps.fetchDeps ?? {});
    inFlight.set(url, pending);
    void pending.then(() => undefined, () => undefined).finally(() => {
      if (inFlight.get(url) === pending) inFlight.delete(url);
    });
  }
  try {
    const avatar = await pending;
    remember(url, { at: now, avatar });
    return { ok: true, avatar, cached: false };
  } catch (err) {
    // A `MediaFetchError` says a fixed sentence; anything else is not echoed.
    const reason = err instanceof MediaFetchError ? err.message : 'the picture could not be downloaded';
    return { ok: false, status: 502, code: 'avatar_unavailable', reason };
  }
}
