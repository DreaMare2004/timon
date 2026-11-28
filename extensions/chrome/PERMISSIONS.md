# Why the extension asks for each permission

Every entry of `permissions` in `manifest.json` is listed here with what breaks without it. A test
(`test/manifest.test.mjs`) fails if one is added without a section.

The extension holds no standing access to websites: `host_permissions` is the loopback daemon only, and
`optional_host_permissions` is asked per origin, on a click. It declares no content script in the manifest: the selection bubble is registered afterwards, for one site at a time, on the person's request (see `scripting`).

## Microphone (no manifest permission)
Dictation uses the browser's speech recognition, which asks Chrome for the microphone through its normal prompt:
no entry in `permissions` is needed. The prompt may not appear inside the side panel, so on a refusal the panel
opens `src/mic.html`, a page whose only job is to show it (the stream is opened and closed at once, nothing is
recorded). Chrome may send the audio to its own speech service; that is why dictation asks the person first and
has an off switch. Reading aloud needs no permission: it plays audio the local daemon returns.

## `sidePanel`
Shows the conversation beside the page. Without it there is no interface.

## `storage`
Keeps the pairing token and the site decisions ("always" / "refuse" per origin) on this machine. Nothing leaves it. The rules of the suggested actions you write yourself go in `chrome.storage.sync`, so Chrome carries them to your other signed-in browsers.

## `activeTab`
Reads the page the person is on when they click "Attach this page" or the toolbar icon, and only then. It is also what lets "Annotate" take the picture of the annotated tab (`tabs.captureVisibleTab`), once, when the person sends; without it the points are sent with no picture.

## `scripting`
Runs the one function that reads the visible text of the attached page (`src/page.js`) on that click, and the one that reads, fills and restores the form of the page for "Fill with Timon" (`src/formfill/tool.js`, on a click too; it never submits a form and never reads or fills password, payment, one-time-code or identity fields). The only exception to "on a click" is a light check, while the panel is open, of whether the active tab has a form (it reads nothing but a count), and only on a tab the extension can already reach. It also reads the text of each tab the person ticked, on the click on "Compare". It also runs the one function of `src/watch/page-script.js`: it detects the prices of the open page, lets the person point at an element with the mouse, and reads the watched text of a page watch that only this Chrome can read.
It also runs the one function of `src/teach/page-script.js` while the person shows Timon a journey ("Show Timon once"): it is injected into the active tab only after the person selects **Start showing** and allows that site, listens to clicks, typing, keys and scrolling, and is removed when they stop (or leave the view, or close the tab). It never reads the value of a password, payment or one-time-code field, writes nothing into the page, and reports only to the panel.
It also runs the layer of "Annotate" (`src/annotate/page-tool.js`), on a click on "Annotate this page": a canvas over the page in a closed shadow root, where the person pins comments and draws. It records, for each mark, the selector, tag, visible text (never a field's value) and box of the element, sends nothing by itself, and is removed when the person leaves the view, sends, or closes the panel (the service worker removes it if the panel closes).
It also runs the overlay on which the person draws the zone to capture (`src/ask/lasso.js`), on a click of the context menu.

It also registers the selection bubble (`src/selection/`). That is a content script, but not a declared one: a
declared script would run on every page from the first install. Instead the person turns the bubble on for a site
in the settings, Chrome asks them for that one site (`optional_host_permissions`), and only then is the script
registered for that origin with `chrome.scripting.registerContentScripts`. Turning it off unregisters the script and
gives the permission back. The script reads what the person selects, never a password or payment field (it checks the
field before it reads anything, and refuses a selection that sweeps over one), and by default not text fields at all.
It holds no token: it asks the background script, which refuses any sender that is not a site the bubble is on for.

## `offscreen`
Keeps the link to the local daemon alive while the panel is closed: it holds the control stream that tells the
extension a question or an authorization is waiting, so the toolbar badge and the notification stay true.

## `debugger`
Drives a tab the person lent to an agent (Chrome DevTools Protocol 1.3): reads it, clicks, types, takes a
screenshot, and takes the small capture of each step shown in the history, and the small pictures of the live view of a tab lent in the background (a few per second at most, only while the panel looks at them; the tab stays attached during that view). Attached when a command arrives for a lent tab, detached after 30 s without one (or without a live view); Chrome
shows its own "started debugging this browser" bar while attached. Scripts run in an isolated world. Without
it, a tab cannot be lent, and the rest of the extension still works.

## `tabs`
Reads the address and title of a lent tab (to ask for the right site and to show it in the panel), reports
when it closes or navigates (the lend ends at once), and closes it when the agent asks and the person allowed
it. Only tabs the person lent are ever read this way. It also lets "Compare tabs" list the address and title of
the tabs open in the person's window, in the picker, when they open it; the text of a tab is read only for those they
ticked, on the click on "Compare". While the person shows a journey, it also reports the recorded tab's address changes (they become steps) and the end of the recording if the tab closes. Also opens, reads and closes the background tab of a page watch the person chose to have read by their own Chrome (only on a site they allowed when creating the watch, only while Chrome is open).

The Timon tab (optional, off by default) also uses `tabs`: when the person switched it on, a tab Chrome just opened on its own new tab page is sent to the extension's page (`src/newtab/takeover.js`). Only the address of a newly created tab is read, in a normal window; private windows are skipped. The manifest declares no `chrome_url_overrides`, which could not be switched off.

## `tabGroups`
Puts a lent tab in a group named "Timon · <agent>", so the person sees at a glance which tabs an agent can
reach. Without it the lend still works, without the group.

## `notifications`
Brings the person back when an agent needs an answer (an approval card, a question, a permission) while the panel
is hidden; a click opens the control room. Without it the card waits in the panel (and in the badge), and silence is a refusal after 100 s on a lent-tab approval. Also shows a page watch that fired ("the price fell below 100"), and a routine of a taught journey ("time to replay…"; a click opens the journey's first page and asks to lend it); without it the alert still reaches Timon's notification centre and the panel's list.

## `downloads`
A download started right after an agent's action is paused and always asked about; it is resumed or cancelled
by the person's answer. Without it a lent tab could start a download unnoticed.

## `contextMenus`
Adds the items of the right-click menu: "Ask Timon" (on a selection, a link or an image) and "Capture an area
for Timon", and "Create a Timon task from this page". A click is the person's action: it lets the panel open and grants `activeTab` for that page, which is
what the capture of the zone uses (`chrome.tabs.captureVisibleTab`, cropped on the person's own rectangle). Without
it there is no context menu; the panel, the attach button and the bubble still work.

The task entry appears on a page and on a selection. Choosing it
reads that page's address, title and selection (and a picture of the visible tab, through `activeTab`, which the
click grants) and opens the side panel on the task form; nothing is sent until the person presses the button there.
Without it the form is still reached from the panel itself.
Adds one entry, "Keep this in Timon", to the right-click menu of a web page. It opens the panel on the form that
keeps the page (address, title, what was selected); nothing is read or sent until the person presses "Keep".
Without it the same form opens from the panel's "Kept pages" view.
