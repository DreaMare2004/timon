// Runs while the side panel is closed. It watches the daemon's reachability, wakes the background worker every tick
// for the page watches, and keeps the control stream open: each time something concerning the person changes it
// reads the cards waiting for them and tells the service worker (which owns the badge and the notifications: an
// offscreen document only has chrome.runtime).
import { haloMascotData } from './mascot/draw.js';
import { ping, getPending, streamControl, streamAutonomous } from './api.js';

const INTERVAL_MS = 30_000;
const RETRY_MS = 5_000;

async function connection() {
  // Offscreen documents only expose chrome.runtime: the service worker owns the storage.
  const reply = await chrome.runtime.sendMessage({ type: 'get-connection' }).catch(() => null);
  return reply?.connection ?? null;
}

async function tick() {
  const conn = await connection();
  const status = conn ? await ping(conn) : 'unpaired';
  chrome.runtime.sendMessage({ type: 'daemon-status', status }).catch(() => {});
  if (status === 'ok') chrome.runtime.sendMessage({ type: 'watch-tick' }).catch(() => {});
  // A missed hint costs at most one interval: the cards are read again here too.
  if (status === 'ok') await readPending(conn);
}

async function readPending(conn) {
  try {
    const cards = await getPending(conn);
    await chrome.runtime.sendMessage({ type: 'pending-cards', cards }).catch(() => {});
  } catch { /* the next hint or tick tries again */ }
}

// One refetch for a burst of hints.
let scheduled = null;
const refresh = () => {
  if (scheduled) return;
  scheduled = setTimeout(async () => {
    scheduled = null;
    const conn = await connection();
    if (conn) await readPending(conn);
  }, 200);
};

async function follow() {
  for (;;) {
    const conn = await connection();
    if (conn) {
      try {
        await streamControl(conn, { onChanged: refresh });
      } catch { /* unreachable or revoked: tick reports it, the loop retries */ }
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
}

tick();
setInterval(tick, INTERVAL_MS);
follow();

// The commands of the agents that work in this Chrome on their own (settings: off by default). The stream is kept open even
// while the mode is off: the daemon then answers "switched off" rather than "not connected", and nothing runs without the setting.
async function followAgents() {
  for (;;) {
    const conn = await connection();
    if (conn) {
      try {
        await streamAutonomous(conn, { onCommand: (command) => chrome.runtime.sendMessage({ type: 'agents-command', command }).catch(() => {}) });
      } catch { /* unreachable or revoked: tick reports it, the loop retries */ }
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
}
followAgents();

// The service worker has no DOM: it asks this document to draw the small mascot of an autonomous agent's halo.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'halo-mascot') return false;
  try { sendResponse({ mascot: haloMascotData(message.look) }); } catch { sendResponse({ mascot: null }); }
  return false;
});
