/**
 * End of the core tier: what each module turned off costs, and what it does
 * NOT cost.
 *
 * Two promises kept here, in this order of risk:
 *   1. `notifications` off makes nobody fail. An agent closes its task
 *      with a report; if that report threw, the task would go BLOCKED for
 *      a reason that has nothing to do with its work.
 *   2. `web-push` off does not touch the in-app centre. Push is a relay
 *      of the centre, never the reverse; cutting them together would be the bug the
 *      extraction is meant to make impossible.
 */
// Isolates TIMON_HOME BEFORE any module that touches TIMON state (see test-home.ts).
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { createNotification, notificationsEnabled, registerPushSink,
        closePushFor, closePushForAnchor } = await import('../notifications.js');
const { setPackagedStates, resetActiveModules } = await import('../kernel/module-state.js');
const { dbApi } = await import('../db.js');

test('the web-push package requires the notification centre', () => {
  // Without a notification centre, push has nothing to relay: the dependency
  // is declared to the loader, not only documented.
  const manifest = JSON.parse(readFileSync(new URL('../../../plugins/web-push/package.json', import.meta.url), 'utf8')) as { timon: { requires?: Record<string, string> } };
  assert.ok(manifest.timon.requires?.['@timon/notifications']);
});

test('centre off: createNotification does not throw, returns null, writes nothing', () => {
  // The plugin loader spoke and did not name `notifications`: the centre is off.
  setPackagedStates(new Map());
  try {
    assert.equal(notificationsEnabled(), false);
    const before = dbApi.countActiveNotifications();
    const n = createNotification({ type: 'report', title: 'rapport de fin de task' });
    assert.equal(n, null);
    assert.equal(dbApi.countActiveNotifications(), before);
    // Closing a system notification without a centre or a sink does not throw either.
    closePushFor({ id: 'inexistante', anchor: null });
    closePushForAnchor('inexistante');
  } finally {
    resetActiveModules();
  }
});

test('centre on without web-push: the notification lives, the push is a no-op', async () => {
  // No kernel spoke = everything is on (see `kernel/module-state.ts`).
  assert.equal(notificationsEnabled(), true);
  {
    const n = createNotification({ type: 'alert', urgent: true, title: 'sans push' });
    assert.ok(n, 'the in-app centre does not depend on push');
    assert.equal(dbApi.getNotification(n.id)?.title, 'sans push');

    // `onPush` is indeed called, with the report of a fan-out that did not
    // happen. `permissions.ts` deduces "nobody was reached", hence the
    // short window: that is the right conclusion, not a fallback.
    const seen: { delivered: number; configured: boolean }[] = [];
    createNotification({
      type: 'action_required',
      title: 'permission sans push',
      onPush: (r) => void seen.push({ delivered: r.delivered, configured: r.configured }),
    });
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(seen, [{ delivered: 0, configured: false }]);
  }
});

test('a registered sink receives the fan-out, and unplugging it stops it', async () => {
  const targets: string[] = [];
  const unregister = registerPushSink({
    notify: async (n) => {
      targets.push(n.title);
      return { configured: true, targeted: 1, delivered: 1, failed: 0, gone: 0, skipped: 0 };
    },
    closeFor: async () => {},
    closeForAnchor: async () => {},
  });
  try {
    createNotification({ type: 'action_required', title: 'avec sink' });
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(targets, ['avec sink']);

    unregister();
    createNotification({ type: 'action_required', title: 'sink débranché' }); // french-ok: free-text sample data
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(targets, ['avec sink'], 'an unloaded module no longer pushes');
  } finally {
    unregister();
  }
});
