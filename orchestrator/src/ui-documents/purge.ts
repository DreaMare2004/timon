/** The end of the documents: with the chat attachments' retention, once their mission is over. */
import { dbApi } from '../db.js';
import { settingNum } from '../settings.js';

/**
 * Removes the documents of missions finished longer than the chat
 * attachments' retention, and of missions that no longer exist. A running
 * mission — one a resume brought back included — is never touched.
 */
export function purgeUiDocumentsOnce(now: number = Date.now()): number {
  const ttl = settingNum('TIMON_CHAT_ATTACHMENT_TTL_MS');
  if (ttl <= 0) return 0;
  const removed = dbApi.purgeUiDocuments((missionId) => {
    const mission = dbApi.getMission(missionId);
    if (!mission) return true;
    if (mission.status === 'running' || mission.ended_at == null) return false;
    return now - mission.ended_at > ttl;
  });
  if (removed.length) console.log(`[ui-documents] ${removed.length} document(s) of finished missions removed`);
  return removed.length;
}
