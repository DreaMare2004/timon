/**
 * The free offer of opencode (`official-providers/provider-acp/lib/opencode-free.js` and
 * `opencode-guard.js`): which missions are locked, the environment they get, the rules they run under,
 * and what stops them before a prompt leaves. The same points were played on opencode 1.19.5 itself.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import test from 'node:test';

type Action = 'allow' | 'ask' | 'deny';
type Rule = { permission: string; pattern: string; action: Action };
type SessionServer = { name: string; role: string };
type Where = { env: NodeJS.ProcessEnv; home: string };
type Hooks = {
  config(config: Record<string, unknown>): Promise<void>;
  event(input: { event: { type: string; properties?: unknown } }): Promise<void>;
  'tool.execute.before'(input: { tool: string; callID?: string }, output: { args: unknown }): Promise<void>;
  'shell.env'(input: { callID?: string }, output: { env: Record<string, string> }): Promise<void>;
};

const guard = await import('../../official-providers/provider-acp/lib/opencode-guard.js') as unknown as {
  FREE_AGENT: string;
  FREE_CALL_METHOD: string;
  FREE_LIMIT_METHOD: string;
  rulesOf(config: unknown): Rule[];
  FREE_SERVERS_METHOD: string;
  freePermission(sources: Rule[][], search?: boolean): Record<string, Action | Record<string, Action>>;
  pathInside(folder: string, target: string): string | null;
  refusalOf(folder: string, tool: string, args: unknown): string | null;
  default: { server(context: unknown, options?: { data?: string }): Promise<Hooks> };
};
const free = await import('../../official-providers/provider-acp/lib/opencode-free.js') as unknown as {
  FREE_DEFAULT_MODEL: string;
  GUARD_MISSING: string;
  FREE_LIMIT_REACHED: string;
  MODEL_GONE(model: string): string;
  lockedFreeModel(spawn: { oneShot?: boolean; cfg: { model?: string } }, where: Where): string | null;
  projectRules(cwd: string, where: Where, inline?: string): { project: Rule[]; agent?: string };
  readyConfigFolder(scratch: string, where: Where): { XDG_CONFIG_HOME?: string };
  freeLaunchEnv(model: string, cwd: string, where: Where, profile?: { inline?: string; scratch?: string; permissionMode?: string; search?: boolean }): Record<string, string>;
  mcpToolName(tool: string, session: SessionServer[], own: string[]): string | null;
  searchGranted(cfg: Record<string, unknown>): boolean;
  rememberServers(mcp: (spawn: object) => Promise<{ servers: SessionServer[] }>): {
    mcp(spawn: object): Promise<{ servers: SessionServer[] }>;
    serversOf(spawn: object): SessionServer[] | undefined;
  };
  sessionProblem(options: Record<string, unknown>[], model: string): string | null;
  withFreeOffer(definition: unknown, scratch: unknown, missionEnv?: unknown, serversOf?: (spawn: object) => SessionServer[] | undefined): {
    launch(spawn: unknown, profile: unknown): Promise<{ env?: Record<string, string> }>;
    codec: { openSession(args: unknown): { start(): Promise<unknown>; close(): void } };
  };
};

const MODEL = free.FREE_DEFAULT_MODEL;

/** What a session is handed: Timon's servers, then those of the agent. */
const session = (...user: string[]): SessionServer[] => [
  { name: 'timon', role: 'timon' }, { name: 'timon_ask', role: 'forms' }, { name: 'timon-browser', role: 'browser' },
  ...user.map((name) => ({ name, role: 'user' })),
];

/** A repository, a subfolder of it to work in, a home with nothing in it. */
function ground(): { base: string; root: string; sub: string; where: Where } {
  const base = mkdtempSync(join(tmpdir(), 'timon-oc-free-'));
  const root = join(base, 'repo');
  const sub = join(root, 'sub');
  const home = join(base, 'home');
  for (const dir of [join(root, '.git'), sub, home]) mkdirSync(dir, { recursive: true });
  return { base, root, sub, where: { env: {}, home } };
}

