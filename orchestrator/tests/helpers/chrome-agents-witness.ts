/**
 * Witness daemon for extensions/chrome/e2e/mcp-agents.mjs: the REAL chrome routes (extension door, the agent's
 * door, the profile registry and the browser launcher of the host layer) on a free loopback port, with one person,
 * one conversation and its mission token, so the `chrome` MCP server can be driven end to end.
 * Prints one JSON line {port, cookie, missionToken}, then serves until killed. Needs a throwaway TIMON_HOME.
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
writeFileSync(join(home, 'agents', 'e2e-agent', 'config.json'), JSON.stringify({ cwd: home, look: { shape: 'tri', color: '#7ed957', eyes: 'code', acc: 'coffee' }, avatar: 'mascot' })); // a mascot, so the bubble's heads are drawn
// A project with a coder, so the panel's "annotate" view has somewhere to send (it only starts a conversation when asked to).
mkdirSync(join(home, 'projects', 'e2e-site'), { recursive: true });
mkdirSync(join(home, 'agents', 'e2e-coder'), { recursive: true });
writeFileSync(join(home, 'agents', 'e2e-coder', 'config.json'), JSON.stringify({ cwd: home, project: 'e2e-site', role: 'coder' }));

await import('./paid-license.js');
const { createDaemonAuthMiddleware } = await import('../../src/plugins-bundled/http/auth.js');
const { registerRoutes: registerUserRoutes } = await import('../../src/plugins-bundled/users/routes.js');
const { systemApi } = await import('./system-api.js');
(await import('../../../plugins/chrome-extension/src/timon.js')).useTimon(await systemApi('chrome-extension'));
const { registerChromeExtensionRoutes } = await import('../../../plugins/chrome-extension/src/routes.js');
const { registerAutonomousRoutes } = await import('../../../plugins/chrome-extension/src/autonomous-routes.js');
const { registerPairingRoutes } = await import('../../../plugins/chrome-extension/src/pairing-routes.js');
// The panel's other doors, so e2e/real-run.mjs can drive its views (watches, taught skills, messages to a group) against the witness too.
const { registerWatchRoutes } = await import('../../../plugins/chrome-extension/src/watch-routes.js');
const { registerSkillsRoutes } = await import('../../../plugins/chrome-extension/src/skills-routes.js');
const { registerGroupRoutes } = await import('../../../plugins/chrome-extension/src/group-routes.js');
const { dbApi } = await import('../../src/db.js');
const { hashSessionToken, SESSION_COOKIE } = await import('../../src/users/session.js');

const app = express();
app.use(createDaemonAuthMiddleware({ token: 'witness-daemon-token', required: true }));
app.use(express.json());
registerUserRoutes(app, { setupPolicy: 'free' });
registerChromeExtensionRoutes(app, { synthesize: null });
registerAutonomousRoutes(app);
registerPairingRoutes(app);
registerWatchRoutes(app);
registerSkillsRoutes(app);
registerGroupRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
// The daemon names its own address on the pairing page it opens: it must be this witness's.
process.env.PORT = String(port);
const base = `http://127.0.0.1:${port}`;

const json = { 'content-type': 'application/json' };
const password = 'e2e-password-123';
const setup = await fetch(`${base}/api/auth/setup`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'e2e@example.com', name: 'E2E Person', password }) });
if (setup.status !== 201) throw new Error(`setup failed: ${setup.status}`);
const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'e2e@example.com', password }) });
const cookie = login.headers.getSetCookie().map((l) => new RegExp(`^${SESSION_COOKIE}=([^;]+)`).exec(l)?.[1]).find(Boolean);
if (!cookie) throw new Error('no session cookie');

const user = dbApi.getActiveSuperadmin()!;
const mission = '77777777-7777-4777-8777-777777777777';
dbApi.createMission(mission, 'e2e-agent', 'hello', undefined, user.id);
const missionToken = 'mission-token-e2e-agents';
dbApi.createApiToken({ tokenHash: hashSessionToken(missionToken), userId: user.id, scope: 'mission', label: 'e2e', missionId: mission });
console.log(JSON.stringify({ ready: true, port, cookie: decodeURIComponent(cookie), missionToken }));
