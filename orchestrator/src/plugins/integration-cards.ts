/**
 * The HTML cards of a messaging turn: whether a platform can take one, what is
 * told when it cannot, and the shape of a tap coming back. Pure: no database,
 * no clock, no daemon state.
 */
import { randomBytes } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { visibleText } from '../third-party-text.js';
import { IntegrationQueueError } from './integration-error.js';
import { normalizePlace, normalizeSender } from './integration-inbound.js';
import type { PluginMessagePlace, PluginMessageSender, PluginTransportCards } from './integration-types.js';

/** Cards one answer carries. An agent may show many more in Timon. */
export const MAX_REPLY_CARDS = 5;
export const MAX_CARD_DATA_BYTES = 4096;

/** 16 characters, so that it fits with some data in a button of a few dozen bytes. */
export const newCardId = (): string => randomBytes(12).toString('base64url');

export function cardFits(html: string, limits: PluginTransportCards): boolean {
  if (Buffer.byteLength(html, 'utf8') > limits.maxHtmlBytes) return false;
  return limits.maxCompressedBytes === undefined || deflateSync(html, { level: 9 }).byteLength <= limits.maxCompressedBytes;
}

export type CardNoticeReason = 'too_large' | 'refused' | 'unconfirmed' | 'gone';
const REASONS: Record<CardNoticeReason, string> = {
  too_large: 'it is too large for this service',
  refused: 'the service did not take it',
  unconfirmed: 'its delivery could not be confirmed',
  gone: 'it is no longer available',
};
/** What the person reads in place of a card. */
export const cardNotice = (title: string, reason: CardNoticeReason): string => `The card "${title}" stayed in Timon: ${REASONS[reason]}.`;
export const extraCardsNotice = (count: number): string => `${count} more card(s) stayed in Timon.`;

/** What the agent is told when it shows a card its messaging turn cannot carry. */
export function oversizedCardNote(limits: PluginTransportCards): string {
  const compressed = limits.maxCompressedBytes === undefined ? '' : ` and ${limits.maxCompressedBytes} once compressed (zlib level 9)`;
  return `This card is shown in Timon, but it is over what the messaging service of this conversation takes: `
    + `at most ${limits.maxHtmlBytes} bytes of HTML${compressed}. The person there will only get its title and a short note. `
    + 'If they need it there, show a shorter one.';
}

export type NormalizedCardAction = {
  externalId: string;
  cardId: string;
  data: string;
  sender: PluginMessageSender;
  place?: PluginMessagePlace;
};

const invalid = (what: string) => new IntegrationQueueError(400, `Invalid card action: ${what}`);

/** Throws a 400 on anything else than a tap the queue can keep. */
export function normalizeCardAction(received: unknown): NormalizedCardAction {
  if (!received || typeof received !== 'object') throw invalid('object expected');
  const { externalId, cardId, data, sender, place } = received as Record<string, unknown>;
  const identifier = (value: unknown, what: string): string => {
    if (typeof value !== 'string' || !value.trim() || value.length > 256) throw invalid(what);
    return value;
  };
  if (typeof data !== 'string' || Buffer.byteLength(data, 'utf8') > MAX_CARD_DATA_BYTES || !visibleText(data)) throw invalid('data');
  return {
    externalId: identifier(externalId, 'externalId'), cardId: identifier(cardId, 'cardId'), data,
    sender: normalizeSender(sender), ...(place === undefined || place === null ? {} : { place: normalizePlace(place) }),
  };
}
