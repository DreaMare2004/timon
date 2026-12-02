/**
 * The address the Chrome extension must call: the daemon's own listen address.
 * The web app's address would be wrong — the app relays only `/api/ui/**`, the
 * extension talks to `/api/chrome-extension/*` on the daemon (CORS-allowed for
 * `chrome-extension://` origins).
 */
import { apiPort } from '../api-url.js';
import { config } from '../config/load.js';

/** Hosts that mean "every interface": reachable from this machine as the loopback. */
const WILDCARD_HOSTS: ReadonlySet<string> = new Set(['0.0.0.0', '::', '']);

export function daemonReachableUrl(): string {
  const configured = config().daemon.listen.host.trim().toLowerCase();
  const bare = configured.startsWith('[') && configured.endsWith(']') ? configured.slice(1, -1) : configured;
  const host = WILDCARD_HOSTS.has(bare) ? '127.0.0.1' : bare;
  return `http://${host.includes(':') ? `[${host}]` : host}:${apiPort()}`;
}
