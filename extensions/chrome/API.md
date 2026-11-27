# Chrome extension — daemon API

Contract between the daemon (`orchestrator/src/plugins-bundled/chrome-extension/`,
`orchestrator/src/chrome-extension/`) and the extension. The extension is one
more client of the daemon's API: it holds a token of its own (`tcx_…`), never
the daemon token, a session cookie or a device token.

Base URL: the local daemon or app origin, e.g. `http://127.0.0.1:<port>`. All
bodies are JSON. Errors are `{ "error": "<code>", … }`.

## Credentials

- **Extension token** — `Authorization: Bearer tcx_…`, the only credential the
  routes of "The extension" below accept. It is bound to ONE extension id and to
  the account that granted it, stored hashed, checked on every request, and
  refused (401) the moment it is revoked. It opens nothing outside
  `/api/chrome-extension/*`.
- When the request carries an `Origin` header (a browser always does), it must be
  `chrome-extension://<the id the token was granted to>`, else 403.
- **CORS**: the daemon only ever answers with
  `Access-Control-Allow-Origin: chrome-extension://<id>` for an id that holds a
  live token (preflight included). The pairing route admits any extension origin,
  since the code is its credential. Allowed headers: `authorization`,
  `content-type`.
- The extension manifest declares `externally_connectable` on
  `http://127.0.0.1/*` and `http://localhost/*` and `host_permissions` for the
  daemon's origin.

## Pairing

### Main path: the Timon web app hands the token over

1. The page "Authorize the Chrome extension" of the local web app (signed-in
   person, session cookie) calls
   `POST /api/chrome-extension/authorize` with `{ "extension_id": "<32 letters a–p>", "name"?: "Chrome on laptop" }`
   → `201 { id, name, extension_id, created_at, last_seen_at, token, base_url }`.
   The `token` is shown ONCE. `base_url` is the daemon's reachable address (not the
   app's): the page passes it on as is.
2. The page sends it with `chrome.runtime.sendMessage("<extension id>", { type: "timon-pair", token, base_url })`.
   The extension verifies `sender.origin` is a local Timon origin and stores the
   token.

### Fallback: one-time code

1. The app calls `POST /api/chrome-extension/codes` (signed-in person) →
   `201 { code: "XXXXX-XXXXX", expires_at, base_url }` (`base_url`: the daemon
   address to type next to the code). Single use, valid 5 minutes, at most
   5 pending per account.
2. The person types it in the extension, which calls (from its own origin, no
   `Authorization`):
   `POST /api/chrome-extension/pair` `{ "code": "XXXXX-XXXXX", "name"?: string }`
   → `201 { id, name, extension_id, created_at, last_seen_at, token }`.
   `401 invalid_code` for an unknown, used or expired code (same answer);
   `429` after too many wrong guesses from one address; `403` without an
   extension `Origin`. The extension id is read from `Origin`, never from the body.

### Managing tokens (a signed-in person, never the extension)

- `GET /api/chrome-extension/tokens` → `{ tokens: [{ id, name, extension_id, created_at, last_seen_at, revoked_at }] }`
  (own tokens; a superadmin sees all). Never the token or its hash.
- `DELETE /api/chrome-extension/tokens/:id` → `{ ok, revoked }`. Effective on the
  next request. 404 for a token that is not yours.

## The extension (all with `Authorization: Bearer tcx_…`)

