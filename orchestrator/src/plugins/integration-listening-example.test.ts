/** `examples/plugin-messaging-listener`, installed as a third party's package and talking to its own local chat server. */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { addPlugin } from './install.js';
import { getHost } from '../host/index.js';
import { hashPluginDirectory } from './signature.js';
import { PluginLoader } from './loader.js';
import { daemonHost } from './context.js';
import { createHttpPlugin } from '../kernel/http-service.js';
import { startIntegrationRuntime } from './integration-runtime.js';
import { registerIntegrationConnectionRoutes } from './integration-connections-http.js';
import { createDaemonAuthMiddleware } from '../plugins-bundled/http/auth.js';
import { showMissionMedia } from '../plugins-bundled/missions/routes.js';
import { hashSessionToken, issueSessionToken, SESSION_COOKIE } from '../users/session.js';
import { issueMissionApiToken } from '../users/api-tokens.js';
import { dbApi } from '../db.js';
import { createSecret } from '../secrets/store.js';
import { TimonConfigSchema } from '../config/schema.js';
import { resetConfig, setConfig } from '../config/load.js';
import type { PluginMessagingConnection } from './integration-types.js';

type Sent = { place: string; text: string; file?: { name: string; mime: string; base64: string }; buttons?: { label: string; value: string }[] };
type Chat = { server: Server; messages: Sent[]; reactions: { message: string; state: string }[]; mostReaders: number; say(event: Record<string, unknown>): void };

const id = 'messaging-listener';
const token = 'witness-chat-token';
const home = mkdtempSync(join(tmpdir(), 'sdk-listener-installed-'));
const pluginsDir = join(home, 'plugins');
const example = fileURLToPath(new URL('../../../examples/plugin-messaging-listener', import.meta.url));
const keys = generateKeyPairSync('ed25519');
const publicKeys = [{ keyId: 'example-test-key', publicKey: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() }];
const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); resetConfig(); });

before(async () => {
  const source = join(home, 'package');
  cpSync(example, source, { recursive: true, filter: (path) => !/(tsconfig\.json|server\.mjs)$/.test(path) });
  const hash = hashPluginDirectory(source);
  writeFileSync(join(source, 'SIGNATURE'), JSON.stringify({ alg: 'ed25519', keyId: publicKeys[0]!.keyId, hash, sig: sign(null, Buffer.from(hash, 'hex'), keys.privateKey).toString('base64') }));
  const config = join(home, 'timon.config.json');
  writeFileSync(config, '{}');
  const result = await addPlugin(source, pluginsDir, { config, publicKeys, npm: async (args, cwd) => {
    const run = await getHost().execAsync('npm', [...args, '--offline', '--install-links'], { cwd, env: { ...process.env, npm_config_cache: join(home, 'npm-cache') }, maxBuffer: 16 * 1024 * 1024 });
    assert.equal(run.code, 0, run.stderr);
  } });
  assert.equal(result.refused, null);
  createSecret({ name: 'LOCAL_CHAT', value: token, grants: [`agent:plugin:${id}`] });
});

