'use client';

/**
 * The part of `@timon/system` the `kanban` package reads: what the board
 * shares with the rest of the app, which keeps it. The contexts behind the
 * SDK's hooks, the forms the Agents page and the chat open too, the labels
 * and the filters of a task. Same rules as `system-kit.ts`, which serves it.
 */
import { createElement, forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import dynamic from 'next/dynamic';
import { usePackageScope } from './package-scope';

export { pseudoIdentity, type AgentIdentity } from '@/components/agent-avatar';
export { AttachmentsField, pastedFiles } from '@/components/attachments-field';
export type { ApplyResult, ProposalKindRenderer } from '@/components/chat/layout-proposal-kinds';
export { ClampedText } from '@/components/clamped-text';
export { crewFaces, CrewStack } from '@/components/crew-stack';
export { StackProjectPicker, useStackProject } from '@/components/kanban/git-stack-project';
export { INSPECTOR_FIELD, InspectorSelect } from '@/components/kanban/inspector-select';
export { TODO_BADGE_SLOT, TodoBadgeSlot, TodoItemProvider } from '@/components/kanban/todo-badge-slot';
export { TodoDetailSlot } from '@/components/kanban/todo-detail-slot';
export type { CatalogTarget, ModelPickerTriggerProps } from '@/components/model-picker';
export { RoleBadge } from '@/components/role-badge';
export { StatusLabel } from '@/components/task-form/status-label';
export { DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
export { useAttachmentItems } from '@/components/use-attachment-items';
export { widgetSegmentClass } from '@/components/widget-toolbar';
export { useMe } from '@/hooks/use-me';
export { useProjectMeta } from '@/hooks/use-project-meta';
export { currentAccount, onAccountChange } from '@/lib/account-change';
export { daemonMessageText } from '@/lib/api-error';
export { actingUser } from '@/lib/auth';
export { backendShortName } from '@/lib/backends';
export { hasKey } from '@/lib/i18n';
export { interruptionLabel } from '@/lib/interruption-labels';
export { numberFormat } from '@/lib/intl';
export {
  blockedForLine, dispatchWaitLine, formatRunningFor, formatScheduled, parseDeps, pendingPermissionLine, priorityTone, shortModelName,
  taskModelMark, unblocksCount, waitingOnCount, type PriorityTone,
} from '@/lib/kanban-card';
export {
  agentOptions, ALL_FILTER, boardTaskQuery, DEFAULT_KANBAN_FILTERS, filterBoardTasks, filterTodoItems, isFiltered, projectOptions,
  readKanbanFilters, taskProject, withProject, writeKanbanFilters, type KanbanFilters,
} from '@/lib/kanban-filters';
export { forgeMarkdownHtml } from '@/lib/kanban/forge-markdown';
export type {
  ForgeProposal, ForgeProposalKind, ForgeProposalState, ForgeProposalTrigger, ForgeTargetType,
} from '@/lib/kanban/forge-proposal-types';
export { listHumanSteps, type HumanStepView } from '@/lib/kanban/human-step-api';
export { JobDialogContext, type JobDialogValue } from '@/lib/kanban/job-dialog-context';
export { KanbanCardProvider, type KanbanCardValue, type KanbanTodoCardValue } from '@/lib/kanban/kanban-card-context';
export type { Agent, Task, TaskStatus } from '@/lib/kanban/kanban-task';
export type {
  CheckStatus, JobLinks, Landing, LandingChecks, LandingRepair, LandingRepairs, LandingState, LandRequest, LinkedIssue, LinkedTodo, RepairKind,
} from '@/lib/kanban/landing-types';
export { PipelineEditorProvider, type PipelineEditorValue } from '@/lib/kanban/pipeline-editor-context';
export {
  LANDING_CHOICES, landingChoice, landingOf, landingView, savedLanding, type LandingChoice, type LandingView,
} from '@/lib/kanban/pipeline-landing';
export { listKanbanPipelines, type Read } from '@/lib/kanban/pipeline-list';
export {
  GITHUB_STEP_KINDS, isDaemonRunKind, isGithubStepKind, isPluginProofId, isPluginStepKind, REPOSITORY_KIND, repositoryOfKind,
  STEP_KIND_BEHAVIOURS, STEP_REPOSITORY, type BuiltinStepKind, type ChainStepKind, type GithubStepKind, type HumanStepKind,
  type KanbanPipelineView, type PassWhen, type PipelineConfigValue, type PipelineExtensions, type PipelineFieldType, type PipelineIssue,
  type PipelineLanding, type PipelineOutputField, type PipelineStepAssignee, type PipelineStepCapability, type PipelineStepKind,
  type PipelineStepProof, type PipelineStepView, type PluginFieldView, type PluginStepKindView, type StepRepository,
} from '@/lib/kanban/pipeline-types';
export {
  statusTotal, TODO_SURFACE_LIMIT, type ProjectTodo, type ProjectTodoCounts, type ProjectTodoLink, type ProjectTodoListResponse,
  type TodoLanding, type TodoLandingJob, type TodoLandingState,
} from '@/lib/kanban/project-todo-types';
export { PublishDialogContext, type PublishBusy, type PublishDialogValue } from '@/lib/kanban/publish-dialog-context';
export { PullRequestDialogContext, type PullRequestDialogValue, type PullRequestPageLoad } from '@/lib/kanban/pull-request-dialog-context';
export type {
  CheckLog, CheckStatus as PageCheckStatus, ForgeLabel, IssueReference, PageCheck, PageComment, PageCommit, PageEvent, PageFile,
  PageForcePushEvent, PageLabelEvent, PageReaction, PageReview, PageThread, PageThreadComment, PageTimelineItem, PullRequestPage, PullState,
  ReactionContent, Read as PageRead, ReviewState as PageReviewState,
} from '@/lib/kanban/pull-request-page-types';
export type {
  BranchGestures, BranchLock, PullAction, PullActionBlock, PullActionId, PullActions, PullBranchWork, PullRequestItem, PullRequestLinks,
  PullReview, ReviewState, ReviewVerdict,
} from '@/lib/kanban/pull-request-types';
export type { TodoFormValue } from '@/lib/kanban/todo-form-context';
export { handOffIdea } from '@/lib/kanban/todo-handoff';
export { canMarkMerged } from '@/lib/mark-merged';
export { navLabelOf } from '@/lib/nav-labels';
export { openProposedPage, requestNavigation } from '@/lib/navigate-proposals';
export { subscribeMissionsPermissionChanges } from '@/lib/pending-permission-events';
export { missionActivity } from '@/lib/mission-activity';
export { startSecondaryPoll } from '@/lib/secondary-poll';
export { refusalText } from '@/lib/permission-refusal';
export { PluginBoundary } from './plugin-boundary';
export type { ClientRealtime } from './realtime';
export { SlotSingle } from './render';
export {
  CONFLICT_DIALOG_SLOT, JOB_DIALOG_SLOT, KANBAN_CARD_SLOT, PIPELINE_EDITOR_SLOT, PROJECT_SETTINGS_SLOT, PUBLISH_DIALOG_SLOT,
  PULL_REQUEST_DIALOG_SLOT, TASK_FORM_SLOT, TODO_FORM_SLOT, TODO_LANDING_SLOT,
} from './slots';
export {
  countByUrgency, filterByLanding, filterByUrgency, LANDING_FILTER_KEYS, showLandingFilter, toggleUrgency, URGENCY_FILTER_KEYS,
  visibleUrgencyKeys, type LandingFilterKey, type UrgencyFilterKey,
} from '@/lib/project-todo-filter';
export {
  effectiveProgress, isCockpitAuthor, PROGRESS_CLASS, TODO_PROGRESSES, TODO_URGENCIES, URGENCY_CLASS, type TodoProgress, type TodoUrgency,
} from '@/lib/project-todo-tags';
export { blocCrew } from '@/lib/series-plan-crew';
export { projectDefaultRefusalText, type ProjectDefaultRefusal } from '@/lib/series-plan-pipelines';
export { approvalPill } from '@/lib/task-approval';
export { canEditTaskModel, saveTaskModel, withTaskModel } from '@/lib/task-model-pick';
export { runByTitle, taskRunAgent, taskRunView, type TaskRunBy, type TaskRunSource, type TaskRunView } from '@/lib/task-runner';
export { widgetPicto } from '@/plugins-client/widget-pictos';
export { BoardLink, useBoardOn } from '@/components/kanban/board-link';

// The app's own forms and fields, fetched when one paints: every page loads this kit.
export const HumanStepForm = dynamic(() => import('@/components/kanban/human-step-form').then((m) => m.HumanStepForm), { ssr: false });
export const HumanStepSection = dynamic(() => import('@/components/kanban/human-step-section').then((m) => m.HumanStepSection), { ssr: false });
export const MarkMergedSection = dynamic(() => import('@/components/mark-merged-section').then((m) => m.MarkMergedSection), { ssr: false });
export const ModelPickerPopover = dynamic(() => import('@/components/model-picker').then((m) => m.ModelPickerPopover), { ssr: false });
export const ProductTaskForm = dynamic(() => import('@/components/task-form/task-form').then((m) => m.ProductTaskForm), { ssr: false });
export const TaskFormModal = dynamic(() => import('@/components/task-form-modal').then((m) => m.TaskFormModal), { ssr: false });
export const TodoFormModal = dynamic(() => import('@/components/kanban/todo-form-modal').then((m) => m.TodoFormModal), { ssr: false });

type MenuContentProps = ComponentPropsWithoutRef<typeof DropdownPrimitive.Content>;
const MenuContent = forwardRef<ElementRef<typeof DropdownPrimitive.Content>, MenuContentProps>(function MenuContent(props, ref) {
  return createElement(DropdownPrimitive.Content, { ref, ...usePackageScope(), ...props });
});

/** The bare parts of a menu, for one with a look of its own. The app's Radix: a second copy would not see its dialogs. */
export const Dropdown = {
  Root: DropdownPrimitive.Root, Trigger: DropdownPrimitive.Trigger, Portal: DropdownPrimitive.Portal, Content: MenuContent,
  Item: DropdownPrimitive.Item, CheckboxItem: DropdownPrimitive.CheckboxItem, Label: DropdownPrimitive.Label,
};

/** The bare panel of a dialog, for one that covers the window. */
export const DialogPanel = forwardRef<ElementRef<typeof DialogPrimitive.Content>, ComponentPropsWithoutRef<typeof DialogPrimitive.Content>>(
  function DialogPanel(props, ref) {
    return createElement(DialogPrimitive.Content, { ref, ...usePackageScope(), ...props });
  },
);
