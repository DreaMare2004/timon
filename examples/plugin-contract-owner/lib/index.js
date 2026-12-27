/**
 * Template of a plugin that owns a contract other plugins implement.
 *
 *   1. define  `ctx.contracts.define`        names the contract, its operations
 *              and the schemas of a request and of a reply
 *   2. list    `ctx.contracts.implementers`  the plugins that implement it, for
 *              the account of the request
 *   3. call    `ctx.contracts.call`          one operation of the one chosen
 *
 * This plugin names no implementer: they name the contract in their manifest.
 */
export const name = 'contract-owner-example'

/** Status for each code a contract call fails with (`PluginContractErrorCode`). */
const STATUS = new Map([
  ['invalid', 400], ['forbidden', 403], ['not_found', 404], ['busy', 429],
  ['failed', 502], ['unloaded', 503], ['timeout', 504],
])

/** A request and a reply are both `{ text }`. A Zod schema fits here too. */
const textSchema = {
  /** @param {unknown} value */
  parse(value) {
    if (typeof value !== 'object' || value === null || !('text' in value) || typeof value.text !== 'string') {
      throw new Error('expected { text: string }')
    }
    return { text: value.text }
  },
}

/** @param {import('@timon-ai/sdk').PluginContext} ctx */
export function apply(ctx) {
  // The full name implementers list in their manifest: `contract-owner-example:codec@1`.
  const contract = `${ctx.id}:codec@1`
  ctx.contracts.define({
    name: 'codec',
    version: 1,
    operations: ['encode', 'decode'],
    requestSchema: textSchema,
    replySchema: textSchema,
    timeoutMs: 10_000,
  })

  const router = ctx.router()

  /** @param {(request: import('express').Request) => Promise<unknown>} handler */
  const answer = (handler) => async (
    /** @type {import('express').Request} */ request,
    /** @type {import('express').Response} */ response,
  ) => {
    try {
      response.json(await handler(request))
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? String(error.code) : ''
      const status = STATUS.get(code)
      if (!status) throw error
      response.status(status).json({ error: code })
    }
  }

  // Who can be chosen now. The list changes as plugins come and go.
  router.get('/implementers', answer(async () => ({ implementers: await ctx.contracts.implementers(contract) })))

  // Calls exactly the implementer named. If it is gone the call fails: choosing another one is up to the caller.
  router.post('/call', answer(async (request) => {
    const { implementer, operation, text } = request.body ?? {}
    return ctx.contracts.call(contract, implementer, operation, { text })
  }))
}
