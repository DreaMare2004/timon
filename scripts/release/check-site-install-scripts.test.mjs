import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { EXIT, ROOT, checkSiteInstallScripts, expectedScripts, formatReport, main, parseArgs } from './check-site-install-scripts.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const scripts = { 'install.sh': Buffer.from('#!/bin/sh\necho timon\n'), 'install.ps1': Buffer.from('Write-Host timon\r\n') };

// A stand-in for the site: what it serves by path, and the URLs it was asked for.
function site(served, { status = 200, url } = {}) {
  const fetchImpl = async (target, init) => {
    fetchImpl.calls.push({ url: target, init });
    const body = served[new URL(target).pathname.slice(1)];
    const response = body === undefined ? new Response('not found', { status: 404 }) : new Response(body, { status });
    if (url) Object.defineProperty(response, 'url', { value: url });
    return response;
  };
  fetchImpl.calls = [];
  return fetchImpl;
}
const lines = () => { const out = []; return { out, print: (line) => out.push(line) }; };

test('identical scripts: exit 0, each line names its size and sha256', async () => {
  const fetchImpl = site(scripts);
  const result = await checkSiteInstallScripts({ scripts, fetchImpl });
  assert.equal(result.status, 'identical');
  assert.deepEqual(fetchImpl.calls.map((call) => call.url), ['https://timon-ai.com/install.sh', 'https://timon-ai.com/install.ps1']);
  assert.equal(fetchImpl.calls[0].init.headers['Cache-Control'], 'no-cache');
  const report = formatReport(result, { ref: 'v0.1.12', commit: 'a'.repeat(40) });
  assert.equal(report.length, 2);
  assert.match(report[0], new RegExp(`install\\.sh: identical to scripts/install\\.sh at v0\\.1\\.12 \\(aaaaaaaaaaaa\\) \\(${scripts['install.sh'].length} bytes, sha256 ${sha(scripts['install.sh'])}\\)`));
  // Nothing to annotate when the site is right.
  assert.ok(formatReport(result, { ref: 'r', annotate: true }).every((line) => !line.startsWith('::')));
});

test('a different script: exit 1 with the size difference, both digests and what to do', async () => {
  const stale = Buffer.from('#!/bin/sh\n');
  const result = await checkSiteInstallScripts({ scripts, fetchImpl: site({ ...scripts, 'install.ps1': stale }) });
  assert.equal(result.status, 'mismatch');
  assert.equal(EXIT[result.status], 1);
  const report = formatReport(result, { ref: 'v0.1.12', commit: 'b'.repeat(40) }).join('\n');
  assert.match(report, /install\.sh: identical/);
  const diff = stale.length - scripts['install.ps1'].length;
  assert.match(report, new RegExp(`install\\.ps1: DIFFERS .* serves ${stale.length} bytes \\(${diff}\\), sha256 ${sha(stale)}; expected ${scripts['install.ps1'].length} bytes, sha256 ${sha(scripts['install.ps1'])}`));
  assert.match(report, /resynchronise the site repository \(timon-site\) .* at v0\.1\.12 \(bbbbbbbbbbbb\)/);
  // A line ending rewritten by the site is a difference too: the check is byte for byte.
  const crlf = await checkSiteInstallScripts({ scripts, fetchImpl: site({ ...scripts, 'install.sh': Buffer.from('#!/bin/sh\r\necho timon\r\n') }) });
  assert.equal(crlf.status, 'mismatch');
});

test('annotated, a difference is an error on the run page and the identical script stays plain', async () => {
  const result = await checkSiteInstallScripts({ scripts, fetchImpl: site({ ...scripts, 'install.sh': Buffer.from('old') }) });
  const report = formatReport(result, { ref: 'r', annotate: true });
  assert.equal(report.length, 3);
  assert.match(report[0], /^::error title=Site install scripts::install\.sh: DIFFERS/);
  assert.match(report[1], /^install\.ps1: identical/);
  assert.match(report[2], /^::error title=Site install scripts::https:\/\/timon-ai\.com is out of date/);
  // One annotation per line: the runner reads a command up to the end of its line.
  assert.ok(report.every((line) => !line.includes('\n')));
  const down = await checkSiteInstallScripts({ scripts, fetchImpl: async () => { throw new TypeError('fetch failed'); } });
  assert.ok(formatReport(down, { ref: 'r', annotate: true }).every((line) => line.startsWith('::warning title=Site install scripts::')));
});