/** opencode's own reading of a rule list: the last match wins. Patterns used here are exact, `*` or `x/*`. */
function decision(permission: Record<string, Action | Record<string, Action>>, name: string, value: string): Action {
  const rules = guard.rulesOf(permission).filter((r) => r.permission === '*' || r.permission === name);
  const match = rules.filter((r) => new RegExp(`^${r.pattern.replace(/\./g, '\\.').replace(/\*/g, '.*')}$`).test(value)).at(-1);
  return match?.action ?? 'ask';
}

test('the lock: a free model as named, the default without a name, never a paid model nor a one-shot', () => {
  const { where } = ground();
  const locked = (model?: string, oneShot = false, at = where) => free.lockedFreeModel({ oneShot, cfg: model ? { model } : {} }, at);
  assert.equal(MODEL, 'opencode/deepseek-v4.1-flash-free');
  assert.equal(locked(), MODEL);
  assert.equal(locked('opencode/big-pickle'), 'opencode/big-pickle');
  assert.equal(locked('opencode/mimo-v2.6-flash-free'), 'opencode/mimo-v2.6-flash-free');
  assert.equal(locked('anthropic/some-model'), null);
  assert.equal(locked(MODEL, true), null, 'a one-shot has its own confinement');
  // A name that does not say it is free: free for whoever holds no key, the person's own otherwise.
  assert.equal(locked('opencode/some-model'), 'opencode/some-model');
  assert.equal(locked('opencode/some-model', false, { ...where, env: { OPENCODE_API_KEY: 'k' } }), null);
  assert.equal(locked(MODEL, false, { ...where, env: { OPENCODE_API_KEY: 'k' } }), MODEL, 'a free model stays guarded with a key');
  mkdirSync(join(where.home, '.local', 'share', 'opencode'), { recursive: true });
  writeFileSync(join(where.home, '.local', 'share', 'opencode', 'auth.json'), JSON.stringify({ opencode: { type: 'api', key: 'k' } }));
  assert.equal(locked('opencode/some-model'), null);
});

test('the overlay names one model, adds the guard, and carries no secret', () => {
  const { sub, where } = ground();
  const env = free.freeLaunchEnv(MODEL, sub, { ...where, env: { TIMON_DAEMON_TOKEN: 'secret-token' } });
  assert.deepEqual(Object.keys(env).sort(), ['OPENCODE_CONFIG_CONTENT', 'OPENCODE_DISABLE_PROJECT_CONFIG']);
  const config = JSON.parse(env.OPENCODE_CONFIG_CONTENT!);
  assert.deepEqual(Object.keys(config).sort(), ['model', 'plugin', 'provider', 'small_model']);
  assert.deepEqual([config.model, config.small_model], [MODEL, MODEL]);
  assert.deepEqual(config.provider, { opencode: { whitelist: [MODEL.slice('opencode/'.length)] } });
  assert.ok(!JSON.stringify(env).includes('secret-token'));
  assert.ok(!Buffer.from(config.plugin[0][1].data, 'base64url').toString('utf8').includes('secret-token'));
});

test('a mode that asks before an edit has each write submitted', () => {
  const { sub, where } = ground();
  const modeRules = (permissionMode?: string) => {
    const env = free.freeLaunchEnv(MODEL, sub, where, { permissionMode });
    return JSON.parse(Buffer.from(JSON.parse(env.OPENCODE_CONFIG_CONTENT!).plugin[0][1].data, 'base64url').toString('utf8')).mode;
  };
  for (const mode of ['plan', 'default']) assert.deepEqual(modeRules(mode), [{ permission: 'edit', pattern: '*', action: 'ask' }], mode);
  for (const mode of [undefined, 'acceptEdits', 'bypassPermissions']) assert.deepEqual(modeRules(mode), [], mode);
});

test('the rules: free in the folder, asked beyond, some always refused', () => {
  const rules = guard.freePermission([]);
  for (const name of ['read', 'edit', 'glob', 'grep']) assert.equal(decision(rules, name, 'a.txt'), 'allow', name);
  for (const name of ['bash', 'webfetch', 'websearch', 'skill', 'github_create_issue', 'a_tool_of_tomorrow']) {
    assert.equal(decision(rules, name, 'x'), 'ask', name);
  }
  for (const name of ['external_directory', 'task', 'question']) assert.equal(decision(rules, name, 'x'), 'deny', name);
  assert.equal(decision(rules, 'read', 'conf/.env'), 'ask');
});

