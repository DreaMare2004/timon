'use client';

import React, { createContext, useContext, useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react';
import { PluginBoundary } from '../plugin-host/plugin-boundary';
import { clientPermissionsVersion, clientPluginHolds, subscribeClientPermissions } from '../plugin-host/plugin-permissions';
import { useSlotEntries } from '../plugin-host/render';
import type { SlotEntry } from '../plugin-host/slots';
import { CALL_BUBBLE_SLOT, type CallBubbleContext } from './contract';

const Bubble = createContext<CallBubbleContext | null>(null);

export function useCallBubble(): CallBubbleContext {
  const value = useContext(Bubble);
  if (!value) throw new Error('useCallBubble needs a call bubble');
  return value;
}

/** Who may draw the call: the product, and the plugin that takes its place. */
export function useCallBubbles(): { product: SlotEntry | undefined; replacement: SlotEntry | undefined } {
  useSyncExternalStore(subscribeClientPermissions, clientPermissionsVersion, clientPermissionsVersion);
  const entries = useSlotEntries(CALL_BUBBLE_SLOT).filter(e => clientPluginHolds(e.pluginId, 'call:bubble'));
  return { product: entries.find(e => e.fallback), replacement: entries.find(e => !e.fallback) };
}

/** What is left on screen after a crash. */
export type BubbleFall = 'product' | 'nothing';

function Fallen({ to, onFall, children }: { to: BubbleFall; onFall(to: BubbleFall): void; children?: ReactNode }) {
  useLayoutEffect(() => { onFall(to); }, [to, onFall]);
  return <>{children}</>;
}

/** The boundary belongs to this call. Repainting its view must not retry a broken replacement. */
export function CallBubbleSlot({ callId, value, onFall }: {
  callId: string;
  value: CallBubbleContext;
  /** The frame follows what is really drawn. A constant function. */
  onFall(to: BubbleFall): void;
}) {
  const { product, replacement } = useCallBubbles();
  const nothing = <Fallen to="nothing" onFall={onFall} />;
  const fallback = product ? <PluginBoundary pluginId={product.pluginId} fallback={nothing}><product.Component /></PluginBoundary> : nothing;
  return (
    <Bubble.Provider value={value}>
      <PluginBoundary key={callId} pluginId={replacement?.pluginId ?? CALL_BUBBLE_SLOT} fallback={<Fallen to="product" onFall={onFall}>{fallback}</Fallen>}>
        {replacement ? <replacement.Component /> : fallback}
      </PluginBoundary>
    </Bubble.Provider>
  );
}
