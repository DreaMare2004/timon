/**
 * Module `web-app` — the Next.js app (UI, inbound channels, `/api/ui` proxy)
 * launched as a child process of the daemon, without Docker.
 *
 * Tier `std`, no host capability required: it's plain Node, exactly the
 * same `src/server.ts` that the `timon-app` container runs today.
 *
 * **`config.app.enabled` defaults to `false`** — a deliberate deviation from
 * plan §4.3.1, which pictured it as `true`. On the maintainer's machine, the app runs
 * in Compose and the orchestrator in systemd: a `true` default would spawn
 * a second Next on :3100 on the next daemon restart, with no human gesture
 * having asked for it. The project's rule is "absent config file = current
 * behavior"; the switch (stop the `app` compose service, set
 * `app.enabled: true`, rebuild app, restart daemon) is documented in
 * `docs/REBUILD.md` and remains a gesture for the user.
 */
import { join } from 'node:path';
import type { Context } from '@deepseek-ai/cordis';
// Declares `ctx.host`, for a program that reaches this file without the kernel (a package's types).
import type {} from '../../kernel/host-service.js';
import type { ModuleManifest } from '../../kernel/registry.js';
import { config } from '../../config/load.js';
import { APP_BUILD_MARKER, appDirOf, appIsBuilt } from '../../web-app/control.js';
import { superviseApp } from '../../web-app/launch.js';

export const manifest: ModuleManifest = {
  name: '@timon/web-app',
  tier: 'std',
  inject: ['host'],
};

export const name = manifest.name;
export const inject = manifest.inject;

export function apply(ctx: Context): void {
  const cfg = config();
  if (!cfg.app.enabled) {
    console.log('[web-app] disabled (app.enabled = false) — the app remains served by docker compose --profile docker');
    return;
  }

  const appDir = appDirOf(cfg);
  const built = join(appDir, '.next', APP_BUILD_MARKER);
  if (!appIsBuilt(appDir)) {
    // No throw: a missing UI shouldn't take the daemon down, which still
    // serves the CLI, the agents and the API. `.next/` without the
    // prerender manifest is an incomplete build — Next in production
    // crash-loops on it, so we must not supervise.
    console.error(`[web-app] app not built: cd app && npm run build (expected: ${built})`);
    return;
  }

  ctx.effect(() => superviseApp(ctx.host, cfg, appDir));
}
