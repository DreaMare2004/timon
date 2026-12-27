/**
 * Two test providers whose processes are played by the test: `emit` writes a
 * line of their output, `exitWith` ends them. One keeps its process between
 * turns (LIVE), the other starts one per turn (ONE_SHOT).
 *
 * Import `src/test-home.js` first: this file loads the database.
 */
import { after } from 'node:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { tmpdir } from 'node:os';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import type { Dialect, NormalizedEvent } from '../../src/backends/types.js';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { getHost } = await import('../../src/host/index.js');
await import('./claude-provider.js');
const { witnessCli } = await import('./witness-cli.js');
const WITNESS_CLI = witnessCli(tmpdir());

const { MISSION_MARK } = await import('../../src/host/mission-leftovers.js');
const { isRunning, oneShotStillExiting, setProcessTableReaderForTest } = await import('../../src/agent.js');
setProcessTableReaderForTest(async () => []);
const { dbApi } = await import('../../src/db.js');
const { registerDialect, registerProfile } = await import('../../src/backends/registry.js');

export const ONE_SHOT = 'oneshot-wake';
export const LIVE = 'persistent-wake';

export const launches: { message: string; resume: string | null; systemPrompt: string }[] = [];
const dialect: Dialect = {
  defaultCmd: WITNESS_CLI, persistentProcess: false, finishMissionOnExit: false,
  sessionResumable: true, sessionStore: 'per-mission', permissionModel: 'none', rateLimitReporting: 'none', hostedConnectors: false,
  async buildSpawn(opts) {
    launches.push({ message: opts.message, resume: opts.resumeSession, systemPrompt: opts.systemPrompt });
    return { cmd: WITNESS_CLI, args: [], cwd: opts.cfg.cwd, initialStdin: null };
  },
  writeUserInput() {},
  parseLine(line) { return [JSON.parse(line) as NormalizedEvent]; },
  extractSessionId(event) { return (event.payload as { session_id?: string }).session_id ?? null; },
};
const removals = [LIVE, ONE_SHOT].flatMap((id) => [
  registerDialect(`${id}-test`, id, { ...dialect, persistentProcess: id === LIVE }),
  registerProfile(`${id}-test`, {
    id, dialect: id, label: id, vendor: 'Test', custom: true,
    defaultModel: 'witness', models: [{ slug: 'witness', label: 'Witness' }],
  }),
]);
after(() => { for (const remove of removals) remove(); });

/** One fake child per turn: a one-shot backend spawns a new one every time. */
const children = new Map<string, ChildProcessWithoutNullStreams>();
const host = getHost();
const realSpawn = host.spawn;
host.spawn = ((_cmd, _args, options) => {
  const child = new EventEmitter() as ChildProcessWithoutNullStreams;
  child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
  child.pid = 4244;
  child.kill = () => { child.emit('exit', 0); child.emit('close', 0); return true; };
  children.set(String(options?.env?.TIMON_MISSION_ID), child);
  // Nothing real was started: no process of the machine to look for at each exit.
  delete options?.env?.[MISSION_MARK];
  return child;
}) as typeof host.spawn;
after(() => {
  for (const child of children.values()) child.kill();
  host.spawn = realSpawn;
});

export const emit = (missionId: string, event: object): void => {
  children.get(missionId)!.stdout.emit('data', Buffer.from(JSON.stringify(event) + '\n'));
};
export const exitWith = (missionId: string, code: number): void => {
  const child = children.get(missionId)!;
  child.emit('exit', code);
  child.emit('close', code);
};
export const exitClean = (missionId: string): void => exitWith(missionId, 0);
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export async function until(check: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 8000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await sleep(20);
  }
}
export const deliveredInto = (missionId: string, needle: string): boolean =>
  dbApi.listEvents(missionId).filter((e) => e.type === 'user').some((e) => e.payload.includes(needle));

/** The agent writes `text` and ends its turn. A one-shot process then exits. */
export async function finishTurn(id: string, text: string): Promise<void> {
  emit(id, { type: 'assistant', payload: { message: { role: 'assistant', content: [{ type: 'text', text }] } } });
  emit(id, { type: 'result', payload: { subtype: 'success', result: text } });
  await until(() => dbApi.missionTurnEnded(id), 'the result');
  if (!oneShotStillExiting(id)) return;
  exitClean(id);
  await until(() => !isRunning(id), 'the one-shot exit');
}
