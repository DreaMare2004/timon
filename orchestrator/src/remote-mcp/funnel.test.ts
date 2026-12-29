/**
 * Opening the MCP endpoint to the internet on port 443, which the web
 * interface already uses. Driven through a fake `tailscale` that applies a
 * command the way the real CLI does (`cmd/tailscale/cli/serve_v2.go`,
 * `ipn/serve.go`), so no test ever changes this machine's serve config.
 */
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-remote-mcp-funnel-'));

const {
  changePublicMcp, closePublicMcp, marksFunnelRequests, onlyFunnelChanged, openPublicMcp, probeFilter, readPort,
} = await import('./funnel.js');
const { refuseFunnelRequest } = await import('./funnel-filter.js');
type Deps = Parameters<typeof openPublicMcp>[0];

const APP = 3100;
const DAEMON = 3001;
const HOST = 'box.tail1.ts.net';
const ROOT = `http://127.0.0.1:${APP}`;

type Handler = Record<string, unknown>;
type Config = {
  TCP?: Record<string, unknown>;
  Web?: Record<string, { Handlers: Record<string, Handler> }>;
  AllowFunnel?: Record<string, boolean>;
  Foreground?: Record<string, Config>;
};

/** The interface on 443 as the documentation sets it, a webhook path on 8443 and a TCP forward beside it. */
function existing(handlers: Record<string, Handler> = { '/': { Proxy: ROOT } }): Config {
  return {
    TCP: { 443: { HTTPS: true }, 8443: { HTTPS: true }, 5432: { TCPForward: '127.0.0.1:5432' } },
    Web: {
      [`${HOST}:443`]: { Handlers: handlers },
      [`${HOST}:8443`]: { Handlers: { '/hooks/x': { Proxy: 'http://127.0.0.1:9000/hooks/x' } } },
    },
  };
}

type Fake = { deps: Deps; calls: string[][]; config(): Config };

function fakeTailscale(start: Config, extra: Partial<Deps> & { version?: string; sabotage?: (config: Config) => void } = {}): Fake {
  let config = structuredClone(start);
  const calls: string[][] = [];
  const { version = '1.104.7-tfb3b9b296', sabotage, ...overrides } = extra;
  const status = { Version: version, BackendState: 'Running', Self: { DNSName: `${HOST}.`, TailscaleIPs: ['100.64.0.1'] } };
  const deps: Deps = {
    platform: 'linux',
    binary: '/usr/bin/tailscale',
    appPort: APP,
    daemonPort: DAEMON,
    probe: async () => 'filtered',
    run: async (_bin, args) => {
      if (args[0] === 'status') return { code: 0, stdout: JSON.stringify(status), stderr: '' };
      if (args.join(' ') === 'serve status --json') return { code: 0, stdout: JSON.stringify(config), stderr: '' };
      calls.push(args);
      const [mode, bg, https, target, ...rest] = args;
      assert.deepEqual([bg, https, rest], ['--bg', '--https=443', []], 'the only shape of command that may change the config');
      const next = structuredClone(config);
      const key = `${HOST}:443`;
      // SetWebHandler: the root handler is replaced, its neighbours stay.
      const web = (next.Web ??= {});
      (web[key] ??= { Handlers: {} }).Handlers['/'] = { Proxy: target };
      // SetFunnel: a boolean next to the handlers, the map dropped once empty.
      if (mode === 'funnel') (next.AllowFunnel ??= {})[key] = true;
      else if (next.AllowFunnel) {
        delete next.AllowFunnel[key];
        if (Object.keys(next.AllowFunnel).length === 0) delete next.AllowFunnel;
      }
      if (mode === 'funnel') sabotage?.(next);
      config = next;
      return { code: 0, stdout: '', stderr: '' };
    },
    ...overrides,
  };
  return { deps, calls, config: () => config };
}

test('opening and closing leave the existing config as it was, the Funnel flag aside', async () => {
  for (const handlers of [
    { '/': { Proxy: ROOT } },
    { '/': { Proxy: `http://localhost:${APP}` } },
    { '/': { Proxy: `http://127.0.0.1:${DAEMON}` } },
    { '/': { Proxy: ROOT }, '/daemon': { Proxy: `http://127.0.0.1:${DAEMON}/api` } },
  ] satisfies Record<string, Handler>[]) {
    const before = existing(handlers);
    const fake = fakeTailscale(before);
    // Same port, same address: a device of the tailnet has nothing to change.
    assert.deepEqual(await openPublicMcp(fake.deps), { ok: true, url: `https://${HOST}/mcp` });
    assert.deepEqual(fake.config(), { ...before, AllowFunnel: { [`${HOST}:443`]: true } });
    assert.deepEqual(await closePublicMcp(fake.deps), { ok: true, url: null });
    assert.deepEqual(fake.config(), before);
    const target = handlers['/'].Proxy;
    assert.deepEqual(fake.calls, [['funnel', '--bg', '--https=443', target], ['serve', '--bg', '--https=443', target]]);
  }
});

