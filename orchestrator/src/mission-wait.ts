/**
 * When a delegated mission reports to its pilot.
 *
 * - DEBT. The mission owes one return from the moment its pilot's input opens a
 *   turn (`missions.return_owed`). Queuing the return settles it, and so does a
 *   stop of the scope. A person's turn, an idle reap, a restart or reading the
 *   inbox never does. An input from the daemon or from another agent counts as
 *   the pilot's. The results of the mission's own work continue the conversation
 *   that asked for them (`asked_by`, `turnOpensDebt`). An instruction of the pilot itself
 *   opens the debt even in the middle of a person's turn (`instructedByPilot`), and
 *   its reply to a return is one.
 * - SILENT. While it owes a return and awaits something (`missionWaitingFor`),
 *   nothing leaves, except on a crash, a kill or an exhausted quota.
 * - DUE. It owes a return, awaits nothing and has no open turn: one return
 *   leaves, whichever event made it due. It carries the last text only when that
 *   turn served the pilot (`turnAsker`): an answer to a person, or about work a
 *   person asked for, is private, and so is one that nothing attributes.
 * - NO DEBT. Nothing leaves, unless the agent declares an outcome.
 * - DECLARED (`missions.outcome`). What the agent says of its job leaves at the
 *   end of the turn, even one a person opened, in place of the text. `done` waits
 *   for the work still awaited, `blocked` and `needs_decision` do not: the job is
 *   then STUCK, and the results still to come open a new debt, unless a person
 *   asked for them. The last declaration wins, and a new
 *   instruction of the pilot cancels it, even one read among other messages.
 * - NO CONCLUSION. Two silences would last for ever, so `QUIET_MS` bounds them. A
 *   request somebody took out of the inbox without a turn to answer it in is no
 *   longer awaited. A stuck job that a person took further, and that went quiet
 *   without a new outcome, is reported once.
 * - SETTLED CHILD. A child is no longer awaited once its return is queued, its
 *   turn is closed, and it has neither an open request nor an unread answer.
 *   A child that reported a crash is settled whatever it left behind.
 *
 * Everything is read from the database, so the rule survives a restart.
 */
import { db, dbApi, setAskerReader, type AskedBy, type MissionOutcome, type MissionRow, type TaskStatus } from './db.js';
import { isHumanInput, isTurnInput, WAKE_SENDER, type UserEventOrigin } from './user-origin.js';
import { isChromeOrigin } from './chrome-extension/origin.js';
import { isPluginOwner } from './users/api-tokens.js';

/** `missions.return_owed`. BROKEN: nothing is owed either, the pilot was told
 *  that the job broke down while some of its work may still be running. STUCK: the
 *  agent told its pilot that the job is blocked or needs a decision, so it is not over. */
export const RETURN_OWED = 1;
export const RETURN_BROKEN = -1;
export const RETURN_STUCK = 2;

/** How long a job stays quiet before Timon speaks for it. Three idle reaps: a
 *  person who reads and answers, or a slow correspondent, is not cut short. Counted
 *  from dates in the database, so a restart does not start it over. */
export const QUIET_MS = 30 * 60_000;

type ReturnState = {
  owed: boolean;
  /** What the agent declared about its job. */
  outcome: MissionOutcome | null;
  /** The agent answered its pilot itself during this turn. */
  answered: boolean;
  inTurn: boolean;
  waiting: boolean;
  /** A crash, a kill or an exhausted quota. */
  broken: boolean;
};

/** `hold` keeps the debt for a later event, `none` has nothing to report. */
export function returnVerdict(state: ReturnState): 'none' | 'hold' | 'send' {
  if (!state.owed && !state.outcome) return 'none';
  if (state.inTurn) return 'hold';
  if (state.outcome && state.outcome !== 'done') return 'send';
  if (state.waiting) return state.broken ? 'send' : 'hold';
  return state.answered && !state.outcome ? 'none' : 'send';
}

type WaitSnapshot = {
  tasks: readonly { id: string; status: TaskStatus }[];
  children: readonly {
    id: string;
    reported: boolean;
    /** Its turn is open. */
    working: boolean;
    /** It has an open request or an unread answer: another turn will follow. */
    asking: boolean;
    waiting: boolean;
  }[];
  requests: readonly { id: string; answered: boolean }[];
  pendingReturns: readonly string[];
};

export type MissionWaitReason = { kind: 'task' | 'mission' | 'request' | 'return'; id: string };

/** A return queued while the pilot was busy still needs a turn. Otherwise
 *  the pilot can report twice, just before and just after reading it. */
