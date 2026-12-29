/**
 * The catalog under licence: the signed index, the pages, the images and the
 * archives the site serves to a licence (`/api/v1/licensed/*`, the site's
 * PRD-MARKETPLACE §11). The site alone decides what a licence opens; this
 * daemon proves which licence it holds, and never reads a right into its plan.
 *
 *  - The licence token goes to the official catalog (`BRAND.catalogUrl`) and
 *    nowhere else, in `Authorization`, over an address built here. A redirect
 *    is refused, never followed. A catalog set with `TIMON_MARKETPLACE_URL`
 *    never receives it.
 *  - The token is short-lived and the site tolerates no clock difference: one
 *    about to expire is renewed first by the licence refresh loop. The site
 *    answers every refusal with the same 404, an expired token included, so a
 *    404 is asked again once with a fresh token before it is believed.
 *  - An archive takes two requests: a grant for one download, then the bytes
 *    against that grant. Its address, size and SHA-256 are the signed index's,
 *    never the grant's.
 *  - An outage, a limit reached or an unreachable licensing service is never
 *    read as a refusal.
 *
 * No message here quotes the token, the grant, an address or a response body.
 */
import { z } from 'zod';
import { BRAND } from '../../brand.js';
import { ArchiveError, fetchCatalogArchive } from './archive.js';
import {
  CATALOG_TIMEOUT_MS, CATALOG_USER_AGENT, CatalogError, isPluginId, isRedirect, readCapped,
  type Downloaded, type FetchLike, type LicensedReader,
} from './client.js';
import { isMarketplaceVersion, type IndexVersion } from './contract.js';
import { ProDownloadError, presentableToken, requirePaid, type ProLicence } from './pro-download.js';

export const LICENSED_PREFIX = '/api/v1/licensed/';
export const GRANT_PATH = `${LICENSED_PREFIX}downloads`;
export const GRANT_HEADER = 'x-timon-download-grant';
const MAX_GRANT_BYTES = 4096;

/** Only the grant is read: what the archive must be comes from the signed index. */
const GrantSchema = z.object({ grant: z.string().regex(/^tmg_[A-Za-z0-9_-]{20,128}$/) });

/** Whether `url` is an address of the official catalog under licence. */
export function isLicensedUrl(url: string): boolean {
  try {
    const target = new URL(url);
    return target.origin === new URL(BRAND.catalogUrl).origin && !target.username && !target.password
      && target.pathname.startsWith(LICENSED_PREFIX);
  } catch {
    return false;
  }
}

/** The plugin and version of a licensed archive address, or `null` for any other address. */
export function licensedArchive(url: string): { pluginId: string; version: string } | null {
  if (!isLicensedUrl(url)) return null;
  const target = new URL(url);
  if (target.search || target.hash) return null;
  const [pluginId = '', file = '', ...rest] = target.pathname.slice(`${LICENSED_PREFIX}dl/`.length).split('/');
  if (!target.pathname.startsWith(`${LICENSED_PREFIX}dl/`) || rest.length > 0 || !file.endsWith('.tgz')) return null;
  const version = file.slice(0, -'.tgz'.length);
  return isPluginId(pluginId) && isMarketplaceVersion(version) ? { pluginId, version } : null;
}

export type LicensedCatalogDeps = {
  /** False: Timon is offline or the catalog module is off. */
  allowed: () => boolean;
  /** The catalog in use (`MarketplaceClient.origin()`). */
  catalog: () => string | null;
  licence: ProLicence;
  fetch?: FetchLike;
  timeoutMs?: number;
  archiveTimeoutMs?: number;
  /** Unix seconds. */
  now?: () => number;
};

type Request = { method: 'GET' | 'POST'; accept: string; max: number; body?: string };

export class LicensedCatalog implements LicensedReader {
  constructor(private readonly deps: LicensedCatalogDeps) {}

  private now(): number {
    return this.deps.now?.() ?? Math.floor(Date.now() / 1000);
  }

  /**
   * `open`: a paid licence is installed and the official catalog is in use, so
   * the site is worth asking. `waiting`: the licence only lapsed for want of
   * an answer, what it opened is neither asked nor dropped. `closed` otherwise.
   */
  access(): 'open' | 'waiting' | 'closed' {
    if (this.deps.catalog() !== BRAND.catalogUrl) return 'closed';
    const state = this.deps.licence.read();
    if (state.paid) return this.deps.licence.token() ? 'open' : 'closed';
    return state.lapse === 'offline' ? 'waiting' : 'closed';
  }

