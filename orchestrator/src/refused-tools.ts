/**
 * The tool calls Timon refused to a mission, read back from its events.
 *
 * WHY (issue #687): an unattended task whose tools are refused often stops
 * there. It ends its turn, ignores the closure questions, exits cleanly, and
 * the automatic close used to file that as DONE: nothing on the board told it
 * from a finished task. A refusal the agent worked around costs nothing here,
 * since it then closes its task itself and no automatic close ever runs.
 */
import { isFormCardTool } from './ask-mcp.js';
import { dbApi, type EventRow } from './db.js';

/** Distinct tools named in the reason; the others are counted. */
const MAX_TOOLS_NAMED = 5;
/** An ACP agent names a call by its title, which can be a whole command. */
const TOOL_NAME_MAX = 80;

/** The refusals, and the two events they need: a card's request names its tool, a late answer can lift an expiry. */
const REFUSAL_EVENTS = "type IN ('permission_mode_refused', 'cross_project_write_refused', "
  + "'permission_request', 'permission_resolved', 'permission_expired', 'permission_late_answered')";

function payloadOf(row: EventRow): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(row.payload);
    return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {};
  } catch {
    return {}; // an unreadable payload names no refusal
  }
}

function toolName(value: unknown): string {
  const name = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  if (!name) return 'unknown tool';
  return name.length > TOOL_NAME_MAX ? `${name.slice(0, TOOL_NAME_MAX)}…` : name;
}

/**
 * How many calls were refused to the mission, per tool, first refused first.
 *
 * Left out, because no tool was refused there: a form card (a question left
 * unanswered), a command the person chose to paste and run themselves, a card
 * that expired because the mission ended or its caller went away, and an
 * expired card the person allowed later.
 */
function refusedTools(missionId: string): Map<string, number> {
  const rows = dbApi.scanMissionEvents(missionId, { where: REFUSAL_EVENTS, order: 'ASC' }) as EventRow[];
  const events = rows.map((row) => ({ type: row.type, payload: payloadOf(row) }));
  const cardTools = new Map<unknown, unknown>();
  const allowedLate = new Set<unknown>();
  for (const { type, payload } of events) {
    if (type === 'permission_request') cardTools.set(payload.id, payload.tool_name);
    if (type === 'permission_late_answered' && payload.behavior === 'allow') allowedLate.add(payload.id);
  }
  const refused = new Map<string, number>();
  for (const { type, payload } of events) {
    const onCard = (type === 'permission_resolved' && payload.behavior === 'deny' && payload.choice !== 'paste')
      || (type === 'permission_expired' && payload.origin === 'auto_timeout' && !allowedLate.has(payload.id));
    if (!onCard && type !== 'permission_mode_refused' && type !== 'cross_project_write_refused') continue;
    // The events that settle a card carry its id only.
    const tool = payload.tool_name ?? cardTools.get(payload.id);
    if (typeof tool === 'string' && isFormCardTool(tool)) continue;
    const name = toolName(tool);
    refused.set(name, (refused.get(name) ?? 0) + 1);
  }
  return refused;
}

/** Why a mission that was refused tools cannot have its task closed for it, or null when none was. */
export function refusedToolsCloseRefusal(missionId: string): string | null {
  const refused = [...refusedTools(missionId)];
  if (!refused.length) return null;
  const total = refused.reduce((sum, [, count]) => sum + count, 0);
  const named = refused.slice(0, MAX_TOOLS_NAMED)
    .map(([name, count]) => (count > 1 ? `${name} (${count} times)` : name));
  const more = refused.length - named.length;
  return `${total} tool ${total === 1 ? 'call was' : 'calls were'} refused during the mission, so its work may be unfinished: `
    + `${named.join(', ')}${more > 0 ? `, and ${more} more` : ''}.`;
}
