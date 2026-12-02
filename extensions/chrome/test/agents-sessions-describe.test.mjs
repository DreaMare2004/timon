// What the Control view shows for an autonomous agent: its site and the title of its current page (never a raw window id).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessions, SESSIONS_KEY } from '../src/agents/sessions.js';

test('describe: the current page title and the tab count of each agent', async () => {
  const bag = { [SESSIONS_KEY]: { Ada: { tabs: [1, 2], current: 2, windowId: 9, since: 5 } } };
  const open = { 1: { id: 1, url: 'https://stride.example/a', title: 'A' }, 2: { id: 2, url: 'https://stride.example/waitlist', title: 'Join the waitlist' } };
  const chromeApi = {
    storage: { session: { get: async () => ({ ...bag }), set: async (o) => { Object.assign(bag, o); } } },
    tabs: { get: async (id) => open[id] },
  };
  const [row] = await createSessions({ chromeApi }).describe();
  assert.equal(row.site, 'stride.example');
  assert.equal(row.title, 'Join the waitlist');
  assert.equal(row.tabs, 2);
});
