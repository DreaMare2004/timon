/**
 * The person's decision on a card that waits for them, sent to the daemon.
 * `origin` names the action behind it (which button, which view) and `message`
 * the cause of a refusal: without them the daemon could only say "denied".
 */
import { apiErrorMessage } from '@/lib/api-error';
import type { ApprovalScope } from '@/lib/approval-scopes';

/** Action behind a decision, as the orchestrator expects it and persists it
 *  in `permission_resolved` (cf. DECISION_ORIGINS server-side). */
export type DecisionOrigin =
  | 'ui_form_submit'
  | 'ui_form_cancel'
  | 'ui_form_unrenderable'
  | 'ui_card_allow'
  | 'ui_card_paste'
  | 'ui_card_deny';

export type CardDecision = {
  behavior: 'allow' | 'deny' | 'paste';
  origin: DecisionOrigin;
  message?: string;
  updatedInput?: unknown;
  scope?: ApprovalScope;
  /** Only read for a card that expired: the daemon finds it through its mission. */
  mission_id?: string;
};

export type CardResolution =
  /** `delivery`: how a late answer reached the mission. */
  | { status: 'done'; delivery?: string }
  /** The daemon no longer waits on this card. */
  | { status: 'gone' }
  | { status: 'failed'; error: string };

/**
 * `missionId` gives an answer a second way in: a daemon that restarted no
 * longer holds the card, which still shows as waiting here, but it finds it
 * again through its mission and hands the answer over as a late one.
 */
export async function resolveCard(id: string, decision: CardDecision, missionId: string | null = null): Promise<CardResolution> {
  const settled = await postDecision(id, decision);
  if (settled.status !== 'gone' || !missionId || decision.mission_id || decision.behavior === 'paste') return settled;
  return postDecision(id, { ...decision, mission_id: missionId });
}

async function postDecision(id: string, decision: CardDecision): Promise<CardResolution> {
  let response: Response;
  try {
    response = await fetch(`/api/ui/permissions/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(decision),
    });
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
  }
  const body: unknown = await response.json().catch(() => ({}));
  if (response.status === 404) return { status: 'gone' };
  if (!response.ok) return { status: 'failed', error: apiErrorMessage(body, response.statusText) };
  const delivery = (body as { delivery?: unknown } | null)?.delivery;
  return { status: 'done', ...(typeof delivery === 'string' ? { delivery } : {}) };
}
