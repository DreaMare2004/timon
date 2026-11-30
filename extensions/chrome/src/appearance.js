// The look of the panel and of the Timon tab: by default the one the person chose in Timon (the scheme the daemon
// reports on /me), else light, dark or the system's own. The choice and the last scheme Timon reported live in
// chrome.storage.local, so the first paint needs no network; `data-theme` on the root decides the tokens (theme.css).

export const APPEARANCE_KEY = 'timon.appearance';
export const MODES = ['timon', 'light', 'dark', 'system'];
export const DEFAULT_MODE = 'timon';

const isScheme = (v) => v === 'light' || v === 'dark';
export const isMode = (v) => MODES.includes(v);

/** What is stored, checked field by field: an unknown mode falls back to Timon's, a bad scheme is dropped. */
export function sanitizeAppearance(raw) {
  const mode = isMode(raw?.mode) ? raw.mode : DEFAULT_MODE;
  return { mode, ...(isScheme(raw?.scheme) ? { scheme: raw.scheme } : {}) };
}

/** The scheme to wear: the person's choice, "Like Timon" taking Timon's (the system's while it is not known). */
export function resolveScheme({ mode, scheme } = {}, systemDark = false) {
  if (mode === 'light' || mode === 'dark') return mode;
  if (mode === 'system' || !isScheme(scheme)) return systemDark ? 'dark' : 'light';
  return scheme;
}

const systemQuery = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)');

export function applyScheme(scheme, root = document.documentElement) {
  root.dataset.theme = scheme;
  root.style.colorScheme = scheme;
}

export async function loadAppearance(c = chrome) {
  return sanitizeAppearance((await c.storage.local.get(APPEARANCE_KEY).catch(() => ({})))[APPEARANCE_KEY]);
}

export async function saveAppearance(next) {
  await chrome.storage.local.set({ [APPEARANCE_KEY]: sanitizeAppearance(next) });
}

/**
 * Dresses the page now, then keeps it dressed: when the choice changes in another view, when the system's scheme
 * changes (in "System" mode), and when `refresh()` learns what Timon reports. `fetchScheme()` -> 'light' | 'dark' | null.
 * Returns { refresh }.
 */
export async function startAppearance(fetchScheme, root = document.documentElement) {
  let current = await loadAppearance();
  const paint = () => applyScheme(resolveScheme(current, systemQuery()?.matches === true), root);
  paint();
  systemQuery()?.addEventListener?.('change', paint);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[APPEARANCE_KEY]) { current = sanitizeAppearance(changes[APPEARANCE_KEY].newValue); paint(); }
  });
  const refresh = async () => {
    let reported = null;
    try { reported = await fetchScheme(); } catch { /* unreachable or signed out: the last known scheme stays */ }
    if (!isScheme(reported) || reported === current.scheme) return;
    current = { ...current, scheme: reported };
    paint();
    await saveAppearance(current).catch(() => {});
  };
  return { refresh };
}
