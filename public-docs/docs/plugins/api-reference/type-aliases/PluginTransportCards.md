
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginTransportCards

> **PluginTransportCards** = `object`

The HTML cards a transport can send (API 42), with the limits of its platform.
Timon keeps a card over one of them and tells the person its title instead.
What the transport adds to a page comes out of these numbers: declare less.

## Properties

### guide?

> `optional` **guide?**: `string`

What an agent must know to write a card this platform can draw: its
sandbox, what a tap may hand over, where cards go. 2000 characters at most.
Given to the agent with each turn that comes through this transport.

***

### maxCompressedBytes?

> `optional` **maxCompressedBytes?**: `number`

Bytes of the HTML once compressed with zlib at level 9, when the platform bounds that too.

***

### maxHtmlBytes

> **maxHtmlBytes**: `number`

UTF-8 bytes of the HTML.
