#!/usr/bin/env node
/**
 * Moves the update channels after a publication, by signing the release lists
 * afresh and putting them in place of those the latest release serves (the
 * site relays `releases/latest/download/<list>`):
 *
 *   node scripts/release/channels.mjs promote [--hours N] [--alert-label <label>] [--check]
 *   node scripts/release/channels.mjs rollback --version <x.y.z> [--to <x.y.z>]
 *
 * promote   the release workflow publishes a final version on `beta` only.
 *           Once it has been there `--hours` hours (24 by default) and no
 *           open issue carries `--alert-label` (`release-alert`), `stable`
 *           gets the very entry `beta` carries. Nothing to do (already
 *           promoted, too early, held by an alert, withdrawn meanwhile) is
 *           said and ends with no change. `--check` decides only: it reads the
 *           public lists without verifying them and needs no key, for the job
 *           that decides whether the signing job runs at all; it writes
 *           `due=true|false` to $GITHUB_OUTPUT.
 * rollback  withdraws `--version`: every channel that offers it offers
 *           `--to` instead, by default the newest final release before it.
 *           The entry comes from the lists in force when a channel still
 *           carries that version, else from the lists attached to its own
 *           release. An installed app never goes back to an older version:
 *           the withdrawal stops the version from spreading, and those who
 *           already run it get the next one.
 *
 * Both re-read the lists in force just before replacing them, and stop when
 * they changed since they were read (a publication or another move
 * meanwhile). Each list is uploaded under a staged name, the old one deleted,
 * the staged one renamed: the list is missing for the second between the two,
 * which the clients read as "no update known" and check again later.
 * Last, both check that the latest release serves the new bytes.
 *
 * Environment: GITHUB_REPOSITORY, GH_TOKEN or GITHUB_TOKEN (a token allowed to
 * write releases and read issues), TIMON_RELEASE_ED25519_KEY and
 * TIMON_RELEASE_P256_KEY (not for --check), as for publish.mjs. Secrets never
 * reach an argument, a log line or an error.
 *
 * A real run is refused inside a Timon mission: it reaches every user.
 */
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import {
  DEFAULT_VALID_DAYS, addInstallSignature, compareVersions, isPrerelease, isVersion, reissueReleasesPayload, serializeEnvelope,
  signReleasesPayload, validateReleasesPayload, verifyInstallManifest, verifyReleaseManifest,
} from '../release-manifest.mjs';
import {
  ED25519_KEY_ENV, INSTALL_RELEASES_FILE, P256_KEY_ENV, RELEASES_FILE, ROOT, TOKEN_ENVS, githubClient, inMission, keysFromEnv,
  readGithubConfig, readPinnedKeyIds, redactor, secretValues,
} from './publish.mjs';

export const DEFAULT_HOURS = 24;
export const MAX_HOURS = 720;
export const DEFAULT_ALERT_LABEL = 'release-alert';
const LABEL = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,49}$/;
const PREFIX = 'channels: ';
const USAGE = 'Usage: node scripts/release/channels.mjs promote [--hours N] [--alert-label <label>] [--check]\n       node scripts/release/channels.mjs rollback --version <x.y.z> [--to <x.y.z>]';
const SERVED_ATTEMPTS = 6;
const SERVED_DELAY_MS = 10_000;

const isFinal = (version) => isVersion(version) && !isPrerelease(version);
const versionOfTag = (tag) => (typeof tag === 'string' && tag.startsWith('v') && isVersion(tag.slice(1)) ? tag.slice(1) : null);

