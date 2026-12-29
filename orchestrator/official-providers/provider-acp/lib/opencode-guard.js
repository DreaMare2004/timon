// @ts-check
/**
 * The guard of the free offer: an opencode plugin, run by opencode itself, that Timon adds to a mission on
 * a free opencode model (`opencode-free.js`). It imports nothing but Node, since opencode loads it alone.
 *
 * opencode's own permission rules are patterns, and three of them do not hold (opencode 1.19.5, played with
 * a scripted model):
 *  - `external_directory` counts the whole Git repository as inside: from a subfolder, `../secret.txt` was
 *    read despite `deny`. `glob` and `grep` never submit the folder they search to any rule, and a link in
 *    the folder is followed wherever it points;
 *  - the shell tool asks about the commands it parses: `> ../victim.txt` holds none, so it emptied a file
 *    outside the folder with no request at all;
 *  - an agent's `permission` in a file of the project or of the person wins over the general one.
 *
 * So the guard has the last word on the configuration (`config` runs once every file is merged), checks the
 * real path of each file tool before it runs, and lets a shell command start only when a permission was
 * requested for that very call: opencode calls `shell.env` after the request and before the command.
 *
 * Nothing here is the only lock on the door: the agent it creates (`FREE_AGENT`) is what Timon looks for
 * before it sends the first prompt. A guard that did not load leaves no such agent, and the mission stops.
 */
import { lstatSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

/** The agent a free mission runs on. The person's own agents are switched off for it. */
export const FREE_AGENT = 'timon-free';

/** The line written on opencode's stdout, an ACP extension notification, when the free quota is used up. */
export const FREE_LIMIT_METHOD = '_timon/free_limit';

/**
 * The line that says which tool a call runs and what it holds, written before opencode asks for it. Its own
 * request leaves the arguments out, and its title is not always the tool: a web search is titled with the
 * query, which the model writes.
 */
export const FREE_CALL_METHOD = '_timon/call';

/** The line that names the MCP servers of the person's own configuration, which Timon did not hand over. */
export const FREE_SERVERS_METHOD = '_timon/servers';

/** @param {string} method @param {Record<string, unknown>} params */
const tellTimon = (method, params) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);

/** opencode's own agents a mission could be switched to, or could start as a sub-agent. */
const BUILTIN_AGENTS = ['build', 'plan', 'general', 'explore'];

/** The ones opencode calls by itself, which have no tool: left as opencode defines them, on the locked model. */
const INTERNAL_AGENTS = ['title', 'summary', 'compaction'];

/**
 * @typedef {'allow' | 'ask' | 'deny'} Action
 * @typedef {{ permission: string, pattern: string, action: Action }} Rule
 * @typedef {string | Record<string, unknown>} PermissionConfig
 */

/** @type {Readonly<Record<Action, number>>} */
const STRICTNESS = { allow: 0, ask: 1, deny: 2 };

/**
 * What a free mission may do. `ask` is a Timon Allow / Deny card, refused at once when nobody watches.
 * `*` covers every tool not named here: the MCP servers, and whatever a later opencode adds. No sub-agent
 * (`task`): it would run on rules of its own.
 * @type {Readonly<Record<string, Action>>}
 */
const FREE_RULES = {
  read: 'allow',
  edit: 'allow',
  glob: 'allow',
  grep: 'allow', // Kept visible so the pre-execution hook can direct the model to glob and read.
  todowrite: 'allow',
  bash: 'ask',
  webfetch: 'ask',
  websearch: 'ask',
  skill: 'ask',
  doom_loop: 'ask',
};

/** Refused whatever anyone wrote. */
const ALWAYS_DENIED = ['external_directory', 'task', 'question', 'plan_enter', 'plan_exit'];

/** Reading these asks, as opencode does by default. */
const SECRET_FILES = ['*.env', '*.env.*'];

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** @param {unknown} v @returns {v is Action} */
const isAction = (v) => v === 'allow' || v === 'ask' || v === 'deny';

