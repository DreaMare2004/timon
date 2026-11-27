// Connection settings in chrome.storage.local. The token never leaves the
// extension except in the Authorization header of calls to the paired daemon.

const KEY = 'timon.connection';

export async function loadConnection() {
  const stored = (await chrome.storage.local.get(KEY))[KEY];
  return stored?.token && stored?.baseUrl ? stored : null;
}

export async function saveConnection({ baseUrl, token }) {
  await chrome.storage.local.set({ [KEY]: { baseUrl, token } });
}

export async function clearConnection() {
  await chrome.storage.local.remove(KEY);
}

export const CONNECTION_KEY = KEY;
