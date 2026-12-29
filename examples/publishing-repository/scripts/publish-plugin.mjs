#!/usr/bin/env node
/**
 * Publishes a Timon plugin on the marketplace: builds it, packs it, signs it
 * with your publisher key, sends it with your API token and waits for the
 * result of the checks. One file and no dependency: copy it into any plugin
 * repository. Needs Node 22 or later, npm and tar.
 *
 *   node scripts/publish-plugin.mjs plugins/hello-beta --dry-run
 *   node scripts/publish-plugin.mjs plugins/hello-beta
 *   node scripts/publish-plugin.mjs --tag hello-beta-v0.1.3
 *   node scripts/publish-plugin.mjs --status upl_…
 *
 * The key and the token come from the environment (`TIMON_PUBLISHER_KEY`,
 * `TIMON_PUBLISH_TOKEN`), never from the command line, where every process of
 * the machine can read them. The plugin's own build never sees them either.
 *
 * A version number is used up by the first upload that gets in, even when the
 * checks refuse it later. What can be known beforehand is therefore checked
 * here, before anything is sent.
 */
import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

/** `PUBLISHED_PLUGIN_API_VERSION` of the site: raise it, or pass --api, once the marketplace accepts more. */
const MAX_API = 38;

const USAGE = `usage: node publish-plugin.mjs [<plugin folder> | <package.tgz>] [options]

  --tag <tag>          release tag, <plugin id>-v<version> (plugins/<plugin id>) or v<version>
                       (this folder): names the plugin, and must match its version
  --dry-run            does everything but send; also asks the site whether it accepts the token
  --pack               stops at the unsigned package: neither key nor token is needed
  --install            runs \`npm ci\` in the plugin folder first, when it has a package-lock.json
  --out <folder>       keeps the package there
  --notes <file>       release notes of this version (text, 10,000 characters at most)
  --key <file>         private key file, instead of TIMON_PUBLISHER_KEY
  --api <n>            newest plugin API the marketplace accepts (default ${MAX_API})
  --site <url>         default https://timon-ai.com, or TIMON_PUBLISH_URL
  --timeout <minutes>  how long to wait for the checks (default 20)
  --interval <seconds> time between two looks at the status (default 10)
  --status <uploadId>  only follows a version already sent

environment: TIMON_PUBLISH_TOKEN (API token, tmk_…), TIMON_PUBLISHER_KEY (private key, PEM)
exit code: 0 sent and not refused, 1 refused, 2 still being checked, 64 wrong usage
`;

const VERSION = /^\d+\.\d+\.\d+(-beta\.\d+)?$/;
const PLUGIN_ID = /^[a-z0-9-]{3,40}$/;
const TOKEN = /^tmk_[A-Za-z0-9_-]{43}$/;
const UPLOAD_ID = /^upl_[a-f0-9]{24}$/;
const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_NOTES = 10_000;
const SECRETS = ['TIMON_PUBLISH_TOKEN', 'TIMON_PUBLISHER_KEY'];

/** Stops with a message for the person, and an exit code. */
export class Stop extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

/** What came from the site or a package, on one line: a line that starts with `::` is a command to GitHub Actions. */
const plain = (text) => String(text).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
const say = (line) => process.stdout.write(`${line}\n`);

/** Programs run without our secrets: a dependency of the plugin has no business reading them. */
function run(command, args, cwd, extra = {}) {
  const env = { ...process.env, ...extra };
  for (const name of SECRETS) delete env[name];
  // npm is a .cmd file on Windows: it needs a shell, which would split a path with a space. Paths go through `cwd` and `env`.
  const shell = process.platform === 'win32' && command === 'npm';
  try {
    // The tools' own output goes to stderr: stdout is what this script says.
    execFileSync(command, args, { cwd, env, shell, stdio: ['ignore', args[0] === 'pack' ? 'ignore' : 2, 2] });
  } catch (error) {
    throw new Stop(error.code === 'ENOENT' ? `${command} was not found on this machine` : `\`${command} ${args.join(' ')}\` failed in ${cwd}`);
  }
}

