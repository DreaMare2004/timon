/** `ctx.contracts` (API 39) on the real host: who may define, implement, list and call, and what each side sees. */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { test, afterEach } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setImmediate as nextTick } from 'node:timers/promises';
import { Context } from '@deepseek-ai/cordis';
import { z } from 'zod';
import { createPluginContext, daemonHost, PluginPermissionError, type PluginContext, type PluginSpec } from './context.js';
import { readManifest, type PluginPermission } from './manifest.js';
import { integrationRegistries, integrationRequestIdentity } from './integration-host.js';
import { currentPluginOwnerUserId, currentPluginUser, inPluginRequest, runPluginRequest } from './als.js';
import { PluginContractError, PluginIntegrationError } from './integration-primitives.js';
import { dbApi } from '../db.js';
import type { PluginContractCallContext, PluginContractErrorCode, PluginContractHandler, PluginJsonValue } from './integration-types.js';

const OWNER = 'acme-notes';
const PDF = 'acme-pdf';
const HTML = 'acme-html';
const CONTRACT = `${OWNER}:exporter@1`;

const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

const SIGNED: Partial<PluginSpec> = { publisher: { pkg: 'acme', trust: 'signed' } };

async function load(id: string, permissions: PluginPermission[], names?: string[], origin: Partial<PluginSpec> = SIGNED) {
  const root = new Context();
  let ctx!: Context;
  const fiber = await root.plugin({ name: id, apply(inner: Context) { ctx = inner; } });
  let disposed = false;
  const dispose = async () => { if (disposed) return; disposed = true; await fiber.dispose(); };
  cleanup.push(dispose);
  const result = readManifest({ timon: { id, apiVersion: 39, label: `Label of ${id}`, permissions, ...(names ? { implements: names } : {}) } });
  assert.ok(result.ok, result.ok ? '' : result.message);
  return { plugin: createPluginContext(ctx, { manifest: result.manifest, version: '1.0.0', ...origin }, daemonHost(root)), dispose };
}

const definition = {
  name: 'exporter', version: 1, operations: ['describe', 'export'],
  requestSchema: z.object({ text: z.string() }), replySchema: z.object({ out: z.string() }),
};
async function owner(extra: Partial<Parameters<PluginContext['contracts']['define']>[0]> = {}, permissions: PluginPermission[] = ['contracts:define', 'contracts:call:users']) {
  const loaded = await load(OWNER, permissions);
  const withdraw = loaded.plugin.contracts.define({ ...definition, ...extra });
  return { ...loaded, withdraw };
}
async function implementer(id: string, handler: PluginContractHandler) {
  const loaded = await load(id, ['contracts:implement'], [CONTRACT]);
  const stop = loaded.plugin.contracts.implement(CONTRACT, handler);
  return { ...loaded, stop };
}
const echo = (prefix: string): PluginContractHandler => (_context, request) => ({ out: `${prefix}:${(request as { text: string }).text}` });

function account(plugins: string[], extra: { isSuperadmin?: boolean } = {}) {
  const id = randomUUID();
  createTestAccount(dbApi, { id, email: `${id}@example.test`, name: id, passwordHash: 'unused', ...extra });
  grantTestPermissions(dbApi, id, plugins.map((plugin) => `plugin:${plugin}`));
  return id;
}
/** Runs `fn` as a request of `user` to `pluginId`. */
const as = <T>(user: string, fn: () => T, pluginId = OWNER): T => runPluginRequest(integrationRequestIdentity(pluginId, user), fn);

const code = (expected: PluginContractErrorCode) => (error: unknown) => {
  assert.ok(error instanceof PluginContractError, String(error));
  assert.equal(error.code, expected, error.message);
  return true;
};

/** What the daemon logs while `fn` runs, one string per line. */
async function logged(fn: () => Promise<void>): Promise<string[]> {
  const lines: string[] = [];
  const { warn, error } = console;
  console.warn = console.error = (...args: unknown[]) => { lines.push(args.map(String).join(' ')); };
  try { await fn(); } finally { console.warn = warn; console.error = error; }
  return lines;
}

