'use client';

import { Pin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';

/**
 * The marks a person's own state puts on a mission row, shared by the Missions
 * widget, its search and the Missions page so the three read the same.
 */

/** A mission the signed-in person archived, drawn where it still shows: a search result, a group head. */
export function MissionArchivedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'shrink-0 rounded bg-muted px-1 py-px text-[9.5px] font-medium uppercase tracking-wide text-muted-foreground',
        className,
      )}
    >
      {t('missionSearch.archived')}
    </span>
  );
}

/** A mission the signed-in person pinned. */
export function MissionPinnedMark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0', className)} title={t('missionRail.pinned')} data-mission-pinned="">
      <Pin aria-hidden className="size-3 -rotate-45" />
      <span className="sr-only">{t('missionRail.pinned')}</span>
    </span>
  );
}
