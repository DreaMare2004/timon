import { realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { dbApi, type TaskRow } from './db.js';
import { repositoryDirectory } from './task-git.js';

function canonicalPath(path: string): string {
  try { return realpathSync.native(path); } catch { return resolve(path); }
}

function insideProject(cwd: string, projectCwd: string): boolean {
  const projectPath = canonicalPath(projectCwd);
  const workingPath = canonicalPath(cwd);
  const projectRepo = repositoryDirectory(projectPath);
  const workingRepo = repositoryDirectory(workingPath);
  if (projectRepo || workingRepo) {
    return projectRepo !== null && workingRepo !== null
      && canonicalPath(projectRepo) === canonicalPath(workingRepo);
  }
  const projectPrefix = projectPath.endsWith(sep) ? projectPath : projectPath + sep;
  return workingPath === projectPath || workingPath.startsWith(projectPrefix);
}

/** A registered project must agree with the checkout before its roles can use it. */
export function taskWorkspaceRefusal(
  task: Pick<TaskRow, 'project' | 'agent_name'>,
  cwd: string | null,
  source: 'agent' | 'worktree' = 'agent',
): string | null {
  if (!task.project) return null;
  const projectCwd = dbApi.getProjectRow(task.project)?.cwd;
  if (!projectCwd || (typeof cwd === 'string' && cwd && insideProject(cwd, projectCwd))) return null;
  if (source === 'worktree') {
    return `The task's worktree belongs to a different workspace than project "${task.project}". Use work from that project, then retry.`;
  }
  return `Agent "${task.agent_name}" does not have a working directory in project "${task.project}". Assign an agent that works in that project.`;
}
