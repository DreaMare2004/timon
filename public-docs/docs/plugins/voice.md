# Voice calls and speech synthesis

API 40 defines three browser slots, and API 43 adds a fourth for the look of the [call sphere](#call-sphere-styles). A plugin can supply both kinds of engine. Register one settings component per engine through `ctx.slots.register`. Use the engine ID as the key. An ID must be unique within its slot across plugins.

| Manifest kind | Slot | Permission | Registration field |
| --- | --- | --- | --- |
| `voice` | `voice.engine` (keyed) | `voice:engine` | `voice` of type [VoiceEngine](api-reference/type-aliases/VoiceEngine.md) |
| `speech` | `speech.engine` (keyed) | `speech:engine` | `speech` of type [SpeechEngine](api-reference/type-aliases/SpeechEngine.md) |
| `overlay` | `call.bubble` (single) | `call:bubble` | The component reads [CallBubbleContext](api-reference/type-aliases/CallBubbleContext.md) through `useCallBubble()` from `@timon/ui` |
| `behavior`, or the kind of the plugin's other surfaces | `call.sphere.style` (keyed) | `call:sphere` | `sphere` of type [CallSphereOptions](api-reference/type-aliases/CallSphereOptions.md) |

## Destinations and consent

Name each slot in `client.slots`. Both engine kinds require a matching manifest block, `voice.engines` or `speech.engines`, with one to eight distinct entries.

| Field | Contract |
| --- | --- |
| `id` | 2–40 lowercase letters, digits or hyphens, starting with a letter or digit |
| `runtime` | `page` or `daemon`. The latter requires a host half. |
| `egress` | `none` for processing entirely in the page, `daemon` for the active machine, or up to eight distinct lowercase hostnames (including `*.example.org`). Hosts require `http:outbound`. |
| `webrtc` | Optional service name, up to 80 characters. Requires an egress other than `none`. |
| `context` | Only for `voice`. Set to `history` to request recent messages and conversation details. Otherwise the engine receives `null`. |

Timon remembers the choice and consent separately for each account and machine. A missing or unavailable choice never selects another engine. Consent covers the plugin, engine, runtime, destinations and history. Changing these requires a new decision. A speech engine receives reply text and has no microphone access through this API.

The page allows HTTPS and secure WebSocket connections to the hosts of active page engines. This policy applies to the whole page. It cannot enforce a WebRTC destination or isolate installed JavaScript. Only install plugins you trust with this data.

## Engine lifetime

`availability()` reports `ready`, `needs-setup` or `unavailable`. Timon waits up to five seconds. `start()` and `voices()` each have a 20-second deadline. Speech has none: `say()` and `speak()` last as long as the reading. Respect the abort signal and release resources synchronously on `stop()`. Send audio to the supplied output. For a WebRTC track, pass the peer's `getStats` as the second argument of `output.attach()`: Timon then tells a silent link from a device that plays nothing. Use only the microphone Timon supplies after consent. Its tracks belong to Timon: calling `stop()` on one does nothing, and the next engine of the same call gets the stream whole again. Do not clone a track: Timon can neither mute nor stop a clone.

A complete engine reports [events](api-reference/type-aliases/VoiceEngineEvent.md). Reuse a turn ID for revisions through the final text. Emit one request ID per request. A null request text asks the call host to use the turns it heard. When the agent asks the person a question, the host gives its text to `say()` and reads the answer from your `request` events, or from your `heard` events when no request follows: pass on what was said word for word, and never answer in the person's place. An engine that declares `verbatim: false` gets an instruction in parentheses before such a text. `say()` returns `said`, `interrupted` or `dropped`. A speech engine lists voices with `voices()` and returns `done` or `interrupted` from `speak()`. When the call ends during speech, Timon stops waiting and counts it as `dropped` for `say()` and `interrupted` for `speak()`. `ended` is the last event of a session: Timon ignores anything sent after it.

The voice speaks as the agent of the conversation. `start()` receives a `brief` that gives the agent's name and says how to behave: follow it, and never introduce your engine or its service as the one who is speaking. Timon shows your engine's `label` in the settings and the consent request, and the service from your manifest in the call controls. In the thread, what the voice says carries the agent's name. Timon leaves out of it what is said between a `request` and its written answer, and the answer read aloud. Report all of it as `spoken` events anyway.

A complete engine with a host half can use [ctx.voice](api-reference/type-aliases/VoiceHostApi.md). Check `ownsCall(req, callId)` on each route. Only a signed-in person who owns that engine's live call passes. Return true from `onAnswer`'s handler only when the engine handled the utterance. Timon waits for the result until the call ends, however long the reading. Return false, or throw, as soon as the engine cannot say it: the page then says it instead. Release call resources on `onCallEnded`.

Never keep a request to Timon open while the call lasts. A browser opens at most six connections to Timon, shared by all its tabs, and with a few tabs open the next page would wait until the call ends. Answer your routes at once, and tell the page there is something to read with a [live update](realtime.md).

## Accounts

A voice engine whose service runs on accounts can implement `accounts()`. It returns the [accounts](api-reference/type-aliases/VoiceAccount.md) the calling person may use, their usual one first: an ID that only the engine reads, the name to show, whether it can answer now and, if known, when it reopens. Never put an email address, a path or a token in either field. An engine without `accounts()` works as before and always receives `null`.

Set `accountProvider` on the engine to name the service in the picker. When `accounts({ forSettings: true })` is called, you can add a separate `detail` to each account, such as a plan or an email address the person can already see in the provider settings. Timon displays it only in the picker. Keep it out of logs, URLs and stored choices.

With at least two accounts, the call settings offer **Automatic** or one of them, kept for each person and engine. `start()` then receives the ID in `account`; `null` means the usual account. Check on your host half that the person may use that account: the ID comes from the page.

To refuse an account, report a fatal `error` event, then reject `start()`. With the code `quota` (its limit is reached) or `account` (it can no longer be used), Timon starts the engine again on the next account, once each. Report the same event when the service refuses the account during the call: Timon stops that session, tells the person and calls `start()` again with the same `callId`, the next account that is `usable` and the latest history. Any other code ends the call. When the service closes a session for another reason, report `ended` with the reason `service`: `crashed` tells the person that your engine is broken. Consent covers the service, not the account: choosing another one does not ask again.

## Call bubble

The bubble can read recent turns and control the call. Use `levels()` for animation and the supplied commands for user actions. If the component throws during rendering, the product bubble takes over for the rest of the call. The call session lives outside the component, and the component stays mounted while the person goes from page to page.

The bubble floats over Timon from the start of the call, in its own conversation as on any other page. The first time, Timon opens it clear of the message box, the open question and the buttons of the last message, where the screen has room for that. After that it opens where the person last left it.

Choose the frame your bubble gets with [bubble.frame](api-reference/type-aliases/CallBubbleOptions.md) when you register:

```js
ctx.slots.register({ slot: 'call.bubble', bubble: { frame: 'none' } }, Ring);
```

- `window`, the default, gives the component a small window with Timon's bar on top. The person moves it by that bar.
- `none` is what the product bubble uses. The component fills a square with a round figure and nothing around it. The person drags it, resizes it with the wheel or two fingers, and points at it to see the controls. Draw at any size and keep to the disc: Timon takes the pointer there and lets clicks in the corners reach the page. Once the call is over, the component is unmounted and Timon says why it ended.

Timon draws the call controls itself, above dialogs: the microphone state and a hang-up button, with the service from your manifest. In a window, they are its bar. With `none`, a small microphone mark stays on the edge of the disc, and the name, the mute button, the way back to the conversation and the hang-up button appear beside it on hover, focus or tap. The way back is hidden while that conversation is on screen. The controls stay in view when the sound is blocked, on a problem, once the call is over, and while a dialog covers the bubble. The bubble cannot replace them. If your plugin opens a native modal `<dialog>`, Timon puts its controls inside it while it is open, so they stay clickable: leave the `[data-timon-call-guard]` element there. While the person is muted, the engine receives silence from both `stream` and `onPcm`. When they hang up, Timon cuts the microphone and the sound first, then aborts the engine's signal.

## Call sphere styles

The product bubble shows a sphere that moves with the voices. Since API 43, a plugin can add its own style to the list the person picks from in **Settings → Interface → Voice → Call sphere**. It changes the drawing only: to replace the whole bubble, use `call.bubble`.

```js
import { useCallSphere } from '@timon/ui'

export function apply(ctx) {
  return ctx.slots.register({ slot: 'call.sphere.style', key: 'orbit', sphere: { label: 'Orbit' } }, Orbit)
}
```

Declare the slot in `client.slots` with the `call:sphere` permission and `apiVersion: 43`; one is refused without the other. `label` is the name in the list, 1 to 80 characters. The key takes up to 40 lowercase letters, digits and hyphens. Timon stores the person's choice under your plugin ID and this key, so keep both from one version to the next. A plugin can register several styles.

No manifest `kind` stands for a sphere style. Use `"kind": "behavior"` for a plugin that only brings styles, as the template does. If your plugin also has a widget, a page or another surface, keep the kind of that surface and add the slot. A `bundle` cannot bring a style, since it has no browser half.

The list shows four styles at first. Timon's own come first and plugin styles after them, so yours is behind **See more** until the person chooses it: the chosen style is always among the four. The whole **Call sphere** section is hidden while another plugin replaces the bubble through `call.bubble`, because that bubble does not draw the sphere. If you cannot find your style, check both.

The component takes no props. `useCallSphere()` returns a [CallSphereContext](api-reference/type-aliases/CallSphereContext.md) and nothing else about the call:

- `activity` is `hearing` while the person talks, `working` while the agent is on a request, `speaking` while the voice talks, and `listening` otherwise.
- `levels()` returns how loud the `person` and the `voice` are, from 0 to 1 and already smoothed. Read it in an animation frame and write to the DOM, never into React state.

A style gets no turn, no name, no audio and no command. Keep to these rules:

- Fill the box, a square of any size, from the picker's preview (80 × 80 CSS pixels at the default text size) to a sphere the person enlarged. Timon clips what goes past it.
- Draw a round figure of about 80% of the box, without a border: the person drags the sphere by its disc, and the microphone mark sits on its edge.
- Use the theme's colours, such as `hsl(var(--primary))`, so the style works in light and dark.
- Under `prefers-reduced-motion`, keep the figure still and let only its light answer. `levels()` already rises and falls slowly then.

Timon keeps the clicks and the focus for itself, and hides the drawing from screen readers. The picker plays a plugin's style with made-up levels, without opening the microphone. Its preview runs the whole time it is on screen, chosen or not, and several can run at once: keep the drawing light.

If the component throws, while rendering or in an animation frame, the default style takes its place. It also does when the plugin is turned off or removed. The person's choice is kept, and the style comes back with the plugin. Template: [`examples/plugin-call-sphere-style`](examples.md#call-sphere-style).

## Sounds during a call

Timon plays no notification sound while a call is connecting or on, and cuts the one that is playing when a call begins. If your plugin makes sounds, do the same with `callInProgress()` and `onCallStart()` from `@timon/ui`. They need no permission and cover every tab and window of the same browser. They also cover a call the same person holds elsewhere, such as in the desktop app or on a phone, as long as a Timon page is open in this browser:

```js
import { callInProgress, onCallStart } from '@timon/ui'

async function ding() {
  if (await callInProgress()) return
  await chime.play()
  // The call may have begun while the sound was starting.
  if (await callInProgress()) chime.pause()
}

export function apply(ctx) {
  // Returns the unsubscribe, which Timon calls when your plugin stops.
  ctx.effect(() => onCallStart(() => chime.pause()))
}
```

Drop the sound rather than keep it for later, or the end of the call would play them all at once. The answer goes back to `false` by itself when the call ends, fails or loses its tab. A sound the person asks for, such as a preview button, does not need the check.
