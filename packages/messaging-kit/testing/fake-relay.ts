/**
 * A relay for tests, on a port of this machine. It behaves like the hosted one
 * where a client can tell: handshake, replaced connections, close codes, events
 * sent again until acknowledged, replies and file ids signed for their route,
 * validation of requests, pieces of files. It keeps no quota and no database;
 * a test sets a refusal with `refuse`.
 */
import { createHash, createHmac, createPublicKey, randomBytes, verify } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import type { WebSocket as ServerSocket, WebSocketServer as SocketServer } from 'ws';
import type { DriverErrorCode, InboundEvent, RemoteFile, Reply } from '../src/driver.js';
import type { RelayPlatform, RelayRoute } from '../src/relay/protocol.js';

// The daemon's own copy: this package has no dependency.
const { WebSocketServer } = createRequire(new URL('../../../orchestrator/package.json', import.meta.url))('ws') as { WebSocketServer: typeof SocketServer };

const CHUNK = 256 * 1024;
const MESSAGES: Record<DriverErrorCode, string> = {
  bad_request: 'The request is not valid.', not_linked: 'This route is not linked to this Timon.', not_allowed: 'This operation is not allowed here.',
  platform_off: 'This platform is not available on this relay.', rate_limited: 'Too many requests. Try again later.',
  platform_error: 'The platform refused the operation.', too_large: 'The content is too large.', unavailable: 'The relay cannot do this right now. Try again.',
};

export type FakeCall = { route: string; op: string; args: Record<string, unknown> };
type Refusal = { code: DriverErrorCode; retryAfterMs?: number };
class Refused extends Error { constructor(readonly refusal: Refusal) { super(refusal.code); } }
const refuse = (code: DriverErrorCode): never => { throw new Refused({ code }); };

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Fields : refuse('bad_request'));
const text = (value: unknown, max: number, min = 1): string => (typeof value === 'string' && value.length >= min && value.length <= max ? value : refuse('bad_request'));

/** What a person does on the platform. Absent fields take ordinary values. */
export type Said = Partial<Omit<InboundEvent, 'sender' | 'place' | 'files'>> & {
  sender?: Partial<InboundEvent['sender']>; place?: InboundEvent['place']; files?: { name: string; mime?: string; data: Uint8Array }[];
};

export class FakeRelay {
  readonly platforms: Record<RelayPlatform, boolean> = { slack: true, discord: true, telegram: true, whatsapp: true };
  /** Every accepted call, `reply` without its signature. A file arrives whole, as one `file.send`. */
  readonly calls: FakeCall[] = [];
  /** Clients that said hello, in order, and the hosts they proved to be. */
  readonly hellos: { host: string; client: string }[] = [];
  /** Hosts that asked to be forgotten. */
  readonly forgotten: string[] = [];
  readonly places: { id: string; name: string; kind: 'direct' | 'group' }[] = [{ id: 'general', name: 'General', kind: 'group' }];
  /** Another origin to announce, for the client that must notice. */
  announced: string | undefined;
  ackMs = 300;
  /** The digits of the next links. */
  check = '042917';
  /** Reads and answers nothing: a network that died without a word. */
  mute = false;
  /** Operations the platform does not have. */
  readonly missing = new Set<string>();

  readonly #server: Server;
  readonly #sockets: SocketServer;
  readonly #hosts = new Map<string, ServerSocket>();
  readonly #routes = new Map<string, RelayRoute & { host: string }>();
  readonly #links = new Map<string, { host: string; platform: RelayPlatform }>();
  readonly #refusals: (Refusal & { op: string })[] = [];
  readonly #acks = new Map<string, () => void>();
  readonly #files = new Map<string, { name: string; mime: string; data: Buffer }>();
  readonly #uploads = new Map<string, { chunks: Buffer[]; bytes: number }>();
  readonly #key = randomBytes(32);
  #next = 1;

