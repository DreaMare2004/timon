/**
 * Leftovers of the removed container browser engine (GH #127).
 *
 * Before the native browser existed, each project could get a Chromium
 * container (`timon-browser-<slug>`) with two socat relays
 * (`timon-cdp-<slug>`, `timon-web-<slug>`), joined to a Docker network that
 * Timon created when it was missing (`traefik_network`). The engine is gone,
 * but an install that used it may still hold those containers, some of them
 * running a full Chromium.
 *
 * Containers are removed at boot: they carry Timon's own labels
 * (`timon.browser=1`, `timon.browser.proxy=1`), so nothing that belongs to
 * the user can match. The network is never removed automatically: a user's
 * own Traefik stack commonly declares a network of that very name as
 * external, and removing it while that stack is down would break its next
 * start. `timon doctor` reports it with the command to remove it instead.
 */
import { getHost } from './host/index.js';

export type DockerRun = { ok: boolean; out: string; err: string };
export type DockerExec = (args: string[], timeoutMs: number) => DockerRun;

/** Labels the old engine set on its containers. */
export const LEGACY_BROWSER_LABEL = 'timon.browser=1';
export const LEGACY_PROXY_LABEL = 'timon.browser.proxy=1';
/** Network the old engine created when it was missing. */
export const LEGACY_BROWSER_NETWORK = 'traefik_network';

const PS_TIMEOUT_MS = 5_000;
const RM_TIMEOUT_MS = 60_000;

function defaultExec(args: string[], timeoutMs: number): DockerRun {
  try {
    const host = getHost();
    const r = host.containers
      ? host.containers.cli(args, timeoutMs)
      : host.exec('docker', args, { timeout: timeoutMs });
    return { ok: r.code === 0, out: r.stdout.trim(), err: r.stderr.trim() };
  } catch (err) {
    return { ok: false, out: '', err: (err as Error).message };
  }
}

function names(out: string): string[] {
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

/** Containers left by the old engine, relays first: a relay shares the
 *  browser's network stack, so it has to go before the browser it uses. */
export function legacyBrowserContainers(exec: DockerExec = defaultExec): string[] {
  const list = (label: string): string[] => {
    const r = exec(['ps', '-a', '--filter', `label=${label}`, '--format', '{{.Names}}'], PS_TIMEOUT_MS);
    return r.ok ? names(r.out) : [];
  };
  const proxies = list(LEGACY_PROXY_LABEL);
  const browsers = list(LEGACY_BROWSER_LABEL).filter((n) => !proxies.includes(n));
  return [...proxies, ...browsers];
}

/** Removes the old engine's containers. Returns the names it removed. */
export function removeLegacyBrowserContainers(exec: DockerExec = defaultExec): string[] {
  const removed: string[] = [];
  for (const name of legacyBrowserContainers(exec)) {
    const r = exec(['rm', '-f', name], RM_TIMEOUT_MS);
    if (r.ok) removed.push(name);
    else console.warn(`[browser] could not remove the old browser container ${name}: ${r.err.slice(0, 300)}`);
  }
  if (removed.length) console.log(`[browser] removed ${removed.length} container(s) of the old browser engine: ${removed.join(', ')}`);
  return removed;
}

type NetworkInspect = { Labels?: Record<string, string> | null; Containers?: Record<string, unknown> | null };

/**
 * The network the old engine created, when it is still there, unused and not
 * declared by a Compose project. `null` otherwise, docker unreachable included.
 * A Compose-made network carries `com.docker.compose.*` labels; one the old
 * engine created carries none.
 */
export function leftoverLegacyNetwork(exec: DockerExec = defaultExec): string | null {
  const r = exec(['network', 'inspect', LEGACY_BROWSER_NETWORK, '--format', '{{json .}}'], PS_TIMEOUT_MS);
  if (!r.ok || !r.out) return null;
  let net: NetworkInspect;
  try { net = JSON.parse(r.out) as NetworkInspect; } catch { return null; }
  if (Object.keys(net.Labels ?? {}).some((k) => k.startsWith('com.docker.compose.'))) return null;
  if (Object.keys(net.Containers ?? {}).length > 0) return null;
  return LEGACY_BROWSER_NETWORK;
}

/** Doctor lines for what the old engine left behind, each with its fix. */
export function legacyBrowserNotes(exec: DockerExec = defaultExec): string[] {
  const notes: string[] = [];
  const containers = legacyBrowserContainers(exec);
  if (containers.length) {
    notes.push(`old browser engine: ${containers.length} container(s) left (${containers.join(', ')})  →  docker rm -f ${containers.join(' ')}`);
  }
  const network = leftoverLegacyNetwork(exec);
  if (network) {
    notes.push(`old browser engine: unused Docker network "${network}" left  →  docker network rm ${network} (keep it if your own Traefik stack uses it)`);
  }
  return notes;
}
