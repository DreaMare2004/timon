/**
 * A module that became a package keeps every promise it made as a module: it
 * runs out of the box, an old config and a licence still decide for it, and it
 * can be removed, stay away over a restart, and come back (from the shipped
 * copy or from the marketplace) to the data it left.
 *
 * One entry per package in `PACKAGES`: a module is converted once it passes.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import type { ModuleSetting } from '../config/schema.js';
import type { PluginPublicKey } from './pubkey.js';

// The guard's package mounts here: it must not write the machine's systemd units.
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createHttpPlugin, routeClaimKey } = await import('../kernel/http-service.js');
const { CATALOG } = await import('../kernel/catalog.js');
const { formerModuleId, PACKAGED_MODULES, SOLD_PACKAGES } = await import('../kernel/legacy-ids.js');
const { setModuleEnabled } = await import('../kernel/module-config.js');
const { resolveBuiltins } = await import('./builtin.js');
const { timonVersion } = await import('../data-version.js');
const { PluginLoader, configuredPlugins, hasHostHalf } = await import('./loader.js');
const { daemonHost } = await import('./context.js');
const { hashPluginDirectory } = await import('./signature.js');
const { markBuiltinRemoved, presentBuiltins, removedBuiltins } = await import('./removed-builtins.js');
const { absentPackageAnswer, shippedRoutes } = await import('./absent-package.js');
const { restoreBuiltin, RestoreRefusal } = await import('./restore-builtin.js');
const { inventory } = await import('./install.js');
const { resolveId } = await import('./toggle.js');
const { licenseState, setLicenseState } = await import('../license/runtime.js');
const { dbApi } = await import('../db.js');
const { createNotification } = await import('../notifications.js');
const { addMemoryRule } = await import('../memory-rule-add.js');
const { createBrowserProfile, getBrowserProfile } = await import('../browser-profiles.js');
const { getBrowserAnnotation, saveBrowserAnnotations } = await import('../browser-annotations.js');
const { CHANNELS_DIR } = await import('../paths.js');
const { setConfig } = await import('../config/load.js');
const { TimonConfigSchema } = await import('../config/schema.js');
const { readMeta, writeMeta } = await import('../projects.js');
const { getBrowserRecording, saveBrowserRecording } = await import('../browser-recordings.js');
const { ensureOutcomeTable, getOutcome, putOutcome } = await import('../todo-outcomes.js');
const { getMachineById, machineToken, savePairedMachine } = await import('../machines/store.js');
const { getMcp, upsertMcp } = await import('../mcp.js');
const { getExtensionToken, grantExtensionToken } = await import('../chrome-extension/store.js');
const { getGoogleAccountRow, saveGoogleAccountRow } = await import('../google-accounts-store.js');
const { createRoutine } = await import('../routines.js');
const { getTriggerRow, insertTrigger } = await import('../triggers/store.js');
const { addVault, declaredVaults } = await import('../vault-root.js');
const { seedMainAgentCard } = await import('../onboarding-main-agent.js');
const { resolveMasterKey } = await import('../secrets/key.js');
const { createTestAccount } = await import('../../tests/helpers/accounts.js');

/** The daemon's own code mounts it for the triggers, for senders outside: anonymous, they are not told which plugin is off. */
const PUBLIC_HOOK = 'POST /api/triggers/hooks/:';

const HOST_CAPABILITIES = ['systemd', 'containers', 'gui', 'git', 'grepai', 'uvx', 'keyring'];

type Package = {
  module: string;
  /** A route of the package, with any parameter filled in and its method unless it is a GET; `null` for one that serves none, which its state speaks for. */
  route: string | null;
  /** Writes something of the user's, and returns how to read it back. */
  seed(): () => void;
  /** Shipped switched off: the user turns it on first, and a config that says nothing leaves it off. The value is what turned it on as a module. */
  offByDefault?: true | { ui: true };
};

/** The package only reads and acts: it leaves nothing of the user's behind. */
const nothingStored = () => () => {};

