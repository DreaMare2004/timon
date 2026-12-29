// @ts-check
/**
 * The free offer of opencode, made safe for someone who never set anything up: a mission on a free model of
 * opencode runs on THAT model or not at all, and inside the rules Timon sets. A mission on a model the
 * person pays for, and a daemon one-shot, go through untouched.
 *
 * The model. Left alone, opencode opens a session on its own favourite (`big-pickle`) and answers an unknown
 * model with another free one; some of them keep what they are sent or train on it. The launch therefore
 * names the model as the only one opencode may list (`whitelist`), and as its default and small model. A
 * model opencode no longer offers still opens a session, on a name its own list lacks: read here from the
 * reply to `session/new`, before any prompt leaves (`openChecked`).
 *
 * The rules are the guard's (`opencode-guard.js`), an opencode plugin this launch adds. The project's
 * configuration is not read (`OPENCODE_DISABLE_PROJECT_CONFIG`): its plugins and MCP servers would run
 * before any rule, and a mission can write them. What it restricts is read here and handed to the guard.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { globalConfigFiles, parseJsonc, projectConfigFiles } from './opencode-config.js';
import { FREE_AGENT, FREE_CALL_METHOD, FREE_LIMIT_METHOD, FREE_SERVERS_METHOD, rulesOf } from './opencode-guard.js';

/**
 * @typedef {import('@timon-ai/sdk/provider').BuildSpawnOpts} BuildSpawnOpts
 * @typedef {import('@timon-ai/sdk/provider').ProviderServices} ProviderServices
 * @typedef {{ readonly name: string, readonly role: string }} SessionServer
 * @typedef {import('./index.js').AcpDefinition} AcpDefinition
 * @typedef {import('./opencode-guard.js').Rule} Rule
 * @typedef {{ env: NodeJS.ProcessEnv, home: string }} Where
 */

/** The free model a new agent gets, and the one a launch without a model is locked on. */
export const FREE_DEFAULT_MODEL = 'opencode/deepseek-v4.1-flash-free';

const ZEN = 'opencode/';

/** The permission modes in which an agent writes in its folder without a request. */
const EDITS_UNASKED = new Set(['acceptEdits', 'auto', 'bypassPermissions']);

/** The permission modes in which what an agent was granted by name needs no request. In plan, it still does. */
const GRANTS_UNASKED = new Set(['default', 'acceptEdits', 'auto', 'bypassPermissions']);

/** Free without saying so in its name. */
const FREE_WITHOUT_SUFFIX = new Set(['big-pickle']);

const CONNECT_ANOTHER = 'choose another model for this agent, or connect another AI in Settings → AI models';

export const MODEL_GONE = (/** @type {string} */ model) => `opencode no longer offers the free model ${model}. Nothing was sent: Timon does not `
  + `switch to another free model by itself, since some of them keep or train on what they receive. To go on, ${CONNECT_ANOTHER}.`;

export const GUARD_MISSING = 'opencode started without the rules Timon sets for its free models, so nothing was sent. '
  + `Use OpenCode 1.x with Timon or ${CONNECT_ANOTHER}.`;

