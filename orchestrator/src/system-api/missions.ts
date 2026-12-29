/**
 * System area `missions`: the conversations, as the chat itself reads, feeds
 * and starts them. A read goes through a viewer: a package never sees a mission
 * the person or the token behind the request could not.
 */
import { BackendExhaustedError, isAutonomousMission, notifyMissionResourceKill, spawnAgent } from '../agent.js';
import { loadConfig } from '../agent-config.js';
import { defaultBackendName, getBackend } from '../backends/index.js';
import { bus } from '../bus.js';
import { isChromeOrigin } from '../chrome-extension/origin.js';
import { dbApi } from '../db.js';
import { sendMissionTurn } from '../plugins-bundled/missions/routes.js';
import { authorizeSubagent } from '../plugins-bundled/missions/subagent-routes.js';
import { runSubagent } from '../plugins-bundled/missions/subagents.js';
import { sseHandler } from '../sse.js';
import { scopedDb } from '../users/scoped-db.js';

type Viewer = Parameters<typeof scopedDb>[0];

/** The backend a mission runs on: its override, else its agent's, else the default. */
function missionBackend(mission: { backend_override: string | null; agent_name: string }): string {
  if (mission.backend_override) return mission.backend_override;
  try {
    return loadConfig(mission.agent_name).backend ?? defaultBackendName();
  } catch {
    return defaultBackendName();
  }
}

/** Whether a provider can carry a tool's question to a person (`answerHostRequest`, MCP elicitation). */
function answersElicitations(backend: string): boolean {
  try {
    const answer = (getBackend(backend) as { answerHostRequest?: unknown }).answerHostRequest;
    return typeof answer === 'function';
  } catch {
    return false;
  }
}

export function open() {
  return {
    get: (viewer: Viewer, id: string) => scopedDb(viewer).getMission(id) ?? null,
    /** Its history, or `null` for a mission this viewer may not read. */
    events: (viewer: Viewer, id: string) => (scopedDb(viewer).getMission(id) ? dbApi.listEvents(id) : null),
    exists: (id: string): boolean => !!dbApi.getMission(id),
    /** Whether a person is in front of the mission; `null` for an unknown one. */
    attended(id: string): boolean | null {
      const mission = dbApi.getMission(id);
      return mission ? !isAutonomousMission(mission) : null;
    },
    /** Whether the mission's provider can carry a tool's question to that person. */
    answersElicitations(id: string): boolean {
      const mission = dbApi.getMission(id);
      return !!mission && answersElicitations(missionBackend(mission));
    },
    /** A turn with no origin, or from the browser extension, is a person's: it
     *  sets aside the form the agent waits on, like a message typed in the chat. */
    sendTurn: ((mission, body, origin, shown, viewer) => sendMissionTurn(
      mission, body, origin, shown, viewer,
      origin === null || isChromeOrigin(origin) ? { kind: 'user', id: viewer?.id ?? null } : undefined,
    )) satisfies typeof sendMissionTurn,
    /** The live stream of the events a request may see, narrowed to one mission by its `id` parameter. */
    stream: sseHandler,
    backendOf: missionBackend,
    spawn: spawnAgent,
    BackendExhaustedError,
    /** The mission behind a request that may ask another model a short question, and asking it. */
    authorizeSubagent, runSubagent,
    /** Tells the live missions of a scope why one of their processes was killed. */
    notifyResourceKill: notifyMissionResourceKill,
    /** Keeps an event in the mission's thread and shows it live. */
    record(missionId: string, type: string, payload: Record<string, unknown>): { id: number; timestamp: number } {
      const row = dbApi.insertEvent(missionId, type, payload);
      bus.publish({ kind: 'event', missionId, type, timestamp: row.timestamp, payload });
      return { id: row.id, timestamp: row.timestamp };
    },
  };
}
