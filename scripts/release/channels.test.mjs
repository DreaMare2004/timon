import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  composeReleasesPayload, keyIdFor, p256KeyPair, releaseKeyPair, serializeEnvelope, signReleasesPayload, verifyInstallManifest, verifyReleaseManifest,
} from '../release-manifest.mjs';
import { ED25519_KEY_ENV, INSTALL_RELEASES_FILE, P256_KEY_ENV, RELEASES_FILE } from './publish.mjs';
import { main, parseArgs, planPromotion, planRollback, readUnverified } from './channels.mjs';

const REPO = 'acme/timon';
const TOKEN = 'ghs_TESTtoken0123456789abcdefABCDEF';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const published = new Date('2026-11-29T00:00:00.000Z');
const hours = (n) => new Date(published.getTime() + n * 3_600_000);

// Throwaway pairs per run: no test ever reads a real release key.
function secrets() {
  const ed = generateKeyPairSync('ed25519');
  const ec = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const pem = (key, type) => key.export({ type, format: 'pem' });
  const keys = releaseKeyPair(pem(ed.privateKey, 'pkcs8'), pem(ed.publicKey, 'spki'));
  const p256 = p256KeyPair(pem(ec.privateKey, 'pkcs8'), pem(ec.publicKey, 'spki'));
  return {
    keys, p256,
    keyring: [{ keyId: keys.keyId, publicKey: keys.publicKey }],
    pins: { ed25519: keyIdFor(keys.publicKey), p256: keyIdFor(p256.publicKey) },
    env: { GITHUB_REPOSITORY: REPO, GH_TOKEN: TOKEN, [ED25519_KEY_ENV]: pem(ed.privateKey, 'pkcs8'), [P256_KEY_ENV]: pem(ec.privateKey, 'pkcs8') },
  };
}

const entry = (version, at = published) => ({
  version,
  publishedAt: at.toISOString(),
  notesUrl: 'https://docs.timon-ai.com/changelog',
  notes: `Notes of ${version}`,
  artifacts: { 'linux-x64-deb': { name: `timon-desktop_${version}_amd64.deb`, url: `https://github.com/${REPO}/releases/download/v${version}/timon-desktop_${version}_amd64.deb`, size: 10, sha256: 'c'.repeat(64) } },
});
const signed = (payload, keys) => Buffer.from(serializeEnvelope(signReleasesPayload(payload, keys)));

