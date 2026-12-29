/**
 * The recordings of the built-in browser: the user records a flow, reviews it, and a conversion
 * mission turns it into a skill.
 *
 * The recorder itself (preload and engine) stays in the desktop core, which has Electron's
 * privileges, and the sealed store stays with the browser: removing this package removes the
 * routes, the retention and the screens, never what was recorded.
 */
import { registerBrowserRecordingRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon }): void {
  useTimon(ctx.timon);
  const { events, http, upkeep } = ctx.timon;
  const { dropStepsOfLearnMission, purgeBrowserRecordings } = ctx.timon['browser-recordings'];
  // Mounted at the root: the routes carry their public prefix, the one the front proxy relays.
  registerBrowserRecordingRoutes(http.router());

  upkeep.rule({
    name: 'browser-recordings-retention',
    invariant: 'No unlearned browser recording outlives TIMON_BROWSER_RECORDING_RETENTION_DAYS, and no learned one keeps its raw steps once its conversion mission is over.',
    cadence: 'both',
    run: () => { purgeBrowserRecordings(upkeep.settingInt('TIMON_BROWSER_RECORDING_RETENTION_DAYS')); },
  });

  // The skill is what remains of a learned flow: the raw steps go when the conversion ends.
  events.on((event) => { if (event.kind === 'mission_complete') dropStepsOfLearnMission(event.missionId); });
}
