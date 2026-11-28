import type { KeyObject } from 'node:crypto';
import type { ReleaseChannel } from './release-manifest.mjs';

export type NoticeTone = 'info' | 'warning' | 'success';
export type NoticeIcon = 'github' | 'discord' | 'timon' | 'x' | 'youtube';
/** One text for every language, or texts by language tag that hold `en`. */
export type NoticeText = string | Readonly<Record<string, string>>;
export interface FeedNotice {
  id: string;
  tone: NoticeTone;
  title: NoticeText;
  body: NoticeText;
  icon?: NoticeIcon;
  link?: string;
  actionLabel?: NoticeText;
  startsAt?: string;
  endsAt?: string;
  channels?: ReleaseChannel[];
  minVersion?: string;
  maxVersion?: string;
}
export interface NoticesPayload { schema: 1; issuedAt: string; expiresAt: string; notices: FeedNotice[] }
export interface NoticesEnvelope { keyId: string; payload: string; sig: string }
export interface NoticesPublicKey { keyId: string; publicKey: string; expiresAt?: string }
export interface NoticesKeyPair { privateKey: KeyObject; publicKey: string; keyId: string }

export const NOTICES_SCHEMA: 1;
export const NOTICES_SIGNATURE_DOMAIN: string;
export const NOTICES_URL: string;
export const NOTICE_TITLE_MAX: number;
export const NOTICE_BODY_MAX: number;
export const NOTICE_ACTION_LABEL_MAX: number;
export const NOTICE_LINK_MAX: number;
export const NOTICES_MAX: number;
export const NOTICES_ENVELOPE_MAX: number;
export const CLOCK_SKEW_MS: number;
export const DEFAULT_NOTICES_VALID_DAYS: number;
export const NOTICES_VALID_DAYS_MAX: number;
export const TONES: readonly NoticeTone[];
export const NOTICE_ICONS: readonly NoticeIcon[];
export const NOTICE_LOCALES: readonly string[];
export const NOTICES_KEY_ID: RegExp;
export const NOTICE_ID: RegExp;
export function noticesKeyIdFor(publicKey: string | KeyObject): string;
export function noticesKeyPair(privatePem: string | Buffer, publicPem: string | Buffer): NoticesKeyPair;
export function isNoticeLink(value: unknown): boolean;
export function validateNoticesPayload(payload: unknown): NoticesPayload;
export function composeNoticesPayload(input: { notices: unknown[]; previous?: NoticesPayload | null; now?: Date; validDays?: number }): NoticesPayload;
export function signNoticesPayload(payload: NoticesPayload, key: { privateKey: KeyObject; keyId: string }): NoticesEnvelope;
export function verifyNoticesFeed(input: string | Buffer | NoticesEnvelope, keyring: readonly NoticesPublicKey[], options?: { now?: Date; minIssuedAt?: string | null }): NoticesPayload;
export function activeNotices(payload: NoticesPayload, build: { channel: string; version: string; now?: Date }): FeedNotice[];
