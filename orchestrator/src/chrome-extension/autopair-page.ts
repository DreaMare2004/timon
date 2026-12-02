/**
 * The two static pages the daemon serves for the automatic pairing, on its own loopback address:
 *  - `autopair`: opened by the daemon in a profile it starts (the code is in the URL fragment, which no server ever
 *    sees). Its script hands the code to the Timon extension of this browser, which the page can reach because the
 *    manifest's `externally_connectable` admits loopback pages. When no extension answers, it says so to the daemon
 *    (so an agent is told at once) and shows how to install it;
 *  - `install`: the same instructions, opened when the person asks for them.
 *
 * No session, no cookie, no secret in the markup: the code lives in the fragment and in the script's memory, and the
 * fragment is erased from the address bar as soon as it is read. The script is a separate file so the page's CSP can
 * forbid inline scripts.
 */
import { knownExtensionIds } from './extension-id.js';

type Words = Record<string, string>;
// English only: the daemon's messages are English (the interface text lives in the app's locales).
const WORDS: Record<'en', Words> = {
  en: {
    title: 'Timon: connect Chrome',
    pairing: 'Connecting this Chrome profile to Timon…',
    done: 'This Chrome profile is connected to Timon. You can close this tab.',
    failed: 'The Timon extension refused to connect this profile. Open its panel and pair it with a code from Timon › Settings › Chrome extension.',
    installTitle: 'Install the Timon extension in this profile',
    installBody: 'The Timon extension is not installed in this Chrome profile. Timon is waiting: as soon as you add it here, it connects by itself, and you can close this tab.',
    provisional: 'Provisional, for contributors: Timon is not on the Chrome Web Store yet. Open chrome://extensions in this window, switch on Developer mode, choose "Load unpacked" and pick the extensions/chrome folder of the Timon source. Once the extension is published, "Add to this profile" in Timon opens its store page instead.',
    unsupported: 'This page works in Chrome and the browsers built on it.',
  },
};

const STYLE = 'body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem;color:#222;background:#faf8f5}h1{font-size:1.25rem}@media (prefers-color-scheme:dark){body{color:#ece8e2;background:#1c1b19}}';

/** `autopair`: the markup. The ids the page may message are public constants, not a secret. */
export function autopairHtml(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>Timon</title><style>${STYLE}</style></head><body data-ids="${knownExtensionIds().join(',')}"><h1 id="t">Timon</h1><p id="m"></p><p id="p"></p><script src="/api/chrome-extension/pages/autopair.js"></script></body></html>`;
}

export function installHtml(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Timon</title><style>${STYLE}</style></head><body data-ids="" data-mode="install"><h1 id="t">Timon</h1><p id="m"></p><p id="p"></p><script src="/api/chrome-extension/pages/autopair.js"></script></body></html>`;
}

/** The page's script. Strings are embedded as JSON, never interpolated into code. */
export function autopairScript(): string {
  return `(() => {
  const WORDS = ${JSON.stringify(WORDS)};
  const w = WORDS.en;
  const title = document.getElementById('t');
  const msg = document.getElementById('m');
  const note = document.getElementById('p');
  const show = (head, body, extra) => { title.textContent = head; msg.textContent = body; document.title = head; if (note) note.textContent = extra || ''; };
  const ids = (document.body.dataset.ids || '').split(',').filter(Boolean);
  const hash = new URLSearchParams(location.hash.slice(1));
  const code = hash.get('c');
  // The code is for this page's script alone: out of the address bar and the history at once.
  if (location.hash) history.replaceState(null, '', location.pathname);
  if (document.body.dataset.mode === 'install' || !code) { show(w.installTitle, w.installBody, w.provisional); return; }
  show(w.title, w.pairing);
  const tryId = (id) => new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(id, { type: 'timon-autopair', code, base_url: location.origin }, (answer) => {
        void chrome.runtime.lastError;
        resolve(answer && answer.ok === true ? 'ok' : answer ? 'refused' : 'absent');
      });
    } catch { resolve('absent'); }
  });
  (async () => {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) { await absent(); return; }
    let refused = false;
    for (const id of ids) {
      const outcome = await tryId(id);
      if (outcome === 'ok') { show(w.title, w.done); return; }
      if (outcome === 'refused') refused = true;
    }
    if (refused) { show(w.title, w.failed); return; }
    await absent();
  })();
  async function absent() {
    show(w.installTitle, w.installBody, w.provisional);
    // Tells the daemon at once that nothing here can answer, so the agent that waits is not left waiting.
    try { await fetch('/api/chrome-extension/autopair/absent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }); } catch { /* the daemon times out by itself */ }
  }
})();
`;
}
