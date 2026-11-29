/**
 * Writes into another project's folder, as the daemon reports them
 * (`orchestrator/src/cross-project-writes.ts`): on a permission card
 * (`cross_project`), in a refusal event and on a mission row
 * (`project_writes`). Re-read defensively: the payloads come back from
 * persisted events and from daemons of any version.
 */

/** One file or folder a call would write in another project. */
export type CrossProjectTarget = { project: string; path: string };

/** What a mission wrote into one other project. */
export type ProjectWriteSummary = { project: string; writes: number; lastPath: string };

const MAX_ITEMS = 20;

function text(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= max ? value : null;
}

/** The targets of a `cross_project` list; empty when absent or malformed. */
export function crossProjectTargetsOf(raw: unknown): CrossProjectTarget[] {
  if (!Array.isArray(raw)) return [];
  const out: CrossProjectTarget[] = [];
  for (const item of raw.slice(0, MAX_ITEMS)) {
    if (!item || typeof item !== 'object') continue;
    const project = text((item as Record<string, unknown>).project, 200);
    const path = text((item as Record<string, unknown>).path, 4096);
    if (project && path) out.push({ project, path });
  }
  return out;
}

/** The `project_writes` of a missions API row; empty from a daemon that predates them. */
export function projectWritesOf(raw: unknown): ProjectWriteSummary[] {
  if (!Array.isArray(raw)) return [];
  const out: ProjectWriteSummary[] = [];
  for (const item of raw.slice(0, MAX_ITEMS)) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const project = text(row.project, 200);
    if (!project) continue;
    const writes = typeof row.writes === 'number' && Number.isFinite(row.writes) && row.writes > 0 ? Math.floor(row.writes) : 1;
    out.push({ project, writes, lastPath: text(row.last_path, 4096) ?? '' });
  }
  return out;
}

/** The distinct projects of a target list, in order. */
export function projectsOf(targets: readonly CrossProjectTarget[]): string[] {
  return [...new Set(targets.map((t) => t.project))];
}
