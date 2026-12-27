import * as z from 'zod/mini';
import {
  discordDialect, DriverError, sleep, type Button, type Driver, type DriverSession,
  type OwnMode, type OutgoingMessage, type ReactionState, type Reply,
} from '../../../packages/messaging-kit/src/index.js';

const API = 'https://discord.com/api/v10';
/** In all, for one request. */
const SHORT_WAIT_MS = 1_000;
export const snowflake = z.string().check(z.regex(/^[0-9]{1,20}$/));
const bot = z.object({ id: snowflake, username: z.string(), bot: z.literal(true) });
const sent = z.object({ id: snowflake });
const limit = z.object({ retry_after: z.optional(z.number()), global: z.optional(z.boolean()) });
const allowed_mentions = { parse: [], replied_user: false };
const reactions = { seen: '👀', done: '✅', failed: '❌', stopped: '⏹️' };

// View channel, send messages, add reactions, attach files, read history and send in threads.
const permissions = [10, 11, 6, 15, 16, 38].reduce((mask, bit) => mask + 2 ** bit, 0);
const unavailable = () => new DriverError('unavailable', 'Discord could not be reached');
const invalid = () => new DriverError('platform_error', 'Discord returned an unexpected response');
const id = (value: string | undefined): string => {
  if (!snowflake.safeParse(value).success) throw new DriverError('bad_request', 'Invalid Discord destination');
  return value!;
};

export const identify: OwnMode['identify'] = async (session) => {
  const result = bot.safeParse(await new Rest(session).request('GET', '/users/@me'));
  if (!result.success) throw new DriverError('not_allowed', 'Use the token of a Discord bot');
  const { id, username } = result.data;
  return { id, name: username, url: `https://discord.com/oauth2/authorize?client_id=${id}&scope=bot&permissions=${permissions}` };
};

type Network = Pick<DriverSession, 'fetch' | 'signal' | 'secrets'>;

// Interaction callbacks have a separate limit and a three-second deadline.
// Never queue one behind uploads or put the interaction token in an error.
export async function acknowledge(session: Network, interaction: string, token: string): Promise<void> {
  try {
    await session.fetch(`${API}/interactions/${interaction}/${encodeURIComponent(token)}/callback`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 6 }),
      redirect: 'error', signal: AbortSignal.any([session.signal, AbortSignal.timeout(2_800)]),
    });
  } catch { /* The click still belongs to the person who sent it. */ }
}

class Rest {
  readonly buckets = new Map<string, string>();
  readonly until = new Map<string, number>();
  /** By channel, the end of its last request: limits are counted there, and a slow channel holds up no other. */
  private readonly lines = new Map<string, Promise<void>>();
  constructor(private readonly session: Network) {}

  /** In order within a channel: the next request knows the bucket the last one used. */
  request(method: string, path: string, body?: object): Promise<unknown> {
    const channel = path.split('/')[2]!;
    const work = () => this.run(channel, method, path, body);
    const next = (this.lines.get(channel) ?? Promise.resolve()).then(work);
    const line = next.then(() => undefined, () => undefined).then(() => { if (this.lines.get(channel) === line) this.lines.delete(channel); });
    this.lines.set(channel, line);
    return next;
  }

  /** Out of the line: an upload can last nearly as long as Timon gives it. `signal` aborts when Timon stops waiting. */
  upload(path: string, body: FormData, signal?: AbortSignal): Promise<unknown> {
    return this.run(path.split('/')[2]!, 'POST', path, body, signal);
  }

  /**
   * Waits out a short limit here: nobody repeats a reaction, and Discord counts
   * those by the quarter of a second. A longer one goes to the kit, with its delay.
   */
  private async run(channel: string, method: string, path: string, body?: object, stop?: AbortSignal): Promise<unknown> {
    const signal = stop ? AbortSignal.any([this.session.signal, stop]) : this.session.signal;
    let left = SHORT_WAIT_MS;
    for (;;) {
      if (signal.aborted) throw unavailable();
      const answer = await this.attempt(channel, method, path, body, signal);
      if (!('wait' in answer)) return answer.data;
      if (answer.wait > left) throw DriverError.fromStatus('Discord', 429, answer.wait);
      left -= answer.wait;
      await sleep(answer.wait, signal);
    }
  }

