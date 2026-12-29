/**
 * System area `kanban`: the board. Tasks, pipelines, series and the TO DO
 * notebook stay rules of the daemon, since a mission, a plugin or a workflow
 * creates and closes tasks too: the package holds the routes, the screens and
 * what starts the engine. Listed file by file; what goes through a forge is the
 * area `forge`.
 */
import { loadConfig } from '../agent-config.js';
import { previewRoleAgent, roleForTaskType } from '../agent-seed.js';
import { isValidAgentName } from '../agent-name.js';
import { isRunning, listAgents } from '../agent.js';
import {
  AttachmentError, AttachmentIdSchema, AttachmentUploadSchema, TaskIdSchema, TodoIdParamSchema, attachmentHeaders, attachmentStream,
  countTaskAttachments, deleteTaskAttachment, deleteTodoAttachment, getTaskAttachment, getTodoAttachment, listTodoAttachments,
  publicTaskAttachment, publicTodoAttachment, purgeOrphanTaskAttachments, purgeOrphanTodoAttachments, saveTaskAttachment,
  saveTodoAttachment, stageTodoAttachments, taskAttachmentsWithInherited, watchTaskDeletions, watchTodoDeletions,
} from '../attachments.js';
import { backendCatalog } from '../backends/index.js';
import { recordApprovalDecision } from '../chain-approval-flow.js';
import { APPROVAL_COMMENT_MAX } from '../chain-approval.js';
import { codeCloseRefusal, effectiveMergeSha, mergeCloseRefusal, pullRequestCloseRefusal, shaInBase, taskRepo } from '../code-gate.js';
import { agentRequeueDelayMs, agentRequeueRefusal, isCorrection } from '../crash-loop.js';
import { PROJECT_TODO_LIST_DEFAULT_LIMIT, dbApi, isTaskType, normalizeTaskStatusInput, taskProjectOf } from '../db.js';
import { delegatingAgent } from '../delegation-guard.js';
import { dispatchWaitOf } from '../dispatch-wait.js';
import { missionLlm, previewTaskRouting, resolveTaskLlm, startDispatcher } from '../dispatcher.js';
import { closeHumanStepWith, humanStepView, mayCloseHumanStep, workBeforeHumanStep } from '../human-step.js';
import { deleteProjectAdjustment, listProjectAdjustments, putProjectAdjustment, readProjectAdjustment, unfitAdjustments } from '../kanban-pipeline-adjustments.js';
import { emitKanbanPipelineEvent } from '../kanban-pipeline-events.js';
import {
  KanbanPipelineError, createKanbanPipeline, deleteKanbanPipeline, duplicateKanbanPipeline, getKanbanPipeline, listKanbanPipelines,
  updateKanbanPipeline,
} from '../kanban-pipelines.js';
import { listRegisteredProofs, listRegisteredStepKinds } from '../kanban-step-registry.js';
import { createStepTemplate, deleteStepTemplate, duplicateStepTemplate, getStepTemplate, listStepTemplates, updateStepTemplate } from '../kanban-step-templates.js';
import { closeTask, mergedShaRefusal } from '../kanban/close-task.js';
import { TodoIdSchema, agentCwd, createTaskFromBody, parseTodoLink, taskOverrideDenied } from '../kanban/create-task.js';
import { isOwnMissionTask, ownMissionTaskId } from '../kanban/own-task.js';
import { KANBAN_PIPELINES_MANAGE, describeIssues, locatedIssues, writeOptions } from '../kanban/pipeline-write.js';
import { agentProject, crossProjectRefusal, installTaskProjectResolver, rejectCrossProject } from '../kanban/project-fence.js';
import { projectRoleRefusal, rejectProjectRole, rejectTaskLaunch, rejectTaskProjectRole } from '../kanban/project-role.js';
import { kanbanProposalOutcome, proposePipeline, proposeStepTemplate, registerKanbanProposalKinds } from '../kanban/proposals.js';
import { checkStepClose, stepCloseErrorBody, withVerdictLine } from '../kanban/step-output-close.js';
import { writeOptions as stepTemplateWriteOptions } from '../kanban/step-template-write.js';
import { parseTaskCreateBody } from '../kanban/task-create-body.js';
import { backendRefusal } from '../kanban/task-field-guards.js';
import { listLinkRows, listQueuedTasks, listScopedTaskHeads, listScopedTasks, listTaskWindow, listTasksCut } from '../kanban/task-list-query.js';
import { isClosingOnly, parseStrictBody, parseTaskUpdateBody } from '../kanban/task-update-body.js';
import { parseAttachSeriesBody, parseMarkMergedBody, parseTaskCloseBody, parseTaskContinueBody, parseTaskRetryBody } from '../kanban/task-write-bodies.js';
import { CORE_FIELDS, patchTodo, publishTodoChanged, todoApi, withLinks, withLinksOne } from '../kanban/todo-api.js';
import { alreadyPromoted, promoteTodoItem } from '../kanban/todo-promote.js';
import { moduleActive } from '../kernel/module-state.js';
import { orchestratorForProject } from '../main-agent.js';
import { codeAwaitsMerge } from '../merge-gate.js';
import { missionComesFromTask } from '../mission-tasks.js';
import { systemMissionId } from '../notify.js';
import { pendingPermissionSummaries } from '../permissions.js';
import { accountCrew } from '../pipeline-crew.js';
import { describeStepOutputIssues } from '../pipeline-step-output.js';
import { pipelineProjectFor, pipelineUnavailable, taskPipelineAvailability } from '../pipeline-step-runner.js';
import {
  createPipeline, deletePipeline, getPipeline, getRunStatus, listPipelines, pipelineProjects, pipelineRunVisibleTo,
  pipelineVisibleTo, pipelineWritableBy, runPipeline, seedBundledPipelines, updatePipeline,
} from '../pipelines.js';
import { startPluginJobSteps } from '../plugin-job-steps.js';
import { automationOriginOf, emitAutomationEvent } from '../plugins/automation-events.js';
import { preambleToStore } from '../preamble-mode.js';
import { projectDefaultPipeline, projectsByDefaultPipeline, viewerPipelineLookup } from '../project-default-pipeline.js';
import { announceProjectUpdated } from '../project-service.js';
import { TodoExtensionError, todoExtensionFields } from '../project-todo-extensions.js';
import { TODO_PROGRESSES, TODO_URGENCIES, parseTodoProgress, parseTodoUrgency } from '../project-todo-tags.js';
import { readMeta, readRoles } from '../projects.js';
import {
  SeriesParamSchema, SeriesServiceError, clearSeriesFallbackRule, clearSeriesRoleChoice, listSeriesFallbackRules,
  listSeriesRoleChoices, resolveSeriesId, seriesVisibleTo, setSeriesFallbackRule, setSeriesRoleChoice,
} from '../series-service.js';
import { settingInt } from '../settings.js';
import { runTaskChain, startTaskChain } from '../task-chain.js';
import { isPlausibleGitRef } from '../task-git.js';
import { checkScheduledAtPlausibility, validateScheduledAt } from '../task-guards.js';
import { taskBaseInUse, taskIntegrationBaseRefusal } from '../task-landing.js';
import { taskOriginFromRequest, withTaskOrigin } from '../task-origin.js';
import { taskProjectSlug } from '../task-project.js';
import { taskWorkspaceRefusal } from '../task-workspace.js';
import { applyTodoClosure } from '../todo-closure.js';
import { TODO_LANDING_STATES } from '../todo-landing.js';
import { todoOriginFromRequest, withTodoOrigin } from '../todo-origin.js';
import { missionProjectOf } from '../users/mission-shares.js';
import { isPrivilegedCaller, llmChoiceRefusal, overrideAuthority } from '../users/privileged-overrides.js';
import { scopedDb } from '../users/scoped-db.js';
import { boundMethods } from './bound.js';
import { CAP_WAY_OUT, chainCapHold, continueCappedChain } from '../verification-loop.js';
import { sweepBlockedTasksAtBoot } from '../wake.js';
import { writeOriginFromRequest } from '../write-origin.js';

