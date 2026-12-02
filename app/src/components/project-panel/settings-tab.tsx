'use client';

/**
 * The fields of a project, as rows: the panel's Settings tab, and the whole of
 * a creation. The same fields as the former popup (name, slug, colour and
 * auto, logo, workspace, working directory, description), laid out by the
 * settings rule: a row is a title and one status line at the left, one action
 * at the right; the field opens only on a click, in place of its row, and
 * folds back once saved. No path, no field, no explanation stays on screen.
 *
 * Editing writes one field at a time through the host (`save`). A creation
 * keeps every field in its draft until the panel's Create.
 */

import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { FolderOpen, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { reportDirectoryPick, useDirectoryPicker } from '@/components/directory-browser';
import { LogoField } from '@/components/logo-field';
import { ProjectSettingsSlot } from '@/components/project-settings-slot';
import { useProjectEditDialog, type ProjectEditFields } from '@/components/project-edit-dialog-context';
import { t } from '@/lib/i18n';
import { autoColor, isIconUrl } from '@/lib/project-visual';
import { IconAction, PanelRow, PanelSection } from './panel-rows';
import type { ProjectTabProps } from './project-tabs';

export type ProjectField = 'name' | 'slug' | 'color' | 'icon' | 'workspace' | 'cwd' | 'speech';

export const EMPTY_FIELDS: ProjectEditFields = { slug: '', name: '', color: '', icon: '', workspace: '', cwd: '', speech: '' };

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

const LABEL: Record<ProjectField, string> = {
  name: 'projectsPage.name',
  slug: 'projectsPage.slug',
  color: 'projectsPage.color',
  icon: 'projectsPage.logo',
  workspace: 'projectsPage.workspace',
  cwd: 'projectsPage.workingDirectory',
  speech: 'projectsPage.speech',
};

const FIELDS: readonly ProjectField[] = ['name', 'slug', 'color', 'icon', 'workspace', 'cwd', 'speech'];

/** The last folder of a path, whichever separator it uses: the row names the folder, never the path. */
function folderName(path: string): string {
  return path.split(/[\\/]+/).filter(Boolean).pop() ?? path;
}

/** The colour the project shows: its own, else the one drawn from its name. */
export function shownColor(fields: Pick<ProjectEditFields, 'color' | 'name' | 'slug'>): string {
  return fields.color.trim() || autoColor(fields.name || fields.slug || 'project');
}

/**
 * Whether the project shows the colour drawn from its name: none stored, or the
 * very one the daemon stores for "auto" (it always writes a colour).
 */
export function isAutoColor(fields: Pick<ProjectEditFields, 'color' | 'name' | 'slug'>): boolean {
  const own = fields.color.trim().toLowerCase();
  return !own || own === autoColor(fields.name || fields.slug || 'project').toLowerCase();
}

/** A project's round mark: its logo, its emoji, or its initials on its colour. */
export function ProjectMark({ fields, size = 40 }: { fields: Pick<ProjectEditFields, 'color' | 'name' | 'slug' | 'icon'>; size?: number }): ReactElement {
  const color = shownColor(fields);
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold uppercase"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 18%, transparent)`, color, fontSize: size * 0.36 }}
    >
      {isIconUrl(fields.icon)
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={fields.icon} alt="" className="size-full object-cover" />
        : fields.icon
          ? <span style={{ fontSize: size * 0.5, lineHeight: 1 }}>{fields.icon}</span>
          : (fields.name || fields.slug || '·').slice(0, 2)}
    </span>
  );
}

function statusOf(field: ProjectField, fields: ProjectEditFields, locked: boolean): ReactNode {
  const notSet = t('projectPanel.notSet');
  switch (field) {
    case 'name': return fields.name.trim() || notSet;
    case 'slug': return locked ? t('projectPanel.slugLocked', { slug: fields.slug }) : fields.slug || notSet;
    case 'color':
      return (
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: shownColor(fields) }} />
          {isAutoColor(fields) ? t('projectPanel.colorAuto') : fields.color.trim()}
        </span>
      );
    case 'icon': return isIconUrl(fields.icon) ? t('projectPanel.logoSet') : fields.icon.trim() || notSet;
    case 'workspace': return fields.workspace.trim() || t('projectPanel.noWorkspace');
    case 'cwd': return fields.cwd.trim() ? t('projectPanel.folderSet', { name: folderName(fields.cwd.trim()) }) : notSet;
    case 'speech': return fields.speech.trim().split('\n')[0] || notSet;
  }
}

