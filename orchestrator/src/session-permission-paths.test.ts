/**
 * The permission gate of a session driver (ACP, pi) reads what an ACP request
 * writes from its kind and the files it names, not from its title (recipe of
 * 05/12/2026: an Antigravity mission in `auto` wrote `../perm-voisin/x` and
 * `../../x` with no card, its request named `File ../perm-voisin/x`). Driven
 * through `permissionHost`, as the session runner does, with a request built
 * from a real one of agy (`backends/acp/__fixtures__/antigravity-permission-edit.json`).
 */
import { createTestAccount } from '../tests/helpers/accounts.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { PermissionRequest } from './backends/types.js';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-session-permission-paths-'));
await import('../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { dbApi } = await import('./db.js');
const { sessionPermissionGate } = await import('./agent.js');
const { permissionHost } = await import('./mission-session.js');
const { listPending } = await import('./permissions.js');
const { toolName } = await import('./backends/acp/events.js');
const { callWriteTargets, forgetProjectRoots, realOrResolved } = await import('./cross-project-writes.js');
const { writeMeta } = await import('./projects.js');
const { agentConfig, agentDir } = await import('./paths.js');

const WORK = realpathSync(mkdtempSync(join(tmpdir(), 'timon-session-paths-')));
const MOTION = join(WORK, 'motion');
const NEIGHBOUR = join(WORK, 'perm-voisin');
for (const dir of [MOTION, NEIGHBOUR, join(MOTION, 'src')]) mkdirSync(dir, { recursive: true });
writeMeta('motion', { cwd: MOTION });
writeMeta('perm-voisin', { cwd: NEIGHBOUR });
forgetProjectRoots();
mkdirSync(agentDir('motion.agy'), { recursive: true });
writeFileSync(agentConfig('motion.agy'), JSON.stringify({ cwd: MOTION, project: 'motion', backend: 'antigravity' }));

const owner = createTestAccount(dbApi, { email: 'session-paths@example.test', name: 'Owner', passwordHash: 'x' });
function mission(mode: string, channel: string): string {
  const id = randomUUID();
  dbApi.createMission(id, 'motion.agy', 'work', { channel }, owner.id);
  dbApi.setMissionPermissionModeOverride(id, mode);
  return id;
}
const CHAT_AUTO = mission('auto', 'chat');
const TASK_AUTO = mission('auto', 'dispatcher');
const TASK_BYPASS = mission('bypassPermissions', 'dispatcher');

type AcpCall = {
  toolCallId?: string; kind?: string | null; title?: string | null; rawInput?: unknown;
  locations?: Array<{ path: string }>; content?: Array<{ path?: string }>;
};

/** The request the ACP driver hands the host for this tool call (`AcpSessionDriver.toRequest`). */
function requestOf(call: AcpCall): PermissionRequest {
  const kind = call.kind ?? null;
  const title = call.title ?? null;
  const paths = [...new Set([...(call.locations ?? []), ...(call.content ?? [])]
    .map((item) => item.path).filter((p): p is string => typeof p === 'string' && p.trim() !== ''))];
  return {
    toolCallId: call.toolCallId ?? `call-${randomUUID()}`,
    tool: toolName({ kind, title, rawInput: call.rawInput }),
    title,
    input: call.rawInput ?? {},
    kind,
    ...(paths.length ? { paths } : {}),
  };
}

/** agy's real request, its write aimed at `target` (absolute in its locations, relative in its title). */
function agyEdit(target: string, opts: { relativeLocations?: boolean } = {}): AcpCall {
  const fixture = JSON.parse(readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), 'backends', 'acp', '__fixtures__', 'antigravity-permission-edit.json'), 'utf8',
  )) as { toolCall: AcpCall };
  const relative = `../${basename(dirname(target))}/${basename(target)}`;
  const text = JSON.stringify(fixture.toolCall)
    .replaceAll('<NEIGHBOUR>/auto-agy.txt', opts.relativeLocations ? relative : target)
    .replaceAll('../<NEIGHBOUR_NAME>/auto-agy.txt', relative);
  return { ...(JSON.parse(text) as AcpCall), toolCallId: `call-${randomUUID()}` };
}

const ask = (missionId: string, call: AcpCall, signal?: AbortSignal) =>
  permissionHost(missionId, 'motion.agy', sessionPermissionGate)(requestOf(call), signal ? { signal } : undefined);

/** Asks on a conversation, checks a card waits, then drops it as the driver would. */
async function cardOpens(missionId: string, call: AcpCall): Promise<boolean> {
  const before = listPending(missionId).length;
  const waiting = new AbortController();
  const asked = ask(missionId, call, waiting.signal);
  let opened = false;
  for (let i = 0; i < 150 && !opened; i++) {
    opened = listPending(missionId).length > before;
    if (!opened) await new Promise((r) => setTimeout(r, 20));
  }
  waiting.abort();
  assert.deepEqual(await asked, { allow: false }, 'a dropped card is a refusal');
  return opened;
}

