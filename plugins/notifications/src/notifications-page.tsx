import { createElement, Fragment, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { cn, formatDateTime } from '@timon/ui';
import {
  ChatLink, CopyNotificationButton, notificationHref, NotificationKindBadge, PluginPermissionNotificationAction, PRODUCT_NAME, renderSlotEntries, sseOn,
  systemNotificationText, useBoardOn, useProviderAccess, useSlotEntries, type SystemNotificationPresentation,
} from '@timon/system';
import { NotificationFeedSettings } from './notification-feed-settings.js';
import { t } from './strings.js';

type NotificationType = 'action_required' | 'alert' | 'report';

type Notification = {
  id: string;
  type: NotificationType;
  urgent: number;
  title: string;
  body: string | null;
  task_id: string | null;
  mission_id: string | null;
  anchor: string | null;
  created_at: number;
  read_at: number | null;
  dismissed_at: number | null;
  /** Agent that raised it; null = Timon itself. */
  agent?: string | null;
  presentation?: SystemNotificationPresentation;
  message_code?: string | null;
};

function fmtDate(ts: number): string {
  return formatDateTime(ts, {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/** The archive: every card, dismissed ones included, with what the bell lists and this device's switch above. */
export function NotificationsPage() {
  const providers = useProviderAccess();
  const board = useBoardOn();
  // This device's switch only: the other notification settings stay in the settings.
  const pushSettings = useSlotEntries('settings.notifications').filter((entry) => entry.key === 'push');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch('/api/ui/notifications?archived=true&limit=200', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json() as { notifications?: Notification[] };
        if (active) setNotifications(data.notifications ?? []);
      } catch { /* Keep the last known archive. */ }
      finally { if (active) setLoading(false); }
    };
    void refresh();
    const unsubscribe = sseOn('notifications_changed', refresh);
    return () => { active = false; unsubscribe(); };
  }, []);

  const typeLabel: Record<NotificationType, string> = {
    action_required: t('notifications.kind.action_required'),
    alert: t('notifications.kind.alert'),
    report: t('notifications.kind.report'),
  };

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-4">
        <div className="mb-6 flex items-center gap-3">
          <Bell className="size-5 text-muted-foreground" />
          <h1 className="text-lg font-semibold">{t('notifications.archiveTitle')}</h1>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {notifications.length}
          </span>
        </div>

        {/* Opt-in Web Push (package `web-push`) — the browser requires a user gesture,
            hence the explicit button. Placed here because this is the page reachable in one
            tap from the rail, including on phone. */}
        <div className="mb-6 flex flex-col gap-3">
          {renderSlotEntries(pushSettings)}
          <NotificationFeedSettings />
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">{t('notifications.loading')}</p>
        ) : notifications.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('notifications.empty')}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {notifications.map((n) => {
              const href = notificationHref(n, { providers, board });
              const display = systemNotificationText(n);

              const card = (
                <div
                  className={cn(
                    'rounded-xl bg-panel-card/80 px-4 py-3 transition-colors hover:bg-muted/50',
                    n.dismissed_at && 'opacity-60',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <NotificationKindBadge n={n} urgent={n.urgent === 1} label={n.urgent === 1 ? t('notifications.urgent') : typeLabel[n.type]} />
                        {n.dismissed_at && (
                          <span className="rounded-full bg-muted px-1.5 py-px text-[9.5px] font-semibold text-muted-foreground">{t('notifications.dismissed')}</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[13.5px] font-semibold leading-snug">{display.title}</p>
                      {display.body && <p className="mt-1 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-muted-foreground">{display.body}</p>}
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-0.5 text-[10.5px] text-muted-foreground/70">
                      <span data-notification-agent className="font-medium text-muted-foreground">{n.agent ?? PRODUCT_NAME}</span>
                      <span className="tabular-nums">{fmtDate(n.created_at)}</span>
                      <CopyNotificationButton notification={display} className="mt-1 size-6" />
                    </span>
                  </div>
                  {!href && <PluginPermissionNotificationAction notification={n} />}
                </div>
              );

              return href ? (
                <div key={n.id}>
                  <ChatLink href={href}>{card}</ChatLink>
                  <PluginPermissionNotificationAction notification={n} />
                </div>
              ) : (
                <div key={n.id}>{card}</div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