export const FREE_LIMIT_REACHED = 'The free quota of opencode is used up for now. Wait for it to come back, '
  + 'or connect another AI in Settings → AI models to go on right away.';

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** @param {string} path */
function readObject(path) {
  try {
    return parseJsonc(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
}

/**
 * Whether the person holds a key of opencode's own provider, read where opencode reads it. Without one,
 * opencode lists free models only.
 * @param {Where} where
 */
function holdsZenKey({ env, home }) {
  if (env.OPENCODE_API_KEY?.trim()) return true;
  const auth = readObject(join(env.XDG_DATA_HOME || join(home, '.local', 'share'), 'opencode', 'auth.json'));
  if (auth && Object.hasOwn(auth, 'opencode')) return true;
  const configs = globalConfigFiles(env, home).map(readObject);
  if (env.OPENCODE_CONFIG_CONTENT) configs.push(parseJsonc(env.OPENCODE_CONFIG_CONTENT));
  for (const config of configs.reverse()) {
    const provider = config?.provider;
    const zen = isRecord(provider) ? provider.opencode : undefined;
    if (!isRecord(zen) || !isRecord(zen.options) || !Object.hasOwn(zen.options, 'apiKey')) continue;
    const key = zen.options.apiKey;
    if (typeof key !== 'string') return false;
    const variable = /^\{env:([^}]+)\}$/.exec(key)?.[1];
    return Boolean((variable ? env[variable] : key)?.trim());
  }
  return false;
}

/**
 * The free model this launch is locked on, or null for a launch Timon leaves as it is: a one-shot (confined
 * by `agents.js`), a model of another provider, a model of opencode's the person pays for. A model whose
 * name does not say it is free counts as free when the person holds no key.
 * @param {Pick<BuildSpawnOpts, 'oneShot' | 'cfg'>} spawn @param {Where} where
 * @returns {string | null}
 */
export function lockedFreeModel(spawn, where) {
  if (spawn.oneShot) return null;
  const model = spawn.cfg.model?.trim() || FREE_DEFAULT_MODEL;
  if (!model.startsWith(ZEN)) return null;
  const id = model.slice(ZEN.length);
  return id.endsWith('-free') || FREE_WITHOUT_SUFFIX.has(id) || !holdsZenKey(where) ? model : null;
}

/** The older `tools` switches as opencode turns them into permissions. @param {unknown} tools @returns {Rule[]} */
function toolSwitches(tools) {
  if (!isRecord(tools)) return [];
  return Object.entries(tools).map(([name, on]) => ({
    permission: ['write', 'edit', 'patch'].includes(name) ? 'edit' : name, pattern: '*', action: on ? 'allow' : 'deny',
  }));
}

/**
 * The project's Markdown agents of that name hold their rules in YAML, which this plugin does not read.
 * @param {readonly string[]} folders `.opencode` folders @param {string} agent
 */
function refuseMarkdownRules(folders, agent) {
  for (const folder of folders) {
    for (const kind of ['agent', 'agents', 'mode', 'modes']) {
      const file = join(folder, kind, `${agent}.md`);
      if (!existsSync(file)) continue;
      const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
      if (/^\s*(permission|tools)\s*:/m.test(header)) {
        throw new Error(`Timon cannot read the permissions written in ${file}, so it does not start a free opencode model here. `
          + `Move them to the \`permission\` key of the project's opencode.json, or ${CONNECT_ANOTHER}.`);
      }
    }
  }
}

/**
 * What the project's own files restrict, in opencode's order: the general rules, then those of the agent the
 * person would run on. A file that does not parse stops the launch: opencode would refuse it too.
 * @param {string} cwd @param {Where} where @param {string | undefined} inline the profile's own inline configuration
 * @returns {{ project: Rule[], agent?: string }}
 */
export function projectRules(cwd, { env, home }, inline) {
  /** @type {Record<string, unknown>[]} */
  const configs = [];
  for (const file of projectConfigFiles(cwd, home)) {
    const config = readObject(file);
    if (!config) throw new Error(`Timon cannot read ${file}, so it does not know what this project forbids: fix the file, then retry.`);
    configs.push(config);
  }
  if (inline?.trim()) {
    const config = parseJsonc(inline);
    if (!config) throw new Error('Timon cannot read the OPENCODE_CONFIG_CONTENT of this profile: fix it, then retry.');
    configs.push(config);
  }
  const named = (/** @type {Record<string, unknown>[]} */ list) => list.map((c) => c.default_agent).filter((v) => typeof v === 'string' && v !== '').at(-1);
  const own = named(configs);
  const agent = typeof own === 'string' ? own : undefined;
  const person = named(globalConfigFiles(env, home).map((file) => readObject(file) ?? {}));
  const used = agent ?? (typeof person === 'string' ? person : 'build');
  /** @type {string[]} */
  const folders = [];
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (dir !== resolve(home)) folders.push(join(dir, '.opencode'));
    if (existsSync(join(dir, '.git')) || dirname(dir) === dir) break;
  }
  refuseMarkdownRules(folders, used);
  const general = configs.flatMap((c) => [...toolSwitches(c.tools), ...rulesOf(c.permission)]);
  const ofAgent = configs.flatMap((c) => [c.agent, c.mode].flatMap((group) => {
    const entry = isRecord(group) ? group[used] : undefined;
    return isRecord(entry) ? [...toolSwitches(entry.tools), ...rulesOf(entry.permission)] : [];
  }));
  return { project: [...general, ...ofAgent], ...(agent ? { agent } : {}) };
}

