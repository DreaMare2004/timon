# Privacy

Timon for Chrome sends nothing to any server of ours, or to anyone but the Timon daemon running on your own
machine (loopback address). There is no analytics, no telemetry, no remote code and no third-party request.

## What is stored

- The pairing token and the daemon address, in `chrome.storage.local`, on this machine. "Sign out" removes
  them; revoking the pairing in Timon (Settings, Chrome extension) invalidates the token at once.
- Your site decisions ("always" / "refuse" per origin) for lent tabs, in the same storage.

## What is read from a page

- Only when you click "Attach this page": the URL (without credentials or fragment), the title, and the
  selection or the visible text, cut at 50 KB. Password and payment fields and any form value are never
  read. You see the attachment and can remove it before sending. It goes to your local daemon, and from
  there to the agent backend you chose for that agent, as any message you write would.
- Only for a tab you lend to an agent: its content, screenshots and the actions the agent asks for, for as
  long as you keep the tab lent, after the prompts described in `PERMISSIONS.md`.

- Only when you use the right-click menu: "Ask Timon" shares the text you selected (or the link or image
  address you pointed at) and the page's address and title; "Capture an area" shares a picture of the zone you
  drew, taken from the visible tab. Nothing is sent until you pick an instruction.
- Only on a site where you turned on the selection bubble (Settings, then "Show Timon's bubble"; Chrome asks you
  for that site): the text you select there, when you press a button of the bubble. Password and payment fields
  are never read, and other text fields only if you switch on "Also in text fields".

The extension declares no content script and has no standing access to websites. The selection bubble is a
script registered for one site at a time, at your request; turning it off removes it and gives the access back.
