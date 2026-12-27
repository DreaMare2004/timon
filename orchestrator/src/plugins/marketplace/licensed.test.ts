/**
 * The catalog under licence (`licensed.ts`): where the licence token may go
 * and when, what a refusal of the site means, and an archive that takes a
 * grant. The exchanges are the site's own (`fixtures/licensed-marketplace.json`).
 */
import '../../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { BRAND } = await import('../../brand.js');
const { ArchiveError } = await import('./archive.js');
const { CatalogError, MarketplaceClient } = await import('./client.js');
const { CatalogIndexPayloadSchema } = await import('./contract.js');
const { LicensedCatalog, isLicensedUrl, licensedArchive } = await import('./licensed.js');
const { ProDownloadError, TOKEN_MARGIN_SECONDS } = await import('./pro-download.js');
type ProLicence = import('./pro-download.js').ProLicence;

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const fixture = <T>(name: string): T => JSON.parse(readFileSync(join(fixtures, name), 'utf8')) as T;

type Exchange = {
  request: { method: string; path: string; headers: Record<string, string>; body?: unknown };
  response: { status: number; body?: unknown };
};
const { exchanges } = fixture<{ exchanges: Record<string, Exchange> }>('licensed-marketplace.json');
const exchange = (name: string): Exchange => exchanges[name] ?? assert.fail(`no exchange ${name}`);

const NOW = 1_800_000_000;
const ARCHIVE = Buffer.from('a reserved archive');
const ENTRY = {
  url: `${BRAND.catalogUrl}${exchange('archive').request.path}`,
  size: ARCHIVE.length,
  sha256: createHash('sha256').update(ARCHIVE).digest('hex'),
};
const GRANT = (exchange('grant').response.body as { grant: string }).grant;

/** A token the daemon only reads the expiry of. */
function token(lifetime: number, mark = 'first'): string {
  return `h.${Buffer.from(JSON.stringify({ exp: NOW + lifetime })).toString('base64url')}.signature-${mark}`;
}

type State = ReturnType<ProLicence['read']>;
type Held = { state: State; token: string | null; renewals: number };

function fakeLicence(opts: { state?: Partial<State>; token?: string | null; onRenew?: (held: Held) => void } = {}) {
  const held: Held = {
    state: { paid: true, lapse: null, offline: false, ...opts.state },
    token: opts.token === undefined ? token(3600) : opts.token,
    renewals: 0,
  };
  const licence: ProLicence = {
    read: () => held.state,
    token: () => held.token,
    renew: async () => { held.renewals += 1; opts.onRenew?.(held); },
  };
  return { held, licence };
}

type Sent = { url: string; method: string; authorization: string | null; grant: string | null; body: unknown };

/** The site, answering each request in turn; the last answer repeats. */
function fakeSite(...answers: Array<() => Response>) {
  const sent: Sent[] = [];
  const fetch = async (url: string, init: RequestInit): Promise<Response> => {
    const headers = new Headers(init.headers);
    sent.push({
      url, method: init.method ?? 'GET', authorization: headers.get('authorization'), grant: headers.get('x-timon-download-grant'),
      body: typeof init.body === 'string' ? JSON.parse(init.body) as unknown : undefined,
    });
    assert.equal(init.redirect, 'manual');
    return (answers[Math.min(sent.length, answers.length) - 1] ?? bytes)();
  };
  return { sent, fetch };
}
const bytes = (): Response => new Response(new Uint8Array(ARCHIVE));
const granted = (): Response => Response.json(exchange('grant').response.body);
const status = (code: number) => (): Response => new Response('{"error":"not_found","message":"Not found."}', { status: code });
const redirect = (location: string) => (): Response => new Response(null, { status: 302, headers: { location } });

function catalog(site: ReturnType<typeof fakeSite>, licence: ProLicence, opts: { origin?: string; allowed?: boolean } = {}) {
  return new LicensedCatalog({
    allowed: () => opts.allowed ?? true,
    catalog: () => opts.origin ?? BRAND.catalogUrl,
    licence,
    fetch: site.fetch,
    now: () => NOW,
  });
}

async function failure(promise: Promise<unknown>): Promise<string> {
  const error = await promise.then(() => assert.fail('expected a refusal'), (caught: unknown) => caught);
  assert.ok(error instanceof ProDownloadError || error instanceof CatalogError || error instanceof ArchiveError, String(error));
  assert.doesNotMatch(`${error.message}${error.stack ?? ''}`, /signature-|tmg_/, 'no credential in an error');
  return error.code;
}

