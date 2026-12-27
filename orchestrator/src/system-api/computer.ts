/**
 * System area `computer`: the screen of this machine, or of a paired one, for
 * the agents a person allowed. Who may act, on what and until when is decided
 * by the daemon, where the agents' settings and the shared machines read it
 * too; the desktop app enforces it again.
 */
import { loadConfig, storedComputerUseAllApps, storedComputerUseApps, storedComputerUseExcludedApps, storedComputerUseMachine, storedComputerUseMode, type ComputerUseApp, type ComputerUseMode } from '../agent-config.js';
import { isAutonomousMission } from '../agent.js';
import { API_ERROR_CODE } from '../api-error.js';
import {
  commandTimeout, isComputerCommand, isGuardedComputerCommand, journalArgs, parseGuardedComputerCommand, preparedAction, reducedArgs, SCHEMAS,
} from '../computer-use/commands.js';
import { conversationGrants, forgetConversationGrants, withConversationGrants } from '../computer-use/conversation-grants.js';
import {
  announceHost, completeCommand, dispatchToHost, getHost, HOST_POLL_MAX_S, listHosts, machineDisplayName, nextCommand,
} from '../computer-use/hosts.js';
import {
  COMPUTER_USE_PROPOSAL_KIND, offerAfterRefusal, proposeComputerUse, refusalOfferMessage, registerComputerUseProposalKind,
} from '../computer-use/proposals.js';
import { appOfResult, readThumbnail, saveThumbnail, withoutThumbData } from '../computer-use/thumbs.js';
import { config } from '../config/load.js';
import { dbApi, type MissionRow } from '../db.js';
import { callNativeComputer, computerErrorBody, isDesktopMissing, NativeComputerError, timonPageMessage } from '../native-computer-provider.js';
import { requestPermission } from '../permissions.js';
import { unregisterProposalKind } from '../plugins-bundled/settings/layout-proposals.js';
import { scopedDb } from '../users/scoped-db.js';
import type { z } from 'zod';
import type { SystemScope } from './index.js';

export type { ComputerActionRule } from '../config/schema.js';
export type { ComputerCommand } from '../computer-use/commands.js';
export type { ComputerActor } from '../native-computer-provider.js';
export type PreparedAction = z.infer<typeof preparedAction>;

/** What an agent may touch: handed to the desktop with every command, which refuses the rest. */
export type AgentScope = { allowedApps: ComputerUseApp[]; mode: ComputerUseMode; allApps?: true; excludedApps?: string[] };

/** What a mission's agent may do with a screen, and which computer it drives; `null` when it may not, or when its config cannot be read. */
function accessOf(mission: MissionRow): { scope: AgentScope; machine: string | null } | null {
  try {
    const agent = loadConfig(mission.agent_name);
    if (agent.computer_use !== true) return null;
    return {
      scope: {
        // What a person allowed for this conversation only, on top of the agent's list while it runs.
        // A shared computer still applies its own filter to the whole list (machines/computer-host.ts).
        allowedApps: withConversationGrants(storedComputerUseApps(agent), conversationGrants(mission.id, mission.agent_name)),
        mode: storedComputerUseMode(agent),
        // The exclusions always travel with the switch: the desktop refuses "All applications" without them.
        ...(storedComputerUseAllApps(agent) ? { allApps: true as const, excludedApps: storedComputerUseExcludedApps(agent) } : {}),
      },
      machine: storedComputerUseMachine(agent),
    };
  } catch {
    return null;
  }
}

export function open({ ctx }: SystemScope) {
  return {
    /** The closed list of commands, and what the journal keeps of each. */
    SCHEMAS, commandTimeout, isComputerCommand, isGuardedComputerCommand, journalArgs, parseGuardedComputerCommand, preparedAction, reducedArgs,
    /** The desktop of this machine. */
    callNativeComputer, computerErrorBody, isDesktopMissing, NativeComputerError, timonPageMessage,
    /** The paired machines that share theirs, and the commands waiting for each. */
    API_ERROR_CODE, HOST_POLL_MAX_S, announceHost, completeCommand, dispatchToHost, getHost, listHosts, machineDisplayName, nextCommand,
    accessOf, forgetConversationGrants, isAutonomousMission,
    /** The mission as this viewer sees it. */
    mission: (viewer: Parameters<typeof scopedDb>[0], id: string): MissionRow | undefined => scopedDb(viewer).getMission(id),
    /** The rules a person wrote for sensitive actions, read at each command. */
    actionRules: () => config().computerUse.actionRules,
    /** A card in the conversation, answered by a person. */
    requestPermission,
    /** What an agent asks for, and a person grants: the card is served while the package is there. */
    registerProposalKind(): void {
      ctx.effect(() => {
        registerComputerUseProposalKind();
        return () => unregisterProposalKind(COMPUTER_USE_PROPOSAL_KIND);
      });
    },
    offerAfterRefusal, proposeComputerUse, refusalOfferMessage,
    /** The journal, and the captures its lines point to. */
    recordJournal: (entry: Parameters<typeof dbApi.recordComputerJournal>[0]) => dbApi.recordComputerJournal(entry),
    journalOfMission: (missionId: string) => dbApi.listComputerJournalOfMission(missionId),
    journalOfAgent: (agent: string, limit: number) => dbApi.listComputerJournal(agent, limit),
    appOfResult, readThumbnail, saveThumbnail, withoutThumbData,
  };
}
