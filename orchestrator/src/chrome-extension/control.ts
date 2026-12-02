/**
 * What the Chrome side panel's "control room" reads and answers: the person's
 * running missions, the Kanban tasks in progress or blocked, the latest
 * notifications, and the cards that wait for them (questions an agent asked,
 * tool permissions, commands to decide).
 *
 * Everything here is narrowed to ONE person, the owner behind the extension
 * token: a card is listed and answered only when its mission is theirs, even
 * for an administrator who could read more elsewhere. The reasons are written
 * for a small screen: no prompt, no tool output, no file content leaves the
 * daemon, only a short line saying what is asked.
 */
import { getAgent } from '../agent.js';
import { dbApi, type DbViewer, type MissionRow, type UserRow } from '../db.js';
import {
  getPending, listPending, questionKindOf, resolvePermission, type PermissionAnswer,
} from '../permissions.js';
import { decidePairRequest, listPairRequests } from './autopair.js';
import { taskProjectSlug } from '../task-project.js';
import { scopedDb } from '../users/scoped-db.js';
import {
  commandRequestView, offeredChoices, resolveCommandRequest,
} from '../plugins-bundled/terminal-web/command-requests.js';

const LIST_MAX = 50;
const TEXT_MAX = 300;
const COMMAND_MAX = 600;
const NOTIFICATIONS_MAX = 15;

const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const oneLine = (text: string, max = TEXT_MAX): string => clip(text.replace(/\s+/g, ' ').trim(), max);

export type ControlMission = {
  id: string;
  agent: string;
  title: string | null;
  /** `conversation` (typed by the person), `task` (Kanban), `delegated` (another agent's) or `routine`. */
  kind: 'conversation' | 'task' | 'delegated' | 'routine';
  started_at: number;
  /** A card of this mission waits for an answer. */
  waiting: boolean;
};
export type ControlTask = {
  id: string; title: string; agent: string; project: string | null;
  status: 'IN_PROGRESS' | 'BLOCKED'; blocked_reason: string | null; updated_at: number;
};
export type ControlNotification = {
  id: string; type: string; urgent: boolean; title: string; body: string | null; mission_id: string | null; created_at: number;
};

function kindOfMission(m: MissionRow & { origin?: string }): ControlMission['kind'] {
  if (m.routine_id) return 'routine';
  if (m.task_id) return 'task';
  if (m.parent_mission_id) return 'delegated';
  return 'conversation';
}

/** Missions of the person that are running now, tasks in progress or blocked, latest notifications. */
export function controlSnapshot(user: UserRow, viewer: DbViewer | null) {
  const scope = scopedDb(viewer);
  const waiting = new Set(listPending().map((p) => p.mission_id));
  const missions: ControlMission[] = scope.listMissions(100, undefined, 'running')
    .filter((m) => m.owner_user_id === user.id)
    .slice(0, LIST_MAX)
    .map((m) => ({
      id: m.id,
      agent: m.agent_name,
      // Never the brief: it can quote a secret, and a task's is a page long.
      title: oneLine(m.title ?? m.task_title ?? (kindOfMission(m) === 'conversation' ? m.mission : ''), 120) || null,
      kind: kindOfMission(m),
      started_at: m.started_at,
      waiting: waiting.has(m.id),
    }));

  const tasks: ControlTask[] = [];
  for (const status of ['IN_PROGRESS', 'BLOCKED'] as const) {
    for (const t of scope.listTasks(status)) {
      // Mirrors of external tickets never run; a task of another account is not ours to show.
      if (t.mirror || (t.owner_user_id !== null && t.owner_user_id !== user.id)) continue;
      let agent: ReturnType<typeof getAgent> = null;
      try { agent = getAgent(t.agent_name); } catch { agent = null; }
      tasks.push({
        id: t.id, title: oneLine(t.title, 160), agent: t.agent_name, project: taskProjectSlug(t, agent), status,
        blocked_reason: status === 'BLOCKED' && t.blocked_reason ? oneLine(t.blocked_reason) : null,
        updated_at: t.updated_at,
      });
    }
  }
  tasks.sort((a, b) => b.updated_at - a.updated_at);

  const notifications: ControlNotification[] = scope.listNotifications({ limit: 100 })
    .filter((n) => n.owner_user_id === user.id && n.dismissed_at === null && n.type !== 'action_required')
    .slice(0, NOTIFICATIONS_MAX)
    .map((n) => ({
      id: n.id, type: n.type, urgent: n.urgent === 1, title: oneLine(n.title, 160), body: n.body ? oneLine(n.body) : null,
      mission_id: n.mission_id, created_at: n.created_at,
    }));
  return { missions, tasks: tasks.slice(0, LIST_MAX * 2), notifications };
}

// ── Cards that wait for the person ─────────────────────────────────────────