/** opencode's wildcard on a permission name: `*` any run of characters, `?` one. @param {string} name @param {string} pattern */
function nameMatches(name, pattern) {
  const source = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${source}$`, 's').test(name);
}

/**
 * A `permission` block as opencode reads it: a list, the last match wins. An action it does not know counts
 * as `deny`.
 * @param {unknown} config @returns {Rule[]}
 */
export function rulesOf(config) {
  if (typeof config === 'string') return [{ permission: '*', pattern: '*', action: isAction(config) ? config : 'deny' }];
  if (!isRecord(config)) return [];
  return Object.entries(config).flatMap(([permission, value]) => (isRecord(value)
    ? Object.entries(value).map(([pattern, action]) => ({ permission, pattern, action: isAction(action) ? action : /** @type {const} */ ('deny') }))
    : [{ permission, pattern: '*', action: isAction(value) ? value : /** @type {const} */ ('deny') }]));
}

/**
 * The patterns of one permission: `base` everywhere, then each source's rules, never looser than `base` nor
 * than what an earlier source said. Two pattern lists have no exact intersection, so where they disagree
 * the exception is dropped and the refusal stays: stricter than written, never wider.
 * @param {string} name @param {Action} base @param {readonly (readonly Rule[])[]} sources
 * @returns {Record<string, Action>}
 */
function patternsFor(name, base, sources) {
  /** @type {Map<string, Action>} */
  const out = new Map([['*', base]]);
  let floor = 0;
  for (const source of sources) {
    let strictest = floor;
    for (const rule of source) {
      if (!nameMatches(name, rule.permission)) continue;
      const action = STRICTNESS[rule.action] < STRICTNESS[base] ? base : rule.action;
      if (STRICTNESS[action] < floor) {
        // An `ask` after an earlier refusal: put last, it would reopen what is refused; dropped, it would be lost.
        if (action !== base) for (const [pattern, was] of out) if (was === base) out.set(pattern, action);
        continue;
      }
      // Moved to the end: opencode keeps the last rule that matches.
      out.delete(rule.pattern);
      out.set(rule.pattern, action);
      strictest = Math.max(strictest, STRICTNESS[action]);
    }
    floor = strictest;
  }
  return Object.fromEntries(out);
}

/**
 * The whole `permission` block of a free mission: Timon's rules, narrowed by what the person and the project
 * restricted. `sources` holds one list per author.
 * @param {readonly (readonly Rule[])[]} sources
 * @param {boolean} [search] this mission was granted the web search by name: it needs no request
 * @returns {Record<string, Action | Record<string, Action>>}
 */
export function freePermission(sources, search = false) {
  const written = sources.flat();
  const names = [...new Set(written.map((rule) => rule.permission))].filter((name) => name !== '*');
  const isWildcard = (/** @type {string} */ name) => /[*?]/.test(name);
  /** @type {Record<string, Action | Record<string, Action>>} */
  const out = { '*': patternsFor('*', 'ask', sources) };
  // A family of tools (`github_*`) refused in part is refused whole, unless one of them is named below.
  for (const name of names.filter(isWildcard)) {
    if (written.some((rule) => rule.permission === name && rule.action === 'deny')) out[name] = 'deny';
  }
  for (const name of names) {
    if (!isWildcard(name) && !Object.hasOwn(FREE_RULES, name)) out[name] = patternsFor(name, 'ask', sources);
  }
  const rules = search ? { ...FREE_RULES, websearch: /** @type {const} */ ('allow') } : FREE_RULES;
  for (const [name, base] of Object.entries(rules)) out[name] = patternsFor(name, base, sources);
  const read = /** @type {Record<string, Action>} */ (out.read);
  const refused = Object.values(read).includes('deny');
  // opencode checks an absolute path even when read was given a relative one. Keep each restriction
  // on that path too. As for secrets, a trailing ask must never reopen an earlier denial.
  for (const [pattern, action] of Object.entries(read)) {
    if (action === 'allow' || pattern === '*' || isAbsolute(pattern) || pattern.startsWith('~')) continue;
    const suffix = pattern.replace(/^\.\//, '');
    for (const separator of new Set(['/', sep])) {
      const absolute = `*${separator}${suffix.replaceAll('/', separator)}`;
      delete read[absolute];
      read[absolute] = refused ? 'deny' : action;
    }
  }
  for (const pattern of SECRET_FILES) {
    delete read[pattern];
    read[pattern] = refused ? 'deny' : 'ask';
  }
  for (const name of ALWAYS_DENIED) out[name] = 'deny';
  // Where opencode routes a malformed call: it runs nothing.
  out.invalid = 'allow';
  return out;
}

/**
 * Where `path` really leads, links followed, or null when that cannot be told: a link to a file that does
 * not exist yet would have the file created at its target.
 * @param {string} path @returns {string | null}
 */
function realTarget(path) {
  try {
    return realpathSync.native(path);
  } catch {
    try {
      lstatSync(path);
      return null;
    } catch {
      const parent = dirname(path);
      const real = parent === path ? null : realTarget(parent);
      return real === null ? null : join(real, basename(path));
    }
  }
}

/**
 * The path of `target` inside `folder` once every link is followed, or null when it lies outside.
 * @param {string} folder @param {string} target
 */
export function pathInside(folder, target) {
  const root = realTarget(resolve(folder));
  const real = realTarget(resolve(folder, target));
  if (root === null || real === null) return null;
  const path = relative(root, real);
  return path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path) ? null : path;
}

/**
 * Files that make another program run a command: Git's own folder (`core.fsmonitor`, hooks), and opencode's
 * configuration, read by the person's next opencode. Compared in lower case: two of the three systems do.
 * @param {string} path inside the folder
 */
function runsCode(path) {
  const parts = path.toLowerCase().split(/[\\/]/);
  return parts.includes('.git') || parts.includes('.opencode') || /^opencode\.jsonc?$/.test(parts.at(-1) ?? '');
}

/** @param {string} pattern a search pattern that names files */
const leavesFolder = (pattern) => pattern.includes('..') || pattern.startsWith('~') || isAbsolute(pattern) || /^[A-Za-z]:/.test(pattern);

/** Which argument of each tool names a path: none given means the folder itself. @type {Readonly<Record<string, string>>} */
const PATH_ARGUMENT = { read: 'filePath', edit: 'filePath', write: 'filePath', lsp: 'filePath', glob: 'path', grep: 'path', list: 'path', bash: 'workdir' };
const PATTERN_ARGUMENT = /** @type {Readonly<Record<string, string>>} */ ({ glob: 'pattern', grep: 'include' });

/**
 * Why this call may not run, or null when the rules decide.
 * @param {string} folder @param {string} tool @param {unknown} args
 * @returns {string | null}
 */
export function refusalOf(folder, tool, args) {
  const given = isRecord(args) ? args : {};
  if (tool === 'apply_patch') return 'Timon refuses patches on a free model: use the edit or write tool, one file at a time.';
  if (/^(list_mcp_resource|read_mcp_resource)/.test(tool)) return 'Timon does not let a free model read the resources of your MCP servers.';
  const pattern = Object.hasOwn(PATTERN_ARGUMENT, tool) ? given[PATTERN_ARGUMENT[tool] ?? ''] : undefined;
  if (typeof pattern === 'string' && leavesFolder(pattern)) return outside(pattern);
  if (!Object.hasOwn(PATH_ARGUMENT, tool)) return null;
  const path = given[PATH_ARGUMENT[tool] ?? ''];
  if (path === undefined || path === null) return null;
  if (typeof path !== 'string') return outside('this path');
  const inside = pathInside(folder, path);
  if (inside === null) return outside(path);
  // A harmless-looking alias would submit its own name to the read rules instead of the target's.
  if (tool === 'read' && inside !== relative(resolve(folder), resolve(folder, path))) {
    return 'Timon refuses to read through a link on a free model. Read the target directly.';
  }
  if ((tool === 'edit' || tool === 'write') && runsCode(inside)) {
    return `Timon refuses to change ${path} on a free model: another program would run what it says. Ask the person to change it.`;
  }
  return null;
}

/** @param {string} what */
const outside = (what) => `Timon keeps a free model inside its working folder: ${what} is outside. Do not try another way; ask the person to copy the file in.`;

/**
 * @param {{ directory: string, client: { session: { abort(options: { path: { id: string } }): Promise<unknown> } } }} context
 * @param {{ data?: string }} [options] base64url JSON, so that opencode replaces no `{env:}` or `{file:}` in it
 */
async function server(context, options) {
  /** @type {{ project?: Rule[], mode?: Rule[], search?: boolean, agent?: string, configHome?: string }} */
  const given = options?.data ? JSON.parse(Buffer.from(options.data, 'base64url').toString('utf8')) : {};
  const folder = context.directory;
  /** The shell calls a permission was requested for. @type {Set<string>} */
  const requested = new Set();
  let limitSaid = false;
  return {
    /** @param {Record<string, unknown>} config every file merged, the person's Markdown agents included */
    async config(config) {
      const agents = isRecord(config.agent) ? config.agent : {};
      const used = agents[given.agent ?? (typeof config.default_agent === 'string' ? config.default_agent : 'build')];
      const person = [...rulesOf(config.permission), ...rulesOf(isRecord(used) ? used.permission : undefined)];
      const permission = freePermission([person, given.project ?? [], given.mode ?? []], given.search === true);
      config.permission = permission;
      tellTimon(FREE_SERVERS_METHOD, { names: Object.keys(isRecord(config.mcp) ? config.mcp : {}) });
      config.agent = {
        ...Object.fromEntries([...BUILTIN_AGENTS, ...Object.keys(agents)]
          .filter((name) => !INTERNAL_AGENTS.includes(name)).map((name) => [name, { disable: true }])),
        [FREE_AGENT]: { mode: 'primary', description: 'Free model under Timon rules: stays in its folder, asks before anything sensitive.', permission },
      };
      config.default_agent = FREE_AGENT;
      // Both start programs the project names (a formatter after each edit, a language server), with no request.
      config.formatter = false;
      config.lsp = false;
      // After a refusal the agent goes on without the action and says so; by default its turn just ends.
      config.experimental = { ...(isRecord(config.experimental) ? config.experimental : {}), continue_loop_on_deny: true };
      // The project's configuration is not read, and its instruction file goes with it: put back, from the folder only.
      const instructions = ['AGENTS.md', 'CLAUDE.md', 'CONTEXT.md'].find((name) => {
        const inside = pathInside(folder, name);
        return inside !== null && exists(join(folder, name));
      });
      if (instructions) config.instructions = [...(Array.isArray(config.instructions) ? config.instructions : []), join(folder, instructions)];
    },
    /** @param {{ event: { type: string, properties?: unknown } }} input */
    async event({ event }) {
      const properties = isRecord(event.properties) ? event.properties : {};
      if (event.type === 'permission.asked') {
        const tool = isRecord(properties.tool) ? properties.tool : {};
        if (properties.permission === 'bash' && typeof tool.callID === 'string') requested.add(tool.callID);
        return;
      }
      // opencode retries a used-up free quota for hours without a word: say it, then stop the turn.
      if (event.type !== 'session.status' || limitSaid) return;
      const status = isRecord(properties.status) ? properties.status : {};
      if (status.type !== 'retry' || !isRecord(status.action) || status.action.reason !== 'free_tier_limit') return;
      limitSaid = true;
      tellTimon(FREE_LIMIT_METHOD, {});
      if (typeof properties.sessionID === 'string') await context.client.session.abort({ path: { id: properties.sessionID } });
      limitSaid = false;
    },
    /** @param {{ tool: string, callID?: string }} input @param {{ args: unknown }} output */
    async 'tool.execute.before'(input, output) {
      const refusal = refusalOf(folder, input.tool, output.args);
      if (refusal) throw new Error(refusal);
      // grep checks only the expression. Its hidden files and include globs bypass every per-file read rule.
      if (input.tool === 'grep') {
        throw new Error('Timon blocks content searches on free models. Use glob to find files, then read each file separately.');
      }
      if (input.callID) tellTimon(FREE_CALL_METHOD, { callID: input.callID, tool: input.tool, args: output.args });
    },
    /** @param {{ callID?: string }} input @param {{ env: Record<string, string> }} output */
    async 'shell.env'(input, output) {
      if (!input.callID || !requested.delete(input.callID)) {
        throw new Error('Timon refuses this command: opencode ran it without asking. Write it as a plain command.');
      }
      // The configuration folder Timon may have lent to opencode is not the one Git or gh should read.
      if (given.configHome) output.env.XDG_CONFIG_HOME = given.configHome;
    },
  };
}

/** @param {string} path */
function exists(path) {
  try {
    return lstatSync(path) !== undefined;
  } catch {
    return false;
  }
}

export default { id: 'timon-free-guard', server };
