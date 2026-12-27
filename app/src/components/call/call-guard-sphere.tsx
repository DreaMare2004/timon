'use client';

import { useLayoutEffect, useRef, type FocusEvent, type MouseEvent, type PointerEvent, type ReactElement } from 'react';
import { MessageSquare, Mic, MicOff, Phone, PhoneOff, Volume2, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { GuardState } from './call-guard';

/** The host has the size of the sphere: a percentage is a share of its diameter. The mark sits on the edge of its glass. */
const STYLES = `
.sphere { position: absolute; inset: 0; color: hsl(var(--foreground)); }
.mic { position: absolute; left: 78.5%; top: 78.5%; width: 24px; height: 24px; margin: -12px 0 0 -12px; pointer-events: auto; touch-action: none;
  color: hsl(var(--foreground) / 0.75); background: hsl(var(--background) / 0.75); box-shadow: 0 0 0 1px hsl(var(--border) / 0.6); }
.mic:hover { background: hsl(var(--background)); }
.mic svg { width: 13px; height: 13px; }
.mic[data-state='muted'], .mic[data-state='muted']:hover { color: hsl(var(--background)); background: hsl(var(--foreground) / 0.9); }
.controls { position: absolute; display: flex; align-items: center; gap: 2px; width: max-content; max-width: min(340px, calc(100vw - 16px)); min-height: 38px;
  padding: 3px 3px 3px 14px; pointer-events: auto; cursor: grab; touch-action: none;
  background: hsl(var(--background) / 0.92); border: 1px solid hsl(var(--border) / 0.6); border-radius: 20px;
  box-shadow: var(--shadow-1); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: opacity 0.15s ease; }
.controls:active { cursor: grabbing; }
.controls[data-still] { cursor: default; }
.controls:not([data-shown]) { opacity: 0; visibility: hidden; transition: opacity 0.15s ease, visibility 0s 0.15s; }
.who { flex: 1; min-width: 0; margin-right: 6px; }
.name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.line { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 1px; overflow-wrap: anywhere;
  font-weight: 400; color: hsl(var(--muted-foreground)); }
.line[data-problem] { color: hsl(var(--destructive)); }
.controls button { width: 30px; height: 30px; }
@media (pointer: coarse) { .controls button { width: 40px; height: 40px; } }
@media (prefers-reduced-motion: reduce) { .controls { transition: none; } }
`;

export type GuardSphereProps = {
  state: GuardState;
  /** Who the call is with; the service until that is known. */
  name: string;
  /** Who receives the voice, as the signed manifest names it. */
  service: string;
  /** What is happening, when it is not simply a call going on. */
  line: string | null;
  problem: boolean;
  silent: boolean;
  shown: boolean;
  /** Puts the controls beside the sphere, once their size is known. */
  arrange(controls: HTMLElement | null): void;
  onEnd(): void;
  onHear(): void;
  /** `null`: the plugin that runs the conversation has not said what to do yet. */
  onMute: null | (() => void);
  onOpen: null | (() => void);
  onRestart: null | (() => void);
  /** `null` once the call is over: there is no sphere to move. */
  grab: null | ((event: PointerEvent<HTMLElement>) => void);
  onPress(event: MouseEvent<HTMLElement>): void;
  /** What keeps the controls on screen while the person is on them. */
  stay: {
    onPointerOver(event: PointerEvent<HTMLElement>): void;
    onPointerOut(event: PointerEvent<HTMLElement>): void;
    onFocus(event: FocusEvent<HTMLElement>): void;
    onBlur(event: FocusEvent<HTMLElement>): void;
  };
};

/**
 * The guard around a sphere left alone on the page: a mark on its edge for the
 * microphone, always there, and the controls, there when they are asked for.
 * The mark brings them too, so hanging up never depends on what is under it.
 */
export function CallGuardSphere(props: GuardSphereProps): ReactElement {
  const { state, name, service, line, problem, silent, shown, arrange, onEnd, onHear, onMute, onOpen, onRestart, grab, onPress, stay } = props;
  const controls = useRef<HTMLDivElement | null>(null);
  // Every time: a longer line, or a button more, is another size.
  useLayoutEffect(() => { arrange(controls.current); });
  const status = t(state === 'ended' ? 'call.guard.ended' : state === 'muted' ? 'call.guard.muted' : 'call.guard.open');
  const mark = `${status} · ${service}`;
  const Icon = state === 'open' ? Mic : MicOff;
  const mute = t(state === 'muted' ? 'call.guard.unmute' : 'call.guard.mute');
  const end = t(state === 'ended' ? 'call.guard.close' : 'call.guard.hangUp');
  const button = (action: string, label: string, Picto: typeof Mic, onClick: () => void, className?: string) => (
    <button type="button" className={className} data-action={action} aria-label={label} title={label} onClick={onClick}>
      <Picto aria-hidden />
    </button>
  );
  return (
    <>
      <style>{STYLES}</style>
      <div
        className="guard sphere"
        role="group"
        aria-label={t('call.guard.label')}
        // Keeps the caret where the person was typing.
        onMouseDown={(event) => event.preventDefault()}
        {...stay}
      >
        <span className="sr">{status}</span>
        {state !== 'ended' && (
          <button type="button" className="mic" data-state={state} aria-label={mark} title={mark} aria-expanded={shown}
            onPointerDown={grab ?? undefined} onClick={onPress}>
            <Icon aria-hidden />
          </button>
        )}
        <div
          ref={controls}
          className="controls"
          aria-live="off"
          data-shown={shown ? '' : undefined}
          data-still={grab ? undefined : ''}
          onPointerDown={(event) => { if (!(event.target as Element).closest('[data-action]')) grab?.(event); }}
        >
          <div className="who">
            <span className="name" title={name}>{name}</span>
            {line && <span className="line" data-problem={problem ? '' : undefined} role={problem ? 'alert' : undefined} title={line}>{line}</span>}
          </div>
          {silent && button('hear', t('call.guard.hear'), Volume2, onHear, 'hear')}
          {onMute && button('mute', mute, state === 'muted' ? MicOff : Mic, onMute)}
          {onRestart && button('restart', t('call.guard.restart'), Phone, onRestart)}
          {onOpen && button('open', t('call.guard.openConversation'), MessageSquare, onOpen)}
          {button('end', end, state === 'ended' ? X : PhoneOff, onEnd, state === 'ended' ? undefined : 'end')}
        </div>
      </div>
    </>
  );
}