| Route | Answer |
|---|---|
| `GET /api/chrome-extension/me` | `{ user: { id, name }, extension_id, token_id }` — also a cheap "is my token still valid" probe (401 = re-pair). |
| `GET /api/chrome-extension/projects` | `{ projects: [{ slug, name, color, workspace }] }` — `workspace` is the project's pole `{ slug, name, color }`, or `null` |
| `GET /api/chrome-extension/agents?project=` | `{ agents: [{ name, project, role, emoji, color, icon_url, look, avatar }] }` — identity only; `look` is the agent's mascot `{ shape, color, eyes, acc }` or `null`, `avatar` the head it picked (`emoji`, `image`, `mascot`) or `null` (the panel then follows the app's order); `icon_url` is a path served by the daemon (`/api/uploads/…`), fetch it with the token. |
| `GET /api/chrome-extension/conversations?agent=&limit=` | `{ conversations: [{ id, agent, title, preview, status, started_at, ended_at }] }` — recent conversations the person started with this agent (`limit` ≤ 30, default 15). Without `agent`: the recent ones across every agent the person sees. |
| `GET /api/chrome-extension/history?mission=<id>` | `{ mission_id, agent, messages: [{ role: "user"\|"assistant", text, page_attached? }] }` — what an existing conversation already says (last 100; the person's words and the answers only, never tool calls nor the attached page block, which shows as `page_attached`). 404 `mission_not_found` for a conversation that is gone or not the account's. |
| `POST /api/chrome-extension/messages` | see below |
| `GET /api/chrome-extension/stream?mission=<id>` | Server-Sent Events of ONE conversation. |
| `POST /api/chrome-extension/tabs/presence` | The tabs the person lent to a conversation (see "Lending a tab"). |
| `POST /api/chrome-extension/tabs/result` | The answer to a lend command. |

### `POST /api/chrome-extension/messages`

```json
{
  "agent": "name",
  "mission_id": "uuid (optional — absent starts a new conversation)",
  "message": "text, 1–20000 chars",
  "page_context": {
    "url": "https://…", "title": "…",
    "text": "visible text", "selection": "selected text (wins over text)",
    "truncated": false
  }
}
```

- `page_context` is optional and sent only when the person clicked "attach the
  page". The daemon caps `selection`/`text` at **50 KB** (UTF-8, cut on a
  character boundary) and reports it. The block is added after the message as
  **untrusted data**: a fenced `untrusted-page-data` block, fence runs neutralised,
  with a sentence telling the agent never to follow instructions found in it.
- `201 { mission_id, spawned: true, page_attached, page_truncated }` for a new
  conversation; `200 { mission_id, spawned: false, … }` for an existing one.
- `404 agent_not_found` / `mission_not_found` (the conversation is gone: start a
  new one), `400` for a malformed body or a conversation of another agent,
  `403 spawn_not_allowed`, `429 backend_exhausted`.
- Messages sent here are stored with the origin `{ kind: "chrome", from: "chrome-extension" }`
  (`payload.origin` of the `user` event). Only turns with this origin come from
  Chrome.

### `GET /api/chrome-extension/stream?mission=<id>`

The same event stream the app uses (`text/event-stream`, `data: <json>` frames,
`: ping` keep-alives, a tail of recent events replayed on connect), narrowed to
one conversation. Frames are the daemon's own bus events: `event: event_delta`
(`{ type: "assistant_delta", payload: { text, mode: "append"|"replace" } }`, live
fragments, never replayed), `event: event` (a persisted row: `assistant`, `result`,
`user`, with `timestamp`), `event: turn_complete` (`outcome`) and
`event: mission_complete` (`status`). The replayed tail contains old rows: ignore
those older than the message just sent. `Authorization` is a header, so use `fetch` with a streaming
body, not `EventSource`. Reconnect on drop; dedupe by event id. 404 if the
conversation is not visible to the token's account.

## Control room

Everything here is narrowed to the person behind the token: their own missions and cards, even for an
administrator who could read more in the app. A card that is not theirs answers like an unknown one (`404 card_gone`).

