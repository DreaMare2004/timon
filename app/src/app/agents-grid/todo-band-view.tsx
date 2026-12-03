'use client';

/**
 * The top of the Projects view: the "To do" band, the bar of the filter a box
 * sets with its grouped action, and the controls of the page's order and
 * layout. The counts, the sort and the run come from `todo-band.ts`.
 */

import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import { CircleAlert, LayoutGrid, List, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  boxText, bulkActionOf, LAYOUTS, SORT_MODES,
  type BandBox, type BulkProgress, type Layout, type SortMode,
} from './todo-band';

export function TodoBand({ boxes, active, onToggle }: {
  boxes: readonly BandBox[];
  active: string | null;
  onToggle: (box: BandBox) => void;
}) {
  if (boxes.length === 0) return null;
  return (
    <section aria-labelledby="todo-band" className="flex flex-col gap-2" data-todo-band>
      <h2 id="todo-band" className="px-1 text-[12px] font-medium text-muted-foreground">{t('agentsGrid.band.title')}</h2>
      {/* Tracks of one width whatever the count: the boxes line up, and two boxes do not stretch across the page. */}
      <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(min(100%,10rem),1fr))]">
        {boxes.map((box) => {
          const on = active === box.key;
          const broken = box.problem.tone === 'broken';
          const label = boxText(box);
          return (
            <button
              key={box.key}
              type="button"
              data-todo-box={box.key}
              aria-pressed={on}
              title={on ? t('agentsGrid.band.showAll') : t('agentsGrid.band.filter', { label })}
              onClick={() => onToggle(box)}
              className={cn(
                'flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 text-left outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring',
                on ? 'bg-primary/10 ring-2 ring-primary/50' : 'bg-card hover:bg-foreground/[0.035]',
              )}
            >
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-lg [&_svg]:size-4',
                  broken ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
                )}
              >
                {box.problem.icon ?? <CircleAlert aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[18px] font-semibold leading-tight tabular-nums">{box.slugs.length}</span>
                <span className="line-clamp-2 text-[12px] leading-tight text-muted-foreground">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * The bar of an active filter: what it shows, the box's grouped action with
 * its progress and failures, and the way back to every project.
 */
export function FilterBar({ box, shown, pending, progress, nameOf, onRun, onClear }: {
  /** The box the filter came from; `null` once no project has the problem any more. */
  box: BandBox | null;
  /** Projects the filter shows. */
  shown: number;
  /** Projects that still have the problem: what the grouped action would act on. */
  pending: number;
  progress: BulkProgress | null;
  nameOf: (slug: string) => string;
  onRun: () => void;
  onClear: () => void;
}) {
  const action = box ? bulkActionOf(box, pending) : null;
  const running = progress?.running === true;
  let control: ReactNode = null;
  if (action?.kind === 'run') {
    control = (
      <Button size="sm" className="h-8 gap-1.5" disabled={running || pending === 0} onClick={onRun} data-todo-bulk={box?.key}>
        {running && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
        {running
          ? t('agentsGrid.band.bulk.running', { done: progress?.done ?? 0, total: progress?.total ?? 0 })
          : action.label}
      </Button>
    );
  } else if (action?.kind === 'open') {
    control = (
      <Button asChild size="sm" className="h-8">
        <Link href={action.href} prefetch={false}>{action.label}</Link>
      </Button>
    );
  }
  const finished = progress && !progress.running ? progress : null;
  const succeeded = finished ? finished.done - finished.failures.length : 0;

  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-card px-3 py-2" data-todo-filter={box?.key ?? ''} role="region" aria-label={t('agentsGrid.band.filterBar')}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[12.5px]">
          {t('agentsGrid.band.showing', { count: shown })}
        </span>
        {finished && (
          <span role="status" className="text-[12px] tabular-nums text-muted-foreground">
            {finished.failures.length > 0
              ? t('agentsGrid.band.bulk.doneWithFailures', { done: succeeded, failed: finished.failures.length })
              : t('agentsGrid.band.bulk.done', { count: succeeded })}
          </span>
        )}
        {box && action === null && <span className="text-[12px] text-muted-foreground">{t('agentsGrid.band.bulk.oneByOne')}</span>}
        {control}
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-muted-foreground" onClick={onClear}>
          <X aria-hidden className="size-3.5" />
          {t('agentsGrid.band.showAll')}
        </Button>
      </div>
      {progress && progress.failures.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-[12px] text-red-600 dark:text-red-400">
          {progress.failures.map((f) => (
            <li key={f.slug} className="truncate" title={f.error}>
              <span className="font-medium">{nameOf(f.slug)}</span> — {f.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Two or three buttons side by side, one pressed: the sort and the layout. */
function Segments<K extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly { key: K; label: string; icon?: ReactElement }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5 rounded-lg bg-card/70 p-0.5 backdrop-blur">
      {options.map((option) => {
        const on = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={on}
            aria-label={option.icon ? option.label : undefined}
            title={option.label}
            onClick={() => onChange(option.key)}
            // The picto has no colour of its own: it takes the button's, at rest, on hover and pressed.
            className={cn(
              'inline-flex h-7 items-center justify-center gap-1 rounded-md text-[11.5px] font-medium outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring',
              option.icon ? 'w-7' : 'px-2',
              on ? 'bg-foreground/[0.08] text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground',
            )}
          >
            {option.icon ?? option.label}
          </button>
        );
      })}
    </div>
  );
}

const SORT_LABEL: Record<SortMode, () => string> = {
  activity: () => t('agentsGrid.band.sort.activity'),
  urgency: () => t('agentsGrid.band.sort.urgency'),
  name: () => t('agentsGrid.band.sort.name'),
};

export function SortSegments({ value, onChange }: { value: SortMode; onChange: (mode: SortMode) => void }) {
  return (
    <Segments
      label={t('agentsGrid.band.sort.label')}
      options={SORT_MODES.map((key) => ({ key, label: SORT_LABEL[key]() }))}
      value={value}
      onChange={onChange}
    />
  );
}

const LAYOUT_OPTION: Record<Layout, () => { label: string; icon: ReactElement }> = {
  cards: () => ({ label: t('agentsGrid.band.layout.cards'), icon: <LayoutGrid aria-hidden className="size-3.5" /> }),
  list: () => ({ label: t('agentsGrid.band.layout.list'), icon: <List aria-hidden className="size-3.5" /> }),
};

export function LayoutToggle({ value, onChange }: { value: Layout; onChange: (layout: Layout) => void }) {
  return (
    <Segments
      label={t('agentsGrid.band.layout.label')}
      options={LAYOUTS.map((key) => ({ key, ...LAYOUT_OPTION[key]() }))}
      value={value}
      onChange={onChange}
    />
  );
}
