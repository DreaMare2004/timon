// Runs while the side panel is closed. It watches the daemon's reachability and, every tick, wakes the
// background worker for the page watches (alerts to show, pages to read in this Chrome).
import { ping } from './api.js';

const INTERVAL_MS = 30_000;

async function tick() {
  // Offscreen documents only expose chrome.runtime: the service worker owns the storage.
  const reply = await chrome.runtime.sendMessage({ type: 'get-connection' }).catch(() => null);
  const conn = reply?.connection ?? null;
  const status = conn ? await ping(conn) : 'unpaired';
  chrome.runtime.sendMessage({ type: 'daemon-status', status }).catch(() => {});
  if (status === 'ok') chrome.runtime.sendMessage({ type: 'watch-tick' }).catch(() => {});
}

tick();
setInterval(tick, INTERVAL_MS);
