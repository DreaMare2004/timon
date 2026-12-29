'use client';

import type { ReactElement } from 'react';
import { AppCardHost } from '@/components/app-card/app-card';
import { useConnectorActions } from './actions-context';
import { CARD_GRID, type AppView } from './catalogue';

/** Official connectors as the space's cards, with its gestures; each is painted by the `apps.card` slot. */
export function ConnectorCards({ apps, vaultOff }: { apps: readonly AppView[]; vaultOff: boolean }): ReactElement {
  const actions = useConnectorActions();
  return (
    <div className={CARD_GRID}>
      {apps.map((view) => <AppCardHost key={view.slug} value={actions.cardValue(view, vaultOff)} />)}
    </div>
  );
}
