import './test-home.js';
/**
 * `timon project-todo list|add|update` carry the urgency and progress tags the
 * HTTP API and the MCP tools already accept. The daemon validates the values
 * (`kanban/project-todo-tags.test.ts`): the CLI only has to relay them, and to
 * send nothing when they are not given.
 *
 * HTTP witness on `127.0.0.1:0`, never the daemon of the machine.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cli, session, withDaemon, type Seen } from '../tests/helpers/mcp-cli-parity.js';
import { TODO_PROGRESSES, TODO_URGENCIES } from './project-todo-tags.js';

/** The requests one `timon project-todo …` makes. */
async function requests(...argv: string[]): Promise<Seen[]> {
  let made: Seen[] = [];
  await withDaemon(async (base, seen) => {
    const r = await cli(base, ['project-todo', ...argv]);
    assert.equal(r.code, 0, r.out);
    made = [...seen];
  }, { status: 200, body: { items: [], item: { id: 7 } } });
  return made;
}

test('list filters on the tags, next to the other filters', async () => {
  assert.deepEqual(
    await requests('list', '--status', 'open', '--project', 'shop', '--urgency', 'bug', '--progress=to_test', '--limit', '5'),
    [{ method: 'GET', url: '/api/project-todo?status=open&project=shop&urgency=bug&progress=to_test&limit=5', body: {} }],
  );
});

test('list without a tag asks for no tag', async () => {
  assert.deepEqual(await requests('list'), [{ method: 'GET', url: '/api/project-todo', body: {} }]);
});

test('add sends the tags and keeps them out of the text', async () => {
  assert.deepEqual(
    await requests('add', 'Fix', '--urgency', 'critical', 'the', 'cart', '--progress', 'analyzed'),
    [{ method: 'POST', url: '/api/project-todo', body: { text: 'Fix the cart', urgency: 'critical', progress: 'analyzed' } }],
  );
});

test('add without a tag sends no tag', async () => {
  assert.deepEqual(
    await requests('add', 'Fix the cart'),
    [{ method: 'POST', url: '/api/project-todo', body: { text: 'Fix the cart' } }],
  );
});

test('update changes the tags alone, without touching the text', async () => {
  assert.deepEqual(
    await requests('update', '7', '--urgency=minor', '--progress', 'partial'),
    [{ method: 'PATCH', url: '/api/project-todo/7', body: { urgency: 'minor', progress: 'partial' } }],
  );
});

test('update without a tag sends no tag', async () => {
  assert.deepEqual(
    await requests('update', '7', 'New', 'title', '--status', 'done'),
    [{ method: 'PATCH', url: '/api/project-todo/7', body: { text: 'New title', status: 'done' } }],
  );
});

test('an empty tag reaches the daemon, which refuses it, instead of being dropped', async () => {
  assert.equal((await requests('list', '--urgency='))[0]?.url, '/api/project-todo?urgency=');
  assert.deepEqual((await requests('add', 'Idea', '--progress='))[0]?.body, { text: 'Idea', progress: '' });
});

test('a tag the daemon refuses is an error exit, with its message', async () => {
  await withDaemon(async (base) => {
    const r = await cli(base, ['project-todo', 'add', 'Idea', '--urgency', 'urgent']);
    assert.equal(r.code, 2);
    assert.match(r.out, /urgency must be critical/);
  }, { status: 400, body: { error: 'urgency must be critical|bug|minor|idea or null' } });
});

test('the CLI and the MCP tools send the same tags', async () => {
  const tags = { urgency: 'bug', progress: 'todo' };
  const flags = ['--urgency', 'bug', '--progress', 'todo'];
  const cases: Array<[string, Record<string, unknown>, string[]]> = [
    ['project_todo_list', tags, ['list', ...flags]],
    ['project_todo_add', { text: 'Idea', ...tags }, ['add', 'Idea', ...flags]],
    ['project_todo_update', { id: 7, ...tags }, ['update', '7', ...flags]],
  ];
  await withDaemon(async (base, seen) => {
    for (const [name, args, argv] of cases) {
      seen.length = 0;
      await session(base, [{ method: 'tools/call', params: { name, arguments: args } }]);
      const viaMcp = seen.filter((x) => x.url.startsWith('/api/project-todo'));
      seen.length = 0;
      assert.equal((await cli(base, ['project-todo', ...argv])).code, 0);
      assert.equal(viaMcp.length, 1, name);
      assert.deepEqual(seen, viaMcp, name);
    }
  }, { status: 200, body: { items: [], item: { id: 7 } } });
});

test('the help of each subcommand lists every accepted tag', async () => {
  await withDaemon(async (base, seen) => {
    for (const sub of ['list', 'add', 'update']) {
      const { code, out } = await cli(base, ['project-todo', sub, '--help']);
      assert.equal(code, 0, out);
      assert.ok(out.includes(`[--urgency ${TODO_URGENCIES.join('|')}]`), out);
      assert.ok(out.includes(`[--progress ${TODO_PROGRESSES.join('|')}]`), out);
    }
    assert.equal(seen.length, 0);
  });
});
