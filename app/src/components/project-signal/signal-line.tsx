'use client';

/**
 * The two pieces a `project.signal` line is painted with (client API 23),
 * the product's lines and a plugin's alike, so the card and the panel read as
 * one whoever wrote each line.
 *
 * A line is the picto, one line of state, then its gestures, on ONE row: an
 * indication and its buttons stay together (Rom, 03/12/2026). Each gesture is
 * an icon named by a real tooltip, never by the browser's `title` alone, and
 * stays visible: a button that appears on hover pushes its neighbours.
 *
 * On a card the line is compact; in the panel it is a row of the panel's
 * sections, the line's name above its state.
 */

import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { ChatLink } from '@/components/chat/chat-link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useProjectSignal } from './project-signal';

/** The colour of a line's picto: only what waits for someone stands out. */
export type ProjectSignalLineTone = 'ok' | 'neutral' | 'attention' | 'broken';

const TIP = 'max-w-72 rounded-md bg-popover px-2 py-1 text-[11.5px] font-medium text-popover-foreground shadow-elev-2';

const PICTO_TONE: Record<ProjectSignalLineTone, string> = {
  ok: 'text-muted-foreground',
  neutral: 'text-muted-foreground/60',
  attention: 'text-amber-600 dark:text-amber-400/90',
  broken: 'text-red-600 dark:text-red-400/90',
};

/** A tooltip on anything: the host's, never the browser's `title`. */
function Tip({ text, children }: { text: ReactNode; children: ReactElement }): ReactElement {
  if (!text) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" sideOffset={4} className={TIP}>{text}</TooltipContent>
    </Tooltip>
  );
}

export function ProjectSignalLine({ icon, label, text, tone = 'ok', detail, children }: {
  /** The line's picto: a React element. */
  icon: ReactNode;
  /** The line's name ("Git", "Containers"): a tooltip on the card, the title in the panel. */
  label: string;
  /** One line of state. */
  text: ReactNode;
  tone?: ProjectSignalLineTone;
  /** The longer text a tooltip shows on the state; the state itself when absent. */
  detail?: ReactNode;
  /** The gestures, each a `ProjectSignalAction`. */
  children?: ReactNode;
}): ReactElement {
  const mode = useProjectSignal()?.mode ?? 'card';
  const state = typeof text === 'string' || typeof text === 'number' ? text : null;

  if (mode === 'panel') {
    return (
      <TooltipProvider delayDuration={300} skipDelayDuration={300}>
        <div data-project-signal-line={label} data-tone={tone} className="flex min-w-0 items-center gap-3 rounded-lg px-3 py-2.5">
          <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg bg-background [&_svg]:size-4', PICTO_TONE[tone])}>
            {icon}
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="truncate text-[13px] font-medium">{label}</div>
            <Tip text={detail ?? state}>
              <div tabIndex={detail || state ? 0 : undefined} className="truncate rounded text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">{text}</div>
            </Tip>
          </div>
          {children ? <div className="flex shrink-0 items-center gap-0.5">{children}</div> : null}
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider delayDuration={300} skipDelayDuration={300}>
      <div data-project-signal-line={label} data-tone={tone} className="flex h-6 min-w-0 items-center gap-1.5 text-[11.5px]">
        <Tip text={label}>
          <span role="img" aria-label={label} className={cn('flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5', PICTO_TONE[tone])}>
            {icon}
          </span>
        </Tip>
        <Tip text={detail ?? state}>
          <span tabIndex={detail || state ? 0 : undefined} className="min-w-0 flex-1 truncate rounded tabular-nums text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {text}
          </span>
        </Tip>
        {children ? <span className="-mr-1 flex shrink-0 items-center">{children}</span> : null}
      </div>
    </TooltipProvider>
  );
}

const ACTION_TONE = {
  attention: 'text-amber-600 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400/90 dark:hover:text-amber-300',
  broken: 'text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400/90 dark:hover:text-red-300',
} as const;

/** An address outside the app opens in a new tab; one of the app moves the page. */
const external = (href: string) => /^https?:\/\//i.test(href);

export function ProjectSignalAction({ label, children, onClick, href, disabled = false, busy = false, tone }: {
  /** What the gesture does, or why it is refused: the tooltip and the accessible name. */
  label: string;
  /** The picto. */
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  /** The gesture runs: a spinner replaces the picto. */
  busy?: boolean;
  tone?: 'attention' | 'broken';
}): ReactElement {
  const mode = useProjectSignal()?.mode ?? 'card';
  const className = cn(
    'inline-flex shrink-0 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
    mode === 'panel' ? 'size-8 [&_svg]:size-4' : 'size-6 [&_svg]:size-3.5',
    tone ? ACTION_TONE[tone] : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground',
    (disabled || busy) && 'cursor-not-allowed opacity-40 hover:bg-transparent',
  );
  const picto = busy ? <Loader2 aria-hidden className="animate-spin" /> : children;
  // `aria-disabled` rather than `disabled`: a disabled button gets no pointer
  // events, so its tooltip, which says why, would never show.
  const guard = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    if (disabled || busy) event.preventDefault();
  };

  if (href && !disabled) {
    const link = external(href)
      ? <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={className} onClick={guard}>{picto}</a>
      : <ChatLink href={href} aria-label={label} className={className} onClick={guard}>{picto}</ChatLink>;
    return <Tip text={label}>{link}</Tip>;
  }
  return (
    <Tip text={label}>
      <button
        type="button"
        aria-label={label}
        aria-disabled={disabled || busy || undefined}
        data-busy={busy || undefined}
        className={className}
        onClick={(event) => {
          guard(event);
          if (!disabled && !busy) onClick?.();
        }}
      >
        {picto}
      </button>
    </Tip>
  );
}
