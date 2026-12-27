/**
 * Remote repo creation modal, opened from the "Git publishing" block.
 *
 * It exists because `gh repo create` is irreversible on GitHub's side: the
 * repo name (derived from the FOLDER, not the TIMON slug) and visibility
 * must be readable and editable before the click, not guessed afterwards.
 * The modal also shows what will be pushed and under which account — the
 * other two possible surprises.
 */

import { createElement, useEffect, useState } from 'react';
import { Lock, Globe } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input } from '@timon/ui';
import { DialogScope } from './dialog-scope.js';
import { t } from './strings.js';

export type CreateRemoteOptions = {
  name: string;
  private: boolean;
  description: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-filled name, derived from the folder on the orchestrator side. */
  defaultName: string;
  branch: string | null;
  /** Commits that will leave with the initial `--push`. */
  commits: number | null;
  ghAccount: string | null;
  busy: boolean;
  /** Error from the last attempt — the modal stays open to fix it (name
   *  already taken, in particular, the most frequent failure case). */
  error: string | null;
  onSubmit: (opts: CreateRemoteOptions) => void;
};

/** GitHub constraint: anything outside this alphabet becomes a dash. */
function sanitize(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]/g, '-');
}

export function GitRemoteCreateDialog({
  open, onOpenChange, defaultName, branch, commits, ghAccount, busy, error, onSubmit,
}: Props) {
  const [name, setName] = useState(defaultName);
  const [isPrivate, setIsPrivate] = useState(true);
  const [description, setDescription] = useState('');

  // The default name only arrives with the first status: re-sync on each
  // open, otherwise the modal keeps an empty field on the first render.
  useEffect(() => {
    if (open) setName(defaultName);
  }, [open, defaultName]);

  const clean = sanitize(name.trim());
  const valid = clean.length > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent style={{ maxWidth: 440 }}>
        <DialogScope>
        <DialogHeader>
          <DialogTitle className="text-[15px]">{t('create.title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground" htmlFor="repo-name">
              {t('create.repoName')}
            </label>
            <Input
              id="repo-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-8 text-[12px]"
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground/70">
              {ghAccount ? `${ghAccount}/${clean || '…'}` : clean || '…'}
              {clean && clean !== name.trim() && ` · ${t('create.charsReplaced')}`}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {t('create.visibility')}
            </span>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant={isPrivate ? 'default' : 'outline'}
                size="sm"
                className="h-7 flex-1 gap-1 text-[11px]"
                onClick={() => setIsPrivate(true)}
              >
                <Lock className="size-3" /> {t('create.private')}
              </Button>
              <Button
                type="button"
                variant={!isPrivate ? 'default' : 'outline'}
                size="sm"
                className="h-7 flex-1 gap-1 text-[11px]"
                onClick={() => setIsPrivate(false)}
              >
                <Globe className="size-3" /> {t('create.public')}
              </Button>
            </div>
            {!isPrivate && (
              <p className="text-[11px] text-warning">
                {t('create.publicWarning')}{' '}
                <code /* code-font: file name */ className="font-mono">.gitignore</code> {t('create.publicWarningEnd')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground" htmlFor="repo-desc">
              {t('create.description')} <span className="normal-case tracking-normal">({t('create.optional')})</span>
            </label>
            <textarea
              id="repo-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="flex w-full resize-none rounded-md border border-input bg-field/40 px-3 py-2 text-[12px] placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]"
            />
          </div>

          <div className="rounded border border-border/60 bg-muted/30 p-2 text-[11px] text-muted-foreground">
            <div>
              {t('create.branchPushed')} : <span className="text-foreground/90">{branch ?? '—'}</span>
              {branch && ` — ${t('create.becomesDefault')}`}
            </div>
            {commits !== null && (
              <div>
                {t('create.commitsWillLeave', { count: commits })}
              </div>
            )}
            <div>
              {t('create.account')} : <span className="text-foreground/90">{ghAccount ?? t('create.unknown')}</span>
            </div>
          </div>

          {error && <p className="break-words text-[11.5px] text-red-400">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" className="h-7 text-[11px]" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button
            size="sm"
            className="h-7 text-[11px]"
            disabled={busy || !valid}
            onClick={() => onSubmit({ name: clean, private: isPrivate, description: description.trim() })}
          >
            {busy ? t('create.creating') : t('create.createAndPush')}
          </Button>
        </DialogFooter>
        </DialogScope>
      </DialogContent>
    </Dialog>
  );
}