export function parseArgs(args) {
  const [command, ...rest] = args;
  if (command !== 'promote' && command !== 'rollback') throw new Error(`Name the move: promote or rollback\n${USAGE}`);
  const opts = { command, hours: DEFAULT_HOURS, alertLabel: DEFAULT_ALERT_LABEL, check: false, version: null, to: null };
  const valued = command === 'promote' ? ['--hours', '--alert-label'] : ['--version', '--to'];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (command === 'promote' && arg === '--check') { opts.check = true; continue; }
    if (!valued.includes(arg)) throw new Error(`Unexpected argument for ${command}: ${arg}\n${USAGE}`);
    const value = rest[++i];
    if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value\n${USAGE}`);
    if (arg === '--hours') {
      if (!/^\d{1,3}$/.test(value) || Number(value) > MAX_HOURS) throw new Error(`--hours must be 0 to ${MAX_HOURS}`);
      opts.hours = Number(value);
    } else if (arg === '--alert-label') {
      if (!LABEL.test(value)) throw new Error('--alert-label must be a plain label name');
      opts.alertLabel = value;
    } else {
      if (!isFinal(value)) throw new Error(`${arg} must be a final version x.y.z`);
      opts[arg === '--version' ? 'version' : 'to'] = value;
    }
  }
  if (command === 'rollback') {
    if (!opts.version) throw new Error(`rollback needs --version, the version to withdraw\n${USAGE}`);
    if (opts.to && compareVersions(opts.to, opts.version) >= 0) throw new Error(`--to ${opts.to} is not before ${opts.version}: a withdrawal goes back`);
  }
  return opts;
}

/** The payload of a list, read without its signature: for a decision only, which the signing job makes again on verified lists. */
export function readUnverified(bytes) {
  let envelope;
  try { envelope = JSON.parse(bytes.toString('utf8')); } catch { throw new Error(`${RELEASES_FILE} is not JSON`); }
  if (typeof envelope?.payload !== 'string') throw new Error(`${RELEASES_FILE} carries no payload`);
  let payload;
  try { payload = JSON.parse(Buffer.from(envelope.payload, 'base64').toString('utf8')); } catch { throw new Error(`the payload of ${RELEASES_FILE} is not JSON`); }
  return validateReleasesPayload(payload);
}

/** The latest release and the lists it serves, verified with `keyring` (or only read, without one). */
export async function listsInForce(github, keyring) {
  const release = await github.latestRelease();
  if (!release) throw new Error('no release is published: there is no list to move');
  const version = versionOfTag(release.tag_name);
  if (!version) throw new Error(`the latest release is tagged ${JSON.stringify(release.tag_name)}, not v<version>`);
  const bytes = await github.downloadAsset(release, RELEASES_FILE);
  if (!bytes) throw new Error(`the latest release ${release.tag_name} carries no ${RELEASES_FILE}`);
  let payload;
  try { payload = keyring ? verifyReleaseManifest(bytes, keyring, { allowExpired: true }) : readUnverified(bytes); }
  catch (error) { throw new Error(`cannot read the lists of ${release.tag_name} (${error.message}); nothing changed`); }
  return { release, version, bytes, payload };
}

const describe = (payload) => ['beta', 'stable'].map((name) => `${name} ${payload.channels[name]?.version ?? 'none'}`).join(', ');

/**
 * Whether `version`, the latest release, goes from beta to stable now:
 * `{ due, held, reason, channels }`. `alerts` are the open alert issues.
 */
export function planPromotion({ payload, version, now, hours, alerts = [], alertLabel = DEFAULT_ALERT_LABEL }) {
  const { beta, stable } = payload.channels;
  if (!beta || beta.version !== version) {
    return { due: false, held: false, reason: `beta does not offer ${version} (${describe(payload)}): withdrawn, or not published on beta first; nothing to promote` };
  }
  if (stable && compareVersions(stable.version, version) >= 0) return { due: false, held: false, reason: `stable already offers ${stable.version}: nothing to promote` };
  const since = Date.parse(beta.publishedAt);
  const ready = since + hours * 3_600_000;
  if (now.getTime() < ready) {
    const left = Math.ceil((ready - now.getTime()) / 3_600_000);
    return { due: false, held: false, reason: `${version} is on beta since ${beta.publishedAt}: promoted to stable after ${hours} h, in about ${left} h` };
  }
  if (alerts.length) {
    const list = alerts.map((issue) => `#${issue.number}`).join(', ');
    return { due: false, held: true, reason: `${version} stays on beta: ${alerts.length === 1 ? 'an open issue carries' : `${alerts.length} open issues carry`} the label ${alertLabel} (${list}). Close it, or withdraw the version` };
  }
  return { due: true, held: false, reason: `${version} has been on beta ${hours} h with no alert: promoted to stable`, channels: { ...payload.channels, stable: beta } };
}

/** The channels with every entry of `version` replaced by `target`; throws when no channel offers it. */
export function planRollback({ payload, version, target }) {
  if (compareVersions(target.version, version) >= 0) throw new Error(`${target.version} is not before ${version}`);
  const channels = { ...payload.channels };
  const changed = [];
  for (const [name, entry] of Object.entries(channels)) {
    if (entry.version !== version) continue;
    channels[name] = target;
    changed.push(name);
  }
  if (!changed.length) throw new Error(`no channel offers ${version} (${describe(payload)}): nothing to withdraw`);
  return { channels, changed };
}

/** The final version to go back to: `to`, or the newest published final release before `version`. */
export async function rollbackTarget(github, version, to) {
  if (to) return to;
  const earlier = (await github.releases())
    .filter((release) => !release.draft && !release.prerelease)
    .map((release) => versionOfTag(release.tag_name))
    .filter((candidate) => candidate && isFinal(candidate) && compareVersions(candidate, version) < 0)
    .sort(compareVersions);
  if (!earlier.length) throw new Error(`no published final release before ${version}: nothing to go back to`);
  return earlier.at(-1);
}