/** A document of a running mission: the package's own purge leaves it alone. */
function aDocument(): () => void {
  const missionId = randomUUID();
  dbApi.createMission(missionId, 'timon.coder', 'work');
  const id = randomUUID();
  dbApi.insertUiDocument({
    id, mission_id: missionId, owner_user_id: 'cycle-owner', origin_kind: 'agent', origin_id: 'cycle', title: 'Plan', html: '<p>plan</p>', bridge: 'timon',
    height: null, expects_reply: 0, ref_provider: null, ref: null, project: null, mission_title: 'Cycle', task_id: null,
  });
  return () => assert.equal(dbApi.getUiDocument(id)?.html, '<p>plan</p>', 'the document is still there');
}

/** A watcher stopped on purpose stays stopped: the choice is the project's, not the package's. */
const watcherIntent = () => {
  const slug = `grepai-${randomUUID()}`;
  writeMeta(slug, { grepai_watch: 'off' });
  return () => assert.equal(readMeta(slug).grepai_watch, 'off');
};
/** The channel's settings belong to the app. No app beside this config: the workers must not start from a test. */
const channelConfig = () => {
  setConfig(TimonConfigSchema.parse({ daemon: { installDir: join(mkdtempSync(join(tmpdir(), 'timon-no-app-')), 'orchestrator') } }));
  const file = join(CHANNELS_DIR, 'telegram.json');
  mkdirSync(CHANNELS_DIR, { recursive: true });
  writeFileSync(file, '{"type":"telegram"}');
  return () => assert.equal(readFileSync(file, 'utf8'), '{"type":"telegram"}');
};
/** A computer of the fleet, its device token sealed in the vault. */
const aPairedMachine = () => {
  resolveMasterKey({ keyring: null });
  const owner = createTestAccount(dbApi, { email: `cycle-${randomUUID()}@example.test`, name: 'Cycle', passwordHash: 'unused' });
  const { row } = savePairedMachine({
    ownerUserId: owner.id, name: 'NAS', url: `https://${randomUUID()}.example.test`, token: 'tdev_cycle', remoteDeviceId: 'dev-1',
    remoteUser: { email: 'a@example.test', name: 'A', is_superadmin: false },
  });
  return () => assert.equal(machineToken(getMachineById(row.id)!), 'tdev_cycle', 'the machine is still paired');
};
/** A workflow as it is drawn: its draft, before any version. */
const workflowRow = () => {
  const id = randomUUID();
  const now = Date.now();
  dbApi.insertWorkflow({
    id, slug: `cycle-${id.slice(0, 8)}`, name: 'Cycle', description: null, project: null, owner_user_id: null,
    draft: '{"schemaVersion":1,"nodes":[],"edges":[],"variables":[],"settings":{}}', published_version: null, enabled: 1, created_at: now, updated_at: now, agent_name: null,
  });
  return () => assert.equal(dbApi.getWorkflow(id)?.name, 'Cycle', 'the workflow is still there');
};
const aRule = () => {
  const { id } = addMemoryRule({ scope: 'global', kind: 'pitfall', text: `cycle ${randomUUID()}` }) as { id: number };
  return () => assert.equal(dbApi.getRule(id)?.id, id, 'the rule is still there');
};
/** The job titles of the chart, a layout row of the account. */
const orgChart = () => {
  dbApi.uiLayoutSet('', 'company.hierarchy', JSON.stringify({ version: 1, positions: { Nova: { title: 'CEO' } } }));
  return () => assert.match(dbApi.uiLayoutGetOwn('', 'company.hierarchy')?.value ?? '', /"CEO"/, 'the titles are still there');
};
/** The list of the cockpit's chat cards, a layout row the daemon also writes at the end of the onboarding. */
const agentChatCards = () => {
  seedMainAgentCard('Nova', '', null);
  return () => assert.match(dbApi.uiLayoutGetOwn('', 'agent-chat')?.value ?? '', /"agent":"Nova"/, 'the card is still listed');
};
/** An idea of the notebook and a finished task: nothing the dispatcher would start. */
const theBoard = () => {
  const idea = dbApi.insertProjectTodo({ text: 'An idea of the cycle' });
  const task = randomUUID();
  dbApi.createTask(task, 'A task of the cycle', 'cycle.coder', { type: 'chore' });
  dbApi.updateTaskStatus(task, 'DONE');
  return () => {
    assert.equal(dbApi.getProjectTodo(idea.id)?.text, 'An idea of the cycle', 'the idea is still there');
    assert.equal(dbApi.getTask(task)?.status, 'DONE', 'the task is still there');
  };
};
/** The projects belong to the foundation: uninstalling the card keeps them all, and their settings. */
const aProject = () => {
  const slug = `cycle-${randomUUID().slice(0, 8)}`;
  writeMeta(slug, { name: 'Cycle' });
  return () => assert.equal(readMeta(slug).name, 'Cycle', 'the project is still there');
};
/** A card, and the setting of the sounds: both wait for the package to come back. */
const aCard = () => {
  const card = createNotification({ type: 'report', title: `cycle ${randomUUID()}` });
  return () => assert.ok(card && dbApi.getNotification(card.id), 'the card is still there');
};

