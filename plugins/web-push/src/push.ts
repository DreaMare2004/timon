/**
 * Native Web Push — a system notification on the phone when a decision is
 * waiting, without going through a chat app.
 *
 * ── Where sending lives, and why here ───────────────────────────────────────
 * Sending starts from the DAEMON, not from the Next app. The alternative "the
 * daemon POSTs to the app, which pushes" was ruled out:
 *   - the daemon already owns the database exclusively — subscriptions and the
 *     delivery trace live there, and purging a dead subscription (410) is a
 *     database write, so the app would need one more round trip per deletion;
 *   - `createNotification` is the single chokepoint, and it is there; routing
 *     through the app would add a network hop, an auth surface and one more
 *     failure mode (app down = no push while the daemon still runs);
 *   - the lifecycle (closing the notification once the permission is
 *     resolved) is driven by the event resolver, on the daemon side too.
 * The app keeps two roles: same-origin proxy of the subscription routes, like
 * every other `/api/ui/*` route, and the service worker that shows the message.
 *
 * The VAPID pair stays with the daemon (`push` area): this package asks for a
 * message to be sent, and never holds the private key.
 */
import { randomUUID } from 'node:crypto';
import type { NotificationRow, PushSubscriptionRow } from '../../../orchestrator/src/db.js';
import type { PushFanoutResult } from '../../../orchestrator/src/notifications.js';
import { timon } from './timon.js';

/**
 * A notification's deep link, RELATIVE to the origin.
 *
 * Source of truth for building the URL, shared between the rail
 * (app/src/lib/notification-href.ts, same logic on the client) and the push
 * payload. Relative rather than absolute on purpose: the service worker
 * resolves the URL against its own origin, so a subscription taken from
 * `timon.localhost` opens localhost and one taken from the tailnet opens the
 * tailnet — with no public-URL environment variable to keep up to date.
 *
 * `board: false` when the Kanban is off or removed: a person's step has no page
 * to open then. The app paints its card without a link; a tap on the phone has
 * to land somewhere, and the notification centre, which this package requires,
 * holds the same card.
 */
export function notificationHref(
  n: Pick<NotificationRow, 'mission_id' | 'task_id' | 'anchor'>,
  { board = true }: { board?: boolean } = {},
): string | null {
  const egress = n.anchor ? EGRESS_ANCHOR.exec(n.anchor) : null;
  if (egress) return `/chat?mission=${encodeURIComponent(egress[1]!)}&egress=1`;
  if (n.mission_id) {
    const anchor = n.anchor ? `&highlight=${encodeURIComponent(n.anchor)}` : '';
    return `/chat?mission=${encodeURIComponent(n.mission_id)}${anchor}`;
  }
  const human = n.anchor ? HUMAN_STEP_ANCHOR.exec(n.anchor) : null;
  if (human && !board) return '/notifications';
  if (human) return `/kanban?human-step=${encodeURIComponent(human[1]!)}`;
  if (n.task_id) return `/chat?task=${encodeURIComponent(n.task_id)}`;
  if (n.anchor && n.anchor.startsWith('/')) return n.anchor;
  const consent = n.anchor ? PLUGIN_SECRET_ANCHOR.exec(n.anchor) : null;
  if (consent) return `/secrets?grant=${encodeURIComponent(consent[2]!)}&plugin=${encodeURIComponent(consent[1]!)}`;
  const launch = n.anchor ? PROVIDER_LAUNCH_ANCHOR.exec(n.anchor) : null;
  const proposal = n.anchor ? FORGE_PROPOSAL_ANCHOR.exec(n.anchor) : null;
  if (proposal) return `/?forge-proposal=${encodeURIComponent(proposal[2]!)}&forge-project=${encodeURIComponent(proposal[1]!)}`;
  if (launch) return `/?settings=${encodeURIComponent('models/backends')}&provider=${encodeURIComponent(launch[1]!)}`;
  const spawn = n.anchor ? PLUGIN_SPAWN_ANCHOR.exec(n.anchor) : null;
  if (spawn) return `/plugins?plugin=${encodeURIComponent(spawn[1]!)}`;
  return null;
}

/**
 * A plugin refused a mission, or past its quota (`plugin-spawn:<id>`,
 * `plugins/policy.ts`): the card opens the plugin's sheet in the gallery, where
 * a superadmin allows it to start missions from its rights (`policy-grants.ts`).
 */
const PLUGIN_SPAWN_ANCHOR = /^plugin-spawn:(.+)$/;

/**
 * A new outbound host for a mission (`egress/service.ts`): the card
 * opens the mission's chat with its Network view. Not `&highlight=`: that one
 * names a card of the thread, and the chat would page through the whole
 * history looking for it.
 */
const EGRESS_ANCHOR = /^egress:(.+)$/;

/**
 * A person's step waiting for its assignee (`human-step.ts`,
 * `human-step:<id>`): the card opens the step's form over the board, read
 * through the session-only step routes. Never the step's task: a named
 * assignee may not read the chain's tasks, which stay their owner's.
 */
const HUMAN_STEP_ANCHOR = /^human-step:([0-9a-f-]{36})$/i;

/**
 * A third-party launch refused because its program is not the file authorized
 * (`backends/launch-card.ts`): the card opens Settings › AI models ›
 * Backends on that provider, where the re-authorization is confirmed.
 */
const PROVIDER_LAUNCH_ANCHOR = /^provider-launch:(.+)$/;

/**
 * A publication on GitHub proposed for approval (`forge-proposals.ts`,
 * `forge-proposal:<project>:<id>`): the card opens the "Publish on GitHub"
 * dialog on it, over whatever page it lands on. A slug never holds a `:`;
 * not `?project=`, which names the workspace of the view.
 */
