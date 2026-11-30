/**
 * Team packs through the agent import (plugins/agent-import, built
 * `lib/index.js`): the real plugin context, a real loader holding an active
 * team pack, a real HTTP server. Who may stage and apply a pack, the pack
 * rules, the SHA-256 the preview shows, once per installation, and two
 * installations side by side.
 */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { createPluginContext, daemonHost, type PluginContext } from './context.js';
import { readManifest } from './manifest.js';
import { PluginLoader } from './loader.js';
import { attachPluginLoader } from './runtime.js';
import { createHttpPlugin } from '../kernel/http-service.js';
import { createBodyParser } from '../kernel/body-parser.js';
import { dbApi } from '../db.js';
import { getAgent, loadConfig } from '../agent.js';
import { listTriggerRows } from '../triggers/store.js';
import { setMcpHostLookupForTest } from '../mcp-url-guard.js';
import { listAgentTrash } from '../agent-trash.js';
import { mountOfficialProviders } from '../../tests/helpers/official-providers.js';

await mountOfficialProviders();
// The servers' names resolve without the network, to a public address.
setMcpHostLookupForTest(async () => [{ address: '93.184.215.14', family: 4 }]);
test.after(() => { setMcpHostLookupForTest(null); });

const pkg = (await import('../../../plugins/agent-import/package.json', { with: { type: 'json' } })).default as { timon: unknown };
const lib = await import('../../../plugins/agent-import/lib/index.js') as {
  apply(ctx: PluginContext): void;
  publishApplied(ctx: Pick<PluginContext, 'businessEvents' | 'id'>, importId: string, input: { sourceRef: string; agent: string; sourceApp: string }): Promise<string[]>;
  packSourceApp(id: string, n: number, owner: string): string;
};

const PACK = 'acme-writing';
const EDITOR = {
  key: 'editor',
  displayName: 'Editor',
  sourceRef: 'editor',
  instructions: 'Edit the drafts.',
  hints: { role: 'research', backend: 'claude', model: 'opus', secretNames: ['OPENAI_KEY'] },
  mcpServers: [
    { name: 'search', transport: 'http', url: 'https://search.example.com/mcp', secretNames: ['SEARCH_TOKEN'] },
    { name: 'shell', transport: 'stdio', command: 'run-me', args: ['--now'] },
  ],
  routines: [{ name: 'Morning', instruction: 'Read the drafts.', schedule: { kind: 'daily', time: '08:00' }, enabledInSource: true }],
};
const WRITER = { key: 'writer', displayName: 'Writer', sourceRef: 'writer', instructions: 'Write.' };
const documentOf = (agents: unknown[] = [EDITOR, WRITER]): string => JSON.stringify({
  format: 'timon-agent-import', version: 1, source: { app: 'acme' }, agents,
});
const DOCUMENT = documentOf();
const SHA = createHash('sha256').update(DOCUMENT).digest('hex');

const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

type Answer = { status: number; body: Record<string, unknown> };

type Loaded = {
  post: (route: string, auth: Record<string, string>, body: unknown) => Promise<Answer>;
  get: (route: string, auth: Record<string, string>) => Promise<Answer>;
  /** Ships another version of the pack, as an update of the package would. */
  bump: (version: string) => Promise<void>;
};

