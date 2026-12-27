/**
 * Shapes of the relay protocol, version 1, as this side reads them. The relay
 * is trusted to carry messages, not to be free of bugs: every frame is parsed,
 * and a frame that is not what the protocol says is dropped.
 */
import type { DriverErrorCode, InboundEvent } from '../driver.js';

export const PLATFORMS = ['slack', 'discord', 'telegram', 'whatsapp'] as const;
export type RelayPlatform = (typeof PLATFORMS)[number];

export const MAX_FRAME_BYTES = 512 * 1024;
export const FILE_CHUNK_BYTES = 256 * 1024;

export const CLOSE = { replaced: 4001, unauthorized: 4401, tooManyRequests: 4429 } as const;

export type RelayRoute = {
  readonly id: string;
  readonly platform: RelayPlatform;
  /** Slack team, Discord guild or `user:<id>`, Telegram chat, WhatsApp user. */
  readonly external: string;
  readonly label: string;
  readonly createdAt: number;
};

export type { LinkView as RelayLink } from '../views.js';

export type RelayFrame =
  | { t: 'challenge'; nonce: string; relay: string }
  | { t: 'ready'; host: string; platforms: Partial<Record<RelayPlatform, boolean>>; routes: RelayRoute[] }
  | { t: 'result'; id: string; ok: true; value: unknown }
  | { t: 'result'; id: string; ok: false; code: DriverErrorCode; message: string; retryAfterMs?: number }
  | { t: 'event'; id: string; route: string; event: InboundEvent | null }
  | { t: 'route.added'; route: RelayRoute }
  | { t: 'route.removed'; route: string; reason: 'app_removed' | 'revoked' };

const ERROR_CODES: ReadonlySet<string> = new Set<DriverErrorCode>([
  'bad_request', 'not_linked', 'not_allowed', 'platform_off', 'rate_limited', 'platform_error', 'too_large', 'unavailable',
]);

type Fields = Record<string, unknown>;
export const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown, max: number, min = 1): value is string => typeof value === 'string' && value.length >= min && value.length <= max;
const isPlatform = (value: unknown): value is RelayPlatform => PLATFORMS.includes(value as RelayPlatform);

/** `null`: not a frame of this protocol. */
export function parseFrame(text: string): RelayFrame | null {
  let frame: unknown;
  try { frame = JSON.parse(text); } catch { return null; }
  if (!isFields(frame)) return null;
  switch (frame.t) {
    case 'challenge':
      return isText(frame.nonce, 256) && isText(frame.relay, 2_048) ? { t: 'challenge', nonce: frame.nonce, relay: frame.relay } : null;
    case 'ready': {
      if (!isText(frame.host, 64) || !isFields(frame.platforms) || !Array.isArray(frame.routes)) return null;
      const { platforms } = frame;
      return {
        t: 'ready', host: frame.host,
        platforms: Object.fromEntries(PLATFORMS.map((name) => [name, platforms[name] === true])),
        routes: frame.routes.map(parseRoute).filter((route) => route !== null),
      };
    }
    case 'result': {
      if (!isText(frame.id, 64)) return null;
      if (frame.ok === true) return { t: 'result', id: frame.id, ok: true, value: frame.value };
      const error = isFields(frame.error) ? frame.error : {};
      return {
        t: 'result', id: frame.id, ok: false,
        code: ERROR_CODES.has(String(error.code)) ? error.code as DriverErrorCode : 'platform_error',
        message: isText(error.message, 1_000) ? error.message : 'The relay refused the request',
        ...(typeof error.retryAfterMs === 'number' && error.retryAfterMs >= 0 ? { retryAfterMs: error.retryAfterMs } : {}),
      };
    }
    case 'event':
      return isText(frame.id, 64) && isText(frame.route, 64) ? { t: 'event', id: frame.id, route: frame.route, event: parseEvent(frame.event) } : null;
    case 'route.added': {
      const route = parseRoute(frame.route);
      return route && { t: 'route.added', route };
    }
    case 'route.removed':
      return isText(frame.route, 64) ? { t: 'route.removed', route: frame.route, reason: frame.reason === 'revoked' ? 'revoked' : 'app_removed' } : null;
    default:
      return null;
  }
}

function parseRoute(value: unknown): RelayRoute | null {
  if (!isFields(value) || !isText(value.id, 64) || !isPlatform(value.platform) || !isText(value.external, 512)) return null;
  return {
    id: value.id, platform: value.platform, external: value.external,
    label: typeof value.label === 'string' ? value.label.slice(0, 200) : '',
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : 0,
  };
}

/** `null`: an event nobody could answer. It is acknowledged, or the relay would send it again for a minute. */
export function parseEvent(value: unknown): InboundEvent | null {
  if (!isFields(value) || !isFields(value.place) || !isFields(value.sender) || !isFields(value.reply)) return null;
  const { place, sender, reply, action } = value;
  if (!isText(value.externalId, 512) || !isText(value.conversation, 512) || !isText(place.id, 512) || !isText(sender.id, 512)) return null;
  if (!isText(value.text, 64_000, 0) || !Object.values(reply).every((item) => typeof item === 'string')) return null;
  if (value.kind !== 'message' && value.kind !== 'action') return null;
  const files = Array.isArray(value.files) ? value.files.filter(isFields) : [];
  return {
    externalId: value.externalId, kind: value.kind, conversation: value.conversation,
    place: { id: place.id, kind: place.kind === 'direct' ? 'direct' : 'group', ...(isText(place.name, 512) ? { name: place.name } : {}) },
    sender: { id: sender.id, isBot: sender.isBot === true, ...(isText(sender.name, 512) ? { name: sender.name } : {}) },
    addressed: value.addressed === true, text: value.text,
    ...(isFields(action) && typeof action.id === 'string' && typeof action.value === 'string' ? { action: { id: action.id, value: action.value } } : {}),
    files: files.flatMap(({ id, name, mime, size }) => (isText(id, 4_000)
      ? [{ id, name: isText(name, 512) ? name : 'file', mime: isText(mime, 255) ? mime : 'application/octet-stream', size: typeof size === 'number' ? size : 0 }]
      : [])),
    at: Number.isSafeInteger(value.at) ? Number(value.at) : 0,
    reply: reply as Record<string, string>,
  };
}

/** The public origin of a relay address, or an error a person can read. Plain http is for a relay on this machine only. */
export function relayOrigin(address: string): string {
  if (!URL.canParse(address)) throw new Error('The relay address is not a valid URL');
  const url = new URL(address);
  const local = ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) throw new Error('The relay address must start with https://');
  return url.origin;
}
