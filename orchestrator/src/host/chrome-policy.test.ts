import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  adminCommands, applyPolicy, forceInstallLimits, forceInstallSource, forcelistEntry, freeSlot, macConfigurationProfile, policyPlan, slotOfEntry, slotsOf,
  type PolicyIo, type ForceInstallSource,
} from './chrome-policy.js';

const ID = 'ilpelimkemhnfbmplblingkmhjencclf';
const hosted: ForceInstallSource = { kind: 'self-hosted', id: ID, updateUrl: 'https://mirror.example.test/timon/update.xml' };
const entry = forcelistEntry(hosted);
const ctx = (platform: NodeJS.Platform) => ({ platform, home: '/home/x', dataDir: '/home/x/.timon' });

test('the source: none without a Web Store id or a valid update address', () => {
  assert.equal(forceInstallSource({}), null);
  assert.equal(forceInstallSource({ TIMON_CHROME_EXTENSION_UPDATE_URL: 'ftp://x' }), null);
  assert.equal(forceInstallSource({ TIMON_CHROME_EXTENSION_UPDATE_URL: 'https://a.test/u"; rm' }), null);
  assert.deepEqual(forceInstallSource({ TIMON_CHROME_EXTENSION_UPDATE_URL: 'https://mirror.example.test/timon/update.xml' }), hosted);
  assert.equal(entry, `${ID};https://mirror.example.test/timon/update.xml`);
});

test('the limits are told per system', () => {
  assert.match(forceInstallLimits('darwin', hosted), /managed by an MDM/);
  assert.match(forceInstallLimits('win32', hosted), /domain-joined PC, Windows Pro/);
  assert.match(forceInstallLimits('linux', hosted), /administrator rights/);
  assert.match(forceInstallLimits('darwin', { ...hosted, kind: 'web-store' }), /Chrome Web Store: Chrome installs it/);
});

test('Windows: HKCU values per browser, no administrator, removed by content', () => {
  const plan = policyPlan(entry, ctx('win32'));
  assert.equal(plan.admin, false);
  const first = plan.install[0]!;
  assert.deepEqual(first.kind === 'exec' && first.args.slice(0, 2), ['add', 'HKCU\\Software\\Policies\\Google\\Chrome\\ExtensionInstallForcelist']);
  assert.ok(plan.install.some((s) => s.kind === 'exec' && s.args[1]!.includes('Microsoft\\Edge')));
  assert.equal(freeSlot(['1', '2', 'x']), '3');
  const out = `HKEY_CURRENT_USER\\Software\\Policies\\Google\\Chrome\\ExtensionInstallForcelist\n    1    REG_SZ    other;https://o.test\n    2    REG_SZ    ${entry}\n`;
  assert.equal(slotOfEntry(out, entry), '2');
  assert.deepEqual(slotsOf(out), ['1', '2']);
});

test('macOS: a configuration profile with one payload per browser, opened for the person to install', () => {
  const plan = policyPlan(entry, ctx('darwin'));
  assert.deepEqual(plan.install.map((s) => s.kind), ['write', 'open']);
  const xml = macConfigurationProfile(entry);
  for (const domain of ['com.google.Chrome', 'com.microsoft.Edge', 'com.brave.Browser', 'org.chromium.Chromium']) assert.match(xml, new RegExp(`<string>${domain}</string>`));
  assert.match(xml, /ExtensionInstallForcelist/);
  assert.equal(xml, macConfigurationProfile(entry), 'stable UUIDs: installing again replaces');
});

test('Linux: root-owned policy files, handed back as sudo commands, never run by the daemon', async () => {
  const plan = policyPlan(entry, ctx('linux'));
  assert.equal(plan.admin, true);
  const cmds = adminCommands(plan.install);
  assert.equal(cmds.length, 4);
  assert.match(cmds[0]!, /^sudo mkdir -p '\/etc\/opt\/chrome\/policies\/managed' && printf/);
  assert.deepEqual(adminCommands(plan.remove)[0], "sudo rm -f '/etc/opt/chrome/policies/managed/timon-extension.json'");
  const writes: string[] = [];
  const io: PolicyIo = { exec: async () => ({ code: 0, stdout: '' }), write: (p) => { writes.push(p); }, remove: () => {}, open: async () => {} };
  const result = await applyPolicy(plan, 'install', entry, ctx('linux'), io);
  assert.deepEqual(writes, []);
  assert.equal(result.applied, false);
  assert.equal(result.commands.length, 4);
});

test('Windows apply: first free slot, idempotent, and removal deletes only its own value', async () => {
  const calls: string[][] = [];
  let listing = 'x\n    1    REG_SZ    other;u\n';
  const io: PolicyIo = { exec: async (_f, args) => { calls.push(args); return { code: 0, stdout: args[0] === 'query' ? listing : '' }; }, write: () => {}, remove: () => {}, open: async () => {} };
  const plan = policyPlan(entry, ctx('win32'), ['chrome']);
  await applyPolicy(plan, 'install', entry, ctx('win32'), io);
  assert.deepEqual(calls.find((c) => c[0] === 'add')!.slice(2, 4), ['/v', '2']);
  listing = `    1    REG_SZ    other;u\n    2    REG_SZ    ${entry}\n`;
  calls.length = 0;
  await applyPolicy(plan, 'install', entry, ctx('win32'), io);
  assert.equal(calls.filter((c) => c[0] === 'add').length, 0, 'already there');
  await applyPolicy(plan, 'remove', entry, ctx('win32'), io);
  assert.deepEqual(calls.find((c) => c[0] === 'delete')!.slice(2, 4), ['/v', '2']);
});
