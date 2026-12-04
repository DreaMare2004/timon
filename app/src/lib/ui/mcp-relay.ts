/**
 * Relays an outside MCP client's requests to this app's own daemon: the MCP
 * endpoint (`/mcp`) and its OAuth steps (`/.well-known/oauth-*`,
 * `/oauth/register|token|revoke`). The web app is what a public address or a
 * tailnet name usually fronts (`public-docs/docs/installation/remote-access.md`),
 * so the one address a person pastes must work here too.
 *
 * A pass-through, narrowed on purpose:
 *  - always the LOCAL daemon: the address belongs to this machine, whatever
 *    machine the browser has active;
 *  - never the session cookie: these paths take a client's Bearer token or
 *    nothing, and the daemon refuses a cookie there anyway;
 *  - the host the client used travels as `X-Forwarded-Host` (and the scheme as
 *    `X-Forwarded-Proto` when a proxy in front said it), so the daemon names
 *    THIS origin in its metadata (`orchestrator/src/remote-mcp/origin.ts`).
 */
import { localTarget } from '../machines/target';
import { relayHeaders } from './mcp-client-paths';

const RESPONSE_HEADERS = ['content-type', 'www-authenticate', 'cache-control', 'pragma', 'location', 'allow'] as const;
/** A tool call is small: the relay has no reason to carry the daemon's general 25 MB. */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

export async function relayToDaemon(req: Request, path: string): Promise<Response> {
  const method = req.method.toUpperCase();
  let body: ArrayBuffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return Response.json({ error: 'request body too large' }, { status: 413, headers: { 'cache-control': 'no-store' } });
    }
  }
  const search = new URL(req.url).search;
  let upstream: Response;
  try {
    upstream = await fetch(`${localTarget().url}${path}${search}`, {
      method, headers: relayHeaders(req.headers), body, redirect: 'manual', cache: 'no-store',
    });
  } catch {
    return Response.json({ error: 'Timon is not reachable right now' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
  const headers = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