/** An in-memory GitHub: releases with their assets, issues, and the public downloads the site relays. */
function fakeGithub(releases, { issues = [] } = {}) {
  const state = { releases, issues, calls: [], next: 1000 };
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });
  const withUrls = (release) => ({ ...release, assets: release.assets.map((asset) => ({ ...asset, browser_download_url: `https://github.com/${REPO}/releases/download/${release.tag_name}/${asset.name}` })) });
  const latest = () => state.releases.filter((r) => !r.draft && !r.prerelease).at(-1);
  state.fetch = async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method ?? 'GET';
    state.calls.push(`${method} ${url.host}${url.pathname}`);
    if (url.host === 'github.com') {
      assert.equal(init.headers?.Authorization, undefined, 'a download never carries the token');
      let m = url.pathname.match(new RegExp(`^/${REPO}/releases/latest/download/([^/]+)$`));
      const release = m ? latest() : (m = url.pathname.match(new RegExp(`^/${REPO}/releases/download/([^/]+)/([^/]+)$`))) && state.releases.find((r) => r.tag_name === m[1]);
      const asset = release?.assets.find((a) => a.name === decodeURIComponent(m.at(-1)));
      return asset ? new Response(asset.bytes, { status: 200 }) : new Response('Not Found', { status: 404 });
    }
    assert.equal(init.headers.Authorization, `Bearer ${TOKEN}`);
    const path = url.pathname.replace(`/repos/${REPO}`, '');
    let m;
    if (method === 'GET' && path === '/releases/latest') return latest() ? reply(200, withUrls(latest())) : reply(404, { message: 'Not Found' });
    if (method === 'GET' && path === '/releases') return reply(200, Number(url.searchParams.get('page')) > 1 ? [] : [...state.releases].reverse().map(withUrls));
    if (method === 'GET' && path === '/issues') {
      assert.equal(url.searchParams.get('state'), 'open');
      return reply(200, Number(url.searchParams.get('page')) > 1 ? [] : state.issues.filter((i) => i.labels.includes(url.searchParams.get('labels'))));
    }
    const release = (id) => state.releases.find((r) => r.id === Number(id));
    if (method === 'GET' && (m = path.match(/^\/releases\/(\d+)\/assets$/))) return reply(200, Number(url.searchParams.get('page')) > 1 ? [] : release(m[1]).assets);
    if (method === 'POST' && url.host === 'uploads.github.com' && (m = path.match(/^\/releases\/(\d+)\/assets$/))) {
      const bytes = Buffer.from(init.body);
      const asset = { id: state.next++, name: url.searchParams.get('name'), size: bytes.length, digest: `sha256:${sha256(bytes)}`, state: 'uploaded' };
      Object.defineProperty(asset, 'bytes', { value: bytes, enumerable: false });
      release(m[1]).assets.push(asset);
      return reply(201, asset);
    }
    if (method === 'DELETE' && (m = path.match(/^\/releases\/assets\/(\d+)$/))) {
      for (const r of state.releases) r.assets = r.assets.filter((a) => a.id !== Number(m[1]));
      return reply(204);
    }
    if (method === 'PATCH' && (m = path.match(/^\/releases\/assets\/(\d+)$/))) {
      const asset = state.releases.flatMap((r) => r.assets).find((a) => a.id === Number(m[1]));
      if (state.releases.some((r) => r.assets.includes(asset) && r.assets.some((a) => a !== asset && a.name === JSON.parse(init.body).name))) return reply(422, { message: 'name taken' });
      asset.name = JSON.parse(init.body).name;
      return reply(200, asset);
    }
    return reply(500, { message: `unexpected ${method} ${url.pathname}` });
  };
  return state;
}

function asset(id, name, bytes) {
  const found = { id, name, size: bytes.length, digest: `sha256:${sha256(bytes)}`, state: 'uploaded' };
  Object.defineProperty(found, 'bytes', { value: bytes, enumerable: false });
  return found;
}

/** v0.1.9 on both channels, then v0.1.10 published on beta only: the state the release workflow leaves. */
function world(s, { issues = [] } = {}) {
  const old = composeReleasesPayload({ entry: entry('0.1.9', hours(-200)), now: hours(-200) }).payload;
  const current = composeReleasesPayload({ previous: old, entry: entry('0.1.10'), now: published, targets: ['beta'] }).payload;
  const github = fakeGithub([
    { id: 1, tag_name: 'v0.1.8', draft: false, prerelease: false, assets: [] },
    { id: 2, tag_name: 'v0.1.9', draft: false, prerelease: false, assets: [asset(10, RELEASES_FILE, signed(old, s.keys))] },
    { id: 3, tag_name: 'v0.1.10-rc.1', draft: false, prerelease: true, assets: [] },
    { id: 4, tag_name: 'v0.1.10', draft: false, prerelease: false, assets: [asset(20, RELEASES_FILE, signed(current, s.keys)), asset(21, INSTALL_RELEASES_FILE, Buffer.from('{}'))] },
  ], { issues });
  return github;
}

const listsOf = (github, tag) => Object.fromEntries(github.releases.find((r) => r.tag_name === tag).assets.map((a) => [a.name, a.bytes]));

async function run(s, github, args, { now = hours(25), env = s.env } = {}) {
  const out = [];
  const result = await main(args, { env, now, fetch: github.fetch, print: (line) => out.push(line), pins: s.pins, wait: async () => {} });
  return { result, out: out.join('\n') };
}

