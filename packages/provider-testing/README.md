# @timon-ai/provider-testing

The conformance bench for Timon provider and dictation plugins: the checks Timon
applies to its own providers, run on your dialect from a recorded transcript, with
no CLI, no account and no network.

**A test-only package.** Add it to the development dependencies of your plugin's
tests, never to its dependencies, and never ship it with the plugin. Your plugin
is written against [`@timon-ai/sdk`](../sdk) (MIT) alone: the provider runtime
reaches it through `ctx.provider.runtime` once Timon loads it.

## Licence

This package is licensed under **AGPL-3.0-only, with the plugin exception** (see
[`LICENSE`](LICENSE) and [`LICENSING.md`](../../LICENSING.md)). It carries a copy
of the daemon's provider runtime (session engine, codecs, the ACP client) so that
your tests drive your dialect the way the daemon does, and that code is part of
Timon. Running it in your tests does not make your plugin a work based on Timon;
shipping it inside the plugin would.

## Use

```js
import { test } from 'node:test'
import { createProviderContext, defineConformanceTests, dialectConformance, loadTranscript } from '@timon-ai/provider-testing'
import { apply } from '../lib/index.js'

const ctx = createProviderContext()          // a stand-in ctx, with a copy of the daemon's runtime
apply(ctx)                                   // your plugin registers its dialect, as in Timon
defineConformanceTests(test, dialectConformance(ctx.registered.dialect('my-llm'), { id: 'my-llm' }, {
  transcript: loadTranscript('test/fixtures/turn.jsonl'),   // recorded from the real CLI
  sessionId: 'abc-123', cmd: 'my-cli', model: 'my-model-1',
}, { cwd: process.cwd() }))
```

`dictationEngineChecks` holds the same bench for a dictation engine. The
examples under [`examples/`](../../examples) (`plugin-provider`,
`plugin-provider-cursor`, `plugin-remote-backend`, `plugin-dictation`) each run it
in `test/conformance.test.mjs`.

## Build

The package is not on the public npm registry yet. From a checkout of the
repository, with `orchestrator/node_modules` installed:

```bash
npm run build             # dist/, with the repository's TypeScript compiler
npm run verify-consumer   # stages it with the SDK in a project outside the repository and runs the examples' tests
npm pack
```