test('only an archive of the official catalog under licence is one', () => {
  assert.deepEqual(licensedArchive(ENTRY.url), { pluginId: 'team-notes', version: '1.2.0' });
  for (const url of [
    'https://timon-ai.com.evil.example/api/v1/licensed/dl/team-notes/1.2.0.tgz',
    'http://timon-ai.com/api/v1/licensed/dl/team-notes/1.2.0.tgz',
    'https://a:b@timon-ai.com/api/v1/licensed/dl/team-notes/1.2.0.tgz',
    `${BRAND.catalogUrl}/api/v1/licensed/dl/../downloads/1.2.0.tgz`,
    `${BRAND.catalogUrl}/api/v1/licensed/dl/team-notes/1.2.0.tgz?x=1`,
    `${BRAND.catalogUrl}/api/v1/licensed/dl/team-notes/x/1.2.0.tgz`,
    `${BRAND.catalogUrl}/api/v1/licensed/media/team-notes/1.2.0.tgz`,
    `${BRAND.catalogUrl}/dl/team-notes/1.2.0.tgz`,
    'nonsense',
  ]) assert.equal(licensedArchive(url), null, url);
  assert.equal(isLicensedUrl('https://elsewhere.example/api/v1/licensed/catalog/index.json'), false);
});

test('an archive: a grant for that version, then the bytes against it, as the site expects both', async () => {
  const site = fakeSite(granted, bytes);
  assert.deepEqual(await catalog(site, fakeLicence().licence).archive(ENTRY), ARCHIVE);
  const authorization = `Bearer ${token(3600)}`;
  assert.deepEqual(site.sent, [
    { url: `${BRAND.catalogUrl}${exchange('grant').request.path}`, method: 'POST', authorization, grant: null, body: exchange('grant').request.body },
    { url: ENTRY.url, method: 'GET', authorization, grant: GRANT, body: undefined },
  ]);
});

test('the bytes are checked against the signed index, never against the grant', async () => {
  const site = fakeSite(granted, () => new Response(new Uint8Array(Buffer.from('another  archive!!'))));
  assert.equal(await failure(catalog(site, fakeLicence().licence).archive(ENTRY)), 'sha_mismatch');
  assert.equal(site.sent.length, 2, 'altered bytes are not asked for again');
});

test('neither the token nor the grant follows a redirect', async () => {
  for (const location of ['https://storage.example.net/x.tgz', `${BRAND.catalogUrl}/elsewhere.tgz`]) {
    const site = fakeSite(granted, redirect(location));
    assert.equal(await failure(catalog(site, fakeLicence().licence).archive(ENTRY)), 'redirect');
    assert.equal(site.sent.length, 2);
    const index = fakeSite(redirect(location));
    assert.equal(await failure(catalog(index, fakeLicence().licence).get('/api/v1/licensed/catalog/index.json', 1000)), 'redirect');
    assert.equal(index.sent.length, 1);
  }
});

test('another catalog, or an archive elsewhere, never receives the token', async () => {
  for (const [origin, url] of [
    ['https://catalog.corp.example', ENTRY.url],
    ['https://catalog.corp.example', 'https://catalog.corp.example/dl/team-notes/1.2.0.tgz'],
    [BRAND.catalogUrl, 'https://cdn.example.net/team-notes.tgz'],
    [BRAND.catalogUrl, `${BRAND.catalogUrl}/dl/team-notes/1.2.0.tgz`],
  ] as const) {
    const site = fakeSite(bytes);
    await catalog(site, fakeLicence().licence, { origin }).archive({ ...ENTRY, url });
    assert.deepEqual(site.sent.map((r) => [r.authorization, r.grant]), [[null, null]], url);
  }
  const site = fakeSite(bytes);
  const corporate = catalog(site, fakeLicence().licence, { origin: 'https://catalog.corp.example' });
  assert.equal(corporate.access(), 'closed');
  assert.equal(await failure(corporate.get('/api/v1/licensed/catalog/index.json', 1000)), 'not_found');
  assert.deepEqual(site.sent, []);
});

test('without paid rights, or offline, nothing is requested', async () => {
  for (const [state, code, access] of [
    [{ paid: false }, 'license_required', 'closed'],
    [{ paid: false, lapse: 'refused' as const }, 'license_inactive', 'closed'],
    [{ paid: false, lapse: 'offline' as const }, 'license_unreachable', 'waiting'],
  ] as const) {
    const site = fakeSite(bytes);
    const closed = catalog(site, fakeLicence({ state }).licence);
    assert.equal(closed.access(), access);
    assert.equal(await failure(closed.archive(ENTRY)), code);
    assert.deepEqual(site.sent, []);
  }
  const site = fakeSite(bytes);
  assert.equal(await failure(catalog(site, fakeLicence().licence, { allowed: false }).archive(ENTRY)), 'offline');
  assert.equal(await failure(catalog(site, fakeLicence().licence, { allowed: false }).get('/api/v1/licensed/catalog/index.json', 1000)), 'offline');
  assert.deepEqual(site.sent, []);
});

test('a token about to expire is renewed before it is presented', async () => {
  const site = fakeSite(granted, bytes);
  const { held, licence } = fakeLicence({ token: token(TOKEN_MARGIN_SECONDS - 1), onRenew: (l) => { l.token = token(3600, 'renewed'); } });
  await catalog(site, licence).archive(ENTRY);
  assert.equal(held.renewals, 1);
  assert.deepEqual([...new Set(site.sent.map((r) => r.authorization))], [`Bearer ${token(3600, 'renewed')}`]);

  const unreached = fakeSite(granted, bytes);
  assert.equal(await failure(catalog(unreached, fakeLicence({ token: token(-1) }).licence).archive(ENTRY)), 'license_unreachable');
  assert.deepEqual(unreached.sent, []);
});

