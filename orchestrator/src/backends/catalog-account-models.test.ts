/**
 * C11 `ProviderModelCache.models()`: when the CLI's own cache describes the account's models, the
 * catalogue takes them as the truth — which models exist, their order, the default, the label and the
 * context window — while the profile lends Timon's own metadata by slug, and the user's hand-added
 * models, order, default and removals keep the last word.
 *
 * Driven through the real `codex` profile, with its declared cache reader wrapped: the provider plugin
 * does not implement `models()` yet, and no test may read the developer's `~/.codex`.
 */
import '../test-home.js';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// An empty CODEX_HOME: the provider's own reader finds no file, whatever the developer's account holds.
const CODEX_HOME = mkdtempSync(join(tmpdir(), 'timon-account-models-codex-'));
process.env.CODEX_HOME = CODEX_HOME;
process.on('exit', () => rmSync(CODEX_HOME, { recursive: true, force: true }));

const { mountOfficialProviders } = await import('../../tests/helpers/official-providers.js');
await mountOfficialProviders();
const { catalogBackend, accountCacheSlugs } = await import('./catalog.js');
const { dialectDeclarations } = await import('./registry.js');
const { saveBackendOverlay } = await import('./overlays.js');
const { modelPreferences } = await import('./model-preferences.js');
const { db } = await import('../db.js');
const accounts = await import('./accounts.js');

type CachedModel = import('./provider-declarations.js').ProviderCachedModel;

let listed: readonly CachedModel[] | null = null;
let throws = false;
const cache = dialectDeclarations('codex')?.modelCache as { models?: () => readonly CachedModel[] | null } | undefined;
assert.ok(cache, 'the codex provider declares a model cache');
cache.models = () => {
  if (throws) throw new Error('broken reader');
  return listed;
};

const slugsOf = () => catalogBackend('codex')!.models.map((model) => model.slug);

beforeEach(() => {
  listed = null;
  throws = false;
  db.prepare('DELETE FROM backend_overlays').run();
});

