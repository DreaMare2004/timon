/**
 * Uninstall from the page: the client's two calls and its words, then the proxy
 * for real (handlers + proxy + a stubbed daemon), which carries the session
 * cookie and never the daemon token.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { AsyncLocalStorage } from 'node:async_hooks';
import { loadRequestScope } from './next-request-scope-test';
import {
  canUninstallPlugin, PluginUninstallError, pluginUninstallConfirmation, pluginUninstallWarning,
  previewPluginUninstall, reinstallPlugin, uninstallPlugin, type PluginUninstallOutcome, type PluginUninstallPreview,
} from './plugin-uninstall';

type Call = { url: string; init?: RequestInit };

async function withFetch(answer: () => Response, work: (calls: Call[]) => Promise<void>): Promise<void> {
  const previous = globalThis.fetch;
  const calls: Call[] = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return answer(); };
  try { await work(calls); } finally { globalThis.fetch = previous; }
}

const preview: PluginUninstallPreview = {
  id: 'kit', pkg: '@acme/kit', label: 'Kit', children: [{ id: 'kit-child', label: 'Child' }], dataKept: true,
};

test('the id travels in the body, and the confirmation sends back the children it showed', async () => {
  await withFetch(() => Response.json(preview), async (calls) => {
    assert.deepEqual(await previewPluginUninstall('@acme/kit'), preview);
    await uninstallPlugin(preview);
    assert.deepEqual(calls.map((c) => [c.url, c.init?.method, JSON.parse(String(c.init?.body))]), [
      ['/api/ui/plugin-uninstall/preview', 'POST', { id: '@acme/kit' }],
      ['/api/ui/plugin-uninstall', 'POST', { id: 'kit', confirm: true, children: ['kit-child'] }],
    ]);
  });
});

test('a refusal reaches the person as a sentence, with the daemon code kept', async () => {
  const cases: Array<[number, unknown, string, RegExp]> = [
    [409, { error: 'x', code: 'plugin_uninstall_required', params: { plugins: 'kit' } }, 'plugin_uninstall_required', /needed by: kit/],
    [401, { error: 'unauthorized' }, '', /Sign in again/],
    [403, { error: 'forbidden', code: 'operator_only' }, 'operator_only', /superadmin/],
    [403, { error: 'x', code: 'plugin_composition_fixed' }, 'plugin_composition_fixed', /fixed plugin composition/],
  ];
  for (const [status, body, code, words] of cases) {
    await withFetch(() => Response.json(body, { status }), async () => {
      await assert.rejects(previewPluginUninstall('kit'), (err) => err instanceof PluginUninstallError
        && err.status === status && err.code === code && words.test(err.message));
    });
  }
});

test('the confirmation says what goes and what is kept, and promises no duration', () => {
  const words = pluginUninstallConfirmation(preview);
  assert.equal(words.title, 'Uninstall Kit?');
  assert.match(words.lines[0]!, /Child/);
  assert.match(words.lines.join(' '), /data and settings are kept/);
  assert.doesNotMatch(words.lines.join(' '), /day|month/i);
  assert.equal(pluginUninstallConfirmation({ ...preview, children: [] }).lines.length, words.lines.length - 1);
});

test('a failed withdrawal is said, a clean one is not', () => {
  const failing = (ids: string[]) => ({ failed: { connections: ids, accountLinks: ids } }) satisfies Pick<PluginUninstallOutcome, 'failed'>;
  assert.match(pluginUninstallWarning(failing(['kit']))!, /for kit\./);
  assert.equal(pluginUninstallWarning(failing([])), null);
});

test('a Timon module cannot be uninstalled; a plugin can, shipped with Timon or not', () => {
  assert.equal(canUninstallPlugin({ source: 'third-party' }), true);
  assert.equal(canUninstallPlugin({ source: 'bundled' }), false);
});

test('a reinstall names the plugin in the body, and a refusal reads as a sentence', async () => {
  await withFetch(() => Response.json({ ok: true, id: 'shipped' }), async (calls) => {
    await reinstallPlugin('shipped');
    assert.deepEqual([calls[0]?.url, JSON.parse(String(calls[0]?.init?.body))], ['/api/ui/plugin-reinstall', { id: 'shipped' }]);
  });
  await withFetch(() => Response.json({ error: 'x', code: 'plugin_reinstall_copy' }, { status: 409 }), async () => {
    await assert.rejects(reinstallPlugin('shipped'), /Another copy of this plugin is installed/);
  });
});

test('the proxy relays both steps and the reinstall with the session cookie, never the daemon token', async () => {
  const oldAsync = Object.getOwnPropertyDescriptor(globalThis, 'AsyncLocalStorage');
  Object.defineProperty(globalThis, 'AsyncLocalStorage', { value: AsyncLocalStorage, configurable: true });
  const scope = await loadRequestScope();
  const oldToken = process.env.TIMON_DAEMON_TOKEN;
  process.env.TIMON_DAEMON_TOKEN = 'must-never-be-forwarded';
  const run = <T>(fn: () => Promise<T>, session?: string) => scope.run(
    { headers: new Headers(), cookies: { get: (name: string) => (name === 'timon_session' && session ? { value: session } : undefined) } },
    fn,
  );
  const request = (body: string) => new Request('http://localhost/x', { method: 'POST', body, headers: { 'content-type': 'application/json' } });
  try {
    const remove = await import('../app/api/ui/plugin-uninstall/route');
    const back = await import('../app/api/ui/plugin-reinstall/route');
    const look = await import('../app/api/ui/plugin-uninstall/preview/route');
    await withFetch(() => Response.json({ error: 'unauthorized' }, { status: 401 }), async (calls) => {
      const anonymous = await run(() => remove.POST(request('{"id":"kit"}')));
      await run(() => look.POST(request('{"id":"kit"}')), 'session-one');
      assert.equal((await run(() => back.POST(request('{"id":"kit"}')))).status, 401);
      assert.equal(anonymous.status, 401);
      assert.equal((await run(() => remove.POST(request('not json')), 'session-one')).status, 400);
      assert.deepEqual(calls.map((c) => new URL(c.url).pathname), ['/api/plugins/-/uninstall', '/api/plugins/-/uninstall/preview', '/api/plugins/-/reinstall']);
      const sent = calls.map((c) => new Headers(c.init?.headers));
      assert.deepEqual(sent.map((h) => h.get('authorization')), [null, null, null]);
      assert.deepEqual(sent.map((h) => h.get('cookie')), [null, 'timon_session=session-one', null]);
    });
  } finally {
    if (oldToken === undefined) delete process.env.TIMON_DAEMON_TOKEN; else process.env.TIMON_DAEMON_TOKEN = oldToken;
    if (oldAsync) Object.defineProperty(globalThis, 'AsyncLocalStorage', oldAsync);
    else delete (globalThis as Record<string, unknown>).AsyncLocalStorage;
  }
});