const PACKAGES: Package[] = [
  { module: '@timon/kanban', route: '/api/tasks', seed: theBoard },
  { module: '@timon/kanban-code', route: 'POST /api/tasks/cycle/worktree', seed: theBoard },
  {
    module: '@timon/browser-embedded',
    route: '/api/native-browser/capabilities',
    seed() {
      const owner = createTestAccount(dbApi, { email: `cycle-${randomUUID()}@example.test`, name: 'Cycle', passwordHash: 'unused' });
      const profile = createBrowserProfile({ name: 'Cycle', owner_user_id: owner.id });
      return () => assert.equal(getBrowserProfile(profile.id)?.name, 'Cycle', 'the profile, and the sign-ins it holds, are still there');
    },
  },
  {
    module: '@timon/browser-annotations',
    route: '/api/native-browser/annotations',
    seed() {
      resolveMasterKey({ keyring: null });
      const owner = createTestAccount(dbApi, { email: `cycle-${randomUUID()}@example.test`, name: 'Cycle', passwordHash: 'unused' });
      const profile = createBrowserProfile({ name: 'Cycle', owner_user_id: owner.id });
      const { annotations: [saved] } = saveBrowserAnnotations(profile, [{
        version: 1, capturedAt: new Date().toISOString(), tabId: 't1', url: 'http://localhost:5173/', title: 'Shop',
        point: { x: 1, y: 1 }, rect: { x: 0, y: 0, width: 80, height: 20 }, viewport: { width: 1280, height: 800 }, scroll: { x: 0, y: 0 },
        target: { selector: '#pay', xpath: '/html[1]/body[1]/button[1]', tag: 'button', role: 'button', name: 'Pay', text: 'Pay', inputType: '', id: 'pay', classes: [], locators: [] },
        outerHtml: '<button id="pay">Pay</button>', outerHtmlTruncated: false, source: { detected: false },
      }], { kind: 'user', id: owner.id });
      return () => assert.equal(getBrowserAnnotation(saved!.id)?.profileId, profile.id, 'the annotation is still there');
    },
  },
  {
    module: '@timon/browser-recording',
    route: '/api/native-browser/recordings/cycle',
    seed() {
      resolveMasterKey({ keyring: null });
      const owner = createTestAccount(dbApi, { email: `cycle-${randomUUID()}@example.test`, name: 'Cycle', passwordHash: 'unused' });
      const profile = createBrowserProfile({ name: 'Cycle', owner_user_id: owner.id });
      const saved = saveBrowserRecording(profile, {
        version: 1, startedAt: new Date().toISOString(), url: 'https://shop.example/', truncated: false, stoppedReason: 'user',
        steps: [{ t: 0, type: 'navigate', tabId: 't', url: 'https://shop.example/' }],
      }, { kind: 'user', id: owner.id });
      return () => assert.equal(getBrowserRecording(saved.id)?.profileId, profile.id, 'the recording is still there');
    },
  },
  {
    module: '@timon/docker-supervision',
    route: '/api/docker/cycle',
    seed: nothingStored,
  },
  { module: '@timon/grepai', route: '/api/grepai/cycle', seed: watcherIntent },
  { module: '@timon/video-factory', route: '/api/video-factory/progress', seed: nothingStored },
  { module: '@timon/terminal-native', route: '/api/terminal', seed: nothingStored },
  {
    module: '@timon/vault',
    route: '/api/vault/vaults',
    seed() {
      const path = mkdtempSync(join(tmpdir(), 'timon-packaged-vault-'));
      const added = addVault({ name: 'Cycle', path });
      assert.ok(added.ok);
      return () => assert.ok(declaredVaults().some((v) => v.id === (added.ok && added.vault.id)), 'the vault is still declared');
    },
  },
  { module: '@timon/orchestrator-self', route: '/api/orchestrator/self', seed: nothingStored },
  { module: '@timon/notifications', route: '/api/notifications', seed: aCard },
  { module: '@timon/projects', route: '/api/projects/activity', seed: aProject },
  { module: '@timon/agents-projects', route: null, seed: nothingStored },
  { module: '@timon/bots', route: null, seed: nothingStored },
  { module: '@timon/company', route: null, seed: orgChart, offByDefault: { ui: true } },
  { module: '@timon/agent-chat', route: null, seed: agentChatCards },
  { module: '@timon/files-widget', route: null, seed: nothingStored },
  { module: '@timon/skills-widget', route: null, seed: nothingStored },
  { module: '@timon/mcp-widget', route: null, seed: nothingStored },
  { module: '@timon/terminal-web', route: '/api/terminal/web', seed: nothingStored },
  { module: '@timon/ui-documents', route: '/api/ui-documents', seed: aDocument },
  { module: '@timon/computer-use', route: '/api/computer/hosts', seed: nothingStored },
  { module: '@timon/workflows', route: '/api/workflows', seed: workflowRow },
  { module: '@timon/gpt-live', route: null, seed: nothingStored },
  { module: '@timon/memory', route: '/api/memory/rules', seed: aRule },
  { module: '@timon/dreams', route: '/api/dreams/config', seed: nothingStored },
  { module: '@timon/tts', route: null, seed: nothingStored },
  { module: '@timon/resources-guard', route: null, seed: nothingStored },
  { module: '@timon/machines', route: '/api/machines', seed: aPairedMachine, offByDefault: true },
  { module: '@timon/telegram', route: null, seed: channelConfig, offByDefault: true },
  {
    module: '@timon/todo-outcomes',
    route: '/api/todo-outcomes/config',
    seed() {
      ensureOutcomeTable();
      const todo = dbApi.insertProjectTodo({ text: 'TIM-0900 · cycle' });
      putOutcome(todo.id, { resolution: 'planned', public_note: 'Next version.', duplicate_of: null });
      return () => assert.equal(getOutcome(todo.id).public_note, 'Next version.', 'the outcome is still there');
    },
  },
  {
    module: '@timon/web-push',
    route: '/api/push/config',
    seed() {
      const device = dbApi.upsertPushSubscription({ id: randomUUID(), endpoint: `https://push.example.test/${randomUUID()}`, p256dh: 'key', auth: 'auth', deviceLabel: 'Phone' });
      return () => assert.equal(dbApi.getPushSubscriptionByEndpoint(device.endpoint)?.device_label, 'Phone', 'the device is still subscribed');
    },
  },
  {
    module: '@timon/mcp-apps',
    route: '/api/mcp-apps',
    seed() {
      upsertMcp({ id: 'app-linear', name: 'app-linear', transport: { type: 'http', url: 'https://mcp.linear.app/mcp' }, appSlug: 'linear' });
      return () => assert.equal(getMcp('app-linear')?.app_slug, 'linear', 'the connected server is still there');
    },
  },
  {
    module: '@timon/triggers',
    route: '/api/triggers',
    seed() {
      const row = insertTrigger({
        name: 'Morning', slug: null, source: 'schedule', enabled: true, config: { cron: '0 9 * * *' }, filter: null,
        actions: [{ type: 'notify', title: 'Hello' }], secret: null, ownerUserId: null, createdBy: 'user', creatorAgent: null, actingAgent: null,
        grants: ['*'], nextRunAt: null,
      });
      return () => assert.equal(getTriggerRow(row.id)?.name, 'Morning');
    },
  },
  {
    module: '@timon/routines',
    route: '/api/routines',
    seed() {
      const row = createRoutine({ name: 'Weekly review', agent_name: 'helper', prompt: 'Look back.', cron_expr: '0 9 * * 1' });
      return () => assert.equal(dbApi.getRoutine(row.id)?.name, 'Weekly review');
    },
  },
  { module: '@timon/git', route: '/api/git-remote/cycle', seed: nothingStored },
  {
    module: '@timon/google-connector',
    route: '/api/google/accounts',
    seed() {
      // Sealed: an account is never stored without the vault.
      resolveMasterKey({ keyring: null });
      assert.equal(saveGoogleAccountRow('0123456789abcdef/1', '{"sub":"1"}'), true);
      return () => assert.equal(getGoogleAccountRow('0123456789abcdef/1'), '{"sub":"1"}', 'the account is still there');
    },
  },
  {
    module: '@timon/chrome-extension',
    route: '/api/chrome-extension/hello',
    seed() {
      const owner = createTestAccount(dbApi, { email: `cycle-${randomUUID()}@example.test`, name: 'Cycle', passwordHash: 'unused' });
      const { row } = grantExtensionToken(owner.id, 'a'.repeat(32), 'Chrome');
      return () => assert.equal(getExtensionToken(row.id)?.revoked_at, null, 'the Chrome paired with it still is');
    },
  },
  {
    module: '@timon/telemetry',
    route: '/api/telemetry/preference',
    seed() {
      dbApi.setSetting('TIMON_TELEMETRY', '0');
      return () => assert.equal(dbApi.getAllSettings().TIMON_TELEMETRY, '0', 'the refusal to share is still there');
    },
  },
];

