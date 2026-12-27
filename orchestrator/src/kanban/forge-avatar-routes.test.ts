/**
 * `GET /api/forge/avatar`: a signed-in person holding `projects:manage` gets
 * a GitHub picture; anyone else, the daemon token and the missions included,
 * is refused before anything is fetched, and so is any other host.
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, beforeEach, test } from 'node:test';
import express from 'express';
import type { TransportResponse } from '../chat-media-fetch.js';
import { forgetForgeAvatars } from '../forge-avatar.js';
import type { RequestAuth, UserRow } from '../users/identity.js';
import '../../tests/helpers/board.js';
import { registerForgeAvatarRoutes } from '../../../plugins/kanban/src/forge-avatar-routes.js';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const AVATAR = 'https://avatars.githubusercontent.com/u/583231?v=4&s=40';
const connects: string[] = [];

type Who = 'anonymous' | 'person' | 'reader' | 'device' | 'daemon' | 'mission';
const AUTH: Record<Exclude<Who, 'anonymous'>, RequestAuth> = {
  person: { kind: 'session', user: null, isSuperadmin: true },
  // An account holding no role: `projects:manage` is not among its rights.
  reader: { kind: 'session', user: { id: 'no-role', is_superadmin: false } as UserRow, isSuperadmin: false },
  device: { kind: 'device', user: null, isSuperadmin: true },
  daemon: { kind: 'daemon-token', user: null, isSuperadmin: true },
  mission: { kind: 'api-token', user: null, isSuperadmin: false, permissions: ['projects:manage'] },
};

const app = express();
// Stand-in for the daemon's auth middleware: no header = anonymous.
app.use((req, _res, next) => {
  const who = req.header('x-test-who') as Who | undefined;
  if (who && who !== 'anonymous') req.auth = AUTH[who];
  next();
});
registerForgeAvatarRoutes(app, {
  fetchDeps: {
    resolve: async () => [{ address: '185.199.108.133', family: 4 }],
    request: async (url): Promise<TransportResponse> => {
      connects.push(url.href);
      const ok = url.href === AVATAR;
      return {
        status: ok ? 200 : 404,
        headers: ok ? { 'content-type': 'image/png' } : {},
        body: (async function* () { if (ok) yield PNG; })(),
        close: () => {},
      };
    },
  },
});
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => { server.close(); });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

const avatarPath = (url: string) => `/api/forge/avatar?url=${encodeURIComponent(url)}`;
const get = (path: string, who: Who) => fetch(`${base}${path}`, { headers: who === 'anonymous' ? {} : { 'x-test-who': who } });

beforeEach(() => {
  connects.length = 0;
  forgetForgeAvatars();
});

test('an anonymous caller is refused, and nothing is fetched', async () => {
  assert.equal((await get(avatarPath(AVATAR), 'anonymous')).status, 401);
  assert.deepEqual(connects, []);
});

test('the daemon token and a mission token are refused: a picture is for a person', async () => {
  for (const who of ['daemon', 'mission'] as const) {
    const res = await get(avatarPath(AVATAR), who);
    assert.equal(res.status, 403, who);
    assert.equal(((await res.json()) as { code: string }).code, 'person_required');
  }
  assert.deepEqual(connects, []);
});

test('a person without projects:manage is refused', async () => {
  assert.equal((await get(avatarPath(AVATAR), 'reader')).status, 403);
  assert.deepEqual(connects, []);
});

test('another host is refused before any fetch', async () => {
  for (const url of [
    'https://evil.example/u/1',
    'https://169.254.169.254/latest/meta-data',
    'http://avatars.githubusercontent.com/u/1',
    'https://avatars.githubusercontent.com.evil.example/u/1',
  ]) {
    const res = await get(avatarPath(url), 'person');
    assert.equal(res.status, 400, url);
    assert.equal(((await res.json()) as { code: string }).code, 'avatar_url_refused');
  }
  assert.equal((await get('/api/forge/avatar', 'person')).status, 400);
  assert.equal((await get(`${avatarPath(AVATAR)}&url=${encodeURIComponent('https://evil.example/x')}`, 'person')).status, 400);
  assert.deepEqual(connects, []);
});

test('a person gets the picture, unsniffable and privately cached for a short while', async () => {
  for (const who of ['person', 'device'] as const) {
    forgetForgeAvatars();
    const res = await get(avatarPath(AVATAR), who);
    assert.equal(res.status, 200, who);
    assert.equal(res.headers.get('content-type'), 'image/png');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('cache-control') ?? '', /^private, max-age=\d+$/);
    assert.match(res.headers.get('content-security-policy') ?? '', /default-src 'none'/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), PNG);
  }
  assert.deepEqual(connects, [AVATAR, AVATAR]);
});

test('a picture GitHub does not serve is a 502, for the window to keep the initial', async () => {
  const res = await get(avatarPath('https://avatars.githubusercontent.com/u/1'), 'person');
  assert.equal(res.status, 502);
  assert.equal(((await res.json()) as { code: string }).code, 'avatar_unavailable');
});