/** A handler that waits, and tells when it started and why it was stopped. */
function waiting() {
  const signals: AbortSignal[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const handler: PluginContractHandler = async (context) => { signals.push(context.signal); await gate; return { out: 'late' }; };
  const started = async (count = 1) => { while (signals.length < count) await nextTick(); };
  return { signals, handler, release, started };
}

test('the owner lists and calls an implementer, which acts for the account of the request', async () => {
  const { plugin } = await owner();
  const seen: { context: PluginContractCallContext; request: PluginJsonValue; account: string | null; user?: string; superadmin?: boolean }[] = [];
  await implementer(PDF, (context, request) => {
    const user = currentPluginUser();
    seen.push({ context, request, account: currentPluginOwnerUserId(PDF), user: user?.id, superadmin: user?.is_superadmin });
    return { out: 'done' };
  });
  const admin = account([], { isSuperadmin: true });
  assert.deepEqual(await as(admin, () => plugin.contracts.implementers(CONTRACT)), [{ pluginId: PDF, label: `Label of ${PDF}`, ready: true }]);
  assert.deepEqual(await as(admin, () => plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'hi' })), { out: 'done' });
  assert.equal(seen.length, 1);
  const [call] = seen as [typeof seen[number]];
  assert.deepEqual({ ...call.context, signal: null }, { contract: CONTRACT, callerPluginId: OWNER, operation: 'export', identity: { ownerUserId: admin }, signal: null });
  assert.deepEqual(call.request, { text: 'hi' });
  assert.equal(call.account, admin);
  assert.equal(call.user, admin);
  assert.equal(call.superadmin, false, 'the rights of an administrator do not travel');
});

test('a background job calls for an account it names, with contracts:call:users', async () => {
  const { plugin, dispose } = await owner();
  await implementer(PDF, echo('pdf'));
  const alice = account([OWNER, PDF]);
  assert.deepEqual(await plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'job' }, { ownerUserId: alice }), { out: 'pdf:job' });
  assert.equal((await plugin.contracts.implementers(CONTRACT, { ownerUserId: alice })).length, 1);
  await dispose();

  const bare = await owner({}, ['contracts:define']);
  await assert.rejects(bare.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'job' }, { ownerUserId: alice }), code('forbidden'));
  await assert.rejects(bare.plugin.contracts.implementers(CONTRACT, { ownerUserId: alice }), code('forbidden'));
  // A request needs no such permission to act for its own account.
  assert.deepEqual(await as(alice, () => bare.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'own' }, { ownerUserId: alice })), { out: 'pdf:own' });
});

test('an anonymous request, a job without an account and a request naming someone else are refused', async () => {
  const { plugin } = await owner();
  let calls = 0;
  await implementer(PDF, () => { calls++; return { out: '' }; });
  const alice = account([OWNER, PDF]);
  const bob = account([OWNER, PDF]);
  const call = (options?: { ownerUserId?: string }) => plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, options);
  const anonymous = { viewer: null, user: undefined, ownerUserId: null };
  await assert.rejects(runPluginRequest(anonymous, () => call()), code('forbidden'));
  await assert.rejects(runPluginRequest(anonymous, () => call({ ownerUserId: alice })), code('forbidden'));
  await assert.rejects(runPluginRequest(anonymous, () => plugin.contracts.implementers(CONTRACT)), code('forbidden'));
  await assert.rejects(call(), code('forbidden'));
  await assert.rejects(plugin.contracts.implementers(CONTRACT), code('forbidden'));
  // A callback acting as the plugin itself is a job, and a plugin identity is no account.
  await assert.rejects(as(`plugin:${OWNER}`, () => call()), code('forbidden'));
  for (const ownerUserId of [`plugin:${OWNER}`, `plugin:${PDF}`, 'nobody']) await assert.rejects(call({ ownerUserId }), code('forbidden'));
  await assert.rejects(call({ ownerUserId: '' }), code('invalid'));
  await assert.rejects(as(alice, () => call({ ownerUserId: bob })), code('forbidden'));
  assert.equal(calls, 0);
});

test('the account must be active and allowed to use both plugins at the time of the call', async () => {
  const { plugin } = await owner();
  await implementer(PDF, echo('pdf'));
  const call = (ownerUserId: string) => plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId });
  const ownerOnly = account([OWNER]);
  await assert.rejects(call(ownerOnly), code('forbidden'));
  assert.deepEqual(await plugin.contracts.implementers(CONTRACT, { ownerUserId: ownerOnly }), [], 'a plugin the account may not use is not shown');
  await assert.rejects(call(account([PDF])), code('forbidden'));
  const alice = account([OWNER, PDF]);
  await call(alice);
  grantTestPermissions(dbApi, alice, [`plugin:${OWNER}`]);
  await assert.rejects(call(alice), code('forbidden'));
  grantTestPermissions(dbApi, alice, [`plugin:${OWNER}`, `plugin:${PDF}`]);
  await call(alice);
  dbApi.setUserStatus(alice, 'disabled');
  await assert.rejects(call(alice), code('forbidden'));
});

