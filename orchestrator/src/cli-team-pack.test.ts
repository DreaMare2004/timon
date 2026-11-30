/**
 * `timon team install|list|remove` and `timon agent export --pack`: the real
 * CLI against a daemon of this process on `127.0.0.1:0` (a real loader holding
 * an active team pack, `GET /api/plugins/:id/-/team`, the agent import),
 * never the machine's daemon. Usage errors, who may install (a person, never
 * an agent mission nor the daemon token), the preview, the question, the
 * digest fetched again right before `apply`, then list, remove and export.
 */
import { createTestAccount, grantTestPermissions } from '../tests/helpers/accounts.js';
import './test-home.js';
import '../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { createPluginContext, daemonHost, type PluginContext } from './plugins/context.js';
import { readManifest } from './plugins/manifest.js';
import { PluginLoader } from './plugins/loader.js';
import { attachPluginLoader } from './plugins/runtime.js';
import { createHttpPlugin } from './kernel/http-service.js';
import { createBodyParser } from './kernel/body-parser.js';
import { registerRoutes } from './plugins-bundled/plugins/routes.js';
import { dbApi } from './db.js';
import { getAgent, upsertAgent } from './agent.js';
import { listAgentTrash } from './agent-trash.js';
import { setMcpHostLookupForTest } from './mcp-url-guard.js';
import { mountOfficialProviders } from '../tests/helpers/official-providers.js';

await mountOfficialProviders();
// The servers' names resolve without the network, to a public address.
setMcpHostLookupForTest(async () => [{ address: '93.184.215.14', family: 4 }]);

const TIMON = fileURLToPath(new URL('../bin/timon', import.meta.url));
const pkg = (await import('../../plugins/agent-import/package.json', { with: { type: 'json' } })).default as { timon: unknown };
const lib = await import('../../plugins/agent-import/lib/index.js') as { apply(ctx: PluginContext): void };

const PACK = 'cli-team';
const DOCUMENT = JSON.stringify({
  format: 'timon-agent-import', version: 1, source: { app: 'acme' }, agents: [
    {
      key: 'editor', displayName: 'Editor', sourceRef: 'editor', instructions: 'Edit the drafts.',
      hints: { role: 'research', backend: 'claude', model: 'opus', secretNames: ['OPENAI_KEY'] },
      mcpServers: [{ name: 'cli-team-search', transport: 'http', url: 'https://search.example.com/mcp', secretNames: ['SEARCH_TOKEN'] }],
      routines: [{ name: 'Morning', instruction: 'Read the drafts.', schedule: { kind: 'daily', time: '08:00' }, enabledInSource: true }],
    },
    { key: 'writer', displayName: 'Writer', sourceRef: 'writer', instructions: 'Write.' },
  ],
});

const root = new Context();
const app = express();
/** Requests that reached `GET -/team`: the CLI reads the document once to stage, once more right before `apply`. */
let teamReads = 0;
// The CLI's bearer names the account, and the kind of credential the daemon's auth would see.
app.use((req, _res, next) => {
  const bearer = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1] ?? '';
  const [kind, id] = bearer.includes(':') ? bearer.split(':') : ['session', bearer];
  const user = id ? dbApi.getUserById(id) : undefined;
  if (user) {
    req.auth = kind === 'mission'
      ? { kind: 'api-token', user, isSuperadmin: false, actorId: 'agent', missionId: 'mission-1', permissions: ['*'] }
      : kind === 'service'
        ? { kind: 'daemon-token', user, isSuperadmin: true }
        : { kind: 'session', user, isSuperadmin: user.is_superadmin };
  }
  if (req.path.endsWith('/-/team')) teamReads += 1;
  next();
});
app.use(createBodyParser());
await root.plugin(createHttpPlugin(app));
registerRoutes(root.http.router());
const dir = mkdtempSync(join(tmpdir(), 'timon-cli-team-'));
const packDir = join(dir, 'node_modules', '@acme', PACK);
mkdirSync(packDir, { recursive: true });
writeFileSync(join(packDir, 'package.json'), JSON.stringify({
  name: `@acme/${PACK}`, version: '1.0.0',
  timon: { id: PACK, apiVersion: 21, kind: 'team', label: 'Writing team', author: 'Acme', permissions: [], team: { manifest: 'team.json' } },
}));
writeFileSync(join(packDir, 'team.json'), DOCUMENT);
writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'timon-plugins', private: true, dependencies: { [`@acme/${PACK}`]: 'file:x' } }));
/** The gallery switches the loader reads: a test turns the pack off with it. */
const moduleSettings: Record<string, boolean> = {};
const loader = new PluginLoader(root, { dir, host: daemonHost(root), plugins: () => moduleSettings, allowUnsigned: () => true });
attachPluginLoader(app, loader);
await loader.update();
let inner!: Context;
await root.plugin({ name: 'holder', apply(ctx: Context) { inner = ctx; } });
const read = readManifest(pkg);
assert.ok(read.ok);
lib.apply(createPluginContext(inner, { manifest: read.manifest, version: '0.1.0' }, daemonHost(root)));
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const API = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(async () => {
  setMcpHostLookupForTest(null);
  await loader.dispose();
  await new Promise((resolve) => server.close(resolve));
  await root.fiber.dispose();
  rmSync(dir, { recursive: true, force: true });
});