/**
 * The rows of a project's fields. `open` is the field unfolded in place of its
 * row; `commit` closes it, saving it when the panel edits a project.
 */
export function ProjectFieldRows({ fields, onFields, creating, open, onOpen, onCommit, onCancel, busy }: {
  fields: ProjectEditFields;
  onFields: (next: (before: ProjectEditFields) => ProjectEditFields) => void;
  creating: boolean;
  open: ProjectField | null;
  onOpen: (field: ProjectField) => void;
  onCommit: () => void;
  onCancel: () => void;
  busy: boolean;
}): ReactElement {
  return (
    <PanelSection title={t('projectPanel.settings')}>
      {FIELDS.map((field) => {
        const locked = field === 'slug' && !creating;
        const label = t(LABEL[field]);
        if (open === field) {
          return (
            <FieldEditor
              key={field}
              field={field}
              fields={fields}
              onFields={onFields}
              creating={creating}
              onCommit={onCommit}
              onCancel={onCancel}
              busy={busy}
            />
          );
        }
        const status = statusOf(field, fields, locked);
        return (
          <PanelRow
            key={field}
            data-project-field={field}
            title={label}
            status={<span className="block truncate" title={typeof status === 'string' ? status : undefined}>{status}</span>}
            action={locked ? null : (
              <IconAction label={t('projectPanel.change', { field: label })} disabled={busy} onClick={() => onOpen(field)}>
                <Pencil aria-hidden />
              </IconAction>
            )}
          />
        );
      })}
    </PanelSection>
  );
}

