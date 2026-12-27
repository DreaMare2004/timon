/**
 * The git line of a project (`project.signal`):
 * the branch and its state on one row, then push, fetch, publish and the way
 * to the repository. Nothing for a folder that is not a repository.
 */

import { Fragment, createElement, useEffect, useState, type ReactElement } from 'react';
import { CloudUpload, ExternalLink, GitBranch, RefreshCw, Upload } from 'lucide-react';
import { responseErrorText, setGitRemote, toast, useAccess, useGit, type GitRemote } from '@timon/system';
import { BrandMark, ProjectSignalAction, ProjectSignalLine, useProjectSignal } from '@timon/ui';
import { gitDetail, gitLineText, gitProblems, gitTone, hasRemote } from './git-readings.js';
import { GitRemoteCreateDialog, type CreateRemoteOptions } from './git-remote-create-dialog.js';
import { t } from './strings.js';

type GitAction = 'push' | 'fetch' | 'create-remote';

/** Posts a git gesture; the route answers with the repository's new state, shown at once. */
async function runGitAction(slug: string, action: GitAction, body: unknown = {}): Promise<void> {
  const response = await fetch(`/api/ui/git-remote/${encodeURIComponent(slug)}/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = (await response.json().catch(() => ({}))) as { git?: GitRemote; error?: string };
  if (!response.ok) throw new Error(responseErrorText(j, `HTTP ${response.status}`));
  if (j.git) setGitRemote(slug, j.git);
}

/** Nothing to say: no folder (without an error to name), or a folder that is not a repository. */
function silent(git: GitRemote | null): boolean {
  return !git || git.state === 'not-a-repo' || (git.state === 'no-cwd' && !git.cwd_error);
}

export function GitSignalLine(): ReactElement | null {
  const signal = useProjectSignal();
  const slug = signal?.project ?? null;
  const { data } = useGit('remote', slug);
  const git = data ?? null;
  // Publish, push and fetch are `projects:manage` (TODO #525).
  const manage = useAccess('projects:manage');
  const [busy, setBusy] = useState<GitAction | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  async function act(action: GitAction, body?: unknown): Promise<boolean> {
    if (!slug) return false;
    setBusy(action);
    if (action === 'create-remote') setCreateError(null);
    try {
      await runGitAction(slug, action, body);
      return true;
    } catch (e) {
      // The publish dialog shows its own error, so "name already taken" is read where it is fixed.
      if (action === 'create-remote') setCreateError((e as Error).message);
      else toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  }

  const openPublish = () => {
    setCreateError(null);
    setPublishing(true);
  };
  const pushRefusal = manage.denied ?? null;
  const publishRefusal = manage.denied
    ?? (!git?.gh_available ? t('line.ghMissing') : !git?.has_commits ? t('line.noCommit') : null);

  const problems = gitProblems(git, {
    push: () => act('push'),
    publish: openPublish,
    pushRefusal,
    publishRefusal,
    icons: { push: <Upload aria-hidden />, publish: <CloudUpload aria-hidden /> },
  });
  const report = signal?.report;
  useEffect(() => { report?.(problems); });

  if (!signal || silent(git) || !git) return null;
  const remote = hasRemote(git);
  const ahead = git.ahead ?? 0;
  // The octocat only for a GitHub remote: a GitLab repository under it would be a misreading.
  const github = /github\.com/.test(git.remote ?? '');

  return (
    <>
      <ProjectSignalLine
        icon={github ? <BrandMark brand="github" /> : <GitBranch aria-hidden />}
        label={t('line.label')}
        text={gitLineText(git)}
        detail={gitDetail(git)}
        tone={gitTone(git)}
      >
        {remote && ahead > 0 && (
          <ProjectSignalAction
            label={pushRefusal ?? t('line.push', { count: ahead })}
            tone="attention"
            disabled={pushRefusal !== null}
            busy={busy === 'push'}
            onClick={() => void act('push')}
          >
            <Upload aria-hidden />
          </ProjectSignalAction>
        )}
        {remote && (
          <ProjectSignalAction
            label={pushRefusal ?? t('line.fetch')}
            disabled={pushRefusal !== null}
            busy={busy === 'fetch'}
            onClick={() => void act('fetch')}
          >
            <RefreshCw aria-hidden />
          </ProjectSignalAction>
        )}
        {git.state === 'no-remote' && git.has_commits && (
          <ProjectSignalAction
            label={publishRefusal ?? t('line.createAndPush')}
            tone="broken"
            disabled={publishRefusal !== null}
            busy={busy === 'create-remote'}
            onClick={openPublish}
          >
            <CloudUpload aria-hidden />
          </ProjectSignalAction>
        )}
        {git.remote_web && (
          <ProjectSignalAction label={t('line.open')} href={git.remote_web}>
            <ExternalLink aria-hidden />
          </ProjectSignalAction>
        )}
      </ProjectSignalLine>
      {/* Same rule as the chat rail: close only on success, otherwise "name already
          taken" forces retyping the description and visibility. */}
      <GitRemoteCreateDialog
        open={publishing}
        onOpenChange={setPublishing}
        defaultName={git.default_repo_name ?? signal.project}
        branch={git.branch}
        commits={git.ahead}
        ghAccount={git.gh_account}
        busy={busy === 'create-remote'}
        error={createError}
        onSubmit={async (options: CreateRemoteOptions) => {
          if (await act('create-remote', options)) setPublishing(false);
        }}
      />
    </>
  );
}
