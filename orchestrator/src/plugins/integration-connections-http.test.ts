/** `/api/integrations/connections`: who may set a connection up, and what an agent may do with it. Refusals first. */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { dbApi } from '../db.js';
import { createDaemonAuthMiddleware } from '../plugins-bundled/http/auth.js';
import { hashSessionToken, issueSessionToken, SESSION_COOKIE } from '../users/session.js';
import { issueMissionApiToken } from '../users/api-tokens.js';
import { registerIntegrationConnectionRoutes } from './integration-connections-http.js';
import { integrationRegistries } from './integration-host.js';
import { PluginIntegrationScope } from './integration-registry.js';
import { IntegrationService } from './integration-service.js';
import { IntegrationStore } from './integration-store.js';
import { setRedactionSource } from '../secrets/redact.js';
import type { PluginConnectionAccess, PluginMessagingConnection, PluginTransportDefinition } from './integration-types.js';

const pluginId = 'http-witness';
const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

function account(name: string, superadmin = false) {
  const id = randomUUID();
  createTestAccount(dbApi, { id, email: `${name}-${id}@example.test`, name, passwordHash: 'unused', isSuperadmin: superadmin, status: 'active' });
  grantTestPermissions(dbApi, id, [`plugin:${pluginId}`]);
  const token = issueSessionToken();
  dbApi.createSession({ tokenHash: hashSessionToken(token), userId: id, expiresAt: Date.now() + 600_000 });
  return { id, cookie: `${SESSION_COOKIE}=${token}` };
}
function missionToken(ownerUserId: string): string {
  const missionId = randomUUID();
  dbApi.createMission(missionId, 'witness', 'work', undefined, ownerUserId);
  return `Bearer ${issueMissionApiToken(missionId)}`;
}

