---
title: WhatsApp
sidebar_position: 12.7
---

The **WhatsApp** plugin lets you talk to an agent of your Timon from your phone. You write to the Timon number, the agent works on your computer, and its answer comes back in the chat.

:::note Availability
The plugin needs the Timon app on WhatsApp's official API. While that app is not open, **Settings → Plugins → WhatsApp** says **The Timon app is not available for WhatsApp yet** and there is nothing to connect.
:::

## Before you connect

- **Where your messages go**: through WhatsApp, then through Timon's relay, then to your computer. The relay does not store them, but both services can read them while they pass. Do not send what you would not send to an online service.
- **Countries**: phone numbers of the European Economic Area and Türkiye. WhatsApp decides where assistants like Timon are allowed. From another country you get a short refusal, or no reply at all.
- **Your computer must be on**, with Timon running. A message sent while it is off waits a minute at most, then the bot tells you that your Timon is offline.
- **Direct chats only**. Timon does not take part in WhatsApp groups.

## Connect

1. An administrator turns on **WhatsApp** in the **Marketplace**, or runs `timon plugin enable whatsapp`. It ships with Timon, switched off.
2. Open **Settings → Plugins → WhatsApp**, choose **Connect** and pick the agent that answers.
3. Scan the code with your phone, or choose **Open WhatsApp** on this computer. WhatsApp opens on a message that is ready: send it without changing it.
4. The bot answers with six digits. Compare them with those in Timon, and press **The digits match** only if they are the same.

You are now the owner of this connection. The link works once and for 15 minutes; **Start again** makes another one.

Never confirm digits for a link somebody sent you: your messages would reach their Timon, not yours.

## Talk to the agent

| You want to | Do this |
|---|---|
| Continue | Write again. Your messages stay in one conversation until 30 minutes pass without any |
| Start over | Send `/new` |
| Stop the agent | Send `/stop` |
| Send files | Attach them: 10 files and 18 MB per message at most |
| Get a file back | Ask the agent to show you an image or a video: it follows the answer. One that WhatsApp refuses stays in Timon, and a short message says so |
| Answer a question or a permission | Press a button, or reply in your own words to a question |
| Leave | Send `/unlink`, or use **Settings → Plugins → WhatsApp** |

Blue ticks say that the agent has your message. A reaction on it says how the work ended: ✅ done, ❌ failed, ⏹️ stopped. Only you, the owner, can answer a permission.

Anyone else who links a chat to your Timon with your link has to be allowed first: their request appears in **Settings → Plugins → WhatsApp**, and the agent does not see their message.

## The 24-hour window

WhatsApp lets a service write to you only during the 24 hours after your last message.

- **An answer that comes later is not sent.** It stays in Timon: the conversation holds the text, and **Messaging integrations**, in **Settings → Secrets → Connections**, gives the reason. Writing again opens the window for new answers, but never releases the late one.
- **Messages the agent sends on its own** follow the same rule. They are off until you turn on **The agent may write there on its own**. Right after linking a chat, write once: until then Timon refuses such a message.

## When it does not work

- **Timon's relay cannot be reached right now**: check the internet connection of the computer. Timon tries again on its own.
- **No reply in WhatsApp after you send the code**: your country may not be supported yet, or the message was changed before it was sent.
- **This chat is already linked to another Timon**: send `/unlink`, then link it again.
- **You changed your phone number**: link the chat again.
