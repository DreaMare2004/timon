/**
 * `timon agent export <names…|--all> [--out F]`, `timon agent import <F>`,
 * `timon agent export-skill [--out F]`, and the team packs: `timon agent
 * export --pack` and `timon team install|list|remove`
 * (SUG-0084): some agents carried from one Timon to another, on the routes of
 * the `agent-import` plugin. `timon agent import --hermes [profile…]` reads
 * Hermes from the disk of the machine the daemon runs on, no zip made first. Not `timon export` / `timon import`, which move a
 * whole instance.
 *
 * The routes decide who may act (an account that reads agents exports, one
 * that manages them imports); nothing here widens that. The staging token is
 * kept in memory, sent in JSON bodies only, and never printed.
 */
import { basename, resolve } from 'node:path';

const ROUTES = '/api/plugins/agent-import';

export const EXPORT_USAGE = 'usage: timon agent export <name…> | --all [--out FILE] [--force]\n';
export const IMPORT_USAGE = 'usage: timon agent import <FILE> | --hermes [PROFILE…] [--yes] [--accept-cwd] [--keep-routines | --keep-routines-for NAME[,NAME…]] [--prefix PREFIX] [--json]\n';
export const EXPORT_SKILL_USAGE = 'usage: timon agent export-skill [--out FILE] [--force]\n';