test('a 404 is asked again once with a fresh token, then believed', async () => {
  const late = fakeSite(status(404), granted, bytes);
  const first = fakeLicence({ onRenew: (l) => { l.token = token(3600, 'renewed'); } });
  assert.deepEqual(await catalog(late, first.licence).archive(ENTRY), ARCHIVE);

  const refused = fakeSite(status(404));
  const second = fakeLicence({ onRenew: (l) => { l.token = token(3600, 'renewed'); } });
  assert.equal(await failure(catalog(refused, second.licence).archive(ENTRY)), 'not_entitled');
  assert.equal(refused.sent.length, 2);

  // Revoked meanwhile: the renewal says so, and the site is not asked again.
  const revoked = fakeSite(status(404));
  const third = fakeLicence({ onRenew: (l) => { l.state = { paid: false, lapse: 'refused', offline: false }; } });
  assert.equal(await failure(catalog(revoked, third.licence).archive(ENTRY)), 'license_inactive');
  assert.equal(revoked.sent.length, 1);

  // The licensing service does not answer: the 404 may only mean "expired".
  const offline = fakeSite(status(404));
  const fourth = fakeLicence({ onRenew: (l) => { l.state = { ...l.state, offline: true }; } });
  assert.equal(await failure(catalog(offline, fourth.licence).archive(ENTRY)), 'license_unreachable');
});

test('an outage or a limit is not a refusal; a spent grant is replaced once', async () => {
  for (const code of [429, 503]) {
    const site = fakeSite(status(code));
    assert.equal(await failure(catalog(site, fakeLicence().licence).archive(ENTRY)), 'not_configured');
    assert.equal(site.sent.length, 1);
    assert.equal(await failure(catalog(fakeSite(status(code)), fakeLicence().licence).get('/api/v1/licensed/catalog/index.json', 1000)), 'http_status');
  }
  const again = fakeSite(granted, status(503), granted, bytes);
  assert.deepEqual(await catalog(again, fakeLicence().licence).archive(ENTRY), ARCHIVE);
  const never = fakeSite(granted, status(404), granted, status(404));
  assert.equal(await failure(catalog(never, fakeLicence().licence).archive(ENTRY)), 'http_status');
  assert.equal(never.sent.length, 4);
});

test('the client reads pages, images and revocations under licence when told to', async () => {
  const site = fakeSite(() => Response.json(exchange('card').response.body));
  const anonymous: string[] = [];
  const client = new MarketplaceClient({
    baseUrl: () => BRAND.catalogUrl,
    allowed: () => true,
    licensed: catalog(site, fakeLicence().licence),
    fetch: async (url, init) => {
      assert.equal(new Headers(init.headers).get('authorization'), null);
      anonymous.push(url);
      return new Response('{}', { status: 404 });
    },
  });
  const page = await client.plugin('team-notes', true);
  assert.equal(page.label, 'Team notes');
  assert.equal(site.sent[0]?.url, `${BRAND.catalogUrl}${exchange('card').request.path}`);
  await client.media(page.cover ?? '', 10_000);
  assert.equal(site.sent[1]?.url, `${BRAND.catalogUrl}${exchange('image').request.path}`);
  assert.deepEqual(anonymous, []);

  await assert.rejects(client.plugin('team-notes'), (error) => error instanceof CatalogError && error.code === 'not_found');
  assert.deepEqual(anonymous, [`${BRAND.catalogUrl}/api/v1/plugins/team-notes`]);

  // A licence that opens nothing leaves the public list.
  const closed = new MarketplaceClient({
    baseUrl: () => BRAND.catalogUrl, allowed: () => true, licensed: catalog(fakeSite(status(404)), fakeLicence().licence),
    fetch: async (url) => new Response(url.endsWith('/api/v1/catalog/revocations.json') ? 'public list' : '', { status: 200 }),
  });
  assert.equal(await closed.revocations(), 'public list');
});

test('the signed index marks a Pro plugin; an unknown tier is read as absent', () => {
  const envelope = fixture<{ payload: string }>('catalog-index.json');
  const payload = JSON.parse(Buffer.from(envelope.payload, 'base64').toString('utf8')) as { plugins: Array<Record<string, unknown>> };
  assert.deepEqual(CatalogIndexPayloadSchema.parse(payload).plugins.filter((plugin) => plugin.access === 'pro').map((plugin) => plugin.id), ['multi-user']);
  const unknown = CatalogIndexPayloadSchema.parse({ ...payload, plugins: payload.plugins.map((plugin) => ({ ...plugin, access: 'gold' })) });
  assert.deepEqual(unknown.plugins.map((plugin) => plugin.access), unknown.plugins.map(() => undefined));
});
