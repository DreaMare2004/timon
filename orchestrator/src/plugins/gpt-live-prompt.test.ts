/** What the GPT-Live voice is told when a call opens. */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-gpt-live-'));

const { DEFAULT_INSTRUCTIONS, voicePace, voicePrompt } = await import('../../../plugins/gpt-live/src/prompt.js');
const { setSetting } = await import('../settings.js');
const { useTimon } = await import('../../../plugins/gpt-live/src/timon.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
useTimon(await systemApi('gpt-live'));

test('the voice prompt carries the three delegation labels OpenAI trains on', () => {
  for (const label of ['Delegation policy:', 'Backend tools:', 'Delegate to the backend when:', 'Do not delegate to the backend when:']) {
    assert.ok(DEFAULT_INSTRUCTIONS.includes(label), label);
  }
  assert.ok(DEFAULT_INSTRUCTIONS.includes('Do not guess the result while waiting.'));
});

test('the voice promises nothing it cannot do, and never answers a form for the person', () => {
  assert.match(DEFAULT_INSTRUCTIONS, /Never promise to come back/);
  assert.match(DEFAULT_INSTRUCTIONS, /Never answer, choose or confirm for them/);
  assert.match(DEFAULT_INSTRUCTIONS, /Told that a request was not delivered.*say exactly that/);
  assert.doesNotMatch(DEFAULT_INSTRUCTIONS, /you are on it/);
});

test('the pace setting words the prompt the next call opens with, answers read out included', () => {
  assert.doesNotMatch(DEFAULT_INSTRUCTIONS, /unhurried|pace/);
  assert.equal(voicePace(), 'normal');
  for (const [pace, words] of [['normal', 'natural and lively'], ['calm', 'pace: calm'], ['fast', 'pace: fast']] as const) {
    assert.deepEqual(setSetting('TIMON_GPT_LIVE_PACE', pace), { ok: true });
    assert.equal(voicePace(), pace);
    const prompt = voicePrompt('Speak French.');
    assert.ok(prompt.startsWith(DEFAULT_INSTRUCTIONS));
    assert.ok(prompt.includes(words), pace);
    assert.equal(prompt.match(/Speaking pace:/g)?.length, 1);
    assert.match(prompt, /including when you read out or sum up the backend's answers/);
    assert.ok(prompt.endsWith('Speak French.'));
  }
  assert.equal(setSetting('TIMON_GPT_LIVE_PACE', 'warp').ok, false);
});

test('the voice is the agent of the conversation, by its name, and claims no work of its own', () => {
  assert.match(DEFAULT_INSTRUCTIONS, /^You are the agent of the user's current conversation/);
  assert.match(DEFAULT_INSTRUCTIONS, /Never call yourself ChatGPT, GPT-Live or Codex/);
  assert.match(DEFAULT_INSTRUCTIONS, /never claim to be a person/);
  assert.match(DEFAULT_INSTRUCTIONS, /Never claim an action the backend did not report/);
  assert.match(DEFAULT_INSTRUCTIONS, /What they do not say, you do not know/);
  assert.doesNotMatch(voicePrompt(), /OpenAI/);
});

test('the voice prompt forbids claiming work it did not delegate, and expects unrequested results', () => {
  assert.match(DEFAULT_INSTRUCTIONS, /Never say you are looking, checking or doing something unless you delegate it/);
  assert.match(DEFAULT_INSTRUCTIONS, /results can reach you without you asking/);
});

test('the voice tells the news of a job once, and never answers from it alone', () => {
  assert.match(DEFAULT_INSTRUCTIONS, /news of a job that has just finished, stopped or waits for the user: say it once/);
  assert.match(DEFAULT_INSTRUCTIONS, /Asked what is finished or where the work stands, delegate\./);
});