/** `npm pack` into a new folder: the path of the archive. No script of the package runs. */
function npmPack(folder, destination) {
  mkdirSync(destination, { recursive: true });
  run('npm', ['pack', '--ignore-scripts', '--silent'], folder, { npm_config_pack_destination: destination });
  const [archive] = readdirSync(destination).filter((name) => name.endsWith('.tgz'));
  if (!archive) throw new Stop('npm pack made no archive');
  return join(destination, archive);
}

/** Extracts an archive into a new folder: the path of its `package/`. */
function extract(archive, folder) {
  mkdirSync(folder, { recursive: true });
  // A relative name: GNU tar reads `C:` as the name of a machine.
  writeFileSync(join(folder, 'package.tgz'), readFileSync(archive));
  run('tar', ['-xzf', 'package.tgz'], folder);
  const dir = join(folder, 'package');
  if (!existsSync(join(dir, 'package.json'))) throw new Stop(`${basename(archive)} is not an archive made by npm pack`);
  return dir;
}

/** Every file below a folder, `/`-separated. */
function filesOf(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'));
}

/** What Timon hashes: every file but SIGNATURE, in this order, with these separators. */
export function packageHash(dir) {
  const digest = createHash('sha256');
  for (const name of filesOf(dir).filter((file) => file !== 'SIGNATURE').sort((a, b) => a.localeCompare(b, 'en-US'))) {
    digest.update(name, 'utf8').update('\0').update(readFileSync(join(dir, ...name.split('/')))).update('\0');
  }
  return digest.digest('hex');
}

/** `hello-beta-v0.1.3` → its plugin and version; `v0.1.3` names no plugin. */
export function parseTag(tag) {
  const match = /^(?:([a-z0-9-]{3,40})-)?v(.+)$/.exec(tag);
  if (!match || !VERSION.test(match[2])) {
    throw new Stop(`the tag ${plain(tag)} is neither <plugin id>-v<version> nor v<version>, with a version x.y.z or x.y.z-beta.N`);
  }
  return { id: match[1] ?? null, version: match[2] };
}

/** Why the marketplace would refuse this package, as far as its manifest tells. */
export function problemsOf(pkg, files, { tag = null, api = MAX_API } = {}) {
  const problems = [];
  const id = pkg.timon?.id;
  if (!/^@[a-z0-9-]+\/[a-z0-9._-]+$/.test(pkg.name ?? '')) problems.push('`name` must be @<your publisher handle>/<name>');
  if (!VERSION.test(pkg.version ?? '')) problems.push('`version` must be x.y.z, or x.y.z-beta.N for the beta channel');
  if (!PLUGIN_ID.test(id ?? '')) problems.push('`timon.id` must be 3 to 40 lowercase letters, digits or hyphens');
  if (typeof pkg.engines?.node !== 'string') problems.push('`engines.node` is missing, for example ">=22"');
  if (!pkg.license) problems.push('`license` is missing');
  if (pkg.license === 'UNLICENSED' && !files.some((file) => /^LICENSE(\.md|\.txt)?$/.test(file))) problems.push('a proprietary package must ship its licence text (LICENSE)');
  if (!files.some((file) => /^readme(\.md)?$/i.test(file))) problems.push('README.md is missing');
  // A Free licence satisfies `required` alone: a paid plugin names the feature it needs.
  if (pkg.timon?.license?.required === true && !(pkg.timon.license.features?.length > 0)) problems.push('`timon.license.required` needs `timon.license.features`, the feature the licence must give');
  if ((pkg.timon?.apiVersion ?? 0) > api) {
    problems.push(`\`timon.apiVersion\` is ${pkg.timon.apiVersion} and the marketplace accepts ${api} at most (--api <n> once it accepts more)`);
  }
  // A forged archive could carry one, and npm would obey it while the key is at hand.
  if (files.includes('.npmrc')) problems.push('an .npmrc file is in the package');
  if (tag?.id && tag.id !== id) problems.push(`the tag names the plugin ${tag.id}, the package is ${plain(id)}`);
  if (tag && tag.version !== pkg.version) problems.push(`the tag says ${tag.version}, package.json says ${plain(pkg.version)}`);
  return problems;
}

