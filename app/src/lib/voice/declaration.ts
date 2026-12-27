import { ENGINE_ID_RE, MAX_ENGINES, readEgress } from '../audio/declaration';
import { record } from '../audio/contract';
import type { DictationEngineDecl } from '../dictation/declaration';

export type EngineKind = 'voice' | 'speech';
export type EngineRef = { readonly pluginId: string; readonly engineId: string };
export type Declaration = DictationEngineDecl & { webrtc?: string; context?: 'history' };

export function readCallDecl(kind: EngineKind, value: unknown): Declaration[] {
  const list = record(value)?.engines;
  if (!Array.isArray(list) || list.length > MAX_ENGINES) return [];
  const engines: Declaration[] = [];
  for (const raw of list) {
    const e = record(raw);
    if (!e || Object.keys(e).some(key => !['id', 'runtime', 'egress', 'webrtc', 'context'].includes(key))) return [];
    const { id, runtime, webrtc, context } = e;
    const egress = readEgress(e.egress);
    if (typeof id !== 'string' || !ENGINE_ID_RE.test(id) || engines.some(item => item.id === id)) return [];
    if (!egress || (runtime !== 'page' && runtime !== 'daemon')) return [];
    if (webrtc !== undefined && (typeof webrtc !== 'string' || !webrtc.trim() || webrtc.length > 80 || /[\x00-\x1f\x7f]/.test(webrtc))) return [];
    if (egress === 'none' && (webrtc || runtime === 'daemon')) return [];
    if (context !== undefined && (context !== 'history' || kind !== 'voice')) return [];
    engines.push({ id, runtime, egress, webrtc, context });
  }
  return engines;
}
