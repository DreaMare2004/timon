/**
 * The preamble follows the mission's permission mode. In the no-guard mode
 * (`bypassPermissions`) the CLI runs without a permission tool, so the preamble
 * must neither describe a classifier and its cards nor send the agent to ask
 * for a permission it already holds: beta testers saw agents asking anyway.
 * In `auto` it says the agent is free in its project (decisions of 05/12/2026).
 * In every mode `terminal_propose` is never a way around a refusal.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { buildPromptSegments, upsertAgent, loadConfig } = await import('./agent.js');
const { buildInjections } = await import('./prompt-injections.js');
await import('../tests/helpers/claude-provider.js');
const { getBackend } = await import('./backends/index.js');

function segmentsFor(mode: string | undefined): { preamble: string; backend: string } {
  const name = `preamble-mode-${mode ?? 'unset'}`;
  upsertAgent({
    name,
    system_prompt: 'Witness.',
    config: { backend: 'claude', permission_mode: mode, skills: [], mcp_servers: [], memory_scope: 'NONE' },
  });
  const segments = buildPromptSegments(name, loadConfig(name), getBackend('claude'));
  const body = (id: string) => {
    const s = segments.find((x) => x.id === id);
    assert.ok(s, `the ${id} segment exists`);
    return s.body;
  };
  return { preamble: body('preamble'), backend: body('backend') };
}

const CLASSIFIER = /goes to the classifier/;
const PERMISSION_ASK = /permission to run a tool, call the `question` tool/;
const NO_GUARD = /This mission runs with no guard/;

test('bypassPermissions: no classifier, no card, no permission asked', () => {
  const { preamble, backend } = segmentsFor('bypassPermissions');
  assert.doesNotMatch(backend, CLASSIFIER);
  assert.match(backend, /no guard \(`bypassPermissions`\): no classifier, no Allow\/Deny card/);
  assert.match(backend, /without ever asking for permission/);
  assert.doesNotMatch(preamble, PERMISSION_ASK);
  assert.match(preamble, NO_GUARD);
  assert.match(preamble, /`question` stays\s+for a real decision/);
  assert.match(preamble, /`terminal_propose` for what you cannot\s+run yourself \(sudo, a password, a restart/);
  assert.match(preamble, /nothing guards this mission: run every command yourself/);
  assert.doesNotMatch(preamble, /choice between options or a permission still goes through/);
});

for (const mode of ['default', undefined]) {
  test(`${mode ?? 'no mode'}: the guarded wording is unchanged`, () => {
    const { preamble, backend } = segmentsFor(mode);
    assert.match(backend, CLASSIFIER);
    assert.match(backend, /Allow\/Deny card only for ambiguous ones/);
    assert.match(preamble.replace(/\n/g, ' '), /permission to run a tool, call the `question` tool/);
    assert.doesNotMatch(preamble, NO_GUARD);
    assert.match(preamble, /run yourself every command you are allowed to run/);
  });
}

test('auto: free in the project, a card only for a write outside it', () => {
  const { preamble, backend } = segmentsFor('auto');
  assert.match(backend, /\(`auto`\): you are free in your project/);
  assert.match(backend, /only a write outside your project shows an Allow\/Deny card/);
  assert.doesNotMatch(backend, /Allow\/Deny card only for ambiguous ones/);
  assert.match(preamble, /you are free in your project: run its commands and edit its files yourself, without asking/);
  assert.doesNotMatch(preamble, NO_GUARD);
});

for (const mode of ['bypassPermissions', 'auto', 'default']) {
  test(`${mode}: a refused command goes to the user once, a person's refusal is final`, () => {
    const flat = segmentsFor(mode).preamble.replace(/\s+/g, ' ');
    assert.match(flat, /`terminal_propose` \(`command` on one line, `note`\) is for sudo, a password, a gesture that would kill your own mission/);
    assert.match(flat, /a command the task needs that your sandbox, Timon's mission fence or your permission mode refused/);
    assert.match(flat, /look for a way to do it within your scope/);
    assert.match(flat, /propose it ONCE, saying in `note` what refused it and why you need it/);
    assert.match(flat, /Never propose a command you can run yourself/);
    assert.match(flat, /A person who refused an Allow\/Deny card or this card has decided for this turn: never get around it with `terminal_propose`/);
    assert.match(flat, /Unattended \(Kanban task, routine, delegated mission\).*your report names the refused command/);
    assert.doesNotMatch(flat, /NEVER use it to get around a command your sandbox/);
  });
}

test('a write refused with Operation not permitted is named, with its setting', () => {
  const bypass = segmentsFor('bypassPermissions').backend.replace(/\s+/g, ' ');
  assert.match(bypass, /`Operation not permitted`\*\* on a write: usually the protection of Timon's files/);
  assert.match(bypass, /setting Mission isolation to Off \(Settings → System → Security\)/);
  const auto = segmentsFor('auto').backend.replace(/\s+/g, ' ');
  assert.match(auto, /`Operation not permitted`\*\* on a write: usually Timon's mission fence/);
  assert.match(auto, /extra folders, or see Mission isolation \(Settings → System → Security\)/);
});

test('a mission switched to bypass shows the no-guard preamble in the injections view', () => {
  segmentsFor('auto');
  const text = (mission: { permission_mode_override: string | null } | null) =>
    buildInjections('preamble-mode-auto', '', mission && { backend_override: null, model_override: null, ...mission })
      .blocks.map((b) => b.content).join('\n');
  assert.doesNotMatch(text(null), NO_GUARD, 'the agent runs in auto');
  assert.match(text({ permission_mode_override: 'bypassPermissions' }), NO_GUARD);
  assert.doesNotMatch(text({ permission_mode_override: null }), NO_GUARD);
});