/** The publisher's private key and its id, or null when none is given. Never says what it read. */
function publisherKey(file) {
  let pem = process.env.TIMON_PUBLISHER_KEY?.trim();
  if (file) {
    if (!existsSync(file)) throw new Stop(`no key file at ${file}`, 64);
    pem = readFileSync(file, 'utf8');
  }
  if (!pem) return null;
  let privateKey;
  try {
    // Some secret stores keep a line break as the two characters \n.
    privateKey = createPrivateKey(pem.replaceAll('\\n', '\n'));
  } catch {
    throw new Stop('the publisher key cannot be read: paste the whole private key file, its BEGIN and END lines included');
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Stop('the publisher key must be an Ed25519 key');
  const spki = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });
  return { privateKey, keyId: `pub-${createHash('sha256').update(spki).digest('hex').slice(0, 16)}` };
}

/** Signs an extracted package, packs it, and reads the result back: the archive is sent only if its signature covers it. */
function signAndPack(dir, pkg, key, work) {
  if (Array.isArray(pkg.files) && !pkg.files.includes('SIGNATURE')) {
    pkg.files.push('SIGNATURE');
    writeFileSync(join(dir, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  }
  const hash = packageHash(dir);
  const sig = sign(null, Buffer.from(hash, 'hex'), key.privateKey).toString('base64');
  writeFileSync(join(dir, 'SIGNATURE'), `${JSON.stringify({ publisher: { alg: 'ed25519', keyId: key.keyId, hash, sig } }, null, 2)}\n`);
  const archive = npmPack(dir, join(work, 'signed'));
  const check = extract(archive, join(work, 'check'));
  if (!existsSync(join(check, 'SIGNATURE')) || packageHash(check) !== hash) {
    throw new Stop('npm packed other files than the ones signed: check the `files` list of package.json');
  }
  return archive;
}

/** The site's address; the token never travels in clear, a site on this machine aside. */
function siteUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Stop(`${plain(value)} is not an address`, 64);
  }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Stop('the site must be an https:// address', 64);
  return url.origin;
}

function publishToken() {
  const token = process.env.TIMON_PUBLISH_TOKEN?.trim();
  if (!token) return null;
  if (!TOKEN.test(token)) throw new Stop('TIMON_PUBLISH_TOKEN is not an API token: it is tmk_ and 43 characters, copied whole');
  return token;
}

/** One request to the publication API: its status, its JSON body (null when it is not JSON) and Retry-After. */
async function call(site, path, token, init = {}) {
  // No redirect is followed: it could carry the package, or the token, elsewhere.
  const response = await fetch(`${site}${path}`, { redirect: 'error', signal: AbortSignal.timeout(300_000), ...init, headers: { authorization: `Bearer ${token}` } });
  const body = await response.json().catch(() => null);
  return { status: response.status, body, retryAfter: Number(response.headers.get('retry-after')) || null };
}

const HINTS = {
  unauthorized: 'The token is wrong, expired or revoked: create another one on your API tokens page.',
  invalid_signature: 'Is the public half of this key registered, and still active, on your signing keys page?',
  version_exists: 'Raise the version. If an earlier run was interrupted, its package did arrive: your dashboard says where it stands.',
  two_factor_required: 'Turn on two-factor authentication on the account that owns the publisher profile.',
};

function refusal({ status, body, retryAfter }) {
  if (typeof body?.error !== 'string') {
    return new Stop(status === 404 ? 'the publication API is not open on this site (404)' : `the site answered ${status} without a reason`);
  }
  const wait = retryAfter ? ` Try again in ${Math.ceil(retryAfter / 60)} min.` : '';
  return new Stop(`${status} ${plain(body.error)}: ${plain(body.message)}${wait}${HINTS[body.error] ? ` ${HINTS[body.error]}` : ''}`);
}

/** Asks for an upload that cannot exist: only an accepted token is told so. */
async function checkToken(site, token) {
  const answer = await call(site, `/api/v1/publish/upl_${'0'.repeat(24)}`, token);
  if (answer.status !== 404 || answer.body?.error !== 'not_found') throw refusal(answer);
}

async function upload(site, token, archive, notes) {
  const form = new FormData();
  form.set('archive', new Blob([readFileSync(archive)], { type: 'application/gzip' }), basename(archive));
  if (notes) form.set('releaseNotes', notes);
  let answer;
  try {
    answer = await call(site, '/api/v1/publish', token, { method: 'POST', body: form });
  } catch (error) {
    // Never sent twice on its own: the first one may have arrived.
    throw new Stop(`the upload was interrupted (${plain(error.cause?.code ?? error.name)}). Run the same command again: if the package did arrive, the site answers version_exists`);
  }
  if (answer.status !== 202 || !UPLOAD_ID.test(answer.body?.uploadId ?? '')) throw refusal(answer);
  return answer.body.uploadId;
}

