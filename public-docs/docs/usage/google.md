---
title: Google for agents — Gmail, Calendar and Drive
sidebar_position: 2.65
---

**Google for agents** lets your agents work with the Gmail, Calendar and Drive of a Google account: search and read mail, write drafts, check your schedule, book an event, read a document or write a new one. You choose, per service, how far they may go.

Agents reach these services only through **Google's own MCP servers** (Gmail, Calendar and Drive each have one, run by Google). Timon adds the account's access itself on every call: no agent ever holds your Google password or a token, and nothing passes through a server of the Timon team.

The connector lives in **Capabilities → Connectors**, under **Google for agents**: the row says how many accounts are connected and opens the connector's page, where every setting lives. It is provided by the **Google for agents** plugin, on by default (**Settings → Plugins**). It needs the secrets vault, which keeps the account's access sealed: with the vault switched off, the page reads **Needs the secrets vault** and no account can be connected.

Who can use it: an account that holds the `mcp:manage` permission (administrators by default). An agent can neither connect an account nor give itself one, because the connector acts with your own Google account.

## Connect a Google account

1. Open **Capabilities → Connectors → Google for agents**, then press **Connect** on **Connect a Google account** (**Connect another account** once one is connected).
2. Google's consent screen opens in a new tab, or in your system browser in the desktop app. Timon asks for every service at its highest level: sign in, untick what agents should not have, and allow the rest. See [Choose what agents may do](#choose-what-agents-may-do).
3. Google sends you back to Timon, which says **Google account connected**. The account appears in the list, by its email address.

Google only sends the browser back to the computer that runs Timon (`127.0.0.1`). Connect the account from a browser **on that computer**. If you opened Timon from another device, Timon warns you: the sign-in would end on that device and fail.

You can connect several accounts, a personal one and a work one for example. Each has its own access and its own agents.

If **Google for agents** is missing from the Connectors tab, your copy of Timon carries no Google client of its own, which is the case when it runs from its source code or from a fork. Create a desktop-app OAuth client in your own Google Cloud project and give it to Timon with `google.agentClient` in `timon.config.json` (see the [configuration reference](../installation/config-reference.md)).

If the page reads **Google client misconfigured**, the client ID or secret you gave Timon does not have the shape of a Google one (a placeholder left in place, quotes, spaces). The page names the setting to fix, and the daemon log says it once at start, without its value. Timon does not open Google's consent until it is fixed.

## Choose what agents may do

Each service has its own level. A level includes the ones before it.

| Service | Level | What agents can do |
|---|---|---|
| Gmail | **Read** | Search and read mail, labels, drafts and filters |
| | **Draft** | Also write and change drafts |
| | **Organize** | Also label, archive, trash and mark as spam |
| Calendar | **Read** | Read events and calendars, find free time |
| | **Edit** | Also create, change and answer events |
| Drive | **Read** | Search, read and download files |
| | **Edit** | Also create files and change the files they created |

**Off** gives agents nothing from that service. A new account asks Google for every service at its highest level; the permissions you untick on Google's consent screen set each service's level, and a service you untick entirely stays **Off**.

What agents never get:

- **Sending mail, deleting an event, sharing a file.** Google asks a person to confirm these actions, and agents are only given the tools that need no confirmation: an agent prepares the draft, you send it from Gmail. The `google.confirmedActions` setting lets missions someone is watching use those tools, on an agent provider that relays MCP confirmations. An unattended mission (a Kanban task, a routine, a trigger) never gets them.
- **Creating mail filters, changing Gmail settings, commenting in Drive, changing Drive files agents did not create.** Timon does not ask Google for the permissions they need.
- **Permanent deletion.** Trash stays the furthest a Gmail or Drive tool goes.

### Change the access later

Open the account, then change a service's level under **Access**. Raising a level takes you through Google's consent screen again, for the whole set of permissions you now want. Lowering one applies at once.

When you raise a level and untick a permission on Google's consent screen, Timon keeps what Google granted and says so: the account reads **Connected, with less access than asked**, and the service shows, for example, **Read only, Draft was not granted**. Agents get the level Google allowed, never more.