test('only the owner of a contract lists and calls its implementers', async () => {
  await owner();
  await implementer(PDF, echo('pdf'));
  const third = await load('third-plugin', ['contracts:define', 'contracts:call:users', 'contracts:implement'], [CONTRACT]);
  const alice = account([OWNER, PDF, 'third-plugin']);
  const { contracts } = third.plugin;
  await assert.rejects(as(alice, () => contracts.call(CONTRACT, PDF, 'export', { text: 'x' }), 'third-plugin'), code('forbidden'));
  await assert.rejects(contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), code('forbidden'));
  await assert.rejects(contracts.implementers(CONTRACT, { ownerUserId: alice }), code('forbidden'));
  assert.throws(() => contracts.onImplementersChange(CONTRACT, () => {}), code('forbidden'));
  // The same answer for a contract nobody defines.
  await assert.rejects(contracts.call('nobody-here:thing@1', PDF, 'export', null, { ownerUserId: alice }), code('forbidden'));
  const bare = await load('bare-plugin', []);
  await assert.rejects(bare.plugin.contracts.call(CONTRACT, PDF, 'export', null), PluginPermissionError);
  assert.throws(() => bare.plugin.contracts.define(definition), PluginPermissionError);
  assert.throws(() => bare.plugin.contracts.implement(CONTRACT, echo('x')), PluginPermissionError);
});

test('implementing takes a signed plugin, or developer mode, and a contract its manifest lists', async () => {
  const permissions: PluginPermission[] = ['contracts:implement'];
  for (const origin of [{}, { publisher: { pkg: 'acme', trust: 'unsigned' } }] as Partial<PluginSpec>[]) {
    const unsigned = await load(PDF, permissions, [CONTRACT], origin);
    assert.throws(() => unsigned.plugin.contracts.implement(CONTRACT, echo('x')), code('forbidden'));
    await unsigned.dispose();
  }
  assert.equal(integrationRegistries.implementations.list().length, 0);
  for (const origin of [{ publisher: { pkg: 'acme', trust: 'unsigned' }, developer: true }, { builtin: true }, SIGNED] as Partial<PluginSpec>[]) {
    const vouched = await load(PDF, permissions, [CONTRACT], origin);
    vouched.plugin.contracts.implement(CONTRACT, echo('x'));
    await vouched.dispose();
  }
  const { plugin } = await load(PDF, permissions, [CONTRACT]);
  for (const name of [`${OWNER}:exporter@2`, 'nobody-here:thing@1', 'exporter']) assert.throws(() => plugin.contracts.implement(name, echo('x')), code('forbidden'));
  assert.throws(() => plugin.contracts.implement(CONTRACT, 'nope' as never), PluginIntegrationError);
  plugin.contracts.implement(CONTRACT, echo('x'));
  assert.throws(() => plugin.contracts.implement(CONTRACT, echo('y')), (error: unknown) => error instanceof PluginIntegrationError && error.code === 'conflict');
});

test('a contract always carries the prefix of the plugin that defines it, and its definition is checked', async () => {
  const { plugin } = await load('third-plugin', ['contracts:define']);
  for (const name of [CONTRACT, `${OWNER}:exporter`, '../exporter', '']) assert.throws(() => plugin.contracts.define({ ...definition, name }), PluginIntegrationError);
  for (const bad of [
    { operations: [] }, { operations: ['a', 'a'] }, { operations: ['Bad op'] }, { operations: Array.from({ length: 65 }, (_, i) => `op-${i}`) }, { operations: 'export' },
    { concurrency: 0 }, { concurrency: 17 }, { concurrency: 1.5 }, { timeoutMs: 0 }, { timeoutMs: 300_001 }, { requestSchema: {} }, { replySchema: undefined },
  ]) assert.throws(() => plugin.contracts.define({ ...definition, ...bad } as never), PluginIntegrationError, JSON.stringify(bad));
  assert.equal(integrationRegistries.contracts.list().length, 0);
  plugin.contracts.define({ ...definition, operations: Array.from({ length: 64 }, (_, i) => `op-${i}`), concurrency: 16, timeoutMs: 300_000 });
  assert.deepEqual(integrationRegistries.contracts.list().map((entry) => entry.id), ['third-plugin:exporter@1']);
});

