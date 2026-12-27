/**
 * System area `forge`: the work of a task on its way to its repository. The
 * integration branch of a series, its landing, the pull request that carries
 * it, and what a person publishes on the forge. Listed file by file.
 */
import { chainLanding, integrationOfTask } from '../chain-landing.js';
import { listPullRequests, prepareReview, projectRepository, readPullRequestDiff, watchReviewMissions } from '../external-pr-review.js';
import { AVATAR_CACHE_MS, readForgeAvatar } from '../forge-avatar.js';
import { branchGestures, proposeBranchUpdate } from '../forge-branch-update.js';
import {
  MAX_CONFLICT_FILE_BYTES, conflictView, discardConflict, getForgeConflict, prepareConflict, proposeAskContributor,
  proposeConflictResolution, resolutionDiff, resolveConflictFile, suggestConflictResolution, sweepConflictScratch,
} from '../forge-conflicts.js';
import { pullRequestLinks, withJobLinks } from '../forge-links.js';
import {
  FORGE_PROPOSAL_BODY_LIMIT, FORGE_PROPOSAL_STATES, FORGE_PROPOSAL_TARGETS, discardForgeProposal, editForgeProposal,
  getForgeProposal, listForgeProposals, proposeForgeWrite, publishForgeProposal, recoverInterruptedPublications, viewOf,
} from '../forge-proposals.js';
import { integrationTargetLabel, usesIntegrationBranch } from '../git-integration.js';
import { ghLogin } from '../host/gh.js';
import { isPrRefusal, landIntegrationBranch, withKeptState } from '../integration-land.js';
import { concludeMerged, startIntegrationPoller } from '../integration-poller.js';
import { integrationView, integrationVisibleTo, listIntegrationViews, previewIntegration, refreshIntegrationChecks } from '../integration-preview.js';
import { watchIssueOutcomes } from '../issue-outcome.js';
import { withLandingBranchLock } from '../landing-lock.js';
import { REPAIR_KINDS, requestRepair, withRepairs } from '../landing-repair.js';
import { watchLocalLandings } from '../local-landing.js';
import { MAX_PLAN_BRANCH_CHARS, checkPlanBranch, landingSetting } from '../plan-landing.js';
import { openPullRequest, reconcilePullRequest } from '../pr-open.js';
import {
  ProjectIntegrationError, ProjectIntegrationPatchSchema, changedPushTargetFields, checkProjectIntegration, clearProjectIntegration,
  readProjectIntegration, updateProjectIntegration,
} from '../project-integration.js';
import { readCheckLog, readPullRequestPage, watchPullRequestPages } from '../pull-request-page.js';
import { prepareSeriesBranch } from '../series-integration.js';

export function open() {
  return {
    // chain-landing
    chainLanding, integrationOfTask,
    // external-pr-review
    listPullRequests, prepareReview, projectRepository, readPullRequestDiff, watchReviewMissions,
    // forge-avatar
    AVATAR_CACHE_MS, readForgeAvatar,
    // forge-branch-update
    branchGestures, proposeBranchUpdate,
    // forge-conflicts
    MAX_CONFLICT_FILE_BYTES, conflictView, discardConflict, getForgeConflict, prepareConflict, proposeAskContributor,
    proposeConflictResolution, resolutionDiff, resolveConflictFile, suggestConflictResolution, sweepConflictScratch,
    // forge-links
    pullRequestLinks, withJobLinks,
    // forge-proposals
    FORGE_PROPOSAL_BODY_LIMIT, FORGE_PROPOSAL_STATES, FORGE_PROPOSAL_TARGETS, discardForgeProposal, editForgeProposal,
    getForgeProposal, listForgeProposals, proposeForgeWrite, publishForgeProposal, recoverInterruptedPublications, viewOf,
    // git-integration
    integrationTargetLabel, usesIntegrationBranch,
    // host/gh
    ghLogin,
    // integration-land
    isPrRefusal, landIntegrationBranch, withKeptState,
    // integration-poller
    concludeMerged, startIntegrationPoller,
    // integration-preview
    integrationView, integrationVisibleTo, listIntegrationViews, previewIntegration, refreshIntegrationChecks,
    // issue-outcome
    watchIssueOutcomes,
    // landing-lock
    withLandingBranchLock,
    // landing-repair
    REPAIR_KINDS, requestRepair, withRepairs,
    // local-landing
    watchLocalLandings,
    // plan-landing
    MAX_PLAN_BRANCH_CHARS, checkPlanBranch, landingSetting,
    // pr-open
    openPullRequest, reconcilePullRequest,
    // project-integration
    ProjectIntegrationError, ProjectIntegrationPatchSchema, changedPushTargetFields, checkProjectIntegration, clearProjectIntegration,
    readProjectIntegration, updateProjectIntegration,
    // pull-request-page
    readCheckLog, readPullRequestPage, watchPullRequestPages,
    // series-integration
    prepareSeriesBranch,
  };
}
