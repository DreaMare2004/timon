/**
 * #710 — a task says how many times its retry was asked for and accepted
 * (`manual_retry_count`, `last_manual_retry_at`), apart from the automatic
 * requeues. A task older than the count reads as unknown, never as zero.
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, test } from 'node:test';
import Database from 'better-sqlite3';
import express from 'express';

// A database from before the count, written before db.js is imported so its
// migrations run over it as they would on upgrade day.
const OWNER = randomUUID();
const LEGACY = randomUUID();
{
  const legacy = new Database(join(process.env.TIMON_HOME!, 'timon.db'));
  legacy.exec(`
    CREATE TABLE tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      agent_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      priority INTEGER NOT NULL DEFAULT 3,
      deps TEXT NOT NULL DEFAULT '[]',
      mission_id TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      scheduled_at INTEGER,
      blocked_reason TEXT,
      done_comment TEXT,
      owner_user_id TEXT
    );
    INSERT INTO tasks (id, title, agent_name, status, created_at, updated_at, owner_user_id)
      VALUES ('${LEGACY}', 'Older task', 'witness', 'BLOCKED', 1, 1, '${OWNER}');
  `);
  legacy.close();
}

const { dbApi } = await import('../db.js');
await import('../../tests/helpers/board.js');
const { registerRoutes } = await import('../../../plugins/kanban/src/routes.js');
await import('../../tests/helpers/claude-provider.js');

const app = express();
app.use((req, _res, next) => {
  const as = req.header('x-test-as');
  if (as) {
    req.auth = {
      kind: 'api-token', isSuperadmin: false, actorId: OWNER,
      permissions: as === 'writer' ? ['kanban:read', 'kanban:write'] : ['kanban:read'],
    };
  }
  next();
});
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => server.close());
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

type Retries = { status: string; manual_retry_count: number | null; last_manual_retry_at: number | null };

async function call(method: string, path: string, body?: unknown, as: string | null = 'writer'): Promise<{ status: number; task: Retries }> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(as ? { 'x-test-as': as } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: res.status, task: (await res.json() as { task: Retries }).task };
}
const retry = (id: string, as: string | null = 'writer', body: unknown = {}) => call('POST', `/api/tasks/${id}/retry`, body, as);
const read = async (id: string): Promise<Retries> => (await call('GET', `/api/tasks/${id}`)).task;

function seedTask(): string {
  const id = randomUUID();
  dbApi.createTask(id, 'Witness', 'witness', { ownerUserId: OWNER, type: 'research' });
  return id;
}
const block = (id: string): void => dbApi.updateTaskStatus(id, 'BLOCKED', { blockedReason: 'The brief is incomplete' });

test('each accepted retry counts, across blocks and up to the end of the task', async () => {
  const id = seedTask();
  const fresh = await read(id);
  assert.equal(fresh.manual_retry_count, 0);
  assert.equal(fresh.last_manual_retry_at, null);

  block(id);
  const before = Date.now();
  const first = await retry(id);
  assert.equal(first.status, 200);
  assert.equal(first.task.status, 'PENDING');
  assert.equal(first.task.manual_retry_count, 1, 'the answer of the retry already carries it');
  const firstAt = first.task.last_manual_retry_at;
  assert.ok(firstAt !== null && firstAt >= before && firstAt <= Date.now());

  block(id);
  assert.equal((await read(id)).manual_retry_count, 1, 'a new block keeps the count');
  assert.equal((await retry(id)).task.manual_retry_count, 2);
  const second = await read(id);
  assert.ok(second.last_manual_retry_at !== null && second.last_manual_retry_at >= firstAt);

  assert.equal((await retry(id)).status, 409, 'the task is no longer blocked');
  assert.deepEqual(await read(id), second);

  dbApi.updateTaskStatus(id, 'DONE', { doneComment: 'finished' });
  const done = await read(id);
  assert.equal(done.status, 'DONE');
  assert.equal(done.manual_retry_count, 2);
  assert.equal(done.last_manual_retry_at, second.last_manual_retry_at);
});

test('a refused retry of a blocked task counts for nothing', async () => {
  const id = seedTask();
  block(id);
  assert.equal((await retry(id, null)).status, 401);
  assert.equal((await retry(id, 'reader')).status, 403);
  assert.equal((await retry(id, 'writer', { backend_override: 'claude' })).status, 400);
  const task = await read(id);
  assert.equal(task.manual_retry_count, 0);
  assert.equal(task.last_manual_retry_at, null);
});

test('an automatic requeue is not a manual retry', async () => {
  const id = seedTask();
  assert.equal(dbApi.setTaskInterrupted(id, 'crash', 'The mission stopped'), 'requeued');
  assert.equal(dbApi.getTask(id)?.requeue_count, 1);
  assert.equal((await read(id)).manual_retry_count, 0);

  block(id);
  const retried = (await retry(id)).task;
  assert.equal(dbApi.setTaskInterrupted(id, 'crash', 'The mission stopped'), 'requeued');
  const task = await read(id);
  assert.equal(task.manual_retry_count, 1);
  assert.equal(task.last_manual_retry_at, retried.last_manual_retry_at);
});

test('a move back to Pending through an update is not counted', async () => {
  const id = seedTask();
  block(id);
  const moved = await call('PUT', `/api/tasks/${id}`, { status: 'PENDING' });
  assert.equal(moved.status, 200);
  assert.equal(moved.task.status, 'PENDING');
  assert.equal(moved.task.manual_retry_count, 0);
});

test('a task older than the count stays unknown, its next retry is dated', async () => {
  const older = await read(LEGACY);
  assert.equal(older.manual_retry_count, null);
  assert.equal(older.last_manual_retry_at, null);
  const retried = await retry(LEGACY);
  assert.equal(retried.status, 200);
  assert.equal(retried.task.manual_retry_count, null);
  assert.ok(retried.task.last_manual_retry_at);
});

test('opening the database again keeps the counts', async () => {
  const id = seedTask();
  block(id);
  await retry(id);
  const kept = await read(id);
  // The query makes it another module: db.ts runs its migrations a second time.
  const again = '../db.js?reopened';
  const reopened = (await import(again) as typeof import('../db.js')).dbApi.getTask(id);
  assert.equal(reopened?.manual_retry_count, 1);
  assert.equal(reopened?.last_manual_retry_at, kept.last_manual_retry_at);
});
