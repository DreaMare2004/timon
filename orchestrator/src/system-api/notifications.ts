/** System area `notifications`: the notification centre, and the push that follows it. */
import { backendBinaryPresentation, checkBackendBinaries } from '../backends/binary-check.js';
import { daemonMessage } from '../daemon-message.js';
import { dbApi, NOTIFICATION_DISMISS_ON, type NotificationRow } from '../db.js';
import { closePushFor, createNotification, dismissNotificationRow, resolveAnchor, startNotificationResolver } from '../notifications.js';
import { NOTIFICATION_SOUNDS_DIR } from '../paths.js';
import { dismissOrphanedPermissionNotifications } from '../permissions.js';
import type { DbViewer } from '../users/owned.js';
import { scopedDb } from '../users/scoped-db.js';
import { boundMethods } from './bound.js';
import type { SystemScope } from './index.js';

export type { NotificationDismissOn, NotificationType } from '../db.js';

export function open({ ctx }: SystemScope) {
  return {
    /** `null` when the centre is switched off. */
    create: createNotification,
    /** Closes what was said under an anchor: the reason for it is gone. */
    resolveAnchor,
    /** The code of a notification's text, for the webview to translate. */
    daemonMessage,
    /** What one viewer reads of the centre, and of the task or the mission a card names. */
    centreOf: (viewer: DbViewer | null) => boundMethods(scopedDb(viewer), [
      'listNotifications', 'countActiveNotificationsSummary', 'listActiveNotifications', 'dismissAllNotifications', 'getNotification', 'getTask', 'getMission',
    ]),
    /** Which agent raised each card. */
    agentsOf: (rows: Parameters<typeof dbApi.notificationAgents>[0]) => dbApi.notificationAgents(rows),
    /** What a warning about a backend's program lets the webview say in its own language, per card. */
    presentationsOf(rows: readonly NotificationRow[]) {
      const binaries = rows.some((n) => n.anchor?.startsWith('backend-binary:')) ? checkBackendBinaries() : [];
      return rows.map((n) => backendBinaryPresentation(n, binaries));
    },
    /** Dismisses one card, on the devices too; `false` when it already was. */
    dismiss: dismissNotificationRow,
    /** Closes on the devices the system notification of a card dismissed by another way. */
    closePushFor,
    /** What may close a card by itself. */
    DISMISS_ON: NOTIFICATION_DISMISS_ON,
    /** Closes the cards whose reason is gone, until the package unloads; first those no answer can reach since the last start. */
    startResolver(): void {
      ctx.effect(() => startNotificationResolver());
      dismissOrphanedPermissionNotifications();
    },
    /** Where the imported sounds are kept, a folder per account. */
    soundsDir: NOTIFICATION_SOUNDS_DIR,
  };
}
