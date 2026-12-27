/**
 * The reviewed entries ship as they were reviewed: every file of `catalog/`
 * is loaded (a file left out of `catalog-index.ts` is a publisher that silently
 * disappears), each one validates, and none carries anything that looks like
 * a credential (docs/MCP-APPS.md §3: no secret in the data).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import '../test-home.js';
import { systemApi } from '../../tests/helpers/system-api.js';
import { appCatalog, appServerId } from '../../../plugins/mcp-apps/src/catalog.js';
import { APP_CATEGORIES, appEntrySchema as entrySchema } from '../../../plugins/mcp-apps/src/schema.js';
import { useTimon } from '../../../plugins/mcp-apps/src/timon.js';

useTimon(await systemApi('mcp-apps'));
const appEntrySchema = entrySchema();
const APP_CATALOG = appCatalog();

const DIR = fileURLToPath(new URL('../../../plugins/mcp-apps/src/catalog/', import.meta.url));
const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

test('every file of catalog/ is loaded, under its own slug', () => {
  assert.deepEqual(APP_CATALOG.map((e) => `${e.slug}.json`).sort(), files);
  assert.ok(APP_CATALOG.length >= 15, 'the first catalogue holds about fifteen publishers');
});

test('each entry validates on its own, and no endpoint is listed twice', () => {
  for (const file of files) {
    const parsed = appEntrySchema.safeParse(JSON.parse(readFileSync(join(DIR, file), 'utf8')));
    assert.ok(parsed.success, `${file}: ${parsed.success ? '' : parsed.error.message}`);
  }
  const urls = APP_CATALOG.map((e) => e.mcp.url.replace(/\/$/, ''));
  assert.deepEqual(urls.filter((url, i) => urls.indexOf(url) !== i), []);
});

test('every category is used, and no entry has another one', () => {
  for (const category of APP_CATEGORIES) {
    assert.ok(APP_CATALOG.some((e) => e.category === category), `category ${category} is empty`);
  }
  assert.ok(APP_CATALOG.every((e) => APP_CATEGORIES.includes(e.category)));
});

test('proof "publisher": no registry name, and an https evidence page', () => {
  const sample = JSON.parse(readFileSync(join(DIR, files[0]!), 'utf8')) as Record<string, unknown>;
  const withProof = (registry: unknown) => appEntrySchema.safeParse({ ...sample, registry }).success;
  assert.equal(withProof({ proof: 'publisher', evidence: 'https://acme.com/docs/mcp' }), true);
  assert.equal(withProof({ proof: 'publisher' }), false);
  assert.equal(withProof({ proof: 'publisher', evidence: 'http://acme.com/docs/mcp' }), false);
  assert.equal(withProof({ proof: 'publisher', evidence: 'https://acme.com/docs/mcp', name: 'com.acme/mcp' }), false);
  // The two registry proofs still need their name.
  assert.equal(withProof({ proof: 'domain' }), false);
  assert.equal(withProof({ proof: 'documented', evidence: 'https://acme.com/docs/mcp' }), false);
});

test('an unknown key is refused: a typo must not drop a field silently', () => {
  const sample = JSON.parse(readFileSync(join(DIR, files[0]!), 'utf8')) as Record<string, unknown>;
  assert.equal(appEntrySchema.safeParse({ ...sample, privacey: 'https://example.com' }).success, false);
  assert.equal(appEntrySchema.safeParse({ ...sample, mcp: { url: 'http://insecure.example/mcp', transport: 'streamable-http' } }).success, false);
});

test('every entry ships its publisher\'s mark, a logo as path data only', () => {
  for (const entry of APP_CATALOG) assert.ok(entry.icon.logo ?? entry.icon.image, `${entry.slug}: no mark`);
  const sample = JSON.parse(readFileSync(join(DIR, 'cloudflare.json'), 'utf8')) as { icon: { logo: { paths: { d: string }[] } } };
  const withPath = (d: string) => ({ ...sample, icon: { ...sample.icon, logo: { ...sample.icon.logo, paths: [{ d }] } } });
  assert.equal(appEntrySchema.safeParse(withPath('M0 0L24 24Z')).success, true);
  // Markup or a reference smuggled into `d` never reaches a card.
  assert.equal(appEntrySchema.safeParse(withPath('M0 0"/><script>alert(1)</script>')).success, false);
  assert.equal(appEntrySchema.safeParse(withPath('url(https://example.com/x)')).success, false);
});

/** A PNG header of this side, padded to this many bytes: all the schema reads. */
function png(width: number, height = width, length = 64): Buffer {
  const bytes = Buffer.alloc(length);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  bytes.write('IHDR', 12, 'latin1');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

/** A WebP header of one of its three forms. */
function webp(chunk: 'VP8 ' | 'VP8L' | 'VP8X', side: number, flags = 0): Buffer {
  const bytes = Buffer.alloc(40);
  bytes.write('RIFF', 0, 'latin1');
  bytes.write('WEBP', 8, 'latin1');
  bytes.write(chunk, 12, 'latin1');
  if (chunk === 'VP8 ') {
    bytes.writeUIntBE(0x9d012a, 23, 3);
    bytes.writeUInt16LE(side, 26);
    bytes.writeUInt16LE(side, 28);
  } else if (chunk === 'VP8L') {
    bytes[20] = 0x2f;
    bytes.writeUInt32LE((side - 1) | ((side - 1) << 14), 21);
  } else {
    bytes[20] = flags;
    bytes.writeUIntLE(side - 1, 24, 3);
    bytes.writeUIntLE(side - 1, 27, 3);
  }
  return bytes;
}

test('an image is a small square PNG or WebP carried in the entry', () => {
  const sample = JSON.parse(readFileSync(join(DIR, 'cloudflare.json'), 'utf8')) as { icon: { monogram: string; color: string } };
  const { monogram, color } = sample.icon;
  const source = 'https://acme.com/icon.png';
  const accepts = (image: unknown) => appEntrySchema.safeParse({ ...sample, icon: { monogram, color, image } }).success;
  const of = (type: string, bytes: Buffer) => accepts({ type, data: bytes.toString('base64'), source });

  assert.equal(of('png', png(128)), true);
  for (const chunk of ['VP8 ', 'VP8L', 'VP8X'] as const) assert.equal(of('webp', webp(chunk, 128)), true, chunk);

  // Never an address to load from, whatever the key it hides under.
  assert.equal(accepts({ type: 'png', data: 'https://acme.com/icon.png', source }), false);
  assert.equal(accepts({ type: 'png', data: 'data:image/png;base64,AAAA', source }), false);
  assert.equal(accepts({ type: 'png', url: source, data: png(128).toString('base64'), source }), false);
  assert.equal(accepts({ type: 'png', data: png(128).toString('base64'), source: 'http://acme.com/icon.png' }), false);

  // The type is declared, and the bytes must bear it out.
  assert.equal(of('svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"/>')), false);
  assert.equal(of('png', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"/>')), false);
  assert.equal(of('gif', png(128)), false);
  assert.equal(of('webp', png(128)), false);
  assert.equal(of('png', webp('VP8L', 128)), false);
  assert.equal(of('webp', webp('VP8X', 128, 0x02)), false, 'animated');

  // Square, between 64 and 192 pixels, at most 24 KiB.
  assert.equal(of('png', png(128, 96)), false);
  assert.equal(of('png', png(63)), false);
  assert.equal(of('png', png(64)), true);
  assert.equal(of('png', png(192)), true);
  assert.equal(of('png', png(193)), false);
  assert.equal(of('png', png(128, 128, 24 * 1024)), true);
  assert.equal(of('png', png(128, 128, 24 * 1024 + 1)), false);

  // One mark: a logo and an image would leave the screen to choose.
  const logo = { viewBox: '0 0 24 24', paths: [{ d: 'M0 0L24 24Z' }], source };
  const image = { type: 'png', data: png(128).toString('base64'), source };
  assert.equal(appEntrySchema.safeParse({ ...sample, icon: { monogram, color, logo, image } }).success, false);
});

test('a declared palette is two to four hex colours, never a CSS value', () => {
  const sample = JSON.parse(readFileSync(join(DIR, files[0]!), 'utf8')) as Record<string, unknown>;
  const withPalette = (palette: unknown) => appEntrySchema.safeParse({ ...sample, palette }).success;
  assert.equal(withPalette(['#112233', '#445566']), true);
  for (const bad of [['#112233'], ['#112233', 'red'], ['#112233', 'url(x)'], ['#111111', '#222222', '#333333', '#444444', '#555555']]) {
    assert.equal(withPalette(bad), false, JSON.stringify(bad));
  }
  // Cloudflare's logo is orange alone: the violet of the brand is declared.
  assert.deepEqual(APP_CATALOG.find((e) => e.slug === 'cloudflare')?.palette, ['#5B2A9D', '#F38020', '#8B46D6']);
});

test('no entry carries a credential', () => {
  const credential = /(ghp_|github_pat_|glpat-|sk_live_|sk_test_|rk_live_|xox[abp]-|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{10,}\.|Bearer\s+[A-Za-z0-9._-]{12,})/;
  for (const file of files) {
    const raw = readFileSync(join(DIR, file), 'utf8');
    assert.doesNotMatch(raw, credential, `${file} looks like it holds a secret`);
    for (const entry of APP_CATALOG) {
      const query = new URL(entry.mcp.url).searchParams;
      assert.ok(![...query.keys()].some((k) => /key|token|secret/i.test(k)), `${entry.slug}: a secret in the endpoint's query`);
    }
  }
});

test('a server id stays a valid MCP id', () => {
  for (const entry of APP_CATALOG) assert.match(appServerId(entry.slug), /^[a-z0-9._-]+$/);
});