test('a manifest older than API 39 cannot use contracts', () => {
  for (const manifest of [{ permissions: ['contracts:define'] }, { permissions: ['contracts:implement'], implements: [CONTRACT] }]) {
    const old = readManifest({ timon: { id: PDF, apiVersion: 38, ...manifest } });
    assert.ok(!old.ok);
    assert.match(old.message, /needs `apiVersion: 39` or later/);
  }
});

test('requests and replies are validated on both sides, schema and size', async () => {
  const { plugin } = await owner();
  let reply: unknown = { out: 'ok' };
  const requests: PluginJsonValue[] = [];
  await implementer(PDF, (_context, request) => { requests.push(request); return reply as PluginJsonValue; });
  const alice = account([OWNER, PDF]);
  const call = (request: unknown, operation = 'export', options = {}) =>
    plugin.contracts.call(CONTRACT, PDF, operation, request as PluginJsonValue, { ownerUserId: alice, ...options });
  const huge = 'x'.repeat(256 * 1024);
  let deep: PluginJsonValue = 'leaf';
  for (let i = 0; i < 40; i++) deep = [deep];
  for (const request of [{ text: 1 }, null, { text: huge }, { text: 'x', deep }, { text: 'x', at: new Date() }]) await assert.rejects(call(request), code('invalid'));
  await assert.rejects(call({ text: 'x' }, 'delete'), code('invalid'));
  await assert.rejects(call({ text: 'x' }, 'export', { timeoutMs: 300_001 }), code('invalid'));
  await assert.rejects(call({ text: 'x' }, 'export', { signal: {} }), code('invalid'));
  assert.equal(requests.length, 0, 'the implementer never sees a refused request');
  // The schema's output is what travels, not what the caller passed.
  assert.deepEqual(await call({ text: 'x', extra: true }), { out: 'ok' });
  assert.deepEqual(requests, [{ text: 'x' }]);
  await logged(async () => {
    for (reply of [{ out: 1 }, undefined, { out: huge }, { out: 'x', deep }, { out: () => 'x' }]) await assert.rejects(call({ text: 'x' }), code('failed'));
  });
});

test('a timeout aborts the handler, and a call can only shorten the timeout of the contract', async () => {
  const { plugin } = await owner({ timeoutMs: 40 });
  const slow = waiting();
  await implementer(PDF, slow.handler);
  const alice = account([OWNER, PDF]);
  for (const timeoutMs of [undefined, 10, 60_000]) {
    await assert.rejects(plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice, timeoutMs }), code('timeout'));
  }
  assert.equal(slow.signals.length, 3);
  assert.ok(slow.signals.every((signal) => signal.aborted));
  slow.release();
});

test('the caller aborts a call with its own signal, whose reason stays with it', async () => {
  const { plugin } = await owner();
  const slow = waiting();
  await implementer(PDF, slow.handler);
  const alice = account([OWNER, PDF]);
  const controller = new AbortController();
  const pending = plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice, signal: controller.signal });
  await slow.started();
  const reason = new Error('private reason of the owner');
  controller.abort(reason);
  await assert.rejects(pending, (error) => error === reason);
  assert.ok(slow.signals[0]!.aborted);
  assert.notEqual(slow.signals[0]!.reason, reason);
  assert.doesNotMatch(String(slow.signals[0]!.reason), /private reason/);
  await assert.rejects(plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice, signal: controller.signal }), (error) => error === reason);
  assert.equal(slow.signals.length, 1, 'an aborted signal starts nothing');
  slow.release();
});

test('beyond its concurrency an implementer is busy at once, and the others are not', async () => {
  const { plugin } = await owner({ concurrency: 2 });
  const slow = waiting();
  await implementer(PDF, slow.handler);
  await implementer(HTML, echo('html'));
  const alice = account([OWNER, PDF, HTML]);
  const call = (id: string) => plugin.contracts.call(CONTRACT, id, 'export', { text: 'x' }, { ownerUserId: alice });
  const pending = [call(PDF), call(PDF)];
  await assert.rejects(call(PDF), code('busy'));
  await slow.started(2);
  const ready = async () => Object.fromEntries((await plugin.contracts.implementers(CONTRACT, { ownerUserId: alice })).map((entry) => [entry.pluginId, entry.ready]));
  assert.deepEqual(await ready(), { [PDF]: false, [HTML]: true });
  assert.deepEqual(await call(HTML), { out: 'html:x' });
  slow.release();
  assert.deepEqual(await Promise.all(pending), [{ out: 'late' }, { out: 'late' }]);
  assert.deepEqual(await call(PDF), { out: 'late' });
  assert.deepEqual(await ready(), { [PDF]: true, [HTML]: true });
});

