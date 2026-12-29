import type { Request } from 'express';
import type { CatalogBackend } from '../../../orchestrator/src/backends/catalog.js';
import type { OverrideAuthority } from '../../../orchestrator/src/users/privileged-overrides.js';
import { refused } from './refusal.js';
import { timon, type Timon } from './timon.js';

export type PilotModel = { backend: string; model: string };
type Choice = 'off' | 'inherit' | PilotModel;

/** Built at the first call: the kit is there once the package runs, not when its files are read. */
const schemas = () => (built ??= buildSchemas(timon.kit.z));
let built: ReturnType<typeof buildSchemas> | undefined;
function buildSchemas(z: Timon['kit']['z']) {
  const model = z.strictObject({ backend: z.string().min(1).max(200), model: z.string().min(1).max(200) });
  const choice = z.union([z.literal('off'), z.literal('inherit'), model]);
  return { choice, body: z.strictObject({ value: choice }) };
}

function preference(ownerId: string): Choice {
  const stored = timon.browser.userBrowserPilotGet(ownerId);
  if (stored) {
    try { return schemas().choice.parse(JSON.parse(stored)); } catch { /* Corrupt preferences cannot opt anyone in. */ }
  }
  return 'off';
}

function eligible(entry: CatalogBackend, ownerId: string, authority: OverrideAuthority): boolean {
  if (!timon.backends.backendRunsMinimalPrompt(entry.id) || !entry.models.length) return false;
  try {
    // A bare id can resolve to a different account. Offer that instance under its own name only.
    return timon.backends.resolveLaunchBackend(entry.id, ownerId).backend === entry.id
      && !timon.identity.llmChoiceRefusal({ backend: entry.id }, authority, 'Browser pilot');
  } catch { return false; }
}

export function pilotSettings(req: Request) {
  if (!timon.identity.isPersonAuth(req.auth) || !req.auth.user) {
    throw refused(timon.kit.apiError('browser_sign_in_required', 'A signed-in account is required.'), 403);
  }
  const ownerId = req.auth.user.id;
  const authority = timon.identity.overrideAuthority(req);
  const backends = timon.backends.backendCatalog().filter((entry) => eligible(entry, ownerId, authority))
    .map(({ id, label, models }) => ({ id, label, models: models.map(({ slug, label, tier }) => ({ slug, label, tier })) }));
  if (req.method === 'POST') {
    const parsed = schemas().body.safeParse(req.body);
    const value = parsed.success ? parsed.data.value : null;
    if (!value || (typeof value === 'object' && !backends.some((entry) =>
      entry.id === value.backend && entry.models.some(({ slug }) => slug === value.model)))) {
      throw refused(timon.kit.apiError('invalid_request', 'Choose an available browser model, inherit or off.'), 400);
    }
    timon.browser.userBrowserPilotSet(ownerId, value === 'off' ? null : JSON.stringify(value));
  }
  return { value: preference(ownerId), backends };
}

export function resolvePilotModel(missionId: string, ownerId: string, authority: OverrideAuthority): PilotModel | null {
  const value = preference(ownerId);
  if (value === 'off') return null;
  const backend = value === 'inherit' ? timon.backends.missionLaunchBackend(missionId) : value.backend;
  if (!backend) return null;
  const entry = timon.backends.catalogBackend(backend);
  if (!entry || !eligible(entry, ownerId, authority)) return null;
  const selected = value === 'inherit'
    ? entry.models.filter((m) => m.tier === 'small').sort((a, b) => (a.presetRank ?? Infinity) - (b.presetRank ?? Infinity))[0]
    : entry.models.find((m) => m.slug === value.model);
  if (!selected || !timon.backends.canAnswerNow(backend)) return null;
  return { backend, model: selected.slug };
}
