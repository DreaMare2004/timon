
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceMicrophone

> **VoiceMicrophone** = `object`

The microphone Timon opened. An engine never calls `getUserMedia`.

## Properties

### stream

> `readonly` **stream**: `MediaStream`

For a WebRTC engine. The tracks stay Timon's: muted or stopped here, silent everywhere.

## Methods

### onPcm()

> **onPcm**(`listener`): () => `void`

16 kHz mono Float32, about 100 ms per call. Returns the way out.

#### Parameters

##### listener

(`pcm`) => `void`

#### Returns

() => `void`
