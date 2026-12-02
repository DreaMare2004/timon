/**
 * The "To do" band of the Projects view, its grouped actions, and the order
 * and layout a person picks for the page. Pure, so the counts, the sort and
 * the run of a grouped action read and test without a screen.
 *
 * The band adds up the problems `project-health.ts` reads on every project:
 * one box per kind of problem, shown only when at least one project has it.
 * A box filters the page on its projects; some kinds then offer one gesture
 * for all of them. Nothing here ever pushes to a repository: a push stays a
 * gesture confirmed on its own project.
 */

import { compareText } from '@/lib/intl';
import type { ProblemKind, ProjectProblem, ProjectReading } from './project-health';

/** The boxes, in the order the band shows them. */
export const BAND_ORDER: readonly ProblemKind[] = [
  'watcher-stopped',
  'git-push',
  'commands',
  'never-indexed',
  'git-unpublished',
  'docker-stopped',
];

export type BandBox = {
  kind: ProblemKind;
  /** The projects that have the problem, in the order they came in. */
  slugs: string[];
  /** What their problems count together: commits to push, commands waiting, containers down. */
  total: number;
};

export function buildTodoBand(entries: readonly { slug: string; problems: readonly ProjectProblem[] }[]): BandBox[] {
  const boxes = new Map<ProblemKind, BandBox>();
  for (const { slug, problems } of entries) {
    for (const problem of problems) {
      const box = boxes.get(problem.kind);
      if (box) {
        box.slugs.push(slug);
        box.total += problem.count;
      } else {
        boxes.set(problem.kind, { kind: problem.kind, slugs: [slug], total: problem.count });
      }
    }
  }
  return BAND_ORDER.flatMap((kind) => {
    const box = boxes.get(kind);
    return box && box.slugs.length > 0 ? [box] : [];
  });
}

/**
 * What a box offers for all its projects at once: a route called project by
 * project, a page to open, or nothing (the box only filters). The branches to
 * push and the projects never published get nothing on purpose: each one is
 * confirmed on its own project.
 */
export type BulkAction =
  | { kind: 'run'; step: BulkStep }
  | { kind: 'open'; href: string }
  | null;

/** A route the grid calls for each project, under `/api/ui/<service>/<slug>/<action>`. */
export type BulkStep = { service: 'grepai' | 'docker'; action: 'start' | 'init' };

export const COMMAND_QUEUE_HREF = '/notifications';

export function bulkActionOf(kind: ProblemKind): BulkAction {
  switch (kind) {
    case 'watcher-stopped': return { kind: 'run', step: { service: 'grepai', action: 'start' } };
    case 'never-indexed': return { kind: 'run', step: { service: 'grepai', action: 'init' } };
    case 'docker-stopped': return { kind: 'run', step: { service: 'docker', action: 'start' } };
    case 'commands': return { kind: 'open', href: COMMAND_QUEUE_HREF };
    case 'git-push':
    case 'git-unpublished':
      return null;
  }
}

export type BulkFailure = { slug: string; error: string };

export type BulkProgress = {
  /** Projects the action was asked for. */
  total: number;
  /** Projects already answered, successes and failures together. */
  done: number;
  failures: BulkFailure[];
  running: boolean;
};

/**
 * Runs one step per project, one project after the other: a stopped watcher
 * restarted or a stack started is a process launched on the machine, and
 * launching them all at once would load it for nothing. A failure does not
 * stop the run; it is reported with its project.
 */
export async function runBulk(
  slugs: readonly string[],
  step: (slug: string) => Promise<void>,
  onProgress: (progress: BulkProgress) => void,
): Promise<BulkProgress> {
  const failures: BulkFailure[] = [];
  let done = 0;
  onProgress({ total: slugs.length, done, failures: [], running: true });
  for (const slug of slugs) {
    try {
      await step(slug);
    } catch (e) {
      failures.push({ slug, error: e instanceof Error ? e.message : String(e) });
    }
    done += 1;
    onProgress({ total: slugs.length, done, failures: [...failures], running: done < slugs.length });
  }
  const last = { total: slugs.length, done, failures, running: false };
  onProgress(last);
  return last;
}

/* ── Sort and layout ───────────────────────────────────────────────────── */

export const SORT_MODES = ['activity', 'urgency', 'name'] as const;
export type SortMode = typeof SORT_MODES[number];

export const LAYOUTS = ['cards', 'list'] as const;
export type Layout = typeof LAYOUTS[number];

export const SORT_STORAGE_KEY = 'timon.agents-grid.sort';
export const LAYOUT_STORAGE_KEY = 'timon.agents-grid.layout';

export function parseSortMode(raw: string | null | undefined): SortMode {
  return (SORT_MODES as readonly string[]).includes(raw ?? '') ? raw as SortMode : 'activity';
}

export function parseLayout(raw: string | null | undefined): Layout {
  return (LAYOUTS as readonly string[]).includes(raw ?? '') ? raw as Layout : 'cards';
}

/** What the sort reads of a project. */
export type Sortable = {
  name: string;
  /** Live state rank of its agents: what waits for a person first. */
  rank: number;
  /** Last activity, epoch ms; 0 when none is known. */
  at: number;
  reading: Pick<ProjectReading, 'health' | 'problems'>;
};

const HEALTH_RANK: Record<ProjectReading['health'], number> = { alert: 3, warn: 2, ok: 1, idle: 0 };

function byActivity(a: Sortable, b: Sortable): number {
  return b.rank - a.rank || b.at - a.at || compareText(a.name, b.name);
}

/**
 * Activity: what an agent waits on, then the most recent work. Urgency: what
 * needs a gesture now, then what has the most problems, then activity. Name:
 * alphabetical, in the reader's language.
 */
export function compareProjects(mode: SortMode, a: Sortable, b: Sortable): number {
  if (mode === 'name') return compareText(a.name, b.name) || byActivity(a, b);
  if (mode === 'urgency') {
    return HEALTH_RANK[b.reading.health] - HEALTH_RANK[a.reading.health]
      || b.reading.problems.length - a.reading.problems.length
      || byActivity(a, b);
  }
  return byActivity(a, b);
}
