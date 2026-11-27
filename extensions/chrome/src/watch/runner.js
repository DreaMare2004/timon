// What the extension does for the watches while Chrome is open (the background worker runs it on every tick of the offscreen
// document): shows the alerts the daemon raised as Chrome notifications, and reads the watches the daemon cannot read itself.
import { checkInBrowser } from './browser-check.js';

/** An alert older than this is not worth a notification any more (Chrome was closed for a while). */
export const ALERT_MAX_AGE_MS = 24 * 3600_000;
/** Browser-read checks per tick: each opens a tab. */
const CHECKS_PER_TICK = 2;

/** The text of the Chrome notification for a fired watch: [title, message], in the person's language. */
export function notificationText(watch, translate) {
  const reading = watch.last_excerpt ?? '';
  const message = translate(`watchNotif_${watch.condition}`, reading, watch.value ?? '');
  return [translate('watchNotifTitle', watch.name), message];
}

let running = false;

/** One pass. `api` is the daemon client (src/api.js), `browser` the `chrome` object. Never throws. */
export async function runWatchTick({ conn, api, browser = chrome, translate, now = Date.now(), check = checkInBrowser }) {
  if (running) return;
  running = true;
  try {
    const watches = await api.listWatches(conn);
    for (const w of watches) {
      if (!w.alert?.pending) continue;
      if (typeof w.alert.at === 'number' && now - w.alert.at < ALERT_MAX_AGE_MS) {
        const [title, message] = notificationText(w, translate);
        await browser.notifications.create(`timon-watch-${w.id}-${w.alert.seq}`, {
          type: 'basic', iconUrl: browser.runtime.getURL('icons/icon128.png'), title, message, priority: 1,
        });
      }
      await api.ackWatch(conn, w.id, w.alert.seq);
    }
    let checks = 0;
    for (const w of watches) {
      if (checks >= CHECKS_PER_TICK) break;
      if (w.mode !== 'browser' || !w.due || w.paused) continue;
      checks++;
      const result = await check(w, browser);
      await api.postWatchReading(conn, w.id, result.error ? { error: result.error } : { text: result.text });
    }
  } catch {
    // The daemon is away or the token is gone: the next tick tries again.
  } finally {
    running = false;
  }
}
