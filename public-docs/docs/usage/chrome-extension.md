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
