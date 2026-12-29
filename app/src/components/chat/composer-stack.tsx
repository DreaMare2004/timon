'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The width of everything the composer is made of: the stack above it, its
 * header tab and its card. As wide as the thread's scroller (column + its 24px
 * gutters): its scrollbar then sits INSIDE the composer's edges, not out in
 * the margin beside it. On a phone the thread has no margin of its own, so the
 * whole column is inset from the screen's edge.
 */
export function composerColumnClass(wide: boolean): string {
  return cn('max-sm:px-2', !wide && 'mx-auto max-w-[calc(var(--chat-col,780px)+48px)]');
}

/** The first-run conversation's composer: its own width, which the stack above it takes too. */
export const SETUP_COMPOSER_COLUMN = 'mx-auto w-full max-w-2xl';

/**
 * The cards the agent waits on and the strips that say what is running, piled
 * on the composer: one width, no gap, each floor slipping under the rounded
 * top of the next and the last one under the composer's header tab
 * (`.composer-stack` in globals.css). A floor is a direct child with
 * `composerTrayClass`.
 *
 * Bounded as a whole. When room is short an open card gives way first, its
 * content scrolling inside it; past that, the stack itself scrolls.
 *
 * The dense composer of a multichat cell has no tab to slip under: its last
 * floor keeps its own rounded foot. The setup composer has no tab either, but
 * its card is opaque and painted over the stack: the last floor slips under
 * the card itself.
 */
export function ComposerStack({ compact, wide, setup = false, children }: { compact: boolean; wide: boolean; setup?: boolean; children: ReactNode }) {
  return (
    <div
      data-composer-stack={compact ? 'loose' : 'docked'}
      className={cn(
        'relative z-10 flex min-h-0 shrink flex-col',
        !setup && (compact ? 'px-1.5' : 'px-[var(--chat-pad,0.375rem)]'),
      )}
    >
      <div className={cn('flex min-h-0 w-full flex-col', setup ? SETUP_COMPOSER_COLUMN : !compact && composerColumnClass(wide))}>
        <div className="composer-stack scrollbar-none">{children}</div>
      </div>
    </div>
  );
}

/**
 * The class of one floor of `ComposerStack`; its foot's padding is
 * `--tray-foot`. Never an outline: globals.css tells the floors apart by their
 * fill, which a floor tints with `--tray-tone`.
 */
export function composerTrayClass(): string {
  return 'composer-tray [--tray-foot:0.25rem]';
}
