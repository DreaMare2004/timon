// The publishing tool of examples/publishing-repository, against a site played
// by this file. The real site is tried by hand (docs/MARKETPLACE-E2E.md of the
// maintainers): what is held here is what a publisher's CI relies on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPluginFiles } from '../orchestrator/src/plugins/signature.ts';
import { findingsOf, parseTag, problemsOf } from '../examples/publishing-repository/scripts/publish-plugin.mjs';

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), '..', 'examples', 'publishing-repository');
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const PEM = privateKey.export({ type: 'pkcs8', format: 'pem' });
const TOKEN = `tmk_${'a'.repeat(43)}`;
const UPLOAD = `upl_${'b'.repeat(24)}`;
const SECRETS = { TIMON_PUBLISH_TOKEN: TOKEN, TIMON_PUBLISHER_KEY: PEM };

const hello = () => JSON.parse(readFileSync(join(TEMPLATE, 'plugins', 'hello-beta', 'package.json'), 'utf8'));

/** A repository of our own, with one plugin whose manifest is changed. */
function repository(change = (pkg) => pkg) {
  const root = mkdtempSync(join(tmpdir(), 'publish-plugin-'));
  cpSync(TEMPLATE, root, { recursive: true });
  writeFileSync(join(root, 'plugins', 'hello-beta', 'package.json'), JSON.stringify(change(hello()), null, 2));
  return root;
}

/** The tool as CI runs it. */
function tool(root, args, env = {}) {
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('TIMON_PUBLISH')));
  return new Promise((done) => {
    const child = spawn(process.execPath, ['scripts/publish-plugin.mjs', ...args], { cwd: root, env: { ...inherited, GITHUB_ACTIONS: '', ...env } });
    let out = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { out += chunk; });
    child.on('close', (code) => done({ code, out }));
  });
}

/** The site: `answers` are the replies to the status route, the last one repeated. */
async function site(t, { upload = [202, { uploadId: UPLOAD }], answers = [] } = {}) {
  const seen = { uploads: [], authorizations: new Set() };
  const server = createServer((request, response) => {
    seen.authorizations.add(request.headers.authorization);
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', async () => {
      let [status, body] = [404, { error: 'not_found', message: 'No such upload.' }];
      if (request.method === 'POST') {
        seen.uploads.push(await new Response(Buffer.concat(chunks), { headers: { 'content-type': request.headers['content-type'] } }).formData());
        [status, body] = upload;
      } else if (request.url === `/api/v1/publish/${UPLOAD}`) {
        [status, body] = answers.length > 1 ? answers.shift() : answers[0];
      }
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  return { seen, at: ['--site', `http://127.0.0.1:${server.address().port}`, '--interval', '0.05', '--timeout', '0.5'] };
}
const state = (status, more = {}) => [200, { pluginId: 'hello-beta', version: hello().version, status, reason: null, report: null, ...more }];

/** An archive, extracted: its folder and the files it ships. */
function open(archive) {
  const dir = mkdtempSync(join(tmpdir(), 'publish-plugin-archive-'));
  writeFileSync(join(dir, 'a.tgz'), archive);
  execFileSync('tar', ['-xzf', 'a.tgz'], { cwd: dir });
  const root = join(dir, 'package');
  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).split('\\').join('/'));
  return { root, files };
}

