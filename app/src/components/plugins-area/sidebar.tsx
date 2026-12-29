'use client';

/**
 * The area's sidebar, the same everywhere: its navigation, from Discover down.
 * Under 900 px the head of the content takes its place (`mobile-head.tsx`).
 */
import type { ReactElement } from 'react';
import { t } from '@/lib/i18n';
import { PluginsNav } from './plugins-nav';
import { useNarrow } from './use-narrow';

export function PluginsSidebar(): ReactElement {
  const narrow = useNarrow();
  return (
    <aside
      aria-label={t('pluginsArea.sidebar.label')}
      className="timon-island flex w-[244px] shrink-0 flex-col overflow-auto px-2.5 pb-2.5 pt-4 text-sm max-[900px]:hidden"
    >
      {narrow !== true && <PluginsNav />}
    </aside>
  );
}
