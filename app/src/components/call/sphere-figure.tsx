'use client';

import { useCallback, useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { PluginBoundary } from '@/lib/plugin-host/plugin-boundary';
import type { CallActivity, CallSphereContext } from '@/lib/voice/contract';
import { CallSphereValue } from '@/lib/voice/sphere';
import { cn } from '@/lib/utils';
import type { SphereStyle } from './sphere-styles';
import { OrbUnavailable } from './sphere-styles/orb';
import { OrbStill } from './sphere-styles/stills';

/** One of Timon's orbs, or `fallback` where this device cannot draw it. */
function Drawable({ fallback, children }: { fallback: ReactNode; children: ReactNode }): ReactElement {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (failed) return <>{fallback}</>;
  return <OrbUnavailable.Provider value={fail}>{children}</OrbUnavailable.Provider>;
}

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
 * with `className`: it is what shows when the style is the default, is gone,
 * breaks or cannot be drawn. The others draw in the square the person holds,
 * which that box overflows by 28% on each side, and get nothing past it.
 * `still` asks one of Timon's orbs for a picture instead of an animation.
 */
export function SphereFigure({ style, activity, levels, star, className, still = false }: {
  style: SphereStyle | undefined;
  activity: CallActivity;
  levels: CallSphereContext['levels'];
  star: ReactElement;
  className?: string;
  still?: boolean;
}): ReactElement {
  const value = useMemo(() => Object.freeze({ activity, levels }), [activity, levels]);
  if (!style?.Component) return star;
  const figure = (
    // `inert`: a plugin's drawing takes neither a click nor the focus.
    <div className={cn('pointer-events-none shrink-0', className)} aria-hidden inert data-call-sphere-style={style.id}>
      <div className="absolute inset-[17.95%] [contain:strict]">
        <CallSphereValue.Provider value={value}>
          {still && style.orb ? <OrbStill load={style.orb} /> : <style.Component />}
        </CallSphereValue.Provider>
      </div>
    </div>
  );
  if (style.pluginId === null) return <Drawable key={style.entry} fallback={star}>{figure}</Drawable>;
  return <Guarded key={style.entry} pluginId={style.pluginId} fallback={star}>{figure}</Guarded>;
}