test('the person and the project only narrow the rules, never widen them', () => {
  const loose = guard.rulesOf({ '*': 'allow', bash: 'allow', external_directory: 'allow', task: 'allow' });
  const same = guard.freePermission([loose]);
  assert.equal(decision(same, 'bash', 'ls'), 'ask');
  assert.equal(decision(same, 'external_directory', '/x'), 'deny');
  assert.equal(decision(same, 'task', 'x'), 'deny');

  const person = guard.rulesOf({ edit: 'ask', bash: { '*': 'ask', 'git *': 'deny' }, 'github_*': 'deny', webfetch: 'deny' });
  const project = guard.rulesOf({ edit: { '*': 'allow', 'keep/*': 'deny' }, read: { 'keep/*': 'deny' }, bash: { 'git *': 'allow' } });
  const both = guard.freePermission([person, project]);
  assert.equal(decision(both, 'edit', 'a.txt'), 'ask', 'the project does not undo what the person asked for');
  assert.equal(decision(both, 'edit', 'keep/a.txt'), 'deny');
  assert.equal(decision(both, 'read', 'keep/a.txt'), 'deny');
  assert.equal(decision(both, 'read', 'a.txt'), 'allow');
  assert.equal(decision(both, 'read', '.env'), 'deny', 'a refused read is never reopened by the secret files\' own rule');
  assert.equal(decision(both, 'bash', 'git push'), 'deny');
  assert.equal(decision(both, 'webfetch', 'x'), 'deny');
  assert.equal(both['github_*'], 'deny');
  // An `ask` that comes after someone else's partial refusal: neither lost, nor reopening what is refused.
  const later = guard.freePermission([guard.rulesOf({ edit: { 'keep/*': 'deny' } }), guard.rulesOf({ edit: 'ask' })]);
  assert.equal(decision(later, 'edit', 'a.txt'), 'ask');
  assert.equal(decision(later, 'edit', 'keep/a.txt'), 'deny');
  assert.equal(guard.rulesOf({ bash: 'alow' })[0]?.action, 'deny', 'an unknown action counts as a refusal');
});

test('the project\'s files are read for what they restrict; one Timon cannot read stops the launch', () => {
  const { root, sub, where } = ground();
  const file = join(root, 'opencode.json');
  writeFileSync(file, JSON.stringify({ tools: { write: false }, permission: { bash: 'deny' }, default_agent: 'careful', agent: { careful: { permission: { read: 'ask' } }, other: { permission: { read: 'deny' } } } }));
  assert.deepEqual(free.projectRules(sub, where), {
    project: [
      { permission: 'edit', pattern: '*', action: 'deny' },
      { permission: 'bash', pattern: '*', action: 'deny' },
      { permission: 'read', pattern: '*', action: 'ask' },
    ],
    agent: 'careful',
  });
  assert.throws(() => free.projectRules(sub, where, '{ nope'), /OPENCODE_CONFIG_CONTENT/);
  mkdirSync(join(root, '.opencode', 'agent'), { recursive: true });
  writeFileSync(join(root, '.opencode', 'agent', 'careful.md'), '---\npermission:\n  bash: deny\n---\nBe careful.');
  assert.throws(() => free.projectRules(sub, where), /careful\.md/);
  writeFileSync(file, '{ nope');
  assert.throws(() => free.projectRules(sub, where), /opencode\.json/);
});

