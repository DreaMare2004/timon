'use client';

import type { KeyboardEvent, PointerEvent, ReactElement } from 'react';
import { GripVertical, Mic, MicOff, PhoneOff, Volume2, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { GuardState } from './call-guard';

/** Height of the strip, the bar of a bubble's window. */
export const GUARD_STRIP_H = 36;

/** The bar has the surface of the window it lies on, so its lower corners only show when a dialog covers the window and leaves the bar. */
const STYLES = `
.strip { display: flex; align-items: center; gap: 6px; width: 100%; height: 100%; padding: 0 4px 0 6px;
  color: hsl(var(--popover-foreground)); background: hsl(var(--popover)); border-radius: 12px; cursor: grab; touch-action: none; }
.strip:active { cursor: grabbing; }
.service { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mic[data-state='muted'] { color: hsl(var(--muted-foreground)); }
.grip { width: 18px; color: hsl(var(--muted-foreground)); cursor: inherit; }
.grip:hover { background: transparent; }
`;

export type GuardStripProps = {
  /** `ended`: nothing is captured any more, the strip only closes what is left on screen. */
  state: GuardState;
  /** Who receives the voice, as the signed manifest names it. */
  service: string;
  /** The device refused to play the voice: only a gesture starts it. */
  silent: boolean;
  /** Hangs up, or closes the frame of a call already over. */
  onEnd(): void;
  onHear(): void;
  move: {
    onPointerDown(event: PointerEvent<HTMLElement>): void;
    onKeyDown(event: KeyboardEvent<HTMLElement>): void;
  };
};

/** The guard on one line: the bar of the window of a bubble that keeps one. */
export function CallGuardStrip({ state, service, silent, onEnd, onHear, move }: GuardStripProps): ReactElement {
  const status = t(state === 'ended' ? 'call.guard.ended' : state === 'muted' ? 'call.guard.muted' : 'call.guard.open');
  const Icon = state === 'open' ? Mic : MicOff;
  const end = t(state === 'ended' ? 'call.guard.close' : 'call.guard.hangUp');
  return (
    <>
      <style>{STYLES}</style>
      <div
        className="guard strip"
        role="group"
        aria-label={t('call.guard.label')}
        // Keeps the caret where the person was typing: the strip needs no focus to be clicked.
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => { if (!(event.target as Element).closest('[data-action]')) move.onPointerDown(event); }}
      >
        <button type="button" className="grip" aria-label={t('call.guard.move')} title={t('call.guard.move')} onKeyDown={move.onKeyDown}>
          <GripVertical aria-hidden />
        </button>
        {state !== 'ended' && <span className="mic" data-state={state} title={status}><Icon aria-hidden /></span>}
        <span className={state === 'ended' ? 'service' : 'sr'}>{status}</span>
        {state !== 'ended' && <span className="service" title={service}>{service}</span>}
        {silent && state !== 'ended' && (
          <button type="button" className="hear" data-action="hear" aria-label={t('call.guard.hear')} title={t('call.guard.hear')} onClick={onHear}>
            <Volume2 aria-hidden />
          </button>
        )}
        <button type="button" className={state === 'ended' ? 'close' : 'end'} data-action="end" aria-label={end} title={end} onClick={onEnd}>
          {state === 'ended' ? <X aria-hidden /> : <PhoneOff aria-hidden />}
        </button>
      </div>
    </>
  );
}
