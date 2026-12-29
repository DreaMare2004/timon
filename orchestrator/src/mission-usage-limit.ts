/**
 * The usage limit a mission stopped on: which AI, and when it reopens.
 *
 * Read from the recorded interruption cause (`missions.interrupted_reason`),
 * never from the words of a notice: a client tells a limit, which another AI or
 * a later try gets past, from any other interruption.
 */
import { loadConfig, missionModel } from './agent-config.js';
import { exactReopening } from './backend-fallback.js';
import { missionLaunchBackend } from './backends/account-launch.js';
import { catalogBackend } from './backends/catalog.js';
import { defaultBackendName } from './backends/index.js';
import type { MissionRow } from './db.js';
import { toInterruptionReason } from './interruption.js';

export type MissionUsageLimit = {
  /** The AI's name, as the provider screens show it. */
  ai: string;
  /** Epoch ms, `null` when the provider announced no time: an estimate is never passed off as one. */
  resets_at: number | null;
};

/** The backend the mission runs on: the one its launch was frozen on, the agent may have been set to another since. */
export function missionBackend(mission: MissionRow): string {
  return missionLaunchBackend(mission.id) ?? mission.backend_override ?? configOf(mission)?.backend ?? defaultBackendName();
}

function configOf(mission: MissionRow): ReturnType<typeof loadConfig> | null {
  try { return loadConfig(mission.agent_name); } catch { return null; }
}

/** `null` while a turn runs: the cause then says how the previous one ended. */
export function missionUsageLimit(mission: MissionRow, turnActive: boolean): MissionUsageLimit | null {
  const reason = toInterruptionReason(mission.interrupted_reason);
  if (turnActive || (reason !== 'rate_limit' && reason !== 'exhausted')) return null;
  const backend = missionBackend(mission);
  const config = configOf(mission);
  return {
    ai: catalogBackend(backend)?.label ?? backend,
    // An empty balance reopens at no hour.
    resets_at: reason === 'rate_limit' ? exactReopening(backend, config && missionModel(config, mission)) : null,
  };
}
