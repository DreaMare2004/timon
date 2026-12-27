/**
 * A card the daemon no longer holds (it restarted) is answered through its
 * mission, once; a paste never is: its terminal went away with the card.
 */
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveCard } from './resolve-card';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function daemon(...statuses: number[]): Array<Record<string, unknown>> {
  const bodies: Array<Record<string, unknown>> = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return Response.json({ ok: true }, { status: statuses.shift() ?? 500 });
  }) as typeof fetch;
  return bodies;
}

test('an answer to a card lost by a restart goes out again with its mission', async () => {
  const bodies = daemon(404, 200);
  assert.equal((await resolveCard('p1', { behavior: 'allow', origin: 'ui_card_allow' }, 'm1')).status, 'done');
  assert.deepEqual(bodies.map((body) => body.mission_id), [undefined, 'm1']);
});

test('a card gone for good says so after one more try, and a paste is not tried again', async () => {
  const twice = daemon(404, 404);
  assert.equal((await resolveCard('p1', { behavior: 'deny', origin: 'ui_card_deny' }, 'm1')).status, 'gone');
  assert.equal(twice.length, 2);
  const once = daemon(404);
  assert.equal((await resolveCard('p1', { behavior: 'paste', origin: 'ui_card_paste' }, 'm1')).status, 'gone');
  assert.equal(once.length, 1);
});
