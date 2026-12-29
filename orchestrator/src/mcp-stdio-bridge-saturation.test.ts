import './test-home.js';
/**
 * The early warning of the stdio bridges: given once when the running bridges
 * reach 75 % of the daemon's cap, before a mission loses a server, and again
 * only after the load fell back.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { dbApi } from './db.js';
import { mcpStdioBridgeLaunch, upsertMcp } from './mcp.js';
import { StdioBridgeManager, type StdioBridgeSpec } from './mcp-stdio-bridge.js';
import { startStdioBridge, stdioBridges } from './mcp-stdio-bridges.js';
import { resolveMasterKey } from './secrets/key.js';
import { invalidateSettingsCache } from './settings.js';

resolveMasterKey({ keyring: null });

const SECRET = 'saturation-secret-value-0123456789';
// A server that only waits: the warning counts processes, it never talks to them.
const IDLE = ['-e', 'process.stdin.resume()'];

const managers: StdioBridgeManager[] = [];
after(() => {
  for (const manager of managers) manager.stopAll();
  stdioBridges.stopAll();
});

function setup(initialCap: number) {
  const state = { cap: initialCap, warnings: [] as Array<[number, number]> };
  const manager = new StdioBridgeManager({
    spawn: (spec) => spawn(spec.command, spec.args, { stdio: ['pipe', 'pipe', 'pipe'] }),
    stop: (child) => child.kill('SIGTERM'),
    maxBridges: () => state.cap,
    onNearCap: (running, cap) => state.warnings.push([running, cap]),
  });
  managers.push(manager);
  const spec = (command = process.execPath) => (): StdioBridgeSpec => ({ command, args: IDLE, env: {}, cwd: null });
  /** One bridge for each numbered mission. */
  const start = async (...missions: number[]) => {
    for (const n of missions) assert.ok('bridge' in await manager.ensure(`m-${n}`, 's', 'fp', spec()));
  };
  const stop = (...missions: number[]) => { for (const n of missions) manager.stopMission(`m-${n}`); };
  return { state, manager, spec, start, stop };
}

test('under 75 % of the cap: no warning', async () => {
  const { state, start } = setup(8);
  await start(1, 2, 3, 4, 5);
  assert.deepEqual(state.warnings, []);
});

test('at 75 %: one warning with the count and the cap, none for the bridges that follow', async () => {
  const { state, manager, spec, start } = setup(8);
  await start(1, 2, 3, 4, 5, 6);
  assert.deepEqual(state.warnings, [[6, 8]]);
  await start(6, 7, 8);
  assert.ok('reason' in await manager.ensure('m-9', 's', 'fp', spec()), 'past the cap: refused as before');
  assert.deepEqual(state.warnings, [[6, 8]]);
});

test('missions started together warn once', async () => {
  const { state, start } = setup(8);
  await Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => start(n)));
  assert.equal(state.warnings.length, 1);
});

test('a load that moves around the threshold does not warn again; one that fell back does', async () => {
  const { state, start, stop } = setup(8);
  await start(1, 2, 3, 4, 5, 6);
  stop(6);
  await start(6);
  assert.equal(state.warnings.length, 1, '5 of 8 is not a fall: no warning at each launch');
  stop(3, 4, 5, 6);
  await start(3, 4, 5);
  assert.equal(state.warnings.length, 1, 'back up, still under the threshold');
  await start(6);
  assert.deepEqual(state.warnings, [[6, 8], [6, 8]]);
});

test('a raised cap counts as a fall, and the next warning names it', async () => {
  const { state, start } = setup(4);
  await start(1, 2, 3);
  state.cap = 8;
  await start(4, 5);
  assert.deepEqual(state.warnings, [[3, 4]]);
  await start(6);
  assert.deepEqual(state.warnings, [[3, 4], [6, 8]]);
});

test('a server that does not start does not trigger the warning', async () => {
  const { state, manager, spec, start } = setup(4);
  await start(1, 2);
  assert.ok('reason' in await manager.ensure('m-3', 's', 'fp', spec('timon-no-such-binary')));
  assert.deepEqual(state.warnings, []);
});

test('the daemon posts one report: count, limit, setting, never a variable', async () => {
  const saved = process.env.TIMON_MCP_BRIDGE_MAX;
  process.env.TIMON_MCP_BRIDGE_MAX = '4';
  invalidateSettingsCache();
  const lines: string[] = [];
  const warn = console.warn;
  console.warn = (...args: unknown[]) => { lines.push(args.map(String).join(' ')); };
  try {
    upsertMcp({ id: 'idle-stdio', transport: { type: 'stdio', command: process.execPath, args: IDLE, env: { BRIDGE_SECRET: SECRET } } });
    const target = mcpStdioBridgeLaunch('idle-stdio')!.target;
    const cards = () => dbApi.listNotifications({ limit: 50 }).filter((n) => n.title === 'Bridged MCP servers are close to their limit');
    const launch = async (id: string) => {
      dbApi.createMission(id, 'alice', 'saturation');
      assert.equal(await startStdioBridge(id, 'alice', { id: 'idle-stdio', target }, process.cwd()), true);
    };
    await launch('m-sat-1');
    await launch('m-sat-2');
    assert.equal(cards().length, 0);
    await launch('m-sat-3');
    await launch('m-sat-4');
    const [card, ...others] = cards();
    assert.ok(card);
    assert.equal(others.length, 0);
    assert.equal(card.type, 'report');
    assert.equal(Boolean(card.urgent), false);
    assert.match(card.body ?? '', /runs 3 bridged MCP servers out of 4\..*TIMON_MCP_BRIDGE_MAX/);
    const logged = lines.filter((line) => line.includes('near their limit'));
    assert.equal(logged.length, 1);
    assert.match(logged[0]!, /3 of 4 running.*TIMON_MCP_BRIDGE_MAX/);
    assert.equal(JSON.stringify([card, lines]).includes(SECRET), false);
  } finally {
    console.warn = warn;
    if (saved === undefined) delete process.env.TIMON_MCP_BRIDGE_MAX; else process.env.TIMON_MCP_BRIDGE_MAX = saved;
    invalidateSettingsCache();
  }
});