test('a release: packed without any secret, then signed, sent and followed until a person has to decide', async (t) => {
  // The build writes down what it sees of the secrets, and `files` forgets SIGNATURE.
  const root = repository((pkg) => ({ ...pkg, files: ['lib', 'icon.svg', 'README.md'], scripts: { build: 'node build.mjs' } }));
  writeFileSync(join(root, 'plugins', 'hello-beta', 'build.mjs'),
    "import { writeFileSync } from 'node:fs';\nwriteFileSync('lib/seen.js', `// ${process.env.TIMON_PUBLISH_TOKEN} ${process.env.TIMON_PUBLISHER_KEY}\\n`);\n");
  const tag = `hello-beta-v${hello().version}`;
  const packed = await tool(root, ['--tag', tag, '--pack', '--install', '--out', 'package'], SECRETS);
  assert.equal(packed.code, 0, packed.out);
  const [archive] = readdirSync(join(root, 'package'));

  const { seen, at } = await site(t, { answers: [state('received'), [503, {}], state('scanning'), state('review')] });
  writeFileSync(join(root, 'notes.md'), 'What is new.\n');
  const sent = await tool(root, [join('package', archive), '--tag', tag, '--notes', 'notes.md', ...at], { ...SECRETS, GITHUB_ACTIONS: 'true' });
  assert.equal(sent.code, 0, sent.out);
  assert.match(sent.out, /status: scanning\nstatus: review\n/);
  assert.match(sent.out, /::notice title=Timon marketplace::hello-beta .*A person from Timon now decides/);
  assert.ok(!sent.out.includes(TOKEN) && !sent.out.includes('PRIVATE KEY'));

  assert.deepEqual([...seen.authorizations], [`Bearer ${TOKEN}`]);
  assert.equal(seen.uploads.length, 1);
  assert.equal(seen.uploads[0].get('releaseNotes'), 'What is new.');
  const { root: dir, files } = open(Buffer.from(await seen.uploads[0].get('archive').arrayBuffer()));
  assert.equal(readFileSync(join(dir, 'lib', 'seen.js'), 'utf8'), '// undefined undefined\n');
  // The daemon's own hash, and the shape the site checks.
  const { publisher, ...rest } = JSON.parse(readFileSync(join(dir, 'SIGNATURE'), 'utf8'));
  assert.deepEqual(rest, {});
  assert.deepEqual(Object.keys(publisher), ['alg', 'keyId', 'hash', 'sig']);
  assert.match(publisher.keyId, /^pub-[a-f0-9]{16}$/);
  assert.equal(publisher.hash, hashPluginFiles(dir, files.filter((file) => file !== 'SIGNATURE')));
  assert.ok(verify(null, Buffer.from(publisher.hash, 'hex'), createPublicKey(publicKey.export({ type: 'spki', format: 'pem' })), Buffer.from(publisher.sig, 'base64')));
});

test('a rehearsal sends nothing and says whether the token is accepted', async (t) => {
  const root = repository();
  const { seen, at } = await site(t);
  const good = await tool(root, ['plugins/hello-beta', '--dry-run', '--out', 'kept', ...at], SECRETS);
  assert.equal(good.code, 0, good.out);
  assert.match(good.out, /nothing was sent\. The site accepts the token/);
  assert.equal(seen.uploads.length, 0);
  assert.equal(readdirSync(join(root, 'kept')).length, 1);
  // The working folder is left as it was.
  assert.ok(!existsSync(join(root, 'plugins', 'hello-beta', 'SIGNATURE')));

  const bare = await tool(root, ['plugins/hello-beta', '--dry-run', ...at]);
  assert.equal(bare.code, 0, bare.out);
  assert.match(bare.out, /NOT signed[\s\S]*No token given/);
});

test('a refused version ends in an error that says why, on lines GitHub cannot take for commands', async (t) => {
  const root = repository();
  const report = { steps: [{ step: 4, name: 'preship', verdict: 'block', findings: [
    { rule: 'preship/machine-path', verdict: 'block', message: 'a path\n::set-output name=x::y', file: 'lib/index.js', line: 3 }, { rule: 'a/b', verdict: 'ok', message: 'fine' }] }] };
  const { at } = await site(t, { answers: [state('rejected', { reason: 'Refused by the checks.', report })] });
  const { code, out } = await tool(root, ['plugins/hello-beta', ...at], SECRETS);
  assert.equal(code, 1);
  assert.match(out, /^- block preship\/machine-path \(lib\/index\.js:3\): a path ::set-output/m);
  assert.doesNotMatch(out, /^::/m);
  assert.match(out, /is rejected: Refused by the checks\. Fix it/);
  assert.equal(findingsOf(report).length, 1);
  assert.deepEqual(findingsOf(null), []);
});

