/**
 * What the daemon may conclude from the peer of an HTTP request.
 */
import type { Request } from 'express';

/**
 * The peer of the TCP connection, not `req.ip`: that one follows
 * `trust proxy` and an `X-Forwarded-For` anyone can write.
 */
export function isLoopbackPeer(req: Request): boolean {
  const address = req.socket.remoteAddress ?? '';
  const v4 = address.startsWith('::ffff:') ? address.slice('::ffff:'.length) : address;
  return v4 === '::1' || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v4);
}

/**
 * Headers a forwarding hop writes. A loopback peer that carries one is a proxy
 * on this host (`tailscale serve`, Caddy, cloudflared, the app's relay)
 * speaking for a client that may sit anywhere. Matched by name only: their
 * value is the client's word, never a proof.
 */
const PROXY_HEADERS = new Set(['forwarded', 'via', 'x-real-ip', 'cf-connecting-ip', 'true-client-ip']);
const PROXY_HEADER_PREFIXES = ['x-forwarded-', 'tailscale-'];

/** The first proxy header of the request, `undefined` when there is none. */
export function proxyHeaderOf(headers: Record<string, unknown>): string | undefined {
  return Object.keys(headers).find((name) => {
    const lower = name.toLowerCase();
    return PROXY_HEADERS.has(lower) || PROXY_HEADER_PREFIXES.some((prefix) => lower.startsWith(prefix));
  });
}

export type DirectLoopbackVerdict =
  | { direct: true }
  | { direct: false; reason: 'not_loopback' | 'proxy_header' | 'behind_tls_proxy'; header?: string };

/**
 * Whether a request comes from a process on this machine talking to the
 * daemon itself, which is what a loopback peer is taken to prove. The peer
 * alone proves nothing once a proxy on this host publishes the daemon: every
 * client of `tailscale serve` arrives from 127.0.0.1. So the peer must be the
 * loopback, the request must carry no forwarding header, and the daemon must
 * not be declared behind a TLS proxy (`daemon.behindTlsProxy`) — a proxy that
 * writes no header at all is still a proxy.
 */
export function directLoopbackVerdict(req: Request, behindTlsProxy: boolean): DirectLoopbackVerdict {
  if (!isLoopbackPeer(req)) return { direct: false, reason: 'not_loopback' };
  const header = proxyHeaderOf(req.headers);
  if (header !== undefined) return { direct: false, reason: 'proxy_header', header };
  if (behindTlsProxy) return { direct: false, reason: 'behind_tls_proxy' };
  return { direct: true };
}

export function isDirectLoopbackRequest(req: Request, behindTlsProxy: boolean): boolean {
  return directLoopbackVerdict(req, behindTlsProxy).direct;
}

/**
 * The mark the app's relay for the Chrome extension (`app/src/lib/chrome-extension/relay.ts`) puts on every request it
 * forwards: this request comes from a Chrome that is not on this computer, whatever that Chrome says about itself.
 * The relay overwrites it, so a client cannot remove or forge it on that path.
 */
export const APP_RELAY_HEADER = 'x-timon-app-relay';

/**
 * Whether the request went through the app's relay. Deliberately NOT tied to a loopback peer: the app may reach the daemon
 * from another address (a container, `ORCHESTRATOR_URL` on a private network), and the mark only ever RESTRICTS, so
 * honouring it from any peer costs nothing, while ignoring it from a non-loopback one would let a relayed Chrome pass as local.
 */
export function isAppRelayRequest(req: Pick<Request, 'headers'>): boolean {
  return req.headers[APP_RELAY_HEADER] !== undefined;
}
