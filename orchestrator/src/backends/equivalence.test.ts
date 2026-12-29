/**
 * Automatic fallback by equivalence, with and without quota groups: another group of
 * the same backend comes first, and a backend without groups behaves as it always did.
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

const { mountOfficialProviders, stubCliBinaries } = await import('../../tests/helpers/official-providers.js');
await stubCliBinaries('claude', 'codex', 'grok');
await mountOfficialProviders();
const { defaultEquivalentFallback } = await import('./equivalence.js');
const { rememberQuotaGroups, forgetQuotaGroups } = await import('./quota-groups.js');

/** opus and fable are both flagships, sonnet is mid, haiku small. */
const groups = (backend: string, modelGroups: Record<string, string>): void =>
  rememberQuotaGroups(backend, { windows: {}, extra: null, modelGroups });

afterEach(() => forgetQuotaGroups());

test('a model of the same tier in another quota group of the same backend comes first', () => {
  groups('claude', { opus: 'a', sonnet: 'b', haiku: 'b', fable: 'b' });
  assert.deepEqual(defaultEquivalentFallback('claude', 'opus', () => true), { backend: 'claude', model: 'fable' });
});

test('the other group is offered only when that very model is available', () => {
  groups('claude', { opus: 'a', fable: 'b' });
  const asked: (string | null | undefined)[] = [];
  const target = defaultEquivalentFallback('claude', 'opus', (backend, model) => {
    if (backend === 'claude') asked.push(model);
    return backend !== 'claude';
  });
  assert.deepEqual(asked, ['fable']);
  assert.notEqual(target?.backend, 'claude');
});

test('the same group, an unplaced model or another tier never keeps the backend', () => {
  groups('claude', { opus: 'a', fable: 'a' });
  assert.notEqual(defaultEquivalentFallback('claude', 'opus', () => true)?.backend, 'claude', 'same group');
  groups('claude', { opus: 'a', sonnet: 'b', haiku: 'b' });
  assert.notEqual(defaultEquivalentFallback('claude', 'opus', () => true)?.backend, 'claude', 'no flagship left');
  groups('claude', { fable: 'b' });
  assert.notEqual(defaultEquivalentFallback('claude', 'opus', () => true)?.backend, 'claude', 'the group being left is unknown');
});

test('with no model named, the group left is the one of the default model', () => {
  // `gpt-5.6-sol` is the default model of codex.
  groups('codex', { 'gpt-5.6-sol': 'a', 'gpt-6-astra': 'b' });
  assert.deepEqual(defaultEquivalentFallback('codex', null, () => true), { backend: 'codex', model: 'gpt-6-astra' });
});

test('without quota groups the walk over the other backends is unchanged', () => {
  assert.deepEqual(defaultEquivalentFallback('claude', 'opus', () => true), { backend: 'codex', model: 'gpt-5.6-sol' });
  assert.deepEqual(defaultEquivalentFallback('claude', 'haiku', () => true), { backend: 'codex', model: 'gpt-5.6-luna' });
  assert.equal(defaultEquivalentFallback('claude', 'opus', (backend) => backend === 'grok')?.backend, 'grok');
  assert.equal(defaultEquivalentFallback('claude', 'opus', () => false), null);
});

test('on another backend, a dry model gives way to the next one of its tier, then to the next backend', () => {
  const without = (...dry: string[]) => (_backend: string, model?: string | null): boolean => !model || !dry.includes(model);
  assert.deepEqual(defaultEquivalentFallback('claude', 'opus', without('gpt-5.6-sol')), { backend: 'codex', model: 'gpt-6-astra' });
  assert.equal(defaultEquivalentFallback('claude', 'opus', without('gpt-5.6-sol', 'gpt-6-astra'))?.backend, 'grok');
});
