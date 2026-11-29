/**
 * Whether a window shows a Timon page, read from its title alone.
 *
 * Only a person approves a card (`computer_use_propose`, `terminal_propose`) or a permission, and the
 * app trusts the session cookie for it. A click the desktop injects into a browser that holds that
 * session is indistinguishable from the person's, so an agent's mouse and keyboard are refused on
 * any window showing Timon: the desktop app itself, or a Timon page in any browser.
 *
 * Two signs, either one is enough:
 * - the title starts with the product name: every Timon page is titled "Timon beta - Agentic
 *   Workstation" (plus " DEV"), and browsers append their own name after it;
 * - the title carries the host and port of an app of this home, as browsers print it while a page
 *   has no title yet ("127.0.0.1:3110/chat").
 *
 * Pure: the three systems only differ in how the title is read (computer-use-windows.ts).
 */

/** The product name a Timon page title starts with. Case matters: "timon — Visual Studio Code" is a folder. */
const PRODUCT = 'Timon';

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1', '0.0.0.0']);

/**
 * The `host:port` spellings a browser may print for these origins, lower case. A loopback origin is
 * also reachable as localhost, 127.0.0.1 and [::1]. An origin on a default port is kept as its bare
 * host only when that host is not a loopback one: "localhost" alone would match any local page.
 */
export function originMarkers(origins: readonly string[]): string[] {
  const markers = new Set<string>();
  for (const origin of origins) {
    let url: URL;
    try { url = new URL(origin); } catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    const host = url.hostname.toLowerCase();
    if (!host) continue;
    if (!url.port) {
      if (!LOOPBACK.has(host)) markers.add(host);
      continue;
    }
    const hosts = LOOPBACK.has(host) ? ['localhost', '127.0.0.1', '[::1]'] : [host];
    for (const name of hosts) markers.add(`${name}:${url.port}`);
  }
  return [...markers];
}

/** `marker` stands as a whole in `text`: no host character before it, no digit after (":3010" is not ":30100"). */
function containsWhole(text: string, marker: string): boolean {
  for (let at = text.indexOf(marker); at !== -1; at = text.indexOf(marker, at + 1)) {
    const before = at === 0 ? '' : text[at - 1]!;
    const after = text[at + marker.length] ?? '';
    if (!/[a-z0-9.-]/.test(before) && !/[0-9]/.test(after)) return true;
  }
  return false;
}

/**
 * Whether a window titled `title` shows a Timon page. `origins` are the apps of this home
 * (`http://127.0.0.1:3110`). An empty title tells nothing and is not one.
 */
export function isTimonPage(title: string, origins: readonly string[] = []): boolean {
  // A leading unread counter "(3) " or a marker such as "● " does not change what the page is.
  const bare = title.trim().replace(/^(?:\(\d+\)|[^\p{L}\p{N}])+/u, '');
  if (bare.startsWith(PRODUCT) && !/^[\p{L}\p{N}_]/u.test(bare.slice(PRODUCT.length))) return true;
  const lower = title.toLowerCase();
  return originMarkers(origins).some((marker) => containsWhole(lower, marker));
}