function stamp(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`;
}

/** The archive name the daemon proposes, reduced to a plain file name. */
function proposedName(disposition) {
  const match = /filename="([^"]+)"/.exec(disposition ?? '');
  const name = match ? basename(match[1].replace(/\\/g, '/')) : '';
  return /^[\w.-]+\.zip$/.test(name) ? name : `timon-agents-${stamp(new Date())}.zip`;
}

function errorLine(status, bytes) {
  let body;
  try { body = JSON.parse(Buffer.from(bytes).toString('utf8')); } catch { body = null; }
  if (status === 404 && !(body && body.code)) {
    return 'the agent-import plugin does not answer: is it enabled? (timon plugin list)';
  }
  const message = body && typeof body.error === 'string' ? body.error : `HTTP ${status}`;
  return body && typeof body.code === 'string' ? `${message} [${body.code}]` : message;
}

/** One call to a route of the plugin: JSON in, bytes out. */
async function call(io, method, route, { json, bytes, type } = {}) {
  const init = { method, headers: { ...io.headers() } };
  if (json !== undefined) {
    init.headers['content-type'] = 'application/json';
    init.body = JSON.stringify(json);
  } else if (bytes !== undefined) {
    init.headers['content-type'] = type;
    init.body = bytes;
  }
  const res = await fetch(`${io.api()}${ROUTES}/${route}`, init);
  const out = Buffer.from(await res.arrayBuffer());
  return { ok: res.ok, status: res.status, headers: res.headers, bytes: out };
}

const parse = (bytes) => JSON.parse(bytes.toString('utf8'));

export async function cmdAgentExport(argv, io) {
  if (argv.includes('--pack')) return cmdAgentExportPack(argv.filter((a) => a !== '--pack'), io);
  const args = [...argv];
  const all = args.includes('--all');
  const force = args.includes('--force');
  const out = io.takeFlag(args, 'out');
  const names = args.filter((a) => a !== '--all' && a !== '--force');
  if (names.some((n) => n.startsWith('--')) || (all ? names.length > 0 : names.length === 0) || out === '') {
    io.err(EXPORT_USAGE);
    return io.exit(64);
  }
  const res = await call(io, 'POST', 'export', { json: all ? { all: true } : { agents: names } });
  if (!res.ok) {
    io.err(`timon: export refused — ${errorLine(res.status, res.bytes)}\n`);
    return io.exit(2);
  }
  const target = resolve(io.cwd(), out ?? proposedName(res.headers.get('content-disposition')));
  try {
    io.writeFile(target, res.bytes, { flag: force ? 'w' : 'wx' });
  } catch (err) {
    if (err && err.code === 'EEXIST') {
      io.err(`timon: ${target} already exists (--force to replace it)\n`);
      return io.exit(1);
    }
    throw err;
  }
  const count = Number(res.headers.get('x-timon-agents') ?? 0);
  io.out(`exported ${count} agent${count === 1 ? '' : 's'} to ${target}\n`);
  io.out('secrets are not in the archive: enter them again on the other Timon.\n');
}

/**
 * The `timon-export` skill, the one another agent tool (Hermes, Grok Bot…)
 * runs to write an archive `timon agent import` reads: printed, or written to
 * `--out` (a file that exists needs `--force`).
 */
export async function cmdAgentExportSkill(argv, io) {
  const args = [...argv];
  const force = args.includes('--force');
  const out = io.takeFlag(args, 'out');
  const rest = args.filter((a) => a !== '--force');
  if (rest.length > 0 || out === '' || (force && out === undefined)) {
    io.err(EXPORT_SKILL_USAGE);
    return io.exit(64);
  }
  const res = await call(io, 'GET', 'export-skill');
  if (!res.ok) {
    io.err(`timon: export skill refused — ${errorLine(res.status, res.bytes)}\n`);
    return io.exit(2);
  }
  if (out === undefined) {
    io.out(res.bytes.toString('utf8'));
    return;
  }
  const target = resolve(io.cwd(), out);
  try {
    io.writeFile(target, res.bytes, { flag: force ? 'w' : 'wx' });
  } catch (err) {
    if (err && err.code === 'EEXIST') {
      io.err(`timon: ${target} already exists (--force to replace it)\n`);
      return io.exit(1);
    }
    throw err;
  }
  io.out(`wrote the timon-export skill to ${target}\n`);
  io.out('give it to the other agent as a skill, then ask it: Export my agents for Timon\n');
}

/**
 * The preview, for a person reading a terminal. `kept` holds the `sourceRef`
 * of the agents whose routines switched on at the source stay on.
 */
export function formatPreview(preview, kept = new Set()) {
  const lines = [];
  const source = preview.source ? `${preview.source.app}${preview.source.exportedAt ? `, exported ${preview.source.exportedAt}` : ''}` : 'unknown source';
  lines.push(`Import from ${source}:`);
  for (const agent of preview.agents ?? []) {
    const target = agent.finalName && agent.action !== 'skip' ? ` → ${agent.finalName}` : '';
    const role = agent.role ? ` (${agent.role})` : '';
    lines.push(`  ${agent.action.padEnd(6)} ${agent.displayName}${target}${role}`);
    if (agent.cwd) lines.push(`         working directory: ${agent.cwd}`);
    if (agent.cwdSuggestion) lines.push(`         suggested working directory: ${agent.cwdSuggestion} (--accept-cwd to use it)`);
    if (agent.backend) lines.push(`         backend: ${agent.backend}${agent.model ? ` / ${agent.model}` : ''}`);
    const active = agent.activeRoutines ?? 0;
    // Routines the account may not create are left out whole: nothing to switch on.
    if (active > 0 && agent.action !== 'skip' && agent.elements?.routines?.selected !== false) {
      const fate = kept.has(agent.sourceRef) ? 'kept on' : 'imported switched off (--keep-routines to keep them on)';
      lines.push(`         routines switched on at the source: ${active}, ${fate}`);
    }
    for (const warning of agent.warnings ?? []) lines.push(`         ! ${warning}`);
  }
  for (const warning of preview.warnings ?? []) lines.push(`  ! ${warning}`);
  return `${lines.join('\n')}\n`;
}

export async function cmdAgentImport(argv, io) {
  const args = [...argv];
  const yes = args.includes('--yes') || args.includes('-y');
  const json = args.includes('--json');
  const acceptCwd = args.includes('--accept-cwd');
  const hermes = args.includes('--hermes');
  // Off by default: an imported routine starts tasks with nobody in front, so only an explicit flag keeps one on.
  const keepAll = args.includes('--keep-routines');
  const prefix = io.takeFlag(args, 'prefix');
  const keepFor = [];
  for (let value = io.takeFlag(args, 'keep-routines-for'); value !== undefined; value = io.takeFlag(args, 'keep-routines-for')) {
    keepFor.push(...value.split(','));
  }
  const rest = args.filter((a) => !['--yes', '-y', '--json', '--accept-cwd', '--hermes', '--keep-routines'].includes(a));
  const malformed = rest.some((a) => a.startsWith('--')) || prefix === ''
    || keepFor.some((name) => name.trim() === '' || name.startsWith('--'));
  if (malformed || (!hermes && rest.length !== 1)) {
    io.err(IMPORT_USAGE);
    return io.exit(64);
  }

  let staged;
  if (hermes) {
    // No profile named: every profile the daemon found.
    staged = await call(io, 'POST', 'hermes/stage', { json: rest.length > 0 ? { profiles: rest } : {} });
    if (!staged.ok) {
      io.err(`timon: Hermes cannot be imported — ${errorLine(staged.status, staged.bytes)}\n`);
      return io.exit(2);
    }
  } else {
    let bytes;
    try {
      bytes = io.readFile(resolve(io.cwd(), rest[0]));
    } catch (err) {
      io.err(`timon: cannot read ${rest[0]}: ${err && err.code ? err.code : 'error'}\n`);
      return io.exit(1);
    }
    staged = await call(io, 'POST', 'stage', { bytes, type: 'application/zip' });
    if (!staged.ok) {
      io.err(`timon: the archive was refused — ${errorLine(staged.status, staged.bytes)}\n`);
      return io.exit(2);
    }
  }
  const { token } = parse(staged.bytes);
  const discard = () => call(io, 'POST', 'discard', { json: { token } }).catch(() => undefined);

  const options = prefix ? { prefix } : {};
  const kept = new Set();
  let previewed = await call(io, 'POST', 'preview', { json: { token, options } });
  if (previewed.ok && (acceptCwd || keepAll || keepFor.length > 0)) {
    const first = parse(previewed.bytes).preview.agents ?? [];
    // An agent is named as the preview shows it: its source name, or the Timon name it gets.
    const isNamed = (agent, name) => name === agent.displayName || name === agent.finalName || name === agent.sourceRef;
    const unknown = keepFor.filter((name) => !first.some((agent) => isNamed(agent, name)));
    if (unknown.length > 0) {
      await discard();
      io.err(`timon: no agent named ${unknown.join(', ')} in this import (--keep-routines-for takes the names the preview shows)\n`);
      return io.exit(64);
    }
    const choices = [];
    for (const agent of first) {
      const choice = { sourceRef: agent.sourceRef };
      if (acceptCwd && agent.cwdSuggestion) choice.cwd = agent.cwdSuggestion;
      if ((agent.activeRoutines ?? 0) > 0 && (keepAll || keepFor.some((name) => isNamed(agent, name)))) {
        choice.keepRoutinesActive = true;
        kept.add(agent.sourceRef);
      }
      if (Object.keys(choice).length > 1) choices.push(choice);
    }
    if (choices.length > 0) {
      // A second look with the choices made, so what is shown is what is applied.
      options.agents = choices;
      previewed = await call(io, 'POST', 'preview', { json: { token, options } });
    }
  }
  if (!previewed.ok) {
    await discard();
    io.err(`timon: the archive cannot be imported — ${errorLine(previewed.status, previewed.bytes)}\n`);
    return io.exit(2);
  }
  const { preview } = parse(previewed.bytes);
  if (json) io.out(`${JSON.stringify(preview, null, 2)}\n`);
  else io.out(formatPreview(preview, kept));

  const writing = (preview.agents ?? []).filter((a) => a.action !== 'skip').length;
  if (writing === 0) {
    await discard();
    io.out('nothing to import.\n');
    return;
  }
  if (!yes) {
    if (!io.isTTY()) {
      await discard();
      io.err('timon: nothing imported — pass --yes to import without a question\n');
      return io.exit(64);
    }
    const answer = await io.ask(`Import ${writing} agent${writing === 1 ? '' : 's'}? [y/N] `);
    if (!/^y(es)?$/i.test(answer.trim())) {
      await discard();
      io.out('nothing imported.\n');
      return;
    }
  }

  const applied = await call(io, 'POST', 'apply', { json: { token, options } });
  if (!applied.ok) {
    io.err(`timon: the import failed — ${errorLine(applied.status, applied.bytes)}\n`);
    return io.exit(2);
  }
  const result = parse(applied.bytes);
  if (json) io.out(`${JSON.stringify(result, null, 2)}\n`);
  else {
    for (const agent of result.agents ?? []) {
      io.out(`  ${agent.status.padEnd(7)} ${agent.displayName}${agent.agent ? ` → ${agent.agent}` : ''}${agent.error ? `: ${agent.error}` : ''}\n`);
    }
  }
  if ((result.agents ?? []).some((a) => a.status === 'failed')) return io.exit(1);
}

export const EXPORT_PACK_USAGE = 'usage: timon agent export --pack --id ID --label TEXT (--agents A,B | --team ID | --all) [--description TEXT] [--author TEXT] [--version X.Y.Z] [--memories] [--identity-docs] [--secret-names] [--out FILE] [--force] [--dry-run]\n';
export const TEAM_INSTALL_USAGE = 'usage: timon team install <plugin-id> --project SLUG | --new-project SLUG [--name TEXT] [--cwd PATH] | --workspace NAME [--installation N | --new] [--memories | --no-memories] [--yes]\n';
export const TEAM_LIST_USAGE = 'usage: timon team list [<plugin-id>]\n';
export const TEAM_REMOVE_USAGE = 'usage: timon team remove <plugin-id> --installation N [--remove-agents]\n';

/** `--flag VALUE`, `undefined` when absent, `''` (a usage error) when the value is missing or is a flag. */
function takeValue(io, args, name) {
  const value = io.takeFlag(args, name);
  return value === undefined ? undefined : (value.startsWith('--') ? '' : value);
}

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** What leaves this machine with a team pack, as `export/pack/preview` lists it. */
export function formatPackExportPreview(preview) {
  const lines = [];
  const p = preview.pack;
  lines.push(`Team pack ${p.id} ${p.version}: ${p.label}${p.author ? ` by ${p.author}` : ''}, unsigned → ${preview.fileName}`);
  lines.push('What leaves this machine:');
  for (const agent of preview.agents ?? []) {
    const c = agent.carries;
    const carried = [
      c.instructions && 'instructions',
      c.docs.length > 0 && `documents: ${c.docs.join(', ')}`,
      c.memories > 0 && plural(c.memories, 'memory', 'memories'),
      c.skills.length > 0 && `skills: ${c.skills.join(', ')}`,
      c.mcpServers.length > 0 && `MCP servers: ${c.mcpServers.join(', ')}`,
      c.routines.length > 0 && `routines: ${c.routines.join(', ')}`,
      c.secretNames.length > 0 && `secret names: ${c.secretNames.join(', ')}`,
      c.avatar && 'picture',
      c.team && `team: ${c.team}`,
    ].filter(Boolean);
    const l = agent.leftOut;
    const kept = [
      l.workingFolder && 'working folder',
      l.docs.length > 0 && `documents: ${l.docs.join(', ')}`,
      l.memories > 0 && plural(l.memories, 'memory', 'memories'),
      l.secretNames > 0 && plural(l.secretNames, 'secret name'),
      l.localServers.length > 0 && `local MCP servers: ${l.localServers.join(', ')}`,
    ].filter(Boolean);
    lines.push(`  ${agent.name} (as ${agent.key})`);
    lines.push(`         carries: ${carried.length > 0 ? carried.join('; ') : 'its name only'}`);
    if (kept.length > 0) lines.push(`         stays here: ${kept.join('; ')}`);
  }
  const s = preview.scrubbed ?? { paths: 0, emails: 0, tokens: 0 };
  lines.push(`Replaced in every text: ${plural(s.paths, 'path')}, ${plural(s.emails, 'email address', 'email addresses')}, ${plural(s.tokens, 'token')}.`);
  lines.push(`Files: ${(preview.files ?? []).join(', ')}`);
  for (const warning of preview.warnings ?? []) lines.push(`  ! ${warning}`);
  return `${lines.join('\n')}\n`;
}

export async function cmdAgentExportPack(argv, io) {
  const args = [...argv];
  const switches = ['--all', '--force', '--dry-run', '--memories', '--identity-docs', '--secret-names'];
  const has = (flag) => args.includes(flag);
  const values = {};
  for (const name of ['id', 'label', 'description', 'author', 'version', 'agents', 'team', 'out']) values[name] = takeValue(io, args, name);
  const rest = args.filter((a) => !switches.includes(a));
  const agents = values.agents?.split(',').map((n) => n.trim());
  const chosen = [agents !== undefined, values.team !== undefined, has('--all')].filter(Boolean).length;
  if (rest.length > 0 || Object.values(values).includes('') || !values.id || !values.label || chosen !== 1
    || (agents && agents.some((n) => n === ''))) {
    io.err(EXPORT_PACK_USAGE);
    return io.exit(64);
  }
  const pack = { id: values.id, label: values.label };
  for (const name of ['description', 'author', 'version']) if (values[name] !== undefined) pack[name] = values[name];
  const body = {
    ...(agents ? { agents } : values.team !== undefined ? { team: values.team } : { all: true }),
    pack,
    include: { memories: has('--memories'), identityDocs: has('--identity-docs'), secretNames: has('--secret-names') },
  };
  if (has('--dry-run')) {
    const res = await call(io, 'POST', 'export/pack/preview', { json: body });
    if (!res.ok) {
      io.err(`timon: export refused — ${errorLine(res.status, res.bytes)}\n`);
      return io.exit(2);
    }
    io.out(formatPackExportPreview(parse(res.bytes)));
    io.out('nothing written (--dry-run).\n');
    return;
  }
  const res = await call(io, 'POST', 'export/pack', { json: body });
  if (!res.ok) {
    io.err(`timon: export refused — ${errorLine(res.status, res.bytes)}\n`);
    return io.exit(2);
  }
  const target = resolve(io.cwd(), values.out ?? proposedName(res.headers.get('content-disposition')));
  try {
    io.writeFile(target, res.bytes, { flag: has('--force') ? 'w' : 'wx' });
  } catch (err) {
    if (err && err.code === 'EEXIST') {
      io.err(`timon: ${target} already exists (--force to replace it)\n`);
      return io.exit(1);
    }
    throw err;
  }
  io.out(`exported the team pack ${values.id} to ${target}\n`);
  io.out('it holds no working folder, absolute path or secret value: --dry-run lists what it carries.\n');
}

/**
 * A person installs or removes a team; an agent may only propose one. The
 * routes refuse a mission token, but a mission could reach them with a paired
 * device's profile (`--daemon NAME`): the CLI refuses first.
 */
function refuseInMission(io, command) {
  if (!io.inMission()) return false;
  io.err(`timon team ${command}: a team is installed and removed by a person, not by an agent mission: propose it to the user instead.\n`);
  io.exit(64);
  return true;
}

/** `GET /api/plugins/<id>/-/team`: the pack's document and its digest, as the daemon serves it now. */
async function teamDocument(io, id) {
  const res = await fetch(`${io.api()}/api/plugins/${encodeURIComponent(id)}/-/team`, { headers: { ...io.headers() } });
  const bytes = Buffer.from(await res.arrayBuffer());
  if (res.ok) return { ok: true, body: parse(bytes) };
  let line = errorLine(res.status, bytes);
  // A 404 here is the daemon's route, not the agent-import plugin's.
  if (res.status === 404 && line.startsWith('the agent-import plugin')) line = 'HTTP 404: this daemon serves no team packs';
  if (res.status === 403 && line.includes('[person_required]')) {
    line += ' (the daemon token of this terminal cannot install a team: install it from the app, or use the profile of a paired device, --daemon NAME)';
  }
  return { ok: false, line };
}

/**
 * A pack's text as the terminal may print it: control and format characters
 * removed (escape sequences clear or retitle the terminal, a carriage return
 * fakes a line, a bidi override reverses one), line breaks kept.
 */
const printable = (value) => String(value ?? '').replace(/(?!\n)[\p{Cc}\p{Cf}]/gu, '');

/** The install preview: who comes, with which role, what arrives off, and what to enter afterwards. */
export function formatPackPreview(pack, preview) {
  const p = printable;
  const lines = [];
  const kind = pack.fresh ? `installation ${pack.installation}` : `update of installation ${pack.installation}`;
  lines.push(`Team ${p(pack.label ?? pack.id)} ${p(pack.version)}${pack.author ? ` by ${p(pack.author)}` : ''} (${p(pack.id)}, ${kind}, agents named ${p(pack.prefix)}.*):`);
  const secrets = new Set();
  for (const agent of preview.agents ?? []) {
    const target = agent.finalName && agent.action !== 'skip' ? ` → ${p(agent.finalName)}` : '';
    lines.push(`  ${p(agent.action).padEnd(6)} ${p(agent.displayName)}${target}${agent.role ? ` (${p(agent.role)})` : ''}`);
    if (agent.project) lines.push(`         project: ${p(agent.project)}`);
    if (agent.suggestedBackend) lines.push(`         suggested backend: ${p(agent.suggestedBackend)}${agent.suggestedModel ? ` / ${p(agent.suggestedModel)}` : ''} (not applied)`);
    const elements = agent.elements ?? {};
    const off = [];
    if ((elements.routines?.count ?? 0) > 0 && elements.routines.selected !== false) off.push(`${plural(elements.routines.count, 'routine')} switched off`);
    if ((elements.mcp?.count ?? 0) > 0 && elements.mcp.selected !== false) off.push(`${plural(elements.mcp.count, 'MCP server')} declared, not attached`);
    if (off.length > 0) lines.push(`         arrives off: ${off.join(', ')}`);
    const left = Object.entries(elements).filter(([, e]) => e && e.selected === false).map(([name]) => p(name));
    if (left.length > 0) lines.push(`         left out: ${left.join(', ')}`);
    for (const name of agent.secretsToProvide ?? []) secrets.add(p(name));
    for (const warning of agent.warnings ?? []) lines.push(`         ! ${p(warning)}`);
  }
  if (secrets.size > 0) lines.push(`  secrets to enter in the vault afterwards: ${[...secrets].join(', ')}`);
  for (const warning of preview.warnings ?? []) lines.push(`  ! ${p(warning)}`);
  return `${lines.join('\n')}\n`;
}

export async function cmdTeamInstall(argv, io) {
  if (refuseInMission(io, 'install')) return;
  const args = [...argv];
  const yes = args.includes('--yes') || args.includes('-y');
  const fresh = args.includes('--new');
  const memories = args.includes('--memories');
  const noMemories = args.includes('--no-memories');
  const values = {};
  for (const name of ['project', 'new-project', 'name', 'cwd', 'workspace', 'installation']) values[name] = takeValue(io, args, name);
  const rest = args.filter((a) => !['--yes', '-y', '--new', '--memories', '--no-memories'].includes(a));
  const targets = ['project', 'new-project', 'workspace'].filter((name) => values[name] !== undefined);
  const number = values.installation === undefined ? undefined : Number(values.installation);
  const malformed = rest.length !== 1 || rest[0].startsWith('-') || Object.values(values).includes('')
    || targets.length !== 1 || (memories && noMemories) || (fresh && number !== undefined)
    || (number !== undefined && !(Number.isInteger(number) && number > 0))
    || ((values.name !== undefined || values.cwd !== undefined) && values['new-project'] === undefined);
  if (malformed) {
    io.err(TEAM_INSTALL_USAGE);
    return io.exit(64);
  }
  const plugin = rest[0];
  const target = values.project !== undefined ? { kind: 'project', project: values.project }
    : values.workspace !== undefined ? { kind: 'workspace', workspace: values.workspace }
      : {
        kind: 'new-project',
        project: values['new-project'],
        ...(values.name !== undefined ? { name: values.name } : {}),
        ...(values.cwd !== undefined ? { cwd: resolve(io.cwd(), values.cwd) } : {}),
      };

  const served = await teamDocument(io, plugin);
  if (!served.ok) {
    io.err(`timon: the team cannot be read — ${served.line}\n`);
    return io.exit(2);
  }
  const stageBody = { plugin, document: served.body.document };
  if (fresh) stageBody.installation = 'new';
  else if (number !== undefined) stageBody.installation = number;
  const staged = await call(io, 'POST', 'pack/stage', { json: stageBody });
  if (!staged.ok) {
    io.err(`timon: the team was refused — ${errorLine(staged.status, staged.bytes)}\n`);
    return io.exit(2);
  }
  const { token } = parse(staged.bytes);
  const discard = () => call(io, 'POST', 'discard', { json: { token } }).catch(() => undefined);

  const options = { target };
  let previewed = await call(io, 'POST', 'preview', { json: { token, options } });
  if (previewed.ok && (memories || noMemories)) {
    // A second look with the choice made, so what is shown is what is applied.
    options.agents = (parse(previewed.bytes).preview.agents ?? []).map((agent) => ({ sourceRef: agent.sourceRef, elements: { memory: memories } }));
    previewed = await call(io, 'POST', 'preview', { json: { token, options } });
  }
  if (!previewed.ok) {
    await discard();
    io.err(`timon: the team cannot be installed — ${errorLine(previewed.status, previewed.bytes)}\n`);
    return io.exit(2);
  }
  const { preview, pack } = parse(previewed.bytes);
  io.out(formatPackPreview(pack, preview));
  const writing = (preview.agents ?? []).filter((a) => a.action !== 'skip').length;
  if (writing === 0) {
    await discard();
    io.out('nothing to install.\n');
    return;
  }
  if (!yes) {
    if (!io.isTTY()) {
      await discard();
      io.err('timon: nothing installed — pass --yes to install without a question\n');
      return io.exit(64);
    }
    let answer;
    try {
      answer = await io.ask(`Install ${plural(writing, 'agent')}? [y/N] `);
    } catch {
      // Ctrl+C or the end of input: no answer is a no, and the staged token is not left behind.
      await discard();
      io.err('timon: nothing installed — the question was interrupted\n');
      return io.exit(130);
    }
    if (!/^y(es)?$/i.test(answer.trim())) {
      await discard();
      io.out('nothing installed.\n');
      return;
    }
  }

  // The digest the daemon serves now, never the preview's: a pack changed since the preview is refused.
  const now = await teamDocument(io, plugin);
  if (!now.ok) {
    await discard();
    io.err(`timon: the team cannot be read — ${now.line}\n`);
    return io.exit(2);
  }
  const applied = await call(io, 'POST', 'apply', { json: { token, options: { ...options, packSha256: now.body.sha256 } } });
  if (!applied.ok) {
    await discard();
    io.err(`timon: the installation failed — ${errorLine(applied.status, applied.bytes)}\n`);
    return io.exit(2);
  }
  const result = parse(applied.bytes);
  const secrets = new Set();
  for (const agent of result.agents ?? []) {
    io.out(`  ${agent.status.padEnd(7)} ${agent.displayName}${agent.agent ? ` → ${agent.agent}` : ''}${agent.error ? `: ${agent.error}` : ''}\n`);
    for (const name of agent.secretsToProvide ?? []) secrets.add(name);
  }
  for (const warning of result.warnings ?? []) io.out(`  ! ${warning}\n`);
  if (result.pack) io.out(`installation ${result.pack.installation} of ${result.pack.id}, on the project ${result.pack.project}\n`);
  if (secrets.size > 0) io.out(`enter these secrets in the vault: ${[...secrets].join(', ')}\n`);
  if ((result.agents ?? []).some((a) => a.status === 'failed')) return io.exit(1);
}

export async function cmdTeamList(argv, io) {
  if (argv.length > 1 || argv.some((a) => a.startsWith('-'))) {
    io.err(TEAM_LIST_USAGE);
    return io.exit(64);
  }
  const res = await call(io, 'GET', 'packs');
  if (!res.ok) {
    io.err(`timon: the installations cannot be read — ${errorLine(res.status, res.bytes)}\n`);
    return io.exit(2);
  }
  const installations = (parse(res.bytes).installations ?? []).filter((i) => argv.length === 0 || i.id === argv[0]);
  if (installations.length === 0) {
    io.out('no team installed.\n');
    return;
  }
  for (const i of installations) {
    io.out(`${i.id} #${i.installation}  ${i.label ?? i.id} ${i.version}${i.author ? ` by ${i.author}` : ''}, project ${i.project}, installed ${new Date(i.installedAt).toISOString()}\n`);
    for (const agent of i.agents ?? []) io.out(`  ${agent.name}\n`);
    if ((i.agents ?? []).length === 0) io.out('  no agent left\n');
  }
}

