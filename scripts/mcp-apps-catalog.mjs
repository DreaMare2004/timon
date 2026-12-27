#!/usr/bin/env node
// The Apps catalogue (`plugins/mcp-apps`) against the official MCP registry.
//
// The entries Timon ships are data reviewed by hand, one JSON file per
// publisher (plugins/mcp-apps/src/catalog/). This tool
// never writes there: it reads the registry and tells a maintainer what to
// review, what drifted, and whether each endpoint still answers.
//
// Usage:
//   node scripts/mcp-apps-catalog.mjs propose --search <term> [--out <dir>] [--limit <n>]
//                                                             # candidates, into a scratch folder
//   node scripts/mcp-apps-catalog.mjs check                   # reviewed entries vs their proof (exit 1 on drift)
//   node scripts/mcp-apps-catalog.mjs probe [slug…]           # live auth probe of the reviewed entries (exit 1 on failure)
//
// "Official" (docs/MCP-APPS.md §2): the registry verifies a namespace by DNS or
// HTTP proof of its domain (`com.sentry/…`), or by GitHub proof of an
// organisation (`io.github.getsentry/…`). An automatic proposal needs the
// domain proof AND an endpoint hosted on that domain, never on a shared host
// (`*.vercel.app` proves the app's author, not Vercel). Anything else — a
// GitHub namespace, an endpoint on another domain of the publisher — is only
// accepted on an entry that says so (`registry.proof: "documented"`) and names
// a page of the publisher that gives the endpoint (`registry.evidence`), which
// `probe` reads again. A server the registry does not list is accepted on
// `registry.proof: "publisher"`: no registry name, and an evidence page on the
// publisher's own website or endpoint domain (`evidenceProblems`), which gives
// the endpoint's full address.
//
// No npm dependency on purpose: Node's fetch, fs and path only, so the tool
// runs the same on the three OSes and in a bare CI image.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const CATALOG_DIR = join(ROOT, 'plugins', 'mcp-apps', 'src', 'catalog');
export const REGISTRY = 'https://registry.modelcontextprotocol.io/v0/servers';

/**
 * Suffixes under which anyone can publish: a namespace there proves who owns
 * one app, not the platform. Checked on the namespace domain and on the
 * endpoint host alike.
 */
export const SHARED_HOST_SUFFIXES = Object.freeze([
  'vercel.app', 'netlify.app', 'workers.dev', 'pages.dev', 'trycloudflare.com', 'onrender.com',
  'up.railway.app', 'railway.app', 'herokuapp.com', 'fly.dev', 'github.io', 'gitlab.io', 'run.app',
  'appspot.com', 'azurewebsites.net', 'amazonaws.com', 'cloudfront.net', 'ngrok.io', 'ngrok-free.app',
  'deno.dev', 'replit.app', 'repl.co', 'glitch.me', 'smithery.ai', 'apify.actor', 'mcp-use.com',
]);

/** `com.figma.mcp/mcp` → `mcp.figma.com`; `null` for a GitHub namespace or a malformed name. */
export function namespaceDomain(name) {
  if (typeof name !== 'string') return null;
  const slash = name.indexOf('/');
  if (slash <= 0) return null;
  const ns = name.slice(0, slash).toLowerCase();
  if (ns.startsWith('io.github.')) return null;
  const labels = ns.split('.');
  if (labels.length < 2 || labels.some((l) => !/^[a-z0-9-]+$/.test(l))) return null;
  return labels.reverse().join('.');
}

/** `io.github.getsentry/sentry-mcp` → `getsentry`; `null` otherwise. */
export function githubNamespace(name) {
  const m = /^io\.github\.([A-Za-z0-9-]+)\//.exec(typeof name === 'string' ? name : '');
  return m ? m[1] : null;
}

function isUnder(host, domain) {
  return host === domain || host.endsWith('.' + domain);
}

export function isSharedHost(host) {
  return SHARED_HOST_SUFFIXES.some((s) => isUnder(host, s));
}

