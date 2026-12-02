'use client';

/**
 * The top of the Projects view: the "To do" band, the bar of the filter a box
 * sets with its grouped action, and the controls of the page's order and
 * layout. The counts, the sort and the run come from `todo-band.ts`.
 */

import type { ReactElement, ReactNode } from 'react';
import Link from 'next/link';
import {
  CloudUpload, LayoutGrid, List, Loader2, ScanSearch, SquareTerminal, Upload, X, Zap,
} from 'lucide-react';
import { DockerIcon } from '@/components/brand-icons';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { ProblemKind } from './project-health';
import {
  bulkActionOf, LAYOUTS, SORT_MODES,
  type BandBox, type BulkProgress, type Layout, type SortMode,
} from './todo-band';

/** Kinds that wait for a gesture now: the same as `project-health`'s `alert` problems. */
const ALERT_KINDS: ReadonlySet<ProblemKind> = new Set(['watcher-stopped', 'git-unpublished']);

const BOX_ICON: Record<ProblemKind, ReactElement> = {
  'watcher-stopped': <ScanSearch aria-hidden className="size-4" />,
  'git-push': <Upload aria-hidden className="size-4" />,
  commands: <SquareTerminal aria-hidden className="size-4" />,
  'never-indexed': <Zap aria-hidden className="size-4" />,
  'git-unpublished': <CloudUpload aria-hidden className="size-4" />,
  'docker-stopped': <DockerIcon className="size-4" />,
};

/** The big number of a box: projects, except where the problem counts things of its own. */
function boxNumber(box: BandBox): number {
  return box.kind === 'commands' || box.kind === 'docker-stopped' ? box.total : box.slugs.length;
}

/** The label under a box's number. */
export function boxLabel(box: BandBox): string {
  const count = boxNumber(box);
  switch (box.kind) {
    case 'watcher-stopped': return t('agentsGrid.band.box.watcherStopped', { count });
    case 'git-push': return t('agentsGrid.band.box.gitPush', { count });
    case 'commands': return t('agentsGrid.band.box.commands', { count });
    case 'never-indexed': return t('agentsGrid.band.box.neverIndexed', { count });
    case 'git-unpublished': return t('agentsGrid.band.box.gitUnpublished', { count });
    case 'docker-stopped': return t('agentsGrid.band.box.dockerStopped', { count });
  }
}

/** A second line, where the number alone does not say it all. */
function boxDetail(box: BandBox): string | null {
  if (box.kind === 'git-push') return t('agentsGrid.band.box.commits', { count: box.total });
  if ((box.kind === 'commands' || box.kind === 'docker-stopped') && box.slugs.length > 1) {
    return t('agentsGrid.band.box.inProjects', { count: box.slugs.length });
  }
  return null;
}

export function TodoBand({ boxes, active, onToggle }: {
  boxes: readonly BandBox[];
  active: ProblemKind | null;
  onToggle: (box: BandBox) => void;
}) {
  if (boxes.length === 0) return null;
  return (
    <section aria-labelledby="todo-band" className="flex flex-col gap-2" data-todo-band>
      <h2 id="todo-band" className="px-1 text-[12px] font-medium text-muted-foreground">{t('agentsGrid.band.title')}</h2>
      {/* Tracks of one width whatever the count: the boxes line up, and two boxes do not stretch across the page. */}
      <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(min(100%,10rem),1fr))]">
        {boxes.map((box) => {
          const on = active === box.kind;
          const alert = ALERT_KINDS.has(box.kind);
          const label = boxLabel(box);
          const detail = boxDetail(box);
          return (
            <button
              key={box.kind}
              type="button"
              data-todo-box={box.kind}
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
                  'grid size-7 shrink-0 place-items-center rounded-lg',
                  alert ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
                )}
              >
                {BOX_ICON[box.kind]}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="flex min-w-0 items-baseline gap-1.5">
                  <span className="text-[18px] font-semibold leading-tight tabular-nums">{boxNumber(box)}</span>
                  {detail && <span className="truncate text-[11px] tabular-nums text-muted-foreground">{detail}</span>}
                </span>
                <span className="line-clamp-2 text-[12px] leading-tight text-muted-foreground">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function bulkLabel(kind: ProblemKind, count: number): string {
  switch (kind) {
    case 'watcher-stopped': return t('agentsGrid.band.bulk.restartAll', { count });
    case 'never-indexed': return t('agentsGrid.band.bulk.indexAll', { count });
    case 'docker-stopped': return t('agentsGrid.band.bulk.startAll', { count });
    default: return '';
  }
}

/**
 * The bar of an active filter: what it shows, the box's grouped action with
 * its progress and failures, and the way back to every project.
 */
export function FilterBar({ kind, shown, pending, progress, nameOf, onRun, onClear }: {
  kind: ProblemKind;
  /** Projects the filter shows. */
  shown: number;
  /** Projects that still have the problem: what the grouped action would act on. */
  pending: number;
  progress: BulkProgress | null;
  nameOf: (slug: string) => string;
  onRun: () => void;
  onClear: () => void;
}) {
  const action = bulkActionOf(kind);
  const running = progress?.running === true;
  let control: ReactNode = null;
  if (action?.kind === 'run') {
    control = (
      <Button size="sm" className="h-8 gap-1.5" disabled={running || pending === 0} onClick={onRun} data-todo-bulk={kind}>
        {running && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
        {running
          ? t('agentsGrid.band.bulk.running', { done: progress?.done ?? 0, total: progress?.total ?? 0 })
          : bulkLabel(kind, pending)}
      </Button>
    );
  } else if (action?.kind === 'open') {
    control = (
      <Button asChild size="sm" className="h-8">
        <Link href={action.href} prefetch={false}>{t('agentsGrid.band.bulk.openQueue')}</Link>
      </Button>
    );
  }
  const finished = progress && !progress.running ? progress : null;
  const succeeded = finished ? finished.done - finished.failures.length : 0;

  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-card px-3 py-2" data-todo-filter={kind} role="region" aria-label={t('agentsGrid.band.filterBar')}>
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
        {action === null && <span className="text-[12px] text-muted-foreground">{t('agentsGrid.band.bulk.oneByOne')}</span>}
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
