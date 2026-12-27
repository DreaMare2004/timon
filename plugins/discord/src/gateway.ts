import { createHash } from 'node:crypto';
import * as z from 'zod/mini';
import { DriverError, sleep, type Driver, type DriverSession, type InboundEvent } from '../../../packages/messaging-kit/src/index.js';
import { Events } from './events.js';
import { outgoing, snowflake } from './rest.js';

const GATEWAY = 'wss://gateway.discord.gg';
const INTENTS = (1 << 0) | (1 << 9) | (1 << 12); // Guilds, guild messages, direct messages.
const frame = z.object({ op: z.int(), s: z.nullish(z.int()), t: z.nullish(z.string()), d: z.unknown() });
const hello = z.object({ heartbeat_interval: z.int().check(z.positive(), z.lte(120_000)) });
const ready = z.object({
  user: z.object({ id: snowflake }), session_id: z.string().check(z.minLength(1)),
  resume_gateway_url: z.string().check(z.regex(/^wss:\/\/gateway(?:-[a-z0-9-]+)?\.discord\.gg\/?$/)),
});
const fatal: Record<number, string> = {
  4004: 'Discord rejected the bot token. Replace it in the connection settings.',
  4010: 'Discord rejected the shard number. A single shard is required.',
  4011: 'This bot belongs to too many servers for a single connection.',
  4012: 'Discord no longer supports this Gateway version. Update the plugin.',
  4013: 'Discord rejected the requested Gateway intents. Update the plugin.',
  4014: 'Discord refused a Gateway intent. Check the bot application. Timon needs no privileged intents.',
};

// The host reopens every failed listener. A permanent refusal must not keep
// spending Discord session starts until the person checks their token again.
const refused = new Map<string, string>();
const fingerprint = (token: string) => createHash('sha256').update(token).digest('hex');
export function checked(token: string): void { refused.delete(fingerprint(token)); }

export function openDiscord(session: DriverSession): Driver {
  const key = fingerprint(session.secrets.token!);
  const reason = refused.get(key);
  if (reason) throw new DriverError('not_allowed', reason);
  const stop = new AbortController();
  const signal = AbortSignal.any([session.signal, stop.signal]);
  let events: Events | undefined;
  let resume: z.infer<typeof ready> | undefined;
  let sequence: number | null = null;
  let attempts = 0;
  let identifyAfter = 0;
  const forget = () => { resume = undefined; sequence = null; events = undefined; };

  // Discord has no per-message acknowledgement. A failed handoff must be
  // retried locally, even when later sequence numbers have already arrived.
  async function deliver(event: InboundEvent) {
    for (let retry = 0; !signal.aborted; retry++) {
      try { await session.receive(event); return; }
      catch {
        if (retry >= 3) { session.log.warn('Discord could not deliver a message to Timon'); return; }
        await sleep(500 * 2 ** retry, signal);
      }
    }
  }

  function connect(): Promise<number> {
    return new Promise((resolve) => {
      const socket = new WebSocket(new URL('/?v=10&encoding=json', resume?.resume_gateway_url ?? GATEWAY));
      let ended = false;
      let waiting = false;
      let heartbeat: ReturnType<typeof setTimeout> | undefined;
      const timeout = setTimeout(() => finish(), 30_000);
      const abort = () => finish(1000);
      function finish(code = 4000) {
        if (ended) return;
        ended = true;
        clearTimeout(timeout);
        clearTimeout(heartbeat);
        signal.removeEventListener('abort', abort);
        if (socket.readyState <= WebSocket.OPEN) socket.close(code === 1000 ? 1000 : 4000);
        resolve(code);
      }
      function send(op: number, d: unknown) {
        if (ended || socket.readyState !== WebSocket.OPEN) return;
        socket.send(JSON.stringify({ op, d }));
      }
      signal.addEventListener('abort', abort, { once: true });
      socket.onclose = ({ code }) => finish(code);
      socket.onerror = () => finish();
      socket.onmessage = ({ data }) => {
        if (ended || typeof data !== 'string') return;
        let json: unknown;
        try { json = JSON.parse(data); } catch { return; }
        const packet = frame.safeParse(json).data;
        if (!packet) return;
        const { op, d, s, t } = packet;
        if (op === 10 && !heartbeat) {
          const interval = hello.safeParse(d).data?.heartbeat_interval;
          if (!interval) return finish();
          const tick = () => {
            if (waiting) return finish();
            waiting = true;
            send(1, sequence);
            heartbeat = setTimeout(tick, interval);
          };
          heartbeat = setTimeout(tick, Math.random() * interval);
          const token = session.secrets.token;
          if (resume) send(6, { token, session_id: resume.session_id, seq: sequence });
          else {
            identifyAfter = Date.now() + 5_000;
            send(2, { token, intents: INTENTS, properties: { os: process.platform, browser: 'Timon', device: 'Timon' } });
          }
        } else if (op === 11) waiting = false;
        // An extra beat Discord asks for: only the regular one judges a missing ACK,
        // or a tick right behind this one would cut a healthy connection.
        else if (op === 1) send(1, sequence);
        else if (op === 7) finish();
        else if (op === 9) {
          if (d !== true) forget();
          finish();
        } else if (op === 0 && s != null && t) {
          sequence = s;
          if (t === 'READY' || t === 'RESUMED') {
            if (t === 'READY') {
              resume = ready.safeParse(d).data;
              if (!resume) return finish();
              events = new Events(resume.user.id, session);
            }
            clearTimeout(timeout);
            attempts = 0;
            session.online();
          } else {
            const event = events?.dispatch(t, d);
            if (event) void deliver(event);
          }
        }
      };
    });
  }

  const run = async () => {
    while (!signal.aborted) {
      const code = await connect().catch(() => 4000);
      if (signal.aborted) return;
      if (fatal[code]) {
        refused.set(key, fatal[code]);
        session.failed(new DriverError('not_allowed', fatal[code]));
        return;
      }
      if ([4007, 4009, 1000, 1001].includes(code)) forget();
      session.connecting('Reconnecting to Discord');
      const delay = Math.min(60_000, 1_000 * 2 ** Math.min(attempts++, 6)) * (1 + Math.random() / 2);
      await sleep(Math.max(delay, resume ? 0 : identifyAfter - Date.now()), signal);
    }
  };
  const running = run();
  return {
    ...outgoing(session),
    places: async (cursor) => events?.places(cursor) ?? { places: [] },
    async close() { stop.abort(); await running; },
  };
}
