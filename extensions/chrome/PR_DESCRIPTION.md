Refs #202

## Summary

Adds Timon for Chrome: a Manifest V3 side-panel extension (`extensions/chrome/`) and an optional bundled daemon module (`chrome-extension`) it talks to.

- Pairing: the web app (Settings, Chrome extension) authorizes an extension ID in one click, with a one-time code as a fallback. Each extension gets its own revocable token, never the daemon token.
- Side panel: projects, agents, conversations, `@agent` composer, live replies.
- Attach a page: URL, title and selection or visible text (50 KB cap), on click only, with a preview chip; framed as untrusted data by the daemon.
- Lend a tab: an agent works in one lent tab (read, screenshot, navigate, click, type, keys, scroll, wait, close) through two MCP tools, with per-site approval and a stop button.
- Docs: `public-docs/docs/usage/chrome-extension.md`, `extensions/chrome/{README,API,PERMISSIONS,PRIVACY}.md`; four changelog fragments.

## Screenshots to add

- Settings, Chrome extension pane (authorize and paired list)
- Side panel with a conversation and an attached-page chip
- Approval card for a new site, and the tab group / halo on a lent tab

## Security

- Token `tcx_…`: hashed at rest, bound to one extension ID and account, 401 once revoked, valid only on `/api/chrome-extension/*`; `Origin` must match the paired ID.
- CORS answers only for IDs holding a live token; pairing codes last 5 minutes, single use, at most 5 pending.
- Page text is capped and wrapped as untrusted data; password, payment and form values are never read.
- Lent tabs: commands only during a turn typed in the panel; approvals asked per site (always for passwords, payment, frames, OAuth consent, downloads); silence is a refusal after 100 s.
- Every route declares its authentication; tests prove anonymous requests are refused.

## Permissions

`sidePanel`, `storage`, `activeTab`, `scripting`, `offscreen`, `debugger`, `tabs`, `tabGroups`, `notifications`, `downloads`; host access is the loopback daemon only, other origins are optional and asked on a click. No content script. Each one is justified in `extensions/chrome/PERMISSIONS.md` and guarded by `manifest.test.mjs`.

## Not verified

The DOM-side scripts and `chrome.debugger` calls are covered by fakes only; the repository has no Playwright, so `extensions/chrome/e2e/load-extension.mjs` is a dependency-free smoke check (skipped without `CHROMIUM_BIN`). To check by hand in a real Chrome before merge.

## Checklist

- [ ] CLA signed (already signed, PR #110)
- [ ] Checks green: orchestrator and app tests, `tsc --noEmit`, `check-portability`
- [ ] Changelog fragments in `changes/`, docs in `public-docs/`
- [ ] No version bump, no new npm dependency
- [ ] Screenshots added