async function loaded(): Promise<Loaded> {
  const root = new Context();
  const app = express();
  // What the daemon's auth middleware sets: a session, or a mission token of the same account.
  app.use((req, _res, next) => {
    const user = dbApi.getUserById(String(req.headers['x-test-user'] ?? ''));
    if (user) {
      req.auth = req.headers['x-test-mission'] === '1'
        ? { kind: 'api-token', user, isSuperadmin: false, actorId: 'agent', missionId: 'mission-1', permissions: ['*'] }
        : req.headers['x-test-service'] === '1'
          ? { kind: 'daemon-token', user, isSuperadmin: true }
          : { kind: 'session', user, isSuperadmin: user.is_superadmin };
    }
    next();
  });
  app.use(createBodyParser());
  await root.plugin(createHttpPlugin(app));
  // The team pack, installed and active, as `ctx.plugins.list()` reads it.
  const dir = mkdtempSync(join(tmpdir(), 'timon-pack-'));
  const packDir = join(dir, 'node_modules', '@acme', 'team-writing');
  mkdirSync(packDir, { recursive: true });
  const writePackage = (version: string): void => writeFileSync(join(packDir, 'package.json'), JSON.stringify({
    name: '@acme/team-writing',
    version,
    timon: { id: PACK, apiVersion: 21, kind: 'team', label: 'Writing team', author: 'Acme', permissions: [], team: { manifest: 'team.json' } },
  }));
  writePackage('1.0.0');
  writeFileSync(join(packDir, 'team.json'), DOCUMENT);
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'timon-plugins', private: true, dependencies: { '@acme/team-writing': 'file:pack' } }));
  const loader = new PluginLoader(root, { dir, host: daemonHost(root), plugins: () => ({}), allowUnsigned: () => true });
  attachPluginLoader(app, loader);
  await loader.update();

  let inner!: Context;
  await root.plugin({ name: 'holder', apply(ctx: Context) { inner = ctx; } });
  const manifest = readManifest(pkg);
  assert.ok(manifest.ok, manifest.ok ? '' : manifest.message);
  const plugin = createPluginContext(inner, { manifest: manifest.manifest, version: '0.1.0' }, daemonHost(root));
  lib.apply(plugin);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  cleanup.push(async () => {
    await loader.dispose();
    await new Promise((resolve) => server.close(resolve));
    await root.fiber.dispose();
    rmSync(dir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/plugins/agent-import`;
  const post = async (route: string, auth: Record<string, string>, body: unknown): Promise<Answer> => {
    const res = await fetch(`${base}/${route}`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) as Record<string, unknown> : {} };
  };
  const get = async (route: string, auth: Record<string, string>): Promise<Answer> => {
    const res = await fetch(`${base}/${route}`, { headers: auth });
    return { status: res.status, body: await res.json() as Record<string, unknown> };
  };
  return { post, get, bump: async (version) => { writePackage(version); await loader.update(); } };
}

const INSTALLER = ['plugin:agent-import', `plugin:${PACK}`, 'agents:manage', 'projects:manage', 'mcp:manage', 'triggers:manage', 'kanban:write'];

function account(permissions: string[] = INSTALLER, isSuperadmin = false): { 'x-test-user': string } {
  const id = randomUUID();
  createTestAccount(dbApi, { id, email: `pack-${id}@example.test`, name: 'Ada', passwordHash: 'unused', status: 'active', isSuperadmin });
  grantTestPermissions(dbApi, id, permissions);
  return { 'x-test-user': id };
}

async function stagePack(post: Awaited<ReturnType<typeof loaded>>['post'], auth: Record<string, string>, extra: Record<string, unknown> = {}): Promise<string> {
  const res = await post('pack/stage', auth, { plugin: PACK, document: DOCUMENT, ...extra });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.token as string;
}

test('pack/stage: anonymous 401, without agents:manage 403, a mission token or the daemon token 403', async () => {
  const { post } = await loaded();
  const body = { plugin: PACK, document: DOCUMENT };
  assert.equal((await post('pack/stage', {}, body)).status, 401);
  assert.equal((await post('pack/stage', account(['plugin:agent-import', `plugin:${PACK}`, 'agents:read']), body)).status, 403);
  // An agent of the very account that may install proposes a team; it does not install one.
  const mission = await post('pack/stage', { ...account(), 'x-test-mission': '1' }, body);
  assert.equal(mission.status, 403);
  assert.match(String(mission.body.error), /signed-in person/);
  // The daemon token: the CLI and the MCP servers an agent drives.
  assert.equal((await post('pack/stage', { ...account(), 'x-test-service': '1' }, body)).status, 403);
});

test('a pack updated between the preview and apply is refused, and the token kept', async () => {
  const { post, bump } = await loaded();
  const ada = account();
  const token = await stagePack(post, ada);
  const options = { target: { kind: 'new-project', project: 'writing-c' }, packSha256: SHA };
  await bump('1.1.0');
  const refused = await post('apply', ada, { token, options });
  assert.equal(refused.status, 409);
  assert.match(String(refused.body.error), /updated since the preview/);
  await bump('1.0.0');
  assert.equal((await post('apply', ada, { token, options })).status, 200, 'the refusal spent nothing');
});

test('pack/stage: an unknown or hidden pack 404, an invalid document 422, a working folder 422', async () => {
  const { post } = await loaded();
  const ada = account();
  assert.equal((await post('pack/stage', ada, { plugin: 'absent-pack', document: DOCUMENT })).status, 404);
  const hidden = account(INSTALLER.filter((p) => p !== `plugin:${PACK}`));
  assert.equal((await post('pack/stage', hidden, { plugin: PACK, document: DOCUMENT })).status, 404, 'a pack the account does not see');
  assert.equal((await post('pack/stage', ada, { plugin: PACK, document: '{ not json' })).status, 422);
  const cwd = await post('pack/stage', ada, { plugin: PACK, document: documentOf([{ ...WRITER, hints: { cwd: 'C:\\Users\\author\\secret' } }]) });
  assert.equal(cwd.status, 422);
  assert.match(String(cwd.body.error), /agents\.0\.hints\.cwd/);
  assert.doesNotMatch(String(cwd.body.error), /secret/, 'never the value');
});

test('a pack is previewed under its rules, and applied only by a person, with the SHA-256 of the preview and a target', async () => {
  const { post } = await loaded();
  const ada = account();
  const token = await stagePack(post, ada);

  const preview = await post('preview', ada, { token, options: { agents: [{ sourceRef: 'editor', keepRoutinesActive: true, cwd: tmpdir() }] } });
  assert.equal(preview.status, 200, JSON.stringify(preview.body));
  assert.deepEqual(preview.body.pack, {
    id: PACK, version: '1.0.0', author: 'Acme', label: 'Writing team', sha256: SHA, installation: 1, fresh: true, prefix: PACK,
  });
  const [editor] = (preview.body.preview as { agents: Array<Record<string, unknown>> }).agents;
  // The names of the first installation; another test's account may hold them already (`-2`).
  const name = String(editor!.finalName);
  assert.match(name, /^acme-writing\.editor(-\d+)?$/);
  assert.equal(editor!.cwd, null, 'no folder from the pack or the choice');
  assert.equal(editor!.backend, null);
  assert.equal(editor!.suggestedBackend, 'claude');
  assert.equal(editor!.suggestedModel, 'opus');
  assert.deepEqual(editor!.secretsToProvide, ['OPENAI_KEY', 'SEARCH_TOKEN']);
  const notes = (editor!.warnings as string[]).join('\n');
  assert.match(notes, /MCP server shell runs a command on this machine/);
  assert.match(notes, /created switched off: turn search on/);
  assert.match(notes, /Routines of a team pack are created switched off/);

  const options = { target: { kind: 'new-project', project: 'writing-a', name: 'Writing A' }, packSha256: SHA };
  assert.equal((await post('apply', ada, { token, options: { packSha256: SHA } })).status, 400, 'no target');
  const changed = await post('apply', ada, { token, options: { ...options, packSha256: 'f'.repeat(64) } });
  assert.equal(changed.status, 409, 'not the document the preview showed');
  assert.equal(changed.body.code, 'archive_changed');
  assert.equal((await post('apply', { ...ada, 'x-test-mission': '1' }, { token, options })).status, 403, 'a mission never applies a pack');

  // Each refusal came before the token was spent.
  const applied = await post('apply', ada, { token, options: { ...options, agents: [{ sourceRef: 'editor', keepRoutinesActive: true, cwd: tmpdir() }] } });
  assert.equal(applied.status, 200, JSON.stringify(applied.body));
  assert.deepEqual(applied.body.pack, { id: PACK, version: '1.0.0', author: 'Acme', label: 'Writing team', installation: 1, project: 'writing-a' });
  const results = applied.body.agents as Array<Record<string, unknown>>;
  assert.deepEqual(results.map((a) => a.status), ['created', 'created']);
  assert.equal(results[0]!.agent, name);
  assert.deepEqual(results[0]!.secretsToProvide, ['OPENAI_KEY', 'SEARCH_TOKEN']);

  const agent = getAgent(name);
  assert.ok(agent);
  assert.equal(agent.project, 'writing-a');
  assert.notEqual(agent.cwd, tmpdir(), 'no folder of the choice: the project\'s is theirs');
  const config = loadConfig(name);
  assert.equal(config.backend, undefined, 'the suggested backend is not applied');
  assert.equal(config.model, undefined);
  assert.deepEqual(agent.mcp_servers, [], 'the server is declared, not attached');
  const triggers = listTriggerRows().filter((t) => t.name.startsWith(`${name}:`));
  assert.equal(triggers.length, 1);
  assert.equal(triggers[0]!.enabled, 0, 'a pack routine starts off, whatever the source or the choice');
  assert.equal((await post('apply', ada, { token, options })).status, 404, 'the token is spent');
});

test('once per installation; another installation has its own names and records; an update stays on its project', async () => {
  const { post } = await loaded();
  const ada = account();
  const first = await stagePack(post, ada);
  const target = { kind: 'new-project', project: 'writing-b' };
  const installed = await post('apply', ada, { token: first, options: { target, packSha256: SHA } });
  assert.equal(installed.status, 200);
  // Another account installed this pack in an earlier test: its names were taken, these get `-2`.
  const firstNames = (installed.body.agents as Array<{ agent: string }>).map((a) => a.agent);
  assert.ok(firstNames.every((name) => name.startsWith(`${PACK}.`)), firstNames.join());

  const again = await post('pack/stage', ada, { plugin: PACK, document: DOCUMENT });
  assert.equal(again.status, 409, 'enabling the pack again installs nothing');
  assert.equal(again.body.code, 'already_installed');

  const second = await stagePack(post, ada, { installation: 'new' });
  const preview = await post('preview', ada, { token: second, options: { target: { kind: 'project', project: 'writing-b' } } });
  assert.equal((preview.body.pack as { prefix: string }).prefix, `${PACK}-2`);
  const applied = await post('apply', ada, { token: second, options: { target: { kind: 'project', project: 'writing-b' }, packSha256: SHA } });
  assert.equal(applied.status, 200, JSON.stringify(applied.body));
  assert.deepEqual((applied.body.agents as Array<Record<string, unknown>>).map((a) => [a.agent, a.status]),
    [[`${PACK}-2.editor`, 'created'], [`${PACK}-2.writer`, 'created']], JSON.stringify(applied.body));
  for (const name of firstNames) assert.ok(getAgent(name), name);

  // Installation 1 again: its own agents are updated, on its own project, whatever the target says.
  const update = await stagePack(post, ada, { installation: 1 });
  const updated = await post('apply', ada, { token: update, options: { target: { kind: 'new-project', project: 'elsewhere' }, packSha256: SHA } });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  assert.deepEqual((updated.body.agents as Array<Record<string, unknown>>).map((a) => [a.agent, a.status]),
    firstNames.map((name) => [name, 'updated']));
  assert.equal((updated.body.pack as { project: string }).project, 'writing-b');
  assert.equal((await post('pack/stage', ada, { plugin: PACK, document: DOCUMENT, installation: 7 })).status, 404, 'no such installation');
});

test('a superadmin installing a pack another account installed creates its own agents; the agents of the other account stay as they were', async () => {
  const { post } = await loaded();
  const ada = account();
  const mine = await post('apply', ada, { token: await stagePack(post, ada), options: { target: { kind: 'new-project', project: 'ada-writing' }, packSha256: SHA } });
  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  const adaAgents = (mine.body.agents as Array<{ agent: string }>).map((a) => a.agent);
  const before = adaAgents.map((name) => JSON.stringify(loadConfig(name)));

  const root = account([], true);
  const theirs = await post('apply', root, { token: await stagePack(post, root), options: { target: { kind: 'new-project', project: 'root-writing' }, packSha256: SHA } });
  assert.equal(theirs.status, 200, JSON.stringify(theirs.body));
  const rootAgents = theirs.body.agents as Array<{ agent: string; status: string }>;
  assert.deepEqual(rootAgents.map((a) => a.status), ['created', 'created']);
  assert.ok(rootAgents.every((a) => !adaAgents.includes(a.agent)), JSON.stringify(rootAgents));
  for (const a of rootAgents) assert.equal(getAgent(a.agent)!.project, 'root-writing');
  assert.deepEqual(adaAgents.map((name) => getAgent(name)!.project), adaAgents.map(() => 'ada-writing'));
  assert.deepEqual(adaAgents.map((name) => JSON.stringify(loadConfig(name))), before, 'the agents of Ada are untouched');
});

test('each agent remembers its pack; removal forgets an installation, and trashes its agents only when asked', async () => {
  const { post, get } = await loaded();
  const ada = account();
  const install = async (extra: Record<string, unknown>, project: string): Promise<string[]> => {
    const token = await stagePack(post, ada, extra);
    const res = await post('apply', ada, { token, options: { target: { kind: 'new-project', project }, packSha256: SHA } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return (res.body.agents as Array<{ agent: string }>).map((a) => a.agent).sort();
  };
  const first = await install({}, 'writing-d');
  const second = await install({ installation: 'new' }, 'writing-e');

  assert.equal((await get('packs', {})).status, 401);
  const listed = await get('packs', ada);
  assert.equal(listed.status, 200);
  const installations = listed.body.installations as Array<Record<string, unknown>>;
  assert.deepEqual(installations.map((i) => [i.id, i.version, i.author, i.label, i.installation, i.project, i.target, i.sha256]), [
    [PACK, '1.0.0', 'Acme', 'Writing team', 1, 'writing-d', 'new-project', SHA],
    [PACK, '1.0.0', 'Acme', 'Writing team', 2, 'writing-e', 'new-project', SHA],
  ]);
  assert.deepEqual((installations[0]!.agents as Array<{ name: string }>).map((a) => a.name), first);
  assert.deepEqual((installations[1]!.agents as Array<{ name: string }>).map((a) => a.name), second);
  assert.deepEqual((await get('packs', account())).body.installations, [], 'another account sees none of them');

  const body = { pack: PACK, installation: 1 };
  assert.equal((await post('packs/remove', {}, body)).status, 401);
  assert.equal((await post('packs/remove', { ...ada, 'x-test-mission': '1' }, { ...body, removeAgents: true })).status, 403, 'not an agent');
  assert.equal((await post('packs/remove', account(), body)).status, 404, 'not another account\'s installation');

  // The default keeps the agents.
  assert.deepEqual((await post('packs/remove', ada, body)).body, { removed: true, trashed: [], failed: [] });
  for (const name of first) assert.ok(getAgent(name), name);
  assert.deepEqual(((await get('packs', ada)).body.installations as Array<{ installation: number }>).map((i) => i.installation), [2]);

  // Asked: exactly the agents of that installation go to the trash.
  const removed = await post('packs/remove', ada, { pack: PACK, installation: 2, removeAgents: true });
  assert.deepEqual(removed.body, { removed: true, trashed: second, failed: [] });
  for (const name of second) assert.equal(getAgent(name), null, name);
  for (const name of first) assert.ok(getAgent(name), `${name} is another installation's`);
  assert.ok(listAgentTrash().some((t) => t.name === second[0]), 'trashed, not purged: it can be restored');
});

test('a removed installation whose agents were kept keeps its number: the next one creates, never takes them over', async () => {
  const { post } = await loaded();
  const ada = account();
  const install = async (extra: Record<string, unknown>, project: string): Promise<Array<[string, string]>> => {
    const token = await stagePack(post, ada, extra);
    const res = await post('apply', ada, { token, options: { target: { kind: 'new-project', project }, packSha256: SHA } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return (res.body.agents as Array<{ agent: string; status: string }>).map((a) => [a.agent, a.status]);
  };
  const first = await install({}, 'writing-f');
  const second = await install({ installation: 'new' }, 'writing-g');
  assert.deepEqual(second.map(([, status]) => status), ['created', 'created']);
  assert.equal((await post('packs/remove', ada, { pack: PACK, installation: 2 })).status, 200);

  const third = await stagePack(post, ada, { installation: 'new' });
  const preview = await post('preview', ada, { token: third, options: { target: { kind: 'new-project', project: 'writing-h' } } });
  assert.equal((preview.body.pack as { installation: number; prefix: string }).installation, 3);
  assert.equal((preview.body.pack as { prefix: string }).prefix, `${PACK}-3`);
  const applied = await post('apply', ada, { token: third, options: { target: { kind: 'new-project', project: 'writing-h' }, packSha256: SHA } });
  assert.equal(applied.status, 200, JSON.stringify(applied.body));
  assert.deepEqual((applied.body.agents as Array<Record<string, unknown>>).map((a) => [a.agent, a.status]),
    [[`${PACK}-3.editor`, 'created'], [`${PACK}-3.writer`, 'created']]);
  for (const [name] of second) assert.equal(getAgent(name)?.project, 'writing-g', `${name} stays where it was`);

  // Installation 1 removed with its agents kept: staging the pack again takes the next free number, not 1.
  assert.equal((await post('packs/remove', ada, { pack: PACK, installation: 1 })).status, 200);
  assert.equal((await post('pack/stage', ada, { plugin: PACK, document: DOCUMENT })).status, 409, 'installation 3 is still there');
  assert.equal((await post('packs/remove', ada, { pack: PACK, installation: 3 })).status, 200);
  const again = await stagePack(post, ada);
  const repreview = await post('preview', ada, { token: again, options: { target: { kind: 'new-project', project: 'writing-i' } } });
  assert.equal((repreview.body.pack as { installation: number }).installation, 4);
  for (const [name] of first) assert.equal(getAgent(name)?.project, 'writing-f', name);
});

test('the source app of the longest pack id at installation 9999 still fits the applied event', async () => {
  const id = 'a'.repeat(40);
  const ada = lib.packSourceApp(id, 9999, 'ada-user-id');
  assert.notEqual(ada, lib.packSourceApp(id, 9999, 'bob-user-id'), 'two accounts never share a source app');
  const published: unknown[] = [];
  const ctx = { id: 'agent-import', businessEvents: { publish: async (_event: string, body: unknown) => { published.push(body); return ['ok']; } } };
  await lib.publishApplied(ctx as unknown as Pick<PluginContext, 'businessEvents' | 'id'>, 'import-1', { sourceRef: 'editor', agent: `${id}-9999.editor`, sourceApp: ada });
  assert.equal(published.length, 1);
});
