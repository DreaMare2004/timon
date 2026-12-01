/**
 * The GitHub picture the daemon fetches for the app: only the picture host,
 * refused before any resolution or connection otherwise, even after a
 * redirect; an image only, a small one; kept a few minutes. The transport is
 * injected: nothing here reaches GitHub.
 */
import './test-home.js';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { FetchDeps, ResolvedAddress, TransportResponse } from './chat-media-fetch.js';
import { AVATAR_CACHE_MS, AVATAR_MAX_BYTES, forgetForgeAvatars, readForgeAvatar } from './forge-avatar.js';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const AVATAR = 'https://avatars.githubusercontent.com/u/583231?v=4&s=40';

type Route = { status: number; headers?: Record<string, string>; body?: Buffer };

function transport(routes: Record<string, Route>): FetchDeps & { resolved: string[]; connects: string[] } {
  const resolved: string[] = [];
  const connects: string[] = [];
  return {
    resolved,
    connects,
    resolve: async (host): Promise<ResolvedAddress[]> => { resolved.push(host); return [{ address: '185.199.108.133', family: 4 }]; },
    request: async (url): Promise<TransportResponse> => {
      connects.push(url.href);
      const route = routes[url.href] ?? { status: 404 };
      return {
        status: route.status,
        headers: route.headers ?? {},
        body: (async function* () { if (route.body) yield route.body; })(),
        close: () => {},
      };
    },
  };
}

beforeEach(() => forgetForgeAvatars());

test('a picture of the avatar host is fetched, sniffed, and kept a few minutes', async () => {
  const fetchDeps = transport({ [AVATAR]: { status: 200, headers: { 'content-type': 'image/png' }, body: PNG } });
  let clock = 1_000;
  const deps = { fetchDeps, now: () => clock };
  const first = await readForgeAvatar(AVATAR, deps);
  assert.ok(first.ok);
  assert.equal(first.avatar.mime, 'image/png');
  assert.equal(first.cached, false);
  assert.deepEqual(fetchDeps.connects, [AVATAR]);
  const again = await readForgeAvatar(AVATAR, deps);
  assert.ok(again.ok && again.cached);
  assert.equal(fetchDeps.connects.length, 1);
  clock += AVATAR_CACHE_MS;
  assert.ok((await readForgeAvatar(AVATAR, deps)).ok);
  assert.equal(fetchDeps.connects.length, 2);
});

test('the same picture asked twice at once is fetched once', async () => {
  const fetchDeps = transport({ [AVATAR]: { status: 200, headers: { 'content-type': 'image/png' }, body: PNG } });
  const [a, b] = await Promise.all([readForgeAvatar(AVATAR, { fetchDeps }), readForgeAvatar(AVATAR, { fetchDeps })]);
  assert.ok(a.ok && b.ok);
  assert.equal(fetchDeps.connects.length, 1);
});

test('another host is refused before any resolution or connection', async () => {
  const fetchDeps = transport({});
  for (const url of [
    'https://evil.example/u/1',
    'https://avatars.githubusercontent.com.evil.example/u/1',
    'https://127.0.0.1/u/1',
    'http://avatars.githubusercontent.com/u/1',
    'https://avatars.githubusercontent.com:444/u/1',
    'https://avatars.githubusercontent.com/../admin',
    'file:///etc/passwd',
  ]) {
    const out = await readForgeAvatar(url, { fetchDeps });
    assert.equal(out.ok, false, url);
    assert.equal(!out.ok && out.code, 'avatar_url_refused', url);
    assert.equal(!out.ok && out.status, 400, url);
  }
  assert.deepEqual(fetchDeps.resolved, []);
  assert.deepEqual(fetchDeps.connects, []);
});

test('a redirect off the picture host is not followed', async () => {
  const fetchDeps = transport({ [AVATAR]: { status: 302, headers: { location: 'https://evil.example/steal.png' } } });
  const out = await readForgeAvatar(AVATAR, { fetchDeps });
  assert.equal(!out.ok && out.code, 'avatar_unavailable');
  assert.deepEqual(fetchDeps.resolved, ['avatars.githubusercontent.com']);
  assert.deepEqual(fetchDeps.connects, [AVATAR]);
});

test('an SVG, a page, a video or a large picture is refused, and nothing is kept', async () => {
  const big = Buffer.concat([PNG, Buffer.alloc(AVATAR_MAX_BYTES)]);
  for (const route of [
    { status: 200, headers: { 'content-type': 'image/svg+xml' }, body: SVG },
    { status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from('<html>') },
    { status: 200, headers: { 'content-type': 'image/png' }, body: SVG },
    { status: 200, headers: { 'content-type': 'video/webm', 'content-length': '40' }, body: Buffer.alloc(40) },
    { status: 200, headers: { 'content-type': 'image/png' }, body: big },
    { status: 200, headers: { 'content-type': 'image/png', 'content-length': String(AVATAR_MAX_BYTES + 1) }, body: PNG },
    { status: 500 },
  ]) {
    forgetForgeAvatars();
    const out = await readForgeAvatar(AVATAR, { fetchDeps: transport({ [AVATAR]: route }) });
    assert.equal(out.ok, false, JSON.stringify(route.headers));
    assert.equal(!out.ok && out.status, 502);
  }
  const fetchDeps = transport({ [AVATAR]: { status: 200, headers: { 'content-type': 'image/png' }, body: PNG } });
  const fresh = await readForgeAvatar(AVATAR, { fetchDeps });
  assert.ok(fresh.ok && !fresh.cached);
});
