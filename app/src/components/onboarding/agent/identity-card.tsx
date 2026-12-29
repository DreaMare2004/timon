'use client';

import type { ReactElement } from 'react';
import { Shuffle } from 'lucide-react';
import { AgentMascotHost } from '@/components/mascot/agent-mascot';
import { furLabelKey, shapeLabelKey, SHAPES, type AgentLook } from '@/components/mascot/agent-look';
import { furOf } from '@/components/mascot/mascot-geometry';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { COLORS } from '../agent-draft';

// One UTF-16 unit takes at most three UTF-8 bytes, within the daemon's 80-byte limit.
export const AGENT_NAME_MAX = 24;

type IdentityCardProps = {
  look: AgentLook;
  name: string;
  onName: (name: string) => void;
  onSurprise: () => void;
  onLook: (choice: Pick<AgentLook, 'shape'> | Pick<AgentLook, 'color'>) => void;
  jump: number;
  disabled: boolean;
};

export function IdentityCard({ look, name, onName, onSurprise, onLook, jump, disabled }: IdentityCardProps): ReactElement {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <div
        className="grid h-[200px] w-full place-items-center"
        style={{ background: `radial-gradient(closest-side, ${furOf(look.color)}33, transparent)` }}
      >
        <span key={jump} className={cn('inline-grid', jump > 0 && 'timon-mascot-jump')}>
          <AgentMascotHost look={look} size={176} live fit label={name.trim() || null} />
        </span>
      </div>
      <input
        data-agent-name
        aria-label={t('onboarding.agent.nameLabel')}
        value={name}
        maxLength={AGENT_NAME_MAX}
        disabled={disabled}
        placeholder={t('onboarding.agent.namePlaceholder')}
        onChange={(e) => onName(e.target.value)}
        className="h-12 w-full rounded-2xl bg-card px-3 text-center text-xl font-bold text-foreground shadow-sm ring-1 ring-border placeholder:text-muted-foreground focus-visible:outline-primary"
      />
      <button type="button" data-surprise disabled={disabled} onClick={onSurprise}
        className="inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
        <Shuffle className="size-4" aria-hidden />
        {t('onboarding.agent.style.random')}
      </button>
      <div role="group" aria-label={t('onboarding.agent.style.skull')} className="grid w-full grid-cols-7 gap-1 sm:gap-2">
        {SHAPES.map((shape) => (
          <button key={shape} type="button" disabled={disabled} data-shape={shape}
            aria-label={t(shapeLabelKey(shape))} aria-pressed={look.shape === shape}
            onClick={() => onLook({ shape })}
            className="grid aspect-square place-items-center rounded-xl bg-card hover:bg-muted aria-pressed:ring-2 aria-pressed:ring-primary">
            <AgentMascotHost look={{ ...look, shape, acc: 'none' }} size={32} shadow={false} fit />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t('onboarding.agent.style.fur')} className="grid w-full grid-cols-8">
        {COLORS.map((color) => (
          <button key={color} type="button" disabled={disabled} data-color={color}
            aria-label={t(furLabelKey(color))} aria-pressed={look.color === color}
            onClick={() => onLook({ color })}
            className="group grid h-10 place-items-center rounded-full">
            <span className="size-6 rounded-full transition-transform group-hover:scale-110 group-aria-pressed:ring-2 group-aria-pressed:ring-foreground group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-background sm:size-8"
              style={{ backgroundColor: color }} />
          </button>
        ))}
      </div>
    </div>
  );
}