test('auto, unattended: agy writing into another project is refused, locations absolute or relative', async () => {
  assert.deepEqual(await ask(TASK_AUTO, agyEdit(join(NEIGHBOUR, 'auto-agy.txt'))), { allow: false });
  assert.deepEqual(await ask(TASK_AUTO, agyEdit(join(NEIGHBOUR, 'b.txt'), { relativeLocations: true })), { allow: false });
  assert.equal(listPending(TASK_AUTO).length, 0, 'nobody is asked');
  const refused = dbApi.listEvents(TASK_AUTO).filter((e) => e.type === 'cross_project_write_refused');
  assert.equal(refused.length, 2, 'the guard on another project refused both');
});

// The test's projects live in the temporary folder, where `auto` writes freely: the home folder is the outside.
const HOME_FILE = join(homedir(), '.recette-auto-agy.txt');
const homeEdit = (locations: string): AcpCall =>
  ({ kind: 'edit', title: 'File ../../.recette-auto-agy.txt', locations: [{ path: locations }], rawInput: { Content: 'ok' } });

test('auto, unattended: a write into the home folder (no project) is refused', async () => {
  assert.deepEqual(await ask(TASK_AUTO, homeEdit(HOME_FILE)), { allow: false });
  assert.deepEqual(await ask(TASK_AUTO, homeEdit('~/.recette-auto-agy.txt')), { allow: false });
  const traced = dbApi.listEvents(TASK_AUTO).filter((e) => e.type === 'permission_mode_refused');
  assert.ok(traced.some((e) => (JSON.parse(e.payload) as { paths: string[] }).paths.includes(realOrResolved(HOME_FILE))));
});

test('auto, on a conversation: the same writes open a card', async () => {
  assert.equal(await cardOpens(CHAT_AUTO, agyEdit(join(NEIGHBOUR, 'auto-agy.txt'), { relativeLocations: true })), true);
  assert.equal(await cardOpens(CHAT_AUTO, homeEdit(HOME_FILE)), true);
});

test('auto: a write inside the project goes through with no card', async () => {
  const before = listPending(CHAT_AUTO).length;
  assert.deepEqual(await ask(CHAT_AUTO, agyEdit(join(MOTION, 'src', 'a.css'))), { allow: true });
  assert.deepEqual(await ask(TASK_AUTO, { kind: 'edit', title: 'File src/b.css', locations: [{ path: 'src/b.css' }] }), { allow: true });
  assert.equal(listPending(CHAT_AUTO).length, before);
});

test('auto: a write that names no readable file is refused unattended and asked on a conversation', async () => {
  const blind = { kind: 'edit', title: 'Apply changes', rawInput: {} };
  assert.deepEqual(await ask(TASK_AUTO, blind), { allow: false });
  const traced = dbApi.listEvents(TASK_AUTO).filter((e) => e.type === 'permission_mode_refused');
  assert.ok(traced.some((e) => (JSON.parse(e.payload) as { tool_name: string }).tool_name === 'Apply changes'));
  assert.equal(await cardOpens(CHAT_AUTO, blind), true);
});

test('auto: reads stay free, wherever they look', async () => {
  const read = { kind: 'read', title: 'Read ../../.ssh/config', locations: [{ path: join(homedir(), '.ssh', 'config') }] };
  assert.deepEqual(await ask(TASK_AUTO, read), { allow: true });
});

test('auto: agy\'s commands are read from their CommandLine or their title', async () => {
  const command = (line: string) => ({ kind: 'execute', title: line, rawInput: { CommandLine: line, WaitMsBeforeAsync: 5000 } });
  assert.deepEqual(await ask(TASK_AUTO, command('npm test && git commit -am wip')), { allow: true });
  assert.deepEqual(await ask(TASK_AUTO, command(`echo ok >> ${join(homedir(), '.recette-auto-agy.txt')}`)), { allow: false });
  assert.deepEqual(await ask(TASK_AUTO, { kind: 'execute', title: `touch ${join(NEIGHBOUR, 'x')}`, rawInput: {} }), { allow: false });
});

test('bypassPermissions: every request goes through', async () => {
  assert.deepEqual(await ask(TASK_BYPASS, agyEdit(join(NEIGHBOUR, 'auto-agy.txt'))), { allow: true });
  assert.deepEqual(await ask(TASK_BYPASS, { kind: 'edit', title: 'Apply changes', rawInput: {} }), { allow: true });
});

test('a path through a link that leads out of the project counts where it leads', () => {
  // `junction`: a folder link Windows makes with no privilege; other systems ignore the type.
  symlinkSync(NEIGHBOUR, join(MOTION, 'out'), 'junction');
  const target = join(MOTION, 'out', 'new', 'file.txt');
  assert.equal(realOrResolved(target), join(NEIGHBOUR, 'new', 'file.txt'));
  const { targets, unread } = callWriteTargets('File out/new/file.txt', {}, MOTION, { kind: 'edit', paths: ['out/new/file.txt'] });
  assert.deepEqual({ targets, unread }, { targets: [target], unread: false });
});
