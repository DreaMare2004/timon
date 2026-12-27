import * as z from '../../../orchestrator/node_modules/zod/mini/index.js';
import { DriverError, isDriverError, sleep, type DriverSession } from '../../../packages/messaging-kit/src/index.js';
import { id, refused, type SlackApi } from './api.js';
import type { SlackEvents } from './events.js';
import { mismatch } from './manifest.js';

const frame = z.object({
  type: z.string(), envelope_id: z.optional(z.string()), payload: z.optional(z.unknown()),
  connection_info: z.optional(z.object({ app_id: id })), reason: z.optional(z.string()),
});

export type Dial = (url: string) => WebSocket;
export const dial: Dial = (url) => new WebSocket(url);
const unavailable = () => new DriverError('unavailable', 'Slack Socket Mode is unavailable');

/** A socket is usable only after Slack confirms which app it carries. */
export async function connect(api: SlackApi, app: string, signal: AbortSignal, open: Dial, listen?: {
  events: SlackEvents; session: DriverSession; replace: (socket: WebSocket) => void;
}): Promise<WebSocket> {
  const url = await api.socketUrl();
  if (signal.aborted) throw unavailable();
  return new Promise((resolve, reject) => {
    let socket: WebSocket;
    try { socket = open(url); } catch { reject(unavailable()); return; }
    let ready = false;
    const stop = (error = unavailable()) => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      socket.onclose = socket.onmessage = socket.onerror = null;
      socket.close();
      if (!ready) reject(error);
      else if (!signal.aborted) listen?.replace(socket);
    };
    const abort = () => stop();
    const timer = setTimeout(abort, 10_000);
    signal.addEventListener('abort', abort, { once: true });
    socket.onerror = socket.onclose = abort;
    socket.onmessage = ({ data }) => {
      if (typeof data !== 'string') return;
      let raw: unknown;
      try { raw = JSON.parse(data); } catch { return; }
      const parsed = frame.safeParse(raw);
      if (!parsed.success) return;
      const item = parsed.data;
      if (item.type === 'hello') {
        if (item.connection_info?.app_id !== app) { stop(refused(mismatch)); return; }
        clearTimeout(timer);
        ready = true;
        resolve(socket);
        if (!listen) stop();
        return;
      }
      if (!ready || !listen) return;
      if (item.type === 'disconnect') {
        if (item.reason === 'warning' || item.reason === 'refresh_requested') listen.replace(socket);
        else stop();
        return;
      }
      if (!item.envelope_id) return;
      const event = listen.events.read(item.type, item.payload);
      let acknowledged = false;
      const ack = () => {
        if (acknowledged || socket.readyState !== WebSocket.OPEN) return;
        try { socket.send(JSON.stringify({ envelope_id: item.envelope_id })); acknowledged = true; }
        catch { stop(); }
      };
      if (!event) { ack(); return; }
      // A file can take longer than Slack's three seconds. Prefer a durable
      // receipt, but keep the deadline and retry locally after an early ACK.
      const deadline = setTimeout(ack, 1900);
      const deliver = async () => { const heard = await event; if (heard) await listen.session.receive(heard); };
      void deliver().then(ack, async () => {
        if (!acknowledged) return;
        for (const delay of [1000, 3000, 9000]) {
          await sleep(delay, signal);
          if (signal.aborted) return;
          try { await deliver(); return; } catch { /* transient */ }
        }
        listen.session.log.warn('Slack delivery failed after acknowledgement');
      }).finally(() => clearTimeout(deadline));
    };
  });
}

/** While refreshing, keep the old socket listening until the new one says hello. */
export function listenToSlack(api: SlackApi, app: string, events: SlackEvents, session: DriverSession, open: Dial): () => void {
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, session.signal]);
  let active: WebSocket | undefined;
  let opening = false;
  const replace = (old?: WebSocket) => {
    if (opening || active !== old || signal.aborted) return;
    opening = true;
    void (async () => {
      for (let delay = 1000; !signal.aborted; delay = Math.min(delay * 2, 60_000)) {
        try {
          const socket = await connect(api, app, signal, open, { events, session, replace });
          if (signal.aborted) { socket.close(); return; }
          active = socket;
          opening = false;
          old?.close();
          session.online();
          return;
        } catch (error) {
          if (signal.aborted) return;
          if (isDriverError(error, 'not_allowed')) { session.failed(error); return; }
          if (old?.readyState !== WebSocket.OPEN) session.connecting('Reconnecting to Slack');
          await sleep(delay + Math.random() * 500, signal);
        }
      }
    })();
  };
  replace();
  return () => controller.abort();
}
