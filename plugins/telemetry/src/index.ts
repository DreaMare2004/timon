/**
 * Anonymous usage statistics of the installed app, as a removable package
 * (`docs/TELEMETRY.md`): a closed list of events sent to our self-hosted
 * OpenPanel, under a random installation id.
 *
 * On by default, and each of these stops it: the person's own setting ("Share
 * anonymous usage statistics"), `telemetry.enabled` in `timon.config.json`,
 * `TIMON_TELEMETRY=0`, switching the package off, removing it. The test runner
 * sends nothing.
 */
import { resolvePreference } from './preference.js';
import { registerRoutes } from './routes.js';
import { clearTelemetryRuntime, setTelemetryRuntime, startTelemetry, telemetry } from './runtime.js';
import { timon, useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon; effect(run: () => () => void): unknown }): void {
  useTimon(ctx.timon);
  registerRoutes(timon.http.router(), () => (telemetry().active ? telemetry().preference() : resolvePreference()));

  ctx.effect(() => {
    const runtime = startTelemetry();
    setTelemetryRuntime(runtime);
    return () => {
      clearTelemetryRuntime(runtime);
      // A stopping daemon sends its last events; a package turned off or removed sends nothing more.
      void runtime.dispose(timon.telemetry.daemonStopping());
    };
  });
}