const allShipped = resolveBuiltins({ release: null });

const manifestOf = (builtin: { dir: string }) => (JSON.parse(readFileSync(join(builtin.dir, 'package.json'), 'utf8')) as { timon: { id: string; requires?: Record<string, string> } }).timon;
/** The shipped packages this one requires, by plugin id, whether it names them so or as the module they were. */
const requiredPackages = (builtin: { dir: string }) => Object.keys(manifestOf(builtin).requires ?? {})
  .map((name) => PACKAGED_MODULES[name] ?? name).filter((id) => allShipped.some((b) => manifestOf(b).id === id));

/** An install on disk: its config and its plugins folder survive each `boot`. */
function home(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'timon-packaged-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'plugins');
  mkdirSync(root);
  const config = join(dir, 'timon.config.json');
  const write = (value: Record<string, unknown>) => writeFileSync(config, JSON.stringify(value));
  write({});
  return { root, config, write };
}

/** One life of the daemon over that install. */
async function boot(t: TestContext, install: ReturnType<typeof home>, shipped: typeof allShipped, keys: PluginPublicKey[] = []) {
  const app = express();
  const ctx = new Context();
  let loader: InstanceType<typeof PluginLoader> | null = null;
  await ctx.plugin(createHttpPlugin(app, {
    unserved: absentPackageAnswer({ records: () => loader?.list() ?? null, builtins: () => shipped, config: install.config }),
  }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const plugins = loader = new PluginLoader(ctx, {
    dir: install.root, host: daemonHost(ctx), publicKeys: keys, allowUnsigned: () => false,
    // A machine with everything: what a package asks of it is `dependencies.test.ts`'s business.
    hostCapabilities: () => HOST_CAPABILITIES,
    builtins: () => presentBuiltins({ config: install.config, builtins: shipped }),
    plugins: () => configuredPlugins(install.config) as Record<string, ModuleSetting>,
    modules: () => new Map(CATALOG.map((m) => [m.id, timonVersion()])),
  });
  let running = true;
  const stop = async () => {
    if (!running) return;
    running = false;
    await plugins.dispose(); server.close(); await ctx.fiber.dispose();
  };
  t.after(stop);
  const daemon = {
    stop,
    record: async (id: string) => (await plugins.update()).find((r) => r.id === id),
    /** The method and path of every route the package holds right now. */
    claims: (id: string): string[] => {
      const { claims } = ctx.http as unknown as { claims: Map<string, string> };
      return [...claims].filter(([, owner]) => owner === `plugin:${id}`).map(([key]) => key).sort();
    },
    /** What a caller reads on a route: the answer of the package, or the sentence that says how to bring it back. */
    ask: async (line: string) => {
      const [path, method] = line.split(' ').reverse();
      const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, { method: method ?? 'GET' });
      const json = (res.headers.get('content-type') ?? '').includes('json') ? await res.json() as { error?: string; code?: string } : null;
      return { status: res.status, json };
    },
    /** A 404 of an unmounted route names the plugin: a mounted one answers for itself, "no such task" included. */
    mounted: async (route: string | null, id: string) => {
      const record = (await plugins.update()).find((r) => r.id === id);
      const served = async (line: string) => {
        const { status, json } = await daemon.ask(line);
        return status !== 404 || (json !== null && json.code !== 'module_unavailable');
      };
      const up = route === null ? record?.state === 'active' : await served(route);
      // The browser half, where there is one, is offered to the interface exactly while the package runs.
      assert.equal(plugins.bundles.get(id) !== null, up && record?.client === true, `${id}: its browser half`);
      return up;
    },
  };
  return daemon;
}

/** The package as the marketplace installs it, signed by a key of Timon. */
function installSigned(root: string, builtin: { pkg: string; dir: string }): PluginPublicKey[] {
  const dir = join(root, 'node_modules', ...builtin.pkg.split('/'));
  mkdirSync(dirname(dir), { recursive: true });
  const { files } = JSON.parse(readFileSync(join(builtin.dir, 'package.json'), 'utf8')) as { files: string[] };
  for (const file of ['package.json', ...files]) cpSync(join(builtin.dir, file), join(dir, file), { recursive: true });
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const hash = hashPluginDirectory(dir);
  writeFileSync(join(dir, 'SIGNATURE'), JSON.stringify({ alg: 'ed25519', keyId: 'timon-system', hash, sig: sign(null, Buffer.from(hash, 'hex'), privateKey).toString('base64') }));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ private: true, dependencies: { [builtin.pkg]: '0.1.0' } }));
  return [{ keyId: 'timon-system', publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(), system: true }];
}