test('a Funnel the person opened on another port is kept both ways', async () => {
  const before = { ...existing(), AllowFunnel: { [`${HOST}:8443`]: true } };
  const fake = fakeTailscale(before);
  assert.equal((await openPublicMcp(fake.deps)).ok, true);
  assert.deepEqual(fake.config().AllowFunnel, { [`${HOST}:8443`]: true, [`${HOST}:443`]: true });
  assert.equal((await closePublicMcp(fake.deps)).ok, true);
  assert.deepEqual(fake.config(), before);
});

test('already in the state asked for: no command runs', async () => {
  const open = fakeTailscale({ ...existing(), AllowFunnel: { [`${HOST}:443`]: true } });
  assert.equal((await openPublicMcp(open.deps)).ok, true);
  const closed = fakeTailscale(existing());
  assert.deepEqual(await closePublicMcp(closed.deps), { ok: true, url: null });
  assert.deepEqual([...open.calls, ...closed.calls], []);
});

test('port 443 is opened only when Timon is all it carries', async () => {
  const timon = { '/': { Proxy: ROOT } };
  const cases: [string, Config, string][] = [
    ['a folder of files', existing({ ...timon, '/files/': { Path: '/srv/files' } }), 'port_not_ours'],
    ['a fixed text', existing({ ...timon, '/hello': { Text: 'hi' } }), 'port_not_ours'],
    ['another server on a path', existing({ ...timon, '/grafana': { Proxy: 'http://127.0.0.1:3000' } }), 'port_not_ours'],
    ['another server at the root', existing({ '/': { Proxy: 'http://127.0.0.1:80' } }), 'port_not_ours'],
    ['another machine', existing({ '/': { Proxy: `http://10.0.0.5:${APP}` } }), 'port_not_ours'],
    ['no root', existing({ '/x': { Proxy: ROOT } }), 'port_not_ours'],
    ['a root with settings a rewrite would lose', existing({ '/': { Proxy: ROOT, AcceptAppCaps: ['a.b/c'] } }), 'port_not_ours'],
    ['a TCP forward', { TCP: { 443: { TCPForward: '127.0.0.1:3100' } } }, 'port_not_ours'],
    ['a serve running in a terminal', { ...existing(), Foreground: { s1: { TCP: { 443: { HTTPS: true } } } } }, 'port_not_ours'],
    ['nothing', {}, 'interface_not_published'],
    ['only a former name of the machine', { Web: { 'old.tail1.ts.net:443': { Handlers: timon } } }, 'interface_not_published'],
  ];
  for (const [label, config, reason] of cases) {
    const fake = fakeTailscale(config, { probe: async () => assert.fail('nothing to probe') });
    const result = await openPublicMcp(fake.deps);
    assert.equal(result.ok ? null : result.reason, reason, label);
    assert.deepEqual(fake.calls, [], label);
    assert.deepEqual(fake.config(), config, label);
  }
  assert.deepEqual(readPort(existing(), HOST, [APP, DAEMON]), { ok: true, target: ROOT });
});

test('nothing on 443: the command that publishes the interface on the tailnet is handed over, Funnel excluded', async () => {
  const result = await openPublicMcp(fakeTailscale({}).deps);
  assert.equal(result.ok ? null : result.command, `sudo tailscale serve --bg --https=443 http://127.0.0.1:${APP}`);
});

test('a server that does not filter, or does not answer, is never opened', async () => {
  for (const verdict of ['not_filtered', 'not_answering'] as const) {
    const fake = fakeTailscale(existing(), { probe: async () => verdict });
    const result = await openPublicMcp(fake.deps);
    assert.equal(result.ok ? null : result.reason, verdict);
    assert.deepEqual(fake.calls, []);
  }
});

test('a Tailscale that does not mark Funnel requests is never opened', async () => {
  for (const version of ['1.70.0', '1.9.5', '0.100.0', '', 'unknown']) {
    assert.equal(marksFunnelRequests(version), false, version);
    const fake = fakeTailscale(existing(), { version });
    const result = await openPublicMcp(fake.deps);
    assert.equal(result.ok ? null : result.reason, 'tailscale_too_old', version);
    assert.deepEqual(fake.calls, []);
  }
  for (const version of ['1.72.0', '1.104.7-tfb3b9b296', '2.0.0']) assert.equal(marksFunnelRequests(version), true, version);
  assert.equal(marksFunnelRequests(undefined), false);
});

