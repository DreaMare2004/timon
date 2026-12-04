---
title: Google accounts (Gmail, Calendar, Drive)
sidebar_position: 13.9
---

Your plugin can read and, within its scopes, write the mail, calendar and files of the Google accounts connected to Timon, through `ctx.google`. Every call goes through Google's own remote MCP servers (`gmailmcp`, `calendarmcp`, `drivemcp`). Timon adds the account's token itself: your plugin never holds a token, and no member hands one out. Requires `apiVersion: 22`.

```json
"timon": {
  "id": "acme-mail",
  "apiVersion": 22,
  "permissions": ["google:use", "events:subscribe"],
  "google": {
    "scopes": ["gmail.readonly", "gmail.compose", "gmail.modify"],
    "why": "Reads your inbox and prepares the replies you approve."
  }
}
```

| Field | Meaning |
| --- | --- |
| `google:use` | The permission. **Sensitive**: named apart when a user installs the plugin |
| `google.scopes` | The scopes the plugin may ask for, in Google's short form: `gmail.readonly`, `gmail.compose`, `gmail.modify`, `calendar.calendarlist.readonly`, `calendar.events.freebusy`, `calendar.events.readonly`, `calendar.events`, `drive.readonly`, `drive.file`. Required with `google:use` |
| `google.why` | One line, shown on the install sheet |

`mail.google.com/`, `gmail.settings.basic` and `drive` cannot be declared: Timon never asks Google for them.

## Who sees which account

A plugin sees **no** account until the person grants one to it. The grant is given on Timon's own page:

1. Your plugin calls `ctx.google.requestScopes({ email, scopes })`. It gets back `url`, the address of a page in Timon (`/connectors/google?consent=…`). Open it in Timon, or link to it from a notification.
2. The page names your plugin, the account and the scopes. The person clicks **Allow**.
3. If Google already granted those scopes to Timon on that account, the grant is given right away. Otherwise Google's consent screen opens. It names Timon, which is why Timon's own page comes first.
4. Your plugin receives `google.account.changed` (`connected` or `scopes_changed`), and from then on `ctx.google.accounts()` lists the account.

A plugin may ask for all its scopes at once. Without a click, nothing is granted. Google only sends the browser back to the machine that runs Timon (`127.0.0.1`), so the consent happens in a browser on that machine. The person withdraws a grant from Timon's Google connector page, and your plugin then receives `removed` for that account.

In a request, a plugin only reaches the accounts the calling person connected. Outside a request (a job, an event handler), it reaches every account granted to it.

## Reading the accounts

```js
const accounts = await ctx.google.accounts()
// [{ id, email, state: 'connected' | 'reconnect_required',
//    grantedScopes: [...],  // what Google granted Timon on this account
//    scopes: [...],         // what THIS plugin may use: declared ∩ granted to it ∩ granted by Google
//    services: ['gmail'] }] // the services it can call now

const account = await ctx.google.account('rom@example.com')  // case-insensitive, or undefined
if (!account || !account.scopes.includes('gmail.modify')) {
  const { url } = await ctx.google.requestScopes({ email: 'rom@example.com' })
  // url === null: already granted. Otherwise show it to the person.
}
```

`id` is opaque and stable. Your plugin can match an account it already knows by its address, for example one added with "Sign in with Google".

## Calling a tool

```js
const result = await ctx.google.callTool({
  account: account.id,
  server: 'gmail',              // 'gmail' | 'calendar' | 'drive'
  tool: 'search_threads',       // a tool of Google's MCP server
  args: { query: 'is:unread' },
  missionId,                    // optional: the agent's mission this call serves
})
// { content, structuredContent?, isError, source: 'google', account, expires_at }
```

- **The result** is what Google's MCP server answered (`CallToolResult`). A failure of the tool itself comes back with `isError: true`. It is not thrown.
- **Google content**: every result carries `source: 'google'`, `account` and `expires_at` (milliseconds since the epoch, 30 days at most). Drop what you derive from it by `expires_at`, on `google.retention.due`, and at once on `removed`. Google's terms for AI tools require it.
- **Scopes per tool**: a tool needs every scope of its level for its service. For Gmail, reading needs `gmail.readonly`, drafting adds `gmail.compose`, labelling and archiving add `gmail.modify`. Calendar's writes need `calendar.events` on top of its read scopes. Drive's writes need `drive.file` on top of `drive.readonly`. A tool Timon does not know needs the service's highest level.
- **Never served**: `create_filter` and Drive's comment tools. No scope Timon asks for allows them.

### The endpoint: `v1self` or `v1`

`endpoint` defaults to `v1self`, which serves no tool that needs the person's confirmation. `v1` also serves the sensitive tools (`send_message`, `reply`, `forward`, `delete_event`, `share_file`…). Google asks the person to confirm each of these during the call.

`v1` needs someone who can confirm: a request made by a signed-in person, or a `missionId` whose mission has a person in front of it. A job or an unattended mission gets `elicitation_unavailable`. So does a Timon that cannot carry confirmations yet. Use `v1self` and let the person send the draft.

```js
const result = await ctx.google.callTool({
  account: account.id, server: 'gmail', endpoint: 'v1', tool: 'send_message', args,
  onElicitation: (request) => {
    // Show it to the person, for example through realtime to your browser half:
    // request.id, request.message, request.requestedSchema, request.expiresAt
    ctx.realtime.publish('confirm', request)
  },
})

// In one of your routes, called by your browser half when the person clicks:
router.post('/confirm/:id', async (req, res) => {
  res.json({ ok: await ctx.google.answerElicitation(req.params.id, req.body) })  // { action, content? }
})
```

- What `onElicitation` returns is ignored. Its only job is to show the request.
- An `accept` only counts in a request **a signed-in person made**, for their own account, naming that request's `id`. From a job, an agent's token or the daemon token, it is ignored. `decline` and `cancel` are always taken.
- With no `onElicitation`, or nobody in front, the confirmation is declined at once. A request nobody answers is cancelled after the confirmation delay (15 minutes by default).

## Errors

`ctx.google` throws an error carrying `code` and `details`:

| `code` | When |
| --- | --- |
| `not_connected` | Unknown account, disconnected, or never granted to this plugin |
| `reconnect_required` | Google no longer accepts Timon's access: the person reconnects the account |
| `scope_missing` | A scope the tool needs is declared but not granted. `details.missing`, and `details.consentUrl`, the page that grants it |
| `forbidden` | The scope is not in your manifest |
| `tool_not_allowed` | A tool Timon never serves, or a `v1`-only tool called on `v1self` |
| `elicitation_unavailable` | `v1` with nobody to confirm |
| `invalid` | A malformed argument, an unknown mission, or a call Google refused as malformed |
| `upstream` | Google failed or could not be reached (`details.status`). Google's own text is never passed on |
| `unavailable` | No Google client in this build, the vault off, or the Google connector module off |

## Events

With `events:subscribe`, a plugin receives these events for the accounts granted to it:

```js
ctx.events.on('google.account.changed', ({ account, change }) => {
  // change: 'connected' | 'scopes_changed' | 'reconnect_required' | 'removed'
  if (change === 'removed') dropEverythingFrom(account)
})
ctx.events.on('google.retention.due', ({ account, cutoff }) => dropOlderThan(account, cutoff))
```

`removed` comes when the account is disconnected, or when the person withdraws it from your plugin. Delete what your plugin derived from it at once.

A template sits in [`examples/plugin-google-mail`](https://github.com/ai-timon/timon/tree/main/examples/plugin-google-mail).
