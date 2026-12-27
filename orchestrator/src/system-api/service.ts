/** System area `service`: the daemon's own service, its state and the two gestures that end this process. */
import { getOrchestratorStatus, rebuildOrchestrator, restartOrchestrator } from '../orchestrator-self.js';

export function open() {
  return { status: getOrchestratorStatus, restart: restartOrchestrator, rebuild: rebuildOrchestrator };
}
