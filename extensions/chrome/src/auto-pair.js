// Automatic pairing from the extension's side. No chrome.* here, so node --test can run it.
//
// `redeem`: the daemon opened this profile on its pairing page, which handed over a one-time code. The daemon reads this
//   profile's key from the folder on disk to check it is the profile the code was issued for, which Chrome writes a moment
//   after the key is stored: it answers `profile_unverified` until then, and the code is asked again.
// `request`: the person asked from the panel. The daemon shows a card to someone already signed in (the Timon app, or a
//   profile that is already paired); this side only collects the answer.

export const REDEEM_TRIES = 30;
export const REDEEM_PAUSE_MS = 500;
export const CLAIM_PAUSE_MS = 2_000;
/** A little under the daemon's five minutes: the daemon forgets a request on its own. */
export const REQUEST_WAIT_MS = 4.5 * 60 * 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The token, or null when the code is refused for good. */
export async function redeemWithRetry({ api, baseUrl, code, profileKey, name, sleep = wait, tries = REDEEM_TRIES }) {
  for (let i = 0; i < tries; i += 1) {
    try {
      return await api.redeemAutopair(baseUrl, code, profileKey, name);
    } catch (err) {
      if (err?.code !== 'profile_unverified') return null;
      await sleep(REDEEM_PAUSE_MS);
    }
  }
  return null;
}

/** `{ status: 'approved', token }`, `{ status: 'denied' }` or `{ status: 'timeout' }`. `signal` ends the wait early. */
export async function requestAndWait({ api, baseUrl, profileKey, label, sleep = wait, now = Date.now, signal, waitMs = REQUEST_WAIT_MS }) {
  const { id, secret } = await api.requestPairing(baseUrl, profileKey, label);
  const end = now() + waitMs;
  while (now() < end && !signal?.aborted) {
    await sleep(CLAIM_PAUSE_MS);
    let answer;
    try { answer = await api.claimPairing(baseUrl, id, secret); } catch (err) {
      // The daemon forgot the request (lapsed, or restarted): nothing left to wait for. A network blip is tried again.
      if (err?.status === 404) return { status: 'timeout' };
      continue;
    }
    if (answer?.status === 'approved' && typeof answer.token === 'string') return { status: 'approved', token: answer.token };
    if (answer?.status === 'denied') return { status: 'denied' };
  }
  return { status: 'timeout' };
}
