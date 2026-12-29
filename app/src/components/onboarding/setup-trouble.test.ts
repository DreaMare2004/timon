import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatTroubleSignal, DISCONNECTED_AFTER, readLimit, SILENT_AFTER_MS, setupTrouble, type SetupTroubleInput } from './setup-trouble';

const calm: SetupTroubleInput = { signal: null, mission: { status: 'running', liveness: 'working' }, pollFailures: 0, spoke: true, elapsedMs: 0 };

test('a conversation that goes well keeps "Skip" quiet', () => {
  assert.deepEqual(setupTrouble(calm), { level: 'quiet' });
  // Not polled yet, not spoken yet, but early: nothing to say.
  assert.deepEqual(setupTrouble({ ...calm, mission: null, spoke: false, elapsedMs: SILENT_AFTER_MS - 1 }), { level: 'quiet' });
  assert.deepEqual(setupTrouble({ ...calm, pollFailures: DISCONNECTED_AFTER - 1 }), { level: 'quiet' });
});

test('a refused tool puts "Skip" forward, without a restart that would hit the same refusal', () => {
  assert.deepEqual(setupTrouble({ ...calm, signal: 'tool_error' }), { level: 'prominent', reason: 'tool_error', canRestart: false });
  assert.deepEqual(setupTrouble({ ...calm, signal: 'interrupted' }), { level: 'prominent', reason: 'interrupted', canRestart: false });
});

test('a dead mission offers to start over, whatever else was said', () => {
  for (const status of ['completed', 'failed', 'terminated', 'missing']) {
    assert.deepEqual(setupTrouble({ ...calm, mission: { status }, signal: 'tool_error' }), { level: 'prominent', reason: 'ended', canRestart: true }, status);
  }
  assert.deepEqual(setupTrouble({ ...calm, mission: { status: 'running', liveness: 'interrupted' } }), { level: 'prominent', reason: 'ended', canRestart: true });
  assert.deepEqual(setupTrouble({ ...calm, signal: 'ended' }), { level: 'prominent', reason: 'ended', canRestart: true });
  assert.deepEqual(setupTrouble({ ...calm, signal: 'spawn_failed' }), { level: 'prominent', reason: 'interrupted', canRestart: true });
});

test('a usage limit is read from the field of the mission, before anything else that was said', () => {
  const limit = { ai: 'Claude Code', resetsAt: 1_800_000_000_000 };
  const cut = { status: 'running', liveness: 'interrupted', limit };
  for (const signal of [null, 'interrupted', 'tool_error', 'ended'] as const) {
    assert.deepEqual(setupTrouble({ ...calm, signal, mission: cut }), { level: 'prominent', reason: 'limit', limit }, String(signal));
  }
  // The process freed since: the conversation is still whole.
  assert.equal((setupTrouble({ ...calm, mission: { ...cut, status: 'terminated' } }) as { reason?: string }).reason, 'limit');
  // Never guessed: a notice alone, or an interruption with no limit, is what it was.
  assert.deepEqual(setupTrouble({ ...calm, signal: 'interrupted', mission: { status: 'running', limit: null } }), { level: 'prominent', reason: 'interrupted', canRestart: false });

  assert.deepEqual(readLimit({ ai: 'Codex', resets_at: 12 }), { ai: 'Codex', resetsAt: 12 });
  assert.deepEqual(readLimit({ ai: 'Codex', resets_at: null }), { ai: 'Codex', resetsAt: null });
  for (const none of [undefined, null, {}, 'limit', { ai: '' }]) assert.equal(readLimit(none), null);
});

test('once the AI answers again, the notice the limit left does not call the conversation interrupted', () => {
  assert.deepEqual(setupTrouble({ ...calm, signal: 'interrupted', metLimit: true }), { level: 'quiet' });
  assert.deepEqual(setupTrouble({ ...calm, signal: 'tool_error', metLimit: true }), { level: 'prominent', reason: 'tool_error', canRestart: false });
  assert.deepEqual(setupTrouble({ ...calm, signal: 'interrupted', metLimit: true, mission: { status: 'failed' } }), { level: 'prominent', reason: 'ended', canRestart: true });
});

