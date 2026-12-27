/**
 * The host's side of the relay protocol, version 1: one outgoing WebSocket that
 * proves an identity, receives events and carries requests, and comes back on
 * its own when it is cut.
 *
 * One identity, one client: the relay closes the older of two connections of
 * the same identity, so two clients sharing one would cut each other for ever.
 * That is why the kit makes one identity per connection of Timon, whose host
 * never opens two listeners for one connection.
 */
import { DriverError, isDriverError, type InboundEvent, type OutgoingFile, type Reply } from '../driver.js';
import { patiently, sleep } from '../pace.js';
import type { RelayIdentity } from './identity.js';
import {
  CLOSE, FILE_CHUNK_BYTES, isFields, MAX_FRAME_BYTES, parseFrame, PLATFORMS, relayOrigin,
  type RelayFrame, type RelayLink, type RelayPlatform, type RelayRoute,
} from './protocol.js';

export type RelayTiming = {
  firstDelayMs: number; maxDelayMs: number;
  /** Online that long, a cut counts as the first one. */
  stableMs: number;
  handshakeMs: number;
  requestMs: number; fileMs: number;
  /** How long a request waits for a connection that is coming back. */
  patienceMs: number;
  /** Silence after which the relay is asked whether it is still there. */
  silenceMs: number; answerMs: number;
};
export const RELAY_TIMING: RelayTiming = {
  firstDelayMs: 1_000, maxDelayMs: 300_000, stableMs: 60_000, handshakeMs: 15_000,
  requestMs: 35_000, fileMs: 125_000, patienceMs: 5_000, silenceMs: 60_000, answerMs: 15_000,
};

export type RelayClientOptions = {
  /** Address of the relay: only its origin is used. */
  url: string;
  identity: RelayIdentity;
  /** `timon/<version>`: nothing else about this machine is told. */
  client: string;
  /** Resolved: the event is acknowledged. Rejected: the relay sends it again. */
  onEvent(route: RelayRoute, event: InboundEvent): Promise<void>;
  beforeCall?(route: RelayRoute, op: string, messageKey?: string): Promise<void>;
  onOnline?(): void;
  onOffline?(reason: string): void;
  /** A route that was not there: linked just now, or while the connection was cut. */
  onRouteAdded?(route: RelayRoute): void;
  onRouteRemoved?(route: RelayRoute, reason: 'app_removed' | 'revoked'): void;
  timing?: Partial<RelayTiming>;
};

type Waiting = { resolve(value: unknown): void; reject(error: unknown): void; timer: ReturnType<typeof setTimeout> };
type Online = { socket: WebSocket; platforms: Partial<Record<RelayPlatform, boolean>> };

/** The relay takes 32 at once; some are kept for what cannot wait. */
const MAX_RUNNING = 24;
/** Well-formed and never given out: asking for it costs the relay nothing and proves it answers. */
const NO_ROUTE = `r_${'A'.repeat(22)}`;

export class RelayClient {
  readonly #options: RelayClientOptions;
  readonly #timing: RelayTiming;
  readonly #origin: string;
  readonly #stop = new AbortController();
  readonly #routes = new Map<string, RelayRoute>();
  readonly #waiting = new Map<string, Waiting>();
  readonly #handling = new Map<string, Promise<void>>();
  readonly #queue: (() => void)[] = [];
  #running = 0;
  #nextId = 1;
  #nextTransfer = 1;
  #online: Online | undefined;
  #seeded = false;
  #whenOnline: { promise: Promise<void>; resolve(): void } = signal();
  #loop: Promise<void> | undefined;

  constructor(options: RelayClientOptions) {
    this.#options = options;
    this.#timing = { ...RELAY_TIMING, ...options.timing };
    this.#origin = relayOrigin(options.url);
  }