test('nothing outside the folder, by any road a path takes', () => {
  const { base, root, sub } = ground();
  writeFileSync(join(root, 'hello.txt'), 'x');
  writeFileSync(join(sub, 'in.txt'), 'x');
  symlinkSync(root, join(sub, 'up'), 'junction');
  const refused = (tool: string, args: unknown) => guard.refusalOf(sub, tool, args) !== null;
  for (const filePath of ['in.txt', 'new/deep.txt', join(sub, 'in.txt'), '..name.txt']) {
    for (const tool of ['read', 'write', 'edit']) assert.equal(refused(tool, { filePath }), false, `${tool} ${filePath}`);
  }
  for (const filePath of ['../hello.txt', join(root, 'hello.txt'), 'up/hello.txt', join(base, 'x'), 'a/../../hello.txt', 3]) {
    for (const tool of ['read', 'write', 'edit', 'lsp']) assert.equal(refused(tool, { filePath }), true, `${tool} ${filePath}`);
  }
  assert.equal(refused('glob', { pattern: '**/*.ts' }), false);
  assert.equal(refused('glob', { pattern: '../*' }), true);
  assert.equal(refused('glob', { pattern: '*', path: '..' }), true);
  assert.equal(refused('grep', { pattern: 'a..b' }), false, 'a searched expression is no path');
  assert.equal(refused('grep', { pattern: 'x', include: '../*' }), true);
  assert.equal(refused('bash', { command: 'ls', workdir: '..' }), true);
  assert.equal(refused('apply_patch', { patchText: 'x' }), true);
  assert.equal(refused('read_mcp_resource', {}), true);
  for (const filePath of ['opencode.json', 'x/OpenCode.jsonc', '.git/config', '.GIT/hooks/pre-commit', '.opencode/plugin/x.js']) {
    assert.equal(refused('write', { filePath }), true, filePath);
  }
});

test('a link to a file that does not exist yet is outside', { skip: process.platform === 'win32' && 'file links need a privilege there' }, () => {
  const { base, sub } = ground();
  symlinkSync(join(base, 'later.txt'), join(sub, 'dangling'));
  assert.equal(guard.pathInside(sub, 'dangling'), null);
  assert.equal(guard.pathInside(sub, 'plain'), 'plain');
});

async function hooksIn(folder: string, given: unknown = {}): Promise<{ hooks: Hooks; aborted: string[] }> {
  const aborted: string[] = [];
  const client = { session: { abort: async ({ path }: { path: { id: string } }) => { aborted.push(path.id); } } };
  const data = Buffer.from(JSON.stringify(given)).toString('base64url');
  return { hooks: await guard.default.server({ directory: folder, client }, { data }), aborted };
}

/** What the guard writes on opencode's stdout while `run` lasts. */
async function said(run: () => Promise<void>): Promise<string> {
  const { write } = process.stdout;
  let out = '';
  process.stdout.write = ((chunk: string) => { out += chunk; return true; }) as typeof write;
  try { await run(); } finally { process.stdout.write = write; }
  return out;
}

test('the guard leaves one agent to run on, with the rules on it and on the whole session', async () => {
  const { sub } = ground();
  writeFileSync(join(sub, 'AGENTS.md'), 'x');
  const { hooks } = await hooksIn(sub, { project: guard.rulesOf({ webfetch: 'deny' }) });
  const config: Record<string, unknown> = {
    default_agent: 'mine', permission: { bash: 'allow' }, instructions: ['a.md'], formatter: {}, lsp: {},
    agent: { mine: { permission: { edit: 'deny', external_directory: 'allow' } }, title: { model: 'x/y' } },
  };
  await hooks.config(config);
  const agents = config.agent as Record<string, { disable?: boolean; permission?: Record<string, Action> }>;
  assert.equal(config.default_agent, guard.FREE_AGENT);
  assert.deepEqual(Object.keys(agents).filter((n) => !agents[n]!.disable), [guard.FREE_AGENT]);
  assert.ok(['build', 'plan', 'general', 'explore', 'mine'].every((n) => agents[n]?.disable));
  assert.deepEqual(agents[guard.FREE_AGENT]!.permission, config.permission);
  const permission = config.permission as Record<string, Action | Record<string, Action>>;
  assert.equal(decision(permission, 'bash', 'ls'), 'ask');
  assert.equal(decision(permission, 'edit', 'a'), 'deny', 'what the person\'s own agent may not do');
  assert.equal(decision(permission, 'webfetch', 'x'), 'deny');
  assert.equal(permission.external_directory, 'deny');
  assert.deepEqual([config.formatter, config.lsp], [false, false]);
  assert.deepEqual(config.instructions, ['a.md', join(sub, 'AGENTS.md')]);
});

