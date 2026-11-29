/**
 * Codex catalogue: the account's models_cache.json (visibility: list) decides
 * the models, their order, labels, windows and default; the frozen profile list
 * is the fallback when the cache is absent, unreadable or empty.
 */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { removeHomeOnExit } from '../../tests/helpers/test-home.js';

const TMP_HOME = mkdtempSync(join(tmpdir(), 'timon-codex-catalog-'));
process.env.TIMON_HOME = TMP_HOME;
removeHomeOnExit(TMP_HOME);

const CODEX_HOME = mkdtempSync(join(tmpdir(), 'timon-codex-catalog-codex-'));
const CACHE = join(CODEX_HOME, 'models_cache.json');
process.on('exit', () => rmSync(CODEX_HOME, { recursive: true, force: true }));

const { mountOfficialProviders } = await import('../../tests/helpers/official-providers.js');
await mountOfficialProviders();
const { catalogBackend } = await import('./catalog.js');

function writeCache(models: object[]): void {
  writeFileSync(CACHE, JSON.stringify({ models }));
}

test('a slug in the cache with visibility:list that the profile does not know appears in the catalogue', () => {
  process.env.CODEX_HOME = CODEX_HOME;
  writeCache([
    { slug: 'gpt-6.1-sol', visibility: 'list' },
    { slug: 'gpt-6-luna', visibility: 'list' },
  ]);
  const backend = catalogBackend('codex');
  assert.ok(backend, 'codex backend is active');
  const slugs = backend!.models.map((m) => m.slug);
  assert.ok(slugs.includes('gpt-6.1-sol'), 'cache-only slug gpt-6.1-sol present');
  assert.ok(slugs.includes('gpt-6-luna'), 'cache-only slug gpt-6-luna present');
});

test('a slug already in the profile is not duplicated', () => {
  process.env.CODEX_HOME = CODEX_HOME;
  writeCache([
    { slug: 'gpt-5.6-sol', visibility: 'list' },
    { slug: 'gpt-6.1-sol', visibility: 'list' },
  ]);
  const backend = catalogBackend('codex');
  assert.ok(backend, 'codex backend is active');
  const profileSlug = backend!.models.filter((m) => m.slug === 'gpt-5.6-sol');
  assert.equal(profileSlug.length, 1, 'gpt-5.6-sol appears exactly once');
});

test('a slug with visibility other than list is not injected', () => {
  process.env.CODEX_HOME = CODEX_HOME;
  writeCache([
    { slug: 'codex-auto-review', visibility: 'hide' },
    { slug: 'internal-model', visibility: 'internal' },
    { slug: 'no-visibility-model' },
  ]);
  const backend = catalogBackend('codex');
  assert.ok(backend, 'codex backend is active');
  const slugs = backend!.models.map((m) => m.slug);
  assert.ok(!slugs.includes('codex-auto-review'), 'hide is excluded');
  assert.ok(!slugs.includes('internal-model'), 'internal is excluded');
  assert.ok(!slugs.includes('no-visibility-model'), 'no visibility is excluded');
});

test('when CODEX_HOME is unset the frozen profile list is the fallback', () => {
  delete process.env.CODEX_HOME;
  const backend = catalogBackend('codex');
  assert.ok(backend, 'codex backend is active');
  // The frozen list always has gpt-5.6-sol; gpt-6.1-sol is cache-only.
  const slugs = backend!.models.map((m) => m.slug);
  assert.ok(slugs.includes('gpt-5.6-sol'), 'frozen model gpt-5.6-sol present');
  assert.ok(!slugs.includes('gpt-6.1-sol'), 'cache-only gpt-6.1-sol absent when cache unset');
});

test('a cache-only slug carries reasoning levels from the account cache', () => {
  process.env.CODEX_HOME = CODEX_HOME;
  writeCache([
    { slug: 'gpt-6.1-sol', visibility: 'list',
      supported_reasoning_levels: [{ effort: 'low' }, { effort: 'medium' }, { effort: 'high' }, { effort: 'xhigh' }, { effort: 'max' }, { effort: 'ultra' }] },
  ]);
  const backend = catalogBackend('codex');
  assert.ok(backend, 'codex backend is active');
  const model = backend!.models.find((m) => m.slug === 'gpt-6.1-sol');
  assert.ok(model, 'cache-only model in catalogue');
  assert.deepEqual(model!.supportedReasoningLevels, ['low', 'medium', 'high', 'xhigh', 'max', 'ultra']);
});

test('the account cache decides the list: priority order, its default, its names, retired models gone', () => {
  process.env.CODEX_HOME = CODEX_HOME;
  writeCache([
    { slug: 'gpt-5.6-sol', display_name: 'GPT-5.6-Sol', visibility: 'list', priority: 9, context_window: 272000 },
    { slug: 'gpt-reserve', display_name: 'GPT-Reserve', visibility: 'hide', priority: 4 },
    { slug: 'gpt-6-astra', display_name: 'GPT-6-Astra', visibility: 'list', priority: 6, context_window: 272000 },
    { slug: 'gpt-6.2-sol', display_name: 'GPT-6.2-Sol', visibility: 'list', priority: 1, context_window: 500000 },
  ]);
  const backend = catalogBackend('codex')!;
  assert.deepEqual(backend.models.map((m) => m.slug), ['gpt-6.2-sol', 'gpt-6-astra', 'gpt-5.6-sol']);
  assert.equal(backend.defaultModel, 'gpt-6.2-sol', 'the default is the account\'s recommended model');
  const sol = backend.models.find((m) => m.slug === 'gpt-5.6-sol')!;
  assert.equal(sol.label, 'GPT-5.6-Sol');
  assert.equal(sol.contextWindow, 272000, 'the account\'s window wins over the profile\'s');
  assert.equal(sol.tier, 'flagship', 'the profile still lends its own metadata by slug');
  assert.ok(!backend.models.some((m) => m.slug === 'gpt-5.5'), 'a model the account no longer lists is gone');
  assert.ok(!backend.models.some((m) => /\(default\)/.test(m.label)), 'no label carries the default');
});
