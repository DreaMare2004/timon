'use client';

import { useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Box } from '@/lib/voice/frame-position';
import { stayOnTop } from './stay-on-top';

export type GuardState = 'open' | 'muted' | 'ended';

/**
 * Its own sheet: the app's classes do not enter the shadow root. The theme's
 * custom properties do, they are inherited.
 */
const STYLES = `
:host { all: initial; }
/* A popover's backdrop is as large as the window and inherits the host's \`no-drag\`:
 * left in place, it takes the top bar away from whoever moves the desktop window by it. */
:host::backdrop { display: none; }
* { box-sizing: border-box; }
.guard { font: 500 12px/1.2 var(--font-sans, system-ui), var(--font-cjk, system-ui), system-ui, sans-serif;
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-app-region: no-drag; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
svg { flex: none; display: block; width: 16px; height: 16px; }
button { display: grid; place-items: center; flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 9999px;
  font: inherit; color: inherit; background: transparent; cursor: pointer; }
button:hover { background: hsl(var(--foreground) / 0.08); }
button:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 1px; }
.end { color: hsl(var(--destructive)); }
.end:hover, .end:active { color: hsl(var(--destructive-foreground)); background: hsl(var(--destructive)); }
.hear { color: hsl(var(--primary)); background: hsl(var(--primary) / 0.15); }
`;

/** Gestures a dialog takes for a click outside: they stop here, or hanging up would also close it. */
const OUTSIDE_GESTURES = ['pointerdown', 'mousedown', 'touchstart', 'focusin', 'click'] as const;

function buildHost(): { host: HTMLElement; root: ShadowRoot } {
  const host = document.createElement('div');
  host.setAttribute('data-timon-call-guard', '');
  // Two effects. The state of the microphone is told as it changes; and a modal
  // dialog, which marks the rest of the page `aria-hidden`, leaves live regions
  // alone (`aria-hidden` package, `hideOthers`).
  host.setAttribute('aria-live', 'polite');
  // The browser's top layer: above every z-index of the page, a dialog's included.
  host.setAttribute('popover', 'manual');
  for (const type of OUTSIDE_GESTURES) host.addEventListener(type, (event) => event.stopPropagation());
  return { host, root: host.attachShadow({ mode: 'closed' }) };
}

/** Always there and always taking the pointer: the microphone's mark, or what closes a call already over. */
const MARK = '.mic, [data-action="end"]';

/**
 * What the core says of an open microphone, whatever the page or a plugin
 * paints: its state, who hears it, and the way to end it. Outside the bubble's
 * tree, in a closed shadow root, over the page and its dialogs, those opened
 * after it included. Its host stays the same through a call; only what it holds
 * changes with the page.
 */
export function CallGuard({ box, through, hostRef, children }: {
  box: Box;
  /** The host lets the pointer through: what it holds takes it for itself. */
  through: boolean;
  hostRef: { current: HTMLElement | null };
  children: ReactNode;
}): ReactElement | null {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const mine = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const { host, root: shadow } = buildHost();
    mine.current = hostRef.current = host;
    const leave = stayOnTop(host, () => shadow.querySelector(MARK));
    setRoot(shadow);
    return () => {
      leave();
      mine.current = hostRef.current = null;
      host.remove();
    };
  }, [hostRef]);

  const { left, top, width, height } = box;
  useLayoutEffect(() => {
    if (!mine.current) return;
    mine.current.style.cssText = `position:fixed;inset:auto;left:${left}px;top:${top}px;width:${width}px;height:${height}px;`
      // Explicit, against the `none` a modal dialog puts on the body.
      + `pointer-events:${through ? 'none' : 'auto'};`
      + 'z-index:2147483647;margin:0;padding:0;border:0;background:transparent;overflow:visible;-webkit-app-region:no-drag;';
  }, [left, top, width, height, through, root]);

  if (!root) return null;
  return createPortal(<><style>{STYLES}</style>{children}</>, root);
}