## Give the account to agents

Connecting gives no agent access yet. Each service of an account is an MCP server of its own, named after it, such as **Gmail (you@example.com)**, **Google Calendar (you@example.com)** and **Google Drive (you@example.com)**. You can give an agent the Gmail of one account and the Drive of another.

Open the account, then in **Agents**, press **Choose** next to a service and switch on the agents that may use it. The agent receives the tools the next time it starts.

Only an agent's own MCP servers count: a Kanban task, a project role or an agent that starts another one never brings a Google account to an agent that was not given it. Agents on opencode and Hermes do not receive Google's servers, since they only load programs they start themselves.

When an agent uses one of these tools, the mission shows the call like any other, and what Google returned appears in a **Content from Gmail** (or Google Calendar, Google Drive) block, with the account and the date until which Timon keeps it.

## Reconnect

Google sometimes ends Timon's access: you changed your password, you removed Timon from your Google account's third-party apps, or the account reached Google's limit of active sign-ins. The account then shows **Reconnect required**, with the reason, and you receive one notification. Agents keep running, but every Google tool answers that the account must be reconnected.

Press **Reconnect** on the account's row and go through Google's consent screen again. Your levels and your agents are kept; a conversation that hit the refusal gets the account back in a new conversation.

While Google reviews Timon's access, the page reads **Google asks to reconnect every 7 days while Timon's access is in review**: during that period Google ends every access after 7 days, and you reconnect the same way.

An account connected from another Timon build (a source copy and the installed app, for example) also asks to be reconnected: each build has its own Google client, and Timon never sends one build's access to another.

## Disconnect an account

Open the account, then **Disconnect this account** under **Account**, and confirm. Timon then:

1. asks Google to **revoke** its access to that account. If Google cannot be reached, Timon carries on and tries again later until Google confirms; the page says so;
2. removes the account's three MCP servers and takes them away from every agent, at once, missions in progress included;
3. **erases what agents read from that account**: the content of each Google tool result, in the mission history, the timelines and each agent's event archive, is replaced by "Google content expired (30-day rule)". The rest of the conversation stays. A mission summary or memory fact written after that content is deleted, and so are the providers' own conversation files and the scratch folder of those missions. For a mission still running, the files go when it stops;
4. tells the plugins that had access to the account, which must delete what they kept from it.

You can also remove Timon from the third-party connections in your Google account's security settings: the account turns **Reconnect required** in Timon the next time it is used. Disconnect it in Timon too, to erase what agents read from it.

## What Timon keeps, and for how long

What a Google tool returns to an agent is kept **30 days at most**. Each result carries its own expiry date, shown in its block in the mission. Once a day, Timon replaces the content of expired results with "Google content expired (30-day rule)", wherever it keeps it, the same way as at a disconnect. A mission whose content expired keeps its conversation; only Google's content goes. The `TIMON_GOOGLE_RETENTION_DAYS` environment variable can shorten the delay, never lengthen it beyond 30 days.

Timon never uses Google's content to train a model, and sends it nowhere but to the AI provider of the agent that read it. Nothing of it reaches the Timon team.

What Timon cannot trace back, and so does not erase:

- memory rules and agent documents an agent wrote from Google content;
- what an agent wrote elsewhere from it: a file in a project, a chat message, a Kanban comment, a note;
- what was already sent to the agent's AI provider, which keeps it under its own terms.

Delete those yourself if they matter. The disconnect dialog reminds you of the first one.

## Plugins

A plugin can also use a connected account, within the Google permissions it declares. It sees **no** account until you grant one to it: when it asks, Timon opens a page that names the plugin, the account and the permissions, and nothing is granted unless you press **Authorize**. **Decline** refuses the request.

The plugins that have access to an account are listed under **Plugins** on its page; **Withdraw** takes the account back from a plugin, which must then delete what it kept from it. Plugin authors: see [Google accounts (Gmail, Calendar, Drive)](../plugins/google.md).