export type QuestionItem = {
  question: string; header: string | null; multi: boolean; placeholder: string | null;
  options: Array<{ label: string; description: string | null }>;
};
export type PendingCard = {
  /** The id to answer with. */
  id: string;
  /** `question`: answered with `answers`; `permission` and `command`: allowed or denied; `plan`: only the app can answer. */
  kind: 'question' | 'permission' | 'command' | 'plan';
  mission_id: string;
  agent: string;
  created_at: number;
  /** Auto-deny deadline (epoch ms), when the card has one. */
  expires_at: number | null;
  message?: string;
  questions?: QuestionItem[];
  tool_name?: string;
  /** One line saying what the tool would do: its command, file or address. */
  detail?: string;
  choices?: Array<'allow' | 'deny'>;
  note?: string | null;
  project?: string | null;
};

/** The one line of a tool input that says what it acts on. Never the whole input (file contents, big diffs). */
export function inputDetail(input: unknown): string | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const o = input as Record<string, unknown>;
  for (const key of ['command', 'file_path', 'path', 'url', 'pattern', 'query']) {
    const v = o[key];
    if (typeof v === 'string' && v.trim()) return oneLine(v, COMMAND_MAX);
  }
  return undefined;
}

function questionsOf(input: unknown): QuestionItem[] {
  const list = (input as { questions?: unknown }).questions;
  if (!Array.isArray(list)) return [];
  return list.map((q) => {
    const r = q as Record<string, unknown>;
    const options = Array.isArray(r.options) ? r.options : [];
    return {
      question: String(r.question ?? ''),
      header: typeof r.header === 'string' ? r.header : null,
      multi: r.multiSelect === true,
      placeholder: typeof r.placeholder === 'string' ? r.placeholder : null,
      options: options.map((o) => {
        const opt = o as Record<string, unknown>;
        return { label: String(opt.label ?? ''), description: typeof opt.description === 'string' ? opt.description : null };
      }),
    };
  });
}

const owns = (user: UserRow, missionId: string): boolean => dbApi.getMission(missionId)?.owner_user_id === user.id;

/** Every card waiting on this person, oldest first. */
export function pendingCards(user: UserRow): PendingCard[] {
  const cards: PendingCard[] = [];
  for (const p of listPending()) {
    if (!owns(user, p.mission_id)) continue;
    const expires = p.timeout_ms > 0 ? p.created_at + p.timeout_ms : null;
    const base = { id: p.id, mission_id: p.mission_id, agent: p.agent, created_at: p.created_at, expires_at: expires };
    if (p.tool_name === 'ask_user') {
      const kind = questionKindOf(p);
      if (kind === 'question') {
        const message = (p.input as { message?: unknown }).message;
        cards.push({ ...base, kind: 'question', questions: questionsOf(p.input), ...(typeof message === 'string' && message.trim() ? { message: clip(message.trim(), 1_000) } : {}) });
      } else if (kind === 'series_plan') {
        cards.push({ ...base, kind: 'plan' });
      }
      continue;
    }
    const offered = p.choices ?? ['allow', 'deny'];
    cards.push({
      ...base, kind: 'permission', tool_name: p.tool_name, detail: inputDetail(p.input),
      // A wider Allow ("always") and "paste" are the owner's gestures in the app: here, once or never.
      choices: (['allow', 'deny'] as const).filter((c) => offered.includes(c)),
    });
  }
  // A Chrome profile asking to pair: shown as a permission card (Allow / Deny), which the panel already draws.
  for (const r of listPairRequests()) {
    cards.push({
      id: `pair:${r.id}`, kind: 'permission', mission_id: '', agent: 'Timon', created_at: r.created_at, expires_at: r.expires_at,
      tool_name: 'Pair a Chrome profile', detail: oneLine(`The Chrome profile "${r.label}" asks to connect to Timon on this computer.`, COMMAND_MAX), choices: ['allow', 'deny'],
    });
  }
  for (const row of dbApi.listCommandRequests({ ownerUserId: user.id, status: 'pending', limit: LIST_MAX })) {
    const view = commandRequestView(row, offeredChoices(row));
    cards.push({
      id: row.id, kind: 'command', mission_id: row.mission_id, agent: row.agent, created_at: row.created_at, expires_at: null,
      detail: oneLine(row.command, COMMAND_MAX), note: row.note, project: row.project,
      choices: (['allow', 'deny'] as const).filter((c) => view.choices.includes(c)),
    });
  }
  return cards.sort((a, b) => a.created_at - b.created_at);
}

export type AnswerValue = string | string[] | { choice?: string; choices?: string[]; text: string };
export type Answer =
  | { decision: 'deny' }
  | { decision: 'allow'; answers?: Record<string, AnswerValue> };
export type AnswerOutcome =
  | { ok: true }
  | { ok: false; status: number; code: string; message: string };

const gone: AnswerOutcome = { ok: false, status: 404, code: 'card_gone', message: 'This card was already answered or has expired.' };

/**
 * Checks the answers of a question form against what the card offered, then
 * builds them the way the app does (`buildAskAnswers`): keyed by the question's
 * text, a bare label unless the person typed beside the pick.
 */
