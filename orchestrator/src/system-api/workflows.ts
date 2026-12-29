/**
 * System area `workflows`: the engine that runs a workflow, and what is stored
 * of each. They stay in the daemon: stopping an agent cancels its runs, and
 * plugins start and follow runs too (`ctx.workflows`). A read made for somebody
 * goes through `visibleTo`: a workflow they may not see answers like a missing one.
 */
import { seedWorkflowArchitect } from '../agent-seed.js';
import { whenProvidersLoaded } from '../backends/registry.js';
import { splitCardMessage } from '../chat-post.js';
import { dbApi } from '../db.js';
import { registerActionProvider } from '../triggers/actions.js';
import { scopedDb } from '../users/scoped-db.js';
import { thirdPartyPluginVisible } from '../users/surfaces.js';
import { ensureWorkflowCoordinator, flushWorkflowReports, purgeLegacyWorkflowCoordinators, removeWorkflowCoordinator } from '../workflows/coordinator.js';
import {
  answerWorkflowHuman, cancelRun, completeWorkflowNode, completeWorkflowTurn, failWorkflowMission, provisionInlineWorkflowAgents, reconcile,
  removeInlineWorkflowAgents, scheduleKanbanPipelineCheck, startWorkflowRun,
} from '../workflows/engine.js';
import { convertRoutine, importAgent, importPipeline } from '../workflows/import.js';
import { nativeBindings } from '../workflows/native-bindings.js';
import { checkWorkflowTriggers, workflowNodeTriggers } from '../workflows/native-facade.js';
import { entryNodes, workflowActionProvider } from '../workflows/native-triggers.js';
import { assertHttpNodesAllowed } from '../workflows/nodes/http.js';
import { nodeConfigJsonSchema, pluginNodeReference, workflowNodeSpecs } from '../workflows/nodes/registry.js';
import {
  assertScriptNodesAllowed, changedScriptNodes, deleteWorkflowScriptPins, pinWorkflowScripts, SCRIPT_NODE_AGENT_REFUSAL, scriptNodeDenied,
} from '../workflows/nodes/script.js';
import { abortPluginExecutors } from '../workflows/plugin-executors.js';
import { startPluginWorkflowTriggers } from '../workflows/plugin-triggers.js';
import { acceptWorkflowProposal, listWorkflowProposals, proposeWorkflow, rejectWorkflowProposal } from '../workflows/proposals.js';
import {
  describeWorkflowError, parseStoredWorkflowDefinition, parseStoredWorkflowDraft, parseWorkflowDefinition, parseWorkflowDraft,
} from '../workflows/schema.js';
import {
  armWorkflowTriggers, disarmWorkflowTriggers, dropWorkflowTriggers, migrateLegacyWorkflowTriggers, tickWorkflowTriggers,
} from '../workflows/triggers.js';
import { boundMethods } from './bound.js';
import type { SystemScope } from './index.js';

export type { WorkflowRow, WorkflowRunNodeRow } from '../db.js';

type Viewer = Parameters<typeof scopedDb>[0];

export function open({ ctx }: SystemScope) {
  return {
    /** The workflows and the runs this caller may see. */
    visibleTo(viewer: Viewer) {
      const scope = scopedDb(viewer);
      return {
        listWorkflows: () => scope.listWorkflows(),
        getWorkflow: (id: string) => scope.getWorkflow(id),
        listWorkflowRuns: (id: string) => scope.listWorkflowRuns(id),
        getWorkflowRun: (id: string) => scope.getWorkflowRun(id),
      };
    },
    /** The rows themselves, for a caller already checked and for the jobs. */
    store: boundMethods(dbApi, [
      'getWorkflow', 'insertWorkflow', 'updateWorkflow', 'deleteWorkflow', 'getWorkflowVersion', 'insertWorkflowVersion', 'nextWorkflowVersion',
      'getWorkflowRun', 'listWorkflowRuns', 'listWorkflowRunNodes', 'listSpanSummariesByRun', 'getRunSpan',
    ]),
    /** Serves the triggers' `workflow` action until the package unloads; without it, a trigger says the action is unavailable. */
    serveTriggerAction(): void {
      ctx.effect(() => registerActionProvider('workflow', workflowActionProvider));
    },
    startRun: startWorkflowRun,
    cancelRun, answerWorkflowHuman, completeWorkflowNode, completeWorkflowTurn, failWorkflowMission, reconcile, scheduleKanbanPipelineCheck,
    provisionInlineWorkflowAgents, removeInlineWorkflowAgents, abortPluginExecutors,
    whenProvidersLoaded, seedWorkflowArchitect,
    ensureWorkflowCoordinator, removeWorkflowCoordinator, purgeLegacyWorkflowCoordinators, flushWorkflowReports,
    armWorkflowTriggers, disarmWorkflowTriggers, dropWorkflowTriggers, checkWorkflowTriggers, migrateLegacyWorkflowTriggers, tickWorkflowTriggers,
    startPluginWorkflowTriggers, workflowNodeTriggers, nativeBindings, entryNodes,
    describeWorkflowError, parseWorkflowDefinition, parseWorkflowDraft, parseStoredWorkflowDefinition, parseStoredWorkflowDraft,
    nodeConfigJsonSchema, pluginNodeReference, workflowNodeSpecs, thirdPartyPluginVisible,
    assertHttpNodesAllowed, assertScriptNodesAllowed, changedScriptNodes, pinWorkflowScripts, deleteWorkflowScriptPins, scriptNodeDenied,
    SCRIPT_NODE_AGENT_REFUSAL,
    importAgent, importPipeline, convertRoutine,
    splitCardMessage, proposeWorkflow, listWorkflowProposals, acceptWorkflowProposal, rejectWorkflowProposal,
  };
}
