// What the person lends, and the presence the daemon needs to keep believing it.
// The daemon forgets a lease 75 s after the last presence: it is repeated every 30 s, and sent at once
// when the set changes (at most once every 5 s, except to take something away: revoking is never delayed).

export const HEARTBEAT_MS = 30_000;
export const MIN_GAP_MS = 5_000;

export function createLendState({ post, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout, onChange = () => {} }) {
  const tabs = new Map(); // tabId -> { url, title }
  let mission = null;
  let lastSent = -Infinity;
  let pendingTimer = null;
  let beat = null;

  const payload = () => ({ mission_id: mission, tabs: [...tabs].map(([tab_id, t]) => ({ tab_id, url: t.url, title: t.title })) });
  async function send() {
    if (pendingTimer) { clearTimer(pendingTimer); pendingTimer = null; }
    if (!mission) return;
    lastSent = now();
    try { await post(payload()); } catch { /* the next heartbeat retries; the daemon expires the lease meanwhile */ }
  }
  function changed(removal) {
    onChange([...tabs.keys()]);
    if (removal) return send();
    const wait = MIN_GAP_MS - (now() - lastSent);
    if (wait <= 0) return send();
    if (!pendingTimer) pendingTimer = setTimer(send, wait);
  }
  function ensureBeat() {
    if (beat || !tabs.size) return;
    beat = setTimer(function tick() { beat = null; if (tabs.size) { send(); beat = setTimer(tick, HEARTBEAT_MS); } }, HEARTBEAT_MS);
  }

  return {
    setMission(id) { mission = id; if (tabs.size) { changed(false); ensureBeat(); } },
    lend(tabId, info) { tabs.set(tabId, { url: info.url ?? '', title: info.title ?? '' }); changed(false); ensureBeat(); },
    update(tabId, info) {
      const t = tabs.get(tabId);
      if (t) { t.url = info.url ?? t.url; t.title = info.title ?? t.title; }
    },
    revoke(tabId) {
      if (!tabs.delete(tabId)) return;
      if (!tabs.size && beat) { clearTimer(beat); beat = null; }
      return changed(true);
    },
    /** The conversation is left or closed: everything ends, and the daemon is told. */
    async endAll() {
      if (!tabs.size) return;
      tabs.clear();
      onChange([]);
      await send();
      if (beat) { clearTimer(beat); beat = null; }
    },
    has: (tabId) => tabs.has(tabId),
    ids: () => [...tabs.keys()],
    info: (tabId) => tabs.get(tabId) ?? null,
  };
}
