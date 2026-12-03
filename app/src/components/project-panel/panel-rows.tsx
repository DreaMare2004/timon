'use client';

/**
 * The grammar of the project's panel, shared by its tabs: sections of rows on
 * a raised card (the provider page's, so every settings surface reads alike),
 * each row a title and one status line at the left, one icon action at the
 * right, the rest in its "…" menu. The panel is narrow: an action is an icon
 * named by its title, never a labelled button that would cut the row's text.
 */

import { forwardRef, type ComponentPropsWithoutRef, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { ChatLink } from '@/components/chat/chat-link';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export { ProviderSection as PanelSection, ProviderSettingRow as PanelRow } from '@/components/provider-page/provider-section';

const ICON_ACTION = 'size-8 shrink-0 text-muted-foreground hover:text-foreground';

/** Shown on the gesture, the same as a state line's (`signal-line.tsx`). */
const TIP = 'max-w-72 rounded-md bg-popover px-2 py-1 text-[11.5px] font-medium text-popover-foreground shadow-elev-2';

/** A real tooltip on an action: the browser's `title` is slow, unstyled and absent on touch. */
export function ActionTip({ label, children }: { label: string; children: ReactElement }): ReactElement {
  return (
    <TooltipProvider delayDuration={300} skipDelayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side="top" sideOffset={4} className={TIP}>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

type IconActionProps = Omit<ComponentPropsWithoutRef<typeof Button>, 'children' | 'title'> & {
  label: string;
  /** The tone of a gesture that waits: amber for what can wait a little, red for what cannot. */
  tone?: 'warn' | 'alert';
  children: ReactNode;
};

const TONE = {
  warn: 'text-amber-600 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300',
  alert: 'text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300',
} as const;

/**
 * A row's action: an icon, its name in a tooltip and for a screen reader.
 * A refused action stays hoverable (`aria-disabled`, not `disabled`): its
 * tooltip is what says why.
 */
export const IconAction = forwardRef<HTMLButtonElement, IconActionProps>(function IconAction(
  { label, tone, className, children, disabled, onClick, ...rest },
  ref,
) {
  return (
    <ActionTip label={label}>
      <Button
        ref={ref}
        type="button"
        size="icon"
        variant="ghost"
        aria-label={label}
        aria-disabled={disabled || undefined}
        className={cn(ICON_ACTION, tone && TONE[tone], disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent', className)}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
        {...rest}
      >
        {children}
      </Button>
    </ActionTip>
  );
});

/** A row's action that opens a conversation. */
export function ChatAction({ href, label, onOpen, children }: {
  href: string;
  label: string;
  /** The panel closes: the conversation it opens is what the person went for. */
  onOpen?: () => void;
  children: ReactNode;
}): ReactElement {
  return (
    <ActionTip label={label}>
      <Button asChild type="button" size="icon" variant="ghost" className={ICON_ACTION}>
        <ChatLink href={href} aria-label={label} onClick={onOpen}>
          {children}
        </ChatLink>
      </Button>
    </ActionTip>
  );
}

/** A row's action that opens an address in a new tab. */
export function LinkAction({ href, label, children }: { href: string; label: string; children: ReactNode }): ReactElement {
  return (
    <ActionTip label={label}>
      <Button asChild type="button" size="icon" variant="ghost" className={ICON_ACTION}>
        <a href={href} target="_blank" rel="noreferrer" aria-label={label}>
          {children}
        </a>
      </Button>
    </ActionTip>
  );
}

/** The leading mark of a row: a glyph tinted by its severity. */
export function RowGlyph({ tone, children }: { tone?: 'ok' | 'idle' | 'warn' | 'alert'; children: ReactNode }): ReactElement {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-8 items-center justify-center rounded-lg bg-background [&_svg]:size-4',
        tone === 'warn' ? 'text-amber-600 dark:text-amber-400'
          : tone === 'alert' ? 'text-red-600 dark:text-red-400'
            : tone === 'idle' ? 'text-muted-foreground/60'
              : 'text-muted-foreground',
      )}
    >
      {children}
    </span>
  );
}