  private constructor() {
    this.#server = createServer((_request, response) => { response.writeHead(404).end(); });
    this.#sockets = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });
    this.#server.on('upgrade', (request, socket, head) => {
      if (request.url !== '/v1/connect') { socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); return; }
      this.#sockets.handleUpgrade(request, socket, head, (ws) => { this.#accept(ws); });
    });
  }

  static async start(): Promise<FakeRelay> {
    const relay = new FakeRelay();
    await new Promise<void>((resolve) => { relay.#server.listen(0, '127.0.0.1', resolve); });
    return relay;
  }

  get url(): string { return `http://127.0.0.1:${(this.#server.address() as AddressInfo).port}`; }
  /** Hosts connected right now. */
  get connected(): string[] { return [...this.#hosts.keys()]; }
  get routes(): RelayRoute[] { return [...this.#routes.values()].map(({ host: _, ...route }) => route); }

  async close(): Promise<void> {
    for (const socket of this.#sockets.clients) socket.terminate();
    await new Promise<void>((resolve) => { this.#server.close(() => resolve()); this.#server.closeAllConnections(); });
  }

  // --- What happens on the platform -------------------------------------------

  /** Somebody opens the link of the last `link.start` and accepts. */
  link(external: string, label = external): RelayRoute {
    const [code, link] = [...this.#links].at(-1) ?? [];
    if (!code || !link) throw new Error('No link was started');
    this.#links.delete(code);
    return this.addRoute(link.host, link.platform, external, label);
  }

  addRoute(host: string, platform: RelayPlatform, external: string, label = external): RelayRoute {
    const route = { id: `r_${randomBytes(16).toString('base64url')}`, platform, external, label, createdAt: Date.now() };
    this.#routes.set(route.id, { ...route, host });
    this.#send(host, { t: 'route.added', route });
    return route;
  }

  /** A group became another one: same route, another id on the platform. */
  moveRoute(id: string, external: string): void {
    const route = this.#routes.get(id);
    if (!route) throw new Error('No such route');
    const { host, ...moved } = { ...route, external };
    this.#routes.set(id, { ...moved, host });
    this.#send(host, { t: 'route.added', route: moved });
  }

  removeRoute(id: string, reason: 'app_removed' | 'revoked' = 'app_removed'): void {
    const route = this.#routes.get(id);
    this.#routes.delete(id);
    if (route) this.#send(route.host, { t: 'route.removed', route: id, reason });
  }

  /** Resolves once the host acknowledged the event, however many times it was sent. Rejects after a minute, like the real one gives up. */
  async say(routeId: string, said: Said): Promise<void> {
    const route = this.#routes.get(routeId);
    if (!route) throw new Error('No such route');
    const { sender, files, reply = { chat: route.external }, ...rest } = said;
    const event: InboundEvent = {
      externalId: `m${this.#next++}`, kind: 'message', conversation: route.external, place: { id: route.external, kind: 'direct' }, addressed: true, text: '', at: Date.now(),
      ...rest,
      sender: { id: route.external, name: 'Ada', isBot: false, ...sender },
      reply: { ...reply, '~': this.#sign('reply', routeId, canonical(reply)) },
      ...(files ? { files: files.map((file) => this.#hold(routeId, file)) } : {}),
    };
    const until = Date.now() + 60_000;
    for (let acked = false; !acked;) {
      if (Date.now() > until) throw new Error('The host never acknowledged the event');
      const id = `e${this.#next++}`;
      acked = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), this.ackMs);
        this.#acks.set(id, () => { clearTimeout(timer); resolve(true); });
        this.#send(route.host, { t: 'event', id, route: routeId, event });
      });
    }
  }

  /** Presses a button of a message this relay sent. */
  press(call: FakeCall, buttonId: string, said: Said = {}): Promise<void> {
    const button = (call.args.buttons as { id: string; value: string }[] | undefined)?.find(({ id }) => id === buttonId);
    if (!button) throw new Error(`No button ${buttonId}`);
    return this.say(call.route, { kind: 'action', action: { id: button.id, value: button.value }, ...said });
  }

  /** The next call of `op` fails that way. */
  refuse(op: string, code: DriverErrorCode, retryAfterMs?: number): void { this.#refusals.push({ op, code, ...(retryAfterMs === undefined ? {} : { retryAfterMs }) }); }

  /** Cuts the connection of every host, or tells them to go with a close code. */
  cut(code?: number): void {
    for (const socket of this.#hosts.values()) { if (code === undefined) socket.terminate(); else socket.close(code); }
  }

  /** Calls of one operation. */
  of(op: string): FakeCall[] { return this.calls.filter((call) => call.op === op); }

  // --- Protocol -----------------------------------------------------------------

  #send(host: string, frame: Fields): void { this.#hosts.get(host)?.send(JSON.stringify(frame)); }
  #sign(kind: string, route: string, value: string): string { return createHmac('sha256', this.#key).update(`${kind}\n${route}\n${value}`).digest('base64url'); }

  #hold(route: string, file: { name: string; mime?: string; data: Uint8Array }): RemoteFile {
    const id = `file${this.#next++}`;
    const mime = file.mime ?? 'application/octet-stream';
    this.#files.set(id, { name: file.name, mime, data: Buffer.from(file.data) });
    return { id: `${this.#sign('file', route, id)}.${id}`, name: file.name, mime, size: file.data.byteLength };
  }

  #accept(socket: ServerSocket): void {
    const nonce = randomBytes(32).toString('base64url');
    const relay = this.announced ?? this.url;
    let host: string | null = null;
    socket.on('error', () => undefined);
    socket.on('close', () => { if (host !== null && this.#hosts.get(host) === socket) this.#hosts.delete(host); });
    socket.on('message', (data, isBinary) => {
      if (host !== null) {
        if (isBinary) { socket.close(1003); return; }
        this.#receive(host, socket, data.toString());
        return;
      }
      const hello = readHello(data.toString(), this.url, nonce);
      if (!hello) { socket.close(4401); return; }
      host = hello.host;
      this.hellos.push(hello);
      this.#hosts.get(host)?.close(4001);
      this.#hosts.set(host, socket);
      const routes = [...this.#routes.values()].filter((route) => route.host === hello.host).map(({ host: _, ...route }) => route);
      socket.send(JSON.stringify({ t: 'ready', host, platforms: this.platforms, routes }));
    });
    socket.send(JSON.stringify({ t: 'challenge', nonce, relay }));
  }

  #receive(host: string, socket: ServerSocket, data: string): void {
    if (this.mute) return;
    let frame: Fields;
    try { frame = JSON.parse(data) as Fields; } catch { socket.close(1007); return; }
    const { id } = frame;
    if (typeof id !== 'string' || !id || id.length > 64) { socket.close(1008); return; }
    if (frame.t === 'ack') { this.#acks.get(id)?.(); this.#acks.delete(id); return; }
    // The real one answers in a later turn too.
    setImmediate(() => {
      try {
        const value = this.#perform(host, frame);
        socket.send(JSON.stringify({ t: 'result', id, ok: true, value }));
        if (frame.t === 'forget') socket.close(1000);
      } catch (error) {
        const refusal = error instanceof Refused ? error.refusal : { code: 'platform_error' as const };
        socket.send(JSON.stringify({ t: 'result', id, ok: false, error: { ...refusal, message: MESSAGES[refusal.code] } }));
      }
    });
  }

  #perform(host: string, frame: Fields): unknown {
    if (frame.t === 'link.start') {
      const platform = text(frame.platform, 32) as RelayPlatform;
      if (!(platform in this.platforms)) refuse('bad_request');
      if (!this.platforms[platform]) refuse('platform_off');
      this.#take('link.start');
      const code = randomBytes(16).toString('base64url');
      this.#links.set(code, { host, platform });
      return {
        url: platform === 'whatsapp' ? `https://wa.me/15550100123?text=${code}` : `${this.url}/${platform}?code=${code}`,
        check: this.check, expiresAt: Date.now() + 15 * 60_000,
        ...(platform === 'telegram' ? { groupUrl: `${this.url}/telegram?group=${code}` } : {}),
        ...(platform === 'discord' ? { directUrl: `${this.url}/discord/direct`, code } : {}),
      };
    }
    if (frame.t === 'forget') {
      for (const [id, route] of this.#routes) if (route.host === host) this.#routes.delete(id);
      this.forgotten.push(host);
      return {};
    }
    if (frame.t !== 'unlink' && frame.t !== 'call') return refuse('bad_request');
    const route = this.#routes.get(text(frame.route, 64));
    if (route?.host !== host) return refuse('not_linked');
    if (frame.t === 'unlink') { this.#routes.delete(route.id); return {}; }
    return this.#call(route.id, text(frame.op, 32), fields(frame.args));
  }

  #take(op: string): void {
    const at = this.#refusals.findIndex((refusal) => refusal.op === op);
    if (at !== -1) { const [{ op: _, ...refusal }] = this.#refusals.splice(at, 1) as [Refusal & { op: string }]; throw new Refused(refusal); }
  }

  #call(route: string, op: string, args: Fields): unknown {
    if (this.missing.has(op)) refuse('not_allowed');
    this.#take(op);
    if (op === 'file.get') return this.#readFile(route, args);
    const clean = 'reply' in args ? { ...args, reply: this.#openReply(route, args.reply) } : args;
    if (op === 'file.send') return this.#writeFile(route, clean);
    if (op === 'send' || op === 'edit' || op === 'post') {
      if (text(args.text, Number.MAX_SAFE_INTEGER).length > 64_000) refuse('too_large');
      for (const raw of (args.buttons ?? []) as unknown[]) {
        const button = fields(raw);
        text(button.label, 80);
        if (!/^[\x20-\x7e]{1,20}$/.test(String(button.id)) || !/^[\x20-\x7e]{0,40}$/.test(String(button.value))) refuse('bad_request');
      }
    }
    if (op === 'react' && !['seen', 'done', 'failed', 'stopped'].includes(String(args.state))) refuse('bad_request');
    if (op === 'edit') text(args.message, 512);
    if (!['send', 'edit', 'react', 'typing', 'places', 'post'].includes(op)) refuse('bad_request');
    this.calls.push({ route, op, args: clean });
    if (op === 'places') return { places: this.places };
    return op === 'send' || op === 'post' ? { message: `msg${this.#next++}` } : {};
  }

  #openReply(route: string, value: unknown): Reply {
    const { '~': seal, ...reply } = fields(value) as Reply;
    return seal === this.#sign('reply', route, canonical(reply)) ? reply : refuse('not_allowed');
  }

  #readFile(route: string, args: Fields): unknown {
    const [seal, id = ''] = text(args.file, 2_100).split('.');
    const file = this.#files.get(id);
    if (!file || seal !== this.#sign('file', route, id)) return refuse('not_allowed');
    const offset = Number(args.offset ?? 0);
    if (offset > file.data.length) refuse('bad_request');
    const end = Math.min(offset + CHUNK, file.data.length);
    return { name: file.name, mime: file.mime, base64: file.data.toString('base64', offset, end), offset, ...(end < file.data.length ? { next: end } : {}) };
  }

  #writeFile(route: string, args: Fields): unknown {
    const id = `${route} ${text(args.transfer, 64)}`;
    const data = Buffer.from(text(args.base64, 512 * 1024, 0), 'base64');
    if (data.length > CHUNK) refuse('too_large');
    if (!/^[^\p{Cc}/\\]{1,255}$/u.test(String(args.name)) || !/^[\w!#$&^.+-]+\/[\w!#$&^.+-]+$/.test(String(args.mime))) refuse('bad_request');
    const upload = args.offset === 0 ? { chunks: [], bytes: 0 } : this.#uploads.get(id) ?? refuse('bad_request');
    if (args.offset !== upload.bytes) { this.#uploads.delete(id); refuse('bad_request'); }
    upload.chunks.push(data);
    upload.bytes += data.length;
    this.#uploads.set(id, upload);
    if (args.last !== true) return {};
    this.#uploads.delete(id);
    this.calls.push({ route, op: 'file.send', args: { reply: args.reply, name: args.name, mime: args.mime, data: Buffer.concat(upload.chunks) } });
    return {};
  }
}

const canonical = (reply: Reply): string => JSON.stringify(Object.entries(reply).sort(([a], [b]) => (a < b ? -1 : 1)));

function readHello(data: string, relay: string, nonce: string): { host: string; client: string } | null {
  try {
    const { t, v, key, sig, client } = JSON.parse(data) as Record<string, string | number>;
    if (t !== 'hello' || v !== 1 || typeof key !== 'string' || typeof sig !== 'string' || typeof client !== 'string') return null;
    const publicKey = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: key }, format: 'jwk' });
    if (!verify(null, Buffer.from(`timon-relay-v1\n${relay}\n${nonce}`), publicKey, Buffer.from(sig, 'base64url'))) return null;
    return { host: `h_${createHash('sha256').update(Buffer.from(key, 'base64url')).digest('hex').slice(0, 32)}`, client };
  } catch { return null; }
}
