'use client';

/** The state of a run, of one of its steps or of a mission, in its colour. */
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function RunStatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = (() => {
    switch (status) {
      case 'completed': case 'ok': return { label: t(`workflows.runStatus.${status}`), cls: 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]', dot: 'bg-[hsl(var(--success))]' };
      case 'running': return { label: t('workflows.runStatus.running'), cls: 'bg-primary/15 text-primary', dot: 'bg-primary animate-pulse' };
      case 'waiting': case 'pending': return { label: t(`workflows.runStatus.${status}`), cls: 'bg-[hsl(var(--warning)/0.18)] text-[hsl(var(--warning))]', dot: 'bg-[hsl(var(--warning))]' };
      case 'failed': case 'error': case 'timeout': return { label: t(`workflows.runStatus.${status}`), cls: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' };
      default: return { label: t(`workflows.runStatus.${status}`), cls: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' };
    }
  })();
  const label = tone.label.startsWith('workflows.') ? status : tone.label;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-wider', tone.cls, className)}>
      <span className={cn('size-1.5 rounded-full', tone.dot)} />{label}
    </span>
  );
}
