/**
 * Pages opened during a call: at once when the person asked, after a spoken yes
 * when the agent thought of it, and never once the call is over.
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { NAVIGATE_EVENT } from '../navigate-proposals';
import { callRig, puppet } from './call-session.fixture';

const CARD = '00000000-0000-4000-8000-000000000001';

async function call(t: TestContext, resolved: () => Response = () => Response.json({ ok: true })) {
  const voice = puppet();
  const page = await callRig(t, voice.engine, { answer: ({ url }) => (url.includes('/layout/proposals/') ? resolved() : undefined) });
  const went: string[] = [];
  page.win.addEventListener(NAVIGATE_EVENT, (event) => { went.push((event as CustomEvent<string>).detail); });
  await page.live();
  let seq = 0;
  let asked = 0;
  return {
    voice, page, went,
    told: (event: Record<string, unknown>) => page.poll({ events: [{ seq: seq += 1, type: 'page', params: {}, ...event }], ended: null }),
    says: async (text: string) => {
      voice.heard(text);
      voice.tell({ type: 'request', requestId: `r${asked += 1}`, text });
      await page.wait(15);
    },
    decisions: () => page.sent.filter((one) => one.url.includes('/layout/proposals/')).map((one) => [one.url, one.body.decision]),
  };
}

test('a page the person asked for opens without a word nor a click', async (t) => {
  const { told, went, voice, page } = await call(t);
  await told({ ask: null, path: '/kanban' });
  assert.deepEqual(went, ['/kanban']);
  assert.deepEqual(voice.state.said, []);
  assert.equal(page.control.view().call?.state, 'live');
  await told({ ask: null, path: '//evil.example' });
  assert.equal(went.length, 1, 'not an address of Timon');
});

test('a page the agent thought of waits for a spoken yes; a no and another subject leave the screen alone', async (t) => {
  const { told, went, voice, says, decisions, page } = await call(t);
  await told({ ask: CARD, path: '/settings' });
  assert.match(voice.state.said.at(-1)!.text, /Shall we go to Settings\?/);
  assert.deepEqual(went, []);
  await says('Yes');
  assert.deepEqual(decisions(), [[`/api/ui/layout/proposals/${CARD}/resolve`, 'applied']]);
  assert.equal(went.length, 1);
  assert.equal(page.posted('/send').length, 0, 'the yes is not a message');

  await told({ ask: CARD, path: '/kanban' });
  await says('No');
  assert.equal(decisions().at(-1)![1], 'dismissed');

  await told({ ask: CARD, path: '/kanban' });
  await says('Run the tests of the project');
  assert.equal(page.posted('/send').length, 1);
  await says('Yes');
  assert.equal(decisions().length, 2, 'that yes is no longer for the page');
  assert.equal(went.length, 1);
});

test('a card decided on screen, refused, or answered once the call is over opens nothing', async (t) => {
  let answer = () => Response.json({ error: 'already_decided' }, { status: 409 });
  const { told, went, voice, says, page } = await call(t, () => answer());
  await told({ ask: CARD, path: '/kanban' });
  await says('Yes');
  assert.equal(voice.state.said.length, 1);
  answer = () => Response.json({ error: 'not_found' }, { status: 404 });
  await told({ ask: CARD, path: '/kanban' });
  await says('Yes');
  assert.match(voice.state.said.at(-1)!.text, /could not open/);
  await told({ ask: CARD, path: '/kanban' });
  page.control.stop();
  assert.deepEqual(went, []);
});
