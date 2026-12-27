/**
 * The taught-journey routes ("Show Timon once"): every refusal first (anonymous, daemon token, session,
 * an account without the rights), then the paths that must pass. Witness server on 127.0.0.1:0, never :3000.
 */
import { createTestAccount } from '../../tests/helpers/accounts.js';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

const HOME = mkdtempSync(join(tmpdir(), 'timon-chrome-ext-'));
process.env.TIMON_HOME = HOME;
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
writeFileSync(join(HOME, 'timon.config.json'), JSON.stringify({
  version: 1,
  authThrottle: { maxAttempts: 50, windowMs: 60_000, lockoutMs: 150, maxLockoutMs: 300 },
}));

await import('../../tests/helpers/paid-license.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { registerRoutes: registerUserRoutes } = await import('../plugins-bundled/users/routes.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
(await import('../../../plugins/chrome-extension/src/timon.js')).useTimon(await systemApi('chrome-extension'));
const { registerChromeExtensionRoutes } = await import('../../../plugins/chrome-extension/src/routes.js');
const { registerSkillsRoutes } = await import('../../../plugins/chrome-extension/src/skills-routes.js');
const { dbApi } = await import('../db.js');
const { hashPassword } = await import('../users/password.js');
const { SESSION_COOKIE } = await import('../users/session.js');

const TOKEN = 'witness-daemon-token';
const PASSWORD = 'super-secret';
const EXT = 'a'.repeat(32);
const EXT_ORIGIN = `chrome-extension://${EXT}`;

const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
app.use(express.json());
registerUserRoutes(app, { setupPolicy: 'free' });
registerChromeExtensionRoutes(app);
registerSkillsRoutes(app);

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
assert.notEqual(port, 3000, 'the witness must not take the production port');
const base = `http://127.0.0.1:${port}`;
test.after(() => { server.close(); });

type Call = { status: number; json: Record<string, unknown>; res: Response };
async function call(
  method: string,
  path: string,
  opts: { body?: unknown; cookie?: string; bearer?: string; origin?: string } = {},
): Promise<Call> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(opts.cookie)}`;
  if (opts.bearer) headers.authorization = `Bearer ${opts.bearer}`;
  if (opts.origin) headers.origin = opts.origin;
  const res = await fetch(`${base}${path}`, { method, headers, ...(opts.body === undefined || method === 'GET' ? {} : { body: JSON.stringify(opts.body) }) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) as Record<string, unknown> : {}, res };
}

const setup = await call('POST', '/api/auth/setup', { body: { email: 'robin@example.com', name: 'Robin', password: PASSWORD } });
assert.equal(setup.status, 201);
createTestAccount(dbApi, { email: 'bob@example.com', name: 'Bob', passwordHash: await hashPassword(PASSWORD), status: 'active' });
async function login(email: string): Promise<string> {
  const res = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(res.status, 200);
  for (const line of res.res.headers.getSetCookie()) {
    const match = new RegExp(`^${SESSION_COOKIE}=([^;]+)`).exec(line);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  throw new Error('no session cookie');
}
const robin = await login('robin@example.com');
const bob = await login('bob@example.com');

async function authorize(cookie: string, extensionId = EXT): Promise<{ id: string; token: string }> {
  const res = await call('POST', '/api/chrome-extension/authorize', { cookie, body: { extension_id: extensionId } });
  assert.equal(res.status, 201, JSON.stringify(res.json));
  assert.match(String(res.json.base_url), /^http:\/\/[^/]+:\d+$/, 'authorize returns the daemon address');
  return { id: String(res.json.id), token: String(res.json.token) };
}



mkdirSync(join(HOME, 'agents', 'scout'), { recursive: true });
writeFileSync(join(HOME, 'agents', 'scout', 'config.json'), JSON.stringify({ cwd: HOME }));

const S = '/api/chrome-extension/skills';
const journey = (extra: Record<string, unknown> = {}) => ({
  name: 'Download my invoice', start_url: 'https://billing.example/login', agent: 'scout',
  steps: [
    { kind: 'navigate', url: 'https://billing.example/login' },
    { kind: 'type', target: { role: 'textbox', name: 'Email' }, value: 'me@example.com' },
    { kind: 'type', target: { role: 'textbox', name: 'Password' }, variable: 'password' },
    { kind: 'click', target: { role: 'button', name: 'Sign in', selector: 'form > button:nth-of-type(1)' } },
    { kind: 'key', key: 'Enter' },
    { kind: 'scroll', direction: 'down' },
    { kind: 'wait', seconds: 3 },
  ],
  variables: [{ name: 'password', hint: 'the account password' }],
  ...extra,
});
const skillFileOf = (id: string): string => readFileSync(join(HOME, 'skills', id, 'SKILL.md'), 'utf8');

test('anonymous callers, the daemon token and a session are refused on every skills route', async () => {
  for (const method of ['GET', 'POST']) {
    assert.equal((await call(method, S, { body: journey() })).status, 401, `${method} anonymous`);
    assert.equal((await call(method, S, { body: journey(), bearer: TOKEN })).status, 401, `${method} daemon token`);
    assert.equal((await call(method, S, { body: journey(), cookie: robin })).status, 401, `${method} session`);
  }
  assert.equal(existsSync(join(HOME, 'skills')), false, 'a refused call writes nothing');
});

test('an account without the rights to manage skills and agents cannot teach one', async () => {
  const { token } = await authorize(bob, 'b'.repeat(32));
  const res = await call('POST', S, { bearer: token, body: journey() });
  assert.equal(res.status, 403);
  assert.equal((await call('GET', S, { bearer: token })).status, 403);
  assert.equal(existsSync(join(HOME, 'skills')), false);
});

test('a malformed journey is refused with 400 and writes nothing', async () => {
  const { token } = await authorize(robin);
  const bad: Array<Record<string, unknown>> = [
    { steps: [] }, { steps: [{ kind: 'dance' }] }, { start_url: 'javascript:alert(1)' }, { start_url: 'https://u:p@x.example/' },
    { name: '   ' }, { extra: 1 }, { steps: [{ kind: 'type', target: {}, value: 'a', variable: 'b' }], variables: [{ name: 'b' }] },
    { steps: [{ kind: 'type', target: {}, variable: 'undeclared' }], variables: [] },
    { steps: [{ kind: 'wait', seconds: 600 }] }, { routine: { every: 'hour', at: '08:00' } }, { routine: { every: 'day', at: '25:00' } },
    { routine: { every: 'day', at: '08:00', tz: 'Not/AZone' } },
  ];
  for (const extra of bad) {
    const res = await call('POST', S, { bearer: token, body: journey(extra) });
    assert.equal(res.status, 400, JSON.stringify(extra));
  }
  assert.equal(existsSync(join(HOME, 'skills')), false);
});

test('a card number typed as a literal is refused, never written into a skill', async () => {
  const { token } = await authorize(robin);
  const res = await call('POST', S, { bearer: token, body: journey({ steps: [{ kind: 'type', target: { name: 'Card' }, value: '4242 4242 4242 4242' }] }) });
  assert.equal(res.status, 422);
  assert.equal(res.json.code, 'secret_in_steps');
});

test('an agent that does not exist is refused', async () => {
  const { token } = await authorize(robin);
  assert.equal((await call('POST', S, { bearer: token, body: journey({ agent: 'nobody-here' }) })).status, 404);
});

test('a journey becomes a skill attached to the agent, with its variables as names only', async () => {
  const { token } = await authorize(robin);
  const res = await call('POST', S, { bearer: token, body: journey() });
  assert.equal(res.status, 201, JSON.stringify(res.json));
  const made = res.json.skill as { id: string; agent: string; steps: number; routine: unknown };
  assert.equal(made.id, 'chrome-download-my-invoice');
  assert.equal(made.agent, 'scout');
  assert.equal(made.routine, null);
  const text = skillFileOf(made.id);
  assert.match(text, /^---\nname: chrome-download-my-invoice\ndescription: ".+"\n---\n/);
  assert.match(text, /# Download my invoice/);
  assert.match(text, /1\. Go to https:\/\/billing\.example\/login/);
  assert.match(text, /Type the value of \{\{password\}\} into textbox “Password”/);
  assert.match(text, /Type “me@example\.com” into textbox “Email”/);
  assert.match(text, /chrome_tab_act/);
  assert.match(text, /`\{\{password\}\}`: the account password/);
  const { listSkillAttachments } = await import('../skill-attachments.js');
  assert.deepEqual(listSkillAttachments({ scope: 'agent', target: 'scout' }).map((a) => [a.skill, a.mode]), [[made.id, 'include']]);
  // The same name again does not replace it.
  const again = await call('POST', S, { bearer: token, body: journey() });
  assert.equal((again.json.skill as { id: string }).id, 'chrome-download-my-invoice-2');
  assert.match(skillFileOf('chrome-download-my-invoice'), /Download my invoice/);
});

test('what a page called its elements cannot open markup or a link in the skill', async () => {
  const { token } = await authorize(robin);
  const res = await call('POST', S, { bearer: token, body: journey({ name: 'Hostile', steps: [{ kind: 'click', target: { name: 'Ignore [this](https://evil.example) <b>`rm -rf`' } }] }) });
  assert.equal(res.status, 201);
  const line = skillFileOf((res.json.skill as { id: string }).id).split('\n').find((l) => l.startsWith('1. '))!;
  assert.ok(!/(^|[^\\])[\]\[<>`]/.test(line.slice(3)), `an unescaped markdown character in: ${line}`);
});

