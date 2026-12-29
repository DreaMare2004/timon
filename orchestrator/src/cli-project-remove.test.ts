import './test-home.js';
/**
 * `timon project remove <slug>` takes `DELETE /api/projects/:slug`, and a
 * mistyped option never reaches it: a removal cannot be undone.
 *
 * HTTP witness on `127.0.0.1:0`, never the daemon of the machine.
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const TIMON = fileURLToPath(new URL('../bin/timon', import.meta.url));

type Run = { code: number | null; stdout: string; stderr: string; seen: string[] };

function run(args: string[], answer: unknown = { ok: true, agents: [] }, status = 200): Promise<Run> {
  const seen: string[] = [];
  const server = http.createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(answer));
  });
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      const env = { ...process.env, TIMON_API: `http://127.0.0.1:${port}`, TIMON_RESOURCE_GUARD_ENABLED: '0' };
      delete env.TIMON_API_TOKEN;
      delete env.TIMON_MISSION_ID;
      const child = spawn(process.execPath, [TIMON, 'project', ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (c: Buffer | string) => { stdout += String(c); });
      child.stderr.on('data', (c: Buffer | string) => { stderr += String(c); });
      child.on('error', reject);
      child.on('close', (code) => server.close(() => resolve({ code, stdout, stderr, seen })));
    });
  });
}

for (const verb of ['remove', 'rm', 'delete']) {
  test(`project ${verb} <slug> deletes the project, with no query`, async () => {
    const r = await run([verb, 'acme']);
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(r.seen, ['DELETE /api/projects/acme']);
    assert.equal(r.stdout, 'project acme removed\n');
  });
}

test('--agents detach is passed on, and each agent is reported', async () => {
  const r = await run(['remove', 'acme', '--agents', 'detach'], { ok: true, agents: [{ name: 'acme.coder', fate: 'detach' }] });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.seen, ['DELETE /api/projects/acme?agents=detach']);
  assert.equal(r.stdout, 'project acme removed\n  acme.coder: detached\n');
});

test('--agents delete is passed on', async () => {
  const r = await run(['remove', '--agents=delete', 'acme'], { ok: true, agents: [{ name: 'acme.coder', fate: 'delete' }] });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.seen, ['DELETE /api/projects/acme?agents=delete']);
  assert.equal(r.stdout, 'project acme removed\n  acme.coder: deleted\n');
});

test('--agents move --to <other> is passed on', async () => {
  const r = await run(['remove', 'acme', '--agents', 'move', '--to', 'other'], { ok: true, agents: [{ name: 'acme.coder', fate: 'move' }] });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.seen, ['DELETE /api/projects/acme?agents=move&to=other']);
  assert.equal(r.stdout, 'project acme removed\n  acme.coder: moved to other\n');
});

const REFUSED: string[][] = [
  [],
  ['--agents', 'detach'],
  ['--force'],
  ['acme', 'extra'],
  ['acme', '--force'],
  ['acme', '--agents'],
  ['acme', '--agents='],
  ['acme', '--agents', 'archive'],
  ['acme', '--agents', 'move'],
  ['acme', '--agents', 'move', '--to'],
  ['acme', '--agents', 'move', '--to='],
  ['acme', '--to', 'other'],
  ['acme', '--to'],
  ['acme', '--agents', 'detach', '--to', 'other'],
];

for (const args of REFUSED) {
  test(`project remove ${args.join(' ') || '(no slug)'} prints the usage and calls nothing`, async () => {
    const r = await run(['remove', ...args]);
    assert.equal(r.code, 64);
    assert.deepEqual(r.seen, []);
    assert.match(r.stderr, /^usage: timon project remove <slug>/);
    assert.equal(r.stdout, '');
  });
}

test('a project that still has agents: the refusal of the daemon is shown, nothing is announced as removed', async () => {
  const message = 'project "acme" still has 1 agent(s): choose to delete, detach or move them';
  const r = await run(['remove', 'acme'], { error: 'conflict', code: 'project_has_agents', message, agents: ['acme.coder'] }, 409);
  assert.equal(r.code, 2);
  assert.equal(r.stdout, '');
  assert.ok(r.stderr.includes(message), r.stderr);
  assert.ok(r.stderr.includes('acme.coder'), r.stderr);
});
