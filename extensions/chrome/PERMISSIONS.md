# Why the extension asks for each permission

Every entry of `permissions` in `manifest.json` is listed here with what breaks without it. A test
(`test/manifest.test.mjs`) fails if one is added without a section.

The extension holds no standing access to websites: `host_permissions` is the loopback daemon only, and
`optional_host_permissions` is asked per origin, on a click. It declares no content script in the manifest: the selection bubble is registered afterwards, for one site at a time, on the person's request (see `scripting`).

## `sidePanel`
Shows the conversation beside the page. Without it there is no interface.

## `storage`
Keeps the pairing token and the site decisions ("always" / "refuse" per origin) on this machine. Nothing leaves it.

## `activeTab`
Reads the page the person is on when they click "Attach this page" or the toolbar icon, and only then.

## `scripting`
Runs the one function that reads the visible text of the attached page (`src/page.js`) on that click, and the
overlay on which the person draws the zone to capture (`src/ask/lasso.js`), on a click of the context menu.

It also registers the selection bubble (`src/selection/`). That is a content script, but not a declared one: a
declared script would run on every page from the first install. Instead the person turns the bubble on for a site
in the settings, Chrome asks them for that one site (`optional_host_permissions`), and only then is the script
registered for that origin with `chrome.scripting.registerContentScripts`. Turning it off unregisters the script and
gives the permission back. The script reads what the person selects, never a password or payment field (it checks the
field before it reads anything, and refuses a selection that sweeps over one), and by default not text fields at all.
It holds no token: it asks the background script, which refuses any sender that is not a site the bubble is on for.

## `offscreen`
Keeps the link to the local daemon alive while the panel is closed.

## `debugger`
Drives a tab the person lent to an agent (Chrome DevTools Protocol 1.3): reads it, clicks, types, takes a
screenshot. Attached only when a command arrives for a lent tab, detached after 30 s without one; Chrome
shows its own "started debugging this browser" bar while attached. Scripts run in an isolated world. Without
it, a tab cannot be lent, and the rest of the extension still works.

## `tabs`
Reads the address and title of a lent tab (to ask for the right site and to show it in the panel), reports
when it closes or navigates (the lend ends at once), and closes it when the agent asks and the person allowed
it. Only tabs the person lent are ever read this way.

## `tabGroups`
Puts a lent tab in a group named "Timon · <agent>", so the person sees at a glance which tabs an agent can
reach. Without it the lend still works, without the group.

## `notifications`
Brings the person back when an agent needs an answer (an approval card) while the panel is hidden. Without it
the card waits in the panel, and silence is a refusal after 100 s.

## `downloads`
A download started right after an agent's action is paused and always asked about; it is resumed or cancelled
by the person's answer. Without it a lent tab could start a download unnoticed.

## `contextMenus`
Adds the two items of the right-click menu: "Ask Timon" (on a selection, a link or an image) and "Capture an area
for Timon". A click is the person's action: it lets the panel open and grants `activeTab` for that page, which is
what the capture of the zone uses (`chrome.tabs.captureVisibleTab`, cropped on the person's own rectangle). Without
it there is no context menu; the panel, the attach button and the bubble still work.