  private async once(path: string, token: string, request: Request): Promise<Downloaded> {
    const signal = AbortSignal.timeout(this.deps.timeoutMs ?? CATALOG_TIMEOUT_MS);
    try {
      const res = await (this.deps.fetch ?? fetch)(`${BRAND.catalogUrl}${path}`, {
        method: request.method,
        headers: {
          'user-agent': CATALOG_USER_AGENT,
          accept: request.accept,
          authorization: `Bearer ${token}`,
          ...(request.body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(request.body === undefined ? {} : { body: request.body }),
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'manual',
        signal,
      });
      if (!res.ok) {
        await res.body?.cancel().catch(() => undefined);
        if (isRedirect(res.status)) throw new CatalogError('redirect', 'the catalog redirected a request made under licence');
        if (res.status === 404) throw new CatalogError('not_found', 'not in the catalog', 404);
        throw new CatalogError('http_status', `the catalog answered HTTP ${res.status}`, res.status);
      }
      return { body: await readCapped(res, request.max), contentType: res.headers.get('content-type') };
    } catch (error) {
      if (error instanceof CatalogError) throw error;
      if (signal.aborted) throw new CatalogError('timeout', 'the catalog did not answer in time');
      throw new CatalogError('network', 'the catalog cannot be reached');
    }
  }

  /** One request; `insist` asks a 404 again with a renewed token. Throws `ProDownloadError` for the licence, `CatalogError` for the rest. */
  private async send(path: string, request: Request, insist: boolean): Promise<Downloaded> {
    if (!this.deps.allowed()) throw new CatalogError('offline', 'the plugin catalog is off');
    if (this.deps.catalog() !== BRAND.catalogUrl) throw new CatalogError('not_found', 'not in the catalog', 404);
    const token = await presentableToken(this.deps.licence, () => this.now());
    try {
      return await this.once(path, token, request);
    } catch (error) {
      if (!insist || !(error instanceof CatalogError) || error.code !== 'not_found') throw error;
      await this.deps.licence.renew();
      await requirePaid(this.deps.licence);
      const renewed = this.deps.licence.token();
      // Without a fresh token the site's 404 proves nothing: it may only mean "expired".
      if (this.deps.licence.read().offline) throw new ProDownloadError('license_unreachable');
      if (!renewed || renewed === token) throw error;
      return this.once(path, renewed, request);
    }
  }

  /**
   * GET `path` (under `LICENSED_PREFIX`). `not_found` is the site's refusal or
   * a licence that is no longer one; a licensing service out of reach is
   * `network`. `insist` false: one request, for what a page names.
   */
  async get(path: string, max: number, accept = 'application/json', insist = true): Promise<Downloaded> {
    if (!path.startsWith(LICENSED_PREFIX)) throw new CatalogError('bad_address', 'not an address under licence');
    try {
      return await this.send(path, { method: 'GET', accept, max }, insist);
    } catch (error) {
      if (!(error instanceof ProDownloadError)) throw error;
      if (error.code === 'license_unreachable') throw new CatalogError('network', 'the licence could not be renewed');
      throw new CatalogError('not_found', 'not in the catalog', 404);
    }
  }

  private async grant(target: { pluginId: string; version: string }): Promise<string> {
    let answer: Downloaded;
    try {
      answer = await this.send(GRANT_PATH, { method: 'POST', accept: 'application/json', max: MAX_GRANT_BYTES, body: JSON.stringify(target) }, true);
    } catch (error) {
      if (!(error instanceof CatalogError)) throw error;
      if (error.code === 'not_found') throw new ProDownloadError('not_entitled');
      // The day's limit, or the site's storage: both pass.
      if (error.status === 429 || error.status === 503) throw new ProDownloadError('not_configured');
      if (error.code === 'offline') throw new ArchiveError('offline', error.message);
      throw new ArchiveError(error.code === 'timeout' ? 'timeout' : error.code === 'redirect' ? 'redirect' : 'network', 'the download could not be authorised');
    }
    try {
      return GrantSchema.parse(JSON.parse(answer.body.toString('utf8')) as unknown).grant;
    } catch {
      throw new ArchiveError('network', 'the catalog answered something other than a download grant');
    }
  }

  /**
   * The archive of a version reserved to a licence (or marked Pro), its size
   * and SHA-256 checked against the signed index as any other. An archive that
   * is not served under licence is fetched without the token.
   */
  async archive(entry: Pick<IndexVersion, 'url' | 'size' | 'sha256'>): Promise<Buffer> {
    if (!this.deps.allowed()) throw new ArchiveError('offline', 'the plugin catalog is off');
    await requirePaid(this.deps.licence);
    const transport = { allowed: this.deps.allowed, fetch: this.deps.fetch, timeoutMs: this.deps.archiveTimeoutMs };
    const target = this.deps.catalog() === BRAND.catalogUrl ? licensedArchive(entry.url) : null;
    if (!target) return fetchCatalogArchive(entry, transport);
    const download = async (): Promise<Buffer> => {
      const grant = await this.grant(target);
      const token = await presentableToken(this.deps.licence, () => this.now());
      return fetchCatalogArchive(entry, { ...transport, licensed: { authorization: `Bearer ${token}`, [GRANT_HEADER]: grant } });
    };
    try {
      return await download();
    } catch (error) {
      // A grant serves once: a connection cut, or a grant that ran out on a slow start, takes another one. Never a loop.
      if (!(error instanceof ArchiveError) || !['network', 'http_status'].includes(error.code)) throw error;
      return download();
    }
  }
}
