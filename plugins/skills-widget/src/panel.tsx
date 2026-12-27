/** The skills an agent can use, by where they come from; those of Timon are attached and detached with a click. */
import { createElement, Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Settings2 } from 'lucide-react';
import { cn } from '@timon/ui';
import { Link, useChatSkills, widgetButtonClass } from '@timon/system';
import { t } from './strings.js';

type SkillSource = NonNullable<ReturnType<typeof useChatSkills>>['skills'][number]['source'];

const CATALOG = '/plugins/skills';

/** Skill display sections (panel + popup), in order. */
// Project first, like the composer's slash popup: the rail and the popup
// disagreeing on what comes first is how one learns to trust neither.
const SKILL_SECTIONS: { source: SkillSource; label: string }[] = [
  { source: 'project', label: 'Project' },
  { source: 'timon', label: 'Timon' },
  { source: 'claude-user', label: 'Global' },
  { source: 'plugin', label: 'Plugins' },
];

/** Number of skills shown per section before collapsing the rest behind an
 *  arrow (≈ 2 lines in the right panel's narrow column). */
const SKILL_COLLAPSED = 6;

export function SkillsCard() {
  const chat = useChatSkills();
  const [expandedSkills, setExpandedSkills] = useState<Set<SkillSource>>(new Set());
  if (!chat) return null;
  const { skills } = chat;

  return (
    <div className="px-3 pb-3">
      <div className="flex h-9 items-center justify-end">
        <Link
          prefetch={false}
          href={CATALOG}
          title={t('panel.manage')}
          aria-label={t('panel.manage')}
          className={widgetButtonClass({ iconOnly: true })}
        >
          <Settings2 className="size-3.5" />
        </Link>
      </div>
      {skills.length === 0 && !chat.read ? (
        <p role="status" className="text-[11.5px] text-muted-foreground/70">{t('panel.loading')}</p>
      ) : skills.length === 0 ? (
        <p className="text-[11.5px] text-muted-foreground/70">
          {t('panel.empty')}{' '}
          <Link prefetch={false} href={CATALOG} className="text-primary">
            {CATALOG}
          </Link>
          .
        </p>
      ) : (
        <div className="space-y-2.5">
          {SKILL_SECTIONS.map((sec) => {
            const items = skills.filter((s) => s.source === sec.source && !s.shadowed);
            if (items.length === 0) return null;
            const expanded = expandedSkills.has(sec.source);
            const collapsible = items.length > SKILL_COLLAPSED;
            const shown = expanded || !collapsible ? items : items.slice(0, SKILL_COLLAPSED);
            return (
              <div key={sec.source}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
                    {sec.label}
                  </span>
                  {collapsible && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSkills((prev) => {
                          const next = new Set(prev);
                          if (next.has(sec.source)) next.delete(sec.source);
                          else next.add(sec.source);
                          return next;
                        })
                      }
                      className="inline-flex items-center gap-0.5 text-[9.5px] text-muted-foreground/70 hover:text-foreground"
                    >
                      {expanded ? (
                        <>
                          {t('panel.less')} <ChevronDown className="size-3" />
                        </>
                      ) : (
                        <>
                          +{items.length - SKILL_COLLAPSED} <ChevronRight className="size-3" />
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shown.map((s) => {
                    const timon = s.source === 'timon';
                    const on = timon && s.attached;
                    return (
                      <button
                        key={s.source + ':' + s.id}
                        type="button"
                        onClick={() => chat.toggle(s.id)}
                        title={timon
                          ? (on ? t('panel.attached') : t('panel.attach'))
                          : s.source === 'project'
                            ? t('panel.native')
                            : t('panel.notAttachable')}
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] transition-colors',
                          on
                            ? 'border-primary bg-primary/15 text-primary'
                            : timon
                              ? 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                              : 'cursor-default border-dashed border-border/70 bg-transparent text-muted-foreground/70',
                        )}
                      >
                        /{s.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
