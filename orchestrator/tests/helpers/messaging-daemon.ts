/**
 * A daemon around one messaging plugin: real queue, real access rules, real
 * routes and vault, on a temporary home. Only the missions are scripted: a test
 * says what the agent answers. For the plugins built on `packages/messaging-kit`.
 *
 *   const daemon = await startMessagingDaemon({ id: 'telegram', apply: (ctx) => installMessaging(ctx, platform, { paceMs: 0 }) });
 *
 * The test file imports `src/test-home.js` and `tests/helpers/paid-license.js` first.
 */
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { createTestAccount, grantTestPermissions } from './accounts.js';
import { waitUntil } from './wait-until.js';
import { TimonConfigSchema } from '../../src/config/schema.js';
import { resetConfig, setConfig } from '../../src/config/load.js';
import { dbApi } from '../../src/db.js';
import { createHttpPlugin } from '../../src/kernel/http-service.js';
import { createDaemonAuthMiddleware } from '../../src/plugins-bundled/http/auth.js';
import { createPluginContext, daemonHost, type PluginContext } from '../../src/plugins/context.js';
import { showMissionMedia } from '../../src/plugins-bundled/missions/routes.js';
import { createUiDocument } from '../../src/ui-documents/model.js';
import { registerIntegrationConnectionRoutes } from '../../src/plugins/integration-connections-http.js';
import type { InboundTurn } from '../../src/plugins/integration-service.js';
import { startIntegrationRuntime } from '../../src/plugins/integration-runtime.js';
import { PLUGIN_API_VERSION, readManifest, type PluginPermission } from '../../src/plugins/manifest.js';
import { issueMissionApiToken } from '../../src/users/api-tokens.js';
import { hashSessionToken, issueSessionToken, SESSION_COOKIE } from '../../src/users/session.js';

/** What a messaging plugin declares in its manifest. */
export const MESSAGING_PERMISSIONS: PluginPermission[] = [
  'transports:register', 'connections:read', 'connections:write', 'missions:spawn', 'missions:read', 'questions:answer', 'storage', 'settings', 'http:outbound',
];

export const DAEMON_TOKEN = 'daemon-only-token';

/** Who calls: a header set. `null` is nobody. */
export type Caller = Record<string, string> | null;
export type ApiAnswer = { status: number; body: Record<string, unknown>; text: string };

export type MessagingDaemonOptions = {
  id: string;
  /** What the plugin does with its context: `apply` of its entry. */
  apply(ctx: PluginContext): unknown;
  /** Hosts `ctx.fetch` reaches. Those of this machine are allowed in this daemon. */
  hosts?: string[];
  /** The relay of the official mode: a `FakeRelay`. */
  relay?: string;
};

export type MessagingDaemon = Awaited<ReturnType<typeof startMessagingDaemon>>;

