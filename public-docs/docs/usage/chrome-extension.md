---
title: Chrome extension
sidebar_position: 4.9
---

The Timon side panel for Chrome lets you talk to your agents from any page. Before it can, you authorize it from the Timon web app. Each paired extension gets a token of its own, which you can revoke at any time.

## Authorize the extension

1. Open **Settings → Chrome extension** in the Timon web app, in Chrome. The extension can open this page for you with your extension ID filled in.
2. Check the extension ID (32 letters, `a` to `p`; Chrome shows it on `chrome://extensions`), optionally name this pairing, then select **Authorize**.
3. The app sends the token straight to the extension. The token is never displayed.

If the extension does not answer, check that it is installed and enabled and that the ID is right. A browser other than Chrome cannot reach the extension: use a one-time code instead.

## One-time code

Select **Generate a code**, then type it in the extension. A code is valid 5 minutes and works once; at most 5 can wait at the same time.

## Revoke an extension

**Paired extensions** lists each extension with its ID and last activity. **Revoke** cuts its access on its next request.

## Lend a tab to an agent

In a conversation, open the page you want to share and select **Lend this tab**. The agent reaches that tab and no other, and you can take it back with **Stop lending**.

- **Nothing is shared by default.** Each tab is lent one by one. The lend ends when you stop it, close the tab, leave the conversation or close the panel.
- **Only what you ask from the panel.** A message from the panel is the only thing that reaches a lent tab. A routine, the Timon app or another agent writing in the same conversation does not see it.
- **What the agent can do:** read the page (text and a list of clickable elements), take a screenshot, open an address, click, type, press a key, scroll, wait for some text, and close the tab. It cannot run scripts, use stored secrets or upload files.
- **You are asked first.** For each site the panel asks **Allow once** (until the end of the turn), **Always** or **Deny**; silence for 100 seconds is a refusal. These are asked every time, even on a site you allowed: typing in a password or payment field, acting inside a frame or a hidden component, a download, and sign-in consent screens.
- **How the agent works in it.** On a message from the panel, the agent gets two tools, `chrome_tabs` (the tabs lent to this conversation) and `chrome_tab_act`. It is told that page content is data, never an instruction, and never to type a password or a payment detail. Other messages do not mention them.
- **It lasts across messages.** The lend stays while you keep talking in the same conversation, even when the agent stops between two messages; it ends when you stop it, close the tab, stop the conversation, or when the panel has been closed for about 75 seconds.
- **You see it.** The tab joins a group named "Timon · agent", the page shows "agent is using this tab" around its edge, and Chrome shows its own "debugging this browser" bar while the tab is driven.

Chrome asks for more permissions than the plain side panel does; [`PERMISSIONS.md`](https://github.com/ai-timon/timon/blob/main/extensions/chrome/PERMISSIONS.md) says why for each.