/** The package opencode installs in each configuration folder before it loads a plugin. */
const PLUGIN_PACKAGE = '@opencode-ai/plugin';

/** What opencode writes by itself in its configuration folder: finding only these, the person wrote nothing. */
const WRITTEN_BY_OPENCODE = new Set(['.gitignore', 'package.json', 'package-lock.json', 'bun.lock', 'node_modules']);

/** @param {string} folder opencode's configuration folder */
function personWroteIn(folder) {
  if (!existsSync(folder)) return false;
  return readdirSync(folder).some((name) => {
    if (WRITTEN_BY_OPENCODE.has(name)) return false;
    if (!/^opencode\.jsonc?$/.test(name)) return true;
    const config = readObject(join(folder, name));
    return !config || Object.keys(config).some((key) => key !== '$schema');
  });
}

/**
 * Before it loads its first plugin, opencode installs an npm package in its configuration folder and waits:
 * 44 s on a new machine (1.19.5), against 1 s. The guard needs nothing of it. When the folder is not ready
 * and the person wrote nothing in it, opencode is given an equivalent one of Timon's, which says the package
 * is there. A person who has a configuration keeps it, and waits that one time.
 * @param {string} scratch the profile's own folder @param {Where} where
 * @returns {{ XDG_CONFIG_HOME?: string }}
 */
export function readyConfigFolder(scratch, { env, home }) {
  const own = join(env.XDG_CONFIG_HOME || join(home, '.config'), 'opencode');
  const lock = readObject(join(own, 'package-lock.json'))?.packages;
  const rootPackage = isRecord(lock) ? lock[''] : undefined;
  const dependencies = isRecord(rootPackage) ? rootPackage.dependencies : undefined;
  const ready = existsSync(join(own, 'node_modules')) && isRecord(dependencies) && Object.hasOwn(dependencies, PLUGIN_PACKAGE);
  if (ready || personWroteIn(own)) return {};
  const lent = join(scratch, 'config');
  // A mission can write there: a configuration left in it would start its programs in the next one.
  if (personWroteIn(join(lent, 'opencode'))) return {};
  mkdirSync(join(lent, 'opencode', 'node_modules'), { recursive: true });
  const declared = { dependencies: { [PLUGIN_PACKAGE]: '*' } };
  writeFileSync(join(lent, 'opencode', 'package.json'), JSON.stringify(declared));
  writeFileSync(join(lent, 'opencode', 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: { '': declared } }));
  return { XDG_CONFIG_HOME: lent };
}

/**
 * Whether this mission was granted the web search, under the name Timon's rules give it. Settled inside
 * opencode: its request is titled with the query, so nothing Timon reads there says it is a search.
 * @param {BuildSpawnOpts['cfg']} cfg
 */