/** Directories and package indexes: what they say of a publisher is not the publisher saying it. */
const THIRD_PARTY_SITES = Object.freeze([
  'mcp.so', 'glama.ai', 'pulsemcp.com', 'mcpservers.org', 'mcpmarket.com', 'smithery.ai',
  'modelcontextprotocol.io', 'npmjs.com', 'pypi.org', 'gitbook.io', 'mintlify.app', 'readme.io',
]);
/** The code forges' user content: any account can write there. Their `docs.` hosts are their own. */
const USER_CONTENT_HOSTS = Object.freeze(['github.com', 'gist.github.com', 'gitlab.com']);

function httpsHost(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** The domains an entry says its publisher holds: its website's and its endpoint's. */
function publisherDomains(entry) {
  return [[entry.links?.website, /^www\./], [entry.mcp?.url, /^(?:www|mcp|api)\./]].flatMap(([url, service]) => {
    const host = httpsHost(url);
    if (!host) return [];
    const parent = host.replace(service, '');
    const domain = parent.includes('.') ? parent : host;
    return isSharedHost(domain) ? [] : [domain];
  });
}

/**
 * Why an entry of proof `publisher` does not hold; empty when it does. `page`
 * is its evidence, or the address that evidence redirected to.
 */
export function evidenceProblems(entry, page = entry.registry?.evidence) {
  const problems = [];
  if (entry.registry?.name !== undefined) problems.push('proof "publisher" takes no registry name');
  const endpoint = httpsHost(entry.mcp?.url);
  if (!endpoint) problems.push(`${entry.mcp?.url} is not an https endpoint`);
  else if (isSharedHost(endpoint)) problems.push(`${endpoint} is a shared host`);
  const host = httpsHost(page);
  if (!host) return [...problems, 'proof "publisher" without an https evidence page'];
  if (USER_CONTENT_HOSTS.includes(host) || isSharedHost(host) || THIRD_PARTY_SITES.some((s) => isUnder(host, s))) {
    problems.push(`evidence on ${host} is not a page of the publisher`);
  } else if (!publisherDomains(entry).some((domain) => isUnder(host, domain))) {
    problems.push(`evidence on ${host} is on neither the website's domain nor the endpoint's`);
  }
  return problems;
}

/** Whether `page` gives the endpoint's address, host and path, and not a longer one. */
export function namesAddress(page, url) {
  const u = new URL(url);
  const address = `${u.host}${u.pathname}`.replace(/\/+$/, '');
  // Pages often hold their examples as JSON or as entities.
  const text = page.replaceAll('\\/', '/').replaceAll('&#x2F;', '/').replaceAll('&#47;', '/');
  const escaped = address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z0-9.-])${escaped}(?![A-Za-z0-9_-]|\\.[A-Za-z0-9])`, 'i').test(text);
}

/**
 * Whether `url` is hosted by the publisher that proved `name`'s domain. A
 * subdomain counts both ways (`com.figma.mcp` hosted on `mcp.figma.com`,
 * `app.linear` hosted on `mcp.linear.app`): one is a subdomain of the other.
 */
export function hostedByNamespace(name, url) {
  const domain = namespaceDomain(name);
  if (!domain || isSharedHost(domain)) return false;
  let host;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  if (isSharedHost(host)) return false;
  return isUnder(host, domain) || isUnder(domain, host);
}

/** The http remotes of a registry server, streamable-http first. */
export function httpRemotes(server) {
  const remotes = Array.isArray(server?.remotes) ? server.remotes : [];
  return remotes
    .filter((r) => r && (r.type === 'streamable-http' || r.type === 'sse') && typeof r.url === 'string')
    .sort((a, b) => (a.type === b.type ? 0 : a.type === 'streamable-http' ? -1 : 1));
}

/** A URL template (`{token}`) or a secret in the query cannot be a catalogue endpoint. */
export function usableEndpoint(url) {
  if (/[{}]/.test(url)) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ![...u.searchParams.keys()].some((k) => /key|token|secret/i.test(k));
  } catch {
    return false;
  }
}

/**
 * A draft entry for a maintainer to complete; `null` when the server is not
 * official by the domain rule. Every `TODO` must be replaced, and the entry
 * probed, before it is copied into the catalogue: the schema refuses `TODO`
 * as a category and an empty example list.
 */
export function proposalFrom(server, today = new Date().toISOString().slice(0, 10)) {
  const remote = httpRemotes(server).find((r) => usableEndpoint(r.url) && hostedByNamespace(server.name, r.url));
  if (!remote) return null;
  const headers = (Array.isArray(remote.headers) ? remote.headers : []).map((h) => h?.name).filter(Boolean);
  const domain = namespaceDomain(server.name);
  const slug = domain.split('.').slice(-2, -1)[0];
  return {
    slug,
    name: server.title || slug,
    publisher: server.title || slug,
    category: 'TODO',
    tagline: { en: server.description || '', fr: 'TODO' },
    description: { en: server.description || '', fr: 'TODO' },
    examples: { en: [], fr: [] },
    mcp: { url: remote.url, transport: remote.type },
    auth: headers.length
      ? { type: 'key', header: headers[0], prefix: '', help_url: 'TODO', label: { en: 'TODO', fr: 'TODO' } }
      : { type: 'oauth' },
    links: { website: server.websiteUrl || `https://${domain}`, privacy: 'TODO', terms: 'TODO' },
    registry: { name: server.name, proof: 'domain' },
    icon: { monogram: slug.slice(0, 2).replace(/^./, (c) => c.toUpperCase()), color: '#64748B' },
    reviewed: { on: today, probe: 'TODO: node scripts/mcp-apps-catalog.mjs probe ' + slug },
  };
}

