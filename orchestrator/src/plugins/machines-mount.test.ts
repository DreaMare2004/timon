/**
 * The `machines` package mounts the fleet routes beside the device routes it
 * sits next to, without a collision, and what it started leaves with it.
 */
import '../test-home.js';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { registerDeviceRoutes } = await import('../users/devices-http.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
const { apply } = await import('../../../plugins/machines/src/index.js');

test('the manifest names the accounts and the vault it cannot run without', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../../plugins/machines/package.json', import.meta.url), 'utf8')) as { timon: { requires: Record<string, string> } };
  assert.deepEqual(Object.keys(manifest.timon.requires).sort(), ['@timon/secrets-vault', '@timon/users']);
});

test('the package mounts /api/machines*', async () => {
  const app = express();
  app.use(createDaemonAuthMiddleware({ token: 'witness-daemon-token', required: true }));
  app.use(express.json());
  const root = new Context();
  await root.plugin(createHttpPlugin(app));
  registerDeviceRoutes(root.http.router());
  const fiber = await root.plugin({
    name: 'machines',
    inject: ['http'],
    async apply(ctx: Context) { apply({ timon: await systemApi('machines', ctx) }); },
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    assert.notEqual(port, 3000, 'the witness must not take the production port');
    const status = async (path: string) => (await fetch(`http://127.0.0.1:${port}${path}`, { headers: { authorization: 'Bearer witness-daemon-token' } })).status;
    // Mounted (an unknown route would be 401 too, so ask with the operator token:
    // the fleet refuses it with its own 403, an unmounted path would be 404).
    assert.equal(await status('/api/machines'), 403);
    assert.equal(await status('/api/machines-nope'), 404);
    await fiber.dispose();
    assert.equal(await status('/api/machines'), 404, 'its routes leave with it');
  } finally {
    server.close();
  }
});
