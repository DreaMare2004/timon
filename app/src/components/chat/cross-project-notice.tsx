'use client';

/**
 * Shown on a permission card whose call would write into another project's
 * folder: which project, and which files. The person answers for this write
 * only (the card offers no wider Allow), so the line says where it lands
 * before the buttons.
 */

import type { ReactElement } from 'react';
import { FolderInput } from 'lucide-react';
import { t } from '@/lib/i18n';
import { projectsOf, type CrossProjectTarget } from '@/lib/cross-project-writes';

const SHOWN = 4;

export function CrossProjectNotice({ targets }: { targets: readonly CrossProjectTarget[] }): ReactElement | null {
  if (targets.length === 0) return null;
  const projects = projectsOf(targets);
  return (
    <div className="mt-2 flex min-w-0 flex-col gap-1 rounded-lg bg-[hsl(var(--warning)/0.1)] p-2 text-[12px]" data-cross-project="">
      <div className="flex items-center gap-1.5 font-medium text-[hsl(var(--warning))]">
        <FolderInput className="size-3.5 shrink-0" aria-hidden />
        {t('chatSurface.crossProject.title', { count: projects.length, projects: projects.join(', ') })}
      </div>
      {targets.slice(0, SHOWN).map((target) => (
        // code-font: a file path
        <code key={`${target.project}:${target.path}`} className="break-all font-mono text-[11px] text-foreground/85">
          {target.path}
        </code>
      ))}
      {targets.length > SHOWN && (
        <div className="text-muted-foreground">{t('chatSurface.crossProject.more', { count: targets.length - SHOWN })}</div>
      )}
    </div>
  );
}