/** One field, unfolded in place of its row. */
function FieldEditor({ field, fields, onFields, creating, onCommit, onCancel, busy }: {
  field: ProjectField;
  fields: ProjectEditFields;
  onFields: (next: (before: ProjectEditFields) => ProjectEditFields) => void;
  creating: boolean;
  onCommit: () => void;
  onCancel: () => void;
  busy: boolean;
}): ReactElement {
  const id = `project-field-${field}`;
  const focus = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [browsing, setBrowsing] = useState(false);
  // The working directory lives on the active machine: its daemon lists the
  // folders when the OS dialog of this computer would be the wrong disk (TIM-0136).
  const directoryPicker = useDirectoryPicker();
  // The slug follows the name on a creation until it is typed by hand.
  const slugTouched = useRef(!creating || fields.slug !== slugify(fields.name));

  useEffect(() => {
    const timer = setTimeout(() => focus.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, []);

  const set = (patch: Partial<ProjectEditFields>) => onFields((before) => ({ ...before, ...patch }));

  // Escape folds the field back, not the panel: the frame leaves an Escape from a field to it.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    } else if (event.key === 'Enter' && !(event.target instanceof HTMLTextAreaElement) && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onCommit();
    }
  };

  async function browse() {
    setBrowsing(true);
    try {
      const picked = await directoryPicker.pick(fields.cwd);
      if (picked.status === 'chosen') set({ cwd: picked.path });
      else reportDirectoryPick(picked);
    } finally {
      setBrowsing(false);
    }
  }

  let control: ReactNode;
  switch (field) {
    case 'name':
      control = (
        <Input
          ref={focus}
          id={id}
          value={fields.name}
          onChange={(e) => {
            const name = e.target.value;
            onFields((before) => ({ ...before, name, slug: slugTouched.current ? before.slug : slugify(name) }));
          }}
          placeholder={t('projectsPage.namePlaceholder')}
          disabled={busy}
        />
      );
      break;
    case 'slug':
      control = (
        <Input
          ref={focus}
          id={id}
          value={fields.slug}
          onChange={(e) => { slugTouched.current = true; set({ slug: e.target.value }); }}
          placeholder={t('projectsPage.slugPlaceholder')}
          disabled={busy}
        />
      );
      break;
    case 'color':
      control = (
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label={t('projectsPage.color')}
            value={fields.color || shownColor(fields)}
            onChange={(e) => set({ color: e.target.value })}
            className="h-9 w-12 shrink-0 cursor-pointer rounded border border-border bg-transparent"
            disabled={busy}
          />
          <Input
            ref={focus}
            id={id}
            value={fields.color}
            onChange={(e) => set({ color: e.target.value })}
            placeholder={t('editPage.colorAuto')}
            /* code-font: hex colour value */ className="min-w-0 font-mono"
            disabled={busy}
          />
          <Button type="button" variant="ghost" size="sm" onClick={() => set({ color: '' })} disabled={busy} title={t('projectsPage.autoColor')}>
            {t('projectsPage.auto')}
          </Button>
        </div>
      );
      break;
    case 'icon':
      control = (
        <LogoField
          value={fields.icon}
          onChange={(icon) => set({ icon })}
          accent={shownColor(fields)}
          fallback={(fields.name || fields.slug || '·').slice(0, 2).toUpperCase()}
          disabled={busy}
        />
      );
      break;
    case 'workspace':
      control = (
        <Input
          ref={focus}
          id={id}
          value={fields.workspace}
          onChange={(e) => set({ workspace: e.target.value })}
          placeholder={t('projectsForm.workspacePlaceholder')}
          disabled={busy}
        />
      );
      break;
    case 'cwd':
      control = (
        <div className="flex gap-1.5">
          <Input
            ref={focus}
            id={id}
            value={fields.cwd}
            onChange={(e) => set({ cwd: e.target.value })}
            placeholder={t('projectsPage.cwdPlaceholder')}
            /* code-font: file path */ className="min-w-0 font-mono text-xs"
            disabled={busy}
          />
          <IconAction label={t('setupPage.browse')} disabled={busy || browsing} onClick={() => void browse()} className="size-9">
            <FolderOpen aria-hidden />
          </IconAction>
          {directoryPicker.dialog}
        </div>
      );
      break;
    case 'speech':
      control = (
        <Textarea
          ref={focus}
          id={id}
          value={fields.speech}
          onChange={(e) => set({ speech: e.target.value })}
          placeholder={t('projectsForm.speechPlaceholder')}
          rows={4}
          disabled={busy}
        />
      );
      break;
  }

  return (
    <div data-project-field-editor={field} className="flex flex-col gap-2 rounded-lg bg-background px-3 py-2.5" onKeyDown={onKeyDown}>
      <Label htmlFor={field === 'icon' ? undefined : id} className="text-[13px] font-medium">{t(LABEL[field])}</Label>
      {control}
      <div className="flex justify-end gap-1.5">
        {creating ? (
          <Button type="button" size="sm" variant="secondary" onClick={onCommit} disabled={busy}>{t('projectPanel.done')}</Button>
        ) : (
          <>
            <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={busy}>{t('common.cancel')}</Button>
            <Button type="button" size="sm" onClick={onCommit} disabled={busy}>
              {busy ? t('projectsPage.saving') : t('projectsPage.save')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** The Settings tab: the project's fields, then the rows plugins add (`project.settings`). */
export function SettingsTab({ slug, project }: ProjectTabProps): ReactElement {
  const host = useProjectEditDialog();
  const record = project ?? { ...EMPTY_FIELDS, slug };
  const [fields, setFields] = useState<ProjectEditFields>(record);
  const [open, setOpen] = useState<ProjectField | null>(null);

  // The record arrives after the first paint, and changes once a field is saved: show it while no field is open.
  useEffect(() => {
    if (open === null) setFields(project ?? { ...EMPTY_FIELDS, slug });
  }, [project, slug, open]);

  const busy = host?.busy === 'save';
  const commit = async () => {
    if (!host) return;
    if (await host.save(fields)) setOpen(null);
  };
  const cancel = () => {
    setFields(project ?? { ...EMPTY_FIELDS, slug });
    setOpen(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <ProjectFieldRows
        fields={fields}
        onFields={setFields}
        creating={false}
        open={open}
        onOpen={(field) => {
          setFields(project ?? { ...EMPTY_FIELDS, slug });
          setOpen(field);
        }}
        onCommit={() => void commit()}
        onCancel={cancel}
        busy={busy}
      />
      <ProjectSettingsSlot project={slug} />
    </div>
  );
}
