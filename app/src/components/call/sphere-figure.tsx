'use client';

import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { PluginBoundary } from '@/lib/plugin-host/plugin-boundary';
import type { CallActivity, CallSphereContext } from '@/lib/voice/contract';
import { CallSphereValue } from '@/lib/voice/sphere';
import { cn } from '@/lib/utils';
import type { SphereStyle } from './sphere-styles';

/** Whether an uncaught error comes from the bundle of a plugin, as the browser names it. */
function comesFrom(pluginId: string, filename: string): boolean {
  try { return new URL(filename).pathname === `/api/ui/plugin-bundles/${encodeURIComponent(pluginId)}`; } catch { return false; }
}

/**
 * A plugin's drawing, or `fallback` once it threw. A boundary only sees what
 * throws while React renders, and a style mostly runs in animation frames: an
 * error of its bundle there would leave a frozen figure for the whole call.
 */
function Guarded({ pluginId, fallback, children }: { pluginId: string; fallback: ReactNode; children: ReactNode }): ReactElement {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    const look = (event: ErrorEvent) => { if (comesFrom(pluginId, event.filename)) setBroken(true); };
    window.addEventListener('error', look);
    return () => window.removeEventListener('error', look);
  }, [pluginId]);
  if (broken) return <>{fallback}</>;
  return <PluginBoundary pluginId={pluginId} fallback={fallback}>{children}</PluginBoundary>;
}

/**
 * The sphere in one of its styles. `star` is the default one, already sized
 * with `className`: it is what shows when the style is the default, is gone or
 * breaks. The others draw in the square the person holds, which that box
 * overflows by 28% on each side, and get nothing past it.
 */
export function SphereFigure({ style, activity, levels, star, className }: {
  style: SphereStyle | undefined;
  activity: CallActivity;
  levels: CallSphereContext['levels'];
  star: ReactElement;
  className?: string;
}): ReactElement {
  const value = useMemo(() => Object.freeze({ activity, levels }), [activity, levels]);
  if (!style?.Component) return star;
  const figure = (
    // `inert`: a plugin's drawing takes neither a click nor the focus.
    <div className={cn('pointer-events-none shrink-0', className)} aria-hidden inert data-call-sphere-style={style.id}>
      <div className="absolute inset-[17.95%] [contain:strict]">
        <CallSphereValue.Provider value={value}><style.Component /></CallSphereValue.Provider>
      </div>
    </div>
  );
  if (style.pluginId === null) return figure;
  return <Guarded key={style.entry} pluginId={style.pluginId} fallback={star}>{figure}</Guarded>;
}
