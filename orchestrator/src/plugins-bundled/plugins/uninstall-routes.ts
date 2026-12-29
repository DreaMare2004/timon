/**
 * Uninstall a plugin from the app, over `removePlugin` (`plugins/install.ts`):
 *
 *   POST /api/plugins/-/uninstall/preview   { id } → what would be removed
 *   POST /api/plugins/-/uninstall           { id, confirm: true, children } → removed
 *   POST /api/plugins/-/reinstall           { id } → a removed plugin of Timon is back, from its shipped copy
 *
 * The id travels in the body: a refused package is listed under its npm name,
 * `@scope/name`, which is not a path segment. `children` is the list the
 * preview showed; a bundle that would now take another one is refused.
 *
 * Same gate as the install routes: a superadmin SIGNED IN TO THE APP, neither
 * the daemon token nor a mission token. A terminal has `timon plugin remove`.
 */
import type { Request, Response, Router } from 'express';
import { z } from 'zod';
import { apiError } from '../../api-error.js';
import { assertCompositionMutable, LicenseCapabilityError, mutationLicenseState } from '../../license/index.js';
import { removePlugin, type InstallOptions, type RemoveResult } from '../../plugins/install.js';
import { loaderFromApp } from '../../plugins/runtime.js';
import { removedBuiltins, type RemovedBuiltin } from '../../plugins/removed-builtins.js';
import { restoreBuiltin, RestoreRefusal } from '../../plugins/restore-builtin.js';
import { planUninstall, UninstallRefusal, type UninstallPlan, type UninstallPlanOptions } from '../../plugins/uninstall-plan.js';
import { auditRequest } from '../../users/audit-actor.js';
import { isPersonAuth } from '../../users/identity.js';
import { requireAppSuperadmin } from './install-routes.js';

export const UNINSTALL_PATH = '/api/plugins/-/uninstall';
export const REINSTALL_PATH = '/api/plugins/-/reinstall';

const KEY = 'timon.pluginUninstallOptions';

type AppStore = { get(key: string): unknown; set(key: string, value: unknown): unknown };
type UninstallOptions = UninstallPlanOptions & Pick<InstallOptions, 'npm'>;

/** Tests attach a temporary plugins root and a fake npm; the daemon uses the defaults. */
export function attachPluginUninstallOptions(app: AppStore, options: UninstallOptions): void {
  app.set(KEY, options);
}

const optionsOf = (app: AppStore): UninstallOptions => (app.get(KEY) as UninstallOptions | undefined) ?? {};

const id = z.string().min(1).max(214);
const previewSchema = z.object({ id }).strict();
const uninstallSchema = z.object({ id, confirm: z.literal(true), children: z.array(z.string().min(1).max(214)).max(100) }).strict();

const GATE = {
  reason: 'only a superadmin signed in to the app may uninstall a plugin',
  hint: 'from a terminal, use `timon plugin remove <id>`',
};

const REINSTALL_GATE = {
  reason: 'only a superadmin signed in to the app may reinstall a plugin',
  hint: 'from a terminal, use `timon plugin restore <id>`',
};

/** `<id>: <reason>` entries of a `RemoveResult`: the reason can name paths of this machine, so it stays in the log. */
function failedIds(entries: readonly string[]): string[] {
  for (const entry of entries) console.warn(`[plugins] uninstall: not withdrawn — ${entry}`);
  return entries.map((entry) => entry.split(': ')[0]!);
}

function outcomeOf(plan: UninstallPlan, removed: RemoveResult) {
  return {
    ok: true,
    id: plan.id,
    pkg: removed.pkg,
    children: removed.children,
    /** `removePlugin` leaves the data folder, the settings and the stored entries: a reinstall finds them. */
    dataKept: true,
    revoked: {
      webhooks: removed.webhooks,
      httpHosts: removed.httpHosts,
      secretGrants: removed.secretGrants,
      spawnApprovals: removed.spawnApprovals,
      kanbanProjects: removed.kanbanProjects,
      connections: removed.connections,
      mcpServers: removed.mcpServers,
      accountLinks: removed.accountLinks,
      googleGrants: removed.googleGrants,
      autoUpdates: removed.autoUpdates,
    },
    /** Ids whose connections or account links could not be reached: they may still stand. */
    failed: {
      connections: failedIds(removed.connectionsFailed),
      accountLinks: failedIds(removed.accountLinksFailed),
    },
    kept: { agents: removed.agents, pipelines: removed.automations.pipelines },
    switchedOff: { routines: removed.automations.routines, triggers: removed.automations.triggers },
  };
}

