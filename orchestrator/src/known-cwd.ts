/**
 * The folders Timon already works in: an agent's, or a task's worktree. A
 * terminal opens nowhere else, since the path comes from a client.
 */
import { existsSync, realpathSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { listAgents } from './agent.js';
import { dbApi } from './db.js';

/** Canonical form of a path for comparison: absolute, symlinks resolved
 *  when the folder exists (a worktree may live under a link), without a trailing
 *  slash. Returns null for anything that is not a usable absolute path. */
function canon(p: string | null | undefined): string | null {
  if (typeof p !== 'string') return null;
  const trimmed = p.trim();
  if (!trimmed || trimmed.includes('\0')) return null;
  const abs = resolvePath(trimmed);
  try {
    return existsSync(abs) ? realpathSync(abs) : abs;
  } catch {
    return abs;
  }
}

/** Does the path match an agent's cwd or a task's worktree? */
export function isKnownCwd(cwd: string): boolean {
  const target = canon(cwd);
  if (!target) return false;

  try {
    for (const a of listAgents()) {
      if (canon(a.cwd) === target) return true;
    }
  } catch {
    /* agents folder unreadable: carry on with the tasks */
  }

  try {
    for (const t of dbApi.listTasks()) {
      if (canon(t.worktree_path) === target) return true;
    }
  } catch {
    /* database unavailable: refused by default */
  }
  return false;
}
