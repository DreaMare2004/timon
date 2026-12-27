
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceEngineEvent

> **VoiceEngineEvent** = \{ `endMs?`: `number`; `final`: `boolean`; `startMs?`: `number`; `text`: `string`; `turnId`: `string`; `type`: `"heard"`; \} \| \{ `endMs?`: `number`; `final`: `boolean`; `startMs?`: `number`; `text`: `string`; `turnId`: `string`; `type`: `"spoken"`; \} \| \{ `requestId`: `string`; `text`: `string` \| `null`; `type`: `"request"`; \} \| \{ `active`: `boolean`; `type`: `"person-speaking"`; \} \| \{ `active`: `boolean`; `type`: `"voice-speaking"`; \} \| \{ `type`: `"interrupted"`; \} \| \{ `type`: `"reconnecting"`; \} \| \{ `type`: `"connected"`; \} \| \{ `code`: [`VoiceErrorCode`](VoiceErrorCode.md); `fatal`: `boolean`; `message`: `string`; `type`: `"error"`; \} \| \{ `reason`: `"service"` \| `"limit"` \| `"idle"` \| `"error"`; `type`: `"ended"`; \}

## Union Members

### Type Literal

\{ `endMs?`: `number`; `final`: `boolean`; `startMs?`: `number`; `text`: `string`; `turnId`: `string`; `type`: `"heard"`; \}

What the person said. The same `turnId` replaces the previous text until `final`.

***

### Type Literal

\{ `endMs?`: `number`; `final`: `boolean`; `startMs?`: `number`; `text`: `string`; `turnId`: `string`; `type`: `"spoken"`; \}

What the voice said, as it was said.

***

### Type Literal

\{ `requestId`: `string`; `text`: `string` \| `null`; `type`: `"request"`; \}

The person asked for work. `text: null` when the service only says "now":
the call then sends the turns heard since the last request.

***

### Type Literal

\{ `active`: `boolean`; `type`: `"person-speaking"`; \}

***

### Type Literal

\{ `active`: `boolean`; `type`: `"voice-speaking"`; \}

***

### Type Literal

\{ `type`: `"interrupted"`; \}

The person cut the voice. The engine already stopped feeding `output`.

***

### Type Literal

\{ `type`: `"reconnecting"`; \}

The link is lost and the engine is restoring it by itself.

***

### Type Literal

\{ `type`: `"connected"`; \}

***

### Type Literal

\{ `code`: [`VoiceErrorCode`](VoiceErrorCode.md); `fatal`: `boolean`; `message`: `string`; `type`: `"error"`; \}

***

### Type Literal

\{ `reason`: `"service"` \| `"limit"` \| `"idle"` \| `"error"`; `type`: `"ended"`; \}

Last event. Never sent in answer to `stop()`.
