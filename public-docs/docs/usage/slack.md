---
title: Slack
sidebar_position: 12.7
---

The **Slack** plugin lets you talk to an agent of Timon from Slack: in a direct message, by mentioning it in a channel, and in the thread that follows. It ships with Timon, switched off: an administrator enables **Slack** from the **Marketplace** page, or runs `timon plugin enable slack` (see [Marketplace](./plugins-gallery.md)).

There are two ways to connect, side by side in **Settings → Plugins → Slack**:

| | Your own bot | Timon app |
| --- | --- | --- |
| What you do | Create a Slack app in your workspace, about five minutes | Choose the workspace and accept |
| Where messages go | Straight between Slack and your computer | Through Timon's relay, which stores no message |
| When it is offered | Always | When the relay offers Slack. Otherwise Timon says so in one line |

Neither needs a public address or an open port. Your computer must be on, with Timon running, for the agent to answer.

## Connect your own bot

You need the right to install an app in your Slack workspace; some workspaces ask an administrator to approve it.

1. In **Settings → Plugins → Slack**, next to **Your own bot**, choose **Connect**, then the agent that will answer.
2. Follow **Create a Slack app from the manifest**. Slack opens with everything filled in: choose the workspace, check the summary, and choose **Create**. If the form is empty, choose **From a manifest** and paste the **App manifest** that Timon shows.
3. In Slack, open **Basic Information → App-Level Tokens** and generate a token with the `connections:write` permission. It starts with `xapp-`: paste it in **App token**.
4. Still in Slack, open **OAuth & Permissions**, install the app in the workspace, and copy the **Bot User OAuth Token**. It starts with `xoxb-`: paste it in **Bot token**.
5. Choose **Connect**. Timon checks both tokens before it keeps anything, and stores them in the [vault](./secrets.md).

![The Connect Slack window: the agent that answers, the link that creates the Slack app, its manifest, and the two tokens](/img/slack/connect.webp)

If something is wrong, Timon says what:

| Message | What to do |
| --- | --- |
| *Check the xapp- token* or *Check the xoxb- token* | That token is incomplete, revoked, or in the wrong field: copy it again |
| *Use two tokens from the same Slack app* | The two tokens come from two different apps |
| *Grant … and reinstall the Slack app* | A permission is missing: add it under **OAuth & Permissions** (for `connections:write`, generate a new app token), then install the app again |
| *Enable Socket Mode in your Slack app* | Switch on **Socket Mode** in the app's settings |

## Connect the Timon app

1. Next to **Timon app**, choose **Connect**, then the agent that will answer.
2. Open the link. Before the workspace is linked, a page shows six digits: continue only if they are the ones shown in **your** Timon. Never confirm a link somebody sent you.

## Become the owner

Connecting a workspace gives nobody access, not even you. Timon shows a code to use once: send it to the bot in a direct message, and you become the **owner** of the connection. Only the owner can answer the agent's permission requests from Slack.

## Talk to the agent

- **In a direct message**, write as you would to anyone. The conversation goes on where it is; a thread you open there is a conversation of its own.
- **In a channel**, invite the bot (`/invite @Timon`), then mention it: a mention from before the invitation is not read. It answers in a thread, and the rest of that thread needs no mention.
- A reaction on your message shows where things stand: 👀 received, ✅ done, ❌ failed, 🛑 stopped.
- When the agent asks a question or a permission, answer with the buttons, or in your own words for a question.
- Attach files to your message: up to 10 files and 18 MB in all.
- The images and videos the agent shows while it works come back to the same conversation, in the same thread, after its answer. A file it only names stays on your computer. If a file could not be sent, a message says that it stayed in Timon.
- `!new` starts a new conversation and `!stop` stops the agent. Slack keeps messages that start with `/` for its own commands, hence the exclamation mark.

## Who can talk to it

By default, nobody but the owner. When somebody else writes to the bot, their message does not reach the agent: they are told, once a day at most, that their request was passed on, and it appears under **Requests**, where you allow or refuse it.

Under **Channels and groups**, open a channel to choose who may talk to the agent there: the people you allow, or everyone in the channel. **Everyone** means that anyone who can write there puts the agent to work on your computer. The same window lets the agent write in the channel on its own.

![The settings of a Slack connection: its state, the agent, the owner, the requests, the people and the channels](/img/slack/settings.webp)

## What Slack is asked for

Your own app asks for these permissions and no other:

| Permission | Why |
| --- | --- |
| `connections:write` (app token) | Open the connection from your computer to Slack |
| `im:history` | Receive the direct messages sent to the bot |
| `channels:history`, `groups:history` | Receive the messages that mention the bot, with their files, and follow a thread without a mention, in the public and private channels the bot was invited to |
| `channels:read`, `groups:read` | List those channels and show their names in Timon |
| `users:read` | Check that both tokens belong to the same app, and show the name of a person who asks for access |
| `chat:write` | Answer |
| `reactions:write` | Show on your message what became of it |
| `files:read` | Read the files you attach |
| `files:write` | Send files |

With `channels:history` and `groups:history`, Slack sends your computer every message of the channels **the bot was invited to**. Timon drops the ones that are neither a mention nor part of a thread with the bot, without keeping them.

## Stop or remove

- The switch of a connection stops it, and keeps its settings.
- **Disconnect** deletes its tokens from the vault, and forgets its people and channels. To remove the app from the workspace as well, delete it on Slack's side.
- **Replace** changes the tokens of a connection, after you generate new ones in Slack for instance.

:::note
A Slack workspace on Enterprise Grid can connect an app installed in one workspace, not one installed for the whole organization.
:::
