# Timon for Chrome (side panel)

Manifest V3 extension for Chromium browsers (Chrome 116+). It is a client of the
daemon's `/api/chrome-extension/*` routes on loopback. No build step, no npm
dependency: load this folder with "Load unpacked" in `chrome://extensions`.

Location is provisional, pending the maintainers' answer on issue #202.

- `src/api.js`: the only module that calls the daemon.
- `src/background.js`: opens the panel on icon click, receives the pairing token
  from the Timon web app (`onMessageExternal`, loopback origins only).
- `src/offscreen.*`: keeps a link to the daemon while the panel is closed.
- `src/sidepanel.*`: projects, agents, conversations, thread, `@agent` composer.

Pairing: the web app sends `{ type: "timon-pair", token }`; fallback is the daemon
address plus a one-time code typed in the panel. The token lives in
`chrome.storage.local`; "Sign out" removes it.

Security: any page on a loopback origin can reach `onMessageExternal`. A page may
only pair when no connection exists, or refresh the token of the daemon origin
already paired; it can never repoint an existing pairing elsewhere (disconnect
first). The offscreen document has no `chrome.storage`: it asks the service
worker for the connection (`get-connection`).

Not yet: attaching the current page, lending a tab, loading past messages of a
conversation (the contract has no route for it yet).

Tests: `node --test extensions/chrome/test/*.test.mjs`.