test('the site\'s refusals are repeated, a version still being checked is not one, and an upload is never sent twice', async (t) => {
  const root = repository();
  const exists = await site(t, { upload: [409, { error: 'version_exists', message: 'Version 0.1.3 was already uploaded.' }] });
  const refused = await tool(root, ['plugins/hello-beta', ...exists.at], SECRETS);
  assert.equal(refused.code, 1);
  assert.match(refused.out, /409 version_exists: Version 0\.1\.3 was already uploaded\. Raise the version/);
  assert.equal(exists.seen.uploads.length, 1);

  const slow = await site(t, { answers: [state('scanning')] });
  const waiting = await tool(root, ['plugins/hello-beta', ...slow.at.slice(0, 4), '--timeout', '0.005'], SECRETS);
  assert.equal(waiting.code, 2, waiting.out);
  assert.match(waiting.out, new RegExp(`do not send it again, follow it with --status ${UPLOAD}`));

  const published = await site(t, { answers: [state('published')] });
  const followed = await tool(root, ['--status', UPLOAD, ...published.at], SECRETS);
  assert.equal(followed.code, 0, followed.out);
  assert.match(followed.out, /Published\./);
});

test('nothing is sent without both secrets, in clear, or for a package the marketplace would refuse', async (t) => {
  const root = repository((pkg) => ({ ...pkg, engines: undefined }));
  const { seen, at } = await site(t);
  for (const [args, env, why] of [
    [at, { TIMON_PUBLISH_TOKEN: TOKEN }, /publisher key is missing/],
    [at, { TIMON_PUBLISHER_KEY: PEM }, /TIMON_PUBLISH_TOKEN is missing/],
    [at, { ...SECRETS, TIMON_PUBLISH_TOKEN: 'tmk_short' }, /is not an API token/],
    [at, { ...SECRETS, TIMON_PUBLISHER_KEY: 'not a key' }, /cannot be read/],
    [['--site', 'http://example.com'], SECRETS, /must be an https/],
    [at, SECRETS, /`engines\.node` is missing/],
  ]) {
    const { code, out } = await tool(root, ['plugins/hello-beta', ...args], env);
    assert.notEqual(code, 0, out);
    assert.match(out, why);
  }
  assert.equal(seen.uploads.length + seen.authorizations.size, 0);
});

test('a tag names a plugin and its version, and the manifest must agree', () => {
  assert.deepEqual(parseTag('hello-beta-v0.1.3'), { id: 'hello-beta', version: '0.1.3' });
  assert.deepEqual(parseTag('hello-beta-v0.2.0-beta.1'), { id: 'hello-beta', version: '0.2.0-beta.1' });
  assert.deepEqual(parseTag('v1.0.0'), { id: null, version: '1.0.0' });
  for (const tag of ['hello-beta', 'v1.0', '../x-v1.0.0', 'v1.0.0-rc.1', 'v1.0.0;id']) assert.throws(() => parseTag(tag), /neither/, tag);

  const files = ['README.md'];
  assert.deepEqual(problemsOf(hello(), files, { tag: parseTag(`hello-beta-v${hello().version}`) }), []);
  assert.match(problemsOf(hello(), files, { tag: parseTag('hello-beta-v9.0.0') }).join(), /the tag says 9\.0\.0/);
  assert.match(problemsOf(hello(), files, { tag: parseTag(`other-v${hello().version}`) }).join(), /names the plugin other/);
  assert.match(problemsOf({ ...hello(), timon: { ...hello().timon, apiVersion: 40 } }, files).join(), /accepts 38 at most/);
  assert.match(problemsOf(hello(), [...files, '.npmrc']).join(), /\.npmrc/);
});

test('in the workflow, the secrets stay out of the job that runs the plugin\'s build, and every action is pinned', () => {
  const workflow = readFileSync(join(TEMPLATE, '.github', 'workflows', 'publish.yml'), 'utf8');
  const [before, publish] = workflow.split('\n  publish:\n');
  assert.doesNotMatch(before, /secrets\./);
  assert.match(publish, /secrets\.TIMON_PUBLISH_TOKEN[\s\S]*secrets\.TIMON_PUBLISHER_KEY/);
  assert.match(publish, /environment: marketplace/);
  assert.doesNotMatch(publish, /npm (ci|install|run)/);
  for (const [, ref] of workflow.matchAll(/uses: \S+@(\S+)/g)) assert.match(ref, /^[a-f0-9]{40}$/);
  // The tag, the notes and the input are anyone's text: never written into a command.
  for (const [, script] of workflow.matchAll(/run: \|\n((?: {10}.*\n)+)/g)) assert.doesNotMatch(script, /\$\{\{/);
});