test('every packaged module is shipped, out of the catalog, and passes the cycle below', () => {
  assert.deepEqual(PACKAGES.map((p) => p.module).sort(), Object.keys(PACKAGED_MODULES).sort());
  for (const module of Object.keys(PACKAGED_MODULES)) assert.ok(!CATALOG.some((m) => m.id === module), module);
});

for (const { module, route, seed, offByDefault } of PACKAGES) {
  const id = PACKAGED_MODULES[module]!;
  const on = offByDefault ? { plugins: { [id]: true } } : {};
  const builtin = allShipped.find((b) => manifestOf(b).id === id)!;
  // Alone, but for the packages it requires: the others register process-wide things a second boot would trip on.
  const needs = requiredPackages(builtin);
  const shipped = [builtin, ...allShipped.filter((b) => needs.includes(manifestOf(b).id))];

  test(`${id}: removed, absent after a restart, back from the shipped copy with its data`, async (t) => {
    const install = home(t);
    install.write(on);
    const stillThere = seed();

    const first = await boot(t, install, shipped);
    const running = await first.record(id);
    assert.equal(running?.state, 'active', running?.error ?? '');
    assert.equal(await first.mounted(route, id), true);
    // What a request reads once the package is gone comes from its shipped code: all of its routes must be found there.
    assert.deepEqual(shippedRoutes(builtin.dir).map((r) => routeClaimKey(r.method, '/', r.path)).sort(), first.claims(id).filter((key) => key !== PUBLIC_HOOK));
    const manifest = JSON.parse(readFileSync(join(builtin.dir, 'package.json'), 'utf8')) as Record<string, unknown>;
    assert.ok(route === null || hasHostHalf(builtin.dir, manifest, running!.manifest!), 'a route takes a daemon half');

    markBuiltinRemoved(id, install.config);
    assert.equal(await first.record(id), undefined, 'gone without a restart');
    assert.equal(await first.mounted(route, id), false);
    if (route !== null) {
      const { status, json } = await first.ask(route);
      assert.deepEqual([status, json?.code], [404, 'module_unavailable']);
      assert.match(json?.error ?? '', new RegExp(`^The .+ plugin is not installed\\. Put it back with \`timon plugin restore ${id}\`\\.$`));
    }
    await first.stop();

    const second = await boot(t, install, shipped);
    assert.equal(await second.record(id), undefined, 'absent, not disabled');
    assert.equal(await second.mounted(route, id), false);
    assert.ok(!inventory(install.root, install.config, presentBuiltins({ config: install.config, builtins: shipped })).some((p) => p.id === id));
    assert.deepEqual(removedBuiltins({ config: install.config, builtins: shipped }).map((r) => r.id), [id], 'offered for reinstallation');
    stillThere();

    restoreBuiltin(id, { root: install.root, config: install.config, builtins: shipped });
    assert.equal((await second.record(id))?.state, 'active');
    assert.equal(await second.mounted(route, id), true);
    stillThere();
    await second.stop();
  });

  test(`${id}: removed, then installed from the marketplace, signed by Timon`, async (t) => {
    const install = home(t);
    install.write(on);
    const stillThere = seed();
    markBuiltinRemoved(id, install.config);
    const keys = installSigned(install.root, builtin);

    const daemon = await boot(t, install, shipped, keys);
    const record = await daemon.record(id);
    assert.equal(record?.state, 'active', record?.error ?? '');
    assert.notEqual(record?.builtin, true, 'the installed copy, not the shipped one');
    assert.equal(await daemon.mounted(route, id), true);
    stillThere();
    if (SOLD_PACKAGES.includes(module)) {
      const paid = licenseState();
      t.after(() => setLicenseState(paid));
      setLicenseState({ ...paid, modules: ['@timon/missions'] });
      assert.equal((await daemon.record(id))?.reason, 'skipped:unlicensed', 'its signature is not a licence');
      setLicenseState(paid);
      assert.equal((await daemon.record(id))?.state, 'active');
    }
    assert.throws(() => restoreBuiltin(id, { root: install.root, config: install.config, builtins: shipped }), RestoreRefusal);
    await daemon.stop();
  });

  test(`${id}: what the config and the licence said of the module still holds`, async (t) => {
    const install = home(t);
    const daemon = await boot(t, install, shipped);
    const state = async (config: Record<string, unknown>) => { install.write(config); return (await daemon.record(id))?.state; };

    if (offByDefault) {
      assert.equal(await state({}), 'disabled');
      assert.equal(await state({ modules: { [module]: {} } }), 'disabled');
      assert.equal(await state({ modules: { [module]: offByDefault } }), 'active', 'an old config that turned it on');
      assert.equal(await state({ modules: { [module]: { ...(offByDefault === true ? {} : offByDefault), enabled: true } } }), 'active');
    }
    assert.equal(await state({ modules: { [module]: false } }), 'disabled');
    if (route !== null) assert.match((await daemon.ask(route)).json?.error ?? '', new RegExp(`^The .+ plugin is turned off\\. Turn it on with \`timon plugin enable ${id}\`\\.$`));
    assert.equal(inventory(install.root, install.config, shipped).find((p) => p.id === id)?.enabled, false, 'and offline too');
    assert.equal(await state({ modules: { [module]: { enabled: false } } }), 'disabled');
    assert.equal(await state({ modules: { [module]: false }, plugins: { [id]: true } }), 'active', 'the plugin setting wins');
    assert.equal(resolveId(module), id, 'the old id still names it');
    assert.throws(() => setModuleEnabled(module, false, install.config), new RegExp(`timon plugin disable ${id}$`));

    const paid = licenseState();
    t.after(() => setLicenseState(paid));
    const fixed = { ...paid, expiresAt: new Date(Date.now() + 86_400_000).toISOString(), capabilities: { version: 1, plugins: 'fixed', accounts: 'single-superadmin' } } as typeof paid;
    setLicenseState({ ...fixed, modules: ['@timon/missions'] });
    install.write(on);
    assert.equal((await daemon.record(id))?.reason, 'skipped:unlicensed');
    setLicenseState({ ...fixed, modules: [module, ...needs.flatMap((need) => formerModuleId(need) ?? [])] });
    const included = await daemon.record(id);
    assert.equal(included?.state, 'active', included?.error ?? '');

    // A licence without a fixed composition only says no to what is sold.
    setLicenseState({ ...paid, modules: ['@timon/missions'] });
    assert.equal((await daemon.record(id))?.reason, SOLD_PACKAGES.includes(module) ? 'skipped:unlicensed' : null);
    setLicenseState({ ...paid, modules: [module] });
    assert.equal((await daemon.record(id))?.state, 'active');
  });
}