function sendError(res: Response, err: unknown): void {
  if (err instanceof UninstallRefusal) {
    const message = err.message;
    if (err.code === 'unknown') return void res.status(404).json(apiError('plugin_unknown', message));
    if (err.code === 'module') return void res.status(409).json(apiError('plugin_uninstall_module', message));
    return void res.status(409).json(apiError('plugin_uninstall_required', message, { plugins: err.requiredBy.join(', ') }));
  }
  if (err instanceof LicenseCapabilityError) return void res.status(403).json(apiError('plugin_composition_fixed', err.message));
  // npm's stderr names folders of this machine: logged, never sent back.
  const message = (err as Error).message ?? String(err);
  console.warn(`[plugins] uninstall: ${message}`);
  if ((err as { code?: string }).code === 'ENOENT' || /\bnpm\b.*(not found|ENOENT)/i.test(message)) {
    return void res.status(503).json(apiError('plugin_uninstall_npm_missing', 'npm is not available on this machine — install Node.js, then try again'));
  }
  res.status(500).json(apiError('plugin_uninstall_failed', 'the plugin could not be uninstalled — the daemon log has the details'));
}

export function registerUninstallRoutes(router: Router): void {
  // One removal at a time: two npm runs on the same tree corrupt it.
  let queue: Promise<unknown> = Promise.resolve();

  /** The plan of a request, or `null` once the refusal is sent. */
  const planned = (req: Request, res: Response, pluginId: string): UninstallPlan | null => {
    try {
      assertCompositionMutable(mutationLicenseState());
      return planUninstall(pluginId, optionsOf(req.app));
    } catch (err) {
      sendError(res, err);
      return null;
    }
  };

  router.post(`${UNINSTALL_PATH}/preview`, (req, res) => { // portability: a URL path
    if (!requireAppSuperadmin(req, res, GATE)) return;
    const body = previewSchema.safeParse(req.body ?? {});
    if (!body.success) return void res.status(400).json(apiError('invalid_body', 'expected `{ id }`'));
    const plan = planned(req, res, body.data.id);
    if (!plan) return;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ...plan, dataKept: true });
  });

  router.post(UNINSTALL_PATH, async (req, res) => {
    if (!requireAppSuperadmin(req, res, GATE)) return;
    const body = uninstallSchema.safeParse(req.body ?? {});
    if (!body.success) return void res.status(400).json(apiError('invalid_body', 'expected `{ id, confirm: true, children: string[] }`'));
    const run = queue.then(async () => {
      const plan = planned(req, res, body.data.id);
      if (!plan) return;
      const listed = plan.children.map((c) => c.id).sort();
      if (listed.join('\n') !== [...body.data.children].sort().join('\n')) {
        return void res.status(409).json(apiError('plugin_uninstall_changed', 'what this uninstall removes has changed — read the list again'));
      }
      const { root, ...options } = optionsOf(req.app);
      try {
        const removed = await removePlugin(plan.pkg, root, { ...options, shipped: plan.shipped === true });
        auditRequest(req, 'plugins.uninstall', plan.id);
        await recompose(req);
        res.setHeader('Cache-Control', 'no-store');
        res.json(outcomeOf(plan, removed));
      } catch (err) {
        // A bundle may have lost a child before npm failed: the screen must show what is left.
        await recompose(req);
        sendError(res, err);
      }
    });
    queue = run.catch(() => {});
    await run;
  });

  // Allowed under a fixed composition, as switching it on is: it only puts back what the release ships.
  router.post(REINSTALL_PATH, async (req, res) => {
    if (!requireAppSuperadmin(req, res, REINSTALL_GATE)) return;
    const body = previewSchema.safeParse(req.body ?? {});
    if (!body.success) return void res.status(400).json(apiError('invalid_body', 'expected `{ id }`'));
    const run = queue.then(async () => {
      try {
        const restored = restoreBuiltin(body.data.id, optionsOf(req.app));
        auditRequest(req, 'plugins.reinstall', restored);
        await recompose(req);
        res.setHeader('Cache-Control', 'no-store');
        res.json({ ok: true, id: restored });
      } catch (err) {
        if (!(err instanceof RestoreRefusal)) return sendError(res, err);
        if (err.code === 'unknown') return void res.status(404).json(apiError('plugin_unknown', err.message));
        res.status(409).json(apiError('plugin_reinstall_copy', err.message));
      }
    });
    queue = run.catch(() => {});
    await run;
  });
}

/** What `GET /api/plugins` offers to put back, to the only person who may. */
export function reinstallable(req: Request): RemovedBuiltin[] {
  return req.auth && isPersonAuth(req.auth) && req.auth.isSuperadmin ? removedBuiltins(optionsOf(req.app)) : [];
}

/**
 * The config watcher would get there on its own; awaited so that the list read
 * right after no longer holds the plugin. The pass stops its missions and holds
 * its work as a disable does, and publishes `plugins_changed`.
 */
async function recompose(req: Request): Promise<void> {
  try {
    await loaderFromApp(req.app)?.update();
  } catch (err) {
    console.warn(`[plugins] uninstall: live recomposition failed — ${(err as Error).message}`);
  }
}