  start(): void { this.#loop ??= this.#run(); }

  /** Resolves once the socket is closed: nothing is received after that. */
  async close(): Promise<void> {
    this.#stop.abort();
    for (const go of this.#queue.splice(0)) go();
    await this.#loop;
  }

  get online(): boolean { return this.#online !== undefined; }
  get routes(): readonly RelayRoute[] { return [...this.#routes.values()]; }
  route(id: string): RelayRoute | undefined { return this.#routes.get(id); }
  /** Whether the relay carries this platform today. Undefined until it said so. */
  offers(platform: RelayPlatform): boolean | undefined { return this.#online && this.#online.platforms[platform] === true; }

  // --- Requests -------------------------------------------------------------

  async startLink(platform: RelayPlatform): Promise<RelayLink> {
    const value = await this.#request({ t: 'link.start', platform });
    const link = isFields(value) ? value : {};
    // Without its digits a link cannot be told from one a stranger sent: it is not shown.
    if (!isWebAddress(link.url) || typeof link.expiresAt !== 'number' || typeof link.check !== 'string' || !/^\d{6}$/.test(link.check)) throw new DriverError('platform_error', 'The relay gave no link');
    return {
      url: link.url, check: link.check, expiresAt: link.expiresAt,
      ...(isWebAddress(link.groupUrl) ? { groupUrl: link.groupUrl } : {}),
      ...(isWebAddress(link.directUrl) ? { directUrl: link.directUrl } : {}),
      ...(typeof link.code === 'string' && link.code.length <= 64 ? { code: link.code } : {}),
    };
  }

  async unlink(route: string): Promise<void> {
    try { await this.#request({ t: 'unlink', route }); }
    catch (error) { if (!isDriverError(error, 'not_linked')) throw error; }
    this.#routes.delete(route);
  }

  /** Deletes everything the relay holds for this identity. The client is of no use after it. */
  async forget(): Promise<void> {
    await this.#request({ t: 'forget' });
    await this.close();
  }

  call(route: string, op: string, args: Record<string, unknown>, timeoutMs = this.#timing.requestMs, messageKey?: string): Promise<unknown> {
    return this.#request({ t: 'call', route, op, args }, timeoutMs, messageKey);
  }

  /** A whole file, in pieces. More than `maxBytes` is `too_large`. */
  async getFile(route: string, file: string, options: { maxBytes: number; signal: AbortSignal }): Promise<Uint8Array> {
    const chunks: Buffer[] = [];
    let offset = 0;
    for (;;) {
      if (options.signal.aborted) throw new DriverError('unavailable', 'The file took too long');
      const value = await patiently(() => this.call(route, 'file.get', { file, offset }, this.#timing.fileMs), { maxWaitMs: 20_000, signal: options.signal });
      if (!isFields(value) || typeof value.base64 !== 'string') throw new DriverError('platform_error', 'The relay sent no file');
      const data = Buffer.from(value.base64, 'base64');
      offset += data.length;
      if (offset > options.maxBytes) throw new DriverError('too_large', 'The file is too large');
      chunks.push(data);
      if (value.next === undefined) return Buffer.concat(chunks);
      // A relay that does not move on would hold us here for ever.
      if (value.next !== offset || data.length === 0) throw new DriverError('platform_error', 'The relay sent a broken file');
    }
  }

  async sendFile(route: string, reply: Reply, file: OutgoingFile, signal?: AbortSignal): Promise<void> {
    const transfer = `f${Date.now().toString(36)}-${this.#nextTransfer++}`;
    const data = Buffer.from(file.data.buffer, file.data.byteOffset, file.data.byteLength);
    let offset = 0;
    do {
      // Without its last piece, the relay sends nothing to the chat.
      if (signal?.aborted) throw new DriverError('unavailable', 'The file took too long');
      const end = Math.min(offset + FILE_CHUNK_BYTES, data.length);
      const args = { reply, transfer, name: file.name, mime: file.mime, base64: data.toString('base64', offset, end), offset, last: end === data.length };
      // A refused piece ends the whole transfer at the relay, so it is not offered again.
      await this.call(route, 'file.send', args, this.#timing.fileMs);
      offset = end;
    } while (offset < data.length);
  }

  async #request(frame: Record<string, unknown>, timeoutMs = this.#timing.requestMs, messageKey?: string): Promise<unknown> {
    await this.#turn();
    try {
      const { socket } = await this.#connection();
      // Check after queueing and reconnecting, including retries and every chunk of a file.
      if (frame.t === 'call' && this.#options.beforeCall) {
        const route = this.route(String(frame.route));
        if (!route) throw new DriverError('not_linked', 'This chat is no longer linked');
        await this.#options.beforeCall(route, String(frame.op), messageKey);
        if (socket !== this.#online?.socket || this.route(route.id) !== route) throw new DriverError('unavailable', 'The connection changed');
      }
      const id = `q${this.#nextId++}`;
      const text = JSON.stringify({ ...frame, id });
      if (Buffer.byteLength(text) > MAX_FRAME_BYTES) throw new DriverError('too_large', 'The message is too large for the relay');
      return await this.#answer(id, timeoutMs, () => socket.send(text));
    } finally {
      this.#running -= 1;
      this.#queue.shift()?.();
    }
  }

  #answer(id: string, timeoutMs: number, send: () => void): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiting.delete(id);
        reject(new DriverError('unavailable', 'The relay did not answer in time'));
      }, timeoutMs);
      this.#waiting.set(id, { resolve, reject, timer });
      send();
    });
  }

  async #turn(): Promise<void> {
    while (this.#running >= MAX_RUNNING && !this.#stop.signal.aborted) await new Promise<void>((resolve) => { this.#queue.push(resolve); });
    this.#running += 1;
  }

  async #connection(): Promise<Online> {
    if (!this.#online && !this.#stop.signal.aborted) await Promise.race([this.#whenOnline.promise, sleep(this.#timing.patienceMs, this.#stop.signal)]);
    if (!this.#online) throw new DriverError('unavailable', 'The relay cannot be reached');
    return this.#online;
  }

  // --- The connection -------------------------------------------------------

  async #run(): Promise<void> {
    let failures = 0;
    while (!this.#stop.signal.aborted) {
      const { code, onlineMs, reason } = await this.#connect();
      if (this.#stop.signal.aborted) return;
      failures = onlineMs >= this.#timing.stableMs ? 1 : failures + 1;
      this.#options.onOffline?.(reason);
      await sleep(this.#delay(code, failures), this.#stop.signal);
    }
  }

  #delay(code: number, failures: number): number {
    const { firstDelayMs, maxDelayMs } = this.#timing;
    // Another client holds this identity, or the relay refuses it: hurrying back changes nothing.
    const least = code === CLOSE.replaced || code === CLOSE.unauthorized ? maxDelayMs : code === CLOSE.tooManyRequests ? maxDelayMs / 5 : 0;
    const delay = Math.max(least, Math.min(maxDelayMs, firstDelayMs * 2 ** Math.min(failures - 1, 20)));
    return delay * (0.75 + Math.random() * 0.25);
  }

  /** One socket, from its opening to its end. */
  #connect(): Promise<{ code: number; onlineMs: number; reason: string }> {
    return new Promise((resolve) => {
      const socket = new WebSocket(`${this.#origin.replace(/^http/, 'ws')}/v1/connect`);
      let onlineAt = 0;
      let heardAt = Date.now();
      let watch: ReturnType<typeof setInterval> | undefined;
      let over = false;
      const end = (code: number, reason: string) => {
        if (over) return;
        over = true;
        clearTimeout(handshake);
        clearInterval(watch);
        this.#stop.signal.removeEventListener('abort', stopped);
        this.#offline();
        // On a dead network the closing handshake never ends: nobody waits for it.
        if (socket.readyState <= WebSocket.OPEN) socket.close();
        resolve({ code, onlineMs: onlineAt ? Date.now() - onlineAt : 0, reason });
      };
      const stopped = () => end(1000, 'Closed');
      this.#stop.signal.addEventListener('abort', stopped, { once: true });
      const handshake = setTimeout(() => end(0, 'The relay does not answer'), this.#timing.handshakeMs);
      socket.addEventListener('error', () => end(0, 'The relay cannot be reached'));
      socket.addEventListener('close', ({ code }) => end(code, closeReason(code)));
      socket.addEventListener('message', ({ data }) => {
        if (over || typeof data !== 'string') return;
        heardAt = Date.now();
        const frame = parseFrame(data);
        if (!frame) return;
        if (frame.t === 'challenge') {
          // A signature given to another origin could be used to pass for this host here.
          if (onlineAt || frame.relay !== this.#origin) { end(CLOSE.unauthorized, 'The relay does not say it is the one at this address'); return; }
          const { identity, client } = this.#options;
          socket.send(JSON.stringify({ t: 'hello', v: 1, key: identity.key, sig: identity.sign(frame.relay, frame.nonce), client }));
        } else if (frame.t === 'ready') {
          if (onlineAt) return;
          clearTimeout(handshake);
          onlineAt = Date.now();
          watch = setInterval(() => {
            if (Date.now() - heardAt < this.#timing.silenceMs) return;
            this.#ping(socket).then((alive) => { if (!alive) end(0, 'The relay stopped answering'); });
          }, this.#timing.silenceMs);
          this.#ready(socket, frame);
        } else if (onlineAt) this.#receive(socket, frame);
      });
    });
  }

  /** The relay's own pings are answered below this API and cannot be seen from here. */
  async #ping(socket: WebSocket): Promise<boolean> {
    const id = `p${this.#nextId++}`;
    try {
      await this.#answer(id, this.#timing.answerMs, () => socket.send(JSON.stringify({ t: 'call', id, route: NO_ROUTE, op: 'typing', args: {} })));
      return true;
    } catch (error) { return isDriverError(error) && error.code !== 'unavailable'; }
  }

  #ready(socket: WebSocket, frame: Extract<RelayFrame, { t: 'ready' }>): void {
    const before = new Map(this.#routes);
    this.#routes.clear();
    for (const route of frame.routes) this.#routes.set(route.id, route);
    this.#online = { socket, platforms: frame.platforms };
    this.#whenOnline.resolve();
    this.#options.onOnline?.();
    if (this.#seeded) {
      for (const route of frame.routes) if (!before.has(route.id)) this.#options.onRouteAdded?.(route);
      for (const route of before.values()) if (!this.#routes.has(route.id)) this.#options.onRouteRemoved?.(route, 'app_removed');
    }
    this.#seeded = true;
  }

  #offline(): void {
    if (!this.#online) return;
    this.#online = undefined;
    this.#whenOnline = signal();
    for (const { reject, timer } of this.#waiting.values()) { clearTimeout(timer); reject(new DriverError('unavailable', 'The connection to the relay was cut')); }
    this.#waiting.clear();
  }

  #receive(socket: WebSocket, frame: RelayFrame): void {
    if (frame.t === 'result') {
      const waiting = this.#waiting.get(frame.id);
      if (!waiting) return;
      this.#waiting.delete(frame.id);
      clearTimeout(waiting.timer);
      if (frame.ok) waiting.resolve(frame.value);
      else waiting.reject(new DriverError(frame.code, frame.message, frame.retryAfterMs));
    } else if (frame.t === 'route.added') {
      // The same id again: a group that moved. Nobody linked anything.
      const moved = this.#routes.has(frame.route.id);
      this.#routes.set(frame.route.id, frame.route);
      if (!moved) this.#options.onRouteAdded?.(frame.route);
    } else if (frame.t === 'route.removed') {
      const route = this.#routes.get(frame.route);
      this.#routes.delete(frame.route);
      if (route) this.#options.onRouteRemoved?.(route, frame.reason);
    } else if (frame.t === 'event') {
      const ack = () => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: 'ack', id: frame.id })); };
      const route = this.#routes.get(frame.route);
      if (!frame.event || !route) { ack(); return; }
      this.#handle(route, frame.event).then(ack, () => { /* No ack: the relay sends it again. */ });
    }
  }

  /** The same event sent again while it is being handled waits for that one. */
  #handle(route: RelayRoute, event: InboundEvent): Promise<void> {
    const key = `${route.id} ${event.externalId}`;
    const known = this.#handling.get(key);
    if (known) return known;
    const handling = this.#options.onEvent(route, event).finally(() => { this.#handling.delete(key); });
    this.#handling.set(key, handling);
    return handling;
  }
}

/**
 * Whether the relay can be reached and which platforms it carries, without
 * keeping a connection. For the screen that offers the choice of a mode.
 */
export async function askRelay(options: Pick<RelayClientOptions, 'url' | 'identity' | 'client'>, timeoutMs = 8_000): Promise<Partial<Record<RelayPlatform, boolean>> | null> {
  const found: Partial<Record<RelayPlatform, boolean>> = {};
  let answered!: (online: boolean) => void;
  const answer = new Promise<boolean>((resolve) => { answered = resolve; });
  const client = new RelayClient({ ...options, onEvent: () => Promise.reject(new Error('Not listening')), onOnline: () => answered(true), onOffline: () => answered(false) });
  const timer = setTimeout(() => answered(false), timeoutMs);
  client.start();
  const online = await answer;
  if (online) for (const platform of PLATFORMS) found[platform] = client.offers(platform) === true;
  clearTimeout(timer);
  await client.close();
  return online ? found : null;
}

function signal(): { promise: Promise<void>; resolve(): void } {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

/** A person is sent there: never a script or a local file. */
const isWebAddress = (value: unknown): value is string => typeof value === 'string' && value.length <= 2_048 && /^https?:\/\//.test(value) && URL.canParse(value);

function closeReason(code: number): string {
  if (code === CLOSE.replaced) return 'Another Timon is connected to the relay with the same key';
  if (code === CLOSE.unauthorized) return 'The relay refused the key of this connection';
  if (code === CLOSE.tooManyRequests) return 'The relay asks to slow down';
  return 'The connection to the relay was cut';
}
