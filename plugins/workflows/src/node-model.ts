import { thinkingBarFor, thinkingValues, type BackendCatalog, type ModelPick } from '@timon/system';

/**
 * What a pick writes on an agent node: both halves, or none for "inherit"
 * (the referenced agent's pair, else the pilot's). The thinking setting
 * follows the model: kept when the new model knows it, dropped otherwise.
 */
export function nodeModelPatch(catalog: BackendCatalog, effort: unknown, next: ModelPick | null): Record<string, unknown> {
  if (!next) return { backend: undefined, model: undefined, reasoningEffort: undefined };
  const kept = typeof effort === 'string' && thinkingValues(thinkingBarFor(catalog, next.backend, next.model)).includes(effort);
  return { backend: next.backend, model: next.model, reasoningEffort: kept ? effort : undefined };
}
