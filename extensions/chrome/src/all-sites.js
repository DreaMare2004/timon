// "Allow on all sites": the one optional, broad host permission the person may grant (optional_host_permissions, never
// declared at install). With it, the clicks that read a page (attach, compare, annotate, fill, keep, watch, bubble, teach,
// task) no longer ask Chrome site by site; without it they ask for the one site, as before. Nothing is read without a click.
export const ALL_SITES_ORIGINS = ['https://*/*', 'http://*/*'];
const ALL_SITES = { origins: ALL_SITES_ORIGINS };

/** Whether the person has allowed every site. A missing or failing API reads as "no": the per-site prompt still works. */
export async function hasAllSites(c = chrome) {
  try { return (await c.permissions.contains(ALL_SITES)) === true; } catch { return false; }
}

/** Must run on a click (Chrome's prompt). Resolves to whether every site is now allowed. */
export async function requestAllSites(c = chrome) {
  return Boolean(await c.permissions.request(ALL_SITES).catch(() => false));
}

export async function removeAllSites(c = chrome) {
  await c.permissions.remove(ALL_SITES).catch(() => {});
}

/**
 * The per-site question of a click: true at once when every site is allowed, else Chrome's prompt for these origins
 * (match patterns such as `https://example.com/*`). Same resolve value as chrome.permissions.request.
 */
export async function ensureOrigins(origins, c = chrome) {
  if (await hasAllSites(c)) return true;
  return Boolean(await c.permissions.request({ origins }).catch(() => false));
}

/** Calls `onChange(allowed)` whenever the grant changes, from any page of the extension or Chrome's own settings. Returns the stop function. */
export function watchAllSites(onChange, c = chrome) {
  const check = async () => onChange(await hasAllSites(c));
  c.permissions.onAdded?.addListener(check);
  c.permissions.onRemoved?.addListener(check);
  return () => {
    c.permissions.onAdded?.removeListener(check);
    c.permissions.onRemoved?.removeListener(check);
  };
}
