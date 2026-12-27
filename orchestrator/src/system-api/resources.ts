/** System area `resources`: the ceilings of the missions' memory and CPU, and the watch over them. */
import { setMissionNoticeSink, setResourceAlertSink, startResourceGuard } from '../resources.js';

export function open() {
  return {
    /** Applies the ceilings and watches them. Returns its stop: the caller owns it. */
    startGuard: startResourceGuard,
    /** Who is told of a memory kill or of a pressure that lasts. Returns the undo. */
    onAlert: setResourceAlertSink,
    /** What a mission whose process was just killed is told. Returns the undo. */
    onMissionKill: setMissionNoticeSink,
  };
}
