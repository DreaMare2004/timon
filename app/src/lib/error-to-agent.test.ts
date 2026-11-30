import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchErrorContext, installErrorReport, listAgentChoices, startErrorMission } from './error-to-agent';
import { PluginInstallError } from './plugin-install';

const fakeFetch = (respond: (url: string, init?: RequestInit) => Response) => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => { calls.push({ url: String(input), init }); return respond(String(input), init); }) as typeof fetch;
  return { calls, impl };
};

test('a report keeps the daemon code of an install error, and says `unknown` for anything else', () => {
  assert.deepEqual(installErrorReport(new PluginInstallError(409, 'name-taken', 'taken'), 'stage', { path: '/x' }),
    { surface: 'plugin-install', code: 'name-taken', message: 'taken', operation: 'stage', inputs: { path: '/x' } });
  assert.equal(installErrorReport(new Error('boom'), 'confirm').code, 'unknown');
  assert.equal(installErrorReport('text', 'confirm').message, 'text');
});

test('the packet is asked of the daemon through the session proxy, and a refusal is an error', async () => {
  const report = installErrorReport(new Error('x'), 'upload');
  const ok = fakeFetch(() => Response.json({ packet: { version: 1 }, prompt: 'p' }));
  const original = globalThis.fetch;
  globalThis.fetch = ok.impl;
  try {
    assert.deepEqual(await fetchErrorContext(report), { packet: { version: 1 }, prompt: 'p' });
    assert.equal(ok.calls[0]?.url, '/api/ui/plugin-install/error-context');
    assert.deepEqual(JSON.parse(String(ok.calls[0]?.init?.body)), report);
    globalThis.fetch = fakeFetch(() => Response.json({ error: 'unauthorized' }, { status: 401 })).impl;
    await assert.rejects(fetchErrorContext(report));
  } finally { globalThis.fetch = original; }
});

test('the main agent comes first among the choices', async () => {
  const { impl } = fakeFetch(() => Response.json({ agents: [{ name: 'coder', main: false }, { name: 'Zeus', main: true }] }));
  assert.deepEqual(await listAgentChoices(impl), { agents: ['Zeus', 'coder'], main: 'Zeus' });
  assert.deepEqual(await listAgentChoices(fakeFetch(() => new Response('', { status: 500 })).impl), { agents: [], main: null });
});

test('the mission starts fresh on the chosen agent with the prompt as its message', async () => {
  const { impl, calls } = fakeFetch(() => Response.json({ mission_id: 'm1' }));
  assert.equal(await startErrorMission('Zeus', 'prompt', impl), 'm1');
  assert.equal(calls[0]?.url, '/api/ui/missions');
  assert.deepEqual(JSON.parse(String(calls[0]?.init?.body)), { agent_name: 'Zeus', mission: 'prompt', resume_session_id: null });
  assert.equal(await startErrorMission('Zeus', 'p', fakeFetch(() => new Response('', { status: 403 })).impl), null);
});
