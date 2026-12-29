/**
 * The card that switches on a routine an agent set up, in the conversation it
 * was set up in ("Turn on" / "Not now").
 *
 * It lifts nothing: an agent's routine is still saved switched off, and only a
 * person switches it on. The card is the shared proposal mechanism
 * (`settings/layout-proposals.ts`, the one of `widgets_propose` and of a script
 * trigger), whose resolve route answers a person's session alone: neither the
 * daemon token nor a mission's token gets through, and another account's card
 * reads as missing. The click is then judged with that person's own rights, as
 * the Triggers page's switch is.
 *
 * What runs is what was shown: the card stores the routine as it was, whole,
 * and the click compares it with the routine as it is, inside the transaction
 * that claims the card. Anything edited in between refuses the click.
 *
 * A mission nobody watches gets no card: the routine waits in the Triggers page.
 */
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import type { ApiErrorBody } from '../../../orchestrator/src/api-error.js';
import type { RoutineRow } from '../../../orchestrator/src/db.js';
import type { LayoutProposalStatus } from '../../../orchestrator/src/system-api/proposals.js';
import { timon } from './timon.js';

const ROUTINE_ACTIVATION_KIND = 'routine-activation';

/** What an agent reads when its routine waits on a card. */
export const ROUTINE_ON_CARD = 'Saved switched off. A card in this conversation shows it to the user with "Turn on" and '
  + '"Not now": it runs only once they click, and their decision comes back to you as a message. Do not create it again, '
  + 'do not ask again in text, and do not say it already runs. End your turn, or carry on with something else.';

/** What the routes decide for every write of a routine, handed over so the click obeys the same rules. */
export type ActivationRules = {
  /** The permissions switching one on asks for. */
  permissions: readonly string[];
  visible: (req: Request, row: RoutineRow) => boolean;
  /** Why this caller may not leave `row` running, as on `PUT /api/routines/:id`. */
  refusal: (req: Request, row: RoutineRow) => ApiErrorBody | null;
};

/**
 * The routine as the card shows it: everything its tasks are made of, and the
 * clock its hours are read on. The keys keep this order, so two of them compare
 * as text; a card drawn before a field existed no longer matches, which refuses.
 */
function shownRoutine(row: RoutineRow) {
  const extras = timon.routines.routineTaskExtras(row);
  return {
    routineId: row.id,
    name: row.name,
    agent: row.agent_name,
    prompt: row.prompt,
    taskType: row.task_type,
    cron: row.cron_expr,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    project: row.project,
    strictAgent: row.strict_agent === 1,
    skills: extras.extraSkills,
    mcpServers: extras.extraMcpServers,
    tools: extras.extraAllowedTools,
  };
}

type Problem = { code: string; message: string };

/** The routine a card may switch on right now for this person, or why it may not. */
function judge(rules: ActivationRules, payload: unknown, req: Request): { problems: Problem[] } | { row: RoutineRow } {
  const problem = (code: string, message: string) => ({ problems: [{ code, message }] });
  if (!timon.identity.isPersonAuth(req.auth)) return problem('forbidden', 'only a person switches a routine on');
  const id = payload && typeof payload === 'object' ? (payload as { routineId?: unknown }).routineId : null;
  const row = typeof id === 'string' ? timon.routines.get(id) : null;
  if (!row || !rules.visible(req, row)) return problem('routine_gone', 'this routine no longer exists');
  if (JSON.stringify(payload) !== JSON.stringify(shownRoutine(row))) {
    return problem('routine_changed', 'this routine changed since the card was shown');
  }
  const refused = rules.refusal(req, row);
  return refused ? problem('policy_refused', refused.error) : { row };
}

function reply(status: LayoutProposalStatus, detail: string | null): string {
  if (status === 'applied') return `The user turned the routine on: ${detail ?? 'it runs at its next time'}. Do not create it again.`;
  if (status === 'dismissed') {
    return 'The user chose "Not now": the routine stays saved, switched off, and they can switch it on in the Triggers page. '
      + 'Do not propose it again unless they ask for it.';
  }
  return ROUTINE_ON_CARD;
}

