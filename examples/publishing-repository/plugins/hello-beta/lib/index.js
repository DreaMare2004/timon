export const name = 'hello-beta'
export const inject = ['settings']

/** @param {import('@timon-ai/sdk').PluginContext} ctx */
export function apply(ctx) {
  const router = ctx.router()
  router.get('/hello', (_request, response) => {
    response.json({
      plugin: ctx.id,
      greeting: ctx.settings.get('greeting') ?? 'Hello from a plugin',
    })
  })
}