/** Every reviewed entry, as parsed JSON with its file name. */
export function readCatalog(dir = CATALOG_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => ({ file, entry: JSON.parse(readFileSync(join(dir, file), 'utf8')) }));
}

async function fetchJson(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

/** The latest version of every registry server, following the cursor to the end. */
export async function* registryServers({ search, fetcher = fetchJson } = {}) {
  let cursor = null;
  for (;;) {
    const u = new URL(REGISTRY);
    u.searchParams.set('limit', '100');
    u.searchParams.set('version', 'latest');
    if (search) u.searchParams.set('search', search);
    if (cursor) u.searchParams.set('cursor', cursor);
    const page = await fetcher(u.toString());
    for (const item of page.servers ?? []) yield item;
    cursor = page.metadata?.nextCursor ?? null;
    if (!cursor) return;
  }
}

/** The registry record of one name, or `null`. */
async function registryRecord(name, fetcher) {
  for await (const item of registryServers({ search: name, fetcher })) {
    if (item.server?.name === name) return item;
  }
  return null;
}

/**
 * What changed between a reviewed entry and the registry: the server is gone or
 * deleted, the endpoint left its remotes, or its proof no longer holds. An
 * entry of proof `publisher` has no record: only its evidence is judged.
 */
export function driftOf(entry, record) {
  if (entry.registry.proof === 'publisher') return evidenceProblems(entry);
  const problems = [];
  if (!record) return [`${entry.registry.name} is no longer in the registry`];
  const status = record._meta?.['io.modelcontextprotocol.registry/official']?.status;
  if (status && status !== 'active') problems.push(`registry status is ${status}`);
  const remotes = httpRemotes(record.server).map((r) => r.url);
  if (!remotes.includes(entry.mcp.url)) problems.push(`${entry.mcp.url} is not among its remotes (${remotes.join(', ') || 'none'})`);
  if (entry.registry.proof === 'domain' && !hostedByNamespace(entry.registry.name, entry.mcp.url)) {
    problems.push(`${entry.mcp.url} is not hosted on the namespace domain of ${entry.registry.name}`);
  }
  if (entry.registry.proof === 'documented' && !/^https:\/\//.test(entry.registry.evidence ?? '')) {
    problems.push('proof "documented" without an https evidence page');
  }
  if (entry.registry.proof !== 'domain' && entry.registry.proof !== 'documented') {
    problems.push(`unknown proof ${entry.registry.proof}`);
  }
  return problems;
}

const INITIALIZE = JSON.stringify({
  jsonrpc: '2.0', id: 1, method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'timon', version: '0' } },
});