  /** `wait`: nothing was done, Discord or an earlier answer asks for that delay. */
  private async attempt(channel: string, method: string, path: string, body: object | undefined, signal: AbortSignal): Promise<{ data: unknown } | { wait: number }> {
    const route = method + path.replace(/\/\d+(?=\/|$)/g, '/:id').replace(/reactions\/.+/, 'reactions');
    const key = () => channel + ':' + (this.buckets.get(route) ?? route);
    for (const [bucket, time] of this.until) if (time <= Date.now()) this.until.delete(bucket);
    const delay = Math.max(this.until.get('*') ?? 0, this.until.get(key()) ?? 0) - Date.now();
    if (delay > 0) return { wait: delay };
    const form = body instanceof FormData;
    let response: Response;
    try {
      response = await this.session.fetch(API + path, {
        method, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(form ? 110_000 : 20_000)]),
        headers: { Authorization: 'Bot ' + this.session.secrets.token, ...(form ? {} : { 'Content-Type': 'application/json' }) },
        body: form ? body : JSON.stringify(body),
      });
    } catch { throw unavailable(); }
    const { headers, status } = response;
    const bucket = headers.get('X-RateLimit-Bucket');
    if (bucket) this.buckets.set(route, bucket);
    const reset = Number(headers.get('X-RateLimit-Reset-After')) * 1000 || Number(headers.get('X-RateLimit-Reset')) * 1000 - Date.now();
    if (headers.get('X-RateLimit-Remaining') === '0' && reset > 0) this.until.set(key(), Date.now() + Math.ceil(reset));
    const data: unknown = status === 204 ? null : await response.json().catch(() => null);
    if (status === 429) {
      const info = limit.safeParse(data).data;
      const wait = Math.ceil(Math.max(250, Number(headers.get('Retry-After') || 0) * 1000 || 0, (info?.retry_after ?? 0) * 1000, reset || 0));
      this.until.set(info?.global || headers.get('X-RateLimit-Global') === 'true' ? '*' : key(), Date.now() + wait);
      return { wait };
    }
    if (status === 401) throw new DriverError('not_allowed', 'Discord rejected the bot token. Replace it in the connection settings.');
    if (!response.ok) throw DriverError.fromStatus('Discord', status);
    return { data };
  }
}

function components(buttons: readonly Button[] = []) {
  return Array.from({ length: Math.ceil(buttons.length / 5) }, (_, row) => ({
    type: 1, components: buttons.slice(5 * row, 5 * row + 5).map(({ label, id, value }) => ({
      type: 2, style: 1, label: Array.from(label).slice(0, 80).join(''), custom_id: JSON.stringify([id, value]),
    })),
  }));
}

const reference = (reply: Reply) => ({ message_reference: { message_id: id(reply.message), fail_if_not_exists: false } });

export function outgoing(session: DriverSession): Omit<Driver, 'close'> {
  const rest = new Rest(session);
  const send = async (channel: string, { text, buttons, key }: OutgoingMessage, reply?: Reply) => {
    const result = sent.safeParse(await rest.request('POST', `/channels/${id(channel)}/messages`, {
      content: text, allowed_mentions, components: components(buttons), nonce: key, enforce_nonce: true, ...(reply && reference(reply)),
    }));
    if (!result.success) throw invalid();
    return result.data.id;
  };
  return {
    text: { dialect: discordDialect, limit: 2_000 },
    send: (reply, message) => send(id(reply.channel), message, reply),
    post: (channel, message) => send(channel, message),
    async edit(reply, message, { text, buttons }) {
      await rest.request('PATCH', `/channels/${id(reply.channel)}/messages/${id(message)}`, { content: text, components: components(buttons), allowed_mentions });
    },
    async typing(reply) { await rest.request('POST', `/channels/${id(reply.channel)}/typing`); },
    async react(reply, state: ReactionState) {
      const path = (emoji: string) => `/channels/${id(reply.channel)}/messages/${id(reply.message)}/reactions/${encodeURIComponent(emoji)}/@me`;
      if (state !== 'seen') await rest.request('DELETE', path(reactions.seen)).catch(() => undefined);
      await rest.request('PUT', path(reactions[state]));
    },
    async getFile(file, signal) {
      // Signed CDN URLs are transient. Only the channel and message ids go into the receipt.
      if (!/^https:\/\/cdn\.discordapp\.com\/attachments\/\d+\/\d+\//.test(file.id)) throw invalid();
      const response = await session.fetch(file.id, { signal: AbortSignal.any([signal, session.signal]), redirect: 'error' }).catch(() => { throw unavailable(); });
      const reader = response.body?.getReader();
      if (!reader || !response.ok || file.size > 18 * 1024 * 1024) throw invalid();
      const data = new Uint8Array(file.size);
      let offset = 0;
      for (;;) {
        const chunk = await reader.read().catch(() => { throw unavailable(); });
        if (chunk.done) break;
        if (chunk.value.length > data.length - offset) { await reader.cancel().catch(() => undefined); throw invalid(); }
        data.set(chunk.value, offset);
        offset += chunk.value.length;
      }
      if (offset !== file.size) throw invalid();
      return data;
    },
    async sendFile(reply, file, signal) {
      const body = new FormData();
      body.set('payload_json', JSON.stringify({ ...reference(reply), allowed_mentions, attachments: [{ id: 0, filename: file.name }] }));
      body.set('files[0]', new Blob([Uint8Array.from(file.data)], { type: file.mime }), file.name);
      await rest.upload(`/channels/${id(reply.channel)}/messages`, body, signal);
    },
  };
}
