import type { PluginContext } from '../../../packages/sdk/src/index.js';
import { DriverError, installMessaging, type OfficialMode } from '../../../packages/messaging-kit/src/index.js';

/** The 24 hours of WhatsApp, less the minute the relay keeps for itself: the refusal, with its reason, is ours. */
const WINDOW = (24 * 60 - 1) * 60_000;
const open = (at: number): boolean => at > Date.now() - WINDOW && at <= Date.now();
const prefix = (connection: string): string => `window/${connection}/`;
const key = (connection: string, route: string): string => `${prefix(connection)}${route}/`;

export function whatsapp(kv: PluginContext['storage']['kv']): OfficialMode {
  return {
    platform: 'whatsapp',
    ownerOf: ({ external, label }) => ({ id: external, name: label }),
    validateLink: (url) => /^https:\/\/wa\.me\/[1-9]\d{5,14}\?text=[A-Za-z0-9_-]{16,64}$/.test(url),
    async accept(connection, route, event) {
      if (event.place.kind !== 'direct' || event.sender.id !== route.external || event.sender.isBot || !event.addressed) return false;
      const id = key(connection, route.id);
      // A retry or an older delivery cannot move the window back. Never trust a future timestamp.
      const at = Math.min(Date.now(), event.at);
      const last = await kv.get<number>(id) ?? 0;
      if (at > last && open(at)) await kv.set(id, at);
      return true;
    },
    async beforeCall(connection, route, op, messageKey) {
      if (op === 'places' || op === 'file.get') return;
      const id = key(connection, route.id);
      // The host retries a failed receipt. A later message must never release an expired answer.
      const refused = messageKey && id + messageKey;
      const expired = refused && await kv.get<boolean>(refused);
      if (expired || !open(await kv.get<number>(id) ?? 0)) {
        if (refused && !expired) await kv.set(refused, true);
        throw new DriverError('not_allowed', 'Not sent. WhatsApp requires a message from this person within the last 24 hours.');
      }
    },
    async forget(connection, route) {
      for (const row of await kv.list(route ? key(connection, route) : prefix(connection))) await kv.del(row.key);
    },
  };
}

export function apply(ctx: PluginContext): void {
  installMessaging(ctx, { official: whatsapp(ctx.storage.kv) });
}
