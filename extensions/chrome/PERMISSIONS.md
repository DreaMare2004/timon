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
Runs the one function that reads the visible text of the attached page (`src/page.js`) on that click. Also runs the one
function of `src/watch/page-script.js`: it detects the prices of the open page, lets the person point at an element with
the mouse, and reads the watched text of a page watch that only this Chrome can read.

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
it. Only tabs the person lent are ever read this way. Also opens, reads and closes the background tab of a page watch the
person chose to have read by their own Chrome (only on a site they allowed when creating the watch, only while Chrome is open).

## `tabGroups`
Puts a lent tab in a group named "Timon · <agent>", so the person sees at a glance which tabs an agent can
reach. Without it the lend still works, without the group.

## `notifications`
Brings the person back when an agent needs an answer (an approval card) while the panel is hidden. Without it
the card waits in the panel, and silence is a refusal after 100 s. Also shows a page watch that fired ("the price fell
below 100"); without it the alert still reaches Timon's notification centre and the panel's list.

## `downloads`
A download started right after an agent's action is paused and always asked about; it is resumed or cancelled
by the person's answer. Without it a lent tab could start a download unnoticed.
