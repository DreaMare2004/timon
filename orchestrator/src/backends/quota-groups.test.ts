/**
 * The model → quota group map outlives the daemon: a limit hit before the first
 * usage reading must still block its own group, not the whole account.
 */
import '../test-home.js';
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';

const { dbApi } = await import('../db.js');
const { mountOfficialProviders } = await import('../../tests/helpers/official-providers.js');
await mountOfficialProviders();
const { clearBackendCooldown, noteBackendRateLimit } = await import('../backend-fallback.js');
const {
  dropQuotaGroupsMemoryForTest, forgetQuotaGroups, hasQuotaGroups, quotaGroupOf, rememberQuotaGroups,
} = await import('./quota-groups.js');

const reading = (modelGroups?: Record<string, string>) => ({ windows: {}, extra: null, ...(modelGroups ? { modelGroups } : {}) });

afterEach(() => {
  forgetQuotaGroups();
  clearBackendCooldown('claude');
});

test('a restarted daemon still knows the group of a model, before any usage reading', () => {
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'claude', 'gpt-5.6-sol': 'gpt' }));
  dropQuotaGroupsMemoryForTest();
  assert.equal(quotaGroupOf('claude', 'claude-opus-5-5'), 'claude');
  assert.equal(quotaGroupOf('claude', 'gpt-5.6-sol'), 'gpt');
  assert.equal(quotaGroupOf('claude', 'claude-haiku'), null);
  assert.equal(quotaGroupOf('codex', 'gpt-5.6-sol'), null, 'another backend has its own map');
  assert.equal(hasQuotaGroups('claude'), true);
});

test('the first limit after a restart blocks its group only', () => {
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'claude', 'gpt-5.6-sol': 'gpt' }));
  dropQuotaGroupsMemoryForTest();
  noteBackendRateLimit('claude', { kind: 'rate_limit', window: null, resetsAt: null, source: 'text', pending: false }, 'claude-opus-5-5');
  assert.equal(dbApi.getBackendCooldown('claude'), undefined, 'the other reserve keeps serving');
  assert.ok(dbApi.getBackendGroupCooldown('claude', 'claude'));
});

test('the latest reading wins after a restart, and one that places no model forgets the map', () => {
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'claude', 'gpt-5.6-sol': 'gpt' }));
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'shared' }));
  dropQuotaGroupsMemoryForTest();
  assert.equal(quotaGroupOf('claude', 'claude-opus-5-5'), 'shared');
  assert.equal(quotaGroupOf('claude', 'gpt-5.6-sol'), null);

  // The first reading after a restart is compared with the persisted map, not with nothing.
  dropQuotaGroupsMemoryForTest();
  rememberQuotaGroups('claude', reading());
  dropQuotaGroupsMemoryForTest();
  assert.equal(hasQuotaGroups('claude'), false);
});

test('an unchanged reading writes nothing: the usage gauge refreshes all day long', (t) => {
  const write = t.mock.method(dbApi, 'setBackendQuotaGroups');
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'claude' }));
  rememberQuotaGroups('claude', reading({ 'claude-opus-5-5': 'claude' }));
  assert.equal(write.mock.callCount(), 1);
});
