'use client';

/**
 * The product's scheduled cards, an entry of the `notices` slot registered by
 * the settings module: each one declares `afterDays`, counted from the day
 * the account first opened the app (a date the daemon keeps per account), and
 * the notice store holds it until then. Nothing here counts or stores
 * anything: a new scheduled card is one more line in `scheduledNotices()`.
 *
 * Starring, joining or closing ends a card for good, on every client of the
 * account.
 */

import { useEffect } from 'react';
import { t } from '@/lib/i18n';
import type { NoticeInput } from '@/lib/notices';
import { useNotices } from './notice-context';

export const GITHUB_STAR_NOTICE_ID = 'github-star';
export const GITHUB_REPOSITORY_URL = 'https://github.com/ai-timon/timon';
export const DISCORD_NOTICE_ID = 'discord';
export const DISCORD_INVITE_URL = 'https://discord.gg/ZQGARNcpZ3';
/**
 * The per-browser day counter the star card used before it was scheduled
 * from the account's first opening; removed from the browsers that still hold it.
 */
const RETIRED_USAGE_DAYS_KEY = 'timon-notices-usage-days';

export type ScheduledNotice = NoticeInput & { afterDays: number };

/** Built at each call: the texts follow the locale. */
export function scheduledNotices(): ScheduledNotice[] {
  return [
    {
      id: GITHUB_STAR_NOTICE_ID,
      afterDays: 1,
      icon: 'github',
      title: t('notices.githubStar.title'),
      actions: [{ label: t('notices.githubStar.action'), href: GITHUB_REPOSITORY_URL, dismiss: true }],
    },
    {
      id: DISCORD_NOTICE_ID,
      afterDays: 3,
      icon: 'discord',
      title: t('notices.discord.title'),
      body: t('notices.discord.body'),
      actions: [{ label: t('notices.discord.action'), href: DISCORD_INVITE_URL, dismiss: true }],
    },
  ];
}

export function ScheduledNotices(): null {
  const notices = useNotices();
  const push = notices?.push;
  useEffect(() => {
    if (!push) return;
    try {
      window.localStorage.removeItem(RETIRED_USAGE_DAYS_KEY);
    } catch {
      // Private mode or no storage: nothing to remove.
    }
    for (const notice of scheduledNotices()) push(notice);
  }, [push]);
  return null;
}
