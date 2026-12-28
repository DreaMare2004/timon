# Call sphere style

This browser-only plugin adds an **Orbit** style to the sphere shown during a
voice call. It registers one entry in the keyed slot `call.sphere.style`
(API 43, permission `call:sphere`) with `sphere: { label }`, its name in
**Settings → Interface → Voice → Call sphere**, beside the styles Timon ships.

The component takes no props. It calls `useCallSphere()`, which returns:

- `activity`: `hearing`, `listening`, `working` or `speaking`;
- `levels()`: how loud the person and the voice are, from 0 to 1, to read in an
  animation frame.

That is all a style receives: no turn, no name, no command of the call. It fills
a square of any size, which Timon clips. Timon keeps the clicks, the microphone
mark and the call controls. Under reduced motion, Orbit stops turning and only
its light changes.

If the component throws, or once the plugin is removed, the call goes on with
the default sphere.

See [Voice calls](../../public-docs/docs/plugins/voice.md#call-sphere-styles) for
the contract and [Testing](../../public-docs/docs/plugins/testing.md) for
installation on a test instance.
