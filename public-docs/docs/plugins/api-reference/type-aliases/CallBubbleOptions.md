
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: CallBubbleOptions

> **CallBubbleOptions** = `object`

What a `call.bubble` registration says of itself.

## Properties

### frame?

> `readonly` `optional` **frame?**: `"window"` \| `"none"`

`window` (default): Timon gives the component a small window with its own
bar on top.
`none`: the component draws a round figure alone, in a square Timon moves
and resizes. The pointer, the name and the buttons are Timon's, and the
component is not mounted once the call is over.