/** What the checks found, a line each; `info` and what passed stay out. */
export function findingsOf(report) {
  return (report?.steps ?? []).flatMap((step) => (step.findings ?? [])
    .filter((finding) => finding.verdict !== 'ok')
    .map((finding) => `- ${plain(finding.verdict)} ${plain(finding.rule)}${finding.file ? ` (${plain(finding.file)}${finding.line ? `:${plain(finding.line)}` : ''})` : ''}: ${plain(finding.message)}`));
}

const DONE = {
  review: 'The checks passed. A person from Timon now decides: nothing is published until then.',
  signed: 'Approved and signed by Timon. It is released next.',
  published: 'Published.',
};

/** Follows a version until its checks are over: the message of the end. Throws when it is refused, or not over in time. */
async function follow(site, token, uploadId, { timeout, interval }) {
  const deadline = Date.now() + timeout * 60_000;
  let last = null;
  for (;;) {
    let answer = null;
    try {
      answer = await call(site, `/api/v1/publish/${uploadId}`, token);
    } catch {
      // The site restarts, the network blinks: the version is there, look again.
    }
    const status = answer?.status === 200 ? answer.body?.status : null;
    if (answer && status === null && answer.status !== 429 && answer.status < 500) throw refusal(answer);
    if (status && status !== last) {
      say(`status: ${plain(status)}`);
      last = status;
    }
    if (DONE[status] || ['rejected', 'yanked', 'revoked'].includes(status)) {
      for (const line of findingsOf(answer.body.report)) say(line);
      if (DONE[status]) return `${plain(answer.body.pluginId)} ${plain(answer.body.version)}: ${DONE[status]}`;
      throw new Stop(`${plain(answer.body.pluginId)} ${plain(answer.body.version)} is ${status}${answer.body.reason ? `: ${plain(answer.body.reason).replace(/\.*$/, '')}` : ''}. Fix it and publish a new version number.`);
    }
    if (Date.now() + interval * 1000 > deadline) {
      throw new Stop(`still being checked after ${timeout} min. The package was received: do not send it again, follow it with --status ${uploadId}`, 2);
    }
    await new Promise((done) => setTimeout(done, interval * 1000));
  }
}

function positive(value, name) {
  const number = Number(value);
  if (!(number > 0)) throw new Stop(`--${name} takes a number above zero`, 64);
  return number;
}

function readArguments(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv, allowPositionals: true,
      options: {
        tag: { type: 'string' }, 'dry-run': { type: 'boolean' }, pack: { type: 'boolean' }, install: { type: 'boolean' }, out: { type: 'string' },
        notes: { type: 'string' }, key: { type: 'string' }, api: { type: 'string' }, site: { type: 'string' }, timeout: { type: 'string' },
        interval: { type: 'string' }, status: { type: 'string' }, help: { type: 'boolean' },
      },
    });
  } catch (error) {
    throw new Stop(`${error.message}\n${USAGE}`, 64);
  }
  const { values, positionals } = parsed;
  if (positionals.length > 1) throw new Stop(USAGE, 64);
  const tag = values.tag ? parseTag(values.tag) : null;
  const source = positionals[0] ?? (tag ? (tag.id ? join('plugins', tag.id) : '.') : null);
  if (!values.help && !values.status && source === null) throw new Stop(USAGE, 64);
  return {
    ...values, tag, source,
    api: positive(values.api ?? MAX_API, 'api'),
    timeout: positive(values.timeout ?? 20, 'timeout'),
    interval: positive(values.interval ?? 10, 'interval'),
    site: siteUrl(values.site ?? (process.env.TIMON_PUBLISH_URL || 'https://timon-ai.com')),
  };
}

function readNotes(file) {
  if (!file) return null;
  if (!existsSync(file)) throw new Stop(`no release notes at ${file}`, 64);
  const notes = readFileSync(file, 'utf8').trim();
  if (notes.length > MAX_NOTES) throw new Stop(`the release notes are ${notes.length} characters long, ${MAX_NOTES} at most`);
  return notes || null;
}