/** The channel entry of `target`: from the lists in force, else from the lists of its own release. */
export async function targetEntry(github, payload, target, keyring) {
  const inForce = Object.values(payload.channels).find((entry) => entry.version === target);
  if (inForce) return { entry: inForce, where: 'the lists in force' };
  const release = await github.findRelease(`v${target}`);
  if (!release || release.draft) throw new Error(`v${target} is not a published release`);
  const listed = await github.downloadAsset(release, RELEASES_FILE);
  if (!listed) throw new Error(`v${target} carries no ${RELEASES_FILE} to take its entry from`);
  let own;
  try { own = verifyReleaseManifest(listed, keyring, { allowExpired: true }); }
  catch (error) { throw new Error(`cannot verify the lists of v${target} (${error.message})`); }
  const entry = Object.values(own.channels).find((candidate) => candidate.version === target);
  if (!entry) throw new Error(`the lists of v${target} offer it on no channel`);
  return { entry, where: `the lists of v${target}` };
}

/** Both lists for `payload`, signed and checked against the keys the clients pin. */
export function signLists({ payload, keys, p256, pins, now }) {
  if (pins?.ed25519 && keys.keyId !== pins.ed25519) throw new Error(`${ED25519_KEY_ENV} is the key ${keys.keyId}, but the clients pin ${pins.ed25519}: no installed Timon would accept these lists`);
  if (pins?.p256 && p256.keyId !== pins.p256) throw new Error(`${P256_KEY_ENV} is the key ${p256.keyId}, but the installers pin ${pins.p256}`);
  const keyring = [{ keyId: keys.keyId, publicKey: keys.publicKey }];
  const envelope = signReleasesPayload(payload, keys);
  verifyReleaseManifest(envelope, keyring, { now });
  const installEnvelope = addInstallSignature(envelope, p256);
  verifyInstallManifest(installEnvelope, keyring, { keyId: p256.keyId, publicKey: p256.publicKey }, { now });
  return [
    { name: INSTALL_RELEASES_FILE, bytes: Buffer.from(serializeEnvelope(installEnvelope)) },
    { name: RELEASES_FILE, bytes: Buffer.from(serializeEnvelope(envelope)) },
  ];
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const stagedName = (name) => name.replace(/\.json$/, '.next.json');
const matches = (remote, bytes) => remote && remote.state === 'uploaded' && remote.size === bytes.length && (!remote.digest || remote.digest === `sha256:${sha256(bytes)}`);

/**
 * Puts `lists` in place of those `inForce.release` serves, after checking that
 * nothing moved since `inForce` was read.
 */
export async function replaceLists(github, inForce, lists, say) {
  const latest = await github.latestRelease();
  if (!latest || latest.id !== inForce.release.id) throw new Error(`the latest release is now ${latest?.tag_name ?? 'none'}, not ${inForce.release.tag_name}: run again, nothing changed`);
  const current = await github.downloadAsset(latest, RELEASES_FILE);
  if (!current || !current.equals(inForce.bytes)) throw new Error(`the lists of ${latest.tag_name} changed since they were read: run again, nothing changed`);
  const tag = inForce.release.tag_name;
  for (const list of lists) {
    const staged = stagedName(list.name);
    const before = new Map((await github.listAssets(inForce.release.id)).map((asset) => [asset.name, asset]));
    if (before.has(staged)) await github.deleteAsset(before.get(staged).id);
    const uploaded = await github.uploadAsset(inForce.release.id, staged, list.bytes);
    if (!matches(uploaded, list.bytes)) throw new Error(`${staged} is not on ${tag} as uploaded; ${list.name} unchanged`);
    if (before.has(list.name)) await github.deleteAsset(before.get(list.name).id);
    await github.renameAsset(uploaded.id, list.name);
    say(`  ${list.name}: replaced on ${tag} (${list.bytes.length} bytes, sha256 ${sha256(list.bytes)})`);
  }
  const after = new Map((await github.listAssets(inForce.release.id)).map((asset) => [asset.name, asset]));
  for (const list of lists) if (!matches(after.get(list.name), list.bytes)) throw new Error(`${list.name} is not on ${tag} as signed`);
}

/** What the site relays, read anonymously: the latest release must serve the new bytes. */
export async function checkServed(repo, lists, { fetch: fetchImpl = globalThis.fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  for (const list of lists) {
    let served = false;
    for (let attempt = 1; attempt <= SERVED_ATTEMPTS && !served; attempt++) {
      try {
        const response = await fetchImpl(`https://github.com/${repo}/releases/latest/download/${list.name}`, { method: 'GET', headers: { 'User-Agent': 'timon-release-channels', 'Cache-Control': 'no-cache' }, redirect: 'follow' });
        served = response.ok && Buffer.from(await response.arrayBuffer()).equals(list.bytes);
      } catch { served = false; }
      if (!served && attempt < SERVED_ATTEMPTS) await wait(SERVED_DELAY_MS);
    }
    if (!served) throw new Error(`the latest release does not serve the new ${list.name}`);
  }
}

function writeOutput(env, values) {
  if (!env.GITHUB_OUTPUT) return;
  appendFileSync(env.GITHUB_OUTPUT, Object.entries(values).map(([key, value]) => `${key}=${value}\n`).join(''));
}

export async function promote(opts, { github, keys, p256, pins, repo, now, env, say, fetch, wait }) {
  const keyring = opts.check ? null : [{ keyId: keys.keyId, publicKey: keys.publicKey }];
  const inForce = await listsInForce(github, keyring);
  say(`latest release ${inForce.release.tag_name}: ${describe(inForce.payload)}${opts.check ? ' (read, not verified: decision only)' : ''}`);
  // The alerts only matter once the wait is over: no call before.
  let plan = planPromotion({ payload: inForce.payload, version: inForce.version, now, hours: opts.hours, alertLabel: opts.alertLabel });
  if (plan.due) {
    const alerts = await github.openIssues(opts.alertLabel);
    plan = planPromotion({ payload: inForce.payload, version: inForce.version, now, hours: opts.hours, alerts, alertLabel: opts.alertLabel });
  }
  say(plan.reason);
  if (plan.held && env.GITHUB_ACTIONS === 'true') say(`::warning title=Promotion held::${plan.reason}`);
  if (opts.check) { writeOutput(env, { due: String(plan.due) }); return { ...plan, changed: false }; }
  if (!plan.due) return { ...plan, changed: false };
  const lists = signLists({ payload: reissueReleasesPayload({ channels: plan.channels, now, validDays: DEFAULT_VALID_DAYS }), keys, p256, pins, now });
  await replaceLists(github, inForce, lists, say);
  await checkServed(repo, lists, { fetch, wait });
  say(`stable now offers ${inForce.version}; the latest release serves the new lists`);
  return { ...plan, changed: true, lists };
}

export async function rollback(opts, { github, keys, p256, pins, repo, now, say, fetch, wait }) {
  const keyring = [{ keyId: keys.keyId, publicKey: keys.publicKey }];
  const inForce = await listsInForce(github, keyring);
  say(`latest release ${inForce.release.tag_name}: ${describe(inForce.payload)}`);
  const target = await rollbackTarget(github, opts.version, opts.to);
  const { entry, where } = await targetEntry(github, inForce.payload, target, keyring);
  const { channels, changed } = planRollback({ payload: inForce.payload, version: opts.version, target: entry });
  say(`withdrawing ${opts.version}: ${changed.join(' and ')} go${changed.length === 1 ? 'es' : ''} back to ${target}, its entry taken from ${where}`);
  const lists = signLists({ payload: reissueReleasesPayload({ channels, now, validDays: DEFAULT_VALID_DAYS }), keys, p256, pins, now });
  await replaceLists(github, inForce, lists, say);
  await checkServed(repo, lists, { fetch, wait });
  say(`${opts.version} withdrawn: the lists the site relays offer ${target} on ${changed.join(' and ')}. Installed apps that already run ${opts.version} keep it until the next version`);
  return { changed, target, lists };
}

export async function main(args = process.argv.slice(2), { env = process.env, root = ROOT, now = new Date(), fetch = globalThis.fetch, print = console.log, pins = undefined, wait = undefined } = {}) {
  const redact = redactor(secretValues(env));
  const say = (text) => print(redact(PREFIX + text));
  try {
    const opts = parseArgs(args);
    const readOnly = opts.command === 'promote' && opts.check;
    if (inMission(env) && !readOnly) throw new Error('Refused inside a Timon mission: moving a channel reaches every user; run it from its workflow');
    const config = readGithubConfig(env);
    if (!config) throw new Error('GITHUB_REPOSITORY is not set: it names the repository whose latest release serves the lists');
    const { keys, p256 } = readOnly ? { keys: null, p256: null } : keysFromEnv(env);
    if (!readOnly && (!keys || !p256)) throw new Error(`both signing keys are required: set ${ED25519_KEY_ENV} and ${P256_KEY_ENV}`);
    const github = githubClient({ repo: config.repo, token: config.token, fetch, redact });
    const context = { github, keys, p256, pins: pins === undefined ? readPinnedKeyIds(root) : pins, repo: config.repo, now, env, say, fetch, wait };
    return opts.command === 'promote' ? await promote(opts, context) : await rollback(opts, context);
  } catch (error) {
    throw new Error(redact(error?.message ?? error));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const env = { ...process.env };
  for (const name of [ED25519_KEY_ENV, P256_KEY_ENV, ...TOKEN_ENVS]) delete process.env[name];
  main(process.argv.slice(2), { env }).catch((error) => { console.error(error.message); process.exitCode = 1; });
}
