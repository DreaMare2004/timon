'use client';

/**
 * Product pages still shipped as Next routes: nothing of one is painted before
 * the grants are known, nor to a viewer they do not open it to. The other pages
 * occupy the `page` slot, and disappear with their plugin.
 */

import { usePathname } from 'next/navigation';
import { isAreaRouteAllowed } from '@/lib/area-spaces';
import {
  isPageRouteAllowed,
  useCapabilities,
} from '@/lib/capabilities';
import { t } from '@/lib/i18n';

export function ForbiddenScreen(): React.ReactElement {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">{t('route.forbiddenTitle')}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{t('route.forbidden')}</p>
    </main>
  );
}

/** What a page shows until the daemon has said what it may paint. */
export function LoadingScreen(): React.ReactElement {
  return (
    <main className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
      {t('route.loading')}
    </main>
  );
}

export function ModulePageGate({ children }: { children: React.ReactNode }): React.ReactElement {
  const pathname = usePathname() ?? '';
  const caps = useCapabilities();
  if (caps === null) return <LoadingScreen />;
  // A route may hold a former page as one of its views (`/agents` and its
  // Projects view): that page's grant opens it, and each view checks its own.
  // The Plugins area has one grant per space, over every path under it.
  if (!(isAreaRouteAllowed(caps, pathname) ?? isPageRouteAllowed(caps, pathname))) return <ForbiddenScreen />;
  return <>{children}</>;
}
