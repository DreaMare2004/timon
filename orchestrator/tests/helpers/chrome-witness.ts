/**
 * Witness daemon for extensions/chrome/e2e/load-extension.mjs: the same wiring as the chrome-extension
 * routes test (auth gate, user routes, extension routes), as a standalone process on a free loopback port.
 * It creates a person, one agent and a pairing code, prints them as one JSON line, then serves until killed.
 * Needs a throwaway TIMON_HOME: refuses to start without one.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';

const home = process.env.TIMON_HOME;
if (!home) throw new Error('TIMON_HOME must point at a throwaway folder');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
writeFileSync(join(home, 'timon.config.json'), JSON.stringify({ version: 1 }));
mkdirSync(join(home, 'agents', 'e2e-agent'), { recursive: true });
writeFileSync(join(home, 'agents', 'e2e-agent', 'config.json'), JSON.stringify({ cwd: home }));

await import('./paid-license.js');
const { createDaemonAuthMiddleware } = await import('../../src/plugins-bundled/http/auth.js');
const { registerRoutes: registerUserRoutes } = await import('../../src/plugins-bundled/users/routes.js');
const { systemApi } = await import('./system-api.js');
(await import('../../../plugins/chrome-extension/src/timon.js')).useTimon(await systemApi('chrome-extension'));
const { registerChromeExtensionRoutes } = await import('../../../plugins/chrome-extension/src/routes.js');
const { SESSION_COOKIE } = await import('../../src/users/session.js');

const app = express();
app.use(createDaemonAuthMiddleware({ token: 'witness-daemon-token', required: true }));
app.use(express.json());
registerUserRoutes(app, { setupPolicy: 'free' });
registerChromeExtensionRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
const base = `http://127.0.0.1:${port}`;

const password = 'e2e-password-123';
const json = { 'content-type': 'application/json' };
const setup = await fetch(`${base}/api/auth/setup`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'e2e@example.com', name: 'E2E Person', password }) });
if (setup.status !== 201) throw new Error(`setup failed: ${setup.status}`);
const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'e2e@example.com', password }) });
const cookie = login.headers.getSetCookie().map((l) => new RegExp(`^${SESSION_COOKIE}=([^;]+)`).exec(l)?.[1]).find(Boolean);
if (!cookie) throw new Error('no session cookie');
const codeRes = await fetch(`${base}/api/chrome-extension/codes`, { method: 'POST', headers: { ...json, cookie: `${SESSION_COOKIE}=${cookie}` }, body: '{}' });
if (codeRes.status !== 201) throw new Error(`code failed: ${codeRes.status}`);
const { code } = await codeRes.json() as { code: string };
console.log(JSON.stringify({ ready: true, port, code }));
