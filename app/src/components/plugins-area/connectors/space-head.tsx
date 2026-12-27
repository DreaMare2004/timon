'use client';

/**
 * The head the two main views of the Connectors space share: its title, the
 * server to add, then the two tabs, "Discover" and "My connectors". Each tab
 * is an address, so they are links and not a tab list.
 */
import type { ReactElement } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { CONNECTORS_CONNECTED, CONNECTORS_HOME } from '@/lib/plugins-routes';
import { cn } from '@/lib/utils';
import { SourceNotice } from '../also-in';
import { ScreenHead } from '../screen-parts';
import { useAreaSources } from '../sources';
import { useConnectorActions } from './actions-context';
import { OutcomeBanner } from './outcome-banner';
import { ownConnectors } from './source';

type SpaceTab = 'discover' | 'mine';

const TAB = [
  'inline-flex h-10 items-center justify-center gap-2 rounded-[11px] px-4 text-[14.5px] font-medium transition-colors',
  'text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  'aria-[current=page]:bg-foreground aria-[current=page]:font-semibold aria-[current=page]:text-background aria-[current=page]:hover:text-background',
  'max-[520px]:flex-auto max-[520px]:px-2',
].join(' ');

function ConnectorsTabs({ current }: { current: SpaceTab }): ReactElement {
  const source = useAreaSources().connectors;
  const { toFix, inTimon, fromClaude } = ownConnectors(source.items);
  const count = toFix.length + inTimon.length + fromClaude.length;
  return (
    <nav
      aria-label={t('connectorsSpace.tabs.label')}
      className="mt-6 inline-flex max-w-full gap-1 rounded-[15px] bg-card p-1 max-[520px]:flex"
      data-connectors-tabs
    >
      <Link href={CONNECTORS_HOME} aria-current={current === 'discover' ? 'page' : undefined} className={TAB}>
        {t('connectorsSpace.tabs.discover')}
      </Link>
      <Link href={CONNECTORS_CONNECTED} aria-current={current === 'mine' ? 'page' : undefined} className={cn(TAB, 'min-w-0')}>
        <span className="truncate">{t('connectorsSpace.tabs.mine')}</span>
        {count > 0 && <span className="font-normal tabular-nums opacity-70" data-connectors-count>{count}</span>}
        {toFix.length > 0 && (
          <span
            title={t('connectorsSpace.tabs.toFix', { count: toFix.length })}
            className="size-2 shrink-0 rounded-full bg-warning"
            data-connectors-to-fix={toFix.length}
          >
            <span className="sr-only">{t('connectorsSpace.tabs.toFix', { count: toFix.length })}</span>
          </span>
        )}
      </Link>
    </nav>
  );
}

export function ConnectorsHead({ current }: { current: SpaceTab }): ReactElement {
  const source = useAreaSources().connectors;
  const { canManage, outcome } = useConnectorActions();
  return (
    <>
      <ScreenHead
        title={t('pluginsArea.types.mcp')}
        subtitle={t(current === 'mine' ? 'pluginsArea.connectors.connectedSubtitle' : 'pluginsArea.connectors.subtitle')}
        aside={canManage && (
          <Button asChild size="sm">
            <Link href={`${CONNECTORS_HOME}?new=1`}>
              <Plus aria-hidden />
              {t('pluginsArea.connectors.add')}
            </Link>
          </Button>
        )}
      />
      <ConnectorsTabs current={current} />
      {outcome && <OutcomeBanner outcome={outcome} />}
      <SourceNotice space="connectors" standing={source} />
    </>
  );
}