export function missionWaitReasons(snapshot: WaitSnapshot): MissionWaitReason[] {
  const reasons: MissionWaitReason[] = [];
  for (const task of snapshot.tasks) {
    if (task.status === 'PENDING' || task.status === 'IN_PROGRESS') reasons.push({ kind: 'task', id: task.id });
  }
  for (const child of snapshot.children) {
    if (child.working || child.asking || (!child.reported && child.waiting)) reasons.push({ kind: 'mission', id: child.id });
  }
  for (const request of snapshot.requests) {
    if (!request.answered) reasons.push({ kind: 'request', id: request.id });
  }
  for (const id of snapshot.pendingReturns) reasons.push({ kind: 'return', id });
  return reasons;
}

const inputs = db.prepare(`SELECT type, payload FROM events
  WHERE mission_id = ? AND id > ? AND id < ? AND type IN ('user', 'turn_interrupted') ORDER BY id`);

/** `person` typed or said it, `results` bring back work the mission started,
 *  `job` is everything else: its pilot, another agent, the daemon. */
export type TurnOpener = 'person' | 'results' | 'job';

/** `askers`: whom the turn serves, one for each message that opened it. Results
 *  carry the asker of the work they report, null when nothing recorded it. */
type Turn = { opener: TurnOpener; askers: readonly (AskedBy | null)[] };
const JOB: Turn = { opener: 'job', askers: ['pilot'] };

/** A retry continues the original input. Tool results and nested prompts
 *  can also appear as user events, even hundreds of times in a long turn. */
function windowTurn(missionId: string, after: number, before: number): Turn | null {
  let messageIds: unknown;
  let found = false;
  for (const row of inputs.iterate(missionId, after, before) as Iterable<{ type: string; payload: string }>) {
    let payload: unknown;
    try { payload = JSON.parse(row.payload); } catch { continue; }
    // Older delegated launches passed the brief on the command line.
    // Their first persisted input may be the instruction after a steer.
    if (row.type === 'turn_interrupted') return null;
    if (!isTurnInput(payload) || payload.origin?.turn_retry !== undefined) continue;
    if (isHumanInput(payload) || isChromeOrigin(payload.origin)) return { opener: 'person', askers: ['person'] };
    messageIds = payload.origin?.message_ids;
    found = true;
    break;
  }
  if (!found) return null;
  if (!Array.isArray(messageIds) || messageIds.length === 0) return JOB;
  return { opener: bringsOwnResults(messageIds) ? 'results' : 'job', askers: askersOf(missionId, messageIds) };
}

function lastTurn(missionId: string, end: number | undefined, counts: (turn: Turn) => boolean): Turn {
  let window = dbApi.turnInputBounds(missionId, end);
  for (;;) {
    const turn = windowTurn(missionId, window.after, window.before);
    if (turn && counts(turn)) return turn;
    if (window.after < 0) return JOB;
    window = dbApi.turnInputBounds(missionId, window.after);
  }
}

/** Who opened the mission's last turn? A turn with no input of its own (a
 *  background job that ended, a change of provider) continues the conversation
 *  of the turn before it. */
export function turnOpener(missionId: string): TurnOpener {
  return lastTurn(missionId, undefined, () => true).opener;
}

/** One answer for work that serves several: a person's part makes it private. */
export function sharedAsker(askers: readonly (AskedBy | null)[]): AskedBy | null {
  if (askers.includes('person')) return 'person';
  return askers.length > 0 && askers.every((asker) => asker === 'pilot') ? 'pilot' : null;
}

/** Whom does the last turn serve, or the one that ended at `end`? Its text may
 *  reach the pilot only on `pilot`: null says that nothing recorded it. */
export function turnAsker(missionId: string, end?: number): AskedBy | null {
  return sharedAsker(lastTurn(missionId, end, () => true).askers);
}
setAskerReader(turnAsker);

/** Is some of the last turn the pilot's work? Results continue the conversation
 *  that asked for them. Those that do not know it are taken for the conversation
 *  they come after, as before `asked_by`. */
export function worksForPilot(missionId: string): boolean {
  const personal = (turn: Turn) => turn.askers.every((asker) => asker === 'person');
  const turn = lastTurn(missionId, undefined, (t) => t.opener !== 'results' || t.askers.includes('pilot') || personal(t));
  return turn.askers.includes('pilot') || (turn.opener === 'job' && !personal(turn));
}

/** Does the last turn open a debt? After a crash report the results of what the
 *  job left behind do not. After a normal return nothing was awaited: a result
 *  then comes from work somebody resumed, and the pilot has yet to hear of it.
 *  So are the results of a stuck job, unless a person asked for them. */
