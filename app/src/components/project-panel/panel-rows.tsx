'use client';

/**
 * The grammar of the project's panel, shared by its tabs: sections of rows on
 * a raised card (the provider page's, so every settings surface reads alike),
 * each row a title and one status line at the left, one icon action at the
 * right, the rest in its "…" menu. The panel is narrow: an action is an icon
 * named by its title, never a labelled button that would cut the row's text.
 */

import { forwardRef, type ComponentPropsWithoutRef, type ReactElement, type ReactNode } from 'react';
import { ChatLink } from '@/components/chat/chat-link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export { ProviderSection as PanelSection, ProviderSettingRow as PanelRow } from '@/components/provider-page/provider-section';

const ICON_ACTION = 'size-8 shrink-0 text-muted-foreground hover:text-foreground';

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

/** A row's action: an icon, its name in the title and for a screen reader. */
export const IconAction = forwardRef<HTMLButtonElement, IconActionProps>(function IconAction(
  { label, tone, className, children, ...rest },
  ref,
) {
  return (
    <Button
      ref={ref}
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={label}
      className={cn(ICON_ACTION, tone && TONE[tone], className)}
      {...rest}
    >
      {children}
    </Button>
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
    <Button asChild type="button" size="icon" variant="ghost" className={ICON_ACTION}>
      <ChatLink href={href} aria-label={label} title={label} onClick={onOpen}>
        {children}
      </ChatLink>
    </Button>
  );
}

/** A row's action that opens an address in a new tab. */
export function LinkAction({ href, label, children }: { href: string; label: string; children: ReactNode }): ReactElement {
  return (
    <Button asChild type="button" size="icon" variant="ghost" className={ICON_ACTION}>
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>
        {children}
      </a>
    </Button>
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

/** The last gesture's refusal, under the rows it came from. */
export function ActionError({ error }: { error: string | null }): ReactElement | null {
  if (!error) return null;
  return <p role="alert" className="m-0 break-words px-1 text-xs text-destructive">{error}</p>;
}
