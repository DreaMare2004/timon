/**
 * The agent's tools for lent Chrome tabs (bin/mcp-tools-chrome.mjs): each relays to the daemon route and
 * turns a refusal into advice; the lease outlives the end of a turn; only a Chrome turn is told about tabs.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadMcpCatalog } from '../remote-mcp/catalog.js';
import { CHROME_TURN_GUIDANCE, composeExtensionInput, withChromeTurnGuidance } from './page-context.js';
import { announce, endTokenLeases, listLent, onConversationEvent, resetLeases, PRESENCE_TTL_MS } from './tab-lease.js';

const ENV = { missionId: 'm1' };
type Call = { method: string; path: string; body?: unknown };

async function run(name: string, args: Record<string, unknown>, reply: (c: Call) => unknown, env: { missionId?: string } = ENV) {
  const { runTool } = await loadMcpCatalog();
  const calls: Call[] = [];
  const call = async (method: string, path: string, body?: unknown) => {
    const c = { method, path, body };
    calls.push(c);
    const r = reply(c);
    if (r instanceof Error) throw r;
    return r;
  };
  return { calls, result: runTool(name, args, { call, env, hostFiles: false }) };
}

test('chrome_tabs lists the lent tabs through GET /api/chrome-tabs', async () => {
  const { calls, result } = await run('chrome_tabs', {}, () => ({ tabs: [{ id: 'chrome:abcd1234:5', url: 'https://a.test/', title: 'A' }] }));
  assert.deepEqual(await result, { tabs: [{ id: 'chrome:abcd1234:5', url: 'https://a.test/', title: 'A' }] });
  assert.deepEqual(calls, [{ method: 'GET', path: '/api/chrome-tabs', body: undefined }]);
});

test('chrome_tab_act sends the action and its arguments, and returns the extension data', async () => {
  const { calls, result } = await run('chrome_tab_act', { tab: 'chrome:abcd1234:5', action: 'type', ref: 'e3', text: 'hi', submit: true }, () => ({ ok: true, data: { typed: 2 } }));
  assert.deepEqual(await result, { typed: 2 });
  assert.deepEqual(calls[0], { method: 'POST', path: '/api/chrome-tabs/act', body: { tab: 'chrome:abcd1234:5', action: 'type', args: { ref: 'e3', text: 'hi', submit: true } } });
});

test('a turn that is not a Chrome turn is refused with advice', async () => {
  const refusal = new Error('GET /api/chrome-tabs → 403 forbidden [chrome_turn_required] — No tab is lent for this turn.');
  const { result } = await run('chrome_tabs', {}, () => refusal);
  await assert.rejects(result, /^Error: No tab is lent for this turn\.$/);
  const adaptive = new Error('GET /api/chrome-tabs → 403 forbidden [chrome_turn_required] — No tab is lent. Chrome is available: use mcp__chrome__navigate.');
  const second = await run('chrome_tabs', {}, () => adaptive);
  await assert.rejects(second.result, (e: Error) => /use mcp__chrome__navigate/.test(e.message) && !/Do not retry/.test(e.message));
});

test('a revoked or closed tab, a refused approval and an expired deadline each say what to do next', async () => {
  const revoked = new Error('POST /api/chrome-tabs/act → 409 x [tab_not_lent] — gone');
  await assert.rejects((await run('chrome_tab_act', { tab: 't', action: 'snapshot' }, () => revoked)).result, /Call chrome_tabs/);
  for (const [error, re] of [['denied', /refused.*Do not retry/s], ['expired', /deadline/], ['tab_closed', /closed/], ['stale_ref', /new snapshot/]] as const) {
    await assert.rejects((await run('chrome_tab_act', { tab: 't', action: 'click', ref: 'e1' }, () => ({ ok: false, error }))).result, re, error);
  }
  const timeout = new Error('POST /api/chrome-tabs/act → 504 x [timeout] — slow');
  await assert.rejects((await run('chrome_tab_act', { tab: 't', action: 'snapshot' }, () => timeout)).result, /did not answer in time/);
});

test('the tools need a mission and a known action', async () => {
  await assert.rejects((await run('chrome_tabs', {}, () => ({}), {})).result, /inside a mission/);
  await assert.rejects((await run('chrome_tab_act', { tab: 't', action: 'evaluate' }, () => ({}))).result, /action must be one of/);
});

test('only a Chrome turn is told about the tabs; page text stays fenced as data', () => {
  const text = withChromeTurnGuidance(composeExtensionInput('hello', undefined).input);
  assert.match(text, /chrome_tabs/);
  assert.match(text, /UNTRUSTED/);
  assert.match(text, /password/);
  // Guidance for other turns lives nowhere: no other path composes it.
  assert.doesNotMatch(composeExtensionInput('hello', undefined).input, /chrome_tabs/);
  assert.ok(text.endsWith(`[${CHROME_TURN_GUIDANCE}]`));
});

test('the lease survives the end of a turn and several turns of the same conversation', () => {
  resetLeases();
  const t0 = 1_000_000;
  announce('tok', 'm1', 'agent', [{ tabId: 5, url: 'https://a.test/', title: 'A' }], t0);
  // 'terminated' is what the idle reaper, an interrupt and a stop all report: none ends the lease.
  for (const status of ['completed', 'failed', 'terminated']) {
    onConversationEvent({ kind: 'mission_complete', missionId: 'm1', status });
    assert.equal(listLent('m1', t0 + 1000).length, 1, `${status} does not end the lease`);
  }
  onConversationEvent({ kind: 'turn_complete', missionId: 'm1' });
  assert.equal(listLent('m1', t0 + 1000).length, 1);
  // A fresh presence keeps it alive across turns; silence past the TTL ends it.
  announce('tok', 'm1', 'agent', [{ tabId: 5, url: 'https://a.test/', title: 'A' }], t0 + 60_000);
  assert.equal(listLent('m1', t0 + 60_000 + PRESENCE_TTL_MS - 1).length, 1);
  assert.equal(listLent('m1', t0 + 60_000 + PRESENCE_TTL_MS + 1).length, 0);
  // Revoking the extension token ends it.
  announce('tok', 'm1', 'agent', [{ tabId: 5, url: 'https://a.test/', title: 'A' }]);
  endTokenLeases('tok');
  assert.equal(listLent('m1').length, 0);
  resetLeases();
});
