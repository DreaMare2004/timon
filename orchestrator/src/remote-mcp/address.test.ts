/**
 * The address the MCP page shows: the web app's tailnet name first, the
 * daemon's own next, nothing when neither is published and no public URL is
 * configured. Read off `tailscale serve` handlers, never guessed.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-remote-mcp-address-'));

const { config } = await import('../config/load.js');
const { mcpAddress } = await import('./address.js');

const cfg = config();
const appPort = cfg.app.listen.port;
const daemonPort = cfg.daemon.listen.port;

test('nothing published: no address, but the local one for a client on this machine', () => {
  const out = mcpAddress({ serve: [], funnel: [] });
  assert.equal(out.url, null);
  assert.equal(out.source, null);
  assert.equal(out.localUrl, `http://127.0.0.1:${daemonPort}/mcp`);
});

test("the web app's tailnet address wins over the daemon's", () => {
  const out = mcpAddress({ funnel: [], serve: [
    { host: 'box.tail1.ts.net:8443', target: `http://127.0.0.1:${daemonPort}` },
    { host: 'box.tail1.ts.net:443', target: `http://127.0.0.1:${appPort}` },
  ] });
  assert.deepEqual([out.url, out.source], ['https://box.tail1.ts.net/mcp', 'tailnet']);
});

test("the daemon's tailnet address when only it is published", () => {
  const out = mcpAddress({ serve: [{ host: 'box.tail1.ts.net:8443', target: `http://127.0.0.1:${daemonPort}` }], funnel: [] });
  assert.equal(out.url, 'https://box.tail1.ts.net:8443/mcp');
});

test('a path handler or a handler to another port is not an address', () => {
  const out = mcpAddress({ funnel: [], serve: [
    { host: 'box.tail1.ts.net:8443/hook', target: `http://127.0.0.1:${daemonPort}` },
    { host: 'box.tail1.ts.net:443', target: 'http://127.0.0.1:1' },
  ] });
  assert.equal(out.url, null);
});

test('open to the internet: the very same address, said so', () => {
  const serve = [
    { host: 'box.tail1.ts.net:8443', target: `http://127.0.0.1:${daemonPort}` },
    { host: 'box.tail1.ts.net:443', target: `http://127.0.0.1:${appPort}` },
  ];
  const closed = mcpAddress({ serve, funnel: [] });
  const open = mcpAddress({ serve, funnel: ['box.tail1.ts.net:443'] });
  assert.deepEqual([closed.source, open.source], ['tailnet', 'internet']);
  assert.equal(open.url, closed.url);
});

test('Funnel on another port, or on a port that is not Timon, opens nothing here', () => {
  const app = { host: 'box.tail1.ts.net:443', target: `http://127.0.0.1:${appPort}` };
  const daemon = { host: 'box.tail1.ts.net:8443', target: `http://127.0.0.1:${daemonPort}` };
  assert.equal(mcpAddress({ serve: [app, daemon], funnel: ['box.tail1.ts.net:8443'] }).source, 'tailnet');
  const other = { host: 'box.tail1.ts.net:443', target: 'http://127.0.0.1:1' };
  assert.equal(mcpAddress({ serve: [other, daemon], funnel: ['box.tail1.ts.net:443'] }).source, 'tailnet');
});
