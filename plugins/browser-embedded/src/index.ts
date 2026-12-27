/**
 * The built-in browser: the Chromium of the desktop app, or of a server's browser host, shared
 * with every client through the daemon, and handed to the missions as the `timon-browser` tools.
 *
 * The profiles, the sealed passwords and the bridge to the desktop stay in the daemon: removing
 * this package takes the browser off the screens and away from the agents, never the sign-ins.
 */
import { registerNativeBrowserRoutes, watchMissionBrowserLanes } from './native-routes.js';
import { timon, useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy, the CLI and the agents.
  const routes = registerNativeBrowserRoutes(timon.http.router(), { pilot: { executor: timon.browser.navigationExecutor } });
  watchMissionBrowserLanes(routes);

  if (!timon.host.getHost().capabilities().includes('containers')) return;

  // The former engine ran one container per project: an install that used it may still hold them.
  timon.upkeep.rule({
    name: 'legacy-browser-containers',
    invariant: 'No container of the removed container browser engine is left on the host.',
    cadence: 'boot',
    run: () => {
      timon.browser.removeLegacyBrowserContainers();
      const network = timon.browser.leftoverLegacyNetwork();
      if (network) {
        console.log(`[browser] the old browser engine left the unused Docker network "${network}"; remove it with "docker network rm ${network}" unless your own Traefik stack uses it`);
      }
    },
  });
}