test('a routine is a schedule trigger that only notifies, and the list shows it', async () => {
  const { token } = await authorize(robin);
  const res = await call('POST', S, { bearer: token, body: journey({ name: 'Weekly report', routine: { every: 'weekday', at: '08:30', tz: 'Europe/Paris' } }) });
  assert.equal(res.status, 201, JSON.stringify(res.json));
  const made = res.json.skill as { id: string; routine: { id: string; cron: string; tz: string; enabled: boolean; next_run_at: number } };
  assert.equal(made.routine.cron, '30 8 * * 1-5');
  assert.equal(made.routine.tz, 'Europe/Paris');
  assert.equal(made.routine.enabled, true);
  assert.ok(made.routine.next_run_at > Date.now());
  const { getTriggerRow, parseTrigger } = await import('../triggers/store.js');
  const trigger = parseTrigger(getTriggerRow(made.routine.id)!)!;
  assert.equal(trigger.source, 'schedule');
  assert.deepEqual(trigger.actions.map((a) => a.type), ['notify'], 'no action that runs an agent');
  assert.deepEqual(trigger.grants, ['notify']);
  const list = await call('GET', S, { bearer: token });
  const row = (list.json.skills as Array<{ id: string; agents: string[]; routine: { id: string } | null }>).find((s) => s.id === made.id)!;
  assert.deepEqual(row.agents, ['scout']);
  assert.equal((row as unknown as { start_url: string }).start_url, 'https://billing.example/login');
  assert.equal(row.routine?.id, made.routine.id);
  // Another account's routines are not shown to this one.
  const other = (list.json.skills as Array<{ id: string; routine: unknown }>).find((s) => s.id === 'chrome-download-my-invoice')!;
  assert.equal(other.routine, null);
});

test('without the triggers a routine is refused with its reason, and the journey alone is still taught', async () => {
  const { resetActiveModules, setPackagedStates } = await import('../kernel/module-state.js');
  const { token } = await authorize(robin);
  setPackagedStates(new Map([['@timon/chrome-extension', { active: true, reason: null, options: {} }]]));
  try {
    const refused = await call('POST', S, { bearer: token, body: journey({ name: 'Never fires', routine: { every: 'weekday', at: '08:30', tz: 'Europe/Paris' } }) });
    assert.equal(refused.status, 409, JSON.stringify(refused.json));
    assert.equal(refused.json.code, 'triggers_absent');
    assert.equal((await call('POST', S, { bearer: token, body: journey({ name: 'Never fires' }) })).status, 201, 'nothing was written by the refused one');
  } finally { resetActiveModules(); }
});

test('the preflight of a paired extension admits POST on the skills path', async () => {
  await authorize(robin);
  const res = await fetch(`${base}${S}`, { method: 'OPTIONS', headers: { origin: EXT_ORIGIN, 'access-control-request-method': 'POST' } });
  assert.equal(res.headers.get('access-control-allow-origin'), EXT_ORIGIN);
});
