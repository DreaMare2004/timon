'use client';

import { useEffect, type RefObject } from 'react';

/**
 * The conversations the pages show. The call floats over all of them alike:
 * what it takes from here is only whether there is a way back to offer.
 */
export type ShownConversation = { readonly missionId: string | null; readonly draftKey: string | null };

const shown = new Map<RefObject<HTMLElement | null>, ShownConversation>();
const listeners = new Set<() => void>();

function publish(): void {
  for (const listener of [...listeners]) listener();
}

export function subscribeShownConversations(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Whether a page shows this conversation now. One kept in a tab that is not in front takes no room, and does not count. */
export function isConversationShown({ missionId, draftKey }: ShownConversation): boolean {
  for (const [node, at] of shown) {
    const same = missionId !== null && at.missionId !== null ? at.missionId === missionId : draftKey !== null && at.draftKey === draftKey;
    if (same && node.current && node.current.getBoundingClientRect().width > 0) return true;
  }
  return false;
}

/** Says which conversation the element of this page shows. */
export function useShownConversation(node: RefObject<HTMLElement | null>, { missionId, draftKey }: ShownConversation): void {
  useEffect(() => {
    shown.set(node, { missionId, draftKey });
    publish();
    return () => { shown.delete(node); publish(); };
  }, [node, missionId, draftKey]);
}