function account(permissions: string[]): string {
  const id = randomUUID();
  createTestAccount(dbApi, { id, email: `cli-team-${id}@example.test`, name: 'Ada', passwordHash: 'unused', status: 'active' });
  grantTestPermissions(dbApi, id, permissions);
  return id;
}

type Run = { code: number | null; out: string; err: string };

function cli(args: string[], token: string | null, env: NodeJS.ProcessEnv = {}): Promise<Run> {
  return new Promise((resolve, reject) => {
    const childEnv: NodeJS.ProcessEnv = { ...process.env, TIMON_API: API, TIMON_RESOURCE_GUARD_ENABLED: '0' };
    delete childEnv.TIMON_API_TOKEN;
    delete childEnv.TIMON_MISSION_ID;
    delete childEnv.TIMON_AGENT;
    if (token) childEnv.TIMON_API_TOKEN = token;
    const child = spawn(process.execPath, [TIMON, ...args], { env: { ...childEnv, ...env }, cwd: work, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (c: Buffer) => { out += String(c); });
    child.stderr.on('data', (c: Buffer) => { err += String(c); });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out, err }));
  });
}

const ada = account(['plugin:agent-import', `plugin:${PACK}`, 'agents:read', 'agents:manage', 'projects:manage', 'skills:manage', 'mcp:manage', 'triggers:manage', 'kanban:write']);
const work = mkdtempSync(join(tmpdir(), 'timon-cli-team-work-'));
let projects = 0;
const newProject = (): string => `cli-team-${process.pid}-${++projects}`;

test('usage errors exit 64 and call nothing', async () => {
  const before = teamReads;
  for (const args of [
    ['team'],
    ['team', 'install', PACK],
    ['team', 'install', PACK, '--project', 'a', '--workspace', 'w'],
    ['team', 'install', PACK, '--project', 'a', '--name', 'N'],
    ['team', 'install', PACK, '--project', 'a', '--installation', '0'],
    ['team', 'install', PACK, '--project', 'a', '--installation', '2', '--new'],
    ['team', 'install', PACK, '--project', 'a', '--memories', '--no-memories'],
    ['team', 'install', PACK, '--project'],
    ['team', 'list', 'a', 'b'],
    ['team', 'remove', PACK],
    ['team', 'remove', PACK, '--installation', 'x'],
    ['agent', 'export', '--pack', '--label', 'L', '--all'],
    ['agent', 'export', '--pack', '--id', 'p', '--label', 'L'],
    ['agent', 'export', '--pack', '--id', 'p', '--label', 'L', '--all', '--agents', 'a'],
    ['agent', 'export', '--pack', '--id', 'p', '--label', 'L', '--agents', 'a,'],
  ]) {
    const r = await cli(args, ada);
    assert.equal(r.code, 64, args.join(' '));
    assert.match(r.err, /usage: timon (team|agent export --pack)/, args.join(' '));
  }
  assert.equal(teamReads, before);
});

test('an agent mission may not install or remove a team, even with a person\'s credential', async () => {
  const before = teamReads;
  for (const args of [['team', 'install', PACK, '--new-project', newProject(), '--yes'], ['team', 'remove', PACK, '--installation', '1']]) {
    const r = await cli(args, ada, { TIMON_MISSION_ID: 'mission-1' });
    assert.equal(r.code, 64, r.err);
    assert.match(r.err, /by a person, not by an agent mission/);
  }
  assert.equal(teamReads, before, 'nothing reached the daemon');
  // A mission token or the daemon token, with no mission in the environment: the daemon refuses.
  for (const token of [`mission:${ada}`, `service:${ada}`]) {
    const r = await cli(['team', 'install', PACK, '--new-project', newProject(), '--yes'], token);
    assert.equal(r.code, 2, r.err);
    assert.match(r.err, /person_required/);
  }
  const daemonToken = await cli(['team', 'install', PACK, '--new-project', newProject(), '--yes'], `service:${ada}`);
  assert.match(daemonToken.err, /install it from the app, or use the profile of a paired device/);
  assert.equal((await cli(['team', 'list'], ada)).out, 'no team installed.\n');
});