export function registerActivationCard(rules: ActivationRules): void {
  timon.proposals.registerKind(ROUTINE_ACTIVATION_KIND, {
    label: 'routine',
    tool: 'routine_create',
    authorize: (req) => rules.permissions
      .filter((permission) => !timon.identity.requestHasPermission(req, permission))
      .map((permission) => ({ code: 'forbidden', message: permission })),
    revalidate: (payload, _owner, req) => {
      const judged = judge(rules, payload, req);
      return 'problems' in judged ? judged.problems : [];
    },
    // Judged again inside the claim: nothing can be edited between this check and the switch.
    applyOnServer: (_card, payload, req) => {
      const judged = judge(rules, payload, req);
      if ('problems' in judged) return judged;
      const row = timon.routines.updateRoutine(judged.row.id, { enabled: true });
      return {
        detail: `"${row.name}", on the schedule ${row.cron_expr}`,
        after: () => {
          timon.automations.emitAutomationEvent({ kind: 'routine_updated', row, origin: timon.automations.automationOriginOf(req) });
          timon.identity.auditRequest(req, 'routine.activated_from_card', row.id);
        },
      };
    },
    reply,
    prefix: '[routine]',
  });
}

/** Cards of one routine in this conversation, newest first. */
function routineCards(ownerUserId: string, missionId: string, routineId: string, status?: LayoutProposalStatus) {
  return timon.proposals.listByKind(ROUTINE_ACTIVATION_KIND, { ownerUserId, status, limit: 500 })
    .filter((card) => card.mission_id === missionId)
    .map((card) => timon.proposals.view(card))
    .filter(({ payload }) => (payload as { routineId?: unknown } | null)?.routineId === routineId);
}

/** Whether the calling mission already asked its person about this routine, and waits. */
export function awaitsActivation(req: Request, routineId: string): boolean {
  const owner = req.auth?.user;
  const missionId = req.auth?.missionId;
  return !!owner && !!missionId && routineCards(owner.id, missionId, routineId, 'pending').length > 0;
}

/** The calling mission and its account while a person is in front of it; null for a Kanban task, a routine, a wake or a sub-mission. */
function watchedMission(req: Request) {
  const owner = req.auth?.user ?? null;
  const missionId = req.auth?.missionId;
  if (!owner || !missionId || timon.missions.attended(missionId) !== true) return null;
  const mission = timon.missions.get(timon.identity.viewerFromRequest(req), missionId);
  return mission && !mission.parent_mission_id ? { mission, owner } : null;
}

/** Whether a card raised by the calling mission would reach someone. */
export function canOfferActivation(req: Request): boolean {
  return watchedMission(req) !== null;
}

/**
 * Puts the card of `row` in the calling mission's conversation. False when
 * nobody is in front of that mission: the routine then waits in the Triggers
 * page. Only the last card in the thread can still show buttons.
 */
export function offerActivation(req: Request, row: RoutineRow, message: string | null = null): boolean {
  const watched = watchedMission(req);
  if (!watched) return false;
  const { mission, owner } = watched;
  const payload = shownRoutine(row);
  const shown = JSON.stringify(payload);
  const cards = routineCards(owner.id, mission.id, row.id);
  const latest = cards[0];
  // Even a dismissed card replaces earlier buttons. On a timestamp tie, any
  // of the tied cards could be last in the thread, so all must match.
  if (latest && cards.every((card) => card.createdAt < latest.createdAt
    || (card.status === 'pending' && JSON.stringify(card.payload) === shown))) return true;
  timon.proposals.create({ id: randomUUID(), kind: ROUTINE_ACTIVATION_KIND, mission, owner, payload, message });
  return true;
}
