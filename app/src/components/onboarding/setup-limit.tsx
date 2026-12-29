'use client';

/**
 * The AI met its usage limit in the middle of the welcome: which one, until when,
 * and the ways on. One body for the two screens that host the conversation (the
 * TIMs page and `/setup/agent`), each in a frame of its own.
 */
import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { formatMsgTime } from '@/lib/message-time';
import type { SetupLimit } from './setup-trouble';

export function SetupLimitNotice({ limit, busy, skipLabel, onChooseAi, onRetry, onSkip }: {
  limit: SetupLimit;
  busy: boolean;
  skipLabel: string;
  onChooseAi: () => void;
  onRetry: () => void;
  onSkip: () => void;
}): ReactElement {
  return (
    <>
      <p className="text-sm font-medium">
        {limit.resetsAt === null
          ? t('setupChat.escape.limit.reached', { name: limit.ai })
          : t('setupChat.escape.limit.reachedUntil', { name: limit.ai, time: formatMsgTime(limit.resetsAt) })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={onChooseAi}>{t('setupChat.chooseAnother')}</Button>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onRetry}>{t('setupChat.unavailable.retry')}</Button>
        <button type="button" disabled={busy} onClick={onSkip} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          {skipLabel}
        </button>
      </div>
    </>
  );
}
