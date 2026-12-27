/**
 * The ceilings of the missions' memory and CPU, applied by day and by night,
 * and the watch that says when one of them killed a process. Needs `systemd`.
 *
 * What ends the scopes a daemon left behind is not here but in the daemon's
 * boot and stop: a package mounts too late to sweep without risking a mission
 * that has just started, and removing it must not leave agents running with no
 * daemon to read them.
 */
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon; effect(setup: () => () => void): void }): void {
  useTimon(ctx.timon);
  const { missions, notifications, resources } = ctx.timon;
  // Resource alerts go through the notification center (hence Web Push): a
  // silent OOM is a task failing with no readable reason.
  ctx.effect(() => resources.onAlert(({ title, body, urgent, message }) => {
    notifications.create({ type: 'alert', urgent, title, body, message });
  }));
  // The agent must learn WHY its process died, or it reruns it identically.
  ctx.effect(() => resources.onMissionKill((missionPrefix, text) => {
    void missions.notifyResourceKill(missionPrefix, text);
  }));
  ctx.effect(() => resources.startGuard());
}