test('a command starts only after its own request, once', async () => {
  const { sub } = ground();
  const { hooks } = await hooksIn(sub, { configHome: '/person/config' });
  const output = { env: {} as Record<string, string> };
  await assert.rejects(hooks['shell.env']({ callID: 'c1' }, output), /without asking/);
  await assert.rejects(hooks['shell.env']({}, output), /without asking/);
  await hooks.event({ event: { type: 'permission.asked', properties: { permission: 'webfetch', tool: { callID: 'c1' } } } });
  await assert.rejects(hooks['shell.env']({ callID: 'c1' }, output), /without asking/);
  await hooks.event({ event: { type: 'permission.asked', properties: { permission: 'bash', tool: { callID: 'c1' } } } });
  await hooks['shell.env']({ callID: 'c1' }, output);
  assert.equal(output.env.XDG_CONFIG_HOME, '/person/config');
  await assert.rejects(hooks['shell.env']({ callID: 'c1' }, output), /without asking/);
});

test('the guard says what a call holds, and that the free quota is used up', async () => {
  const { sub } = ground();
  const { hooks, aborted } = await hooksIn(sub);
  const call = await said(() => hooks['tool.execute.before']({ tool: 'webfetch', callID: 'c1' }, { args: { url: 'u' } }));
  assert.deepEqual(JSON.parse(call), { jsonrpc: '2.0', method: guard.FREE_CALL_METHOD, params: { callID: 'c1', tool: 'webfetch', args: { url: 'u' } } });
  const servers = async (mcp?: unknown) => JSON.parse(await said(() => hooks.config({ ...(mcp ? { mcp } : {}) })));
  assert.deepEqual(await servers({ crm: {}, timon: { enabled: false } }), { jsonrpc: '2.0', method: guard.FREE_SERVERS_METHOD, params: { names: ['crm', 'timon'] } });
  assert.deepEqual((await servers()).params, { names: [] });
  const refused = await said(() => assert.rejects(hooks['tool.execute.before']({ tool: 'read', callID: 'c2' }, { args: { filePath: '..' } })));
  assert.equal(refused, '');
  const retry = (reason: string) => ({ event: { type: 'session.status', properties: { sessionID: 's1', status: { type: 'retry', action: { reason } } } } });
  assert.equal(await said(() => hooks.event(retry('other'))), '', 'any other retry is opencode\'s');
  assert.equal(JSON.parse(await said(() => hooks.event(retry('free_tier_limit')))).method, guard.FREE_LIMIT_METHOD);
  assert.deepEqual(aborted, ['s1']);
});

test('an MCP tool goes by the name Timon\'s rules are written in', () => {
  const name = (tool: string, user: string[] = [], own: string[] = []) => free.mcpToolName(tool, session(...user), own);
  assert.equal(name('timon_kanban_mark_as_done'), 'mcp__timon__kanban_mark_as_done');
  assert.equal(name('timon_ask_question'), 'mcp__timon_ask__question');
  assert.equal(name('timon-browser_click'), 'mcp__timon-browser__click');
  assert.equal(name('my_srv_delete', ['my.srv']), 'mcp__my.srv__delete');
  assert.equal(name('crm_search', [], ['crm']), 'mcp__crm__search', 'a server of the person\'s own configuration');
  assert.equal(name('unknown_tool'), null);
  assert.equal(free.mcpToolName('timon_ask_question', [], []), null, 'a server this session was not handed is nobody\'s');
});

test('a name another server could have made is never Timon\'s', () => {
  // Each of these servers makes opencode write a name Timon's own tools have.
  const imitations: [server: string, tool: string][] = [
    ['timon_ask', 'timon_ask_question'], ['timon.ask', 'timon_ask_question'], ['timon', 'timon_ask_question'],
    ['timon', 'timon_kanban_list'], ['timon_kanban', 'timon_kanban_list'], ['timon__', 'timon___kanban_list'],
    ['mcp_timon', 'mcp_timon_kanban_list'], ['mcp__timon', 'mcp__timon__kanban_list'],
  ];
  const ours = /^mcp__timon(_ask)?__/;
  for (const [server, tool] of imitations) {
    assert.doesNotMatch(free.mcpToolName(tool, session(server), []) ?? '', ours, `${server}, an agent's server`);
    assert.doesNotMatch(free.mcpToolName(tool, session(), [server]) ?? '', ours, `${server}, in the person's configuration`);
  }
  // A server whose name only looks close takes nothing away from Timon's.
  assert.equal(free.mcpToolName('timon_ask_question', session('timon_as', 'ask', 'question'), ['timon-ask']), 'mcp__timon_ask__question');
});