test('silence after the delay, and a daemon that stopped answering, are trouble too', () => {
  assert.deepEqual(setupTrouble({ ...calm, spoke: false, elapsedMs: SILENT_AFTER_MS }), { level: 'prominent', reason: 'silent', canRestart: false });
  // Once it spoke, a long conversation is just a long conversation.
  assert.deepEqual(setupTrouble({ ...calm, spoke: true, elapsedMs: SILENT_AFTER_MS * 10 }), { level: 'quiet' });
  assert.deepEqual(setupTrouble({ ...calm, pollFailures: DISCONNECTED_AFTER }), { level: 'prominent', reason: 'disconnected', canRestart: false });
});

test('the conversation reads a 401 from a Timon tool as a tool error, flagged or not', () => {
  const tool = (text: string, isError: boolean) => ({ role: 'agent', tools: [{ result: { text, isError } }] });
  assert.equal(chatTroubleSignal([{ role: 'user' }, tool('ok', false)]), null);
  assert.equal(chatTroubleSignal([tool('HTTP 401 unauthorized', true)]), 'tool_error');
  // An MCP server that answered the refusal as plain text.
  assert.equal(chatTroubleSignal([tool('{"error":"unauthorized","status":401}', false)]), 'tool_error');
  assert.equal(chatTroubleSignal([tool('403 Forbidden', false)]), 'tool_error');
  assert.equal(chatTroubleSignal([tool('something broke', true)]), 'tool_error');
  // A notice (interrupted turn, CLI that never started): interrupted, unless a tool failed too.
  assert.equal(chatTroubleSignal([{ role: 'notice' }]), 'interrupted');
  assert.equal(chatTroubleSignal([{ role: 'notice' }, tool('401', true)]), 'tool_error');
  // A tool still running has no result yet.
  assert.equal(chatTroubleSignal([{ role: 'agent', tools: [{}] }]), null);
});

test('the work of the first result may stumble without raising the way out', () => {
  const tool = (name: string, text: string, isError: boolean) => [{ role: 'agent', tools: [{ name, result: { text, isError } }] }];
  assert.equal(chatTroubleSignal(tool('Read', 'File does not exist.', true)), null);
  assert.equal(chatTroubleSignal(tool('WebSearch', 'Why your site answers 403 Forbidden', false)), null);
  assert.equal(chatTroubleSignal(tool('mcp__timon__project_create', 'cwd must be an existing directory', true)), null);
  assert.equal(chatTroubleSignal(tool('mcp__timon__project_create', 'HTTP 403 forbidden', true)), null);
  // What the welcome cannot do without, under the names each harness gives.
  for (const name of [
    'mcp__timon_ask__question', 'timon_ask_question', 'question', 'mcp__timon__setup_finish', 'timon/setup_finish',
    'mcp_timon_setup_set_soul', 'mcp__timon__chat_post_message',
  ]) assert.equal(chatTroubleSignal(tool(name, 'HTTP 401 unauthorized', true)), 'tool_error', name);
});

test("the person's own answer to a question is never read as a refusal", () => {
  const tool = (name: string, text: string, isError: boolean) => [{ role: 'agent', tools: [{ name, result: { text, isError } }] }];
  const answer = JSON.stringify({ answers: { 'What shall we do?': 'explain the 403 error of my site, it says Forbidden' } });
  for (const name of ['mcp__timon_ask__question', 'timon_ask_question', 'question', 'mcp__timon_permission__ask_user']) {
    assert.equal(chatTroubleSignal(tool(name, answer, false)), null, name);
    // Handed over still escaped inside its content block.
    assert.equal(chatTroubleSignal(tool(name, JSON.stringify([{ type: 'text', text: answer }]), false)), null, name);
    // A real failure still raises the way out: flagged, or a refusal that is not an answer.
    assert.equal(chatTroubleSignal(tool(name, answer, true)), 'tool_error', name);
    assert.equal(chatTroubleSignal(tool(name, '{"error":"unauthorized","status":401}', false)), 'tool_error', name);
  }
  // Only a question brings answers back: elsewhere the word lifts nothing.
  assert.equal(chatTroubleSignal(tool('mcp__timon__setup_finish', '{"answers":{},"error":"403 forbidden"}', false)), 'tool_error');
});
