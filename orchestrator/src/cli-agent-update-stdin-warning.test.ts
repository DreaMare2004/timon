/**
 * `timon agent update` takes piped stdin as the new system prompt, even next to
 * config flags. Where stdin is the script itself (`ssh host 'bash -s'`, CI,
 * `while read`), the prompt was overwritten without a word (#680): the CLI now
 * says so on stderr, and only when it really happens.
 *
 * HTTP witness on `127.0.0.1:0`, never the daemon of the machine.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { spawn } from 'node:child_process';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const TIMON = fileURLToPath(new URL('../bin/timon', import.meta.url));
const UPDATE = ['agent', 'update', 'a', '--model', 'new'];
const WARNING = /timon: warning: replacing the system prompt of "a"/;

const home = mkdtempSync(join(tmpdir(), 'timon-cli-agent-update-stdin-test-'));
after(() => rmSync(home, { recursive: true, force: true }));

interface Seen { method: string; url: string; body: string }

/** `stdin: null` leaves the pipe open, so a CLI that reads it never ends. */
async function run(args: string[], stdin: string | null) {
  const seen: Seen[] = [];
  const server = http.createServer(async (req, res) => {
    req.setEncoding('utf8');
    let body = '';
    for await (const chunk of req) body += chunk;
    seen.push({ method: req.method ?? '', url: req.url ?? '', body });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ name: 'a', model: 'old' }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const env: NodeJS.ProcessEnv = { ...process.env, TIMON_HOME: home, TIMON_API: `http://127.0.0.1:${port}` };
    delete env.TIMON_API_TOKEN;
    const child = spawn(process.execPath, [TIMON, ...args], { env, stdio: ['pipe', 'pipe', 'pipe'] });
    const guard = setTimeout(() => child.kill('SIGKILL'), 8_000);
    try {
      child.stdin.on('error', () => { /* The CLI may close its end first. */ });
      if (stdin !== null) child.stdin.end(stdin);
      let stdout = '';
      let stderr = '';
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => { stdout += chunk; });
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => { stderr += chunk; });
      const [code, signal] = await once(child, 'close');
      assert.equal(signal, null, `CLI did not exit within the test guard. Stderr: ${stderr}`);
      return { code, stdout, stderr, seen };
    } finally {
      clearTimeout(guard);
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

for (const extra of [[], ['--json']]) {
  test(`a piped prompt is sent, with a warning on stderr only${extra.length ? ' (--json)' : ''}`, async () => {
    const prompt = 'echo "a → b"\n';
    const r = await run([...UPDATE, ...extra], prompt);
    assert.equal(r.code, 0, r.stderr);
    const post = r.seen.find((s) => s.method === 'POST');
    assert.ok(post, 'the full upsert was sent');
    const body = JSON.parse(post.body) as { system_prompt: string; config: { model: string } };
    assert.equal(body.system_prompt, prompt);
    assert.equal(body.config.model, 'new');

    assert.match(r.stderr, WARNING);
    assert.ok(r.stderr.includes(`${Buffer.byteLength(prompt)} bytes read from stdin`), r.stderr);
    assert.ok(r.stderr.includes('< /dev/null'), 'the warning says how to keep the prompt');
    assert.equal(r.stderr.trimEnd().split('\n').length, 1, 'one line, once');
    assert.deepEqual(JSON.parse(r.stdout), { name: 'a', model: 'old' }, 'stdout stays the daemon answer');
  });
}

for (const [label, stdin] of [['empty', ''], ['blank', ' \n\t\n']] as const) {
  test(`${label} stdin leaves the prompt alone and warns about nothing`, async () => {
    const r = await run(UPDATE, stdin);
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(r.seen.map(({ method }) => method), ['GET', 'PATCH']);
    assert.deepEqual(JSON.parse(r.seen[1]!.body), { model: 'new' });
    assert.equal(r.stderr, '');
  });
}

test('--prompt-file does not read stdin, and does not warn', async () => {
  const file = join(home, 'prompt.md');
  writeFileSync(file, 'From the file.\n');
  for (const stdin of ['From the pipe.\n', null]) {
    const r = await run([...UPDATE, '--prompt-file', file], stdin);
    assert.equal(r.code, 0, r.stderr);
    const post = r.seen.find((s) => s.method === 'POST');
    assert.ok(post, 'the full upsert was sent');
    assert.equal((JSON.parse(post.body) as { system_prompt: string }).system_prompt, 'From the file.\n');
    assert.equal(r.stderr, '');
  }
});

test('the help says that piped stdin replaces the prompt, and how to keep it', async () => {
  const r = await run(['agent', 'update', '--help'], '');
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /stdin REPLACES the system prompt/);
  assert.ok(r.stdout.includes('< /dev/null'));
  assert.deepEqual(r.seen, [], 'the help contacts nothing');
});
