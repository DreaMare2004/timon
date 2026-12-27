'use client';

import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { TaskStatus } from './task-form-model';

const STATUS_DOT: Record<TaskStatus, string> = {
  PENDING: 'bg-muted-foreground/60',
  IN_PROGRESS: 'bg-primary',
  DONE: 'bg-[hsl(var(--success))]',
  BLOCKED: 'bg-destructive/80',
};

export function StatusLabel({ status }: { status: TaskStatus | null }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className={cn('size-1.5 flex-none rounded-full', status ? STATUS_DOT[status] : 'bg-muted-foreground/40')} aria-hidden />
      {status ? t(`taskForm.status.${status}`) : t('taskForm.status.new')}
    </span>
  );
}
