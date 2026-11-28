#!/usr/bin/env node
/**
 * Checks that the site serves the one-line installers byte for byte as this
 * repository holds them at a commit.
 *
 *   node scripts/release/check-site-install-scripts.mjs [--ref <git ref>] [--site <https://host>] [--annotate]
 *
 * Compares `<site>/install.sh` and `<site>/install.ps1` with
 * `scripts/install.sh` and `scripts/install.ps1` at `--ref` (default `HEAD`).
 * `--annotate` prints the failures as GitHub Actions annotations, so that they
 * show on the run's summary page.
 *
 * Exit status: 0 both identical, 1 at least one differs (or is not served),
 * 2 the check could not run (the site unreachable, the ref unknown) and
 * nothing was found to differ.
 *
 * Why: the site lives in another repository and is deployed by hand. It once
 * served the scripts of an older version for two weeks while this repository
 * had changed them seven times, and nothing noticed: the release checked the
 * signed lists the site relays, never the scripts. release.yml runs this after
 * every publication, against the commit it tagged.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITE = 'https://timon-ai.com';
export const INSTALL_SCRIPTS = ['install.sh', 'install.ps1'];
export const EXIT = { identical: 0, mismatch: 1, network: 2 };
const DEFAULT_REF = 'HEAD';
const TIMEOUT_MS = 30_000;
const USAGE = 'Usage: node scripts/release/check-site-install-scripts.mjs [--ref <git ref>] [--site <https://host>] [--annotate]';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const describe = (bytes) => ({ size: bytes.length, sha256: sha256(bytes) });

export function parseArgs(args) {
  const opts = { ref: DEFAULT_REF, site: SITE, annotate: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--annotate') opts.annotate = true;
    else if (arg === '--ref' || arg === '--site') {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value\n${USAGE}`);
      opts[arg.slice(2)] = value;
    } else throw new Error(`Unexpected argument: ${arg}\n${USAGE}`);
  }
  let site;
  try { site = new URL(opts.site); } catch { throw new Error(`--site must be an https URL\n${USAGE}`); }
  if (site.protocol !== 'https:' || site.pathname !== '/' || site.search || site.hash) throw new Error(`--site must be an https origin such as ${SITE}`);
  opts.site = site.origin;
  return opts;
}

function git(root, args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'buffer', timeout: 120_000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.error?.message ?? result.stderr.toString().trim()}`);
  return result.stdout;
}

/** The scripts as the repository holds them at `ref`, and the commit it names. */
export function expectedScripts(root, ref) {
  const commit = git(root, ['rev-parse', '--verify', `${ref}^{commit}`]).toString().trim();
  const scripts = Object.fromEntries(INSTALL_SCRIPTS.map((name) => [name, git(root, ['show', `${commit}:scripts/${name}`])]));
  return { ref, commit, scripts };
}

/**
 * One served script against its expected bytes. A transport failure or a
 * server error is `network` (nothing is known); a client error, a redirect
 * off the site or different bytes is `mismatch` (the site is wrong).
 */
async function checkOne(name, expected, { site, fetchImpl, timeoutMs }) {
  const url = `${site}/${name}`;
  const want = describe(expected);
  let response;
  try {
    response = await fetchImpl(url, { headers: { 'User-Agent': 'timon-site-check', 'Cache-Control': 'no-cache' }, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    return { name, url, status: 'network', expected: want, error: error?.message ?? String(error) };
  }
  if (response.status >= 500) return { name, url, status: 'network', expected: want, error: `HTTP ${response.status}` };
  if (!response.ok) return { name, url, status: 'mismatch', expected: want, error: `HTTP ${response.status}, not served` };
  if (response.url && new URL(response.url).origin !== site) return { name, url, status: 'mismatch', expected: want, error: `redirected off the site to ${new URL(response.url).origin}` };
  let body;
  try { body = Buffer.from(await response.arrayBuffer()); }
  catch (error) { return { name, url, status: 'network', expected: want, error: error?.message ?? String(error) }; }
  const served = describe(body);
  return { name, url, status: body.equals(expected) ? 'identical' : 'mismatch', expected: want, served };
}

export async function checkSiteInstallScripts({ scripts, site = SITE, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS }) {
  const results = [];
  for (const name of INSTALL_SCRIPTS) results.push(await checkOne(name, scripts[name], { site, fetchImpl, timeoutMs }));
  const status = results.some((r) => r.status === 'mismatch') ? 'mismatch' : results.some((r) => r.status === 'network') ? 'network' : 'identical';
  return { status, results };
}

const signed = (n) => (n > 0 ? `+${n}` : String(n));

/**
 * Human lines for a check; the last one says what to do when it is not clean.
 * With `annotate`, a difference is a GitHub Actions error and an unreachable
 * site a warning, each on one line as the runner reads them.
 */
export function formatReport({ status, results }, { site = SITE, ref, commit, annotate = false }) {
  const at = `${ref}${commit && commit !== ref ? ` (${commit.slice(0, 12)})` : ''}`;
  const error = (line) => (annotate ? `::error title=Site install scripts::${line}` : line);
  const warning = (line) => (annotate ? `::warning title=Site install scripts::${line}` : line);
  const lines = results.map((r) => {
    const want = `${r.expected.size} bytes, sha256 ${r.expected.sha256}`;
    if (r.status === 'identical') return `${r.name}: identical to scripts/${r.name} at ${at} (${want})`;
    if (r.served) return error(`${r.name}: DIFFERS from scripts/${r.name} at ${at}: the site serves ${r.served.size} bytes (${signed(r.served.size - r.expected.size)}), sha256 ${r.served.sha256}; expected ${want}`);
    if (r.status === 'mismatch') return error(`${r.name}: DIFFERS from scripts/${r.name} at ${at}: ${r.error}; expected ${want}`);
    return warning(`${r.name}: cannot reach ${r.url} (${r.error})`);
  });
  if (status === 'mismatch') lines.push(error(`${site} is out of date: resynchronise the site repository (timon-site) with scripts/install.sh and scripts/install.ps1 at ${at}, deploy it, then run this check again`));
  if (status === 'network') lines.push(warning(`${site} could not be checked: nothing is known about the scripts it serves, run this check again`));
  return lines;
}

export async function main(args = process.argv.slice(2), { root = ROOT, fetchImpl = globalThis.fetch, print = console.log } = {}) {
  const opts = parseArgs(args);
  const { ref, commit, scripts } = expectedScripts(root, opts.ref);
  const result = await checkSiteInstallScripts({ scripts, site: opts.site, fetchImpl });
  for (const line of formatReport(result, { site: opts.site, ref, commit, annotate: opts.annotate })) print(line);
  return EXIT[result.status];
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = EXIT.network; });
}
