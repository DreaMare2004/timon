/**
 * The address section of the MCP page, on or off (`TIMON_REMOTE_MCP`, off by
 * default: the section is then the button that turns it on). Absent from an
 * older daemon's capabilities, or not loaded yet, the half registers nothing.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Capabilities } from '@/lib/capabilities';
import type { BundledClientContext } from '@/plugins-client/types';

function caps(extra: Partial<Capabilities>): Capabilities {
  return {
    edition: 'free', profile: 'expert', capabilities: [], modules: [], ui: { hidden: [], home: '/' },
    kernel: true, developer: { unsignedPlugins: false }, ...extra,
  };
}

// Imported inside the tests: the test runner compiles to CommonJS, where a
// top-level await does not exist.
async function registered(c: Capabilities | null): Promise<string[]> {
  const { remoteAccessClient } = await import('@/plugins-client/mcp-remote-access');
  const slots: string[] = [];
  const ctx = {
    id: remoteAccessClient.module,
    caps: c,
    options: {},
    zoneVisible: () => true,
    register: (options: { slot: string }) => { slots.push(options.slot); return () => {}; },
    onDispose: () => {},
  } as unknown as BundledClientContext;
  remoteAccessClient.apply(ctx);
  return slots;
}

test('absent or not loaded: no section is registered', async () => {
  assert.deepEqual(await registered(caps({})), []);
  assert.deepEqual(await registered(null), []);
});

test('off as on, the section takes its place at the top of the MCP page', async () => {
  assert.deepEqual(await registered(caps({ remoteMcp: false })), ['mcp.lead']);
  assert.deepEqual(await registered(caps({ remoteMcp: true })), ['mcp.lead']);
});
