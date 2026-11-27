// Runs while the side panel is closed. Today it only watches the daemon's
// reachability; the tab-lending and notification channel plugs in here later.
import { loadConnection } from './config.js';
import { ping } from './api.js';

const INTERVAL_MS = 30_000;

async function tick() {
  const conn = await loadConnection();
  const status = conn ? await ping(conn) : 'unpaired';
  chrome.runtime.sendMessage({ type: 'daemon-status', status }).catch(() => {});
}

tick();
setInterval(tick, INTERVAL_MS);
