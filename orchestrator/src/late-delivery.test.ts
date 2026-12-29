/**
 * An answer given on a card reaches the agent as a message written FOR it, in
 * English. The thread keeps it as an instruction (one folded line the webview
 * words in the reader's language), never as text said in the conversation.
 */
import './test-home.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import type { Dialect, NormalizedEvent } from './backends/types.js';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { witnessCli } = await import('../tests/helpers/witness-cli.js');
const WITNESS_CLI = witnessCli(tmpdir());

const { randomUUID } = await import('node:crypto');
const { createTestAccount } = await import('../tests/helpers/accounts.js');
const { spawnAgent, upsertAgent, killAgent } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { registerDialect, registerProfile } = await import('./backends/registry.js');
const { deliverLate } = await import('./late-delivery.js');
const { createLayoutProposal, registerProposalKind, resolveLayoutProposal } = await import('./plugins-bundled/settings/layout-proposals.js');

const sent: string[] = [];
const dialect: Dialect = {
  defaultCmd: WITNESS_CLI, persistentProcess: false, finishMissionOnExit: false,
  sessionResumable: true, sessionStore: 'global', permissionModel: 'none', rateLimitReporting: 'none', hostedConnectors: false,
  async buildSpawn(opts) {
    sent.push(opts.message);
    const output = [
      { type: 'system', payload: { subtype: 'init', session_id: 'late-delivery' } },
      { type: 'result', payload: { subtype: 'success', is_error: false, result: 'done' } },
    ];
    return {
      cmd: WITNESS_CLI,
      args: ['-e', `setTimeout(() => { for (const event of ${JSON.stringify(output)}) console.log(JSON.stringify(event)); }, 30);`],
      cwd: opts.cfg.cwd, initialStdin: null,
    };
  },
  writeUserInput() {},
  parseLine(line) { return [JSON.parse(line) as NormalizedEvent]; },
  extractSessionId(event) { const payload = event.payload as { session_id?: string }; return payload.session_id ?? null; },
};
const removeDialect = registerDialect('late-delivery-test', 'late-delivery', dialect);
const removeProfile = registerProfile('late-delivery-test', {
  id: 'late-delivery', dialect: 'late-delivery', label: 'Late', vendor: 'Test', custom: true,
  defaultModel: 'witness', models: [{ slug: 'witness', label: 'Witness' }],
});
const AGENT = 'late-delivery-witness';
upsertAgent({
  name: AGENT,
  system_prompt: 'You are a witness.',
  config: { backend: 'late-delivery', cwd: tmpdir(), skills: [], mcp_servers: [], memory_scope: 'NONE' },
});

const missions: string[] = [];
after(() => {
  for (const id of missions) killAgent(id, { source: 'test' });
  removeProfile();
  removeDialect();
});

type Stored = { message: { content: string }; origin?: { kind?: string; presentation?: { parts: { kind: string; text: string; label?: string }[] } } };
const userEvents = (missionId: string) => dbApi.listEvents(missionId)
  .filter((e) => e.type === 'user')
  .map((e) => JSON.parse(e.payload) as Stored);
const resultCount = (missionId: string) => dbApi.listEvents(missionId).filter((e) => e.type === 'result').length;

async function until(check: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 5000;
  while (!check()) {
    if (Date.now() > deadline) assert.fail(`timed out waiting for: ${what}`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

async function idleMission(ownerUserId?: string): Promise<string> {
  const missionId = await spawnAgent(AGENT, 'hello', undefined, { ownerUserId });
  missions.push(missionId);
  await until(() => resultCount(missionId) === 1, 'the first result');
  return missionId;
}

/** The whole message is the agent's: no part of it is left as text of the thread. */
function assertFolded(event: Stored, text: string): void {
  assert.equal(event.message.content, text);
  assert.equal(event.origin?.kind, 'system');
  assert.deepEqual(event.origin?.presentation?.parts, [{ kind: 'instruction', label: 'agentNote', text }]);
}

test('a late answer is stored as an instruction, and the agent reads it whole', async () => {
  const missionId = await idleMission();
  deliverLate(missionId, '[witness] The user agreed. Carry on.\n');
  await until(() => userEvents(missionId).length === 2, 'the late answer');
  assertFolded(userEvents(missionId)[1]!, '[witness] The user agreed. Carry on.');
  assert.ok(sent.at(-1)!.includes('[witness] The user agreed. Carry on.'));
});

test('so is the decision taken on a proposal card, whatever its kind and its answer', async () => {
  const owner = createTestAccount(dbApi, { email: 'late@example.test', name: 'Late', passwordHash: 'x', isSuperadmin: true });
  registerProposalKind('witness', {
    label: 'witness', tool: 'routine_create', revalidate: () => [], prefix: '[witness card]',
    reply: (status) => `The user ${status} it. Do not create it again.`,
  });
  registerProposalKind('plain-witness', { label: 'arrangement', tool: 'widgets_propose', revalidate: () => [] });
  for (const [kind, decision, prefix] of [
    ['witness', 'applied', '[witness card]'], ['witness', 'dismissed', '[witness card]'], ['plain-witness', 'applied', '[layout proposal]'],
  ] as const) {
    const missionId = await idleMission(owner.id);
    const card = createLayoutProposal({ id: randomUUID(), kind, mission: dbApi.getMission(missionId)!, owner, payload: {} });
    assert.equal(resolveLayoutProposal(card.id, decision, 'test').ok, true);
    await until(() => userEvents(missionId).length === 2, `the answer to ${kind}`);
    const event = userEvents(missionId)[1]!;
    assert.ok(event.message.content.startsWith(prefix), event.message.content);
    assertFolded(event, event.message.content);
  }
});