const ACCOUNT: CachedModel[] = [
  { slug: 'gpt-5.6-sol', label: 'GPT-5.6 Sol', rank: 3, contextWindow: 272_000 },
  { slug: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', rank: 1, contextWindow: 1_000_000, isDefault: true },
  { slug: 'gpt-6-astra', rank: 2 },
];

test('no cache: the frozen profile list and its default serve', () => {
  const backend = catalogBackend('codex')!;
  assert.ok(backend.models.some((model) => model.slug === 'gpt-5.5'));
  assert.equal(backend.defaultModel, 'gpt-5.6-sol');
});

test('the account list decides existence, order, default, label and context window', () => {
  listed = ACCOUNT;
  const backend = catalogBackend('codex')!;
  assert.deepEqual(backend.models.map((model) => model.slug), ['gpt-6.2-sol', 'gpt-6-astra', 'gpt-5.6-sol']);
  assert.equal(backend.defaultModel, 'gpt-6.2-sol');
  const sol = backend.models.find((model) => model.slug === 'gpt-5.6-sol')!;
  assert.equal(sol.label, 'GPT-5.6 Sol');
  assert.equal(sol.contextWindow, 272_000);
  // Timon's own metadata is grafted by slug.
  assert.equal(sol.tier, 'flagship');
  assert.equal(sol.presetLabel, 'GPT-5.6 Sol');
  const astra = backend.models.find((model) => model.slug === 'gpt-6-astra')!;
  assert.equal(astra.label, 'gpt-6-astra', 'no label in the cache: the profile\'s');
  assert.equal(astra.contextWindow, 1_050_000, 'no window in the cache: the profile\'s');
  assert.deepEqual(astra.supportedReasoningLevels, ['low', 'medium', 'high', 'xhigh', 'max', 'ultra']);
  const fresh = backend.models.find((model) => model.slug === 'gpt-6.2-sol')!;
  assert.equal(fresh.label, 'GPT-6.2 Sol');
  assert.equal(fresh.tier, undefined, 'nothing invented for a model the profile does not know');
});

test('unranked models follow the ranked ones in list order; invalid and repeated entries are skipped', () => {
  listed = [
    { slug: 'gpt-c' },
    { slug: 'gpt-b', rank: 5 },
    { slug: '' },
    { slug: 'gpt-a' },
    { slug: 'gpt-b', rank: 1 },
    { slug: 'gpt-z', rank: 2 },
  ];
  assert.deepEqual(slugsOf(), ['gpt-z', 'gpt-b', 'gpt-c', 'gpt-a']);
  assert.equal(catalogBackend('codex')!.defaultModel, 'gpt-z', 'no isDefault: the lowest rank');
});

test('an empty list or a reader that throws is no cache: the profile serves', () => {
  listed = [];
  assert.ok(slugsOf().includes('gpt-5.5'));
  listed = ACCOUNT;
  throws = true;
  assert.ok(slugsOf().includes('gpt-5.5'));
  assert.equal(catalogBackend('codex')!.defaultModel, 'gpt-5.6-sol');
});

test('a model the user added by hand survives; a profile model they once saved does not', () => {
  saveBackendOverlay('codex', { models: [
    { slug: 'gpt-5.5', label: 'Old favourite' },
    { slug: 'my-local-gpt', label: 'Mine' },
    { slug: 'gpt-5.6-sol' },
  ] });
  assert.ok(modelPreferences('codex')!.models.find((model) => model.slug === 'my-local-gpt')!.addedAt);
  listed = ACCOUNT;
  const slugs = slugsOf();
  assert.ok(slugs.includes('my-local-gpt'));
  assert.ok(!slugs.includes('gpt-5.5'));
  // The user's order still leads: their saved models first, the account's others after.
  assert.deepEqual(slugs, ['my-local-gpt', 'gpt-5.6-sol', 'gpt-6.2-sol', 'gpt-6-astra']);
});

test('the default the user chose wins over the account\'s, until the account drops it', () => {
  listed = ACCOUNT;
  saveBackendOverlay('codex', { models: ACCOUNT.map(({ slug }) => ({ slug })), defaultModel: 'gpt-6-astra' });
  assert.equal(catalogBackend('codex')!.defaultModel, 'gpt-6-astra');
  listed = ACCOUNT.filter((model) => model.slug !== 'gpt-6-astra');
  assert.equal(catalogBackend('codex')!.defaultModel, 'gpt-6.2-sol');
});

test('a model the user removed stays removed even when the account lists it', () => {
  listed = ACCOUNT;
  saveBackendOverlay('codex', { models: [{ slug: 'gpt-6.2-sol' }, { slug: 'gpt-5.6-sol' }], removedModels: ['gpt-6-astra'] });
  assert.deepEqual(slugsOf(), ['gpt-6.2-sol', 'gpt-5.6-sol']);
});

test('saving a list never marks a model of the account as added by hand', () => {
  listed = ACCOUNT;
  assert.deepEqual([...accountCacheSlugs('codex')!].sort(), ['gpt-5.6-sol', 'gpt-6-astra', 'gpt-6.2-sol']);
  saveBackendOverlay('codex', { models: [{ slug: 'gpt-6.2-sol' }, { slug: 'gpt-6-astra' }] });
  assert.equal(modelPreferences('codex')!.models.find((model) => model.slug === 'gpt-6.2-sol')!.addedAt, undefined);
  listed = ACCOUNT.filter((model) => model.slug !== 'gpt-6.2-sol');
  assert.ok(!slugsOf().includes('gpt-6.2-sol'), 'the account dropped it, so it goes');
});

test('an account instance lists what its backend\'s cache lists', () => {
  listed = ACCOUNT;
  const row = accounts.createBackendAccount({ backend: 'codex', name: 'Work', ownerUserId: null });
  try {
    const instance = catalogBackend(`codex@${row.id}`);
    assert.ok(instance, 'the instance is in the catalogue');
    assert.equal(instance.instanceOf, 'codex');
    assert.deepEqual(instance.models.map((model) => model.slug), ['gpt-6.2-sol', 'gpt-6-astra', 'gpt-5.6-sol']);
    assert.equal(instance.defaultModel, 'gpt-6.2-sol');
    assert.equal(accountCacheSlugs(`codex@${row.id}`)?.has('gpt-6.2-sol'), true);
  } finally { accounts.deleteBackendAccount(row.id); }
});
