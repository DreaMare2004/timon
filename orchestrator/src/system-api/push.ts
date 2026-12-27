/**
 * System area `push`: the devices subscribed to Web Push, what was delivered to
 * them, and the sender. The VAPID private key stays behind `send`: nothing here
 * returns it.
 */
import { dbApi } from '../db.js';
import { relayedMachineId } from '../machines/relayed.js';
import { registerPushSink, type PushSink } from '../notifications.js';
import { getVapidPublicKey, isPushConfigured, sendWebPush } from '../web-push-sender.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  return {
    isConfigured: isPushConfigured,
    publicKey: getVapidPublicKey,
    send: sendWebPush,
    /** Receives every notification the centre creates, until the package unloads. */
    registerSink(sink: PushSink): void {
      ctx.effect(() => registerPushSink(sink));
    },
    /** The machine of the fleet a relayed card came from, or `null`. */
    relayedMachineId,
    listSubscriptions: () => dbApi.listPushSubscriptions(),
    findSubscription: (endpoint: string) => dbApi.getPushSubscriptionByEndpoint(endpoint),
    saveSubscription: (row: Parameters<typeof dbApi.upsertPushSubscription>[0]) => dbApi.upsertPushSubscription(row),
    deleteSubscription: (id: string) => dbApi.deletePushSubscription(id),
    deleteSubscriptionByEndpoint: (endpoint: string) => dbApi.deletePushSubscriptionByEndpoint(endpoint),
    setSubscriptionError: (id: string, error: string | null): void => { dbApi.setPushSubscriptionError(id, error); },
    wasDelivered: (notificationId: string, subscriptionId: string) => dbApi.wasPushDelivered(notificationId, subscriptionId),
    recordDelivery: (...delivery: Parameters<typeof dbApi.recordPushDelivery>): void => { dbApi.recordPushDelivery(...delivery); },
  };
}
