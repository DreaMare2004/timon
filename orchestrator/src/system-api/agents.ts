/** System area `agents`: the names and configurations of the agents, which of them a caller may use, and showing a file of theirs on a desktop. */
import { existsSync } from 'node:fs';
import { getAgent, listAgents, patchAgentConfig } from '../agent.js';
import { canonicalAgentName, loadConfig } from '../agent-config.js';
import { isValidAgentName, normalizeAgentName } from '../agent-name.js';
import { normalizeAgentNameParam } from '../agent-name-param.js';
import { delegatingAgent } from '../delegation-guard.js';
import { RevealUnavailableError, revealAgentPath } from '../files.js';
import { mainAgentName } from '../main-agent.js';
import { agentDir } from '../paths.js';
import { readSkillsAllowedTools } from '../skills.js';
import { agentProjectAccess } from '../users/agent-access.js';
import { promptRewriteRefusal, rejectOverride } from '../users/privileged-overrides.js';
import { recordWriteOrigin } from '../write-origin.js';

export function open() {
  return {
    canonicalAgentName,
    isValidAgentName,
    normalizeAgentName,
    normalizeAgentNameParam,
    revealAgentPath,
    RevealUnavailableError,
    loadConfig,
    /** Writes some fields of an agent's configuration, with the checks and the respawn of its own route. */
    patchConfig: patchAgentConfig,
    exists: (name: string): boolean => existsSync(agentDir(name)),
    names: (): string[] => listAgents().map((agent) => agent.name),
    /** The cross-project orchestrator, whatever the person called it. */
    mainAgentName,
    /** What project sharing leaves a caller on an agent; `null` when nothing restricts it. */
    projectAccess: agentProjectAccess,
    /** The tools these skills pre-authorise for the agent that holds them. */
    readSkillsAllowedTools,
    getAgent,
    /** Who writes, kept for the events the write causes. */
    recordWriteOrigin,
    /** The agent whose mission calls, `null` for a person. */
    delegatingAgent,
    /** Whether a mission may rewrite the prompt of this agent, and the refusal with its trace. */
    promptRewriteRefusal, rejectOverride,
  };
}
