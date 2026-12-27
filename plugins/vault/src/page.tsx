import { createElement, lazy, Suspense } from 'react';
import { t } from './strings.js';

const BrainDisc = lazy(() => import('./brain-disc.js'));

export function BrainPage(): React.ReactElement {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Suspense fallback={(
        <div className="flex min-h-0 flex-1 items-center justify-center text-xs text-muted-foreground">
          {t('ui.loadingDisc')}
        </div>
      )}>
        <BrainDisc />
      </Suspense>
    </div>
  );
}