test('the arguments: two moves, bounded hours, final versions, a withdrawal goes back', () => {
  assert.deepEqual(parseArgs(['promote']), { command: 'promote', hours: 24, alertLabel: 'release-alert', check: false, version: null, to: null });
  assert.equal(parseArgs(['promote', '--hours', '0', '--check']).hours, 0);
  assert.throws(() => parseArgs(['promote', '--hours', '721']), /0 to 720/);
  assert.throws(() => parseArgs(['promote', '--alert-label', 'a;b']), /plain label/);
  assert.throws(() => parseArgs(['promote', '--version', '0.1.9']), /Unexpected argument for promote/);
  assert.throws(() => parseArgs(['publish']), /promote or rollback/);
  assert.equal(parseArgs(['rollback', '--version', '0.1.10']).to, null);
  assert.throws(() => parseArgs(['rollback']), /needs --version/);
  assert.throws(() => parseArgs(['rollback', '--version', '0.1.10-rc.1']), /final version/);
  assert.throws(() => parseArgs(['rollback', '--version', '0.1.10', '--to', '0.1.10']), /not before 0\.1\.10/);
  assert.throws(() => parseArgs(['rollback', '--version', '0.1.10', '--check']), /Unexpected argument for rollback/);
});

test('the promotion plan: beta must offer the latest version for the hours given, with no open alert', () => {
  const old = composeReleasesPayload({ entry: entry('0.1.9'), now: published }).payload;
  const payload = composeReleasesPayload({ previous: old, entry: entry('0.1.10'), now: published, targets: ['beta'] }).payload;
  const early = planPromotion({ payload, version: '0.1.10', now: hours(5), hours: 24 });
  assert.equal(early.due, false);
  assert.match(early.reason, /on beta since 2026-11-29T00:00:00\.000Z: promoted to stable after 24 h, in about 19 h/);
  const held = planPromotion({ payload, version: '0.1.10', now: hours(24), hours: 24, alerts: [{ number: 7 }] });
  assert.deepEqual([held.due, held.held], [false, true]);
  assert.match(held.reason, /an open issue carries the label release-alert \(#7\)/);
  const due = planPromotion({ payload, version: '0.1.10', now: hours(24), hours: 24 });
  assert.equal(due.due, true);
  assert.equal(due.channels.stable, payload.channels.beta, 'stable gets the very entry beta carries');
  assert.equal(planPromotion({ payload, version: '0.1.10', now: published, hours: 0 }).due, true);
  const both = composeReleasesPayload({ previous: old, entry: entry('0.1.10'), now: published }).payload;
  assert.match(planPromotion({ payload: both, version: '0.1.10', now: hours(99), hours: 24 }).reason, /stable already offers 0\.1\.10/);
  assert.match(planPromotion({ payload: old, version: '0.1.10', now: hours(99), hours: 24 }).reason, /beta does not offer 0\.1\.10 \(beta 0\.1\.9, stable 0\.1\.9\)/);
});

test('the withdrawal plan: every channel offering the version goes back, a version no channel offers is refused', () => {
  const old = composeReleasesPayload({ entry: entry('0.1.9'), now: published }).payload;
  const both = composeReleasesPayload({ previous: old, entry: entry('0.1.10'), now: published }).payload;
  const { channels, changed } = planRollback({ payload: both, version: '0.1.10', target: old.channels.stable });
  assert.deepEqual(changed, ['beta', 'stable']);
  assert.deepEqual([channels.beta.version, channels.stable.version], ['0.1.9', '0.1.9']);
  assert.throws(() => planRollback({ payload: old, version: '0.1.10', target: entry('0.1.8') }), /no channel offers 0\.1\.10 \(beta 0\.1\.9, stable 0\.1\.9\): nothing to withdraw/);
  assert.throws(() => planRollback({ payload: both, version: '0.1.10', target: entry('0.1.10') }), /not before/);
});

test('promote --check decides from the public lists, needs no key, and tells the workflow', async (t) => {
  const s = secrets();
  const dir = mkdtempSync(join(tmpdir(), 'channels-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, 'output');
  const env = { GITHUB_REPOSITORY: REPO, GH_TOKEN: TOKEN, GITHUB_OUTPUT: output, TIMON_MISSION_ID: 'allowed: it reads only' };
  const github = world(s);
  const early = await run(s, github, ['promote', '--check'], { now: hours(3), env });
  assert.match(early.out, /read, not verified: decision only/);
  assert.match(early.out, /in about 21 h/);
  assert.ok(!github.calls.some((call) => call.includes('/issues')), 'no alert read before the wait is over');
  const due = await run(s, github, ['promote', '--check'], { now: hours(24), env });
  assert.match(due.out, /promoted to stable/);
  assert.equal(readFileSync(output, 'utf8'), 'due=false\ndue=true\n');
  assert.ok(!github.calls.some((call) => /^(POST|PATCH|DELETE) /.test(call)), 'a check changes nothing');
  assert.deepEqual(readUnverified(listsOf(github, 'v0.1.10')[RELEASES_FILE]).channels.beta.version, '0.1.10');
});

test('promote moves stable to the beta entry, re-signs both lists in place, and checks what the latest release serves', async () => {
  const s = secrets();
  const github = world(s);
  const before = verifyReleaseManifest(listsOf(github, 'v0.1.10')[RELEASES_FILE], s.keyring, { now: hours(25) });
  const { result, out } = await run(s, github, ['promote'], { now: hours(25) });
  assert.equal(result.changed, true);
  const lists = listsOf(github, 'v0.1.10');
  assert.deepEqual(Object.keys(lists).sort(), [INSTALL_RELEASES_FILE, RELEASES_FILE], 'no staged copy left behind');
  const after = verifyReleaseManifest(lists[RELEASES_FILE], s.keyring, { now: hours(25) });
  assert.deepEqual([after.channels.beta.version, after.channels.stable.version], ['0.1.10', '0.1.10']);
  assert.deepEqual(after.channels.stable, before.channels.beta);
  assert.equal(after.issuedAt, hours(25).toISOString());
  assert.ok(after.issuedAt > before.issuedAt, 'the clients accept it over the list in force');
  verifyInstallManifest(lists[INSTALL_RELEASES_FILE], s.keyring, { keyId: s.p256.keyId, publicKey: s.p256.publicKey }, { now: hours(25) });
  assert.match(out, /stable now offers 0\.1\.10; the latest release serves the new lists/);
  assert.ok(github.calls.includes(`GET github.com/${REPO}/releases/latest/download/${RELEASES_FILE}`));
  // Run again: already promoted, nothing changes.
  const writes = github.calls.filter((call) => /^(POST|PATCH|DELETE) /.test(call)).length;
  const again = await run(s, github, ['promote'], { now: hours(26) });
  assert.equal(again.result.changed, false);
  assert.match(again.out, /stable already offers 0\.1\.10/);
  assert.equal(github.calls.filter((call) => /^(POST|PATCH|DELETE) /.test(call)).length, writes);
});

test('an open alert holds the promotion, and says so on the run', async () => {
  const s = secrets();
  const github = world(s, { issues: [{ number: 42, labels: ['release-alert'] }, { number: 43, labels: ['release-alert'], pull_request: {} }] });
  const { result, out } = await run(s, github, ['promote'], { now: hours(48), env: { ...s.env, GITHUB_ACTIONS: 'true' } });
  assert.deepEqual([result.changed, result.held], [false, true]);
  assert.match(out, /::warning title=Promotion held::0\.1\.10 stays on beta: an open issue carries the label release-alert \(#42\)/);
  assert.ok(!github.calls.some((call) => /^(POST|PATCH|DELETE) /.test(call)));
});

test('rollback puts every channel offering the version back on the previous final release', async () => {
  const s = secrets();
  const github = world(s);
  // During the beta: beta goes back, stable already offers 0.1.9.
  const during = await run(s, github, ['rollback', '--version', '0.1.10'], { now: hours(2) });
  assert.deepEqual(during.result.changed, ['beta']);
  assert.match(during.out, /withdrawing 0\.1\.10: beta goes back to 0\.1\.9, its entry taken from the lists in force/);
  const payload = verifyReleaseManifest(listsOf(github, 'v0.1.10')[RELEASES_FILE], s.keyring, { now: hours(2) });
  assert.deepEqual([payload.channels.beta.version, payload.channels.stable.version], ['0.1.9', '0.1.9']);
  // The promotion never takes a withdrawn version to stable.
  const promote = await run(s, github, ['promote'], { now: hours(48) });
  assert.equal(promote.result.changed, false);
  assert.match(promote.out, /beta does not offer 0\.1\.10/);
  // Withdrawn twice: nothing offers it any more.
  await assert.rejects(run(s, github, ['rollback', '--version', '0.1.10'], { now: hours(3) }), /no channel offers 0\.1\.10/);
});

test('rollback after the promotion takes the entry from the previous release\'s own lists', async () => {
  const s = secrets();
  const github = world(s);
  await run(s, github, ['promote'], { now: hours(25) });
  const { result, out } = await run(s, github, ['rollback', '--version', '0.1.10'], { now: hours(30) });
  assert.deepEqual(result.changed, ['beta', 'stable']);
  assert.equal(result.target, '0.1.9', 'the newest final release before it: the rc and the version itself are skipped');
  assert.match(out, /its entry taken from the lists of v0\.1\.9/);
  const payload = verifyReleaseManifest(listsOf(github, 'v0.1.10')[RELEASES_FILE], s.keyring, { now: hours(30) });
  assert.deepEqual([payload.channels.beta.version, payload.channels.stable.version], ['0.1.9', '0.1.9']);
  assert.match(out, /Installed apps that already run 0\.1\.10 keep it until the next version/);
  // --to names a release without lists: refused before anything is written.
  const writes = github.calls.filter((call) => /^(POST|PATCH|DELETE) /.test(call)).length;
  await assert.rejects(run(s, github, ['rollback', '--version', '0.1.9', '--to', '0.1.8'], { now: hours(31) }), /v0\.1\.8 carries no releases\.json/);
  assert.equal(github.calls.filter((call) => /^(POST|PATCH|DELETE) /.test(call)).length, writes);
});

test('lists that changed since they were read are left alone', async () => {
  const s = secrets();
  const github = world(s);
  // A publication slips in between the read and the replacement.
  const fetch = github.fetch;
  let reads = 0;
  github.fetch = async (input, init) => {
    if (String(input).endsWith(`/download/v0.1.10/${RELEASES_FILE}`) && ++reads === 2) {
      const release = github.releases.find((r) => r.tag_name === 'v0.1.10');
      const index = release.assets.findIndex((a) => a.name === RELEASES_FILE);
      release.assets[index] = asset(release.assets[index].id, RELEASES_FILE, Buffer.concat([release.assets[index].bytes, Buffer.from(' ')]));
    }
    return fetch(input, init);
  };
  await assert.rejects(run(s, github, ['promote'], { now: hours(25) }), /changed since they were read: run again, nothing changed/);
  assert.ok(!github.calls.some((call) => /^(POST|PATCH|DELETE) /.test(call)));
});

test('a real move needs both keys, the pinned ones, and is refused inside a mission; no secret reaches the output', async () => {
  const s = secrets();
  await assert.rejects(run(s, world(s), ['promote'], { env: { ...s.env, TIMON_MISSION_ID: 'm' } }), /Refused inside a Timon mission/);
  await assert.rejects(run(s, world(s), ['rollback', '--version', '0.1.10'], { env: { ...s.env, [P256_KEY_ENV]: '' } }), /both signing keys are required/);
  const other = secrets();
  await assert.rejects(main(['promote'], { env: s.env, now: hours(25), fetch: world(s).fetch, print: () => {}, pins: other.pins, wait: async () => {} }), /the clients pin/);
  const github = world(s);
  github.fetch = async () => { throw new Error(`boom ${TOKEN}`); };
  await assert.rejects(run(s, github, ['promote']), (error) => !error.message.includes(TOKEN) && /\*\*\*/.test(error.message));
});