export async function cmdTeamRemove(argv, io) {
  if (refuseInMission(io, 'remove')) return;
  const args = [...argv];
  const removeAgents = args.includes('--remove-agents');
  const value = takeValue(io, args, 'installation');
  const rest = args.filter((a) => a !== '--remove-agents');
  const number = Number(value);
  if (rest.length !== 1 || rest[0].startsWith('-') || value === undefined || !(Number.isInteger(number) && number > 0)) {
    io.err(TEAM_REMOVE_USAGE);
    return io.exit(64);
  }
  const body = { pack: rest[0], installation: number, ...(removeAgents ? { removeAgents: true } : {}) };
  const res = await call(io, 'POST', 'packs/remove', { json: body });
  if (!res.ok) {
    io.err(`timon: the installation cannot be removed — ${errorLine(res.status, res.bytes)}\n`);
    return io.exit(2);
  }
  const { trashed = [], failed = [] } = parse(res.bytes);
  if (trashed.length > 0) io.out(`moved to the agent trash: ${trashed.join(', ')} (timon agent trash list)\n`);
  if (failed.length > 0) {
    io.err(`timon: ${failed.join(', ')} could not be moved to the agent trash: the installation is kept\n`);
    return io.exit(1);
  }
  io.out(`removed installation ${number} of ${rest[0]}\n`);
  if (!removeAgents) io.out('its agents are kept (--remove-agents moves them to the agent trash).\n');
}

export async function cmdTeam(argv, io) {
  const [sub, ...rest] = argv;
  switch (sub) {
    case 'install':
      return cmdTeamInstall(rest, io);
    case 'list':
      return cmdTeamList(rest, io);
    case 'remove':
      return cmdTeamRemove(rest, io);
    default:
      io.err(`${TEAM_INSTALL_USAGE}${TEAM_LIST_USAGE}${TEAM_REMOVE_USAGE}`);
      return io.exit(64);
  }
}
