// The registry tool of the Apps catalogue, without the network: the
// "official" rule, the drafts it proposes, the drift it reports, the cursor it
// follows. The live calls (check, probe) are a maintainer's gesture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  driftOf, evidenceProblems, githubNamespace, hostedByNamespace, httpRemotes, namesAddress, namespaceDomain,
  probeEntry, proposalFrom, readCatalog, registryServers, usableEndpoint,
} from './mcp-apps-catalog.mjs';

test('a namespace reads as its domain; a GitHub namespace has none', () => {
  assert.equal(namespaceDomain('com.figma.mcp/mcp'), 'mcp.figma.com');
  assert.equal(namespaceDomain('app.linear/linear'), 'linear.app');
  assert.equal(namespaceDomain('io.github.getsentry/sentry-mcp'), null);
  assert.equal(githubNamespace('io.github.getsentry/sentry-mcp'), 'getsentry');
  assert.equal(namespaceDomain('no-slash'), null);
});

test('official by domain: the endpoint is on the proven domain, never on a shared host', () => {
  assert.equal(hostedByNamespace('app.linear/linear', 'https://mcp.linear.app/mcp'), true);
  assert.equal(hostedByNamespace('com.figma.mcp/mcp', 'https://mcp.figma.com/mcp'), true);
  // `app.vercel.x` proves x.vercel.app — someone's app, not Vercel.
  assert.equal(hostedByNamespace('app.vercel.stripecheckup/stripecheckup', 'https://stripecheckup.vercel.app/api/mcp'), false);
  assert.equal(hostedByNamespace('com.trycloudflare.foo/bar', 'https://foo.trycloudflare.com/mcp'), false);
  // A proven domain does not vouch for a third party's host.
  assert.equal(hostedByNamespace('com.example/mcp', 'https://gateway.other.example/mcp'), false);
  assert.equal(hostedByNamespace('com.example/mcp', 'http://mcp.example.com/mcp'), false);
  assert.equal(hostedByNamespace('com.neon/mcp', 'https://mcp.neon.tech/mcp'), false, 'another domain of the publisher needs a documented proof');
});

test('an endpoint that is a template or carries a secret in its query is not usable', () => {
  assert.equal(usableEndpoint('https://mcp.example.com/mcp'), true);
  assert.equal(usableEndpoint('https://huggingface.co/mcp?login'), true);
  assert.equal(usableEndpoint('https://nordic.example/mcp/stripe/{token}'), false);
  assert.equal(usableEndpoint('https://mcp.example.com/mcp?api_key=x'), false);
});

test('streamable-http comes before sse', () => {
  const remotes = httpRemotes({ remotes: [{ type: 'sse', url: 'https://a/sse' }, { type: 'streamable-http', url: 'https://a/mcp' }, { type: 'stdio' }] });
  assert.deepEqual(remotes.map((r) => r.url), ['https://a/mcp', 'https://a/sse']);
});

test('a proposal is a draft to complete, only for an official server', () => {
  assert.equal(proposalFrom({ name: 'app.vercel.x/x', remotes: [{ type: 'streamable-http', url: 'https://x.vercel.app/mcp' }] }), null);
  const draft = proposalFrom({
    name: 'com.acme/mcp', title: 'Acme', description: 'Acme tools',
    remotes: [{ type: 'streamable-http', url: 'https://mcp.acme.com/mcp', headers: [{ name: 'X-Api-Key' }] }],
  }, '2026-11-04');
  assert.equal(draft.slug, 'acme');
  assert.equal(draft.category, 'TODO');
  assert.equal(draft.auth.type, 'key');
  assert.equal(draft.auth.header, 'X-Api-Key');
  assert.deepEqual(draft.registry, { name: 'com.acme/mcp', proof: 'domain' });
});

test('drift: a server gone, an endpoint removed, a proof that no longer holds', () => {
  const entry = { mcp: { url: 'https://mcp.acme.com/mcp' }, registry: { name: 'com.acme/mcp', proof: 'domain' } };
  const record = (urls, status = 'active') => ({
    server: { name: 'com.acme/mcp', remotes: urls.map((url) => ({ type: 'streamable-http', url })) },
    _meta: { 'io.modelcontextprotocol.registry/official': { status } },
  });
  assert.deepEqual(driftOf(entry, record(['https://mcp.acme.com/mcp'])), []);
  assert.equal(driftOf(entry, null).length, 1);
  assert.match(driftOf(entry, record(['https://mcp.acme.com/v2'])).join(), /not among its remotes/);
  assert.match(driftOf(entry, record(['https://mcp.acme.com/mcp'], 'deprecated')).join(), /deprecated/);
  const moved = { ...entry, mcp: { url: 'https://acme.vercel.app/mcp' } };
  assert.match(driftOf(moved, record(['https://acme.vercel.app/mcp'])).join(), /not hosted on the namespace domain/);
  const documented = { ...entry, registry: { name: 'io.github.acme/mcp', proof: 'documented', evidence: 'https://acme.com/docs/mcp' } };
  assert.deepEqual(driftOf(documented, record(['https://mcp.acme.com/mcp'])), []);
});

const published = (evidence, extra = {}) => ({
  mcp: { url: 'https://mcp.acme.io/mcp' },
  links: { website: 'https://www.acme.com' },
  auth: { type: 'none' },
  registry: { proof: 'publisher', evidence },
  ...extra,
});

