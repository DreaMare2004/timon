/**
 * Template of a plugin that implements a contract another plugin owns.
 *
 * The manifest names the contract in `implements` and its owner in `requires`.
 * Timon checks the request and the reply against the owner's schemas, and runs
 * the handler for the account in `context.identity`.
 */
export const name = 'contract-implementer-example'

const CONTRACT = 'contract-owner-example:codec@1'

/** @param {import('@timon-ai/sdk').PluginContext} ctx */
export function apply(ctx) {
  ctx.contracts.implement(CONTRACT, (context, request) => {
    // The shape `codec@1` promises: the owner's `requestSchema` already passed.
    const { text } = /** @type {{ text: string }} */ (request)
    // Longer work passes `context.signal` on: it aborts on a timeout or an unload.
    switch (context.operation) {
      case 'encode': return { text: Buffer.from(text, 'utf8').toString('base64') }
      case 'decode': return { text: Buffer.from(text, 'base64').toString('utf8') }
      // The owner only learns that the call failed; this message goes to Timon's log.
      default: throw new Error(`unknown operation ${context.operation}`)
    }
  })
}
