/**
 * System area `git`: the repository of a project, as the daemon reads and moves
 * it. Tasks, missions and the release of worktrees use the same functions.
 */
import { invalidateGitReads } from '../git-read-cache.js';
import { checkRemoteUrl, REMOTE_URL_MAX, REMOTE_URL_MESSAGES } from '../git-remote-url.js';
import { GIT_LOG_MAX, GitNoAnswerError, gitCheckout, gitDashboard, gitDeleteBranch, gitInfo, gitLog, gitWorktrees, validBranchName } from '../git.js';
import { addRemote, createRemote, fetch as fetchRemote, getStatus as remoteStatus, listRemotes, push as pushRemote, removeRemote, setRemoteUrl } from '../gitremote.js';
import { discoverRepos, REPO_PATH, resolveRepoCwd } from '../project-repos.js';
import { readMeta } from '../projects.js';

export function open() {
  return {
    GIT_LOG_MAX, GitNoAnswerError, gitCheckout, gitDashboard, gitDeleteBranch, gitInfo, gitLog, gitWorktrees, validBranchName,
    addRemote, createRemote, fetchRemote, remoteStatus, listRemotes, pushRemote, removeRemote, setRemoteUrl,
    checkRemoteUrl, REMOTE_URL_MAX, REMOTE_URL_MESSAGES,
    /** The repositories a project folder holds, and the folder of one of them. */
    discoverRepos, REPO_PATH, resolveRepoCwd,
    /** The next read asks git again. */
    invalidateGitReads,
    /** The folder a project is registered with; `null` without one. */
    projectCwd(slug: string): string | null {
      try { return readMeta(slug).cwd || null; } catch { return null; }
    },
  };
}
