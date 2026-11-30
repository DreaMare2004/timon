/**
 * "Ask an agent to fix this" (#236): from an error on screen to a mission.
 *
 * The daemon builds the context packet (it reads the log, the paths and the
 * version, and masks secrets: `orchestrator/src/error-context.ts`); this file
 * only asks for it, lists who can receive it, and starts the mission through
 * the route every other screen uses (`POST /api/ui/missions`). Nothing here
 * leaves the machine: the packet goes to the daemon of this app and to a local
 * agent.
 *
 * One surface so far (`plugin-install`). A new surface adds its entry to
 * `CONTEXT_ENDPOINTS`, with the daemon route that builds its packet.
 */
import { findMainAgent, type InstalledAgent } from '@/plugins-client/agent-chat/instances';
import { PluginInstallError } from '@/lib/plugin-install';

export type ErrorSurface = 'plugin-install';
export type ErrorOperation = 'stage' | 'upload' | 'confirm' | 'pick';

/** What the screen knows about the failure: the daemon adds the rest. */
export type ErrorReport = {
  surface: ErrorSurface;
  code: string;
  message: string;
  operation: ErrorOperation;
  /** What the person gave the operation (a path, a package name); never a secret. */
  inputs: Record<string, string>;
};

/** The daemon's packet, as `buildErrorContext` returns it. */
export type ErrorContextPacket = {
  version: 1;
  surface: ErrorSurface;
  generatedAt: string;
  error: { code: string; message: string };
  operation: { name: ErrorOperation; inputs: Record<string, string> };
  environment: { timon: string; os: string };
  daemonLog: string[];
};

const CONTEXT_ENDPOINTS: Record<ErrorSurface, string> = {
  'plugin-install': '/api/ui/plugin-install/error-context',
};

/** A report from what the install flow threw. Anything else gets the code `unknown`. */
export function installErrorReport(err: unknown, operation: ErrorOperation, inputs: Record<string, string> = {}): ErrorReport {
  const known = err instanceof PluginInstallError;
  return {
    surface: 'plugin-install',
    code: known && err.code ? err.code : 'unknown',
    message: err instanceof Error ? err.message : String(err),
    operation,
    inputs,
  };
}

export async function fetchErrorContext(report: ErrorReport): Promise<{ packet: ErrorContextPacket; prompt: string }> {
  const response = await fetch(CONTEXT_ENDPOINTS[report.surface], {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(report),
  });
  const body = await response.json().catch(() => null) as { packet?: ErrorContextPacket; prompt?: unknown } | null;
  if (!response.ok || !body?.packet || typeof body.prompt !== 'string') throw new Error(`error-context ${response.status}`);
  return { packet: body.packet, prompt: body.prompt };
}

/** The agents that can take the mission, the main one first and named. */
export async function listAgentChoices(fetcher: typeof fetch = fetch): Promise<{ agents: string[]; main: string | null }> {
  try {
    const response = await fetcher('/api/ui/agents', { cache: 'no-store' });
    if (!response.ok) return { agents: [], main: null };
    const body = await response.json() as { agents?: InstalledAgent[] };
    const list = Array.isArray(body.agents) ? body.agents : [];
    const main = findMainAgent(list);
    const names = list.map((agent) => agent.name).filter((name) => name !== main);
    return { agents: main ? [main, ...names] : names, main };
  } catch {
    return { agents: [], main: null };
  }
}

/** A fresh mission on `agent` whose first message is the prompt; its id, or `null` when the daemon refused. */
export async function startErrorMission(agent: string, prompt: string, fetcher: typeof fetch = fetch): Promise<string | null> {
  try {
    // `resume_session_id: null`: a new conversation, never a turn dropped into one the person has open.
    const response = await fetcher('/api/ui/missions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ agent_name: agent, mission: prompt, resume_session_id: null }),
    });
    if (!response.ok) return null;
    const body = await response.json() as { mission_id?: unknown };
    return typeof body.mission_id === 'string' ? body.mission_id : null;
  } catch {
    return null;
  }
}