async function safeJson(url) {
  try {
    return await fetchJson(url, { headers: { accept: 'application/json' } });
  } catch {
    return null;
  }
}

function asMetadataUrl(issuer) {
  const u = new URL(issuer);
  return `${u.origin}/.well-known/oauth-authorization-server${u.pathname.replace(/\/$/, '')}`;
}

/**
 * The same discovery as the daemon's `discoverOAuth` (orchestrator/src/oauth.ts),
 * step for step, so that a pass here means "Connect" can work there; plus the
 * one thing the daemon then needs and cannot do without, dynamic registration.
 */
export async function probeEntry(entry) {
  const proof = entry.registry?.proof;
  if (proof === 'documented' || proof === 'publisher') {
    if (proof === 'publisher') {
      const problems = evidenceProblems(entry);
      if (problems.length) return { ok: false, detail: problems.join('; ') };
    }
    const host = new URL(entry.mcp.url).host;
    let page = '';
    let landed = entry.registry.evidence;
    try {
      const r = await fetch(entry.registry.evidence, { headers: { 'user-agent': 'Mozilla/5.0 (timon catalogue probe)' }, signal: AbortSignal.timeout(20_000) });
      page = r.ok ? await r.text() : '';
      landed = r.url || landed;
    } catch { /* reported below */ }
    if (proof === 'publisher') {
      // A redirect off the publisher's site would leave the proof to whoever it leads to.
      const problems = evidenceProblems(entry, landed);
      if (problems.length) return { ok: false, detail: problems.join('; ') };
      if (!namesAddress(page, entry.mcp.url)) return { ok: false, detail: `evidence ${entry.registry.evidence} does not give the address ${entry.mcp.url}` };
    } else if (!page.includes(host)) {
      return { ok: false, detail: `evidence ${entry.registry.evidence} does not name ${host}` };
    }
  }
  return probeEndpoint(entry);
}

async function probeEndpoint(entry) {
  const url = entry.mcp.url;
  let first;
  try {
    first = await fetch(url, {
      method: 'POST',
      headers: { accept: 'application/json,text/event-stream', 'content-type': 'application/json' },
      body: INITIALIZE,
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    return { ok: false, detail: `unreachable: ${e.message}` };
  }
  if (entry.auth.type === 'none') {
    return first.ok ? { ok: true, detail: `initialize → ${first.status}` } : { ok: false, detail: `initialize → ${first.status}` };
  }
  if (entry.auth.type === 'key') {
    return first.status === 401 || first.status === 403
      ? { ok: true, detail: `refuses an anonymous call (${first.status}), a key is expected` }
      : { ok: false, detail: `anonymous initialize → ${first.status}, expected 401/403` };
  }
  const origin = new URL(url).origin;
  const issuers = [];
  const hint = first.status === 401 ? /resource_metadata="([^"]+)"/i.exec(first.headers.get('www-authenticate') || '')?.[1] : undefined;
  if (hint) {
    const rmd = await safeJson(hint);
    for (const as of Array.isArray(rmd?.authorization_servers) ? rmd.authorization_servers : []) issuers.push(asMetadataUrl(as));
  }
  if (!issuers.length) {
    // The metadata of this very path comes before the origin's.
    const { pathname } = new URL(url);
    const wellKnown = origin + '/.well-known/oauth-protected-resource';
    for (const candidate of pathname === '/' ? [wellKnown] : [wellKnown + pathname, wellKnown]) {
      const rmd = await safeJson(candidate);
      for (const as of Array.isArray(rmd?.authorization_servers) ? rmd.authorization_servers : []) issuers.push(asMetadataUrl(as));
      if (issuers.length || rmd?.resource) break;
    }
  }
  if (!issuers.length) issuers.push(origin + '/.well-known/oauth-authorization-server');
  for (const metaUrl of issuers) {
    const md = await safeJson(metaUrl);
    if (typeof md?.authorization_endpoint !== 'string' || typeof md?.token_endpoint !== 'string') continue;
    if (typeof md.registration_endpoint !== 'string') {
      return { ok: false, detail: `${metaUrl}: no registration_endpoint (dynamic client registration unavailable)` };
    }
    return { ok: true, detail: `first call → ${first.status}, metadata ${metaUrl}, registration ${md.registration_endpoint}` };
  }
  return { ok: false, detail: `no OAuth metadata (first call → ${first.status}, tried ${issuers.join(', ')})` };
}