export async function startMessagingDaemon({ id, apply, hosts = ['127.0.0.1'], relay = 'http://127.0.0.1:9' }:MessagingDaemonOptions) {
  setConfig(TimonConfigSchema.parse({ pluginPolicy: { http: { allow: ['127.0.0.1'] } } }));
  const read = readManifest({ timon: {
    id, apiVersion: PLUGIN_API_VERSION, kind: 'behavior', permissions: MESSAGING_PERMISSIONS,
    settings: [{ key: 'relayUrl', type: 'string', label: 'Relay', default: relay }],
    http: { hosts: hosts.map((host) => ({ host, why: 'The chat platform of a test.' })) },
  } });
  if (!read.ok) throw new Error(`The manifest of the test is refused: ${JSON.stringify(read)}`);
  const { manifest } = read;

  /** What reached the agent, in order. `turn` is what the host would write its prompt from. */
  const prompts: { missionId: string; text: string; files: string[]; turn: InboundTurn }[] = [];
  /**
   * What the agent answers. `null`: it keeps working. `shows`: what it gives `chat_show_media` before, a path or a `data:` image.
   * `cards`: what it gives `ui_render` before; `notes` keeps what the render told it.
   */
  const agent: { answer: string | null; shows: string[]; cards: { title: string; html: string }[]; notes: string[] } = { answer: 'the answer', shows: [], cards: [], notes: [] };
  let runtime!: ReturnType<typeof startIntegrationRuntime>;
  let base = '';
  let stopAll!: () => Promise<void>;

  const start = async (): Promise<void> => {
    const app = express();
    app.use(createDaemonAuthMiddleware({ token: DAEMON_TOKEN, required: true }));
    app.use(express.json());
    const root = new Context();
    await root.plugin(createHttpPlugin(app));
    runtime = startIntegrationRuntime();
    const { host } = runtime.service;
    const turn = async (missionId: string, receiptId: string, inbound: InboundTurn): Promise<void> => {
      const { message, attachments } = inbound;
      prompts.push({ missionId, text: message.text, files: attachments.map(({ name }) => name), turn: { ...inbound } });
      dbApi.insertEvent(missionId, 'user', { origin: { kind: 'channel', receipt_id: receiptId } });
      for (const src of agent.shows) await showMissionMedia(dbApi.getMission(missionId)!, { src }, { byAgent: true });
      for (const card of agent.cards) {
        const shown = createUiDocument({ ...card, id: randomUUID(), mission: dbApi.getMission(missionId)!, origin: { kind: 'agent', id: 'witness' } });
        if (!shown.ok) throw new Error(`The card is refused: ${shown.error}`);
        if (shown.note) agent.notes.push(shown.note);
      }
      if (agent.answer !== null) dbApi.insertEvent(missionId, 'result', { result: agent.answer });
    };
    host.spawn = async (connection, receipt, _signal, inbound) => {
      const missionId = randomUUID();
      dbApi.createMission(missionId, connection.agent, inbound.message.text, { channel: `plugin:${id}`, meta: { channel_receipt_id: receipt.id, integration_connection_id: connection.id } }, connection.identity.ownerUserId);
      await turn(missionId, receipt.id, inbound);
      return missionId;
    };
    host.send = async (_connection, receipt, missionId, _signal, inbound) => { await turn(missionId, receipt.id, inbound); return 'sent'; };
    registerIntegrationConnectionRoutes(app, runtime.service);
    const plugin = await root.plugin({ name: id, apply: (inner: Context) => {
      apply(createPluginContext(inner, { manifest, version: '1.0.0' }, daemonHost(root)));
    } });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    stopAll = async () => {
      await plugin.dispose();
      await runtime.stop();
      await root.fiber.dispose();
      await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
    };
  };
  await start();

  /** A signed-in person. */
  const signIn = (permissions: string[] = [`plugin:${id}`, 'connections:read', 'connections:write', 'missions:spawn', 'missions:read', 'questions:answer']): Record<string, string> => {
    const user = createTestAccount(dbApi, { email: `${randomUUID()}@example.test`, name: 'Owner', passwordHash: 'unused' });
    grantTestPermissions(dbApi, user.id, permissions);
    const session = issueSessionToken();
    dbApi.createSession({ tokenHash: hashSessionToken(session), userId: user.id, expiresAt: Date.now() + 600_000 });
    return { cookie: `${SESSION_COOKIE}=${session}` };
  };
  const person = signIn();
  const call = async (method: string, path: string, body?: unknown, caller: Caller = person): Promise<ApiAnswer> => {
    const response = await fetch(base + path, { method, headers: { ...caller, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const text = await response.text();
    return { status: response.status, text, body: text.startsWith('{') ? JSON.parse(text) as Record<string, unknown> : {} };
  };

  return {
    prompts, agent, signIn,
    /** The plugin's own routes. */
    plugin: (method: string, path: string, body?: unknown, caller?: Caller) => call(method, `/api/plugins/${id}${path}`, body, caller),
    /** Timon's, for one connection: `claim`, `places`, `people`, `post`… */
    connection: (method: string, connectionId: string, what = '', body?: unknown, caller?: Caller) => call(method, `/api/integrations/connections/${connectionId}${what && `/${what}`}`, body, caller),
    missionToken: (missionId: string): Record<string, string> => ({ authorization: `Bearer ${issueMissionApiToken(missionId)}` }),
    status: (connectionId: string) => runtime.service.listeners.status(connectionId),
    receipts: () => runtime.service.store.db.prepare('SELECT * FROM receipts').all() as Record<string, unknown>[],
    /** Waits for a fact, without the delays the queue leaves between two steps. */
    until: (check: () => boolean, what: string, limitMs = 10_000) => waitUntil(() => { runtime.service.store.db.prepare('UPDATE receipts SET next_at=0').run(); return check(); }, what, limitMs),
    stop: () => stopAll(),
    restart: async () => { await stopAll(); await start(); },
    /** Ends it, and leaves nothing to the next test of the file: they share one database. */
    close: async () => {
      const { store } = runtime.service;
      for (const { id: connectionId } of store.db.prepare('SELECT id FROM connections').all() as { id: string }[]) store.removeConnection(connectionId);
      await stopAll();
      for (const { key } of dbApi.pluginKvList(id, '')) dbApi.pluginKvDelete(id, key);
      resetConfig();
    },
  };
}
