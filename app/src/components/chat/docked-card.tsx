'use client';

import { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';

/**
 * Whether a card is drawn inside the stack above the composer
 * (`WaitingCardDock`). The stack already draws the frame and says who asks, so
 * a docked card is its content alone.
 */
const DockedCardContext = createContext(false);

export const DockedCardProvider = DockedCardContext.Provider;

export function useDockedCard(): boolean {
  return useContext(DockedCardContext);
}

/** The fill of a field in a card: a veil, no outline (as in `ask-user-form.tsx`). */
export const CARD_FIELD = 'border-0 bg-field-ink/[0.06] dark:bg-foreground/[0.08]';

/** The box of a card: its frame in the thread, none in the stack. */
export function cardFrameClass(docked: boolean, frame: string): string {
  return docked
    ? 'min-w-0 text-[13px]'
    : cn(
      'rounded-xl rounded-tl-sm border bg-card px-3.5 py-3 text-[13px] shadow-elev-1 transition-[border-color,box-shadow] duration-200 dark:bg-surface-2',
      frame,
    );
}
