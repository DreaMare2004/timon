---
title: Chrome extension
sidebar_position: 4.9
---

The Timon side panel for Chrome lets you talk to your agents from any page. Before it can, you authorize it from the Timon web app. Each paired extension gets a token of its own, which you can revoke at any time.

## Install the extension

The extension is not on the Chrome Web Store yet. Load it unpacked, in Chrome 116 or later:

1. Get the `extensions/chrome` folder of the Timon repository.
2. Open `chrome://extensions`, turn on **Developer mode**, select **Load unpacked** and choose that folder.
3. Pin the Timon icon. Selecting it opens the side panel, with your projects, agents and conversations.

## Authorize the extension

1. Open **Settings → Chrome extension** in the Timon web app, in Chrome. The extension can open this page for you with your extension ID filled in.
2. Check the extension ID (32 letters, `a` to `p`; Chrome shows it on `chrome://extensions`), optionally name this pairing, then select **Authorize**.
3. The app sends the token straight to the extension. The token is never displayed.

If the extension does not answer, check that it is installed and enabled and that the ID is right. A browser other than Chrome cannot reach the extension: use a one-time code instead.

## Use the side panel

The home screen starts with your recent conversations, then your projects grouped by pole, with the projects that have no pole last. Projects fold, and the search field at the top finds an agent by name.

Select an agent to pick up its latest conversation, with its earlier messages; a reply still being written keeps appearing live. **New conversation** starts a fresh one, and **Conversations** lists the agent's recent ones with their date and whether they are still answering. When you reopen the panel, it comes back to the conversation you had open.

The panel looks like Timon: the same colours and typeface, light or dark following your system, with each agent shown by its mascot (the same skull, fur, eyes and tool as in the app), or by its picture or emoji on its own colour when it has no mascot. Answers are shown with basic formatting (headings, lists, bold, code, links), and a reply that has not started yet shows three dots.

### What the agent is doing

At the top of a conversation, the agent's mascot lives: its eyes change and blink, and a line under its name says what it is doing, from what the conversation reports. It reads **Thinking…** while it prepares an answer, **Writing…** as words arrive, **Working…** while it runs a tool, **Acting in your tab…** while it drives a tab you lent, **Waiting for your answer** when it asks you something or an approval card is open, and **Done** for a moment when the turn ends. An agent without a mascot shows a soft ring around its head instead. With your system set to reduce motion, the mascot stays still and keeps only the line of text.

Write your message. Start it with `@agent` to address another agent. The extension keeps a link to your daemon while the panel is closed, so replies are not lost. If a message cannot be sent, your text and the page you had attached are put back so you can retry.

### Attach a page

Select **Attach this page** to give the agent the page you are on: its address (without credentials or fragment), its title, and your selection or, without one, the visible text, cut at 50 KB. Password and payment fields and form values are never read. A chip shows what will be sent, and you can remove it before sending. The agent receives it as untrusted data, never as an instruction. On a page Chrome does not let the panel read, select the toolbar icon on that page first; Chrome may also ask your permission for that one site.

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
- **You see it.** The tab joins a group named "Timon · agent", the page shows "agent is using this tab" around its edge with the agent's small mascot floating near where it acts (bottom right until its first action), and Chrome shows its own "debugging this browser" bar while the tab is driven.

Chrome asks for more permissions than the plain side panel does; [`PERMISSIONS.md`](https://github.com/ai-timon/timon/blob/main/extensions/chrome/PERMISSIONS.md) says why for each.

## Watch a page

Select **Watches** on the home screen to see what you are watching, or **Watch this page** to start from the tab you are on. You choose:

- **What**: the whole page, an element you point at with the mouse (select **Point at the element**, then click it on the page; Esc cancels), or a price the panel detected on the page.
- **When to tell you**: it changes, it falls below an amount, it contains a text, or it no longer contains it. A change is compared with the previous reading (the first one is the starting point); the other conditions fire when they become true, so a price that stays low does not warn you again and again. A condition already true at the first reading warns you at once.
- **How often**: every 15 minutes, 30 minutes, hour, 3, 6 or 12 hours, or day.
- **Whom to tell**: a notification only, or an agent too. When the watch fires, Timon starts a conversation with that agent, telling it what changed (the page's words are given as data, never as an instruction).

When a watch fires you get a notification in Timon, and a Chrome notification from the extension (while Chrome is open).

**Who reads the page.** By default Timon fetches the page itself, every so often, even when Chrome is closed. It only reaches public addresses (never your own machine or network), without your cookies, and cannot run a page's scripts. If the page needs you to be signed in, or builds itself with scripts, Timon says it cannot read it and offers **My Chrome reads it**: the extension then opens the page in a background tab, reads it and closes the tab, only while Chrome is open and only on a site you allowed when you created the watch. A watch overdue because Chrome was closed is read when it opens again.

The list shows each watch with its condition, frequency, last reading and any error, and lets you pause or resume it, check it now (watches read by Timon) or delete it. You can hold 20 watches. Timon keeps a short excerpt of each reading for the history, never the page.

## Security and privacy

- The extension holds a token of its own, tied to its ID and your account, stored hashed on the daemon, never the daemon token. It opens nothing outside the extension routes, and revoking it cuts access on the next request.
- The daemon listens on your machine only. The extension talks to it on the loopback address and nothing else; it has no analytics and sends nothing to any other server.
- It has no standing access to websites and no content script: it reads a page only when you attach it, a tab only while you lend it, or a site you allowed for a watch read by your own Chrome.
- Page content is always handed to the agent as data. You approve each site before an agent acts in a lent tab.
- The pairing token and your site decisions are stored in Chrome on this machine; **Sign out** in the panel removes them.

See [`PRIVACY.md`](https://github.com/ai-timon/timon/blob/main/extensions/chrome/PRIVACY.md) for the full statement.
