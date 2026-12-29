/**
 * What the detail window of a pull request reads from the daemon
 * (`GET /api/projects/:slug/pull-requests/:number`, `pull-request-page.ts`),
 * and the little logic it keeps out of the component: the diff cut by file,
 * the addresses it may link to, the duration of a check, and the markdown of
 * a text written on the forge.
 *
 * Every text of the page was written by someone on GitHub: React escapes it,
 * and the markdown is rendered without raw HTML.
 */

import type {
  CheckLog, PageCheckStatus as CheckStatus, PageCheck, PageComment, PageReview, PageThread, PageTimelineItem, PullRequestPage, PageRead as Read,
} from '@timon/system';
import { apiErrorMessage } from '@timon/ui';

export { forgeMarkdownHtml } from '@timon/system';

export type {
  CheckLog, PageCheckStatus as CheckStatus, ForgeLabel, IssueReference, PageCheck, PageComment, PageCommit, PageEvent, PageFile, PageForcePushEvent, PageLabelEvent,
  PageReaction, PageReview, PageThread, PageThreadComment, PageTimelineItem, PullRequestPage, PullState, ReactionContent, PageRead as Read, PageReviewState as ReviewState,
} from '@timon/system';

/** A comment or a review: what the conversation tab counts. */
export const isPageText = (item: PageTimelineItem): item is PageComment | PageReview =>
  item.kind === 'comment' || item.kind === 'review';

const pagePath = (slug: string, number: number) =>
  `/api/ui/projects/${encodeURIComponent(slug)}/pull-requests/${number}`;

async function readJson<T>(url: string, pick: (json: Record<string, unknown>) => T | null): Promise<Read<T>> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    const json = await res.json().catch(() => ({})) as Record<string, unknown>;
    const value = res.ok ? pick(json) : null;
    return value === null ? { ok: false, message: apiErrorMessage(json, { status: res.status }) } : { ok: true, value };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }
}

/** The page; `updated` is the pull request's last change as the list shows
 *  it, so a page cached before it is read again. */
export function getPullRequestPage(
  slug: string, number: number, opts: { fresh?: boolean; updated?: string } = {},
): Promise<Read<PullRequestPage>> {
  const query = new URLSearchParams();
  if (opts.fresh) query.set('fresh', '1');
  if (opts.updated) query.set('updated', opts.updated);
  const suffix = query.toString() ? `?${query}` : '';
  return readJson(`${pagePath(slug, number)}${suffix}`, (json) => (json.pull && typeof json.pull === 'object' ? json.pull as PullRequestPage : null));
}

export function getCheckLog(slug: string, number: number, checkUrl: string): Promise<Read<CheckLog>> {
  return readJson(
    `${pagePath(slug, number)}/check-log?${new URLSearchParams({ url: checkUrl })}`,
    (json) => (json.log && typeof json.log === 'object' ? json.log as CheckLog : null),
  );
}

export function getPullRequestDiff(slug: string, number: number): Promise<Read<{ diff: string; truncated: boolean }>> {
  return readJson(`${pagePath(slug, number)}/diff`, (json) => (
    typeof json.diff === 'string' ? { diff: json.diff, truncated: json.truncated === true } : null
  ));
}

const GITHUB_HOST = /^(?:[a-z0-9-]+\.)*(?:github\.com|githubusercontent\.com)$/i;

/** `url` when it is an https address on a GitHub host; null otherwise. The
 *  daemon filters them already: the window does not take it on trust. */
export function forgeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && GITHUB_HOST.test(parsed.hostname) ? url : null;
  } catch {
    return null;
  }
}

const AVATAR_PREFIX = 'https://avatars.githubusercontent.com/';

/**
 * Where the window loads a person's picture from: the daemon's copy
 * (`/api/forge/avatar`), never GitHub itself, which the app's content policy
 * refuses anyway. Null for an address of another host: the daemon would
 * refuse it, the initial stays.
 */