export function turnOpensDebt(m: Pick<MissionRow, 'id' | 'return_owed'>): boolean {
  if (m.return_owed === RETURN_BROKEN && turnOpener(m.id) === 'results') return false;
  return worksForPilot(m.id);
}

/** Did the mission's pilot write this input? It is a new instruction whoever
 *  opened the turn it lands in, even sent as a reply to the mission's return. Its
 *  answer to a question the mission asked is not. A digest of several senders
 *  carries the name of none, so its messages tell. */
export function instructedByPilot(m: Pick<MissionRow, 'parent_agent'>, origin: UserEventOrigin | null | undefined): boolean {
  if (!m.parent_agent || !origin || origin.turn_retry !== undefined) return false;
  if (origin.message_ids?.length) return !!pilotInstructions.get(JSON.stringify(origin.message_ids), m.parent_agent, WAKE_SENDER);
  return origin.from?.toLowerCase() === m.parent_agent.toLowerCase();
}

/** Does the mission owe its pilot a return? A row from before `return_owed`
 *  has no debt on record, so the opener of its last turn tells. */
export function owesReturn(m: Pick<MissionRow, 'id' | 'return_owed' | 'return_notified'>): boolean {
  return m.return_owed === RETURN_OWED || (m.return_owed === 0 && !m.return_notified && worksForPilot(m.id));
}

// Walk upwards from live tasks using the status and primary key indexes.
// Current pipelines copy the creator. Older follow-ups may only name their
// parent, verification root or dependency. UNION bounds malformed cycles.
const taskOwners = db.prepare(`
  WITH RECURSIVE lineage(id, status, ancestor) AS (
    SELECT id, status, id FROM tasks WHERE status IN ('PENDING', 'IN_PROGRESS') AND mirror = 0
    UNION
    SELECT l.id, l.status, COALESCE(t.parent_task_id, t.verification_root_id,
      CASE WHEN t.type IN ('review', 'merge', 'doc') AND json_valid(t.deps) THEN json_extract(t.deps, '$[0]') END)
    FROM lineage l JOIN tasks t ON t.id = l.ancestor
    WHERE t.creator_mission_id IS NULL
  )
  SELECT l.id, l.status, t.creator_mission_id AS mission FROM lineage l JOIN tasks t ON t.id = l.ancestor
  WHERE t.creator_mission_id IN (SELECT value FROM json_each(?))
`);
type OwnedTask = WaitSnapshot['tasks'][number] & { mission: string };
const tasksOwnedBy = (missionIds: readonly string[]) => taskOwners.all(JSON.stringify(missionIds)) as OwnedTask[];

// Marked read (`timon msg pick` outside a mission, a plugin's `messages.pick`), but
// no turn ever received it: nobody is known to be working on an answer. One that
// comes all the same opens a turn of its own.
const ABANDONED = `(q.status = 'picked' AND q.picked_at < ?
  AND NOT EXISTS (SELECT 1 FROM agent_request_deliveries d WHERE d.request_id = q.id))`;

const requests = db.prepare(`
  SELECT q.id, ${ABANDONED} AS abandoned, EXISTS (
    SELECT 1 FROM agent_messages r WHERE r.in_reply_to = q.id AND r.kind = 'response'
      AND r.from_agent = q.to_agent AND r.to_agent = q.from_agent AND r.owner_user_id IS q.owner_user_id
  ) AS answered
  FROM agent_messages q WHERE q.from_mission = ? AND q.kind = 'request' AND q.status IN ('pending', 'picked')
    AND NOT EXISTS (SELECT 1 FROM agent_request_deliveries d WHERE d.request_id = q.id AND d.settled_at IS NOT NULL)
`);
const sentRequests = (missionId: string) =>
  requests.all(Date.now() - QUIET_MS, missionId) as { id: string; abandoned: number; answered: number }[];
const openRequests = (missionId: string): { id: string; answered: boolean }[] =>
  sentRequests(missionId).filter(({ abandoned }) => !abandoned).map(({ id, answered }) => ({ id, answered: !!answered }));

/** Did the mission ask something that nobody will answer? */
export function hasAbandonedRequest(missionId: string): boolean {
  return sentRequests(missionId).some(({ abandoned, answered }) => !!abandoned && !answered);
}

const lastEvent = db.prepare('SELECT timestamp FROM events WHERE mission_id = ? ORDER BY id DESC LIMIT 1').pluck();

/** A person continued a stuck job, and it has been quiet since. The pilot still
 *  believes what it was told before that turn. */