test('the preset of an edition decides for a packaged module, and the user wins over it', async (t) => {
  const install = home(t);
  install.write({ edition: 'lite' });
  assert.equal(configuredPlugins(install.config)['browser-annotations'], false);
  install.write({ edition: 'lite', modules: { '@timon/browser-annotations': true } });
  assert.equal(configuredPlugins(install.config)['browser-annotations'], undefined);
});

test('the org chart ships switched off, and the option that showed it as a module turns it on', async (t) => {
  const install = home(t);
  const daemon = await boot(t, install, allShipped.filter((b) => b.pkg === '@timon-ai/plugin-company'));
  const state = async (module: unknown) => { install.write({ modules: { '@timon/company': module } }); return (await daemon.record('company'))?.state; };
  assert.equal((await daemon.record('company'))?.state, 'disabled');
  assert.equal(await state(true), 'disabled', 'the module ran, and showed nothing');
  assert.equal(await state({ enabled: true }), 'disabled');
  assert.equal(await state({ ui: true }), 'active');
  assert.equal(await state({ ui: true, enabled: false }), 'disabled');
});

test('GPT-Live runs with the call package, off without it, and comes back with it', async (t) => {
  const install = home(t);
  const daemon = await boot(t, install, allShipped.filter((b) => ['call', 'gpt-live'].includes(manifestOf(b).id)));
  const states = async () => [(await daemon.record('call'))?.state, (await daemon.record('gpt-live'))?.state];
  assert.deepEqual(await states(), ['active', 'active']);
  const claims = daemon.claims('call');
  assert.ok(claims.length > 0);
  assert.deepEqual(shippedRoutes(allShipped.find((b) => manifestOf(b).id === 'call')!.dir).map((r) => routeClaimKey(r.method, '/', r.path)).sort(), claims);
  install.write({ plugins: { call: false } });
  const [call, voice] = await states();
  assert.equal(call, 'disabled');
  assert.notEqual(voice, 'active');
  assert.match((await daemon.record('gpt-live'))?.error ?? (await daemon.record('gpt-live'))?.reason ?? '', /call/);
  install.write({});
  assert.deepEqual(await states(), ['active', 'active']);
});
