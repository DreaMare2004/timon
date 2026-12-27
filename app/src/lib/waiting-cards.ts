/**
 * The cards of a conversation that wait for the person, and whether each one is
 * folded in the stack above the message field (`components/chat/waiting-card-dock.tsx`).
 */
import { useSyncExternalStore } from 'react';
import { elicitationExpired, type ElicitationView } from '@/lib/elicitations';
import { secretRequestExpired, type SecretRequestView } from '@/lib/secret-requests';

/** The part of a thread message this module reads. */
export type WaitingMessage = {
  role: string;
  /** Set on a `user` turn an agent or the daemon pushed: nobody typed it. */
  origin?: unknown;
  perm?: { request_id: string; state: string };
  cmd?: { id: string; status: string };
  proposal?: { id: string; status: string };
  secretRequest?: SecretRequestView;
  fenceGrant?: { id: string; status: string };
  elicitation?: ElicitationView;
};

/** The request a card is about, as notifications and links name it. */
export function cardRequestId(m: WaitingMessage): string | null {
  return m.perm?.request_id ?? m.cmd?.id ?? m.proposal?.id ?? m.secretRequest?.id ?? m.fenceGrant?.id ?? m.elicitation?.id ?? null;
}

function awaitsDecision(m: WaitingMessage, now: number): boolean {
  return m.perm?.state === 'pending' || m.cmd?.status === 'pending' || m.proposal?.status === 'pending'
    || m.fenceGrant?.status === 'pending'
    || (m.secretRequest?.status === 'pending' && !secretRequestExpired(m.secretRequest, now))
    || (m.elicitation?.status === 'pending' && !elicitationExpired(m.elicitation, now));
}

/**
 * The cards still to decide, oldest first. A card whose delay ran out while
 * nobody was there still takes an answer (`late`): it waits with the others
 * until the person writes in the conversation again, then keeps its place in
 * the thread, where it can still be answered.
 */
export function waitingCards<T extends WaitingMessage>(messages: readonly T[], now: number = Date.now()): T[] {
  let typed = -1;
  messages.forEach((m, i) => { if (m.role === 'user' && !m.origin) typed = i; });
  return messages.filter((m, i) => awaitsDecision(m, now) || (m.perm?.state === 'late' && i > typed));
}

/** What the person chose per card. Outside the components: a chat left and
 *  opened again finds its cards as they were. */
const chosen = new Map<string, boolean>();
const listeners = new Set<() => void>();
/** Choices kept: far more than the cards a person leaves waiting. */
const MAX_CHOICES = 300;

export function foldWaitingCard(id: string, fold: boolean): void {
  if (chosen.get(id) === fold) return;
  chosen.delete(id);
  chosen.set(id, fold);
  if (chosen.size > MAX_CHOICES) chosen.delete(chosen.keys().next().value!);
  for (const listener of [...listeners]) listener();
}

/** Whether a card is folded: as the person left it, else only the oldest one is open. */
export function useWaitingCardFold(id: string, oldest: boolean): boolean {
  const choice = useSyncExternalStore(
    (changed) => { listeners.add(changed); return () => { listeners.delete(changed); }; },
    () => chosen.get(id),
    () => undefined,
  );
  return choice ?? !oldest;
}

/** Opens a card of the stack and brings it into view, in the chat `root` belongs to. */
export function showWaitingCard(id: string, root: ParentNode = document): void {
  foldWaitingCard(id, false);
  requestAnimationFrame(() => {
    root.querySelector(`[data-waiting-card="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  });
}
