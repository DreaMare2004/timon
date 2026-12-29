import * as z from '../../../orchestrator/node_modules/zod/mini/index.js';
import { DriverError, patiently, type DriverSession } from '../../../packages/messaging-kit/src/index.js';
import { missing, scopes, wrongApp, wrongBot } from './manifest.js';

export const id = z.string().check(z.regex(/^[A-Z][A-Z0-9]{1,63}$/));
export const timestamp = z.string().check(z.regex(/^\d{1,16}\.\d{1,10}$/));
export const invalid = () => new DriverError('platform_error', 'Unexpected response from Slack');
export const refused = (reason: string) => new DriverError('not_allowed', reason);
const response = z.object({ ok: z.boolean(), error: z.optional(z.string()), needed: z.optional(z.string()) });

export function read<T>(schema: z.ZodMiniType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw invalid();
  return result.data;
}

/** Methods that take their arguments from the address. */
const READS = new Set(['bots.info', 'files.info', 'users.conversations', 'users.info', 'conversations.info', 'conversations.replies']);
/** What only makes an event clearer must not hold it. */
const LOOKUP_MS = 2_000;
const REQUEST_MS = 30_000;
/** 18 MB on a slow line. */
const TRANSFER_MS = 110_000;
const REMEMBERED_NAMES = 1_000;
const named = z.optional(z.nullable(z.string()));

type Access = Pick<DriverSession, 'fetch' | 'signal' | 'secrets'>;
export type Bot = { team: string; user: string; app: string; name: string };

export class SlackApi {
  readonly #paused = new Map<string, number>();
  readonly #names = new Map<string, Promise<string | undefined>>();
  constructor(private readonly session: Access) {}

  async #fetch(url: string, init: RequestInit, method: string, limitMs = REQUEST_MS): Promise<Response> {
    const wait = (this.#paused.get(method) ?? 0) - Date.now();
    if (wait > 0) throw DriverError.fromStatus('Slack', 429, wait);
    const signal = AbortSignal.any([this.session.signal, init.signal ?? this.session.signal, AbortSignal.timeout(limitMs)]);
    const result = await this.session.fetch(url, { ...init, signal, redirect: 'error' }).catch(() => {
      // The socket and upload URLs themselves contain credentials.
      throw new DriverError('unavailable', 'Could not reach Slack');
    });
    if (result.ok) return result;
    await result.body?.cancel().catch(() => undefined);
    const seconds = Number(result.headers.get('retry-after'));
    const delay = seconds > 0 && Number.isFinite(seconds) ? Math.ceil(seconds * 1000) : 1000;
    if (result.status === 429) this.#paused.set(method, Date.now() + delay);
    if ([401, 403].includes(result.status)) throw refused(method === 'apps.connections.open' ? wrongApp : wrongBot);
    throw DriverError.fromStatus('Slack', result.status, delay);
  }

