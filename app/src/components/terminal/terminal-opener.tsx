'use client';

/**
 * "Open the terminal", mounted once at the root of the app: it knows the view
 * on screen, so it settles whose shells a request may show, then hands it to
 * the terminal's package (`onTerminalOpen`), which finds or starts a session
 * and shows it as an island.
 *
 * Mounted from the root layout rather than the `overlay` slot, which only the
 * `(main)` frame paints: the chat, where the button lives, renders outside it.
 */

import { useEffect, useRef } from 'react';
import { useIslandBus } from '@/lib/island-bus';
import { handOverTerminalOpen, openScope, TERMINAL_OPEN_EVENT, type TerminalOpenEventDetail } from '@/lib/terminal-web';
import { useTerminalScope } from './use-terminal-scope';

export function TerminalOpener(): null {
  const view = useTerminalScope();
  const bus = useIslandBus();
  const viewRef = useRef(view);
  viewRef.current = view;
  const present = useRef(bus.present);
  present.current = bus.present;

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<TerminalOpenEventDetail>).detail ?? {};
      const target = openScope(viewRef.current, detail.scope);
      if (!target) return;
      // No workspace on this view yet: nothing to show a terminal in.
      if (!present.current) return;
      const settled = handOverTerminalOpen(target.scope, { cwd: detail.cwd, sessionId: detail.sessionId, insert: detail.insert });
      if (!settled) return;
      detail.accepted = true;
      detail.settled = settled;
    };
    window.addEventListener(TERMINAL_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(TERMINAL_OPEN_EVENT, onOpen);
  }, []);

  return null;
}