test('four calls run at once by default', async () => {
  const { plugin } = await owner();
  const slow = waiting();
  await implementer(PDF, slow.handler);
  const alice = account([OWNER, PDF]);
  const call = () => plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice });
  const pending = [call(), call(), call(), call()];
  await assert.rejects(call(), code('busy'));
  slow.release();
  await Promise.all(pending);
});

test('unloading either plugin aborts the calls in flight with unloaded', async () => {
  const alice = account([OWNER, PDF]);
  for (const leaving of ['implementer', 'owner'] as const) {
    const calling = await owner();
    const slow = waiting();
    const serving = await implementer(PDF, slow.handler);
    const pending = calling.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice });
    const refused = assert.rejects(pending, code('unloaded'), leaving);
    await slow.started();
    await (leaving === 'owner' ? calling : serving).dispose();
    await refused;
    assert.ok(slow.signals[0]!.aborted, leaving);
    if (leaving === 'implementer') {
      assert.deepEqual(await calling.plugin.contracts.implementers(CONTRACT, { ownerUserId: alice }), []);
      await assert.rejects(calling.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), code('not_found'));
    } else {
      await assert.rejects(calling.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), /unloaded/);
      // The implementer stays registered, and serves the owner's next load.
      const again = await owner();
      assert.equal((await again.plugin.contracts.implementers(CONTRACT, { ownerUserId: alice })).length, 1);
    }
    slow.release();
    for (const stop of cleanup.splice(0).reverse()) await stop();
  }
});

test('a withdrawn contract cannot be called', async () => {
  const { plugin, withdraw } = await owner();
  await implementer(PDF, echo('pdf'));
  const alice = account([OWNER, PDF]);
  withdraw();
  await assert.rejects(plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), code('not_found'));
  await assert.rejects(plugin.contracts.implementers(CONTRACT, { ownerUserId: alice }), code('not_found'));
});

test('a disposer kept across a reload does not remove the new registration', async () => {
  const { plugin, withdraw, dispose } = await owner();
  const first = await implementer(PDF, echo('old'));
  const alice = account([OWNER, PDF]);
  await first.dispose();
  await implementer(PDF, echo('new'));
  first.stop();
  assert.deepEqual(await plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), { out: 'new:x' });
  await dispose();
  const again = await owner();
  withdraw();
  assert.deepEqual(await again.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), { out: 'new:x' });
});

test('what the implementer throws never reaches the caller, not even a code it copies', async () => {
  const { plugin } = await owner();
  let thrown: unknown;
  await implementer(PDF, () => { throw thrown; });
  const alice = account([OWNER, PDF]);
  const secret = 'token sk-private-value';
  const hostile = { toString() { throw new Error(secret); } };
  const lines = await logged(async () => {
    for (thrown of [new Error(secret), secret, new PluginContractError('busy', secret), new PluginIntegrationError('timeout', secret), hostile, null]) {
      await assert.rejects(plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'payload-text' }, { ownerUserId: alice }), (error: unknown) => {
        code('failed')(error);
        assert.doesNotMatch(`${(error as Error).message} ${(error as Error).stack}`, /sk-private-value/);
        assert.equal((error as Error).cause, undefined);
        return true;
      });
    }
  });
  assert.equal(lines.length, 6);
  assert.ok(lines.every((line) => line.includes(`[plugin:${PDF}]`) && !line.includes('payload-text')), lines.join('\n'));
});

test('a refused call leaves one line without its payload', async () => {
  const { plugin } = await owner();
  const alice = account([OWNER, PDF]);
  const lines = await logged(async () => {
    await assert.rejects(plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'payload-text' }, { ownerUserId: alice }), code('not_found'));
    await assert.rejects(plugin.contracts.call('forged\nline', 'also\nforged', 'export', { text: 'payload-text' }, { ownerUserId: alice }), code('invalid'));
  });
  assert.deepEqual(lines, [
    `[plugins] contract call refused: code=not_found contract=${CONTRACT} caller=${OWNER} implementer=${PDF}`,
    `[plugins] contract call refused: code=invalid contract=invalid caller=${OWNER} implementer=invalid`,
  ]);
});