export function leftWithoutConclusion(m: Pick<MissionRow, 'id' | 'return_owed' | 'return_notified' | 'started_at'>): boolean {
  return m.return_owed === RETURN_STUCK && !m.return_notified
    && ((lastEvent.get(m.id) as number | undefined) ?? m.started_at) < Date.now() - QUIET_MS;
}

// `?` is WAKE_SENDER.
const WORK_REPORT = `(kind = 'notification' AND CASE WHEN json_valid(payload) THEN
  json_extract(payload, '$.kind') IN ('mission_complete', 'task_closed')
  OR (from_agent = ? AND json_extract(payload, '$.kind') = 'wake_recap') END)`;

// Any message can be replied to. The pilot that replies to a return, or to an answer
// it was given, says what to do next: only its reply to a question of the mission is an answer.
const PILOT_FOLLOW_UP = `(EXISTS (SELECT 1 FROM missions pilots WHERE pilots.id = agent_messages.to_mission
    AND pilots.parent_agent = agent_messages.from_agent COLLATE NOCASE)
  AND NOT EXISTS (SELECT 1 FROM agent_messages asked WHERE asked.id = agent_messages.in_reply_to AND asked.kind = 'request'))`;

// What work a mission started sends back to it.
const OWN_RESULT = `((kind = 'response' AND in_reply_to IS NOT NULL AND NOT ${PILOT_FOLLOW_UP}) OR ${WORK_REPORT})`;

// Every correlated reply opens a turn, the pilot's instruction included: a return
// that left just before that turn would be followed by a second one.
const pendingReturns = db.prepare(`
  SELECT id, kind FROM agent_messages WHERE to_mission = ? AND status = 'pending'
    AND id NOT LIKE 'workflow-report:%' AND ((kind = 'response' AND in_reply_to IS NOT NULL) OR ${WORK_REPORT})
`);
const unreadReturns = (missionId: string): { id: string; kind: string }[] =>
  pendingReturns.all(missionId, WAKE_SENDER) as { id: string; kind: string }[];

const ownResults = db.prepare(`
  SELECT COUNT(*) FROM agent_messages WHERE id IN (SELECT value FROM json_each(?)) AND ${OWN_RESULT}
`).pluck();

// A notification in plain text makes OWN_RESULT null, hence `IS NOT TRUE`.
const pilotInstructions = db.prepare(`
  SELECT 1 FROM agent_messages WHERE id IN (SELECT value FROM json_each(?))
    AND from_agent = ? COLLATE NOCASE AND ${OWN_RESULT} IS NOT TRUE LIMIT 1
`).pluck();

function bringsOwnResults(messageIds: readonly unknown[]): boolean {
  return messageIds.length > 0 && ownResults.get(JSON.stringify(messageIds), WAKE_SENDER) === messageIds.length;
}

// An answer serves whoever asked the question. Any other message is new work for the
// pilot, except from an agent this mission started: it speaks of the work it was given.
const messageAskers = db.prepare(`
  SELECT CASE
    WHEN read.own AND read.kind = 'response' THEN (SELECT asked.asked_by FROM agent_messages asked WHERE asked.id = read.in_reply_to)
    WHEN read.own THEN read.asked_by
    WHEN child.id IS NOT NULL THEN COALESCE(child.asked_by, (SELECT t.asked_by FROM tasks t WHERE t.id = child.task_id))
    ELSE 'pilot' END
  FROM (SELECT *, ${OWN_RESULT} AS own FROM agent_messages WHERE id IN (SELECT value FROM json_each(?))) read
    LEFT JOIN missions child ON child.id = read.from_mission AND child.parent_mission_id = ?
`).pluck();

function askersOf(missionId: string, messageIds: readonly unknown[]): (AskedBy | null)[] {
  const found = messageAskers.all(WAKE_SENDER, JSON.stringify(messageIds), missionId) as (AskedBy | null)[];
  // A message that is gone tells nothing.
  return found.length < new Set(messageIds).size ? [...found, null] : found;
}

const reportedOnce = db.prepare(`SELECT 1 FROM agent_messages WHERE from_mission = ? AND to_agent = ? COLLATE NOCASE
  AND kind = 'notification' LIMIT 1`).pluck();
const messagesFrom = db.prepare(`SELECT asked_by FROM agent_messages
  WHERE id IN (SELECT value FROM json_each(?)) AND from_agent = ? COLLATE NOCASE`).pluck();

/** Whom does the job serve once its pilot gave this instruction? The pilot's own
 *  turn tells. Whatever a job still owes stays in its one return, a person's part included. */