const FORGE_PROPOSAL_ANCHOR = /^forge-proposal:([a-z0-9][a-z0-9._-]*):([0-9a-f-]{36})$/i;

/**
 * The consent card a plugin raises when a secret it asks for is only shared
 * `global` (`secrets/plugins.ts`): it opens the Secrets page
 * with the grant pre-filled, for the operator to confirm. The anchor itself
 * stays as is — it is what closes the card once the grant exists. A secret
 * name never holds `:`, so the last one splits the plugin id from it.
 */
const PLUGIN_SECRET_ANCHOR = /^plugin-secret:(.+):([A-Z][A-Z0-9_]*)$/;

/**
 * Web Push tag: two notifications with the same tag REPLACE each other on the
 * device instead of piling up. Keyed on the anchor when there is one (= the
 * permission id, so one card = one system notification), otherwise on the
 * notification id.
 */
export function pushTag(n: Pick<NotificationRow, 'id' | 'anchor'>): string {
  return n.anchor ? `timon-anchor-${n.anchor}` : `timon-notif-${n.id}`;
}

export function pushTagForAnchor(anchor: string): string {
  return `timon-anchor-${anchor}`;
}

/** 404/410 = the subscription no longer exists on the browser's push service.
 *  Keeping it would retry a dead endpoint forever, on every notification. */
function isGone(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}

type SendResult = { status: 'sent' | 'gone' | 'failed'; error: string | null };

const EMPTY_FANOUT: PushFanoutResult = {
  configured: false, targeted: 0, delivered: 0, failed: 0, gone: 0, skipped: 0,
};

async function sendRaw(row: PushSubscriptionRow, payload: unknown): Promise<SendResult> {
  try {
    await timon.push.send(row, payload);
    timon.push.setSubscriptionError(row.id, null);
    return { status: 'sent', error: null };
  } catch (err) {
    const e = err as { statusCode?: number; message?: string };
    const label = row.device_label ?? row.id.slice(0, 8);
    if (isGone(e.statusCode)) {
      timon.push.deleteSubscription(row.id);
      console.log(`[push] subscription purged (${e.statusCode}) — ${label}`);
      return { status: 'gone', error: null };
    }
    const detail = `${e.statusCode ?? '?'} ${e.message ?? 'unknown error'}`;
    timon.push.setSubscriptionError(row.id, detail);
    console.warn(`[push] send failed — ${label}: ${detail}`);
    return { status: 'failed', error: detail };
  }
}

/**
 * Fan-out of a notification to every subscribed device.
 *
 * Deliberately limited to `action_required`: `alert` and `report` would drown
 * the channel. The filter lives here (not with the caller) so it stays the
 * only place to change the day routing gets finer.
 */
export async function pushNotification(
  n: NotificationRow,
  opts?: {
    /**
     * Id of the permission that can be resolved INLINE from the notification
     * (Approve / Deny buttons). Set only when the decision really is a yes/no:
     * an `ask_user` card expects a form, two buttons would miss the point — it
     * stays a deep link only.
     */
    permissionId?: string | null;
  },
): Promise<PushFanoutResult> {
  if (n.type !== 'action_required') return { ...EMPTY_FANOUT };
  if (!timon.push.isConfigured()) return { ...EMPTY_FANOUT };

  const subs = timon.push.listSubscriptions();
  const result: PushFanoutResult = {
    ...EMPTY_FANOUT, configured: true, targeted: subs.length,
  };
  if (subs.length === 0) return result;

  const payload = {
    kind: 'notification' as const,
    id: n.id,
    title: n.title,
    body: n.body ?? '',
    tag: pushTag(n),
    url: notificationHref(n, { board: timon.kit.moduleActive('@timon/kanban') }),
    urgent: n.urgent === 1,
    permissionId: opts?.permissionId ?? null,
    // A card relayed from another machine of the fleet: the service worker
    // answers it and opens it on THAT machine, not on the active one.
    machineId: timon.push.relayedMachineId(n.source),
  };

  await Promise.all(
    subs.map(async (sub) => {
      // Idempotent per (notification, subscription) PAIR: a device already
      // served is not notified again, a failing device does not stop the others.
      if (timon.push.wasDelivered(n.id, sub.id)) { result.skipped += 1; return; }
      const { status, error } = await sendRaw(sub, payload);
      if (status === 'gone') { result.gone += 1; return; } // row deleted, nothing to record
      if (status === 'sent') result.delivered += 1;
      else result.failed += 1;
      timon.push.recordDelivery(n.id, sub.id, status, error);
    }),
  );
  return result;
}

/**
 * Closes the notifications carrying this tag on the devices — called when the
 * permission is resolved or expires: the card is no longer actionable, leaving
 * it in the phone's drawer is only a false positive.
 * No delivery trace here: it is a transient order, not a notification.
 */
export async function pushCloseTag(tag: string): Promise<void> {
  if (!timon.push.isConfigured()) return;
  const subs = timon.push.listSubscriptions();
  if (subs.length === 0) return;
  const payload = { kind: 'close' as const, tag };
  await Promise.all(subs.map((sub) => sendRaw(sub, payload)));
}

/** A device subscription (POST from the browser, through the app's proxy). */
export function subscribeDevice(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceLabel?: string | null;
}): PushSubscriptionRow {
  const existing = timon.push.findSubscription(input.endpoint);
  return timon.push.saveSubscription({
    id: existing?.id ?? randomUUID(),
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    deviceLabel: input.deviceLabel ?? null,
  });
}

export function unsubscribeDevice(endpoint: string): boolean {
  return timon.push.deleteSubscriptionByEndpoint(endpoint);
}