test('a call reaches the implementer named and no other, even when that one fails or is gone', async () => {
  const { plugin } = await owner();
  const calls: string[] = [];
  let broken = false;
  const counting = (id: string): PluginContractHandler => () => { calls.push(id); if (broken) throw new Error('down'); return { out: id }; };
  await implementer(PDF, counting(PDF));
  const html = await implementer(HTML, counting(HTML));
  await implementer('acme-text', counting('acme-text'));
  const alice = account([OWNER, PDF, HTML, 'acme-text']);
  const call = () => plugin.contracts.call(CONTRACT, HTML, 'export', { text: 'x' }, { ownerUserId: alice });
  assert.deepEqual(await call(), { out: HTML });
  assert.deepEqual(calls, [HTML]);
  broken = true;
  await logged(async () => { await assert.rejects(call(), code('failed')); });
  assert.deepEqual(calls, [HTML, HTML]);
  await html.dispose();
  await assert.rejects(call(), code('not_found'));
  assert.deepEqual(calls, [HTML, HTML]);
});

test('two owners may name their contracts alike', async () => {
  const other = 'other-notes:exporter@1';
  const first = await owner();
  const second = await load('other-notes', ['contracts:define', 'contracts:call:users']);
  second.plugin.contracts.define(definition);
  const both = await load(PDF, ['contracts:implement'], [CONTRACT, other]);
  both.plugin.contracts.implement(CONTRACT, echo('first'));
  both.plugin.contracts.implement(other, echo('second'));
  const alice = account([OWNER, 'other-notes', PDF]);
  assert.deepEqual(await first.plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), { out: 'first:x' });
  assert.deepEqual(await second.plugin.contracts.call(other, PDF, 'export', { text: 'x' }, { ownerUserId: alice }), { out: 'second:x' });
});

test('the owner hears of an implementer that comes, goes or reloads, outside any request', async () => {
  const { plugin, dispose } = await owner();
  const alice = account([OWNER, PDF]);
  const heard: boolean[] = [];
  const stop = plugin.contracts.onImplementersChange(CONTRACT, () => { heard.push(inPluginRequest()); });
  const lines = await logged(async () => {
    plugin.contracts.onImplementersChange(CONTRACT, async () => { throw new Error('listener broke'); });
    const pdf = await load(PDF, ['contracts:implement'], [CONTRACT, 'other-notes:exporter@1']);
    const leave = as(alice, () => pdf.plugin.contracts.implement(CONTRACT, echo('a')), PDF);
    await nextTick();
    assert.deepEqual(heard, [false]);
    // Another contract of the same plugin is no change of this one.
    pdf.plugin.contracts.implement('other-notes:exporter@1', echo('b'));
    await nextTick();
    assert.equal(heard.length, 1);
    leave();
    pdf.plugin.contracts.implement(CONTRACT, echo('c'));
    await nextTick();
    assert.equal(heard.length, 2);
    await pdf.dispose();
    await nextTick();
    assert.equal(heard.length, 3);
  });
  assert.equal(lines.length, 3);
  assert.match(lines[0]!, /implementers listener failed .* listener broke/);
  stop();
  const html = await implementer(HTML, echo('d'));
  await nextTick();
  assert.equal(heard.length, 3);
  // The listeners go with the owner.
  plugin.contracts.onImplementersChange(CONTRACT, () => { heard.push(true); });
  await dispose();
  await html.dispose();
  await nextTick();
  assert.equal(heard.length, 3);
});

test('business event listeners and triggers never see a contract call', async () => {
  const { plugin } = await owner();
  await implementer(PDF, echo('pdf'));
  const alice = account([OWNER, PDF]);
  const events: string[] = [];
  // `type: null` is how the native triggers hear every business event.
  cleanup.push(integrationRegistries.listeners.subscribe({ pluginId: 'triggers', type: null, async deliver(event) { events.push(event.type); } }));
  const { dispatch } = integrationRegistries.listeners;
  let dispatched = 0;
  integrationRegistries.listeners.dispatch = (...args) => { dispatched++; dispatch.apply(integrationRegistries.listeners, args); };
  cleanup.push(() => { integrationRegistries.listeners.dispatch = dispatch; });
  await plugin.contracts.call(CONTRACT, PDF, 'export', { text: 'x' }, { ownerUserId: alice });
  await integrationRegistries.listeners.idle();
  assert.deepEqual(events, []);
  assert.equal(dispatched, 0);
  assert.equal(integrationRegistries.events.list().length, 0);
  assert.equal(integrationRegistries.triggers.list().length, 0);
});