test('proof "publisher": the evidence is on the publisher\'s website or endpoint domain', () => {
  for (const page of ['https://acme.com/mcp', 'https://docs.acme.com/mcp', 'https://www.acme.com/docs', 'https://developers.acme.io/mcp']) {
    assert.deepEqual(evidenceProblems(published(page)), [], page);
  }
  for (const page of [
    'https://acme.org/mcp', 'https://evil-acme.com/mcp', 'https://acme.com.evil.test/mcp',
    'https://mcp.so/server/acme', 'https://glama.ai/mcp/acme', 'https://github.com/acme/mcp',
    'https://acme.github.io/mcp', 'https://acme.gitbook.io/docs', 'http://acme.com/mcp', 'not a url', undefined,
  ]) {
    assert.notDeepEqual(evidenceProblems(published(page)), [], String(page));
  }
  // A forge is a publisher too: its own documentation host is not user content.
  const forge = published('https://docs.github.com/mcp', { mcp: { url: 'https://api.github.com/mcp' }, links: { website: 'https://github.com' } });
  assert.deepEqual(evidenceProblems(forge), []);
  // A website on a forge or a shared host never widens what counts as the publisher's.
  assert.notDeepEqual(evidenceProblems(published('https://github.com/x/y', { links: { website: 'https://github.com/acme' } })), []);
  assert.notDeepEqual(evidenceProblems(published('https://x.vercel.app/', { links: { website: 'https://vercel.app' } })), []);
});

test('proof "publisher": no shared endpoint, no registry name, and no call to the registry', () => {
  const shared = published('https://acme.com/mcp', { mcp: { url: 'https://acme.vercel.app/mcp' } });
  assert.match(evidenceProblems(shared).join(), /shared host/);
  const named = published('https://acme.com/mcp', { registry: { proof: 'publisher', evidence: 'https://acme.com/mcp', name: 'com.acme/mcp' } });
  assert.match(evidenceProblems(named).join(), /no registry name/);
  assert.deepEqual(driftOf(published('https://acme.com/mcp'), null), []);
});

test('an evidence page gives the whole address, not only a host', () => {
  const url = 'https://mcp.acme.io/mcp';
  assert.equal(namesAddress('Add https://mcp.acme.io/mcp to your client.', url), true);
  assert.equal(namesAddress('{"url":"https:\\/\\/mcp.acme.io\\/mcp\\/"}', url), true);
  for (const page of ['mcp.acme.io', 'https://mcp.acme.io/mcp-docs', 'https://evil-mcp.acme.io/mcp', 'https://mcp.acme.io/v2/mcp']) {
    assert.equal(namesAddress(page, url), false, page);
  }
  assert.equal(namesAddress('see https://mcp.acme.io.', 'https://mcp.acme.io'), true);
  assert.equal(namesAddress('see https://mcp.acme.io.evil.test', 'https://mcp.acme.io'), false);
});

test('probe reads the evidence of a "publisher" entry, and follows no redirect off the publisher', async (t) => {
  const entry = published('https://acme.com/mcp');
  const answer = (body, url) => ({ ok: true, status: 200, url, text: async () => body, headers: new Headers() });
  let page = answer('Connect to https://mcp.acme.io/mcp', 'https://acme.com/mcp');
  t.mock.method(globalThis, 'fetch', async (asked) => (asked === entry.registry.evidence ? page : answer('', asked)));
  assert.equal((await probeEntry(entry)).ok, true);
  page = answer('Nothing here', 'https://acme.com/mcp');
  assert.match((await probeEntry(entry)).detail, /does not give the address/);
  page = answer('https://mcp.acme.io/mcp', 'https://mcp.so/server/acme');
  assert.match((await probeEntry(entry)).detail, /not a page of the publisher/);
});

test('probe finds the OAuth metadata the daemon would: the path\'s own before the origin\'s', async (t) => {
  const answers = {
    'https://acme.com/.well-known/oauth-protected-resource/mcp': { authorization_servers: ['https://auth.acme.com'] },
    'https://auth.acme.com/.well-known/oauth-authorization-server': {
      authorization_endpoint: 'https://auth.acme.com/a', token_endpoint: 'https://auth.acme.com/t', registration_endpoint: 'https://auth.acme.com/r',
    },
  };
  t.mock.method(globalThis, 'fetch', async (asked) => (answers[asked]
    ? { ok: true, status: 200, json: async () => answers[asked], headers: new Headers() }
    : { ok: false, status: asked.endsWith('/mcp') ? 401 : 404, headers: new Headers() }));
  const result = await probeEntry({ mcp: { url: 'https://acme.com/mcp' }, auth: { type: 'oauth' }, registry: { proof: 'domain' } });
  assert.equal(result.ok, true, result.detail);
});

test('the registry is read to the end of its cursor', async () => {
  const pages = {
    '': { servers: [{ server: { name: 'a/1' } }], metadata: { nextCursor: 'c1' } },
    c1: { servers: [{ server: { name: 'b/2' } }], metadata: {} },
  };
  const asked = [];
  const fetcher = async (url) => {
    const cursor = new URL(url).searchParams.get('cursor') ?? '';
    asked.push(new URL(url).searchParams.get('version'));
    return pages[cursor];
  };
  const names = [];
  for await (const item of registryServers({ fetcher })) names.push(item.server.name);
  assert.deepEqual(names, ['a/1', 'b/2']);
  assert.deepEqual(asked, ['latest', 'latest']);
});

test('every reviewed entry holds its own proof', () => {
  const catalog = readCatalog();
  assert.ok(catalog.length >= 15);
  for (const { file, entry } of catalog) {
    const self = { server: { name: entry.registry.name, remotes: [{ type: 'streamable-http', url: entry.mcp.url }] } };
    assert.deepEqual(driftOf(entry, self), [], file);
  }
});