export function open() {
  return {
    // agent-config
    loadConfig,
    // agent-seed
    previewRoleAgent, roleForTaskType,
    // agent-name
    isValidAgentName,
    // agent
    isRunning, listAgents,
    // attachments
    AttachmentError, AttachmentIdSchema, AttachmentUploadSchema, TaskIdSchema, TodoIdParamSchema, attachmentHeaders, attachmentStream,
    countTaskAttachments, deleteTaskAttachment, deleteTodoAttachment, getTaskAttachment, getTodoAttachment, listTodoAttachments,
    publicTaskAttachment, publicTodoAttachment, purgeOrphanTaskAttachments, purgeOrphanTodoAttachments, saveTaskAttachment,
    saveTodoAttachment, stageTodoAttachments, taskAttachmentsWithInherited, watchTaskDeletions, watchTodoDeletions,
    // backends/index
    backendCatalog,
    // chain-approval-flow
    recordApprovalDecision,
    // chain-approval
    APPROVAL_COMMENT_MAX,
    // code-gate
    codeCloseRefusal, effectiveMergeSha, mergeCloseRefusal, pullRequestCloseRefusal, shaInBase, taskRepo,
    // crash-loop
    agentRequeueDelayMs, agentRequeueRefusal, isCorrection,
    // db
    PROJECT_TODO_LIST_DEFAULT_LIMIT, isTaskType, normalizeTaskStatusInput, taskProjectOf,
    // delegation-guard
    delegatingAgent,
    // dispatch-wait
    dispatchWaitOf,
    // dispatcher
    missionLlm, previewTaskRouting, resolveTaskLlm, startDispatcher,
    // human-step
    closeHumanStepWith, humanStepView, mayCloseHumanStep, workBeforeHumanStep,
    // kanban-pipeline-adjustments
    deleteProjectAdjustment, listProjectAdjustments, putProjectAdjustment, readProjectAdjustment, unfitAdjustments,
    // kanban-pipeline-events
    emitKanbanPipelineEvent,
    // kanban-pipelines
    KanbanPipelineError, createKanbanPipeline, deleteKanbanPipeline, duplicateKanbanPipeline, getKanbanPipeline, listKanbanPipelines,
    updateKanbanPipeline,
    // kanban-step-registry
    listRegisteredProofs, listRegisteredStepKinds,
    // kanban-step-templates
    createStepTemplate, deleteStepTemplate, duplicateStepTemplate, getStepTemplate, listStepTemplates, updateStepTemplate,
    // kanban/close-task
    closeTask, mergedShaRefusal,
    // kanban/create-task
    TodoIdSchema, agentCwd, createTaskFromBody, parseTodoLink, taskOverrideDenied,
    // kanban/own-task
    isOwnMissionTask, ownMissionTaskId,
    // kanban/pipeline-write
    KANBAN_PIPELINES_MANAGE, describeIssues, locatedIssues, writeOptions,
    // kanban/project-fence
    agentProject, crossProjectRefusal, installTaskProjectResolver, rejectCrossProject,
    // kanban/project-role
    projectRoleRefusal, rejectProjectRole, rejectTaskLaunch, rejectTaskProjectRole,
    // kanban/proposals
    kanbanProposalOutcome, proposePipeline, proposeStepTemplate, registerKanbanProposalKinds,
    // kanban/step-output-close
    checkStepClose, stepCloseErrorBody, withVerdictLine,
    // kanban/step-template-write
    stepTemplateWriteOptions,
    // kanban/task-create-body
    parseTaskCreateBody,
    // kanban/task-field-guards
    backendRefusal,
    // kanban/task-list-query
    listLinkRows, listQueuedTasks, listScopedTaskHeads, listScopedTasks, listTaskWindow, listTasksCut,
    // kanban/task-update-body
    isClosingOnly, parseStrictBody, parseTaskUpdateBody,
    // kanban/task-write-bodies
    parseAttachSeriesBody, parseMarkMergedBody, parseTaskCloseBody, parseTaskContinueBody, parseTaskRetryBody,
    // kanban/todo-api
    CORE_FIELDS, patchTodo, publishTodoChanged, todoApi, withLinks, withLinksOne,
    // kanban/todo-promote
    alreadyPromoted, promoteTodoItem,
    // main-agent
    orchestratorForProject,
    // merge-gate
    codeAwaitsMerge,
    // mission-tasks
    missionComesFromTask,
    // notify
    systemMissionId,
    // permissions
    pendingPermissionSummaries,
    // pipeline-crew
    accountCrew,
    // pipeline-step-output
    describeStepOutputIssues,
    // pipeline-step-runner
    pipelineProjectFor, pipelineUnavailable, taskPipelineAvailability,
    // pipelines
    createPipeline, deletePipeline, getPipeline, getRunStatus, listPipelines, pipelineProjects, pipelineRunVisibleTo,
    pipelineVisibleTo, pipelineWritableBy, runPipeline, seedBundledPipelines, updatePipeline,
    // plugin-job-steps
    startPluginJobSteps,
    // plugins/automation-events
    automationOriginOf, emitAutomationEvent,
    // preamble-mode
    preambleToStore,
    // project-default-pipeline
    projectDefaultPipeline, projectsByDefaultPipeline, viewerPipelineLookup,
    // project-service
    announceProjectUpdated,
    // project-todo-extensions
    TodoExtensionError, todoExtensionFields,
    // project-todo-tags
    TODO_PROGRESSES, TODO_URGENCIES, parseTodoProgress, parseTodoUrgency,
    // projects
    readMeta, readRoles,
    // series-service
    SeriesParamSchema, SeriesServiceError, clearSeriesFallbackRule, clearSeriesRoleChoice, listSeriesFallbackRules,
    listSeriesRoleChoices, resolveSeriesId, seriesVisibleTo, setSeriesFallbackRule, setSeriesRoleChoice,
    // settings
    settingInt,
    // task-chain
    runTaskChain, startTaskChain,
    // task-git
    isPlausibleGitRef,
    // task-guards
    checkScheduledAtPlausibility, validateScheduledAt,
    // task-landing
    taskBaseInUse, taskIntegrationBaseRefusal,
    // task-origin
    taskOriginFromRequest, withTaskOrigin,
    // task-project
    taskProjectSlug,
    // task-workspace
    taskWorkspaceRefusal,
    // todo-closure
    applyTodoClosure,
    // todo-landing
    TODO_LANDING_STATES,
    // todo-origin
    todoOriginFromRequest, withTodoOrigin,
    // users/mission-shares
    missionProjectOf,
    // users/privileged-overrides
    isPrivilegedCaller, llmChoiceRefusal, overrideAuthority,
    // users/scoped-db
    scopedDb,
    // verification-loop
    CAP_WAY_OUT, chainCapHold, continueCappedChain,
    // wake
    sweepBlockedTasksAtBoot,
    // write-origin
    writeOriginFromRequest,
    /** Whether the board itself runs: the package may be off or uninstalled, the rules above stay. */
    boardOn: (): boolean => moduleActive('@timon/kanban'),
    /** The rows the board reads and writes itself, by name: never the whole store. */
    db: boundMethods(dbApi, [
      'appendTaskDoneComment', 'attachTasksToSeries', 'chainApprovalOfTask', 'deferTask', 'deleteProjectTodo', 'deleteTask', 'gateDefinitionOf',
      'getChainApproval', 'getHumanStep', 'getIntegrationById', 'getLayoutProposal', 'getMissionRunner', 'getPipelineRun', 'getProjectRow',
      'getProjectTodo', 'getTask', 'getTaskByMission', 'getTaskStepOutput', 'getUserById', 'humanStepOfTask', 'listChainSteps',
      'listIntegrationsBySeries', 'listPendingChainApprovals', 'listPendingHumanSteps', 'listTaskLineage', 'publicationApprovalOfTask',
      'recordManualRetry', 'resetTaskRequeues', 'seriesIdForMission', 'seriesPilotMission', 'setTaskBaseBranch', 'setTaskMergedSha', 'setTaskStepOutput', 'setTaskTodoId',
      'updateTask', 'updateTaskStatus', 'verificationChainLookup',
    ]),
  };
}
