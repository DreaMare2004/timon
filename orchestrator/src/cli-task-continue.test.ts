/**
 * `timon task continue` (#602): the id reaches the daemon route, its refusal
 * reaches the terminal. Witness HTTP server on `127.0.0.1:0`, never the
 * machine's daemon.
 */
import './test-home.js';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const TIMON = fileURLToPath(new URL('../bin/timon', import.meta.url));

type Run = { code: number | null; stdout: string; stderr: string; seen: string[] };

function run(args: string[], answer: { status: number; body: unknown }): Promise<Run> {
  const seen: string[] = [];
  const server = http.createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
    res.writeHead(answer.status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(answer.body));
  });
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      const env = { ...process.env, TIMON_API: `http://127.0.0.1:${port}`, TIMON_RESOURCE_GUARD_ENABLED: '0' };
      // This suite may itself run inside a mission.
      delete env.TIMON_API_TOKEN;
      delete env.TIMON_MISSION_ID;
      const child = spawn(process.execPath, [TIMON, 'task', 'continue', ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (c: Buffer | string) => { stdout += String(c); });
      child.stderr.on('data', (c: Buffer | string) => { stderr += String(c); });
      child.on('error', reject);
      child.on('close', (code) => server.close(() => resolve({ code, stdout, stderr, seen })));
    });
  });
}

test('posts to the continue route and names the new round', async () => {
  const r = await run(['task-1'], { status: 200, body: { root_task_id: 'task-1', task: { id: 'task-4', iteration: 4, status: 'PENDING' } } });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.seen, ['POST /api/tasks/task-1/continue']);
  assert.equal(r.stdout, 'chain task-1 continued: repair task-4 (round 4) is PENDING\n');
});

test('a refusal of the daemon fails the command with its reason', async () => {
  const r = await run(['task-1'], { status: 409, body: { error: 'task refused: not stopped on its review limit', code: 'task_continue_refused' } });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /not stopped on its review limit/);
});

test('without an id, or with more than one, it prints its usage and calls nothing', async () => {
  for (const args of [[], ['task-1', 'task-2'], ['--help-me']]) {
    const r = await run(args, { status: 200, body: {} });
    assert.equal(r.code, 64);
    assert.match(r.stderr, /usage: timon task continue <id>/);
    assert.deepEqual(r.seen, []);
  }
});