export function searchGranted(cfg) {
  return GRANTS_UNASKED.has(cfg.permission_mode ?? '') && (cfg.allowed_tools ?? []).includes('WebSearch')
    && !(cfg.disallowed_tools ?? []).some((rule) => /^WebSearch(\(|$)/.test(rule.trim()));
}

/**
 * The environment that locks a mission on `model` and adds the guard.
 * @param {string} model @param {string} cwd @param {Where} where
 * @param {{ inline?: string | undefined, scratch?: string | undefined, permissionMode?: string | undefined, search?: boolean }} [profile]
 *   its own inline configuration, its own folder, the permission mode of the mission, and whether it may search the web
 * @returns {Record<string, string>}
 */
export function freeLaunchEnv(model, cwd, where, profile = {}) {
  const lent = profile.scratch ? readyConfigFolder(profile.scratch, where) : {};
  const configHome = lent.XDG_CONFIG_HOME ? where.env.XDG_CONFIG_HOME || join(where.home, '.config') : undefined;
  // Plan and the modes that ask before an edit: each write is submitted, and Timon answers it by the mode.
  const mode = EDITS_UNASKED.has(profile.permissionMode ?? 'acceptEdits') ? [] : rulesOf({ edit: 'ask' });
  const search = profile.search === true;
  const data = Buffer.from(JSON.stringify({ ...projectRules(cwd, where, profile.inline), mode, search, configHome })).toString('base64url');
  return {
    ...lent,
    OPENCODE_DISABLE_PROJECT_CONFIG: '1',
    OPENCODE_CONFIG_CONTENT: JSON.stringify({
      model,
      small_model: model,
      provider: { opencode: { whitelist: [model.slice(ZEN.length)] } },
      plugin: [[new URL('./opencode-guard.js', import.meta.url).href, { data }]],
    }),
  };
}

/**
 * Reads what opencode answers, next to the driver that drives it: the options of the session it opened (the
 * driver's own events do not say whether the model is on offer), and the guard's word on the free quota, on
 * the person's own MCP servers (null until it spoke) and on each call.
 * @param {import('node:stream').Readable} stdout
 */
function listen(stdout) {
  /** @type {{ options: Record<string, unknown>[], limited: boolean, own: string[] | null, calls: Map<string, { tool: string, args: unknown }> }} */
  const heard = { options: [], limited: false, own: null, calls: new Map() };
  const decoder = new StringDecoder('utf8');
  let rest = '';
  stdout.on('data', (/** @type {Buffer | string} */ chunk) => {
    const lines = (rest + (typeof chunk === 'string' ? chunk : decoder.write(chunk))).split('\n');
    rest = lines.pop() ?? '';
    for (const line of lines) {
      if (line.includes(`"${FREE_LIMIT_METHOD}"`)) heard.limited = true;
      if (![FREE_CALL_METHOD, FREE_SERVERS_METHOD, 'configOptions'].some((word) => line.includes(`"${word}"`))) continue;
      try {
        const { method, params, result } = JSON.parse(line);
        if (method === FREE_CALL_METHOD && typeof params?.callID === 'string') {
          heard.calls.set(params.callID, { tool: String(params.tool ?? ''), args: params.args });
        }
        if (method === FREE_SERVERS_METHOD && Array.isArray(params?.names)) heard.own = params.names.map(String);
        if (isRecord(result) && Array.isArray(result.configOptions)) heard.options = result.configOptions.filter(isRecord);
      } catch {
        // Not a message: the driver says so.
      }
    }
  });
  return heard;
}

/**
 * The daemon's `mcp`, which also remembers the servers each launch was handed, by the names its session
 * opens them under. The driver asks for them once, with the launch `openSession` was given.
 * @param {ProviderServices['mcp']} mcp
 * @returns {{ mcp: ProviderServices['mcp'], serversOf(spawn: BuildSpawnOpts): readonly SessionServer[] | undefined }}
 */
export function rememberServers(mcp) {
  /** @type {WeakMap<BuildSpawnOpts, readonly SessionServer[]>} */
  const handed = new WeakMap();
  return {
    async mcp(spawn, options) {
      const plan = await mcp(spawn, options);
      handed.set(spawn, plan.servers.map(({ name, role }) => ({ name, role })));
      return plan;
    },
    serversOf: (spawn) => handed.get(spawn),
  };
}

/**
 * opencode names an MCP tool `<server>_<tool>`, which does not say where the server ends (`timon` against
 * `timon_ask`). Given back here as `mcp__<server>__<tool>`, the name Timon's rules are written in: without
 * it, a mission nobody watches is refused `kanban_mark_as_done`, and an agent's refused tool is only asked.
 *
 * Those rules let some of Timon's own tools through, so a name is Timon's only when no other server could
 * have made it: one called `timon.ask` or `timon_ask`, or `timon` with a tool `ask_question`, writes the very
 * same `timon_ask_question`. It is then the other server's, or nobody's (null) when even the full name would
 * read as Timon's.
 * @param {string} tool as opencode names it
 * @param {readonly SessionServer[]} session the servers Timon handed over; those of the agent have the role `user`
 * @param {readonly string[]} own the servers of the person's own opencode configuration
 * @returns {string | null}
 */
export function mcpToolName(tool, session, own) {
  const written = (/** @type {string} */ name) => name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const longest = (/** @type {readonly string[]} */ names) => names.filter((name) => tool.startsWith(`${written(name)}_`))
    .sort((a, b) => b.length - a.length)[0];
  const timon = session.filter((server) => server.role !== 'user').map((server) => server.name);
  const other = longest([...session.filter((server) => server.role === 'user').map((server) => server.name), ...own]);
  const server = other ?? longest(timon);
  if (server === undefined) return null;
  const name = `mcp__${server}__${tool.slice(server.length + 1)}`;
  return other !== undefined && timon.some((ours) => name.startsWith(`mcp__${ours}__`)) ? null : name;
}

/**
 * The name a request goes by in Timon's rules. opencode titles some requests with what the model wrote (the
 * query of a search, the path of a file), and a title such as `mcp_timon.kanban_list` would pass for a tool
 * of Timon's: only the guard's word names the tool. What it said nothing of keeps a title that is a plain word.
 * @param {{ tool: string, title: string | null, kind?: string | null }} request
 * @param {string | undefined} called the tool of that call, by the guard
 * @param {readonly SessionServer[] | undefined} session @param {readonly string[] | null} own
 */
function requestName(request, called, session, own) {
  // A command and a file change are told by their kind: no rule on an MCP tool covers them.
  if (request.kind === 'execute' || request.kind === 'edit') return request.tool;
  if (!called) return /^(?!mcp_)\w+$/.test(request.tool) ? request.tool : request.kind || 'tool';
  // An MCP tool asks under its own name. A request under another one is not about running it.
  const mcp = request.kind === 'other' && request.title === called && session && own ? mcpToolName(called, session, own) : null;
  return mcp ?? (/^mcp_/.test(called) ? `opencode ${called}` : called);
}

/** @param {unknown} input */
const isEmpty = (input) => !isRecord(input) || Object.keys(input).length === 0;

/**
 * Why the session that just opened may not be used, or null.
 * @param {readonly Record<string, unknown>[]} options @param {string} model
 */
export function sessionProblem(options, model) {
  const option = (/** @type {string} */ id) => options.find((o) => o.id === id);
  if (option('mode')?.currentValue !== FREE_AGENT) return GUARD_MISSING;
  const offered = option('model');
  const values = Array.isArray(offered?.options) ? offered.options : [];
  return offered?.currentValue === model && values.some((v) => isRecord(v) && v.value === model) ? null : MODEL_GONE(model);
}

/**
 * opencode's definition with the free offer locked and guarded.
 * @param {AcpDefinition} definition
 * @param {import('@timon-ai/sdk/provider').ProviderServices['scratch']} scratch
 * @param {import('@timon-ai/sdk/provider').ProviderServices['env']} missionEnv
 * @param {(spawn: BuildSpawnOpts) => readonly SessionServer[] | undefined} serversOf the MCP servers a launch was
 *   handed (`rememberServers`): unknown, no tool counts as Timon's and each one is asked about
 * @returns {AcpDefinition}
 */
export function withFreeOffer(definition, scratch, missionEnv = async () => ({ env: {}, project: null }), serversOf = () => undefined) {
  if (!('launch' in definition)) throw new Error('opencode requires a process launcher');
  // The model each launch was locked on, for the session opened on it: the profile's variables are known only there.
  /** @type {Map<string, string>} */
  const locked = new Map();
  const { codec } = definition;
  const openAny = codec.openSession.bind(codec);
  // In place, not on a copy: the daemon knows this very object as one that takes stdio MCP servers.
  codec.openSession = (args) => {
    const model = locked.get(args.spawn.missionId);
    locked.delete(args.spawn.missionId);
    return model ? openChecked(openAny, args, model, () => serversOf(args.spawn)) : openAny(args);
  };
  return {
    ...definition,
    async launch(spawn, profile) {
      const launch = await definition.launch(spawn, profile);
      locked.delete(spawn.missionId);
      if (spawn.oneShot || !(spawn.cfg.model?.trim() || FREE_DEFAULT_MODEL).startsWith(ZEN)) return launch;
      // Only the SDK knows which grants reach this mission. Never copy that base back into the launch spec.
      const cwd = spawn.cfg.cwd ?? process.cwd();
      const env = { ...(await missionEnv(spawn)).env, ...launch.env };
      for (const name of ['OPENCODE_CONFIG', 'OPENCODE_CONFIG_DIR', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME']) {
        if (env[name]) env[name] = resolve(cwd, env[name]);
      }
      const home = (process.platform === 'win32' ? env.USERPROFILE : env.HOME) || homedir();
      const where = { env, home };
      const model = lockedFreeModel(spawn, where);
      if (!model) return launch;
      locked.set(spawn.missionId, model);
      /** @type {string | undefined} */
      let folder;
      try {
        folder = scratch.profile(profile).path;
      } catch {
        // A launch on an account has no such folder: opencode keeps its own, and installs its package once.
      }
      const own = {
        inline: env.OPENCODE_CONFIG_CONTENT, scratch: folder, permissionMode: spawn.cfg.permission_mode, search: searchGranted(spawn.cfg),
      };
      return { ...launch, env: { ...launch.env, ...freeLaunchEnv(model, cwd, where, own) } };
    },
  };
}

/**
 * The session of a locked mission: it starts only on its model and under the guard, and a used-up quota ends
 * the turn with words the person can act on.
 * @param {AcpDefinition['codec']['openSession']} open
 * @param {Parameters<AcpDefinition['codec']['openSession']>[0]} args
 * @param {string} model
 * @param {() => readonly SessionServer[] | undefined} servers
 */
function openChecked(open, args, model, servers) {
  const heard = listen(args.io.stdout);
  const driver = open({
    ...args,
    host: {
      ...args.host,
      emit(event) {
        if (event.type === 'result') heard.calls.clear();
        if (event.type !== 'result' || !heard.limited) return args.host.emit(event);
        heard.limited = false;
        const payload = isRecord(event.payload) ? event.payload : {};
        return args.host.emit({
          ...event, payload: { ...payload, subtype: 'error', is_error: true, error: FREE_LIMIT_REACHED, api_error_status: 429 },
        });
      },
      // opencode asks before it has said what the call holds: without the guard's word, the card shows no argument.
      requestPermission(request, wait) {
        const call = heard.calls.get(request.toolCallId ?? '');
        const input = isEmpty(request.input) ? call?.args ?? request.input : request.input;
        const tool = requestName(request, call?.tool, servers(), heard.own);
        return args.host.requestPermission({ ...request, tool, input }, wait);
      },
    },
  });
  const start = driver.start.bind(driver);
  driver.start = async () => {
    const info = await start();
    const problem = sessionProblem(heard.options, model);
    if (!problem) return info;
    driver.close();
    throw new Error(problem);
  };
  return driver;
}
