---
title: Connect Timon to other AI tools
sidebar_position: 2.65
---

Claude, ChatGPT, Cursor and other AI apps can use Timon's tools: start a mission, read and update the Kanban, message your agents, search their memory. You give the app **one address**, sign in to Timon once and allow it. There is no token to copy and no configuration file to edit.

## Turn it on

The access is off until you turn it on, and an update never turns it on for you. While it is off, no outside app can connect, and the address answers `404`.

Open **Marketplace**, then the **MCP connectors** type under the tabs. At the top of **Discover**, the **Timon in your other tools** card has a **Turn on** button, for the administrator. Turned on, Timon answers outside apps on the addresses it already has; no new address is opened.

![The Timon in your other tools card while the access is off, with its Turn on button](/img/ai-tools/card-off.webp)

The **…** menu at the top right of the card holds the rest: **How to connect** (the three steps), a link to this guide, and **Turn off**, which stops every connected app at once.

## Find the address

The card shows the address to paste, with a copy icon at the end of the field. It ends in `/mcp`. Which one it shows depends on how this Timon can be reached:

- **Your Tailscale address** (`https://<machine>.<tailnet>.ts.net/mcp`) once the web interface is published on your tailnet. It serves apps on the devices of your tailnet, such as Cursor or an agent on another machine. Opened to the internet, the same address serves Claude and ChatGPT too.
- **Your public address**, if you configured one behind your own HTTPS reverse proxy or tunnel (see [Remote access](../installation/remote-access.md)).
- **The local address** (`http://127.0.0.1:<port>/mcp`) otherwise: only an app on the same computer as Timon can use it.

## Open it to Claude and ChatGPT

Claude and ChatGPT connect from their vendor's servers, even when you use their desktop or mobile app. Those servers are not on your tailnet, so they need the address to be open to the internet.

Press **Open to the internet** in the card. Timon says what becomes public, asks you to confirm, then switches on [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) for the address you already have. **The web interface keeps its address and its port**: nothing changes on your phone or your other computers.

![The card once the address is open to the internet, with the address to paste and the Close to the internet button](/img/ai-tools/card-open.webp)

What anyone on the internet can reach:

- the MCP address, which answers only to an app you approved;
- the steps an app takes to sign in: registering, exchanging and revoking its access, and the metadata that describes them.

Everything else answers `404` from the internet: the web interface and its files, the API, the terminal, and the page where you approve an app. You approve an app from a device of your tailnet.

Before opening, Timon checks that:

- the web interface is published on port 443 of your tailnet, the only port Claude's servers use (`tailscale serve --bg --https=443 http://127.0.0.1:<port>`, see [Remote access](../installation/remote-access.md));
- that port carries Timon and nothing else, since the whole port becomes reachable;
- Tailscale is version 1.72 or later, the first that tells Timon which requests come from the internet;
- the running Timon does refuse those requests.

If one of them fails, nothing is changed and the card says why. If Funnel is not allowed on your tailnet yet, the card links to the Tailscale page that allows it.

**Close to the internet** takes the address off the internet and leaves the rest of your Tailscale configuration as it was.

:::warning Do not close it with `tailscale funnel off`
`tailscale funnel --https=443 off` also deletes the address of the web interface. Use the button, or run the `tailscale serve` command above again: it keeps the interface on your tailnet and ends the public access.
:::

## Add it to your app

- **Claude**: Settings → Connectors → **Add custom connector**. Paste the address.
- **ChatGPT**: Settings → Apps & Connectors → **Create** (developer mode). Paste the address and choose OAuth.
- **Other apps** (Cursor, Hermes…): add a remote MCP server, Streamable HTTP transport, with this address.

The app then opens a Timon page in your browser. Sign in if you are not signed in yet: the page names the app, the account it will act as and the site it returns to. Press **Allow**, and you are back in the app, connected.

## What the app can do

The app acts **as your account**, with your permissions and nothing more. Even an administrator's account does not give an app administrator rights. It gets the tools a person can use from outside: missions, Kanban, agents, projects, memory, skills. The tools that only make sense inside a running mission (posting cards in a chat, proposing a layout, asking for a secret) are not offered.

An app keeps its access for up to 30 days without use. Every hour it renews its access in the background; if you suspend the account, the next call is refused.

## See and revoke the apps you allowed

**Connected apps**, at the bottom of the card, shows each app you allowed, and when you approved it or last used it. Press the cross next to an app to revoke its access: after you confirm, the app loses access at once. To use it again, add Timon to the app again.

Each person sees and revokes only their own apps.

## Troubleshooting

- **Claude or ChatGPT cannot reach the server.** The card must say **Open to the internet**. Right after you open it, Tailscale can take a few minutes to publish the name.
- **Another app cannot connect.** Check that the device running the app is on your tailnet and can open Timon's interface in a browser.
- **The approval page answers `404`.** The browser came from the internet. Open it on a device connected to your tailnet, with MagicDNS on.
- **"This app is not registered with this Timon".** The app's registration was cleared (an app nobody allowed is forgotten after a day). Remove Timon from the app and add it again.
- **"This app asked to come back to an address it did not register".** The request did not come from the app you added. Close the page.