export function forgeAvatarSrc(url: string | null | undefined): string | null {
  if (typeof url !== 'string' || !url.startsWith(AVATAR_PREFIX) || url.length > 500) return null;
  return `/api/ui/forge-avatar?${new URLSearchParams({ url })}`;
}

/** The picture address of `login` on the page, if it carries one. */
export function avatarOf(avatars: Readonly<Record<string, string>> | undefined, login: string | null): string | null {
  if (!avatars || !login || !Object.hasOwn(avatars, login)) return null;
  return forgeAvatarSrc(avatars[login]);
}

/** The patch of each file of a unified diff, keyed by its path (the new one
 *  for a rename, the old one for a deletion). */
export function splitDiffByFile(diff: string): Map<string, string> {
  const files = new Map<string, string>();
  let path: string | null = null;
  let lines: string[] = [];
  const flush = () => { if (path !== null) files.set(path, lines.join('\n')); };
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      flush();
      const m = / b\/(.+)$/.exec(line);
      path = m?.[1] ?? null;
      lines = [line];
      continue;
    }
    // `+++ b/<path>` names the file when the header's path is ambiguous
    // (a space in a name); `/dev/null` is a deletion, which keeps the header's.
    if (line.startsWith('+++ b/')) path = line.slice('+++ b/'.length);
    lines.push(line);
  }
  flush();
  return files;
}

/** How long a finished check ran, in seconds, or null. */
export function checkSeconds(check: PageCheck): number | null {
  if (!check.startedAt || !check.completedAt) return null;
  const ms = Date.parse(check.completedAt) - Date.parse(check.startedAt);
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 1000) : null;
}

/**
 * Where each review thread of a file sits in its patch: under the line whose
 * number in the new file is the thread's line. A thread on lines that changed
 * since (`outdated`), on a line the patch does not show, or without a line is
 * left `unplaced`: the window lists it under the file.
 */
export function placeThreads(
  lines: readonly string[], threads: readonly PageThread[],
): { at: Map<number, PageThread[]>; unplaced: PageThread[] } {
  const byLine = new Map<number, number>();
  let next: number | null = null;
  lines.forEach((line, i) => {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) { next = Number(hunk[1]); return; }
    if (next === null || line.startsWith('-') || line.startsWith('\\')) return;
    byLine.set(next, i);
    next += 1;
  });
  const at = new Map<number, PageThread[]>();
  const unplaced: PageThread[] = [];
  for (const thread of threads) {
    const index = !thread.outdated && thread.line !== null ? byLine.get(thread.line) : undefined;
    if (index === undefined) { unplaced.push(thread); continue; }
    at.set(index, [...(at.get(index) ?? []), thread]);
  }
  return { at, unplaced };
}

/** How many checks of a pull request stand in each state. */
export function checkCounts(checks: readonly PageCheck[]): Record<CheckStatus, number> {
  const counts: Record<CheckStatus, number> = { fail: 0, pending: 0, pass: 0, skipped: 0 };
  for (const c of checks) counts[c.status] += 1;
  return counts;
}

/** Where a pull request stands against its base, as the box under its conversation says it. */
export type MergeState = 'merged' | 'closed' | 'draft' | 'conflict' | 'behind' | 'blocked' | 'ready' | 'unknown';

/**
 * GitHub's merge state, read for a person: a conflict wins over everything
 * open, `unstable` (a check that is not required failed) still merges, and
 * `unknown` is GitHub still computing.
 */
export function mergeState(page: Pick<PullRequestPage, 'state' | 'isDraft' | 'mergeable' | 'mergeStateStatus'>): MergeState {
  if (page.state !== 'open') return page.state;
  if (page.isDraft) return 'draft';
  if (page.mergeable === 'conflicting' || page.mergeStateStatus === 'dirty') return 'conflict';
  if (page.mergeStateStatus === 'behind') return 'behind';
  if (page.mergeStateStatus === 'blocked') return 'blocked';
  if (['clean', 'has_hooks', 'unstable'].includes(page.mergeStateStatus)) return 'ready';
  return 'unknown';
}
