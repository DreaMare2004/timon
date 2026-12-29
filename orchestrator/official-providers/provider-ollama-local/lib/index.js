// @ts-check
import { manifestBackend } from './manifest.js'
import manifest from '../package.json' with { type: 'json' }

// The host resolves the server binary even when it is stopped. The CLI
// actually running the agent still comes from the Responses dialect.
const localUrl = 'http://127.0.0.1:11434/v1'

/** @type {import('@timon-ai/sdk/provider').BackendProfile} */
export const OLLAMA_LOCAL_PROFILE = {
  id: 'ollama-local',
  dialect: 'codex',
  label: 'Ollama',
  vendor: 'Ollama',
  brand: 'ollama',
  custom: true,
  requiredBinary: manifest.timon.provider.binaries[0].name,
  credentialDirs: manifestBackend('ollama-local').credentialDirs,
  // The Responses client requires an environment variable even on a keyless endpoint.
  env: { OLLAMA_LOCAL_TOKEN: 'not-needed' },
  providerConfig: {
    id: 'timon-ollama-local', name: 'Ollama', baseUrl: localUrl,
    envKey: 'OLLAMA_LOCAL_TOKEN', wireApi: 'responses',
  },
  modelsEndpoint: { url: localUrl + '/models', format: 'openai' },
  models: [],
  defaultModel: null,
}

export const name = 'provider-ollama-local'

/** @param {import('@timon-ai/sdk/provider').ProviderPluginContext} ctx */
export function apply(ctx) {
  ctx.provider.registerProductProfile(OLLAMA_LOCAL_PROFILE)
}
