'use client';

import { useEffect, useId, useState, type ReactElement } from 'react';
import { VoiceSphereInline } from '@/components/cockpit/voice-sphere-inline';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { useCallBubbles } from '@/lib/voice/bubble';
import type { CallActivity } from '@/lib/voice/contract';
import { callPluginLabel } from '@/lib/voice/destination';
import { chooseSphereStyle, useSphereStyleId } from '@/lib/voice/sphere-choice';
import { cn } from '@/lib/utils';
import { useSphereLevels } from './call-sphere';
import { SphereFigure } from './sphere-figure';
import { useSphereStyles, type SphereStyle } from './sphere-styles';
import { SunStill } from './sphere-styles/stills';

/** A call in short, played over and over. */
const REHEARSAL: ReadonlyArray<readonly [CallActivity, number]> = [['hearing', 2600], ['working', 1800], ['speaking', 4200], ['listening', 1200]];
const STAR_STATE = { hearing: 'listening', listening: 'listening', working: 'thinking', speaking: 'speaking' } as const;

function useRehearsal(): CallActivity {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setScene((scene + 1) % REHEARSAL.length), REHEARSAL[scene]![1]);
    return () => clearTimeout(timer);
  }, [scene]);
  return REHEARSAL[scene]![0];
}

/**
 * A style as it moves in a call, with made-up sound: no microphone is opened.
 * Unless `live`, Timon's own keep still, so that the list never holds more
 * than a few WebGL contexts.
 */
function Sample({ style, activity, live, className }: { style: SphereStyle | undefined; activity: CallActivity; live: boolean; className: string }): ReactElement {
  const levels = useSphereLevels(null, activity);
  // The square of the call, and the box around it that the light may reach.
  const box = 'absolute -inset-[28%]';
  return (
    <div className={cn('pointer-events-none relative shrink-0', className)} aria-hidden>
      <SphereFigure
        style={style}
        activity={activity}
        levels={levels}
        className={box}
        still={!live}
        star={live
          ? <VoiceSphereInline state={STAR_STATE[activity]} analyser={null} sample className={box} />
          : <SunStill className={box} />}
      />
    </div>
  );
}

/** Nothing is checked when the chosen style is gone: the default one can then be chosen for good. */
function StyleChoices({ styles, chosen, activity }: { styles: readonly SphereStyle[]; chosen: SphereStyle | undefined; activity: CallActivity }): ReactElement {
  const name = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <div role="radiogroup" aria-label={t('callSphere.choose')} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {styles.map((style) => (
        <label
          key={style.entry}
          onPointerEnter={() => setHovered(style.entry)}
          onPointerLeave={() => setHovered(null)}
          className={cn(
            'flex min-w-0 cursor-pointer flex-col items-center gap-3 overflow-hidden rounded-xl px-2 pb-3 pt-6 transition-colors',
            'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
            style === chosen ? 'bg-primary/10' : 'hover:bg-foreground/5',
          )}
        >
          <Sample style={style} activity={activity} live={style === chosen || style.entry === hovered} className="size-20" />
          <span className="flex max-w-full items-center gap-2 text-[13px] font-medium">
            <input
              type="radio"
              name={name}
              className="shrink-0 accent-primary outline-none"
              checked={style === chosen}
              onChange={() => chooseSphereStyle(style.id)}
            />
            <span className="truncate" title={style.label}>{style.label}</span>
          </span>
          {style.pluginId && (
            <span className="-mt-2 max-w-full truncate text-[11px] text-muted-foreground" title={callPluginLabel(style.pluginId)}>
              {t('callSphere.from', { plugin: callPluginLabel(style.pluginId) })}
            </span>
          )}
        </label>
      ))}
    </div>
  );
}

/** How many styles show before asking for more: enough to see there is a choice. */
const AT_ONCE = 4;

/** The first styles, the chosen one taking the last place when it is further down. */
function atOnce(styles: readonly SphereStyle[], chosen: SphereStyle | undefined): readonly SphereStyle[] {
  const first = styles.slice(0, AT_ONCE);
  return chosen && !first.includes(chosen) ? [...first.slice(0, -1), chosen] : first;
}

/**
 * Settings › Interface › Voice: how the call sphere looks. Nothing without the
 * sphere: no call package here, or a plugin's own bubble in its place.
 */
export function CallSphereStyleSettings(): ReactElement | null {
  const { product, replacement } = useCallBubbles();
  if (!product || replacement) return null;
  return <Section />;
}

function Section(): ReactElement {
  const titleId = useId();
  const listId = useId();
  const [all, setAll] = useState(false);
  const activity = useRehearsal();
  const styles = useSphereStyles();
  const chosen = useSphereStyleId();
  const found = styles.find(({ id }) => id === chosen);
  return (
    <section className="max-w-2xl" aria-labelledby={titleId}>
      <h3 id={titleId} className="text-[13px] font-semibold tracking-[-0.01em]">{t('callSphere.title')}</h3>
      <div className="mt-2 space-y-2 rounded-xl bg-panel p-4">
        {!found && (
          <p role="status" className="break-words text-[12px] leading-snug text-muted-foreground">{t('callSphere.unavailable')}</p>
        )}
        <div id={listId}><StyleChoices styles={all ? styles : atOnce(styles, found)} chosen={found} activity={activity} /></div>
        <div className="flex justify-center">
          <Button type="button" size="sm" variant="ghost" className="h-7 text-[12px]" aria-expanded={all} aria-controls={listId} onClick={() => setAll(!all)}>
            {t(all ? 'callSphere.less' : 'callSphere.more')}
          </Button>
        </div>
      </div>
    </section>
  );
}