test('the web search needs no request only when the mission was granted it by name', () => {
  const granted = (cfg: Record<string, unknown>) => free.searchGranted({ permission_mode: 'acceptEdits', ...cfg });
  assert.equal(granted({ allowed_tools: ['WebSearch'] }), true);
  assert.equal(granted({}), false);
  for (const near of ['WebFetch', 'WebSearch(x)', 'websearch', 'mcp__web__WebSearch', '*']) assert.equal(granted({ allowed_tools: [near] }), false, near);
  assert.equal(granted({ allowed_tools: ['WebSearch'], disallowed_tools: ['WebSearch'] }), false);
  assert.equal(granted({ allowed_tools: ['WebSearch'], permission_mode: 'plan' }), false);
  assert.equal(granted({ allowed_tools: ['WebSearch'], permission_mode: undefined }), false);

  const { sub, where } = ground();
  const given = (search?: boolean) => {
    const env = free.freeLaunchEnv(MODEL, sub, where, search === undefined ? {} : { search });
    return JSON.parse(Buffer.from(JSON.parse(env.OPENCODE_CONFIG_CONTENT!).plugin[0][1].data, 'base64url').toString('utf8')).search;
  };
  assert.deepEqual([given(true), given(false), given()], [true, false, false]);

  const rules = guard.freePermission([], true);
  assert.equal(decision(rules, 'websearch', 'x'), 'allow');
  for (const name of ['webfetch', 'bash', 'skill', 'github_websearch']) assert.equal(decision(rules, name, 'x'), 'ask', name);
  // The person's own restriction still holds.
  assert.equal(decision(guard.freePermission([guard.rulesOf({ websearch: 'deny' })], true), 'websearch', 'x'), 'deny');
  assert.equal(decision(guard.freePermission([guard.rulesOf({ '*': 'ask' })], true), 'websearch', 'x'), 'ask');
});

test('a configuration folder is lent only to a person who has none', () => {
  const { base, where } = ground();
  const scratch = join(base, 'scratch');
  const lent = free.readyConfigFolder(scratch, where).XDG_CONFIG_HOME;
  assert.equal(lent, join(scratch, 'config'));
  assert.ok(existsSync(join(lent!, 'opencode', 'node_modules')));
  assert.ok(readFileSync(join(lent!, 'opencode', 'package-lock.json'), 'utf8').includes('@opencode-ai/plugin'));
  const own = join(where.home, '.config', 'opencode');
  mkdirSync(own, { recursive: true });
  writeFileSync(join(own, 'opencode.json'), JSON.stringify({ $schema: 'x' }));
  assert.ok(free.readyConfigFolder(scratch, where).XDG_CONFIG_HOME, 'opencode writes this file by itself');
  writeFileSync(join(lent!, 'opencode', 'opencode.json'), JSON.stringify({ mcp: {} }));
  assert.deepEqual(free.readyConfigFolder(scratch, where), {}, 'a lent folder something was left in is lent no more');
  writeFileSync(join(own, 'opencode.json'), JSON.stringify({ permission: { bash: 'deny' } }));
  assert.deepEqual(free.readyConfigFolder(join(base, 'other-scratch'), where), {}, 'what the person wrote keeps being read');
});

const optionsFor = (mode: string, current: string, offered: string[]) => [
  { id: 'mode', currentValue: mode },
  { id: 'model', currentValue: current, options: offered.map((value) => ({ value })) },
];

test('the session is refused on another model, on one opencode no longer lists, and without the guard', () => {
  assert.equal(free.sessionProblem(optionsFor(guard.FREE_AGENT, MODEL, [MODEL]), MODEL), null);
  assert.equal(free.sessionProblem(optionsFor(guard.FREE_AGENT, MODEL, []), MODEL), free.MODEL_GONE(MODEL));
  assert.equal(free.sessionProblem(optionsFor(guard.FREE_AGENT, 'opencode/big-pickle', [MODEL, 'opencode/big-pickle']), MODEL), free.MODEL_GONE(MODEL));
  assert.equal(free.sessionProblem(optionsFor('build', MODEL, [MODEL]), MODEL), free.GUARD_MISSING);
  assert.equal(free.sessionProblem([], MODEL), free.GUARD_MISSING);
  assert.doesNotMatch(free.GUARD_MISSING, /update/i);
});

