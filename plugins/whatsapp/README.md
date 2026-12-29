# WhatsApp

Talk to an agent of your Timon from WhatsApp: send a message or a file, get the
answer in the chat, and settle its questions and permissions with a button.

It goes through the Timon app on WhatsApp's official API: you link your chat by
scanning a code, without a bot to create or a key to copy. The plugin ships
switched off.

## Before you connect

- **Your messages go through WhatsApp, then through Timon's relay, which does not
  store them.** Both can read them while they pass.
- **It works only while the Timon app is open on WhatsApp**, and for phone numbers
  of the European Economic Area and Türkiye. The settings say so when it is not.
- **WhatsApp allows an answer during the 24 hours after your last message.** A later
  one is not sent: it stays in Timon, with the reason.
- **Direct chats only**, no group.

The guide: <https://docs.timon-ai.com/usage/whatsapp>.

## What its permissions are for

- Receive messages and open connections: listen to the chats you link.
- Start and read missions: give your message to the agent, and send back its answer.
- Answer questions: pass on the button you press.
- Storage and settings: the linked chats, the time of your last message, the address of the relay.
- Network: `relay.timon-ai.com`, and nothing else.

WhatsApp is a trademark of its owner, which neither makes nor endorses this plugin.

## For developers

`src/index.ts` holds the rules of the platform on `packages/messaging-kit`,
`src/client.tsx` its settings and `src/qr.ts` the QR code. `npm run build` writes
`lib/`, which is committed; `npm run typecheck` checks the code.
