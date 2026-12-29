/**
 * A person's message while a form (`question`, `kanban_plan`) holds the turn.
 *
 * The agent waits inside its tool call, so the message used to wait with it: a
 * persistent CLI had it on its stdin and read it after the form was closed, a
 * one-shot CLI refused it. Writing instead of answering IS an answer to "do you
 * want to fill this in": the form is set aside and the message goes through.
 *
 * Only a person does this. The callers decide who wrote (`personWrote`); an
 * automatic return, a wake or another agent's message never closes a form.
 */
import {
  midTurnInput, recordMidTurnMessage, sendToAgent, steerMission,
  type SendOutcome,
} from './agent.js';
import type { ImageAttachment } from './backends/types.js';
import { pendingForms, setAsideForms } from './permissions.js';
import type { PromptPresentation } from './prompt-presentation.js';
import type { QuestionActor } from './question-bus.js';
import type { UserEventOrigin } from './user-origin.js';

export type PersonMessage = {
  missionId: string;
  text: string;
  images?: ImageAttachment[];
  origin?: UserEventOrigin | null;
  presentation?: PromptPresentation | null;
  /** What the thread keeps instead of `text` (cf. `sendToAgent`). */
  logMessage?: string;
};

/** Past this, a tool result may be cut by the CLI that reads it. */
const MAX_CARRIED_CHARS = 20_000;

/**
 * Sends a person's message, setting aside the forms that hold the turn. `send`
 * is the ordinary delivery: used as it is when no form waits.
 *
 * - The CLI reads its stdin between two steps: the message is written first, so
 *   it is already there when the released call returns.
 * - It reads nothing before the turn ends: the message travels in the form's own
 *   result. When it cannot (images, a waiter that does not relay the text), the
 *   turn is redirected, as "send now" does.
 */
export async function sendPastForms(
  message: PersonMessage,
  by: QuestionActor,
  send: () => Promise<SendOutcome>,
): Promise<SendOutcome> {
  const { missionId, text, images, origin, presentation, logMessage } = message;
  const forms = pendingForms(missionId);
  if (forms.length === 0) return send();

  if (midTurnInput(missionId) === 'closed') {
    const carrier = forms.find((form) => form.relaysDeny);
    if (carrier && !images?.length && text.trim() && text.length <= MAX_CARRIED_CHARS
      && recordMidTurnMessage(missionId, logMessage ?? text, origin, presentation)) {
      setAsideForms(forms, by, { id: carrier.id, message: text });
      return 'delivered';
    }
    // Before the redirection, which would cancel the call and leave an expired form behind. Whatever
    // comes of it, the turn is no longer held: a refused message only has the turn's end to wait for.
    setAsideForms(forms, by);
    // `steerMission` keeps no separate text for the thread: such a turn waits.
    if (logMessage === undefined) {
      const { outcome } = await steerMission(missionId, text, origin, images, presentation);
      if (outcome === 'steered') return 'delivered';
    }
    return send();
  }

  const outcome = await send();
  if (outcome === 'delivered') setAsideForms(forms, by);
  return outcome;
}

/** The same, for a caller with no delivery of its own. */
export function sendPersonMessage(message: PersonMessage, by: QuestionActor): Promise<SendOutcome> {
  const { missionId, text, images, origin, presentation, logMessage } = message;
  return sendPastForms(message, by, () => sendToAgent(missionId, text, images, origin, presentation, logMessage));
}
