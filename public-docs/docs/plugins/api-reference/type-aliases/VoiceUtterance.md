
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceUtterance

> **VoiceUtterance** = `object`

## Properties

### id

> `readonly` **id**: `string`

Unique in the call. For an `answer`, the `requestId` it answers.

***

### kind

> `readonly` **kind**: `"answer"` \| `"note"` \| `"notice"`

`answer`: say it. `note`: know it, say it only if it matters. `notice`: Timon's own words, say them as they are.

***

### text

> `readonly` **text**: `string`