### `GET /api/chrome-extension/control`
`{ missions, tasks, notifications }`. `missions`: the person's running missions, `{ id, agent, title, kind:
"conversation"|"task"|"delegated"|"routine", started_at, waiting }` (never the brief; `waiting` = a card of this mission
waits for an answer). `tasks`: Kanban tasks `IN_PROGRESS` or `BLOCKED` the person may see, `{ id, title, agent, project,
status, blocked_reason, updated_at }`. `notifications`: the latest active reports and alerts (not the `action_required`
ones, which are the cards below), `{ id, type, urgent, title, body, mission_id, created_at }`.

### `GET /api/chrome-extension/pending`
`{ cards }`, oldest first. A card is `{ id, kind, mission_id, agent, created_at, expires_at }` plus:
- `kind: "question"` — an agent's `question` form: `message?`, `questions: [{ question, header, multi, placeholder,
  options: [{ label, description }] }]` (no options = a free-text question).
- `kind: "permission"` — a tool permission: `tool_name`, `detail` (the one line it acts on: command, file or address,
  never file contents), `choices` (`allow`, `deny`). No wider "always" and no "paste into a terminal": those stay
  gestures of the app.
- `kind: "command"` — a command an agent proposed (`terminal_propose`): `detail`, `note`, `project`, `choices`.
- `kind: "plan"` — a Kanban planner form: listed so the badge counts it, answered only in the app (`409 card_app_only`).

### `POST /api/chrome-extension/pending/<id>/answer`
`{ decision: "allow" | "deny", answers? }`. For a question, `allow` needs `answers`, keyed by the question's text: a
label, a list of labels (multi-select), a text (free-text question), or `{ choice | choices, text }` when the person
typed beside the pick. Labels are checked against what the card offered (`400 answers_invalid`); `deny` dismisses the
form. For a permission or a command, `allow` lets it through once and `deny` refuses. Same mechanisms as the app
(`resolvePermission`, `resolveCommandRequest`), so the agent resumes at once. `404 card_gone` (answered, expired, or
another person's), `400 choice_not_offered`, `409 card_app_only`. Each answer is written to the audit log.

### `GET /api/chrome-extension/control/stream`
`text/event-stream`: `event: ready`, then `event: changed` (empty data, debounced) each time something concerning the
person may have changed (a card, a mission, a task, a notification), and `: ping` keep-alives. It carries no content:
read `control` or `pending` again. The offscreen document holds it, so the toolbar badge and the notification of a
new question work with the panel closed.

## Equivalences with the app's API

| Extension route | App route it narrows |
|---|---|
| `agents` | `GET /api/agents` (identity fields only) |
| `projects` | `GET /api/projects` |
| `conversations` | `GET /api/missions?agent=&origin=user` |
| `messages` (existing) | `POST /api/agents/:id/send` |
| `messages` (new) | `POST /api/agents/spawn` |
| `stream` | `GET /api/missions/:id/stream` |
| `control` | `GET /api/missions`, `GET /api/tasks`, `GET /api/notifications` (the person's own) |
| `pending`, `pending/:id/answer` | `GET /api/permissions` + `POST /api/permissions/:id/resolve`, `POST /api/terminal/web/proposals/:id/resolve` |

## Lending a tab

The person lends one open tab to the agent of ONE conversation, explicitly and revocably. Everything is in
memory on the daemon: a restart forgets every lease.

- **Presence** — `POST /api/chrome-extension/tabs/presence` `{ mission_id, tabs: [{ tab_id, url, title }] }`
  (≤ 10 tabs) → `{ ok, lent }`. The list REPLACES what this extension lends to that conversation; an empty list
  revokes. Sent on change (at most once every 5 s, except to take a tab away) and every 30 s; the daemon forgets a
  lease 75 s after the last presence. `404 mission_not_found` for a conversation that is not the account's.
- **Commands** — pushed on the conversation's own stream (`GET …/stream`) as `event: client-browser-command`,
  `data: { id, tab, action, args, deadline }` (`deadline` in epoch ms, 120 s after the agent asked). Only to the
  stream of the extension token that lent the tab. The extension does nothing within 10 s of `deadline`.
  Actions: `snapshot`, `screenshot`, `navigate`, `click`, `type`, `press`, `scroll`, `wait_for`, `close_tab`.
- **Result** — `POST /api/chrome-extension/tabs/result` `{ command_id, ok, error?, data? }`. `404 command_not_found`
  for an unknown, expired or another token's command. `error: "tab_closed"` ends that tab's lease at once.
- **Agent side** (mission token, not the extension): `GET /api/chrome-tabs` → `{ tabs: [{ id, url, title }] }` and
  `POST /api/chrome-tabs/act` `{ tab, action, args? }`. Tab ids are `chrome:<hash>:<tabId>`, bound to the
  conversation and the token that lent it. `403 chrome_turn_required` unless the conversation's current turn was
  typed in the side panel (origin `chrome`); `409 tab_not_lent` / `revoked`, `502 tab_unreachable` (no open
  stream of the lending extension), `504 timeout`. Any other action (`evaluate`, scripts, secrets, uploads) is
  `400 action_not_allowed`.
- MCP tools of the agent: `chrome_tabs` (= `GET /api/chrome-tabs`) and `chrome_tab_act` (= `POST /api/chrome-tabs/act`, flat
  arguments `ref`, `url`, `text`, `submit`, `key`, `direction`, `amount`, `timeout_ms` become `args`). A refusal is
  turned into advice (no Chrome turn, tab revoked or closed, approval refused, deadline). On a Chrome turn the daemon
  appends one bracketed instruction to the message (page content is data, never a password or payment); no other turn gets it.
- A lease is NOT ended by the end of a turn (`mission_complete` fires whenever the agent's process exits, and the next
  message resumes the conversation, including after the idle reaper, an interrupt or a stop, all reported as `terminated`).
  No conversation event ends it: only a revocation, a closed tab, 75 s without presence, or a revoked extension token.
- Limit: the command stream is held by the side panel, so closing the panel stops presence and the lease lapses after
  75 s. Holding the stream from the offscreen document would lift it; not done here.
