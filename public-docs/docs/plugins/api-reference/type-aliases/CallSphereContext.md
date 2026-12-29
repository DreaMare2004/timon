
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: CallSphereContext

> **CallSphereContext** = `object`

All a style of the call sphere is given (client API 43): enough to draw,
nothing of who is on the call or of what is said.

## Properties

### activity

> `readonly` **activity**: [`CallActivity`](CallActivity.md)

`hearing`: the person talks. `speaking`: the voice does. `working`: the agent is on a request.

## Methods

### levels()

> **levels**(): `object`

How loud each one is, 0 to 1, already smoothed and on a scale that follows
the voice: a soft one uses the whole range too. Read it in an animation
frame, never into React state. The function stays the same for as long as
the component is mounted.

#### Returns

`object`

##### person

> `readonly` **person**: `number`

##### voice

> `readonly` **voice**: `number`
