/**
 * The annotations of the built-in browser: the user points at an element of the page, says what is
 * wrong with it, and an agent reads the batch and resolves it.
 *
 * The sensor (preload and engine) stays in the desktop core, which has Electron's privileges, and
 * the sealed store stays with the browser: removing this package removes the gesture, the routes
 * and the retention, never what was annotated.
 */
import { registerBrowserAnnotationRoutes } from './routes.js';
import { relayAnnotationStatus } from './post.js';
import type { Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  const { timon } = ctx;
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  registerBrowserAnnotationRoutes(timon, timon.http.router());

  timon.upkeep.rule({
    name: 'browser-annotations-retention',
    invariant: 'No open browser annotation outlives TIMON_BROWSER_ANNOTATION_RETENTION_DAYS, and no resolved or dismissed one outlives TIMON_BROWSER_ANNOTATION_RESOLVED_RETENTION_DAYS after its resolution.',
    cadence: 'both',
    run: () => {
      const { settingInt } = timon.upkeep;
      timon['browser-annotations'].purgeBrowserAnnotations(settingInt('TIMON_BROWSER_ANNOTATION_RETENTION_DAYS'), settingInt('TIMON_BROWSER_ANNOTATION_RESOLVED_RETENTION_DAYS'));
    },
  });

  // An annotation resolved or dismissed moves its card in the thread of the mission it was sent to.
  timon.events.on((event) => relayAnnotationStatus(timon, event));
}
