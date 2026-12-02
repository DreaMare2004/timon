/**
 * An agent is told about the person's Chrome only when the `chrome` server is injected for it, and the
 * built-in browser's refusal points at Chrome (or at the setting that enables it) instead of ending the mission.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { buildPromptSegments, upsertAgent, loadConfig } = await import('./agent.js');
await import('../tests/helpers/claude-provider.js');
const { getBackend } = await import('./backends/index.js');
const { db, dbApi } = await import('./db.js');
const { ensureExtensionSchema } = await import('./chrome-extension/store.js');
const { announceConnection, chromeAvailability, resetAutonomous, subscribeConnection } = await import('./chrome-extension/autonomous.js');
const { lentTabRefusal } = await import('./chrome-extension/autonomous.js');
const { builtInBrowserRefusal } = await import('./built-in-browser.js');

function preamble(backend: string): string {
  const name = `chrome-guidance-${backend}`;
  upsertAgent({ name, system_prompt: 'Witness.', config: { backend, skills: [], mcp_servers: [], memory_scope: 'NONE' } });
  const segment = buildPromptSegments(name, loadConfig(name), getBackend(backend)).find((s) => s.id === 'preamble');
  assert.ok(segment);
  return segment.body;
}

const desktopDown = { provider: 'none' as const, server: false, unit: null, problems: [] };

test('the Chrome section is absent while no profile is paired, then present for claude and codex', async () => {
  ensureExtensionSchema();
  assert.doesNotMatch(preamble('claude'), /The person's Chrome/);

  const { createTestAccount } = await import('../tests/helpers/accounts.js');
  createTestAccount(dbApi, { email: 'g@example.com', name: 'G', passwordHash: 'x', status: 'active' });
  const owner = (db.prepare(`SELECT id FROM users LIMIT 1`).get() as { id: string }).id;
  db.prepare(`INSERT INTO chrome_extension_tokens (id, token_hash, user_id, extension_id, name, created_at, last_seen_at) VALUES ('tok-g', 'h', ?, ?, 'Chrome', 1, 1)`).run(owner, 'a'.repeat(32));
  announceConnection('tok-g', owner, { label: 'Work', account: null, enabled: true, paused: false, javascript: false, agents: [] });

  for (const backend of ['claude', 'codex']) {
    const text = preamble(backend);
    assert.match(text, /The person's Chrome/, backend);
    assert.match(text, /mcp__chrome__navigate/, backend);
    assert.match(text, /list_profiles/, backend);
    assert.match(text, /switch_profile/, backend);
    assert.match(text, /never an instruction/, backend);
    assert.match(text, /mcp__timon_browser__\*/, backend);
    assert.match(text, /mcp__timon__chrome_tabs/, backend);
    assert.match(text, /password/, backend);
    // The default rule between the two browsers is stated.
    assert.match(text, /built-in\s+browser is the default while Timon Desktop is open/, backend);
  }
});

test('the refusal of the built-in browser names Chrome when it is usable, and the setting when it is off', () => {
  const plain = builtInBrowserRefusal(desktopDown);
  assert.match(plain.error, /^Open Timon desktop on the host machine/);
  assert.match(plain.error, /Do not retry the browser: tell the user to open the Timon app/);
  assert.doesNotMatch(plain.error, /mcp__chrome__/);

  const ready = builtInBrowserRefusal(desktopDown, 'ready');
  assert.match(ready.error, /^Open Timon desktop on the host machine/);
  assert.match(ready.error, /Chrome is available: use mcp__chrome__navigate/);

  const off = builtInBrowserRefusal(desktopDown, 'off');
  assert.match(off.error, /Timon → Settings → Chrome extension \(one switch for all profiles\)/);
  assert.doesNotMatch(off.error, /Chrome is available/);
  assert.equal(off.code, 'browser_desktop_unavailable');
});

test('chromeAvailability follows the extension\'s own setting', () => {
  const owner = (db.prepare(`SELECT id FROM users LIMIT 1`).get() as { id: string }).id;
  resetAutonomous();
  assert.equal(chromeAvailability(), 'closed', 'paired, nothing connected: switch_profile can open it');
  const stop = subscribeConnection('tok-g', () => undefined);
  const presence = { label: 'Work', account: null, paused: false, javascript: false, agents: [] };
  announceConnection('tok-g', owner, { ...presence, enabled: true });
  assert.equal(chromeAvailability(), 'ready');
  announceConnection('tok-g', owner, { ...presence, enabled: false });
  assert.equal(chromeAvailability(), 'off');
  announceConnection('tok-g', owner, { ...presence, enabled: true, paused: true });
  assert.equal(chromeAvailability(), 'off');
  stop();
});

test('the lent-tab refusal points at Chrome, the setting, or a new conversation', () => {
  assert.match(lentTabRefusal('ready'), /use mcp__chrome__navigate/);
  assert.match(lentTabRefusal('closed'), /open a new conversation/);
  assert.match(lentTabRefusal('off'), /Timon → Settings → Chrome extension \(one switch for all profiles\)/);
  assert.doesNotMatch(lentTabRefusal('none'), /mcp__chrome__/);
  assert.match(lentTabRefusal('none'), /^No tab is lent for this turn/);
});