async function listening(server: Server): Promise<string> {
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  cleanup.push(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

test('claim, talk, follow the conversation, ask, post and restart, with nothing listening on the machine', { timeout: 90_000 }, async () => {
  setConfig(TimonConfigSchema.parse({ pluginPolicy: { http: { allow: ['127.0.0.1'] } } }));
  const { createChatServer } = await import(new URL('../../../examples/plugin-messaging-listener/server.mjs', import.meta.url).href) as { createChatServer(options: { token: string }): Chat };
  const chat = createChatServer({ token });
  const chatUrl = await listening(chat.server);
  const user = createTestAccount(dbApi, { email: `${randomUUID()}@example.test`, name: 'Owner', passwordHash: 'unused' });
  grantTestPermissions(dbApi, user.id, [`plugin:${id}`, 'connections:read', 'connections:write', 'missions:spawn', 'missions:read', 'secrets:read', 'questions:answer']);
  const session = issueSessionToken();
  dbApi.createSession({ tokenHash: hashSessionToken(session), userId: user.id, expiresAt: Date.now() + 600_000 });

  // The missions are real, the model behind them is not.
  const prompts: string[] = [];
  let answer: string | null = 'first answer';
  let shows: string | null = null;
  const turn = async (missionId: string, receiptId: string, text: string): Promise<void> => {
    prompts.push(text);
    dbApi.insertEvent(missionId, 'user', { origin: { kind: 'channel', receipt_id: receiptId } });
    if (shows) await showMissionMedia(dbApi.getMission(missionId)!, { src: shows }, { byAgent: true });
    if (answer !== null) dbApi.insertEvent(missionId, 'result', { result: answer });
  };
  let base = '';
  let runtime!: ReturnType<typeof startIntegrationRuntime>;
  let stop!: () => Promise<void>;
  const start = async (): Promise<void> => {
    const app = express();
    app.use(createDaemonAuthMiddleware({ token: 'daemon-only-token', required: true })); app.use(express.json());
    const root = new Context(); await root.plugin(createHttpPlugin(app));
    runtime = startIntegrationRuntime();
    const { host } = runtime.service;
    host.spawn = async (connection, receipt, _signal, { message }) => {
      const missionId = randomUUID();
      dbApi.createMission(missionId, connection.agent, message.text, { channel: `plugin:${id}`, meta: { channel_receipt_id: receipt.id, integration_connection_id: connection.id } }, connection.identity.ownerUserId);
      await turn(missionId, receipt.id, message.text);
      return missionId;
    };
    host.send = async (_connection, receipt, missionId, _signal, { message }) => { await turn(missionId, receipt.id, message.text); return 'sent'; };
    registerIntegrationConnectionRoutes(app, runtime.service);
    const loader = new PluginLoader(root, { dir: pluginsDir, host: daemonHost(root), publicKeys, plugins: () => ({ [id]: { enabled: true, allowLocalHttp: true } }) });
    const [record] = await loader.update(); assert.equal(record?.state, 'active', JSON.stringify(record));
    const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    stop = async () => { await loader.dispose(); await runtime.stop(); await root.fiber.dispose(); await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }); };
  };
  await start(); cleanup.push(() => stop());
  const api = async (path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST', headers: Record<string, string> = { cookie: `${SESSION_COOKIE}=${session}` }) => {
    const response = await fetch(base + path, { method, headers: { ...headers, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const text = await response.text(); assert.ok(response.ok, `${method} ${path}: ${response.status} ${text}`);
    return JSON.parse(text) as Record<string, unknown>;
  };
  const heard = (text: string) => waitUntil(() => { runtime.service.store.db.prepare('UPDATE receipts SET next_at=0').run(); return chat.messages.some((message) => message.text === text); }, text, 10_000);

  const { connection } = await api(`/api/plugins/${id}/connections`, { agent: 'witness', url: chatUrl, secret: 'LOCAL_CHAT' }) as { connection: PluginMessagingConnection };
  await waitUntil(() => runtime.service.listeners.status(connection.id).state !== 'connecting', 'the listener', 25_000);
  chat.say({ text: 'let me in' }); await heard('Your request was passed on.');
  const { code } = await api(`/api/integrations/connections/${connection.id}/claim`, {}) as { code: string };
  chat.say({ text: code }); await heard('You are now the owner of this connection.');
  assert.deepEqual(prompts, []);

  chat.say({ text: 'hello' }); await heard('first answer');
  answer = 'second answer'; chat.say({ text: 'and now?' }); await heard('second answer');
  assert.deepEqual(prompts, ['hello', 'and now?']);
  const missions = runtime.service.store.db.prepare('SELECT DISTINCT mission_id FROM receipts WHERE mission_id IS NOT NULL').all() as { mission_id: string }[];
  assert.equal(missions.length, 1, 'one conversation, one mission');
  // The chat shows the reply before the host learns it was sent, which is when it ends the reaction.
  await waitUntil(() => chat.reactions.length >= 4, 'the end of both replies', 10_000);
  assert.deepEqual(chat.reactions.map(({ state }) => state), ['seen', 'done', 'seen', 'done']);

  const picture = Buffer.from([255, 216, 255, 1]).toString('base64');
  answer = 'here it is'; shows = `data:image/jpeg;base64,${picture}`; chat.say({ text: 'show me' });
  await waitUntil(() => { runtime.service.store.db.prepare('UPDATE receipts SET next_at=0').run(); return chat.reactions.length >= 6; }, 'the end of the reply with a file', 10_000);
  assert.deepEqual(chat.messages.slice(-2).map(({ text, file }) => [text, file?.mime, file?.base64]), [['here it is', undefined, undefined], ['', 'image/jpeg', picture]]);
  shows = null;

  answer = null; chat.say({ text: 'choose' });
  await waitUntil(() => prompts.length === 4, 'the turn that asks', 10_000);
  await waitUntil(() => runtime.service.store.turnOfMission(missions[0]!.mission_id) !== undefined, 'the turn', 10_000);
  const { requestPermission } = await import('../permissions.js');
  const decision = requestPermission({ mission_id: missions[0]!.mission_id, agent: 'witness', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: randomUUID() });
  await waitUntil(() => chat.messages.some((message) => !!message.buttons?.length), 'the buttons', 10_000);
  const [allow] = chat.messages.at(-1)!.buttons!;
  assert.ok(allow!.value.length <= 40 && /^[\x21-\x7e]+$/.test(allow!.value), 'fits the smallest button value of the platforms');
  chat.say({ kind: 'button', value: allow!.value, sender: { id: 'someone' } }); await heard('This choice is not yours to make.');
  chat.say({ kind: 'button', value: allow!.value });
  assert.equal((await decision).behavior, 'allow');

  const agent = { authorization: `Bearer ${issueMissionApiToken(missions[0]!.mission_id)}` };
  const { places } = await api(`/api/integrations/connections/${connection.id}/places`) as { places: object[] };
  await api(`/api/integrations/connections/${connection.id}/places`, { ...places[0], members: 'listed', post: true }, 'PUT');
  await api(`/api/integrations/connections/${connection.id}/post`, { place: 'general', text: 'the report' }, 'POST', agent);
  assert.equal(chat.messages.at(-1)!.place, 'general');

  // The service sends its whole history again to a reader that starts over.
  await stop(); answer = 'after the restart'; await start();
  chat.say({ text: 'still there?', conversation: 'other' }); await heard('after the restart');
  assert.deepEqual(prompts.slice(4), ['still there?']); assert.equal(chat.mostReaders, 1);
  assert.ok(!JSON.stringify(runtime.service.store.db.prepare('SELECT * FROM receipts').all()).includes(token));
  await api(`/api/plugins/${id}/connections/${connection.id}`, undefined, 'DELETE');
  assert.equal(runtime.service.store.getConnection(connection.id), undefined);
});
