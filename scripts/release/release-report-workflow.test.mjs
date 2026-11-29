/**
 * .github/workflows/release-report.yml tells the maintainers about a release
 * when it fails and when the version is out, and nothing else. Static checks
 * on what it may reach, then its script run against a stand-in `gh` for each
 * outcome of a Release run.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { readWorkflow } from './workflow-text.mjs';

const wf = readWorkflow('release-report.yml');
const release = readWorkflow('release.yml');
const STEP = 'Open, update or close the release failure issue';

test('release-report.yml follows the Release workflow on main, and nothing else', () => {
  const { names, block } = wf.triggers();
  assert.deepEqual(names, ['workflow_run']);
  const followed = /^ {4}workflows: \[([^\]]+)\]$/m.exec(block)?.[1];
  assert.equal(followed, /^name: (.+)$/m.exec(release.text)?.[1], 'the name release.yml carries');
  assert.match(block, /^ {4}types: \[completed\]$/m);
  assert.deepEqual([...wf.jobs().keys()], ['report']);
  assert.equal(wf.keyOf('report', 'if'), "github.repository == 'ai-timon/timon' && github.event.workflow_run.head_branch == 'main'");
});

test('the report reads runs and contents, writes issues, and runs no code of the repository', () => {
  assert.match(wf.text, /^permissions: \{\}$/m);
  assert.deepEqual(wf.blockOf('report', 'permissions').map((line) => line.trim()), ['actions: read', 'contents: read', 'issues: write']);
  const report = wf.job('report').join('\n');
  assert.doesNotMatch(report, /actions\/checkout@|actions\/setup-node@|\bnpm\b|\bnpx\b|\bnode\b|secrets\./);
  const step = wf.stepNamed('report', STEP);
  const env = step.split('\n').map((line) => /^ {10}([A-Z_]+): (.+)$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2].trim()]);
  assert.deepEqual(env.map(([name]) => name), ['GH_TOKEN', 'REPO', 'RUN_ID', 'RUN_URL', 'CONCLUSION', 'SHA']);
  assert.equal(Object.fromEntries(env).GH_TOKEN, '${{ github.token }}');
  const run = script();
  assert.doesNotMatch(run, /\$\{\{/, 'values come through the environment, never pasted into the script');
  assert.doesNotMatch(/body=\$\(printf '([^']+)'/.exec(run)?.[1] ?? '', /TOKEN|KEY|secret/i);
});

test('the report knows the publish job by the name release.yml gives it', () => {
  assert.match(script(), new RegExp(`select\\(\\.name == "${release.keyOf('publish', 'name')}" and \\.conclusion == "success"\\)`));
});

/** The step's script, as the runner gets it: from the raw text, a `#` inside a string included. */
function script() {
  const blocks = wf.runBlocks().filter((block) => block.includes('title="Release failed"'));
  assert.equal(blocks.length, 1);
  return blocks[0].split('\n').map((line) => line.replace(/^ {10}/, '')).join('\n');
}

/**
 * Runs the script as GitHub's `bash -e` does, with a `gh` that answers from
 * `answers` and logs every call: what the report asked GitHub to write.
 */
function report({ conclusion, failed = '', published = '0', issue = '' }) {
  const dir = mkdtempSync(join(tmpdir(), 'release-report-'));
  try {
    const log = join(dir, 'calls');
    writeFileSync(log, '');
    writeFileSync(join(dir, 'gh'), `#!/usr/bin/env bash
all="$*"; echo "\${all//$'\\n'/ | }" >> "$GH_LOG"
case "$1 $2" in
  "run view") case "$*" in *failure*) printf '%s\\n' "$STUB_FAILED" ;; *) printf '%s\\n' "$STUB_PUBLISHED" ;; esac ;;
  "issue list") printf '%s\\n' "$STUB_ISSUE" ;;
  "api repos/o/r/contents/"*) echo 0.1.13 ;;
  "api repos/o/r/releases/tags/v0.1.13") echo https://github.com/o/r/releases/tag/v0.1.13 ;;
  "issue create"|"issue comment"|"issue close") ;;
  *) echo "unexpected gh $*" >&2; exit 2 ;;
esac
`);
    chmodSync(join(dir, 'gh'), 0o755);
    const run = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', script()], {
      encoding: 'utf8',
      env: {
        PATH: `${dir}${delimiter}${process.env.PATH}`, GH_LOG: log,
        STUB_FAILED: failed, STUB_PUBLISHED: published, STUB_ISSUE: issue,
        GH_TOKEN: 'x', REPO: 'o/r', RUN_ID: '42', RUN_URL: 'https://github.com/o/r/actions/runs/42', CONCLUSION: conclusion, SHA: 'abc123',
      },
    });
    assert.equal(run.status, 0, `${run.stdout}${run.stderr}`);
    const writes = readFileSync(log, 'utf8').split('\n').filter((line) => /^issue (create|comment|close)/.test(line));
    return { writes, out: run.stdout };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('a failed release opens one issue, or comments on the one open, with the run and the failed jobs', { skip: process.platform === 'win32' }, () => {
  const first = report({ conclusion: 'failure', failed: 'build / build · mac' });
  assert.equal(first.writes.length, 1);
  assert.match(first.writes[0], /^issue create -R o\/r --title Release failed --body The release of `main` failed\./);
  assert.match(first.writes[0], /Run: https:\/\/github\.com\/o\/r\/actions\/runs\/42/);
  assert.match(first.writes[0], /Version: 0\.1\.13/);
  assert.match(first.writes[0], /Failed jobs: build \/ build · mac/);
  const again = report({ conclusion: 'failure', failed: 'publish the release', issue: '17' });
  assert.equal(again.writes.length, 1);
  assert.match(again.writes[0], /^issue comment -R o\/r 17 --body /);
});

test('a published release closes the open failure issue with its address, and posts nothing else', { skip: process.platform === 'win32' }, () => {
  const closed = report({ conclusion: 'success', published: '1', issue: '17' });
  assert.deepEqual(closed.writes, ['issue close -R o/r 17 --comment v0.1.13 is out: https://github.com/o/r/releases/tag/v0.1.13']);
  assert.match(closed.out, /::notice title=Release published::v0\.1\.13/);
  assert.deepEqual(report({ conclusion: 'success', published: '1' }).writes, [], 'no open issue: the release is the announcement');
});

test('a run that releases nothing, or that a newer one cancelled, says nothing', { skip: process.platform === 'win32' }, () => {
  assert.deepEqual(report({ conclusion: 'success', issue: '17' }).writes, []);
  assert.deepEqual(report({ conclusion: 'cancelled', issue: '17' }).writes, []);
});