test('a script the site does not serve, or serves from another domain, is a mismatch', async () => {
  const missing = await checkSiteInstallScripts({ scripts, fetchImpl: site({ 'install.sh': scripts['install.sh'] }) });
  assert.equal(missing.status, 'mismatch');
  assert.match(formatReport(missing, { ref: 'r' }).join('\n'), /install\.ps1: DIFFERS from scripts\/install\.ps1 at r: HTTP 404, not served/);
  const elsewhere = await checkSiteInstallScripts({ scripts, fetchImpl: site(scripts, { url: 'https://cdn.example.net/install.sh' }) });
  assert.equal(elsewhere.status, 'mismatch');
  assert.match(formatReport(elsewhere, { ref: 'r' }).join('\n'), /redirected off the site to https:\/\/cdn\.example\.net/);
});

test('the site down: exit 2, unless a script was already found to differ', async () => {
  const down = async () => { throw new TypeError('fetch failed'); };
  const result = await checkSiteInstallScripts({ scripts, fetchImpl: down });
  assert.equal(result.status, 'network');
  assert.equal(EXIT[result.status], 2);
  const report = formatReport(result, { ref: 'r' }).join('\n');
  assert.match(report, /install\.sh: cannot reach https:\/\/timon-ai\.com\/install\.sh \(fetch failed\)/);
  assert.match(report, /could not be checked/);
  assert.equal((await checkSiteInstallScripts({ scripts, fetchImpl: site(scripts, { status: 503 }) })).status, 'network');
  let first = true;
  const half = async (url) => { if (first) { first = false; return new Response('stale', { status: 200 }); } return down(url); };
  assert.equal((await checkSiteInstallScripts({ scripts, fetchImpl: half })).status, 'mismatch');
});

test('arguments: a ref, annotations, an https origin only', () => {
  assert.deepEqual(parseArgs([]), { ref: 'HEAD', site: 'https://timon-ai.com', annotate: false });
  assert.deepEqual(parseArgs(['--ref', 'v0.1.11', '--annotate', '--site', 'https://staging.timon-ai.com']), { ref: 'v0.1.11', site: 'https://staging.timon-ai.com', annotate: true });
  for (const bad of [['--site', 'http://timon-ai.com'], ['--site', 'https://timon-ai.com/x'], ['--site', 'nope'], ['--ref'], ['--ref', '--annotate'], ['--fetch']]) assert.throws(() => parseArgs(bad));
});

test('main compares the site with scripts/ at the ref and returns the exit status', async () => {
  const expected = expectedScripts(ROOT, 'HEAD');
  assert.equal(expected.commit, head);
  assert.ok(expected.scripts['install.sh'].toString('utf8').startsWith('#!'));
  const { out, print } = lines();
  assert.equal(await main([], { fetchImpl: site(expected.scripts), print }), 0);
  assert.equal(out.length, 2);
  assert.match(out[0], new RegExp(`install\\.sh: identical to scripts/install\\.sh at HEAD \\(${head.slice(0, 12)}\\)`));
  // A full sha as the ref, as release.yml passes it: named once, not twice.
  const { out: bySha, print: printSha } = lines();
  assert.equal(await main(['--ref', head], { fetchImpl: site(expected.scripts), print: printSha }), 0);
  assert.match(bySha[0], new RegExp(`at ${head} \\(`));
  const { out: diff, print: report } = lines();
  assert.equal(await main(['--ref', 'HEAD', '--annotate'], { fetchImpl: site({ ...expected.scripts, 'install.sh': Buffer.from('old') }), print: report }), 1);
  assert.match(diff.at(-1), /^::error .*resynchronise the site repository/);
  assert.equal(await main(['--ref', 'HEAD'], { fetchImpl: async () => { throw new Error('ENOTFOUND'); }, print: () => {} }), 2);
  assert.throws(() => expectedScripts(ROOT, 'no-such-ref-anywhere'), /git rev-parse/);
});
