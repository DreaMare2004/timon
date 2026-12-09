---
title: Connect Timon to other AI tools
sidebar_position: 2.65
draft: true
---

Claude, ChatGPT, Cursor and other AI apps can use Timon's tools: start a mission, read and update the Kanban, message your agents, search their memory. You give the app **one address**, sign in to Timon once and allow it. There is no token to copy and no configuration file to edit.

## Find the address

Open **Capabilities → Connectors**. The **Timon in your other tools** section, at the top, shows the address to paste. The copy icon at the right of the field copies it; it ends in `/mcp`.

Which address it shows depends on how this Timon can be reached:

- **Your internet address for Claude and ChatGPT** (`https://<machine>.<tailnet>.ts.net:10000/mcp`) once an administrator opened it (see below). Any app can reach it, wherever it runs.
- **Your Tailscale address** (`https://<machine>.<tailnet>.ts.net/mcp`) once the web interface is published on your tailnet. Only devices on your tailnet can open it: Cursor, Hermes or an agent on one of your machines.
- **Your public address**, if you configured one behind your own HTTPS reverse proxy or tunnel (see [Remote access](../installation/remote-access.md)).
- **The local address** (`http://127.0.0.1:<port>/mcp`) otherwise: only an app that runs on the same computer as Timon can use it. An administrator can press **Make reachable** to publish the web interface on the tailnet, with the same steps as in **Settings → Access & network**.

## Make Timon reachable by Claude and ChatGPT

Claude and ChatGPT connect from their vendor's servers, even from their desktop and mobile apps. Those servers are not on your tailnet, so a tailnet address never reaches them: the app reports that it cannot reach the server.

On the tailnet, an administrator sees **Make reachable by Claude and ChatGPT** under the address. Timon then opens an internet address with [Tailscale Funnel](https://tailscale.com/kb/1223/funnel), and the section shows it in place of the tailnet one. Paste this new address in Claude or ChatGPT.

What goes on the internet, and what does not:

- Only the MCP endpoint and the routes an app needs to sign in. The web interface, the API and the page where you allow an app stay on your tailnet: you approve an app from a device of your tailnet.
- The address goes on its own port (10000 when it is free), never on the port of the web interface.
- Finding the address is not enough to use it: an app needs your approval, given while signed in, and each call carries the access you granted. You can revoke it at any time.

If Funnel is not turned on for your tailnet, Timon says so and links to the Tailscale console page that turns it on; press the button again afterwards. **Close public access**, next to the guide link, takes the address off the internet; the tailnet address keeps working.

## Add it to your app

The three steps next to the address sum it up. In each app:

- **Claude**: Settings → Connectors → **Add custom connector**. Paste the address.
- **ChatGPT**: Settings → Apps & Connectors → **Create** (developer mode). Paste the address and choose OAuth.
- **Other apps** (Cursor, Hermes…): add a remote MCP server, Streamable HTTP transport, with this address.

The app then opens a Timon page in your browser. Sign in if you are not signed in yet: the page names the app, the account it will act as and the site it returns to. Press **Allow**, and you are back in the app, connected.

## What the app can do

The app acts **as your account**, with your permissions and nothing more. Even an administrator's account does not give an app administrator rights. It gets the tools a person can use from outside: missions, Kanban, agents, projects, memory, skills. The tools that only make sense inside a running mission (posting cards in a chat, proposing a layout, asking for a secret) are not offered.

An app keeps its access for up to 30 days without use. Every hour it renews its access in the background; if you suspend the account, the next call is refused.

## See and revoke the apps you allowed

The **Connected apps** chips, at the bottom of the section, show each app you allowed, and when you approved it or last used it. Press the cross on its chip and confirm **Revoke access**: the app loses access at once. To use it again, add Timon to the app again.

Each person sees and revokes only their own apps.

## Troubleshooting

- **Claude or ChatGPT says it cannot reach the server.** The address is a tailnet one: make Timon reachable by Claude and ChatGPT (see above), then paste the new address.
- **Another app says it cannot connect.** Check that the device running the app is on your tailnet and can open Timon's interface in a browser.
- **"This app is not registered with this Timon".** The app's registration was cleared (an app nobody allowed is forgotten after a day). Remove Timon from the app and add it again.
- **"This app asked to come back to an address it did not register".** The request did not come from the app you added. Close the page.
