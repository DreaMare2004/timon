'use client';

/**
 * Discover, the first tab of the Connectors space: a showcase of what can be
 * added. What a plugin puts first (`mcp.lead`), the bento, a few services
 * everyone knows, then the catalogue by category and whatever a plugin adds
 * (`mcp.featured`). What is already set up is the other tab's.
 */
import { useMemo, type ReactElement } from 'react';
import { PageTocLayout } from '@/components/page-toc/page-toc';
import { t } from '@/lib/i18n';
import { MCP_FEATURED_SLOT, MCP_LEAD_SLOT, McpTabProvider } from '@/lib/mcp-tab-context';
import { Slot, useSlotEntries } from '@/lib/plugin-host/render';
import { PAGE_TOC_SLOT } from '@/lib/plugin-host/slots';
import { Loading, Screen } from '../../screen-parts';
import { useAreaSources } from '../../sources';
import { bentoPicks, ConnectorsBento } from '../bento';
import { ConnectorCards } from '../connector-cards';
import { toDiscover, type ConnectorEntry } from '../source';
import { ConnectorsHead } from '../space-head';

/** Services most people have heard of, in the order they are offered. */
const KNOWN = [
  'app-notion', 'app-github', 'app-stripe', 'app-canva', 'app-atlassian', 'app-trello', 'app-airtable', 'app-linear',
  'app-todoist', 'app-monday', 'app-clickup', 'app-miro', 'app-zapier', 'app-calendly', 'app-paypal', 'app-wordpress',
  'app-supabase', 'app-vercel', 'app-sentry', 'app-intercom',
];
const KNOWN_SHOWN = 6;

/** The first of them still to add, those of the bento left to it. */
function knownServices(available: readonly ConnectorEntry[]): ConnectorEntry[] {
  const { wide, narrow } = bentoPicks(available);
  return KNOWN
    .map((id) => available.find((entry) => entry.item.id === id))
    .filter((entry): entry is ConnectorEntry => entry !== undefined && entry !== wide && entry !== narrow)
    .slice(0, KNOWN_SHOWN);
}

export function ConnectorsHomeScreen(): ReactElement {
  const source = useAreaSources().connectors;
  const available = useMemo(() => toDiscover(source.items), [source.items]);
  const known = knownServices(available);
  const reading = source.status === 'idle' || source.status === 'loading';
  const tab = useMemo(() => ({ query: '' }), []);
  // The area's sidebar already lists the categories: a table of contents is
  // painted only for a plugin that took its slot.
  const tocClaimed = useSlotEntries(PAGE_TOC_SLOT).length > 0;
  const sections = (
    <>
      <div className="mt-6 flex flex-col gap-4 empty:hidden">
        <Slot name={MCP_LEAD_SLOT} />
      </div>
      <ConnectorsBento entries={available} />
      {reading && <Loading />}
      {source.status === 'ready' && !source.partial && available.length === 0 && (
        <p className="m-0 mt-8 max-w-[70ch] text-[13.5px] text-muted-foreground">{t('connectorsSpace.home.nothingLeft')}</p>
      )}
      {known.length > 0 && (
        <section aria-labelledby="connectors-known" className="mt-10" data-connectors-known>
          <h2
            id="connectors-known"
            data-toc={t('connectorsSpace.home.known')}
            data-toc-count={known.length}
            className="m-0 mb-3 text-[18px] font-semibold -tracking-[0.01em]"
          >
            {t('connectorsSpace.home.known')}
          </h2>
          <ConnectorCards apps={known.flatMap((entry) => (entry.view ? [entry.view] : []))} vaultOff={known.some((entry) => entry.vaultOff)} />
        </section>
      )}
      <div className="mt-10">
        <McpTabProvider value={tab}>
          <Slot name={MCP_FEATURED_SLOT} />
        </McpTabProvider>
      </div>
    </>
  );
  return (
    <Screen testId="connectors-home">
      <ConnectorsHead current="discover" />
      {tocClaimed ? <PageTocLayout>{sections}</PageTocLayout> : sections}
    </Screen>
  );
}
