/** `useMessagingConnections` (`@timon/ui`, client API 41): what a transport's settings read, and the gestures they send. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waitUntil } from './test-wait';
import type { MessagingConnection, MessagingConnections } from '../hooks/use-messaging-connections';

const connection = (id: string, pluginId: string): MessagingConnection => ({
  id, pluginId, transport: `${pluginId}:chat@1`, agent: 'a', enabled: true,
  status: { state: 'online', reason: null, since: 1, retryAt: null }, claimExpiresAt: null,
  access: { owner: null, places: [], people: [], requests: [], refused: [] },
  offers: { listens: true, choosesPlaces: true, posts: true, hostAccess: true },
});

test('the hook reads the connections of one plugin, sends each gesture and words a refusal', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => { Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event'] as const) install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const sent: string[] = [];
  let reads = 0;
  let down = false;
  install('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method === 'GET' && url === '/api/ui/integration-connections') {
      reads++;
      return down ? Response.json({}, { status: 503 }) : Response.json({ connections: [connection('c 1', 'mine'), connection('c2', 'other')] });
    }
    sent.push(`${init?.method} ${url} ${typeof init?.body === 'string' ? init.body : ''}`.trim());
    if (url.endsWith('/claim')) return Response.json({ code: 'TIMON-1', expiresAt: 5 });
    if (url.includes('/places?')) return Response.json({ places: [] });
    if (url.endsWith('/owner')) return Response.json({ error: 'only a person', code: 'person_required' }, { status: 403 });
    return Response.json({ ok: true });
  });
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { useMessagingConnections } = await import('../hooks/use-messaging-connections');
  let value!: MessagingConnections;
  function Probe(): null { value = useMessagingConnections('mine'); return null; }
  const root = createRoot(document.getElementById('root')!);
  await React.act(async () => { root.render(React.createElement(Probe)); });
  await waitUntil(React.act, () => !value.loading, 'the first read');
  assert.deepEqual(value.connections.map((one) => one.id), ['c 1']); assert.equal(value.failed, false);

  const before = reads;
  await React.act(async () => {
    assert.deepEqual(await value.startClaim('c 1'), { code: 'TIMON-1', expiresAt: 5 });
    await value.decide('c 1', { place: 'C1', sender: 'U1' }, 'allow');
    await value.setPlace('c 1', { id: 'C1', kind: 'group', members: 'listed', post: true });
    await value.removePlace('c 1', 'C1');
    await value.availablePlaces('c 1', 'a&b');
    await assert.rejects(value.forgetOwner('c 1'), /Only a signed-in person can do this/);
  });
  assert.deepEqual(sent, [
    'POST /api/ui/integration-connections/c%201/claim',
    'PUT /api/ui/integration-connections/c%201/people {"place":"C1","sender":"U1","decision":"allow"}',
    'PUT /api/ui/integration-connections/c%201/places {"id":"C1","kind":"group","members":"listed","post":true}',
    'DELETE /api/ui/integration-connections/c%201/places {"id":"C1"}',
    'GET /api/ui/integration-connections/c%201/places?cursor=a%26b',
    'DELETE /api/ui/integration-connections/c%201/owner',
  ]);
  assert.equal(reads - before, 5, 'read again after each gesture, refused or not');

  down = true;
  await React.act(async () => { await value.refresh(); });
  assert.equal(value.failed, true); assert.equal(value.connections.length, 1, 'the last known state stays');
  await React.act(async () => { root.unmount(); });
  dom.window.close();
});