function argValue(args, flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

async function propose(args) {
  // Tens of thousands of registry servers pass the domain rule (any company
  // publishing under its own domain does): without a search term the folder
  // would be unreadable, so one is required.
  const search = argValue(args, '--search');
  if (!search) {
    console.error('propose needs --search <term> (a publisher or product name)');
    process.exitCode = 2;
    return;
  }
  const limit = Number(argValue(args, '--limit') ?? 50);
  const out = resolve(argValue(args, '--out') ?? join(tmpdir(), 'timon-mcp-apps-proposals'));
  const catalog = readCatalog();
  const reviewed = new Set(catalog.map(({ entry }) => entry.registry?.name));
  // An entry of proof `publisher` has no registry name: its address says it is there.
  const reviewedUrls = new Set(catalog.map(({ entry }) => entry.mcp?.url));
  const reviewedSlugs = new Set(catalog.map(({ entry }) => entry.slug));
  mkdirSync(out, { recursive: true });
  let seen = 0;
  let written = 0;
  for await (const item of registryServers({ search })) {
    if (written >= limit) break;
    seen++;
    if (reviewed.has(item.server?.name)) continue;
    const draft = proposalFrom(item.server);
    if (!draft || reviewedUrls.has(draft.mcp.url)) continue;
    if (item._meta?.['io.modelcontextprotocol.registry/official']?.status === 'deleted') continue;
    const file = join(out, `${draft.slug}${reviewedSlugs.has(draft.slug) ? '.candidate' : ''}.json`);
    // A draft in the scratch folder may have been edited: same rule as the catalogue.
    if (existsSync(file)) continue;
    writeFileSync(file, JSON.stringify(draft, null, 2) + '\n');
    written++;
  }
  console.log(`${seen} registry servers read, ${written} new proposals in ${out}`);
  console.log('Review one, complete it (texts, category, links, examples), probe it, then copy it into the catalogue.');
}

async function check() {
  let drift = 0;
  for (const { file, entry } of readCatalog()) {
    // Not in the registry: its evidence alone is judged, without a call.
    const record = entry.registry.proof === 'publisher' ? null : await registryRecord(entry.registry.name, fetchJson);
    const problems = driftOf(entry, record);
    if (problems.length) {
      drift++;
      console.log(`✗ ${file}: ${problems.join('; ')}`);
    } else {
      console.log(`✓ ${file}`);
    }
  }
  if (drift) process.exitCode = 1;
}

async function probe(slugs) {
  let failed = 0;
  for (const { file, entry } of readCatalog()) {
    if (slugs.length && !slugs.includes(entry.slug)) continue;
    const r = await probeEntry(entry);
    if (!r.ok) failed++;
    console.log(`${r.ok ? '✓' : '✗'} ${file} [${entry.auth.type}] ${r.detail}`);
  }
  if (failed) process.exitCode = 1;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [command, ...rest] = process.argv.slice(2);
  const run = command === 'propose' ? propose(rest)
    : command === 'check' || command === '--check' ? check()
      : command === 'probe' ? probe(rest.filter((a) => !a.startsWith('--')))
        : null;
  if (!run) {
    console.error('usage: node scripts/mcp-apps-catalog.mjs propose [--out <dir>] | check | probe [slug…]');
    process.exitCode = 2;
  } else {
    run.catch((e) => { console.error(e.message); process.exitCode = 1; });
  }
}