export function checkAnswers(questions: QuestionItem[], given: Record<string, AnswerValue> | undefined): { answers: Record<string, AnswerValue> } | { error: string } {
  if (!given) return { error: 'answers are required' };
  const answers: Record<string, AnswerValue> = {};
  for (const q of questions) {
    const value = given[q.question];
    const labels = new Set(q.options.map((o) => o.label));
    const free = q.options.length === 0;
    let picked: string[] = [];
    let text = '';
    if (typeof value === 'string') { if (free) text = value; else picked = [value]; }
    else if (Array.isArray(value)) picked = value;
    else if (value && typeof value === 'object') { text = value.text; picked = value.choices ?? (value.choice ? [value.choice] : []); }
    text = text.trim();
    picked = picked.filter((l) => l !== '');
    if (picked.some((l) => !labels.has(l))) return { error: `an option of "${oneLine(q.question, 48)}" was not offered` };
    if (!q.multi && picked.length > 1) return { error: `"${oneLine(q.question, 48)}" takes one option` };
    if (free ? text === '' : picked.length === 0 && text === '') return { error: `"${oneLine(q.question, 48)}" has no answer` };
    if (free) answers[q.question] = text;
    else if (q.multi) answers[q.question] = text ? (picked.length ? { choices: picked, text } : { text }) : picked;
    else answers[q.question] = text ? (picked.length ? { choice: picked[0]!, text } : { text }) : picked[0] ?? '';
  }
  return { answers };
}

/** Answers one of THIS person's cards: the same mechanisms as the app (`resolvePermission`, `resolveCommandRequest`). */
export function answerCard(user: UserRow, id: string, answer: Answer): AnswerOutcome {
  if (id.startsWith('pair:')) return decidePairRequest(id.slice(5), user.id, answer.decision === 'allow', '') ? { ok: true } : gone;
  const pending = getPending(id);
  if (pending) {
    // A foreign card answers like a missing one: its existence is not this person's to learn.
    if (!owns(user, pending.mission_id)) return gone;
    let decision: PermissionAnswer;
    let origin: 'ui_form_submit' | 'ui_form_cancel' | 'ui_card_allow' | 'ui_card_deny';
    if (pending.tool_name === 'ask_user') {
      if (questionKindOf(pending) !== 'question') {
        return { ok: false, status: 409, code: 'card_app_only', message: 'This form is answered in the Timon app.' };
      }
      if (answer.decision === 'deny') {
        decision = { behavior: 'deny', message: 'The user dismissed the question without answering.' };
        origin = 'ui_form_cancel';
      } else {
        const checked = checkAnswers(questionsOf(pending.input), answer.answers);
        if ('error' in checked) return { ok: false, status: 400, code: 'answers_invalid', message: checked.error };
        decision = { behavior: 'allow', updatedInput: { answers: checked.answers } };
        origin = 'ui_form_submit';
      }
    } else {
      if (answer.decision === 'allow' && pending.choices && !pending.choices.includes('allow')) {
        return { ok: false, status: 400, code: 'choice_not_offered', message: 'This card does not offer Allow.' };
      }
      decision = answer.decision === 'allow' ? { behavior: 'allow' } : { behavior: 'deny', message: 'The user refused this action from the Chrome side panel.' };
      origin = answer.decision === 'allow' ? 'ui_card_allow' : 'ui_card_deny';
    }
    const ok = resolvePermission(id, decision, origin, { kind: 'user', id: user.id });
    return ok ? { ok: true } : gone;
  }
  const row = dbApi.getCommandRequest(id);
  if (!row || row.owner_user_id !== user.id) return gone;
  // Pasting types into the owner's own terminal: a gesture of the browser tab that has it, not of this panel.
  const outcome = resolveCommandRequest(row.id, answer.decision, 'chrome_extension');
  if (outcome.ok) return { ok: true };
  if (outcome.error === 'not_offered') return { ok: false, status: 400, code: 'choice_not_offered', message: 'This choice is not offered for this command.' };
  return gone;
}

/** Whether a bus event may change what this person's control room shows (a hint to refetch, never data). */
export function touchesControl(user: UserRow, ev: { kind: string; missionId?: string; type?: string; ownerUserId?: string | null }): boolean {
  switch (ev.kind) {
    case 'notifications_changed':
    case 'mission_started':
      return ev.ownerUserId === user.id;
    case 'mission_complete':
      return !!ev.missionId && owns(user, ev.missionId);
    case 'event':
      return typeof ev.type === 'string' && CARD_EVENTS.test(ev.type) && !!ev.missionId && owns(user, ev.missionId);
    case 'task_started': case 'task_done': case 'task_blocked': case 'task_unblocked': case 'task_updated': case 'task_created': case 'task_deleted':
      return true;
    default:
      return false;
  }
}

const CARD_EVENTS = /^(permission_(request|resolved|expired)|command_request(_resolved)?)$/;