test('install shows the preview and asks, applies with the digest read again, then list and remove', async () => {
  const project = newProject();
  const before = teamReads;
  // No terminal and no --yes: the preview is shown, nothing is written.
  const asked = await cli(['team', 'install', PACK, '--new-project', project], ada);
  assert.equal(asked.code, 64, asked.err);
  assert.match(asked.out, /Team Writing team 1\.0\.0 by Acme \(cli-team, installation 1, agents named cli-team\.\*\)/);
  assert.match(asked.out, /create +Editor → cli-team\.editor \(research\)/);
  assert.match(asked.out, /suggested backend: claude \/ opus \(not applied\)/);
  assert.match(asked.out, /arrives off: 1 routine switched off, 1 MCP server declared, not attached/);
  assert.match(asked.out, /secrets to enter in the vault afterwards: .*OPENAI_KEY/);
  assert.match(asked.err, /--yes/);
  assert.equal(getAgent('cli-team.editor'), null);
  assert.equal(teamReads, before + 1, 'read once, to stage');

  const done = await cli(['team', 'install', PACK, '--new-project', project, '--no-memories', '--yes'], ada);
  assert.equal(done.code, 0, done.err);
  assert.match(done.out, /created +Editor → cli-team\.editor/);
  assert.match(done.out, new RegExp(`installation 1 of cli-team, on the project ${project}`));
  assert.match(done.out, /enter these secrets in the vault: .*OPENAI_KEY/);
  assert.equal(teamReads, before + 3, 'read to stage, then again right before apply');
  assert.ok(getAgent('cli-team.editor'));
  assert.ok(!`${done.out}${done.err}`.match(/[A-Za-z0-9_-]{43}/), 'the staging token is never printed');

  const again = await cli(['team', 'install', PACK, '--new-project', newProject(), '--yes'], ada);
  assert.equal(again.code, 2);
  assert.match(again.err, /already_installed/);
  const second = await cli(['team', 'install', PACK, '--new-project', newProject(), '--new', '--yes'], ada);
  assert.equal(second.code, 0, second.err);
  assert.match(second.out, /cli-team-2\.editor/);

  const listed = await cli(['team', 'list', PACK], ada);
  assert.equal(listed.code, 0, listed.err);
  assert.match(listed.out, new RegExp(`cli-team #1 +Writing team 1\\.0\\.0 by Acme, project ${project}`));
  assert.match(listed.out, /^ {2}cli-team\.writer$/m);
  assert.match(listed.out, /cli-team #2 /);
  assert.equal((await cli(['team', 'list', 'other-pack'], ada)).out, 'no team installed.\n');

  const kept = await cli(['team', 'remove', PACK, '--installation', '1'], ada);
  assert.equal(kept.code, 0, kept.err);
  assert.match(kept.out, /removed installation 1 of cli-team\n.*agents are kept/);
  assert.ok(getAgent('cli-team.editor'), 'the agents stay by default');

  const trashed = await cli(['team', 'remove', PACK, '--installation', '2', '--remove-agents'], ada);
  assert.equal(trashed.code, 0, trashed.err);
  assert.match(trashed.out, /moved to the agent trash: .*cli-team-2\.editor/);
  assert.equal(getAgent('cli-team-2.editor'), null);
  assert.ok(listAgentTrash().some((t) => t.name === 'cli-team-2.editor'));
  assert.doesNotMatch((await cli(['team', 'list'], ada)).out, /#2/);
});

test('export --pack --dry-run lists what leaves the machine and writes nothing; without it, the zip', async () => {
  const name = `cli-p-${randomUUID().slice(0, 6)}`;
  upsertAgent({ name, system_prompt: `You are ${name}.`, config: { role: 'coder', backend: 'claude', cwd: work } });
  const base = ['agent', 'export', '--pack', '--id', 'acme-pack', '--label', 'Acme pack', '--version', '1.2.3', '--agents', name];
  const dry = await cli([...base, '--dry-run'], ada);
  assert.equal(dry.code, 0, dry.err);
  assert.match(dry.out, /Team pack acme-pack 1\.2\.3: Acme pack, unsigned → acme-pack-1\.2\.3\.zip/);
  assert.match(dry.out, /What leaves this machine:/);
  assert.match(dry.out, new RegExp(`${name} \\(as \\S+\\)\\n +carries: instructions`));
  assert.match(dry.out, /stays here: working folder/);
  assert.match(dry.out, /nothing written \(--dry-run\)/);
  assert.equal(existsSync(join(work, 'acme-pack-1.2.3.zip')), false);

  const refused = await cli([...base.slice(0, -1), 'no-such-agent', '--dry-run'], ada);
  assert.equal(refused.code, 2);
  assert.match(refused.err, /export refused/);

  const written = await cli(base, ada);
  assert.equal(written.code, 0, written.err);
  assert.match(written.out, /exported the team pack acme-pack to .*acme-pack-1\.2\.3\.zip/);
  assert.equal(readFileSync(join(work, 'acme-pack-1.2.3.zip')).subarray(0, 2).toString('latin1'), 'PK');
  assert.equal((await cli(base, ada)).code, 1, 'an existing file is left alone without --force');
});

type TeamIo = { out: string; err: string; code: number | null; routes: string[] };
const transfer = await import('../bin/cli-agent-transfer.mjs') as {
  cmdTeamInstall(argv: string[], io: unknown): Promise<void>;
  formatPackPreview(pack: unknown, preview: unknown): string;
};

/** `timon team install` in this process, with a terminal that answers `ask`; the routes it reached, in order. */
async function installHere(args: string[], ask: () => Promise<string>, t: import('node:test').TestContext): Promise<TeamIo> {
  const run: TeamIo = { out: '', err: '', code: null, routes: [] };
  const real = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url: string | URL, init?: RequestInit) => {
    run.routes.push(new URL(String(url)).pathname);
    return real(url, init);
  });
  const takeFlag = (argv: string[], name: string): string | undefined => {
    const i = argv.indexOf(`--${name}`);
    return i < 0 ? undefined : argv.splice(i, 2)[1];
  };
  await transfer.cmdTeamInstall(args, {
    api: () => API, headers: () => ({ authorization: `Bearer ${ada}` }), takeFlag, cwd: () => work,
    isTTY: () => true, inMission: () => false, ask,
    out: (s: string) => { run.out += s; }, err: (s: string) => { run.err += s; }, exit: (code: number) => { run.code = code; },
  }).catch((err: unknown) => { run.err += `thrown: ${(err as Error).message}`; });
  return run;
}