  async call<T>(method: string, body: Record<string, unknown>, schema: z.ZodMiniType<T>, signal = this.session.signal): Promise<T> {
    const app = method === 'apps.connections.open';
    const token = this.session.secrets[app ? 'appToken' : 'botToken'];
    if (!token?.startsWith(app ? 'xapp-' : 'xoxb-') || /\s/.test(token)) throw refused(app ? wrongApp : wrongBot);
    const get = READS.has(method);
    const form = get || ['files.getUploadURLExternal', 'apps.connections.open', 'auth.test'].includes(method);
    const encoded = form ? new URLSearchParams(body as Record<string, string>).toString() : JSON.stringify(body);
    const result = await patiently(() => this.#fetch('https://slack.com/api/' + method + (get ? '?' + encoded : ''), {
      method: get ? 'GET' : 'POST', signal,
      headers: { authorization: `Bearer ${token}`, 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
      body: get ? undefined : encoded,
    }, method), { signal, maxWaitMs: 5000 });
    const data: unknown = await result.json().catch(() => null);
    const { ok, error, needed } = read(response, data);
    if (!ok) {
      if (error === 'missing_scope') {
        const scope = app ? 'connections:write' : scopes.find((s) => needed?.split(',').includes(s));
        if (scope) throw refused(missing(scope));
      }
      if (['invalid_auth', 'not_authed', 'token_revoked', 'token_expired', 'not_allowed_token_type', 'account_inactive', 'invalid_app_token'].includes(error ?? '')) {
        throw refused(app ? wrongApp : wrongBot);
      }
      if (app && error === 'socket_mode_disabled') throw refused('Enable Slack Socket Mode');
      if (method === 'reactions.remove' && error === 'no_reaction' || method === 'reactions.add' && error === 'already_reacted') return read(schema, {});
      throw new DriverError('platform_error', `Slack refused ${method}${/^[a-z_]{1,40}$/.test(error ?? '') ? `: ${error}` : ''}`);
    }
    if (method === 'auth.test') {
      const granted = result.headers.get('x-oauth-scopes')?.split(',').map((s) => s.trim());
      const absent = granted && scopes.find((scope) => !granted.includes(scope));
      if (absent) throw refused(missing(absent));
    }
    return read(schema, data);
  }

  async bot(): Promise<Bot> {
    const auth = await this.call('auth.test', {}, z.object({ team_id: id, user_id: id, bot_id: id, user: z.string() }));
    // A valid bot token alone cannot prove that the socket belongs to the same app.
    const { bot } = await this.call('bots.info', { bot: auth.bot_id }, z.object({ bot: z.object({ app_id: id }) }));
    return { team: auth.team_id, user: auth.user_id, app: bot.app_id, name: auth.user };
  }

  /** The name a person goes by. Slack only gives their id with a message. */
  person(user: string): Promise<string | undefined> {
    return this.#name(user, async (signal) => {
      const { user: found } = await this.call('users.info', { user }, z.object({
        user: z.object({ name: named, real_name: named, profile: z.optional(z.object({ display_name: named })) }),
      }), signal);
      return found.profile?.display_name || found.real_name || found.name;
    });
  }

  channel(channel: string): Promise<string | undefined> {
    return this.#name(channel, async (signal) => (await this.call('conversations.info', { channel }, z.object({ channel: z.object({ name: named }) }), signal)).channel.name);
  }

  /** Undefined when Slack does not say, or not soon enough: the next event asks again. */
  #name(key: string, ask: (signal: AbortSignal) => Promise<string | null | undefined>): Promise<string | undefined> {
    const known = this.#names.get(key);
    if (known) return known;
    const asked = ask(this.#shortly()).then((name) => name || undefined, () => { this.#names.delete(key); return undefined; });
    this.#names.set(key, asked);
    for (const oldest of this.#names.keys()) { if (this.#names.size <= REMEMBERED_NAMES) break; this.#names.delete(oldest); }
    return asked;
  }

  /** Whether the bot wrote in that thread. Slack names those who replied in its first message. */
  async spokeIn(channel: string, thread: string, bot: string): Promise<boolean> {
    const { messages } = await this.call('conversations.replies', { channel, ts: thread, limit: '15' }, z.object({
      messages: z.array(z.object({ user: z.optional(z.string()), reply_users: z.optional(z.array(z.string())) })),
    }), this.#shortly());
    return messages.some(({ user, reply_users }) => user === bot || reply_users?.includes(bot));
  }

  #shortly = (): AbortSignal => AbortSignal.any([this.session.signal, AbortSignal.timeout(LOOKUP_MS)]);

  async socketUrl(): Promise<string> {
    const { url } = await this.call('apps.connections.open', {}, z.object({ url: z.string() }));
    const address = URL.parse(url);
    if (!address || address.protocol !== 'wss:' || !address.hostname.endsWith('.slack.com') || address.port || address.username || address.password) throw invalid();
    return url;
  }

  async download(file: string, size: number, signal: AbortSignal): Promise<Uint8Array> {
    const info = await this.call('files.info', { file }, z.object({ file: z.object({ url_private_download: z.string() }) }), signal);
    const url = info.file.url_private_download;
    if (URL.parse(url)?.origin !== 'https://files.slack.com') throw invalid();
    const result = await this.#fetch(url, { signal, headers: { authorization: `Bearer ${this.session.secrets.botToken}` } }, 'download', TRANSFER_MS);
    const reader = result.body?.getReader();
    if (!reader) throw invalid();
    const bytes = new Uint8Array(size);
    let at = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes.set(value, at);
        at += value.length;
      }
    } catch { throw invalid(); }
    finally { await reader.cancel().catch(() => undefined); }
    if (at !== size) throw invalid();
    return bytes;
  }

  async upload(name: string, data: Uint8Array, channel: string, thread?: string, signal?: AbortSignal): Promise<void> {
    const slot = await this.call('files.getUploadURLExternal', { filename: name, length: String(data.length) }, z.object({ upload_url: z.string(), file_id: id }), signal);
    if (URL.parse(slot.upload_url)?.origin !== 'https://files.slack.com') throw invalid();
    const result = await this.#fetch(slot.upload_url, {
      method: 'POST', signal, headers: { 'content-type': 'application/octet-stream' }, body: Uint8Array.from(data),
    }, 'upload', TRANSFER_MS);
    await result.body?.cancel().catch(() => undefined);
    await this.call('files.completeUploadExternal', { files: [{ id: slot.file_id, title: name }], channel_id: channel, thread_ts: thread }, z.object({}), signal);
  }
}
