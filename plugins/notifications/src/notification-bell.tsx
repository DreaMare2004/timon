import { createElement, Fragment, useEffect, useId, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { AnchoredPopover, Button, cn } from '@timon/ui';
import {
  AccountLinkDialog, PluginPermissionDialog, reportNoUnread, usePathname, type AccountLinkDialogTarget, type PluginPermissionTarget,
} from '@timon/system';
import { bellBadgeText } from './bell-badge.js';
import {
  ActionOnlyToggle,
  MarkAllReadButton,
  NotificationFeed,
  SeeAllLink,
  useNotificationFeed,
} from './notification-feed.js';
import { Scope } from './scope.js';
import { t } from './strings.js';

/** The bell button: opens a dropdown of the recent notifications, with a
 *  link to the archive page. The button is the same fixed 36px square whether
 *  or not there is a count: the badge is absolutely positioned, so it never
 *  moves the bar (which on a phone folds away on scroll — a width change here
 *  would re-trigger it).
 *
 *  The same button in every compact zone: under it on the top bar's line
 *  (`below`), next to it in a sidebar (`beside`). The panel is the shared
 *  `AnchoredPopover`, which keeps it inside the window. */
export function NotificationBell({ placement = 'below' }: { placement?: 'below' | 'beside' } = {}) {
  const feed = useNotificationFeed();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<PluginPermissionTarget | null>(null);
  const [accountLink, setAccountLink] = useState<AccountLinkDialogTarget | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const badge = bellBadgeText(feed.total);
  const label = badge ? t('notifications.bell.unread', { count: badge }) : t('notifications.bell.open');
  const close = () => setOpen(false);

  // Nothing unread: the badge a push left on the app's icon is stale.
  useEffect(() => {
    if (!feed.loading && feed.total === 0) reportNoUnread();
  }, [feed.loading, feed.total]);

  // A route change (a row followed, "See all") closes the panel.
  useEffect(() => { setOpen(false); setPermission(null); setAccountLink(null); }, [pathname]);

  return (
    <>
      <Button
        ref={button}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative z-10 shrink-0 text-muted-foreground hover:text-foreground',
          (open || pathname === '/notifications') && 'text-foreground',
        )}
      >
        <Bell className="size-4" />
        {badge && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0.5 top-0.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[9px] font-bold tabular-nums leading-4 text-white"
          >
            {badge}
          </span>
        )}
      </Button>
      <AnchoredPopover
        open={open}
        onClose={close}
        anchorRef={button}
        placement={placement}
        id={panelId}
        label={t('notifications.bell.open')}
      >
        <Scope>
        <div className="flex shrink-0 items-center gap-2 px-3 pb-1 pt-2.5">
          <span className="text-sm font-semibold">{t('notifications.bell.open')}</span>
          {feed.total > 0 && (
            <span className="rounded-full bg-muted px-1.5 text-[10.5px] font-medium tabular-nums text-muted-foreground">{feed.total}</span>
          )}
          <span className="ml-auto">
            <MarkAllReadButton onClick={feed.markAllRead} disabled={feed.total === 0} />
          </span>
        </div>
        {/* Its own line: next to "Mark all as read" it does not fit 352px in French. */}
        <div className="shrink-0 px-2 pb-1">
          <ActionOnlyToggle on={feed.actionOnly} onToggle={feed.toggleActionOnly} />
        </div>
        <NotificationFeed
          items={feed.items}
          loading={feed.loading}
          filtered={feed.filtered}
          actionOnly={feed.actionOnly}
          onRead={feed.markRead}
          onNavigate={close}
          onPermissionReview={(target) => {
            close();
            setPermission(target);
          }}
          onAccountLinkReview={(linkId) => {
            close();
            setAccountLink({ linkId });
          }}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5"
        />
        <div className="shrink-0 px-2 pb-2 pt-1">
          <SeeAllLink onClick={close} />
        </div>
        </Scope>
      </AnchoredPopover>
      <PluginPermissionDialog
        target={permission}
        onClose={() => setPermission(null)}
        restoreFocus={() => button.current?.focus()}
      />
      <AccountLinkDialog
        target={accountLink}
        onClose={() => setAccountLink(null)}
        restoreFocus={() => button.current?.focus()}
      />
    </>
  );
}
