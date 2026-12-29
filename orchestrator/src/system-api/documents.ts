/**
 * System area `documents`: the HTML documents of a conversation. What one is,
 * who may read it and how its answer reaches the agent stay in the daemon,
 * where the plugin facade (`ctx.ui.documents`) goes through the same functions.
 */
import { isAutonomousMission, missionPermissionModel } from '../agent.js';
import { splitCardMessage } from '../chat-post.js';
import { defaultProposalWaitMs } from '../command-requests/routes.js';
import { dbApi, type MissionRow } from '../db.js';
import { nestingDepth } from '../plugins-bundled/settings/island-model.js';
import { HtmlFileError, missionRoots, readMissionHtml } from '../ui-documents/html-file.js';
import {
  CreateBody, DocumentId, ListQuery, MAX_DOCUMENTS_PER_MISSION, MAX_HTML_BYTES, MAX_REPLY_BYTES, MAX_REPLY_DEPTH, ReplyBody,
  createUiDocument, documentHeaders, injectBootstrap, projectUiDocument,
} from '../ui-documents/model.js';
import { purgeUiDocumentsOnce } from '../ui-documents/purge.js';
import {
  PENDING_REPLY, UNATTENDED_REPLY, documentReplyText, replyDeliverable, resolveUiDocument, waitForDocumentReply,
} from '../ui-documents/requests.js';
import { scopedDb } from '../users/scoped-db.js';

export type { PermissionModel } from '../backends/types.js';
export type { MissionRow } from '../db.js';
export type { UiDocumentReader } from '../ui-documents/model.js';

type Viewer = Parameters<typeof scopedDb>[0];

export function open() {
  return {
    /** What a request may carry, and its bounds. */
    CreateBody, DocumentId, ListQuery, ReplyBody, MAX_DOCUMENTS_PER_MISSION, MAX_HTML_BYTES, MAX_REPLY_BYTES, MAX_REPLY_DEPTH, nestingDepth, splitCardMessage,
    /** The mission as this viewer sees it. */
    mission: (viewer: Viewer, id: string): MissionRow | undefined => scopedDb(viewer).getMission(id),
    /** The row as stored: it leaves the daemon through `projectUiDocument` only. */
    get: (id: string) => dbApi.getUiDocument(id),
    list: (missionId: string, limit: number) => dbApi.listUiDocuments({ missionId, limit }),
    createUiDocument, projectUiDocument, resolveUiDocument,
    /** An HTML file of the mission, by path. */
    HtmlFileError, readHtml: (mission: MissionRow, path: string, explain: boolean): string => readMissionHtml(path, missionRoots(mission), explain),
    /** The page as it is served: its headers, and the bridge written into it. */
    documentHeaders, injectBootstrap,
    /** The agent's side of an answer: waited for, promised for later, or not awaited at all. */
    defaultProposalWaitMs, isAutonomousMission, missionPermissionModel, waitForDocumentReply, replyDeliverable, documentReplyText, PENDING_REPLY, UNATTENDED_REPLY,
    purge: purgeUiDocumentsOnce,
  };
}
