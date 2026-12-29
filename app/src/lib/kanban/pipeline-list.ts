/**
 * Reads the Kanban pipelines through the app's same-origin proxy
 * (`app/api/ui/kanban/pipelines`), which forwards the session cookie: the
 * daemon answers with what the signed-in account may see (the built-ins, then
 * its own pipelines).
 */
import { responseErrorMessage } from '@/lib/api-error';
import type { KanbanPipelineView } from './pipeline-types';

const BASE = '/api/ui/kanban/pipelines';

export type Read<T> = { ok: true; value: T } | { ok: false; error: string };

export async function listKanbanPipelines(): Promise<Read<KanbanPipelineView[]>> {
  try {
    const res = await fetch(BASE, { cache: 'no-store' });
    if (!res.ok) return { ok: false, error: await responseErrorMessage(res) };
    const body = (await res.json()) as { pipelines?: KanbanPipelineView[] };
    return { ok: true, value: Array.isArray(body.pipelines) ? body.pipelines : [] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
