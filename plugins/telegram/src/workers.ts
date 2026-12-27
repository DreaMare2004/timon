/** The app still drains webhooks, pending replies and forwarded notifications. */
import { existsSync, readdirSync } from 'node:fs';
import type { Host } from '../../../orchestrator/src/host/index.js';
import type { NodeRuntime, TimonConfig } from '../../../orchestrator/src/system-api/workers.js';
import { timon } from './timon.js';

export const WORKERS = ['mission-watcher'] as const;

export function hasChannels(dir = timon.workers.channelsDir): boolean {
  return existsSync(dir) && readdirSync(dir).some(f => f.endsWith('.json'));
}

export function envOf(cfg: TimonConfig): NodeJS.ProcessEnv {
  return {
    ...process.env, NODE_ENV: 'production', TIMON_HOME: timon.workers.home, ...timon.workers.botSecretEnv(),
    ORCHESTRATOR_URL: `http://127.0.0.1:${cfg.daemon.listen.port}`, TIMON_PUBLIC_URL: cfg.app.publicUrl,
  };
}

export function superviseWorkers(host: Host, cfg: TimonConfig, appDir: string, node: NodeRuntime = timon.workers.nodeRuntime(cfg)): () => void {
  const { appEntryArgs, daemonMessage, MAX_RESTARTS, RESTART_WINDOW_MS, supervise } = timon.workers;
  const stops = WORKERS.map((worker) => {
    console.log(`[telegram] worker ${worker} served by the daemon (cwd ${appDir})`);
    return supervise(host, {
      label: `telegram/${worker}`,
      command: node.command,
      args: appEntryArgs(appDir, worker),
      spawn: { cwd: appDir, env: { ...envOf(cfg), ...node.env }, stdio: 'inherit' },
      alert: {
        title: `The Telegram worker ${worker} stopped starting`,
        body: (why) => `${MAX_RESTARTS} restarts without staying up ${RESTART_WINDOW_MS / 1000}s (${why}). Check the channel queue and daemon logs.`,
        message: (why) => daemonMessage('telegram_worker_stopped', { worker, restarts: MAX_RESTARTS, seconds: RESTART_WINDOW_MS / 1000, why }),
      },
    });
  });
  return () => { for (const stop of stops) stop(); };
}

/** Starts what this install is ready for. Returns the stop, or `null` when there is nothing to run. */
export function startWorkers(): (() => void) | null {
  const { appDirOf, appEntryArgs, appEntryRunnable, channelsDir, config } = timon.workers;
  const cfg = config();
  if (!hasChannels()) {
    // No throw: an unconfigured channel is a normal state, not a failure.
    console.log(`[telegram] no channel configured in ${channelsDir} — nothing to launch`);
    return null;
  }

  const appDir = appDirOf(cfg);
  const missing = WORKERS.find((worker) => !appEntryRunnable(appDir, worker));
  if (missing) {
    console.error(`[telegram] app dependencies missing: cd app && npm install (expected: ${appEntryArgs(appDir, missing)[0]})`);
    return null;
  }

  return superviseWorkers(timon.host.getHost(), cfg, appDir);
}
