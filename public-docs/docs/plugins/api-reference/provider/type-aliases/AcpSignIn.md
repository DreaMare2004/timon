
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: AcpSignIn

> **AcpSignIn** = `object`

What an agent's provider writes for a sign-in (`AcpAgentSpec.signIn`): the
command its own CLI offers, by the method ids it announces, and one for when
none of them is known.

## Properties

### byMethod?

> `readonly` `optional` **byMethod?**: `Readonly`\<`Record`\<`string`, `string`\>\>

By `authMethods[].id`, the most precise reading.

***

### fallback

> `readonly` **fallback**: `string`

When none of the announced ids is known.
