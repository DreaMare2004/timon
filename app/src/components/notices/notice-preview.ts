'use client';

/**
 * The demonstration cards of `/?notices-preview=1`: one of each kind the
 * product shows, to judge the card's look without waiting for a scheduled day, an
 * offer or an announcement. Shown by `NoticesHost` instead of the real cards
 * for the life of the page, closings ignored, nothing written
 * (`startNoticesPreview`). Like every card, nothing without a session.
 *
 * Their actions open a page (public, or the Profile's licence block) or close
 * the card in this page; the update card's "Update" opens the update window's
 * preview (`update-preview.ts`). None starts a download or changes a setting.
 */

import { formatDate } from '@/lib/intl';
import type { NoticeInput } from '@/lib/notices';
import { getLocale, sourceText, t } from '@/lib/i18n';
import { openUpdatePreview, UPDATE_PREVIEW_VERSION } from '@/components/updates/update-preview';
import { feedNoticeInput } from '@/components/updates/feed-notices';
import { DISCORD_INVITE_URL, DISCORD_NOTICE_ID, GITHUB_REPOSITORY_URL, GITHUB_STAR_NOTICE_ID } from './scheduled-notices';
import { CONFIRM_EMAIL_HREF } from './confirm-email-notice';
import { licenseNoticeInput } from './license-notices';

export const NOTICES_PREVIEW_PARAM = 'notices-preview';
const DAY_MS = 86_400_000;

/** Whether this address asks for the preview: `?notices-preview=1`. */
export function noticesPreviewRequested(search: string): boolean {
  return new URLSearchParams(search).get(NOTICES_PREVIEW_PARAM) === '1';
}

/** `{ en, <current locale> }` from the catalog, as the website would publish it. */
function localized(key: string): Record<string, string> {
  return { en: sourceText(key) ?? t(key), [getLocale()]: t(key) };
}

function previewFeedCards(): (NoticeInput & { pluginId: string })[] {
  const card = feedNoticeInput({
    id: 'preview',
    tone: 'info',
    icon: 'youtube',
    title: localized('notices.preview.feed.title'),
    body: localized('notices.preview.feed.body'),
    link: 'https://timon-ai.com/',
    actionLabel: localized('notices.preview.feed.action'),
    endsAt: null,
  }, getLocale());
  if (!card) return [];
  const { endsAt: _endsAt, ...notice } = card;
  return [{ pluginId: '@timon/updates', ...notice }];
}

export function previewNotices(now: number = Date.now()): (NoticeInput & { pluginId: string })[] {
  const ends = formatDate(new Date(now + 5 * DAY_MS).toISOString(), { year: 'numeric', month: 'numeric', day: 'numeric' });
  return [
    {
      pluginId: '@timon/settings',
      id: GITHUB_STAR_NOTICE_ID,
      icon: 'github',
      title: t('notices.githubStar.title'),
      actions: [{ label: t('notices.githubStar.action'), href: GITHUB_REPOSITORY_URL, dismiss: true }],
    },
    {
      pluginId: '@timon/settings',
      id: DISCORD_NOTICE_ID,
      icon: 'discord',
      title: t('notices.discord.title'),
      body: t('notices.discord.body'),
      actions: [{ label: t('notices.discord.action'), href: DISCORD_INVITE_URL, dismiss: true }],
    },
    {
      pluginId: '@timon/settings',
      id: 'confirm-email-preview',
      title: t('notices.confirmEmail.title'),
      body: t('notices.confirmEmail.body'),
      actions: [{ label: t('notices.confirmEmail.action'), href: CONFIRM_EMAIL_HREF }],
    },
    {
      pluginId: '@timon/updates',
      id: `update-${UPDATE_PREVIEW_VERSION}`,
      icon: 'timon',
      title: t('updates.notice.available', { version: UPDATE_PREVIEW_VERSION }),
      actions: [{ label: t('updates.notice.update'), onSelect: () => { openUpdatePreview(); } }],
    },
    {
      pluginId: '@timon/updates',
      id: 'build-ends-preview',
      tone: 'warning',
      title: t('updates.notice.buildEnds', { date: ends }),
    },
    // The licence's two definitive cards (docs/NOTICES.md): paid features
    // paused once the offline tolerance ran out, and a licence refused for good.
    { pluginId: '@timon/settings', ...licenseNoticeInput({ kind: 'paused', id: 'license-paused-preview' }, { canEnterKey: true }) },
    { pluginId: '@timon/settings', ...licenseNoticeInput({ kind: 'refused', id: 'license-refused-preview' }, { canEnterKey: true }) },
    // An announcement as the daemon hands it, texts by language and a button
    // label of its own, turned into a card by the feed source's own code.
    ...previewFeedCards(),
  ];
}
