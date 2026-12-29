# Call sphere style

This browser-only plugin does one thing: it adds a **Ripple** orb to the sphere
shown during a voice call. Five green rings on a dark disc: the agent's voice
ripples outwards from the centre, the person's inwards from the edge, and the
rings chase each other while the agent works.

It registers one entry in the keyed slot `call.sphere.style` (API 43, permission
`call:sphere`) with `sphere: { label }`, its name in **Settings → Interface →
Voice → Call sphere**. Plugin styles come after Timon's own: choose **See more**
to find it.

The component takes no props. It calls `useCallSphere()`, which returns:

- `activity`: `hearing`, `listening`, `working` or `speaking`;
- `levels()`: how loud the person and the voice are, from 0 to 1, to read in an
  animation frame.

That is all a style receives: no turn, no name, no command of the call. It fills
a square of any size, which Timon clips. Timon keeps the clicks, the microphone
mark and the call controls. Under reduced motion the rings keep still and only
their light changes.

The colours are fixed because the orb brings its own dark background, so it
reads the same on a light and on a dark theme. A style without a background of
its own uses the theme's tokens instead, such as `hsl(var(--primary))`.

If the component throws, or once the plugin is turned off or removed, the call
goes on with the default sphere.

To try it, with developer mode on:

```bash
timon plugin add ./examples/plugin-call-sphere-style
timon plugin remove example-call-sphere-style
```

See [Add an orb to the call sphere](../../public-docs/docs/plugins/call-sphere-style.md)
for the whole guide and [Testing](../../public-docs/docs/plugins/testing.md) for
developer mode and a test instance.
