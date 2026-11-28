import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-install-'));
const { enableInstallEverywhere, disableInstallEverywhere, installEverywhereStatus, InstallEverywhereError } = await import('./install-everywhere.js');

const env = { TIMON_CHROME_EXTENSION_UPDATE_URL: 'https://mirror.example.test/timon/update.xml' };
const base = () => ({ stateFile: join(mkdtempSync(join(tmpdir(), 'timon-state-')), 's.json'), home: '/h', dataDir: mkdtempSync(join(tmpdir(), 'timon-data-')) });
const io = { exec: async () => ({ code: 0, stdout: '' }), write: () => {}, remove: () => {}, open: async () => {} };

test('off by default; refuses without confirmation and without a source, writing nothing', async () => {
  const o = { ...base(), platform: 'linux' as const, io };
  assert.equal(installEverywhereStatus({ ...o, env }).enabled, false);
  await assert.rejects(enableInstallEverywhere(false, { ...o, env }), (e: Error & { code?: string }) => e instanceof InstallEverywhereError && e.code === 'not_confirmed');
  await assert.rejects(enableInstallEverywhere(true, { ...o, env: {} }), (e: Error & { code?: string }) => e.code === 'no_source');
  assert.equal(existsSync(o.stateFile), false);
});

test('Linux: recorded with the sudo commands, then removed with the matching ones', async () => {
  const o = { ...base(), platform: 'linux' as const, io, env };
  const on = await enableInstallEverywhere(true, o);
  assert.equal(on.enabled, true);
  assert.equal(on.applied, false);
  assert.equal(on.commands.length, 4);
  assert.match(on.limits ?? '', /administrator rights/);
  const off = await disableInstallEverywhere(o);
  assert.equal(off.enabled, false);
  assert.match(off.commands[0]!, /^sudo rm -f /);
  assert.equal(existsSync(o.stateFile), false);
});

test('macOS: the profile is written and opened; removal points at System Settings', async () => {
  const opened: string[] = [];
  const o = { ...base(), platform: 'darwin' as const, env, io: { ...io, open: async (p: string) => { opened.push(p); }, write: (p: string) => { opened.push(`w:${p}`); } } };
  const on = await enableInstallEverywhere(true, o);
  assert.equal(on.applied, true);
  assert.match(on.manual ?? '', /\.mobileconfig$/);
  assert.match(on.limits ?? '', /personal Mac/);
  assert.equal(opened.length, 2);
  assert.match((await disableInstallEverywhere(o)).removeHint ?? '', /System Settings/);
});
