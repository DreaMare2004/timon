// Finding Timon on this computer, for the welcome screen of an extension installed on its own. No chrome.* here, so node --test
// can run it. The daemon answers `GET /api/chrome-extension/hello` with `{ product: 'timon', pairing: true }` to anyone on the
// loopback; nothing secret is read or sent. The ports are the defaults of a normal install (daemon 3000; 3100 is the web app) and
// the address the person may have configured. The web app relays this route to its daemon, which then answers `pairing: false`:
// a local pairing cannot go through the relay, so that answer is not taken for Timon and the daemon's own port must be found.

export const DEFAULT_PORTS = [3000, 3100];
const HOSTS = ['127.0.0.1', 'localhost'];
export const PROBE_TIMEOUT_MS = 1500;

/** The addresses to try, most likely first and without repeats: the configured one, then each default port. */
export function candidateOrigins(configured, normalize) {
  const list = [];
  const first = configured ? normalize(configured) : null;
  if (first) list.push(first);
  for (const port of DEFAULT_PORTS) list.push(`http://${HOSTS[0]}:${port}`);
  return [...new Set(list)];
}

/** Whether a probe answer is Timon's. */
export const isHello = (body) => body !== null && typeof body === 'object' && body.product === 'timon' && body.pairing === true;

/**
 * The first candidate (in order) that answers like Timon, or null. All are tried at once so a closed port never makes the
 * welcome screen wait for each in turn. `fetchImpl(url, { signal })` is the browser's fetch in the extension, a fake in tests.
 */
export async function findTimon(candidates, { fetchImpl = fetch, timeoutMs = PROBE_TIMEOUT_MS } = {}) {
  const probes = candidates.map(async (origin) => {
    try {
      const res = await fetchImpl(`${origin}/api/chrome-extension/hello`, { signal: AbortSignal.timeout(timeoutMs) });
      return res.ok && isHello(await res.json()) ? origin : null;
    } catch { return null; }
  });
  const found = await Promise.all(probes);
  return found.find((origin) => origin !== null) ?? null;
}