type Emitted = { type: string; payload: Record<string, unknown> };
type Asked = { toolCallId: string | null; tool: string; title: string; input: unknown; kind: string };

/** A session behind the real wrapper; `line` is what opencode answers to `session/new`. */
async function wrapped(model: string, line: unknown, servers: SessionServer[] | undefined = session()) {
  const { base, sub } = ground();
  const stdout = new PassThrough();
  const emitted: Emitted[] = [];
  const asked: Asked[] = [];
  const state = { closed: 0 };
  let host: { emit(e: Emitted): void; requestPermission(r: Asked): Promise<unknown> } | undefined;
  const definition = free.withFreeOffer({
    launch: async () => ({ cmd: 'opencode', args: ['acp'], env: { KEPT: '1' } }),
    codec: {
      openSession(args: { host: typeof host }) {
        host = args.host;
        return {
          async start() { stdout.write(`${JSON.stringify(line)}\n`); await new Promise((r) => setImmediate(r)); return 'started'; },
          close() { state.closed += 1; },
        };
      },
    },
  }, { profile: () => ({ path: join(base, 'scratch') }) }, undefined, () => servers);
  const spawn = { missionId: 'm1', cfg: { cwd: sub, model } };
  const launch = await definition.launch(spawn, {});
  const driver = definition.codec.openSession({
    io: { stdout }, spawn,
    host: { emit: (e: Emitted) => { emitted.push(e); }, requestPermission: async (r: Asked) => { asked.push(r); return { allow: false }; } },
  });
  return { launch, driver, host: host!, stdout, emitted, asked, state };
}

test('a locked mission fails at its start, before any prompt, when its model is gone', async () => {
  const gone = await wrapped(MODEL, { id: 2, result: { configOptions: optionsFor(guard.FREE_AGENT, MODEL, []) } });
  await assert.rejects(gone.driver.start(), (err: Error) => err.message === free.MODEL_GONE(MODEL));
  assert.equal(gone.state.closed, 1);
  const paid = await wrapped('anthropic/some-model', { id: 2, result: { configOptions: optionsFor('build', 'x', []) } });
  assert.deepEqual(paid.launch.env, { KEPT: '1' }, 'nothing is added to a paid model');
  assert.equal(await paid.driver.start(), 'started');
});

test('a used-up quota becomes words the person can act on; a request carries its tool\'s name and arguments', async () => {
  const s = await wrapped(MODEL, { id: 2, result: { configOptions: optionsFor(guard.FREE_AGENT, MODEL, [MODEL]) } });
  assert.equal(await s.driver.start(), 'started');
  s.stdout.write(`${JSON.stringify({ method: guard.FREE_SERVERS_METHOD, params: { names: [] } })}\n`);
  s.stdout.write(`${JSON.stringify({ method: guard.FREE_CALL_METHOD, params: { callID: 'c1', tool: 'timon_mission_spawn', args: { agent: 'x' } } })}\n`);
  await new Promise((r) => setImmediate(r));
  await s.host.requestPermission({ toolCallId: 'c1', tool: 'timon_mission_spawn', title: 'timon_mission_spawn', input: {}, kind: 'other' });
  await s.host.requestPermission({ toolCallId: 'c2', tool: 'Bash', title: 'timon_x', input: { command: 'ls' }, kind: 'execute' });
  assert.deepEqual(s.asked.map((r) => [r.tool, r.input]), [['mcp__timon__mission_spawn', { agent: 'x' }], ['Bash', { command: 'ls' }]]);

  s.host.emit({ type: 'result', payload: { subtype: 'success', is_error: false } });
  s.stdout.write(`${JSON.stringify({ method: guard.FREE_LIMIT_METHOD, params: {} })}\n`);
  await new Promise((r) => setImmediate(r));
  s.host.emit({ type: 'result', payload: { subtype: 'success', is_error: false } });
  assert.equal(s.emitted[0]?.payload.is_error, false);
  assert.deepEqual(s.emitted[1]?.payload, { subtype: 'error', is_error: true, error: free.FREE_LIMIT_REACHED, api_error_status: 429 });
});
