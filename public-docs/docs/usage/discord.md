---
title: Discord
sidebar_position: 12.6
---

The **Discord** plugin lets you talk to one of your agents from Discord: in a direct message, in a channel or in a thread. The agent still runs on your computer, which must be on.

It ships with Timon and is **off by default**. Turn it on from its card in **Marketplace**, then open **Settings → Plugins → Discord**.

## Choose how to connect

| | Your own bot | Timon app |
| --- | --- | --- |
| What you do | Create a bot on Discord and paste its token | Confirm a link |
| Path of the messages | Discord to your computer | Discord, Timon's relay, then your computer |
| Available | Always | When the settings offer it |

The relay passes messages on without storing them. If the Timon app is not available, the settings say so and your own bot works all the same.

## Connect your own bot

1. Open the [Discord developer portal](https://discord.com/developers/applications), create an application and give it a name.
2. Open its **Bot** page, choose **Reset Token** and copy the token. Discord shows it once. Leave the three privileged intents off: Timon does not need them.
3. In **Settings → Plugins → Discord**, choose **Connect** beside **Your own bot**. Pick the agent that answers, paste the token and choose **Connect**. Timon checks the token and keeps it in its [vault](secrets.md).
4. Choose **Invite the bot** and add it to one of your servers. Discord only lets you write to a bot you share a server with.
5. Open the bot's profile in that server and send it the code Timon shows, in a direct message. You are now its **owner**.

![The window that shows the code to send to the bot, with the Invite the bot button](/img/discord/connect.jpg)

The invitation asks for these permissions only:

| Permission | Why |
| --- | --- |
| View Channels, Read Message History | See the message to answer, and reply to it |
| Send Messages, Send Messages in Threads | Answer |
| Attach Files | Send a file |
| Add Reactions | Show on your message what becomes of it |

## Connect the Timon app

1. Choose **Connect** beside **Timon app** and pick the agent that answers.
2. Open the link and choose a server. Confirm **only if the page shows the same six digits as Timon**, and only for a link you asked for yourself.
3. To use direct messages, send the link code Timon shows to the bot in a direct message, and confirm there too.
4. Send the owner's code to the bot when Timon shows it.

A server and your direct messages are linked separately.

## Talk to the agent

- **In a direct message**, just write.
- **In a channel or a thread**, mention the bot, or reply to one of its messages and leave the mention on. Discord hides the text of any other message from the bot. If the list also offers a role with the bot's name, pick the bot itself: it does not answer a mention of the role.
- Each direct chat, channel and thread is a conversation of its own. After 30 minutes without a message, the next one starts a new mission.
- Send `!new` to start again at once, and `!stop` to stop what is running.
- You can attach up to 10 files, 18 MB in total.
- The images and videos the agent shows while it works come back to the same conversation, after its answer. A file it only names stays on your computer. If a file could not be sent, a message says that it stayed in Timon.
- When the agent asks a question, its choices are buttons. Only the owner can allow or deny an action.

A reaction on your message says where it is: 👀 received, ✅ answered, ❌ failed, ⏹️ stopped.

## Choose who may talk to it

Nobody but the owner can, until you decide otherwise. Someone else who writes to the bot is told that their request was passed on, at most once a day, and the agent never sees their text. In the settings you then choose:

- **Requests**: allow or refuse each person.
- **Channels and groups**: open a channel for the people you allow, or for everyone there. Its threads follow the same choice. You can also let the agent write there on its own.

![The settings of a connection: state, agent, owner, requests, people and channels](/img/discord/connection.jpg)

:::warning
In a channel opened to everyone, anyone who can write there puts the agent to work on your computer, with the rights that agent has in Timon.
:::

## When something is wrong

| What you see | What to do |
| --- | --- |
| Discord rejected the bot token | Reset the token in the developer portal, then choose **Replace** beside **Bot credentials** |
| Another connection already uses this bot | One bot serves one connection: create another bot |
| The bot does not answer in a channel | Mention it, then check that the channel is open and that the bot can see it on Discord |
| You cannot write to the bot | Share a server with it, and allow direct messages from the members of that server in Discord's privacy settings |

To leave, choose **Disconnect**: Timon erases the token, and the people and channels of the connection. The bot itself stays yours: delete it in the developer portal, or remove it from your server.

*Discord is a trademark of Discord Inc. This plugin is made by Timon and is not affiliated with or endorsed by Discord.*