/** The unsigned archive of the plugin: the one given, or the one its folder builds. */
function unsignedArchive(options, work) {
  const source = resolve(options.source);
  if (!existsSync(source)) throw new Stop(`${options.source} does not exist`, 64);
  if (!statSync(source).isDirectory()) return source;
  if (!existsSync(join(source, 'package.json'))) throw new Stop(`no package.json in ${options.source}`, 64);
  // Named here: NODE_ENV=production would leave out what the build needs.
  if (options.install && existsSync(join(source, 'package-lock.json'))) run('npm', ['ci', '--include=dev', '--no-audit', '--no-fund'], source);
  run('npm', ['run', 'build', '--if-present'], source);
  return npmPack(source, join(work, 'draft'));
}

function keep(archive, out) {
  if (!out) return;
  mkdirSync(resolve(out), { recursive: true });
  const kept = join(resolve(out), basename(archive));
  writeFileSync(kept, readFileSync(archive));
  say(`package: ${kept}`);
}

export async function main(argv) {
  const options = readArguments(argv);
  if (options.help) { process.stdout.write(USAGE); return; }
  const token = publishToken();
  if (options.status) {
    if (!UPLOAD_ID.test(options.status)) throw new Stop('--status takes an upload id: upl_ and 24 characters', 64);
    if (!token) throw new Stop('TIMON_PUBLISH_TOKEN is missing', 64);
    finish(await follow(options.site, token, options.status, options));
    return;
  }
  const sending = !options.pack && !options['dry-run'];
  const key = options.pack ? null : publisherKey(options.key);
  // Said before a build of several minutes, not after it.
  if (sending && !key) throw new Stop('the publisher key is missing: TIMON_PUBLISHER_KEY, or --key <file>', 64);
  if (sending && !token) throw new Stop('TIMON_PUBLISH_TOKEN is missing', 64);
  const notes = readNotes(options.notes);

  const work = mkdtempSync(join(tmpdir(), 'timon-publish-'));
  try {
    const draft = unsignedArchive(options, work);
    const dir = extract(draft, join(work, 'package'));
    rmSync(join(dir, 'SIGNATURE'), { force: true });
    let pkg;
    try {
      pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    } catch {
      throw new Stop('package.json is not valid JSON');
    }
    const problems = problemsOf(pkg, filesOf(dir), options);
    if (problems.length > 0) throw new Stop(`the marketplace would refuse this package:\n${problems.map((line) => `  - ${line}`).join('\n')}`);
    const what = `${pkg.timon.id} ${pkg.version}`;

    if (options.pack) {
      keep(draft, options.out ?? '.');
      say(`${what}: built and packed, not signed`);
      return;
    }
    const archive = key ? signAndPack(dir, pkg, key, work) : draft;
    const { size } = statSync(archive);
    if (size > MAX_ARCHIVE_BYTES) throw new Stop(`the package is ${size} bytes, ${MAX_ARCHIVE_BYTES} at most`);
    say(`${what}: ${filesOf(dir).length} files, ${Math.ceil(size / 1024)} kB, ${key ? `signed with ${key.keyId}` : 'NOT signed (no key given)'}`);
    keep(archive, options.out);

    if (options['dry-run']) {
      if (token) await checkToken(options.site, token);
      finish(`${what}: dry run, nothing was sent. ${token ? 'The site accepts the token.' : 'No token given, so it was not checked.'}`);
      return;
    }
    const uploadId = await upload(options.site, token, archive, notes);
    say(`sent: ${uploadId}`);
    finish(await follow(options.site, token, uploadId, options));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** The last word, also at the top of the run's page on GitHub. */
function annotate(level, message) {
  if (process.env.GITHUB_ACTIONS !== 'true') return;
  say(`::${level} title=Timon marketplace::${message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')}`);
}

function finish(message) {
  say(message);
  annotate('notice', message);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    // Anything but a Stop is the network, or a bug: its message, without a page of stack.
    const message = error instanceof Stop ? error.message : `${error.message}${error.cause?.code ? ` (${error.cause.code})` : ''}`;
    process.stderr.write(`publish-plugin: ${message}\n`);
    annotate('error', message);
    process.exitCode = error instanceof Stop ? error.code : 1;
  }
}
