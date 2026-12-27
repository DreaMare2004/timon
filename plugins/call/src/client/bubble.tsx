/**
 * What a call looks like: the voice sphere, alone, in the square Timon moves
 * and resizes. The microphone, the name and the buttons are the core's, beside
 * it.
 */
import { createElement, type ReactElement } from 'react';
import { CallSphere } from '@timon/system';
import { useCallBubble } from '@timon/ui';

export function CallBubble(): ReactElement {
  const { call } = useCallBubble();
  return (
    <div className="pointer-events-none absolute inset-0">
      <CallSphere
        working={call.pendingRequests > 0}
        speaking={call.activity === 'speaking'}
        // The square is the glass and a little air: what circles around it goes past.
        className="absolute -inset-[28%]"
      />
    </div>
  );
}
