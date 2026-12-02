'use client';

/**
 * A project's window: creation and editing, shared by every view.
 *
 * The input contract is a slug, not a project object: a caller with only a
 * card at hand (the grid) does not have to carry every field of the record.
 * The window therefore reads the record itself when it edits.
 *
 * Split in two, the shape of a replaceable dialog (`job-dialog.tsx`): the
 * host, `ProjectEditDialog`, is what the agents grid, a project's card, the
 * canvas and the chat's project menu open; it reads the record and keeps
 * every call to the daemon (write, delete, the fate of the agents left). The
 * product's window, `ProductProjectEditDialog`, reads them from
 * `useProjectEditDialog()` and only paints and holds the draft: the project's
 * side panel (`project-panel/`), a drawer on a phone. It becomes the fallback
 * of the reserved slot `project.edit.dialog` once the next client API
 * declares it.
 *
 * The window stays open after a write: a field saved from the panel's
 * settings leaves the panel where it was, and a creation turns into the
 * edition of the new project, on its overview.
 */

import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { t } from '@/lib/i18n';
import { confirmAction } from '@/components/confirm-dialog/confirm-dialog-context';
import { apiErrorMessage } from '@/lib/api-error';
import { announceProjectsChanged } from '@/hooks/use-project-meta';
import { ProductProjectPanel } from '@/components/project-panel/project-panel';
import {
  ProjectEditDialogContext, useProjectEditDialog,
  type ProjectAgentsChoice, type ProjectAgentsFate, type ProjectEditDialogValue, type ProjectEditFields,
} from './project-edit-dialog-context';

type Project = {
  slug: string;
  name?: string | null;
  color?: string | null;
  icon?: string | null;
  workspace?: string | null;
  cwd?: string | null;
  speech?: string | null;
};

const SLUG_RE = /^[A-Za-z0-9._-]{1,64}$/;

/** Slugs of the other projects, offered as the destination of the agents. */
async function otherProjects(slug: string): Promise<string[]> {
  try {
    const r = await fetch('/api/ui/projects', { cache: 'no-store' });
    if (!r.ok) return [];
    const j = (await r.json()) as { projects?: Project[] };
    return (j.projects ?? []).map((p) => p.slug).filter((s) => s.toLowerCase() !== slug.toLowerCase()).sort();
  } catch {
    return [];
  }
}

export type ProjectEditDialogProps = {
  /** `null` = creation; otherwise the slug of the project to edit. */
  slug: string | null;
  /** The tab to open on (`settings`…); the overview when absent. */
  tab?: string;
  /** Called after a successful write: the caller reloads its list. */
  onSaved: () => void;
  onClose: () => void;
};

/** What a save answers when the daemon cannot use the cwd it just accepted. */
type CwdWarning = { field: string; error: 'missing' | 'denied' | 'not-a-directory'; code: string; path: string };

