/**
 * Where a notification leads, as the Web Push payload carries it. The app has
 * the same function (`app/src/lib/notification-href.ts`); both must agree, or a
 * card opens one page on the phone and another in the rail.
 */
// Isolates TIMON_HOME BEFORE any module touching Timon state (see test-home.ts).
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resetActiveModules, setPackagedStates } from '../kernel/module-state.js';
import { open as openKit } from '../system-api/kit.js';
import { notificationHref, pushNotification } from '../../../plugins/web-push/src/push.js';
import { useTimon, type Timon } from '../../../plugins/web-push/src/timon.js';

const none = { mission_id: null, task_id: null };

test('a plugin consent card opens the Secrets page with the grant to confirm', () => {
  assert.equal(
    notificationHref({ ...none, anchor: 'plugin-secret:acme-connector:GITHUB_TOKEN' }),
    '/secrets?grant=GITHUB_TOKEN&plugin=acme-connector',
  );
  // A scoped package id keeps its `@` and `/`, encoded; a `:` in the id stays on the plugin side.
  assert.equal(
    notificationHref({ ...none, anchor: 'plugin-secret:@acme/todo:sync:API_KEY' }),
    '/secrets?grant=API_KEY&plugin=%40acme%2Ftodo%3Async',
  );
});

test('a refused provider launch opens the providers settings on that plugin', () => {
  assert.equal(
    notificationHref({ ...none, anchor: 'provider-launch:acme-provider' }),
    '/?settings=models%2Fbackends&provider=acme-provider',
  );
  assert.equal(
    notificationHref({ ...none, anchor: 'provider-launch:@acme/x' }),
    '/?settings=models%2Fbackends&provider=%40acme%2Fx',
  );
  assert.equal(notificationHref({ ...none, anchor: 'provider-launch:' }), null);
});

test("a new outbound host opens the mission's chat on its Network view", () => {
  assert.equal(
    notificationHref({ mission_id: 'm-1', task_id: null, anchor: 'egress:m-1' }),
    '/chat?mission=m-1&egress=1',
  );
  assert.equal(notificationHref({ ...none, anchor: 'egress:a b' }), '/chat?mission=a%20b&egress=1');
  assert.equal(notificationHref({ mission_id: 'm-1', task_id: null, anchor: 'egress:' }), '/chat?mission=m-1&highlight=egress%3A');
});

test('anything that is not a well-formed consent anchor keeps its old meaning', () => {
  assert.equal(notificationHref({ ...none, anchor: 'plugin-secret:acme:lower_case' }), null);
  assert.equal(notificationHref({ ...none, anchor: 'plugin-secret::API_KEY' }), null);
  assert.equal(notificationHref({ ...none, anchor: 'plugin-spawn:' }), null);
  assert.equal(notificationHref({ ...none, anchor: '/settings' }), '/settings');
  assert.equal(
    notificationHref({ mission_id: 'm1', task_id: null, anchor: 'plugin-secret:acme:API_KEY' }),
    '/chat?mission=m1&highlight=plugin-secret%3Aacme%3AAPI_KEY',
  );
});

test("a person's step opens its form over the board, never the task its assignee may not read", () => {
  const id = '6f1e2b0a-3c4d-4e5f-8a9b-0c1d2e3f4a5b';
  assert.equal(notificationHref({ mission_id: null, task_id: 't-1', anchor: `human-step:${id}` }), `/kanban?human-step=${id}`);
  assert.equal(notificationHref({ mission_id: null, task_id: 't-1', anchor: 'human-step:not-an-id' }), '/chat?task=t-1');
});

test("without the Kanban, a person's step opens the notification centre, or its mission", async () => {
  const anchor = 'human-step:6f1e2b0a-3c4d-4e5f-8a9b-0c1d2e3f4a5b';
  assert.equal(notificationHref({ mission_id: null, task_id: 't-1', anchor }, { board: false }), '/notifications');
  assert.match(notificationHref({ mission_id: 'm-1', task_id: 't-1', anchor }, { board: false }) ?? '', /^\/chat\?mission=m-1&/);

  // As sent to a device: the state of the module is read at each notification.
  const urls: unknown[] = [];
  useTimon({
    kit: openKit(),
    push: {
      isConfigured: () => true, listSubscriptions: () => [{ id: 's-1' }], wasDelivered: () => false, relayedMachineId: () => null,
      send: async (_row: unknown, payload: { url: unknown }) => { urls.push(payload.url); },
      setSubscriptionError: () => {}, recordDelivery: () => {},
    },
  } as unknown as Timon);
  const step = { id: 'n-1', type: 'action_required', title: 'Your step', body: null, urgent: 0, mission_id: null, task_id: 't-1', anchor, source: null };
  const push = () => pushNotification(step as unknown as Parameters<typeof pushNotification>[0]);
  const board = (active: boolean) => setPackagedStates(new Map([['@timon/kanban', { active, reason: null, options: {} }]]));
  try {
    board(true);
    await push();
    board(false);
    await push();
    // Removed: the plugin loader no longer names it.
    setPackagedStates(new Map());
    await push();
  } finally {
    resetActiveModules();
  }
  assert.deepEqual(urls, ['/kanban?human-step=6f1e2b0a-3c4d-4e5f-8a9b-0c1d2e3f4a5b', '/notifications', '/notifications']);
});

test("a plugin's mission card opens its sheet in the gallery, where it is allowed", () => {
  assert.equal(notificationHref({ ...none, anchor: 'plugin-spawn:acme-bot' }), '/plugins?plugin=acme-bot');
  assert.equal(notificationHref({ ...none, anchor: 'plugin-spawn:@acme/x' }), '/plugins?plugin=%40acme%2Fx');
});

test('a proposed GitHub publication opens its dialog, named by project and id', () => {
  const id = '0f9c2a54-61f7-4c55-9b0e-0d6b2f6c1e11';
  assert.equal(
    notificationHref({ ...none, anchor: `forge-proposal:acme:${id}` }),
    `/?forge-proposal=${id}&forge-project=acme`,
  );
  assert.equal(notificationHref({ ...none, anchor: `forge-proposal:${id}` }), null);
  assert.equal(notificationHref({ ...none, anchor: 'forge-proposal:acme:not-an-id' }), null);
});
