/**
 * The licence side of a download made under licence (`licensed.ts`): the
 * rights in force, a token fit to be presented, and the refusals a person
 * reads.
 *
 *  - Without paid rights nothing is requested at all.
 *  - The token is short-lived and the site tolerates no clock difference: one
 *    about to expire is renewed first by the licence refresh loop.
 *  - Offline is never read as an invalid licence.
 *
 * No message here quotes the token, an address or a response body.
 */
import { readFileSync } from 'node:fs';
import { BRAND } from '../../brand.js';
import { paidRightsLapse, renewLicenseNow } from '../../license/refresh.js';
import { licenseState } from '../../license/index.js';
import { LICENSE_FILE } from '../../paths.js';

/** A token with less than this left is renewed before it is presented. */
export const TOKEN_MARGIN_SECONDS = 120;

export const PRO_REFUSAL_CODES = [
  'license_required', 'license_invalid', 'license_inactive', 'not_entitled', 'not_configured', 'license_unreachable',
] as const;
export type ProRefusalCode = (typeof PRO_REFUSAL_CODES)[number];

export const PRICING_URL = `https://${BRAND.domain}/pricing`;

/** What the person or the operator reads, gesture included: the CLI prints it as it is. */
const MESSAGES: Record<ProRefusalCode, string> = {
  license_required: `this plugin is part of Timon Pro or reserved to some licences, and is downloaded with an active licence: activate yours in Settings > License or with \`timon license activate <key>\`; plans at ${PRICING_URL}`,
  license_invalid: 'the plugin catalog did not accept this licence: activate it again with your key, in Settings > License or with `timon license activate <key>`',
  license_inactive: `this licence is no longer active: renew it, then try again; plans at ${PRICING_URL}`,
  not_entitled: `your plan does not include this plugin; see the plans at ${PRICING_URL}`,
  not_configured: 'the plugin catalog cannot deliver Pro plugins at the moment: try again later',
  license_unreachable: 'Timon could not reach the licensing service to refresh your licence: check the connection, then try again',
};

export class ProDownloadError extends Error {
  constructor(readonly code: ProRefusalCode) {
    super(MESSAGES[code]);
    this.name = 'ProDownloadError';
  }
}

export type ProLicence = {
  read(): {
    /** Paid rights are in force. */
    paid: boolean;
    /** Paid rights were lost: `offline` without an answer, `refused` by the server. */
    lapse: 'offline' | 'refused' | null;
    /** The licensing service has not answered since the token was last renewed. */
    offline: boolean;
  };
  /** The installed token, `null` when there is none. */
  token(): string | null;
  /** One renewal through the licence refresh loop. */
  renew(): Promise<void>;
};

/** The licence of this daemon. */
export function installedLicence(): ProLicence {
  return {
    read() {
      const state = licenseState();
      return {
        paid: state.status === 'valid',
        lapse: paidRightsLapse(state)?.cause ?? null,
        offline: state.offlineSince !== null,
      };
    },
    token() {
      try {
        return readFileSync(LICENSE_FILE, 'utf8').trim() || null;
      } catch {
        return null;
      }
    },
    renew: renewLicenseNow,
  };
}

/** `exp` of a token in Unix seconds, `0` when it cannot be read: such a token is renewed. */
function expiryOf(token: string): number {
  try {
    const claims = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8')) as { exp?: unknown };
    return typeof claims.exp === 'number' ? claims.exp : 0;
  } catch {
    return 0;
  }
}

/** Throws unless paid rights are in force, once an expired licence had its chance to be renewed. */
export async function requirePaid(licence: ProLicence): Promise<void> {
  let state = licence.read();
  // An expired paid licence whose key is still here is renewed; Free asks nobody.
  if (!state.paid) {
    await licence.renew();
    state = licence.read();
  }
  if (state.paid) return;
  if (state.lapse === 'offline') throw new ProDownloadError('license_unreachable');
  throw new ProDownloadError(state.lapse === 'refused' ? 'license_inactive' : 'license_required');
}

/** The installed token, renewed first when it is about to expire. */
export async function presentableToken(licence: ProLicence, now: () => number): Promise<string> {
  let token = licence.token();
  if (!token) throw new ProDownloadError('license_required');
  if (expiryOf(token) - now() < TOKEN_MARGIN_SECONDS) {
    await licence.renew();
    await requirePaid(licence);
    token = licence.token() ?? token;
    // Still expired: the renewal did not go through, and the site would call it invalid.
    if (expiryOf(token) <= now()) throw new ProDownloadError('license_unreachable');
  }
  return token;
}