export function ProjectEditDialog({ slug: openedOn, tab: initialTab, onSaved, onClose }: ProjectEditDialogProps): ReactElement {
  // A creation that succeeds moves the window onto the new project.
  const [editingSlug, setEditingSlug] = useState<string | null>(openedOn);
  useEffect(() => { setEditingSlug(openedOn); }, [openedOn]);
  const [project, setProject] = useState<{ slug: string; fields: ProjectEditFields } | null>(null);
  const [busy, setBusy] = useState<ProjectEditDialogValue['busy']>(null);
  // Set when the daemon refuses to delete a project that still has agents: the user picks their fate.
  const [fate, setFate] = useState<ProjectAgentsFate | null>(null);

  // The full record is not in the props: read it again on open.
  useEffect(() => {
    setProject(null);
    setFate(null);
    if (editingSlug === null) return;
    let cancelled = false;
    void (async () => {
      try {
        const r = await fetch('/api/ui/projects', { cache: 'no-store' });
        if (!r.ok) return;
        const j = (await r.json()) as { projects?: Project[] };
        const p = (j.projects ?? []).find((x) => x.slug === editingSlug);
        if (!p || cancelled) return;
        setProject({
          slug: editingSlug,
          fields: {
            slug: p.slug,
            name: p.name ?? '',
            color: p.color ?? '',
            icon: p.icon ?? '',
            workspace: p.workspace ?? '',
            cwd: p.cwd ?? '',
            speech: p.speech ?? '',
          },
        });
      } catch {
        /* unreadable record: the form keeps the slug alone rather than going blank */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editingSlug]);

  const save = useCallback(async (draft: ProjectEditFields): Promise<boolean> => {
    const slug = draft.slug.trim();
    if (!SLUG_RE.test(slug)) {
      toast.error(t('projectsPage.invalidSlug'));
      return false;
    }
    setBusy('save');
    const body: Record<string, string> = { slug };
    if (draft.name.trim()) body.name = draft.name.trim();
    if (draft.color.trim()) body.color = draft.color.trim();
    if (draft.icon.trim()) body.icon = draft.icon.trim();
    if (draft.workspace.trim()) body.workspace = draft.workspace.trim();
    if (draft.cwd.trim()) body.cwd = draft.cwd.trim();
    if (draft.speech.trim()) body.speech = draft.speech.trim();
    const isEdit = !!editingSlug;
    // An emptied colour is the one field sent empty: it puts the project back on
    // its auto colour. Only when the record had one, so an unread record clears nothing.
    const stored = project?.slug === slug ? project.fields.color : '';
    if (isEdit && !draft.color.trim() && stored) body.color = '';
    try {
      const url = isEdit
        ? `/api/ui/projects/${encodeURIComponent(slug)}/meta`
        : '/api/ui/projects';
      const r = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(apiErrorMessage(j, { status: r.status }));
      }
      toast.success(t(isEdit ? 'projectsPage.updated' : 'projectsPage.created', { slug }));
      // A privileged save is accepted even when the daemon cannot use the path:
      // say so now, not when a card later shows an empty signal row.
      const saved = await r.json().catch(() => ({})) as { meta?: { color?: string | null }; warnings?: CwdWarning[] };
      for (const w of saved.warnings ?? []) {
        if (w.field !== 'cwd') continue;
        const key = w.error === 'denied' ? 'cwdWarnDenied'
          : w.error === 'not-a-directory' ? 'cwdWarnNotDirectory'
          : 'cwdWarnMissing';
        toast.warning(t(`projectsPage.${key}`, { path: w.path, code: w.code }));
      }
      announceProjectsChanged();
      onSaved();
      if (isEdit) {
        // An empty field is not sent, so the daemon kept its value: the record shown keeps it too.
        setProject((before) => {
          const kept = before?.slug === slug ? before.fields : null;
          const fields = { ...draft };
          for (const key of Object.keys(fields) as (keyof ProjectEditFields)[]) {
            fields[key] = fields[key].trim() || kept?.[key] || '';
          }
          // A colour put back on auto is the one the daemon drew: show that one.
          if (body.color === '') fields.color = saved.meta?.color ?? '';
          return { slug, fields: { ...fields, slug } };
        });
      } else {
        setEditingSlug(slug);
      }
      return true;
    } catch (e) {
      toast.error(String((e as Error).message || e).slice(0, 120));
      return false;
    } finally {
      setBusy(null);
    }
  }, [editingSlug, project, onSaved]);

  /** `query` is empty on the first attempt; the daemon answers 409 with the agent list when some are left. */
  const removeWith = useCallback(async (query: string): Promise<boolean> => {
    if (!editingSlug) return false;
    setBusy('delete');
    try {
      const r = await fetch(`/api/ui/projects/${encodeURIComponent(editingSlug)}${query}`, {
        method: 'DELETE',
      });
      if (r.status === 409) {
        const j = (await r.json().catch(() => ({}))) as { agents?: string[] };
        const others = await otherProjects(editingSlug);
        setFate({ agents: j.agents ?? [], others });
        return false;
      }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(apiErrorMessage(j, { status: r.status }));
      }
      toast.success(t('projectsPage.deleted', { slug: editingSlug }));
      announceProjectsChanged();
      onSaved();
      onClose();
      return true;
    } catch (e) {
      toast.error(String((e as Error).message || e).slice(0, 120));
      return false;
    } finally {
      setBusy(null);
    }
  }, [editingSlug, onSaved, onClose]);

  const remove = useCallback(async (): Promise<boolean> => {
    if (!editingSlug) return false;
    if (!(await confirmAction({ title: t('projectsPage.deleteConfirm', { slug: editingSlug }), confirmLabel: t('confirmDialog.delete'), destructive: true }))) return false;
    return removeWith('');
  }, [editingSlug, removeWith]);

  const settleFate = useCallback(async (choice: ProjectAgentsChoice | null): Promise<boolean> => {
    setFate(null);
    if (!choice) return false;
    const query = choice.mode === 'move' ? `?agents=move&to=${encodeURIComponent(choice.to)}` : `?agents=${choice.mode}`;
    return removeWith(query);
  }, [removeWith]);

  const value = useMemo<ProjectEditDialogValue>(() => ({
    slug: editingSlug,
    // A creation that turns into an edition lands on the overview, whatever the opener asked.
    initialTab: editingSlug !== null && editingSlug === openedOn ? initialTab : undefined,
    // A record read for the project open before is not this one's.
    project: project && project.slug === editingSlug ? project.fields : null,
    busy,
    save,
    remove: editingSlug ? remove : null,
    fate: editingSlug ? fate : null,
    settleFate,
    close: onClose,
  }), [editingSlug, openedOn, initialTab, project, busy, save, remove, fate, settleFate, onClose]);

  return (
    <ProjectEditDialogContext.Provider value={value}>
      <ProductProjectEditDialog />
    </ProjectEditDialogContext.Provider>
  );
}

/**
 * The product's window: the project's side panel (`project-panel/`), and the
 * question of the agents' fate when a deletion is refused for them, which
 * stays a dialog.
 */
export function ProductProjectEditDialog(): ReactElement | null {
  const host = useProjectEditDialog();
  if (!host) return null;
  return (
    <>
      <ProductProjectPanel />
      <ProjectAgentsFateDialog />
    </>
  );
}

/** A refused deletion: move, detach or delete the agents left, then delete again. */
function ProjectAgentsFateDialog(): ReactElement | null {
  const host = useProjectEditDialog();
  const editingSlug = host?.slug ?? null;
  const fate = host?.fate ?? null;
  const [fateMode, setFateMode] = useState<'delete' | 'detach' | 'move'>('move');
  const [fateTarget, setFateTarget] = useState('');

  // A refused deletion: preselect the first other project, or detaching when there is none.
  useEffect(() => {
    if (!fate) return;
    setFateTarget(fate.others[0] ?? '');
    setFateMode(fate.others.length ? 'move' : 'detach');
  }, [fate]);

  if (!host) return null;
  const dropFate = () => { void host.settleFate(null); };

  async function confirmFate() {
    await host?.settleFate(fateMode === 'move' ? { mode: 'move', to: fateTarget } : { mode: fateMode });
  }

  return (
    <>
      {fate && editingSlug && (
        <Dialog open onOpenChange={(v) => { if (!v) dropFate(); }}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>{t('projectsPage.fateTitle', { slug: editingSlug, count: fate.agents.length })}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3 text-[13px]">
              <div className="text-[11px] text-muted-foreground">
                {fate.agents.slice(0, 8).join(', ')}{fate.agents.length > 8 ? ` +${fate.agents.length - 8}` : ''}
              </div>
              {(['move', 'detach', 'delete'] as const).map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 ${fateMode === mode ? (mode === 'delete' ? 'border-destructive/60 bg-destructive/5' : 'border-primary/60 bg-primary/5') : 'border-border'} ${mode === 'move' && !fate.others.length ? 'opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="project-agents-fate"
                    className="mt-1"
                    checked={fateMode === mode}
                    disabled={mode === 'move' && !fate.others.length}
                    onChange={() => setFateMode(mode)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{t(`projectsPage.fate.${mode}`)}</span>
                    <span className="block text-[11px] text-muted-foreground">{t(`projectsPage.fate.${mode}Hint`)}</span>
                    {mode === 'move' && fateMode === 'move' && (
                      <select
                        aria-label={t('projectsPage.fate.target')}
                        className="mt-1.5 h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        value={fateTarget}
                        onChange={(e) => setFateTarget(e.target.value)}
                      >
                        {fate.others.map((other) => <option key={other} value={other}>{other}</option>)}
                      </select>
                    )}
                  </span>
                </label>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={dropFate}>{t('common.cancel')}</Button>
              <Button
                variant={fateMode === 'delete' ? 'destructive' : 'default'}
                disabled={fateMode === 'move' && !fateTarget}
                onClick={() => void confirmFate()}
              >
                {t('projectsPage.fate.confirm')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