test('an install interrupted at the question (Ctrl+C, end of input) discards its staged token', async (t) => {
  const run = await installHere([PACK, '--new-project', newProject(), '--new'], async () => { throw new Error('interrupted'); }, t);
  assert.ok(run.routes.includes('/api/plugins/agent-import/pack/stage'));
  assert.ok(run.routes.includes('/api/plugins/agent-import/discard'), `the token is left staged: ${run.routes.join(' ')}`);
});

test('the pack turned off between the preview and the answer: nothing installed, the token discarded', async (t) => {
  const project = newProject();
  t.after(async () => { delete moduleSettings[PACK]; await loader.update(); });
  const run = await installHere([PACK, '--new-project', project, '--new'], async () => {
    moduleSettings[PACK] = false;
    await loader.update();
    return 'y';
  }, t);
  assert.equal(run.code, 2, run.err);
  assert.match(run.err, /the team cannot be read/);
  assert.ok(!run.routes.includes('/api/plugins/agent-import/apply'), 'apply never sent');
  assert.ok(run.routes.includes('/api/plugins/agent-import/discard'));
  assert.equal(dbApi.getProjectRow(project), undefined, 'no project made');
});

test('a wrong plugin id stages nothing', async () => {
  for (const id of ['no-such-pack', 'agent-import', '..%2Fagent-import', 'Bad_ID']) {
    const r = await cli(['team', 'install', id, '--new-project', newProject(), '--yes'], ada);
    assert.equal(r.code, 2, `${id}: ${r.err}`);
    assert.match(r.err, /the team cannot be read/, id);
  }
});

test('the install preview prints a pack\'s texts without terminal control sequences', () => {
  // A pack's author writes these names; printed raw, an escape sequence rewrites the terminal (clears it, retitles it, fakes a line).
  const esc = '\u001b[2J\u001b]0;owned\u0007\r  create Trusted';
  const text = transfer.formatPackPreview(
    { id: PACK, label: `Team${esc}`, version: '1.0.0', author: `Acme${esc}`, installation: 1, fresh: true, prefix: PACK },
    {
      agents: [{ action: 'create', displayName: `Editor${esc}`, finalName: 'cli-team.editor', role: `coder${esc}`, warnings: [`w${esc}`], secretsToProvide: [`KEY${esc}`], elements: {} }],
      warnings: [`careful${esc}`],
    },
  );
  assert.doesNotMatch(text, /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202A-\u202E\u2066-\u2069]/, JSON.stringify(text));
});