test('a result other than the one asked for is taken off the internet again', async () => {
  const fake = fakeTailscale(existing(), { sabotage: (config) => { delete config.Web![`${HOST}:8443`]; } });
  const result = await openPublicMcp(fake.deps);
  assert.equal(result.ok ? null : result.reason, 'failed');
  assert.equal(fake.config().AllowFunnel, undefined);
  assert.deepEqual(fake.calls.map((args) => args[0]), ['funnel', 'serve']);
});

test('the comparison sees any other change', () => {
  const before = existing();
  const open = { ...existing(), AllowFunnel: { [`${HOST}:443`]: true } };
  assert.equal(onlyFunnelChanged(before, open, HOST, true), true);
  assert.equal(onlyFunnelChanged(open, before, HOST, false), true);
  assert.equal(onlyFunnelChanged(before, before, HOST, true), false);
  assert.equal(onlyFunnelChanged(before, { AllowFunnel: open.AllowFunnel }, HOST, true), false);
  assert.equal(onlyFunnelChanged(before, { ...open, AllowFunnel: { ...open.AllowFunnel, [`${HOST}:8443`]: true } }, HOST, true), false);
});

test('an unreadable config changes nothing', async () => {
  const { deps } = fakeTailscale(existing());
  const calls: string[][] = [];
  const run: Deps['run'] = async (bin, args) => {
    if (args[0] === 'status') return deps.run(bin, args);
    calls.push(args);
    return { code: 0, stdout: 'The Tailscale GUI failed to start', stderr: '' };
  };
  for (const act of [openPublicMcp, closePublicMcp]) {
    const result = await act({ ...deps, run });
    assert.equal(result.ok ? null : result.reason, 'unreadable');
  }
  assert.ok(calls.every((args) => args.join(' ') === 'serve status --json'));
});

test('Funnel not allowed on the tailnet: the console link is handed back, no command to copy', async () => {
  const { deps } = fakeTailscale(existing());
  const run: Deps['run'] = async (bin, args) => (args[0] === 'funnel'
    ? { code: 1, stdout: '', stderr: 'Funnel is not enabled on your tailnet.\nTo enable, visit:\n\n https://login.tailscale.com/f/funnel?node=abc' }
    : deps.run(bin, args));
  assert.deepEqual(await openPublicMcp({ ...deps, run }), {
    ok: false, reason: 'funnel_disabled', command: null, enableUrl: 'https://login.tailscale.com/f/funnel?node=abc', detail: null,
  });
});

test('a close asked during an open runs after it, not instead of it', async () => {
  const fake = fakeTailscale(existing());
  const [opened, closed] = await Promise.all([changePublicMcp(true, () => fake.deps), changePublicMcp(false, () => fake.deps)]);
  assert.deepEqual([opened.ok, closed], [true, { ok: true, url: null }]);
  assert.deepEqual(fake.config(), existing());
});

async function serverOn(t: TestContext, handler: http.RequestListener): Promise<string> {
  const server = http.createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const metadata: http.RequestListener = (req, res) => {
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(req.url?.startsWith('/.well-known/') ? { resource: `https://${req.headers.host}/mcp` } : { page: true }));
};

test('the probe tells a server that filters from one that does not', async (t) => {
  const filtered = await serverOn(t, (req, res) => {
    // The daemon's own filter, behind the two Express members it uses.
    const express = Object.assign(res, {
      status(code: number) { res.statusCode = code; return express; },
      json(body: unknown) { res.end(JSON.stringify(body)); return express; },
    });
    if (!refuseFunnelRequest(req as never, express as never)) metadata(req, res);
  });
  assert.equal(await probeFilter(filtered, HOST), 'filtered');
  assert.equal(await probeFilter(await serverOn(t, metadata), HOST), 'not_filtered');
  const plain404 = await serverOn(t, (_req, res) => { res.statusCode = 404; res.end('nope'); });
  assert.equal(await probeFilter(plain404, HOST), 'not_filtered');
  const connectorOff = await serverOn(t, (_req, res) => { res.statusCode = 404; res.end('{"error":"not found"}'); });
  assert.equal(await probeFilter(connectorOff, HOST), 'not_answering');
  assert.equal(await probeFilter('http://127.0.0.1:1', HOST), 'not_answering');
});
