---
title: Add an orb to the call sphere
---

During a voice call, Timon shows a sphere that moves with the voices. **A plugin can exist only to add an orb to it**: one manifest, one JavaScript file, no server code, no build step. This page has everything you need to write one, install it and remove it.

Such a plugin adds a *style* to the list the person picks from in **Settings → Interface → Voice → Call sphere**, beside the Sun and Timon's own orbs. It changes the drawing and nothing else: it never hears the call, never reads what is said and cannot control it. To replace the whole call bubble instead, see [Call bubble](voice.md#call-bubble).

![Two orbs while the voice talks: Quantum, which comes with Timon, and Ripple, which a plugin adds](/img/call-sphere/speaking.webp)

It requires a Timon that implements plugin API 43.

## The files

```text
my-orb/
├── package.json
└── lib/
    └── client.js
```

Keep the folder outside the Timon home (`~/.timon`), for example in `~/Documents/my-orb`.

### `package.json`

```json
{
  "name": "@acme/timon-orb",
  "version": "0.1.0",
  "license": "MIT",
  "type": "module",
  "exports": { "./client": "./lib/client.js" },
  "files": ["lib", "SIGNATURE"],
  "timon": {
    "id": "acme-orb",
    "apiVersion": 43,
    "kind": "behavior",
    "label": "Acme orb",
    "description": "Adds an orb to the call sphere.",
    "categories": ["appearance"],
    "permissions": ["call:sphere"],
    "client": {
      "slots": ["call.sphere.style"],
      "external": ["react", "@timon/ui"],
      "mode": "esm"
    }
  }
}
```

- `id` is yours to choose: 3 to 40 lowercase letters, digits and hyphens. The commands below use it.
- `kind` is `behavior`: no kind stands for an orb. If your plugin also has a widget, a page or another surface, keep the kind of that surface and add the slot. A `bundle` cannot bring an orb, since it has no browser half.
- The `call.sphere.style` slot and the `call:sphere` permission go together: Timon refuses one without the other, and refuses both below `apiVersion: 43`.

### `lib/client.js`

This is a complete orb: a disc that swells with whoever is talking.

```js
import React from 'react'
import { useCallSphere } from '@timon/ui'

function Pulse() {
  const { activity, levels } = useCallSphere()
  const core = React.useRef(null)

  React.useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const draw = (time) => {
      frame = requestAnimationFrame(draw)
      const { person, voice } = levels()
      const level = Math.max(person, voice)
      const breath = 1.5 * Math.sin(time / 600)
      core.current.setAttribute('r', reduced.matches ? 20 : 16 + breath + 18 * level)
      core.current.setAttribute('opacity', 0.55 + 0.45 * level)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [levels])

  const colour = activity === 'hearing' ? 'hsl(var(--foreground))' : 'hsl(var(--primary))'
  return React.createElement('svg', { viewBox: '-50 -50 100 100', width: '100%', height: '100%' },
    React.createElement('circle', { r: 40, fill: 'hsl(var(--primary) / 0.2)' }),
    React.createElement('circle', { ref: core, r: 16, fill: colour }))
}

export function apply(ctx) {
  return ctx.slots.register(
    { slot: 'call.sphere.style', key: 'pulse', sphere: { label: 'Pulse' } },
    Pulse,
  )
}
```

`label` is the name shown in the list, 1 to 80 characters. `key` takes up to 40 lowercase letters, digits and hyphens. Timon stores the person's choice under your plugin ID and this key, so keep both from one version to the next. A plugin can register several orbs, each with its own key.

Nothing to install for this to run: Timon supplies `react` and `@timon/ui`. For the types in your editor, [get the SDK](overview.md#get-the-sdk-and-the-examples).

## What your orb receives

The component takes no props. `useCallSphere()` returns a [CallSphereContext](api-reference/type-aliases/CallSphereContext.md) and nothing else about the call:

- `activity` says what is going on: `hearing` while the person talks, `working` while the agent is on a request, `speaking` while the voice talks, and `listening` otherwise. The component renders again when it changes.
- `levels()` returns `{ person, voice }`: how loud each side is, from 0 to 1. The values are already smoothed and follow each voice, so a soft one uses the whole range too. Call it in an animation frame and write to the DOM, never into React state.

Nobody may be talking while the agent works, so both levels can stay near 0 for a while. Give `working` a movement of its own, or your orb looks frozen.

## Rules for the drawing

- **Fill the box**, a square of any size: from the preview in the settings (80 × 80 CSS pixels at the default text size) to a sphere the person enlarged. Timon clips what goes past it. An SVG with a `viewBox` or a canvas you resize both work.
- **Draw a round figure of about 80% of the box, without a border.** The person drags the sphere by its disc, and the microphone mark sits on its edge.
- **Read well in light and dark.** Use the theme's colours, such as `hsl(var(--primary))`, or bring your own background, as the template below does with fixed colours.
- **Respect `prefers-reduced-motion`.** Keep the figure still and let only its light answer. `levels()` already rises and falls slowly then.
- **Keep it light.** A plugin's preview runs the whole time it is on screen, chosen or not, and several can run at once.
- **Stop when you unmount.** Cancel your animation frame and release what you opened, such as a WebGL context.

Timon keeps the clicks and the focus for itself, and hides the drawing from screen readers.

## Install it

A plugin you write is unsigned, and an unsigned plugin loads only in **developer mode**, on Free as on a paid licence. A superadmin turns it on in **Settings → Plugins → Developer mode**, or in `timon.config.json` ([Developer admission](testing.md#developer-admission)):

```json
{"developer": {"unsignedPlugins": true}}
```

Then install the folder and check that the plugin is active:

```bash
timon plugin add ./my-orb
timon plugin list
```

Timon links the folder, so you can keep working on it: save `lib/client.js`, and every open page shows the new version within a couple of seconds ([Editing a plugin while Timon runs](testing.md#editing-a-plugin-while-timon-runs)).

## Find it and choose it

Open **Settings → Interface → Voice → Call sphere** and choose **See more**. The list shows four styles at first: Timon's own come first and plugin orbs after them, with **From** and the plugin's name under theirs. Once chosen, your orb is always among the first four. The previews play a short made-up call, without opening the microphone, so you can see all four activities without calling anyone.

![The whole list after See more: Timon's twelve styles, then two orbs from plugins, the template's Ripple and the Pulse of this page](/img/call-sphere/styles.webp)

If you cannot find it:

- check with `timon plugin list` that the plugin is active; a refused one gives its reason;
- look at the browser console: an error in `lib/client.js` is logged there with your plugin ID;
- the whole **Call sphere** section is hidden while another plugin replaces the call bubble through `call.bubble`, because that bubble does not draw the sphere.

## Turn it off or remove it

```bash
timon plugin disable acme-orb
timon plugin enable acme-orb
timon plugin remove acme-orb
```

Once the plugin is off or removed, anyone who had chosen your orb gets the Sun back, even during a call. Their choice is kept: the orb returns with the plugin. The Sun also takes over if your component throws, while rendering or in an animation frame, so a broken orb never breaks a call.

## Go further

- [`examples/plugin-call-sphere-style`](https://github.com/ai-timon/timon/tree/main/examples/plugin-call-sphere-style) is the full template: **Ripple**, five green rings where the agent's voice travels outwards and the person's inwards, with a translated name. Its source is in the [cookbook](examples.md#call-sphere-style).
- To give your orb to other people, sign it and run the pre-ship check: [Ship to someone else](distribution.md).
