/**
 * The app's relay for the Chrome extension: `/api/chrome-extension/*` on the app's own public address, forwarded to this
 * machine's daemon. It exists so a Chrome on ANOTHER computer can reach a Timon whose daemon only listens on the loopback
 * (a server behind `tailscale serve` or a reverse proxy, which expose the app and nothing else).
 *
 * What it admits, and why it can stay dumb:
 *  - Only the extension's own routes (an allow-list, the same paths the daemon's gate hands to extension tokens, minus the
 *    pages that read this computer's disk). The person's routes (`authorize`, `codes`, `tokens`, `profiles`, …) are NOT here:
 *    they stay behind the signed-in `/api/ui` relays.
 *  - Credential: the extension's bearer token, nothing else. The cookie is never forwarded, so a signed-in browser cannot
 *    make this route act as its person, and a request with no bearer is refused here, before the daemon is asked.
 *    `pair` is the one door with no token (the one-time code is its credential) and `hello` is public by design.
 *  - The daemon stays the gate: it checks the token, that the `Origin` is the extension the token was granted to, the
 *    rate limits, and answers CORS only for paired `chrome-extension://` origins. The relay forwards `Origin` untouched
 *    and passes those headers back, so there is no second policy to keep in step.
 *  - Always the LOCAL daemon (`ORCHESTRATOR_URL`), never the machine a browser tab switched to.
 */
import { ORCHESTRATOR_URL } from '../paths';

const PREFIX = '/api/chrome-extension/';
const UUID = '[0-9a-f-]{36}';

/** Paths that take no token: the pairing code is `pair`'s credential, `hello` only says what Timon is. */
const PUBLIC_RE = /^\/api\/chrome-extension\/(?:pair|hello)\/?$/i;
const TOKEN_RE = new RegExp(
  '^/api/chrome-extension/(?:me|projects|agents|conversations|history|messages(?:/group)?|stream|voice|tts|tasks|control(?:/stream)?'
  + `|pending(?:/[A-Za-z0-9._:-]+/answer)?|clips(?:/${UUID})?|tabs/(?:presence|result)|autonomous/(?:stream|presence|result)|agents-settings|skills`
  + `|watches(?:/${UUID}(?:/(?:check|history|reading|ack))?)?)/?$`,
  'i',
);

/** Whether the relay carries this path at all. */
export function isRelayedPath(path: string): boolean {
  return path.startsWith(PREFIX) && (PUBLIC_RE.test(path) || TOKEN_RE.test(path));
}

const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const TOKEN_PREFIX = 'tcx_';

/** What goes to the daemon: the credential, the browser's `Origin`, the body's type, and the proxy's view of the client. */
const FORWARDED_REQUEST = ['authorization', 'origin', 'content-type', 'accept', 'x-forwarded-for'] as const;
/** What comes back: the daemon's CORS answer and the few headers a client acts on. Never `Set-Cookie`. */
const RETURNED = [
  'content-type', 'retry-after', 'vary', 'access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers', 'access-control-max-age',
] as const;

const refusal = (status: number, error: string, extra: Record<string, string> = {}): Response =>
  Response.json({ error, code: error, message: error }, { status, headers: { 'cache-control': 'no-store', ...extra } });

function hasExtensionToken(headers: Headers): boolean {
  const match = /^Bearer\s+(\S+)$/i.exec((headers.get('authorization') ?? '').trim());
  return match !== null && match[1]!.startsWith(TOKEN_PREFIX);
}

/** Forwards one request of the extension to the daemon and streams the answer back (the SSE routes included). */
export async function relayChromeExtension(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  if (!METHODS.has(method)) return refusal(405, 'method_not_allowed');
  if (!isRelayedPath(url.pathname)) return refusal(404, 'not_found');
  // A cookie is not a credential on this route. No bearer: there is nothing for the daemon to decide.
  if (method !== 'OPTIONS' && !PUBLIC_RE.test(url.pathname) && !hasExtensionToken(request.headers)) {
    return refusal(401, 'extension_token_invalid');
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const upstreamAbort = new AbortController();
  const release = (): void => upstreamAbort.abort();
  request.signal.addEventListener('abort', release, { once: true });

  const hasBody = method !== 'GET' && method !== 'OPTIONS' && request.body !== null;
  let upstream: Response;
  try {
    // `no-store`: Next memoises fetches by default, which would hold an event stream until it ends.
    upstream = await fetch(`${ORCHESTRATOR_URL.replace(/\/+$/, '')}${url.pathname}${url.search}`, {
      method, headers, cache: 'no-store', redirect: 'manual', signal: upstreamAbort.signal,
      ...(hasBody ? { body: request.body, duplex: 'half' } : {}),
    } as RequestInit);
  } catch {
    request.signal.removeEventListener('abort', release);
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return refusal(502, 'daemon_unreachable');
  }

  const out = new Headers({ 'cache-control': 'no-store' });
  for (const name of RETURNED) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  const streaming = /^text\/event-stream/i.test(upstream.headers.get('content-type') ?? '');
  if (!streaming || !upstream.body) {
    request.signal.removeEventListener('abort', release);
    // A redirect from the daemon is never followed on the client's behalf, and nothing here sets a cookie.
    return new Response(upstream.status === 204 || upstream.status === 304 ? null : upstream.body, { status: upstream.status, headers: out });
  }
  out.set('cache-control', 'no-cache, no-transform');
  out.set('x-accel-buffering', 'no');
  // A hand-made stream flushes each chunk as it comes: returning the upstream body as is lets the server buffer it.
  const reader = upstream.body.getReader();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) { release(); controller.close(); return; }
        controller.enqueue(value);
      } catch (err) {
        release();
        controller.error(err);
      }
    },
    cancel(reason) {
      release();
      reader.cancel(reason).catch(() => {});
    },
  });
  return new Response(stream, { status: upstream.status, headers: out });
}
