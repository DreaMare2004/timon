/** The `resources-guard` package: who hears its alerts, and that nothing of it stays once it is gone. */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { systemApi } from '../../tests/helpers/system-api.js';
import { apply } from '../../../plugins/resources-guard/src/index.js';

type Alert = Parameters<Parameters<Awaited<ReturnType<typeof systemApi>>['resources']['onAlert']>[0]>[0];

test('alerts reach the notification centre, a kill reaches its mission, and all of it leaves with the package', async () => {
  const api = await systemApi('resources-guard');
  const live: string[] = [];
  const created: unknown[] = [];
  const told: string[][] = [];
  let alert: ((a: Alert) => void) | undefined;
  let kill: ((prefix: string, text: string) => void) | undefined;
  const held = (name: string) => { live.push(name); return () => { live.splice(live.indexOf(name), 1); }; };
  const undo: Array<() => void> = [];
  apply({
    timon: {
      ...api,
      notifications: { create: ((row: unknown) => { created.push(row); }) as typeof api.notifications.create },
      missions: { ...api.missions, notifyResourceKill: async (prefix: string, text: string) => { told.push([prefix, text]); return 1; } },
      resources: {
        onAlert: (fn) => { alert = fn; return held('alert'); },
        onMissionKill: (fn) => { kill = fn; return held('kill'); },
        startGuard: () => held('guard'),
      },
    },
    effect: (setup) => { undo.push(setup()); },
  });
  assert.deepEqual(live, ['alert', 'kill', 'guard'], 'somebody listens before the first round');

  alert!({ title: 'Out of memory', body: 'missions', urgent: true });
  assert.deepEqual(created, [{ type: 'alert', urgent: true, title: 'Out of memory', body: 'missions', message: undefined }]);
  kill!('abc', 'killed');
  assert.deepEqual(told, [['abc', 'killed']]);

  for (const step of undo.reverse()) step();
  assert.deepEqual(live, []);
});

test('taking a listener back returns to the log, and never undoes the next one', async () => {
  const { checkSlicePressure, PRESSURE_ALERT_PCT, resetPressureAlertForTest, setResourceAlertSink } = await import('../resources.js');
  const ring = () => { resetPressureAlertForTest(); checkSlicePressure(PRESSURE_ALERT_PCT + 1, { memoryCurrent: 1, memoryMax: 2 }); };
  const heard: string[] = [];
  const first = setResourceAlertSink(() => heard.push('first'));
  const second = setResourceAlertSink(() => heard.push('second'));
  first();
  ring();
  second();
  ring();
  assert.deepEqual(heard, ['second']);
});
