import { egressFingerprint, hostMatches } from '../audio/destination';
import { readCallDecl, type Declaration, type EngineKind, type EngineRef } from './declaration';

type Source = { id: string; state: string; label?: string | null; client: unknown; voice?: unknown; speech?: unknown };
const declarations = new Map<string, Record<EngineKind, Declaration[]>>();
const labels = new Map<string, string>();
const listeners = new Set<() => void>();

export function recordCallDeclarations(plugins: readonly Source[]) {
  declarations.clear();
  labels.clear();
  for (const plugin of plugins) {
    if (plugin.state !== 'active' || !plugin.client) continue;
    if (plugin.label) labels.set(plugin.id, plugin.label);
    declarations.set(plugin.id, {
      voice: readCallDecl('voice', plugin.voice),
      speech: readCallDecl('speech', plugin.speech),
    });
  }
  for (const listener of listeners) listener();
}

export function subscribeCallDeclarations(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function callDestination(kind: EngineKind, ref: EngineRef): Declaration | null {
  const entry = declarations.get(ref.pluginId)?.[kind].find(e => e.id === ref.engineId);
  return entry ? structuredClone(entry) : null;
}

/** The plugin's gallery label, else its id. */
export function callPluginLabel(pluginId: string): string {
  return labels.get(pluginId) ?? pluginId;
}

/** Who receives the voice, in the manifest's words: never a name the engine gives itself. */
export function callServiceName(kind: EngineKind, ref: EngineRef): string {
  const decl = callDestination(kind, ref);
  if (decl?.webrtc) return decl.webrtc;
  return Array.isArray(decl?.egress) ? decl.egress.join(', ') : callPluginLabel(ref.pluginId);
}

export function fingerprint(decl: Declaration) {
  return JSON.stringify([decl.runtime, egressFingerprint(decl.egress), decl.webrtc, decl.context]);
}

export function callPluginDeclaringHost(host: string) {
  for (const [id, blocks] of declarations) {
    for (const engine of [...blocks.voice, ...blocks.speech]) {
      if (engine.runtime === 'page' && Array.isArray(engine.egress) && engine.egress.some(h => hostMatches(h, host))) return id;
    }
  }
  return null;
}
