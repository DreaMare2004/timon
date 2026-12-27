---
title: Telegram
sidebar_position: 12.8
---

The **Telegram** plugin lets you talk to one of your agents from Telegram: in a private chat, in a group or in a topic. The agent still runs on your computer, which must be on.

It ships with Timon and is **off by default**. Turn it on from its card in **Marketplace**, then open **Settings → Plugins → Telegram**. If your bot already answered with an older version of Timon, read [Coming from an older version](#coming-from-an-older-version) first.

## Choose how to connect

| | Your own bot | Timon app |
| --- | --- | --- |
| What you do | Create a bot on Telegram and paste its token | Confirm a link |
| Path of the messages | Telegram to your computer | Telegram, Timon's relay, then your computer |
| Available | Always | When the settings offer it |

The relay passes messages on without storing them. If the Timon app is not available, the settings say so and your own bot works all the same.

## Connect your own bot

1. In Telegram, open [@BotFather](https://t.me/BotFather) and send `/newbot`. Give your bot a name, then a username that ends in `bot`. BotFather answers with its token: treat it like a password.
2. In **Settings → Plugins → Telegram**, choose **Connect** beside **Your own bot**. Pick the agent that answers, paste the token and choose **Connect**. Timon checks the token and keeps it in its [vault](secrets.md).
3. If Timon says that it does not let the plugin reach Telegram yet, open the plugin's page in **Marketplace**, tab **Permissions**, choose **Allow** beside `api.telegram.org`, and connect again.
4. Choose **Open Telegram** and press **Start**: the link sends the code for you. You can also copy the code and send it to the bot. You are now its **owner**.

![The window that shows the code to send to the bot, with the Open Telegram button](/img/telegram/connect.jpg)

## Connect the Timon app

1. Choose **Connect** beside **Timon app** and pick the agent that answers.
2. Open the link. Confirm **only if Telegram shows the same six digits as Timon**, and only for a link you asked for yourself.
3. Linked from a private chat, you are the owner at once. Otherwise, send the owner's code to the bot when Timon shows it.

## Talk to the agent

- **In a private chat**, just write.
- **In a group or a topic**, reply to one of the bot's messages or mention it (`@your_bot`). Everything else is ignored.
- Each private chat, group and topic is a conversation of its own. After 30 minutes without a message, the next one starts a new mission.
- Send `/new` to start again at once, and `/stop` to stop what is running. In a group, write `/new@your_bot` and `/stop@your_bot`.
- You can attach files to a message, up to 18 MB each. The images and videos the agent shows in its answer arrive after its words, in the same chat or topic.
- When the agent asks a question, its choices are buttons, and you can also answer in your own words. Only the owner can allow or deny an action.

A reaction on your message says where it is: 👀 received, 👍 answered, 😢 failed, 👌 stopped.

:::note
By default, Telegram does not give a bot every message of a group: replies to the bot and commands that name it always arrive. If your mentions do not, make the bot an administrator of the group. Or send `/setprivacy` to BotFather, choose **Disable**, then remove the bot from the group and add it again. Timon still ignores the messages that are not for it.
:::

## Cards

The agent can answer with a small interactive card: a choice between buttons, a checklist, a little table or chart. In a **private chat with your own bot**, it arrives after the words as a [Telegram widget](https://core.telegram.org/bots/widgets), in the colours of your chat, and you can tap it. Try it: ask your agent *“Show me a card with three buttons to pick tonight's dinner.”*

- What you tap reaches the agent as a new message of the same conversation. It **never allows an action**: a permission keeps its own buttons.
- Only the owner, or the person the card answered, is listened to.
- A card has no network access and no text field, and a tap carries very little: it is for picking, not for typing.

Sometimes the card stays in Timon, and you read its title instead:

| Where or when | What you get |
| --- | --- |
| In a group or a topic of a group | A short note with the title: Telegram shows widgets in private chats only |
| Through the Timon app | A short note with the title |
| The card is too large for Telegram, or Telegram refuses it | A short note with the title |
| Your Telegram app is too old for widgets | A message it cannot show, with the title as its caption: update Telegram |

A card cannot be forwarded: Telegram protects its content.

## Choose who may talk to it

Nobody but the owner can, until you decide otherwise. Someone else who writes to the bot is told that their request was passed on, at most once a day, and the agent never sees their text. In the settings you then choose:

- **Requests**: allow or refuse each person.
- **Channels and groups**: open a group for the people you allow, or for everyone there. Its topics follow the same choice. You can also let the agent write there on its own. A group appears in the list once the bot was added to it or somebody wrote to the bot there.

![The settings of a connection: state, agent, owner, requests, people and groups](/img/telegram/settings.jpg)

:::warning
In a group opened to everyone, anyone who can write there puts the agent to work on your computer, with the rights that agent has in Timon.
:::

## When something is wrong

| What you see | What to do |
| --- | --- |
| These credentials were refused | Copy the whole token again. If it was revoked, send `/token` to BotFather for a new one, then choose **Replace** beside **Bot credentials** |
| Another program reads this bot | Telegram gives each message to one reader only. Stop the other program, or a second Timon with the same token, then switch the connection off and on |
| A webhook is set on this bot | Another service receives its messages. Remove the webhook in that service, then switch the connection off and on. Timon never removes it for you |
| Another connection already uses this bot | One bot serves one connection: create another bot |
| The bot does not answer in a group | Reply to one of its messages, then check that the group is open in the settings |
| The bot stopped after its group became a supergroup | Telegram gave the group a new identity: open it again under **Channels and groups** |

To leave, choose **Disconnect**: Timon erases the token from its vault, and the people and groups of the connection. A bot that comes from an older version may still [send notifications](#coming-from-an-older-version). The bot itself stays yours: delete it with BotFather if you no longer need it.

## Coming from an older version

Until now, a bot was described by a file in `~/.timon/channels/`. The first time this version starts with the plugin **on**, each of these bots becomes a connection, with nothing to do:

- its token, its agent, its silence delay and the messages still waiting are carried over;
- the chats of `allowed_chat_ids` stay allowed, and in these groups the bot goes on answering every message it receives, without a mention;
- a file **without** `allowed_chat_ids` answered anybody. The chats it already talked with go on; somebody new has to be allowed;
- nobody is the owner yet: choose **Show the code** in the settings to become it, and answer permission requests from Telegram.

The running conversations are not followed: the next message of each chat starts a new mission. A tag at the start of a message (`agent_routing`) no longer sends it to another agent: a connection has one agent. For a second agent, connect a second bot.

A channel that acted with a **limited API token** (`api_token_env`) is not carried over: a connection has the rights of its account, and Timon does not widen them for you. Its bot stops answering, and a notification names the channel. Connect the bot again in **Settings → Plugins → Telegram**.

The files stay where they are, and Timon still reads `forward_notifications` in them, even after **Disconnect**: the bot goes on sending your notifications with the token of the file's variable. To stop them, remove `forward_notifications` from the file, or delete the file. If you go back to an older version, it finds its bots and continues where this one stopped. If a bot cannot be carried over, a notification names its channel.

**With Docker Compose**, an older `telegram-poll` container may still read your bot. Stop and remove it, then turn the plugin on: the daemon reads the bot from now on. Two readers of one bot would take each other's messages.

*Telegram is a trademark of its owner. This plugin is made by Timon and is not affiliated with or endorsed by Telegram.*
