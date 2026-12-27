'use client';

/**
 * A card the agent waits on, as one floor of the stack above the composer: a
 * question, a plan, a permission, a command. All of them are there, oldest
 * first, wherever the person is in the thread; their place in the thread only
 * says they were asked, until they are answered (`AskedLine`).
 *
 * Each card has one header line and folds to it on its own. Folding hides the
 * card, it decides nothing. The actions of an open one stay in view while its
 * content scrolls (`data-card-actions`, globals.css).
 */
import { useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { composerTrayClass } from '@/components/chat/composer-stack';
import { DockedCardProvider } from '@/components/chat/docked-card';
import { PermissionCountdown } from '@/components/chat/permission-countdown';
import { askQuestionAnswered, type AskUserQuestion } from '@/lib/ask-user-answers';
import { t } from '@/lib/i18n';
import { useQuestionForm } from '@/lib/question-forms';
import { foldWaitingCard, useWaitingCardFold } from '@/lib/waiting-cards';
import { cn } from '@/lib/utils';

export type WaitingCard = {
  id: string;
  missionId: string | null;
  /** What the folded line says: the question, the plan's title, the command. */
  title: string;
  /** The questions of a form, for the count of those left. */
  questions: readonly AskUserQuestion[];
  /** A form to fill, as opposed to a decision (Allow / Deny). */
  form: boolean;
  /** Its delay ran out: it still takes an answer, given to the agent as a message. */
  late?: boolean;
  expiresAt?: number;
};

export function WaitingCardDock({ card, oldest, agent, highlighted = false, children }: {
  card: WaitingCard;
  /** The first one waiting: open unless the person folded it. */
  oldest: boolean;
  agent: string;
  /** A link led here: a stronger tint for a moment. */
  highlighted?: boolean;
  children: ReactNode;
}) {
  const folded = useWaitingCardFold(card.id, oldest);
  const floor = useRef<HTMLElement>(null);
  // Only the forms have a live state to count; the source is the card's own.
  const live = useQuestionForm(card.questions.length > 0
    ? { id: card.id, missionId: card.missionId, questions: card.questions, late: card.late }
    : null);
  const left = live
    ? live.questions.filter((q) => !askQuestionAnswered(q, { ...live.picks }, { ...live.custom })).length
    : 0;
  const shown = live?.questions[live.tab]?.question ?? card.title;
  const heading = t(card.form ? 'chatSurface.waitingCard.answer' : 'chatSurface.waitingCard.decide', { agent });
  const toggle = () => {
    foldWaitingCard(card.id, !folded);
    // Opened at the foot of a stack that scrolls, it would unfold out of view.
    if (folded) requestAnimationFrame(() => floor.current?.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <section
      ref={floor}
      data-waiting-card={card.id}
      data-waiting-dock={folded ? 'folded' : 'open'}
      data-waiting-kind={card.form ? 'form' : 'decision'}
      aria-label={heading}
      className={cn(
        composerTrayClass(),
        'flex flex-col [--tray-fill:var(--card)] [--tray-foot:0rem] [--tray-tone:var(--warning)] dark:[--tray-fill:var(--surface-2)]',
        highlighted ? '[--tray-strength:3.5]' : '[--tray-strength:1.5]',
      )}
    >
      <button
        type="button"
        aria-expanded={!folded}
        title={t(folded ? 'chatSurface.waitingCard.unfold' : 'chatSurface.waitingCard.fold')}
        onClick={toggle}
        className="flex min-h-9 w-full shrink-0 items-center gap-2 rounded-t-xl px-3.5 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
      >
        <span data-waiting-title className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{folded ? shown : heading}</span>
        <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums text-muted-foreground">
          {!card.late && card.expiresAt !== undefined && <PermissionCountdown expiresAt={card.expiresAt} />}
          {left > 0 && live && live.questions.length > 1 && (
            <span data-waiting-left>{t('chatSurface.waitingCard.left', { count: left })}</span>
          )}
        </span>
        <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted-foreground', folded && 'rotate-180')} />
      </button>
      {/* Kept mounted while folded: a plan being filled in has its state in the card. */}
      <div
        hidden={folded}
        data-waiting-body
        className="min-h-0 overflow-y-auto overscroll-contain px-3.5 pb-3 scrollbar-hover"
      >
        <DockedCardProvider value>{children}</DockedCardProvider>
      </div>
    </section>
  );
}

/** Where the card was asked, while it waits above the composer. */
export function AskedLine({ id, agent, form, title, onShow }: {
  id: string;
  agent: string;
  form: boolean;
  title: string;
  onShow: () => void;
}) {
  return (
    <button
      type="button"
      data-asked-id={id}
      onClick={onShow}
      title={title}
      className="mx-auto max-w-full scroll-mt-24 text-balance break-words rounded-md px-2 py-1 text-center text-[11.5px] text-muted-foreground/80 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {t(form ? 'chatSurface.waitingCard.asked' : 'chatSurface.waitingCard.askedDecision', { agent })}
    </button>
  );
}
