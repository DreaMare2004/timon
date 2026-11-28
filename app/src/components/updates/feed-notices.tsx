'use client';

/**
 * The announcements of the signed notice feed (`timon-notices.json`,
 * docs/NOTICES.md), as an entry of the `notices` slot registered by the client
 * half of `@timon/updates`.
 *
 * The daemon has verified the feed and kept only what this build shows now;
 * this source turns each announcement into a card in the person's language
 * and takes down the ones the feed no longer lists. Title and body are text,
 * painted as text by the card; the link is an action that opens it in a new
 * window, never anything run, and only to a host of the contract's
 * allow-list, checked here again: an announcement whose link leaves it is not
 * shown at all. Read again every half hour and when the window comes back.
 */

import { useEffect } from 'react';
import { getLocale, t } from '@/lib/i18n';
import { NOTICE_ICONS, type NoticeIcon, type NoticeInput, type NoticeTone } from '@/lib/notices';
import { useNotices } from '@/components/notices/notice-context';

export const UPDATES_NOTICES_URL = '/api/ui/updates/notices';
/** Apart from the module's own cards (`update-<version>`): a feed id can never take one over. */
export const FEED_NOTICE_PREFIX = 'feed.';
export const FEED_REFRESH_MS = 30 * 60_000;

const TONES: readonly NoticeTone[] = ['info', 'warning', 'success'];
const ALLOWED_HOSTS = ['discord.gg', 'discord.com', 'youtube.com', 'www.youtube.com', 'youtu.be', 'x.com'];

/**
 * The contract's allow-list (`isNoticeLink`, scripts/notices-feed.mjs):
 * `https:`, no credentials, no port, and `timon-ai.com` or a subdomain, the
 * project's repositories on GitHub, Discord, YouTube or X. Checked on the
 * parsed address, so `..` and letter case are resolved first.
 */
export function feedLinkAllowed(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !url.hostname) return false;
  const host = url.hostname;
  if (host === 'timon-ai.com' || host.endsWith('.timon-ai.com')) return true;
  if (host === 'github.com') return url.pathname.startsWith('/ai-timon/');
  return ALLOWED_HOSTS.includes(host);
}

/** The text for `locale`: the exact tag, else its base language (`fr-CA` → `fr`), else `en`. */
export function pickFeedText(text: unknown, locale: string): string | null {
  if (typeof text === 'string') return text;
  if (!text || typeof text !== 'object' || Array.isArray(text)) return null;
  const texts = text as Record<string, unknown>;
  const base = locale.split('-')[0] ?? locale;
  for (const tag of [locale, base, 'en']) {
    if (Object.hasOwn(texts, tag) && typeof texts[tag] === 'string') return texts[tag] as string;
  }
  return null;
}

/**
 * The card of one announcement as the daemon hands it, in `locale`; `null`
 * when it cannot be shown as published (a link off the allow-list, a button
 * label without a link, a text missing).
 */
export function feedNoticeInput(raw: unknown, locale: string): (NoticeInput & { endsAt: string | null }) | null {
  if (!raw || typeof raw !== 'object') return null;
  const n = raw as Record<string, unknown>;
  if (typeof n.id !== 'string' || !TONES.includes(n.tone as NoticeTone)) return null;
  const title = pickFeedText(n.title, locale);
  const body = pickFeedText(n.body, locale);
  if (!title || !body) return null;
  const link = n.link ?? null;
  if (link !== null && !feedLinkAllowed(link)) return null;
  const actionLabel = n.actionLabel ?? null;
  if (actionLabel !== null && link === null) return null;
  const label = actionLabel === null ? t('notices.feed.open') : pickFeedText(actionLabel, locale);
  if (!label) return null;
  // A daemon newer than this app may name a logo it does not know: the tone's icon then.
  const icon = NOTICE_ICONS.includes(n.icon as NoticeIcon) ? n.icon as NoticeIcon : null;
  return {
    id: `${FEED_NOTICE_PREFIX}${n.id}`,
    tone: n.tone as NoticeTone,
    ...(icon ? { icon } : {}),
    title,
    body,
    actions: link ? [{ label, href: link, dismiss: true }] : [],
    dismissible: true,
    endsAt: typeof n.endsAt === 'string' ? n.endsAt : null,
  };
}

export function FeedNotices(): null {
  const notices = useNotices();
  const push = notices?.push;
  const remove = notices?.remove;
  useEffect(() => {
    if (!push || !remove) return;
    let shown = new Set<string>();
    let cancelled = false;
    const load = async () => {
      let list: unknown;
      try {
        const res = await fetch(UPDATES_NOTICES_URL, { cache: 'no-store' });
        if (!res.ok) return;
        list = ((await res.json()) as { notices?: unknown }).notices;
      } catch {
        return;
      }
      if (cancelled || !Array.isArray(list)) return;
      const next = new Set<string>();
      const locale = getLocale();
      for (const raw of list) {
        const card = feedNoticeInput(raw, locale);
        if (!card || (card.endsAt && Date.parse(card.endsAt) <= Date.now())) continue;
        const { endsAt: _endsAt, ...notice } = card;
        try {
          push(notice);
          next.add(notice.id);
        } catch {
          // A card the store refuses stays off screen; the others still show.
        }
      }
      for (const id of shown) if (!next.has(id)) remove(id);
      shown = next;
    };
    void load();
    const timer = setInterval(() => { void load(); }, FEED_REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') void load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [push, remove]);
  return null;
}
