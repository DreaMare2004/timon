/**
 * The driver of the official mode: any platform, through the relay. One
 * connection of Timon can hold several routes (two chats, three workspaces), so
 * what the relay names inside a route is named here inside the connection.
 */
import { createHash } from 'node:crypto';
import { DriverError, isDriverError, type Driver, type InboundEvent, type OfficialMode, type Reply } from './driver.js';
import type { RelayClient } from './relay/client.js';
import { isFields, type RelayRoute } from './relay/protocol.js';

/** Travels in a reply, and is taken out before the relay sees it: the rest is signed. */
const ROUTE = 'timon:route';
/** What Timon takes for an id. */
const MAX_ID = 256;
const MAX_FILE_BYTES = 18 * 1024 * 1024;

const within = (route: RelayRoute, id: string): string => (id === route.external ? id : `${route.external}/${id}`);
const bounded = (id: string): string => (id.length <= MAX_ID ? id : `sha256:${createHash('sha256').update(id).digest('hex')}`);

/** The same event with ids that stay unique over every route of the connection. */
export function eventOfRoute(route: RelayRoute, event: InboundEvent, official: OfficialMode): InboundEvent {
  return {
    ...event,
    externalId: bounded(`${route.external}/${event.externalId}`),
    conversation: bounded(within(route, event.conversation)),
    place: { ...event.place, id: bounded(within(route, event.place.id)), name: event.place.name || route.label },
    sender: { ...event.sender, id: bounded(official.senderIds === 'route' ? `${route.external}/${event.sender.id}` : event.sender.id) },
    ...(event.files ? { files: event.files.map((file) => ({ ...file, id: `${route.id} ${file.id}` })) } : {}),
    reply: { ...event.reply, [ROUTE]: route.id },
  };
}

export function officialDriver(client: RelayClient, official: OfficialMode): Driver {
  const target = ({ [ROUTE]: route = '', ...reply }: Reply): { route: string; reply: Reply } => ({ route, reply });
  const messageOf = (value: unknown): string => {
    if (!isFields(value) || typeof value.message !== 'string') throw new DriverError('platform_error', 'The relay did not say what it sent');
    return value.message;
  };
  const content = (message: { text: string; buttons?: readonly object[] }) => ({ text: message.text, ...(message.buttons?.length ? { buttons: message.buttons } : {}) });

  return {
    text: 'markdown',
    maxButtons: official.platform === 'whatsapp' ? 10 : 25,
    async send(to, message) {
      const { route, reply } = target(to);
      return messageOf(await client.call(route, 'send', { reply, ...content(message) }, undefined, message.key));
    },
    // A message sent on WhatsApp cannot be changed.
    ...(official.platform === 'whatsapp' ? {} : {
      async edit(to: Reply, id: string, message: { text: string; buttons?: readonly object[] }) {
        const { route, reply } = target(to);
        // No list at all would leave the buttons of the message as they are.
        await client.call(route, 'edit', { reply, message: id, text: message.text, buttons: message.buttons ?? [] });
      },
    }),
    async react(to, state) {
      const { route, reply } = target(to);
      await client.call(route, 'react', { reply, state });
    },
    async typing(to) {
      const { route, reply } = target(to);
      await client.call(route, 'typing', { reply });
    },
    /** One page is one page of one route: `<route>` or `<route> <its own cursor>`. */
    async places(cursor) {
      const [id, inner] = cursor?.split(/ (.*)/s) ?? [];
      const { routes } = client;
      const at = id === undefined ? 0 : routes.findIndex((route) => route.id === id);
      const route = routes[at];
      if (!route) return { places: [] };
      const value = await client.call(route.id, 'places', inner ? { cursor: inner } : {}).catch((error: unknown) => {
        if (isDriverError(error, 'not_allowed')) return {};
        throw error;
      });
      const found = isFields(value) && Array.isArray(value.places) ? value.places.filter(isFields) : [];
      const more = isFields(value) && typeof value.cursor === 'string' ? value.cursor : '';
      const next = more ? `${route.id} ${more}` : routes[at + 1]?.id;
      return {
        places: found.flatMap((place) => (typeof place.id === 'string' && place.id
          ? [{ id: bounded(within(route, place.id)), name: typeof place.name === 'string' && place.name ? place.name : route.label, kind: place.kind === 'direct' ? 'direct' as const : 'group' as const }]
          : [])),
        ...(next === undefined ? {} : { cursor: next }),
      };
    },
    async post(placeId, message) {
      const route = client.routes.find(({ external }) => placeId === external || placeId.startsWith(`${external}/`)); // portability: ids of a platform, not a path
      if (!route) throw new DriverError('not_linked', 'This place is not linked any more');
      const place = placeId === route.external ? placeId : placeId.slice(route.external.length + 1);
      return messageOf(await client.call(route.id, 'post', { place, text: message.text }));
    },
    async getFile(file, signal) {
      const [route = '', id = ''] = file.id.split(/ (.*)/s);
      return client.getFile(route, id, { maxBytes: MAX_FILE_BYTES, signal });
    },
    async sendFile(to, file, signal) {
      const { route, reply } = target(to);
      await client.sendFile(route, reply, file, signal);
    },
    close: () => client.close(),
  };
}
