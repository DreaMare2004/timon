/**
 * The preset the onboarding writes and the welcome reads, and the tools its
 * first result may call without a card: exact names, for that mission alone.
 */
import './test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { ONBOARDING_PRESETS, firstResultTools, onboardingPreset } = await import('./onboarding-preset.js');
const { PRE_APPROVED_MCP_TOOLS } = await import('./backends/mcp-preapproved.js');
const { setupBrief } = await import('./onboarding-main-agent-chat.js');
const { getSkill, seedBundledSkills } = await import('./skills.js');

test('each preset is read from the first line of the directives', () => {
  for (const preset of ONBOARDING_PRESETS) {
    assert.equal(onboardingPreset(`Onboarding preset: ${preset}\nYou help with things.`), preset);
  }
  assert.equal(onboardingPreset('\n  Onboarding preset: watch \r\nFollow topics.'), 'watch', 'blank space and CRLF around the line');
  assert.equal(onboardingPreset('Onboarding preset: write'), 'write', 'the line alone');
});

test('a missing, unknown or misplaced line is custom', () => {
  for (const directives of [
    null, undefined, '', '   ', 'You help with things.',
    'Onboarding preset: pirate\nArr.', 'Onboarding preset: Code\n', 'Onboarding preset: code please', 'Onboarding preset:',
    'You help with things.\nOnboarding preset: code', 'Onboarding preset: constructor',
  ]) assert.equal(onboardingPreset(directives), 'custom', JSON.stringify(directives));
});

test('the brief names the preset the skill follows', () => {
  const brief = (directives: string | null): string => setupBrief({ agent: 'Nova', userName: 'Camille', locale: 'fr', cwd: null, directives, answer: { question: 'Q?', options: ['A'], choice: 'A' } });
  assert.match(brief('Onboarding preset: code\nYou pair on code.'), /Your preset is `code`\./);
  assert.match(brief(null), /Your preset is `custom`/);
  assert.match(brief('Onboarding preset: pirate'), /Your preset is `custom`/);
});

test('a preset grants exact names only, and nothing beyond its first result', () => {
  assert.deepEqual(firstResultTools('assist'), []);
  assert.deepEqual(firstResultTools('write'), []);
  assert.deepEqual(firstResultTools('code'), ['mcp__timon__project_create', 'mcp__timon__project_demo_create']);
  assert.deepEqual(firstResultTools('watch'), ['WebSearch']);
  assert.deepEqual(firstResultTools('custom'), [...firstResultTools('code'), ...firstResultTools('watch')]);
  for (const preset of ONBOARDING_PRESETS) {
    for (const tool of firstResultTools(preset)) {
      assert.match(tool, /^(mcp__timon__[a-z_]+|WebSearch)$/, `${preset}: ${tool}`);
      assert.equal(PRE_APPROVED_MCP_TOOLS.includes(tool), false, `${tool} stays behind a card for every other mission`);
    }
  }
});

test('every Timon tool a branch calls before the end of the welcome needs no card', () => {
  seedBundledSkills();
  const skill = getSkill('timon-main-agent-setup')!.content;
  const shared = ['setup_set_soul', 'setup_finish'];
  for (const preset of ONBOARDING_PRESETS) {
    const from = skill.indexOf(`### \`${preset}\``);
    assert.ok(from > 0, `${preset} has its branch`);
    const branch = skill.slice(from, skill.indexOf('\n##', from + 4));
    // What follows the first result ("Next") may ask: the person has seen the agent work by then.
    const before = branch.split('- Next,')[0]!;
    const called = [...before.matchAll(/`((?:project|setup|agent|routine|trigger|kanban|chat|mission)_[a-z_]+)`/g)].map((m) => m[1]!);
    for (const name of [...shared, ...called]) {
      const tool = `mcp__timon__${name}`;
      assert.ok(PRE_APPROVED_MCP_TOOLS.includes(tool) || firstResultTools(preset).includes(tool), `${preset}: ${name}`);
    }
  }
});
