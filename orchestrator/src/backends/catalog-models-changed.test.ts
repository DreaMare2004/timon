/**
 * The open tabs keep the catalogue and re-read it only on `backends_changed`: a model list that moves
 * without the registry (a rewritten account cache, a discovery that lands) is announced once per change,
 * never for a read that finds the same lists, and never on top of an announcement the registry made.
 */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// An empty CODEX_HOME: the provider's own reader finds only the file this test writes.
const CODEX_HOME = mkdtempSync(join(tmpdir(), 'timon-models-changed-codex-'));
const CACHE = join(CODEX_HOME, 'models_cache.json');
process.env.CODEX_HOME = CODEX_HOME;
process.on('exit', () => rmSync(CODEX_HOME, { recursive: true, force: true }));

const { mountOfficialProviders } = await import('../../tests/helpers/official-providers.js');
await mountOfficialProviders();
const { backendCatalog, catalogBackend, checkCatalogModels, onCatalogModelsChanged } = await import('./catalog.js');
const { activeProfiles, onBackendsChanged } = await import('./registry.js');
const { refreshModels } = await import('./model-discovery.js');
const { saveBackendOverlay } = await import('./overlays.js');
const { db } = await import('../db.js');

let announced = 0;
onCatalogModelsChanged(() => { announced += 1; });

let stamp = Date.now() / 1000;
/** Writes the cache with a fresh mtime: two writes in the same millisecond must still read as two. */
function writeCache(slugs: string[]): void {
  writeFileSync(CACHE, JSON.stringify({ models: slugs.map((slug) => ({ slug, visibility: 'list' })) }));
  stamp += 10;
  utimesSync(CACHE, stamp, stamp);
}

const slugs = () => catalogBackend('codex')!.models.map((model) => model.slug);

test('a change the registry already announced is not announced a second time', () => {
  checkCatalogModels();
  announced = 0;
  let registry = 0;
  const stop = onBackendsChanged(() => { registry += 1; });
  try {
    const next = slugs().find((slug) => slug !== catalogBackend('codex')!.defaultModel)!;
    saveBackendOverlay('codex', { defaultModel: next });
    assert.equal(checkCatalogModels(), false);
    assert.equal(catalogBackend('codex')!.defaultModel, next);
    assert.equal(registry, 1, 'the registry told the UI');
    assert.equal(announced, 0, 'the catalogue stays quiet');
  } finally {
    stop();
    db.prepare('DELETE FROM backend_overlays').run();
  }
});

test('a rewritten account cache is announced once, and a re-read of the same content is not', () => {
  checkCatalogModels();
  announced = 0;

  writeCache(['gpt-7-nova']);
  assert.equal(checkCatalogModels(), true);
  assert.equal(announced, 1);
  assert.ok(slugs().includes('gpt-7-nova'));

  assert.equal(checkCatalogModels(), false, 'same file, same lists');
  backendCatalog();
  assert.equal(announced, 1, 'a read of the catalogue finds nothing new');

  // The CLI rewrote the file with the same models: a new mtime, the same list.
  writeCache(['gpt-7-nova']);
  assert.equal(checkCatalogModels(), false);
  assert.equal(announced, 1);

  writeCache(['gpt-7-nova', 'gpt-7-nova-mini']);
  backendCatalog();
  assert.equal(announced, 2, 'the API read notices the change too');
  assert.equal(checkCatalogModels(), false);
  assert.equal(announced, 2);
});

test('a discovery that changes the list is announced once; the same result again is not', async () => {
  rmSync(CACHE, { force: true });
  checkCatalogModels();
  announced = 0;
  const profile = activeProfiles().find((entry) => entry.profile.id === 'codex')!.profile;

  await refreshModels(profile, true, async () => ['gpt-5.6-sol', 'gpt-7-orbit']);
  assert.equal(announced, 1);
  assert.ok(slugs().includes('gpt-7-orbit'));

  await refreshModels(profile, true, async () => ['gpt-5.6-sol', 'gpt-7-orbit']);
  assert.equal(announced, 1, 'same discovery, nothing to say');

  await refreshModels(profile, true, async () => { throw new Error('offline'); });
  assert.equal(announced, 1, 'a failed discovery keeps the previous list');
});