export function askerAfter(m: MissionRow, origin: UserEventOrigin | null | undefined): AskedBy | null {
  const sender = origin?.mission_id ?? m.parent_mission_id;
  const asked = origin?.message_ids?.length
    ? messagesFrom.all(JSON.stringify(origin.message_ids), m.parent_agent) as (AskedBy | null)[]
    : [sender ? turnAsker(sender) : null];
  const settled = m.return_owed !== RETURN_OWED && !!reportedOnce.get(m.id, m.parent_agent);
  return sharedAsker(settled ? asked : [m.asked_by, ...asked]);
}

/** A process stays `running` between turns. Between the stop of a steered turn
 *  and its instruction, the turn is closed on paper only. */
export function missionInTurn(m: Pick<MissionRow, 'id' | 'status'>): boolean {
  return m.status === 'queued' || (m.status === 'running'
    && (dbApi.missionTurnOpen(m.id) || dbApi.lastTurnAwaitsReplay(m.id) || dbApi.missionAwaitsSteer(m.id)));
}

// A busy pilot can have hundreds of task missions with long briefs.
// Task status already accounts for them. Placement alone promises no return.
type Child = Pick<MissionRow, 'id' | 'status' | 'return_notified' | 'return_owed' | 'owner_user_id'>;
const delegations = db.prepare(`
  SELECT id, status, return_notified, return_owed, owner_user_id FROM missions
  WHERE parent_mission_id = ? AND parent_agent IS NOT NULL AND parent_agent <> agent_name
    AND task_id IS NULL AND workflow_node_id IS NULL
`);

function childState(child: Child, seen: Set<string>): WaitSnapshot['children'][number] {
  const state = { id: child.id, reported: false, working: false, asking: false, waiting: false };
  // Its return must reach this inbox first, whichever row a sweep visits first.
  if (child.return_owed === RETURN_OWED) return { ...state, waiting: true };
  if (child.return_owed === RETURN_BROKEN) return { ...state, reported: true };
  const working = missionInTurn(child) && worksForPilot(child.id);
  // A stuck child reports again when the rest of its work comes in.
  if (owesReturn(child) || child.return_owed === RETURN_STUCK) {
    return { ...state, working, waiting: !working && missionWaitingFor(child.id, seen).length > 0 };
  }
  // A person's turn cleared the flag: what the child does now is between them.
  const asking = !!child.return_notified && (openRequests(child.id).some((request) => !request.answered)
    || unreadReturns(child.id).some((message) => message.kind === 'response'));
  return { ...state, reported: true, working, asking };
}

/** Derive every wait from durable rows. A child may itself be waiting
 *  between turns, even after its idle process has been reaped. */
export function missionWaitingFor(missionId: string, seen = new Set<string>()): MissionWaitReason[] {
  if (seen.has(missionId)) return [];
  seen.add(missionId);
  return missionWaitReasons({
    tasks: tasksOwnedBy([missionId]),
    children: (delegations.all(missionId) as Child[])
      .filter((child) => !isPluginOwner(child.owner_user_id))
      .map((child) => childState(child, seen)),
    requests: openRequests(missionId),
    pendingReturns: unreadReturns(missionId).map((message) => message.id),
  });
}

// Most missions of a list started nothing and wrote to nobody.
const withOtherWaits = db.prepare(`
  SELECT value FROM json_each(?) WHERE EXISTS (SELECT 1 FROM missions WHERE parent_mission_id = value AND parent_agent IS NOT NULL)
    OR EXISTS (SELECT 1 FROM agent_messages WHERE from_mission = value AND kind = 'request' AND status IN ('pending', 'picked'))
    OR EXISTS (SELECT 1 FROM agent_messages WHERE to_mission = value AND status = 'pending')
`).pluck();

/** `missionWaitingFor` for a list: one read for all the tasks, then only the missions
 *  that can wait for anything else are looked at one by one. */
export function missionsWaitingFor(missionIds: readonly string[]): Map<string, MissionWaitReason[]> {
  const waits = new Map<string, MissionWaitReason[]>();
  for (const task of tasksOwnedBy(missionIds)) {
    const reasons = missionWaitReasons({ tasks: [task], children: [], requests: [], pendingReturns: [] });
    if (reasons.length) waits.set(task.mission, [...(waits.get(task.mission) ?? []), ...reasons]);
  }
  for (const id of withOtherWaits.all(JSON.stringify(missionIds)) as string[]) waits.set(id, missionWaitingFor(id));
  return waits;
}
