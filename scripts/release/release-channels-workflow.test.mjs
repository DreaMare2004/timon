/**
 * Static checks on .github/workflows/release-promote.yml and
 * release-rollback.yml, the two workflows that move the update channels after
 * a publication: they hold the list-signing keys, so what reaches them is
 * fixed by their text.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readWorkflow } from './workflow-text.mjs';

const promote = readWorkflow('release-promote.yml');
const rollback = readWorkflow('release-rollback.yml');
const KEYS = ['TIMON_RELEASE_ED25519_KEY', 'TIMON_RELEASE_P256_KEY'];
const FORBIDDEN_TRIGGERS = ['push', 'pull_request', 'pull_request_target', 'workflow_run', 'issue_comment', 'repository_dispatch'];

test('the promotion runs every hour and by hand; the withdrawal by hand only, with a version', () => {
  const p = promote.triggers();
  assert.deepEqual(p.names, ['schedule', 'workflow_dispatch']);
  assert.match(p.block, /^ {4}- cron: '23 \* \* \* \*'$/m);
  assert.doesNotMatch(p.block, /inputs:/);
  const r = rollback.triggers();
  assert.deepEqual(r.names, ['workflow_dispatch']);
  assert.match(r.block, /^ {6}version:\n(?: {8}.*\n)*? {8}required: true\n/m);
  assert.match(r.block, /^ {6}to:\n(?: {8}.*\n)*? {8}required: false\n/m);
  for (const wf of [promote, rollback]) {
    for (const forbidden of FORBIDDEN_TRIGGERS) assert.doesNotMatch(wf.code, new RegExp(`^ {2}${forbidden}:`, 'm'), `${wf.name}: ${forbidden}`);
  }
});

test('only main of this repository moves a channel, and the keys live in the release environment only', () => {
  assert.deepEqual([...promote.jobs().keys()], ['decide', 'promote']);
  assert.deepEqual([...rollback.jobs().keys()], ['rollback']);
  for (const [wf, job] of [[promote, 'decide'], [rollback, 'rollback']]) {
    assert.equal(wf.keyOf(job, 'if'), "github.repository == 'ai-timon/timon' && github.ref == 'refs/heads/main'", `${wf.name} ${job}`);
  }
  assert.equal(promote.keyOf('promote', 'needs'), 'decide');
  assert.equal(promote.keyOf('promote', 'if'), "needs.decide.outputs.due == 'true' && github.ref == 'refs/heads/main'");
  assert.equal(promote.keyOf('decide', 'environment'), undefined, 'deciding needs no key and makes no deployment');
  assert.equal(promote.keyOf('promote', 'environment'), 'release');
  assert.equal(rollback.keyOf('rollback', 'environment'), 'release');
  assert.doesNotMatch(promote.job('decide').join('\n'), /secrets\./);
});

test('each key is named on the one step that signs, as a step variable', () => {
  for (const [wf, job, stepName] of [[promote, 'promote', 'Promote and re-sign the release lists'], [rollback, 'rollback', 'Withdraw the version and re-sign the release lists']]) {
    const named = [...wf.code.matchAll(/secrets\.([A-Za-z0-9_]+)/g)].map((m) => m[1]);
    assert.deepEqual([...new Set(named)].sort(), [...KEYS].sort(), wf.name);
    assert.equal(named.length, KEYS.length, `${wf.name}: each key once`);
    const readers = wf.steps(job).filter((step) => step.some((line) => /secrets\./.test(line)));
    assert.equal(readers.length, 1);
    assert.match(readers[0].join('\n'), new RegExp(`name: ${stepName}`));
    for (const line of readers[0].filter((l) => /secrets\./.test(l))) assert.match(line, /^ {10}(TIMON_RELEASE_ED25519_KEY|TIMON_RELEASE_P256_KEY): \$\{\{ secrets\.\1 \}\}\s*$/);
    assert.ok(!wf.job(job).some((line) => /^ {4}env:/.test(line)), `${wf.name}: a job-wide env`);
    assert.doesNotMatch(wf.code.slice(0, wf.code.indexOf('\njobs:')), /secrets\.|^env:/m);
    assert.doesNotMatch(wf.code, /\bnpm\b|\bnpx\b|cache: npm/, `${wf.name}: the jobs that hold the keys install nothing`);
    assert.match(wf.code, /package-manager-cache: false/);
  }
});

test('permissions: read by default, contents written by the signing jobs only, issues read where the alerts are', () => {
  const granted = (wf, job) => wf.blockOf(job, 'permissions').map((line) => line.trim());
  for (const wf of [promote, rollback]) {
    assert.match(wf.text, /^permissions:\n {2}contents: read\n/m);
    assert.doesNotMatch(wf.code, /write-all|read-all|id-token|attestations|pull-requests: write|issues: write/);
  }
  assert.deepEqual(granted(promote, 'decide'), ['contents: read', 'issues: read']);
  assert.deepEqual(granted(promote, 'promote'), ['contents: write', 'issues: read']);
  assert.deepEqual(granted(rollback, 'rollback'), ['contents: write']);
});

test('the scripts they run: a decision without keys, then the move; the withdrawal names its version', () => {
  assert.match(promote.stepNamed('decide', 'Decide'), /run: node src\/scripts\/release\/channels\.mjs promote --check --hours "\$HOURS"$/m);
  assert.match(promote.stepNamed('decide', 'Decide'), /id: decide/);
  assert.match(promote.text, /due: \$\{\{ steps\.decide\.outputs\.due \}\}/);
  assert.match(promote.stepNamed('promote', 'Promote and re-sign'), /run: node src\/scripts\/release\/channels\.mjs promote --hours "\$HOURS"$/m);
  for (const job of ['decide', 'promote']) assert.match(promote.job(job).join('\n'), /HOURS: \$\{\{ vars\.RELEASE_PROMOTION_HOURS \|\| '24' \}\}/);
  const withdraw = rollback.stepNamed('rollback', 'Withdraw the version');
  assert.match(withdraw, /VERSION: \$\{\{ inputs\.version \}\}/);
  assert.match(withdraw, /TO: \$\{\{ inputs\.to \}\}/);
  assert.match(withdraw, /node src\/scripts\/release\/channels\.mjs rollback --version "\$VERSION" --to "\$TO"/);
  assert.match(withdraw, /node src\/scripts\/release\/channels\.mjs rollback --version "\$VERSION"\n/);
  for (const wf of [promote, rollback]) assert.doesNotMatch(wf.code, /continue-on-error|\|\| true|gh pr |git push|git commit/);
});

test('one move of the lists at a time, never cancelled half-way, and apart from the release itself', () => {
  for (const [wf, job] of [[promote, 'promote'], [rollback, 'rollback']]) {
    assert.deepEqual(wf.blockOf(job, 'concurrency').map((line) => line.trim()), ['group: release-channels', 'cancel-in-progress: false'], wf.name);
    // The release's own group would let an hourly run evict a pending release.
    assert.doesNotMatch(wf.code, /group: release\s*$/m);
  }
  assert.equal(promote.blockOf('decide', 'concurrency'), null, 'deciding takes no place in the queue');
});

test('every action is pinned as in release.yml, every checkout drops its credential, every job has a time limit', () => {
  const release = readWorkflow('release.yml').pins();
  for (const wf of [promote, rollback]) {
    for (const [action, sha] of wf.pins()) if (release.has(action)) assert.equal(sha, release.get(action), `${wf.name}: ${action}`);
    assert.deepEqual(wf.checkoutsKeepingCredentials(), []);
    for (const block of wf.runBlocks()) assert.doesNotMatch(block, /\$\{\{/, `${wf.name}: expression inside run:\n${block}`);
    for (const job of wf.jobs().keys()) {
      const limit = Number(wf.keyOf(job, 'timeout-minutes'));
      assert.ok(limit > 0 && limit <= 30, `${wf.name} ${job}: timeout ${limit}`);
    }
  }
});