async function fixture() {
  const store = new IntegrationStore(join(mkdtempSync(join(tmpdir(), 'integration-connections-')), 'integrations.db'));
  const service = new IntegrationService(store, { assert: () => undefined, secret: () => undefined, spawn: async () => randomUUID(), mission: async () => undefined });
  const scope = new PluginIntegrationScope(pluginId);
  const posts: { placeId: string; text: string }[] = [];
  const { id: transport } = scope.register(integrationRegistries.transports, {
    name: 'chat', version: 1, configSchema: z.object({}) as unknown as PluginTransportDefinition['configSchema'],
    listen: () => undefined, send: () => ({ done: true, checkpoint: null }),
    places: () => ({ places: [{ id: 'C1', kind: 'group', name: 'general' }] }),
    post: (_context, post) => { posts.push({ placeId: post.placeId, text: post.text }); return { messageId: 'm1' }; },
  });
  cleanup.push(() => store.close(), () => service.stop(), () => scope.dispose());
  const app = express();
  app.use(createDaemonAuthMiddleware({ token: 'daemon-test-token', required: true }));
  app.use(express.json());
  registerIntegrationConnectionRoutes(app, service);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  cleanup.push(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/integrations`;
  const call = async (method: string, path: string, who: string | null, body?: unknown) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (who === 'daemon') headers.authorization = 'Bearer daemon-test-token';
    else if (who?.startsWith('Bearer ')) headers.authorization = who;
    else if (who) headers.cookie = who;
    const res = await fetch(base + path, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const text = await res.text();
    return { status: res.status, text, body: JSON.parse(text) as Record<string, unknown> };
  };
  const connect = (ownerUserId: string): PluginMessagingConnection => {
    const connection: PluginMessagingConnection = {
      id: randomUUID(), pluginId, identity: { ownerUserId }, transport, agent: 'witness',
      config: { endpoint: 'config-witness' }, secretRefs: { token: 'secret-ref-witness' }, enabled: true, revision: 1,
    };
    store.createConnection(connection);
    return connection;
  };
  return { store, service, call, connect, posts };
}
const place = { id: 'C1', kind: 'group', name: 'general', members: 'listed', post: true };
/** [method, path under a connection, body] of every setting. */
const SETTINGS: [string, string, unknown?][] = [
  ['POST', '/claim', {}], ['DELETE', '/owner'], ['PUT', '/people', { place: 'C1', sender: 'U1', decision: 'allow' }],
  ['GET', '/places'], ['PUT', '/places', place], ['DELETE', '/places', { id: 'C1' }],
];
const AGENT: [string, string, unknown?][] = [['GET', '/post-places'], ['POST', '/connections/ID/post', { place: 'C1', text: 'hi' }]];

test('anonymous and the daemon token are refused on every route', async () => {
  const f = await fixture(); const a = account('a'); const { id } = f.connect(a.id);
  f.store.access.putPlace(id, place as Parameters<typeof f.store.access.putPlace>[1]);
  for (const [who, status] of [[null, 401], ['daemon', 403]] as const) {
    assert.equal((await f.call('GET', '/connections', who)).status, status);
    for (const [method, path, body] of SETTINGS) assert.equal((await f.call(method, `/connections/${id}${path}`, who, body)).status, status, `${method} ${path}`);
    for (const [method, path, body] of AGENT) assert.equal((await f.call(method, path.replace('ID', id), who, body)).status, status, `${method} ${path}`);
  }
  assert.equal(f.store.access.claimOpen(id), null); assert.equal(f.store.access.places(id).length, 1); assert.deepEqual(f.posts, []);
});

test('an agent sets nothing up, not even on its own user\'s connection', async () => {
  const f = await fixture(); const a = account('a', true); const { id } = f.connect(a.id); const token = missionToken(a.id);
  assert.equal((await f.call('GET', '/connections', token)).status, 403);
  for (const [method, path, body] of SETTINGS) assert.equal((await f.call(method, `/connections/${id}${path}`, token, body)).status, 403, `${method} ${path}`);
  assert.equal(f.store.access.claimOpen(id), null); assert.deepEqual(f.store.access.places(id), []);
});

test('another account\'s connection answers 404, to an administrator too; a plugin\'s own is the administrator\'s', async () => {
  const f = await fixture(); const a = account('a'); const b = account('b'); const root = account('root', true);
  const { id } = f.connect(a.id); const own = f.connect(`plugin:${pluginId}`);
  for (const who of [b, root]) for (const [method, path, body] of SETTINGS) {
    assert.equal((await f.call(method, `/connections/${id}${path}`, who.cookie, body)).status, 404, `${method} ${path}`);
  }
  assert.equal(f.store.access.claimOpen(id), null);
  assert.deepEqual((await f.call('GET', '/connections', b.cookie)).body, { connections: [] });
  assert.equal((await f.call('POST', `/connections/${own.id}/claim`, b.cookie, {})).status, 404);
  assert.equal((await f.call('POST', `/connections/${own.id}/claim`, root.cookie, {})).status, 200);
  const listed = (await f.call('GET', '/connections', root.cookie)).body.connections as { id: string }[];
  assert.deepEqual(listed.map((one) => one.id), [own.id]);
});

test('the owner claims, decides on people and opens places; nothing secret comes back', async () => {
  const f = await fixture(); const a = account('a'); const { id } = f.connect(a.id);
  const claim = (await f.call('POST', `/connections/${id}/claim`, a.cookie, {})).body as { code: string; expiresAt: number };
  assert.match(claim.code, /^TIMON-/);
  f.store.access.check(id, { id: 'U2', name: 'Bob' }, { id: 'C1', kind: 'group' });
  assert.equal((await f.call('PUT', `/connections/${id}/people`, a.cookie, { place: 'C1', sender: 'U2', decision: 'allow' })).status, 200);
  assert.equal((await f.call('PUT', `/connections/${id}/people`, a.cookie, { place: 'C1', sender: 'U9', decision: 'allow' })).status, 404);
  assert.equal((await f.call('PUT', `/connections/${id}/people`, a.cookie, { place: 'C1', sender: 'U2', decision: 'own' })).status, 400);
  assert.deepEqual((await f.call('GET', `/connections/${id}/places`, a.cookie)).body, { places: [{ id: 'C1', kind: 'group', name: 'general' }] });
  assert.equal((await f.call('PUT', `/connections/${id}/places`, a.cookie, place)).status, 200);
  assert.equal((await f.call('PUT', `/connections/${id}/places`, a.cookie, { ...place, kind: 'direct', members: 'everyone' })).status, 400);
  const listed = await f.call('GET', '/connections', a.cookie);
  const [connection] = listed.body.connections as { claimExpiresAt: number; access: PluginConnectionAccess; status: { state: string }; offers: unknown }[];
  assert.equal(connection!.claimExpiresAt, claim.expiresAt); assert.equal(connection!.status.state, 'off');
  assert.deepEqual(connection!.access.people.map((person) => person.id), ['U2']); assert.deepEqual(connection!.access.places, [place]);
  assert.deepEqual(connection!.offers, { listens: true, choosesPlaces: true, posts: true, hostAccess: true });
  for (const witness of [claim.code, 'config-witness', 'secret-ref-witness']) assert.ok(!listed.text.includes(witness), witness);
  f.store.access.claimWithText(id, { id: 'U1' }, claim.code);
  assert.equal((await f.call('DELETE', `/connections/${id}/owner`, a.cookie)).status, 200); assert.equal(f.store.access.owner(id), undefined);
  assert.equal((await f.call('DELETE', `/connections/${id}/places`, a.cookie, { id: 'C1' })).status, 200);
  assert.equal((await f.call('DELETE', `/connections/${id}/places`, a.cookie, { id: 'C1' })).status, 404);
});

test('a mission writes only through its owner\'s connections, in open places, with secrets masked', async () => {
  const f = await fixture(); const a = account('a'); const b = account('b');
  const { id } = f.connect(a.id); const foreign = f.connect(b.id);
  setRedactionSource(() => ['vault-value-witness']); cleanup.push(() => setRedactionSource(() => []));
  const put = (connection: string, over = {}) => f.store.access.putPlace(connection, { ...place, ...over } as Parameters<typeof f.store.access.putPlace>[1]);
  put(foreign.id); put(id, { id: 'C2', post: false });
  const token = missionToken(a.id);
  assert.deepEqual((await f.call('GET', '/post-places', token)).body, { connections: [] });
  assert.equal((await f.call('POST', `/connections/${foreign.id}/post`, token, { place: 'C1', text: 'hi' })).status, 404);
  assert.equal((await f.call('POST', `/connections/${id}/post`, token, { place: 'C2', text: 'hi' })).status, 403);
  assert.equal((await f.call('POST', `/connections/${id}/post`, token, { place: 'C1', text: 'hi' })).status, 403);
  put(id);
  assert.deepEqual((await f.call('GET', '/post-places', token)).body.connections, [
    { id, transport: `${pluginId}:chat@1`, agent: 'witness', places: [{ id: 'C1', kind: 'group', name: 'general' }] },
  ]);
  const sent = await f.call('POST', `/connections/${id}/post`, token, { place: 'C1', text: 'key: vault-value-witness' });
  assert.equal(sent.status, 201); assert.deepEqual(sent.body, { ok: true, messageId: 'm1' });
  assert.equal(f.posts.length, 1); assert.doesNotMatch(f.posts[0]!.text, /vault-value-witness/);
  assert.equal((await f.call('POST', `/connections/${id}/post`, token, { place: 'C1', text: '' })).status, 400);
});
