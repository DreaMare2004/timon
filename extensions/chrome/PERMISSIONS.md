# Why the extension asks for each permission

Every entry of `permissions` in `manifest.json` is listed here with what breaks without it. A test
(`test/manifest.test.mjs`) fails if one is added without a section.

The extension holds no standing access to websites: `host_permissions` is the loopback daemon only, and
`optional_host_permissions` is asked per origin, on a click. It declares no content script.

## `sidePanel`
Shows the conversation beside the page. Without it there is no interface.

## `storage`
Keeps the pairing token and the site decisions ("always" / "refuse" per origin) on this machine. Nothing leaves it.

## `activeTab`
Reads the page the person is on when they click "Attach this page" or the toolbar icon, and only then.

## `scripting`
Runs the one function that reads the visible text of the attached page (`src/page.js`) on that click.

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
Adds one entry, "Create a Timon task from this page", to the right-click menu of a page and of a selection. Choosing it
reads that page's address, title and selection (and a picture of the visible tab, through `activeTab`, which the
click grants) and opens the side panel on the task form; nothing is sent until the person presses the button there.
Without it the form is still reached from the panel itself.
