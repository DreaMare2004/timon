/**
 * The narrow Funnel: only the MCP and OAuth paths, on a port that carries
 * nothing else, never the port of the web interface. Driven through a fake
 * `tailscale`, so no test ever changes this machine's serve config.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-remote-mcp-funnel-'));

const { closePublicMcp, funnelPaths, funnelPort, openPublicMcp, publicMcpOrigin } = await import('./funnel.js');
type Deps = Parameters<typeof openPublicMcp>[0];

const DAEMON = 3001;
const HOST = 'box.tail1.ts.net';
const STATUS = { BackendState: 'Running', Self: { DNSName: `${HOST}.`, TailscaleIPs: ['100.64.0.1'] } };
/** The web interface on 443 and a webhook path on 8443, as on a real machine. */
const BUSY = {
  TCP: { 443: { HTTPS: true }, 8443: { HTTPS: true } },
  Web: {
    [`${HOST}:443`]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:3100' } } },
    [`${HOST}:8443`]: { Handlers: { '/hooks/x': { Proxy: 'http://127.0.0.1:3100/hooks/x' } } },
  },
};

function funnelled(port: number, extra: Record<string, unknown> = {}): unknown {
  const handlers: Record<string, { Proxy: string }> = {};
  for (const path of funnelPaths()) handlers[path] = { Proxy: `http://127.0.0.1:${DAEMON}${path}` };
  return {
    TCP: { ...BUSY.TCP, [port]: { HTTPS: true } },
    Web: { ...BUSY.Web, [`${HOST}:${port}`]: { Handlers: { ...handlers, ...extra } } },
    AllowFunnel: { [`${HOST}:${port}`]: true },
  };
}

function fakeTailscale(serve: unknown[], code = 0, output = ''): { deps: Deps; calls: string[][] } {
  const calls: string[][] = [];
  let reads = 0;
  const deps: Deps = {
    platform: 'linux',
    binary: '/usr/bin/tailscale',
    daemonHost: '127.0.0.1',
    daemonPort: DAEMON,
    run: async (_bin, args) => {
      if (args[0] === 'status') return { code: 0, stdout: JSON.stringify(STATUS), stderr: '' };
      if (args[0] === 'serve') {
        const value = serve[Math.min(reads, serve.length - 1)];
        reads += 1;
        return { code: 0, stdout: JSON.stringify(value), stderr: '' };
      }
      calls.push(args);
      return { code, stdout: '', stderr: output };
    },
  };
  return { deps, calls };
}

test('the free port is taken, never the one of the web interface nor a used one', () => {
  assert.equal(funnelPort(BUSY, DAEMON), 10000);
  const full = { ...BUSY, TCP: { ...BUSY.TCP, 10000: { HTTPS: true } }, Web: { ...BUSY.Web, [`${HOST}:10000`]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:3001' } } } } };
  assert.equal(funnelPort(full, DAEMON), null);
});

test('a port holding our paths alone is ours again; one with a foreign path is not', () => {
  assert.equal(funnelPort(funnelled(10000), DAEMON), 10000);
  assert.equal(publicMcpOrigin(funnelled(10000), DAEMON), `https://${HOST}:10000`);
  const mixed = funnelled(10000, { '/': { Proxy: 'http://127.0.0.1:3100' } });
  assert.equal(funnelPort(mixed, DAEMON), null);
  assert.equal(publicMcpOrigin(BUSY, DAEMON), null);
});

test('opening funnels each MCP and OAuth path to the daemon, and nothing else', async () => {
  const { deps, calls } = fakeTailscale([BUSY, funnelled(10000)]);
  const result = await openPublicMcp(deps);
  assert.deepEqual(result, { ok: true, url: `https://${HOST}:10000/mcp` });
  assert.equal(calls.length, funnelPaths().length);
  for (const [i, path] of funnelPaths().entries()) {
    assert.deepEqual(calls[i], ['funnel', '--bg', '--yes', '--https=10000', `--set-path=${path}`, `http://127.0.0.1:${DAEMON}${path}`]);
  }
  assert.ok(!funnelPaths().includes('/oauth/authorize'), 'the consent page stays on the tailnet');
  assert.ok(!funnelPaths().includes('/'), 'the interface is never funnelled');
});

test('already open: nothing runs; closing removes our paths only', async () => {
  const open = fakeTailscale([funnelled(10000)]);
  assert.deepEqual(await openPublicMcp(open.deps), { ok: true, url: `https://${HOST}:10000/mcp` });
  assert.equal(open.calls.length, 0);
  const close = fakeTailscale([funnelled(10000)]);
  assert.deepEqual(await closePublicMcp(close.deps), { ok: true, url: null });
  assert.deepEqual(close.calls.map((args) => args.at(-1)), funnelPaths().map(() => 'off'));
});

test('Funnel not allowed on the tailnet: the console link is handed back, no command to copy', async () => {
  const { deps } = fakeTailscale([BUSY], 1, 'Funnel not available; to enable, visit https://login.tailscale.com/f/funnel?node=abc');
  const result = await openPublicMcp(deps);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.reason, 'funnel_disabled');
  assert.equal(result.enableUrl, 'https://login.tailscale.com/f/funnel?node=abc');
  assert.equal(result.command, null);
});
