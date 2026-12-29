/**
 * The package over a real kernel: its routes and its jobs come with it and
 * leave with it, and the webhook entry is not read as a trigger's id.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';

const { bus } = await import('../bus.js');
const { createHttpPlugin } = await import('../kernel/http-service.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
const { apply } = await import('../../../plugins/triggers/src/index.js');

test('the triggers serve their routes and listen while mounted, and leave nothing behind', async (t) => {
  const app = express();
  const root = new Context();
  await root.plugin(createHttpPlugin(app));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const status = async (method: string, path: string) => (await fetch(`http://127.0.0.1:${port}${path}`, { method })).status;
  const api = await systemApi('triggers', root);
  // Loading the areas loads parts of the daemon that listen for as long as it runs.
  const before = bus.listenerCount('event');

  apply({ timon: api, effect: (setup) => root.effect(setup) });
  assert.equal(await status('GET', '/api/triggers'), 401, 'an anonymous caller is refused');
  assert.equal(await status('POST', '/api/triggers/hooks/nobody'), 401, 'an unknown webhook says no more than a bad signature');
  assert.ok(bus.listenerCount('event') > before);

  await root.fiber.dispose();
  assert.equal(await status('GET', '/api/triggers'), 404);
  assert.equal(await status('POST', '/api/triggers/hooks/nobody'), 404);
  assert.equal(bus.listenerCount('event'), before);
});
