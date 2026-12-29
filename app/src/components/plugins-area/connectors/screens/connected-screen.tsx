'use client';

/**
 * "My connectors", the second tab of the Connectors space, in three blocks:
 * what waits for a gesture, what works in Timon, then what Claude brings,
 * folded. A service set up on both sides keeps its two lines, each in its
 * block. The area's search narrows them, and opens the fold.
 */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { t } from '@/lib/i18n';
import { MCP_FEATURED_SLOT, McpTabProvider } from '@/lib/mcp-tab-context';
import { Slot } from '@/lib/plugin-host/render';
import { matchFields, searchTerms } from '@/lib/plugin-search';
import { CONNECTORS_HOME } from '@/lib/plugins-routes';
import { cn } from '@/lib/utils';
import { useSpaceRights } from '../../browse';
import { ConnectorRows } from '../../items/entry-rows';
import { PluginEmptyState } from '../../pieces';
import { Loading, Screen, useSearchEverywhere } from '../../screen-parts';
import { useAreaSources } from '../../sources';
import { AccountConnectorsRow } from '../account-row';
import { ownConnectors, searchConnectors } from '../source';
import { ConnectorsHead } from '../space-head';
import { useAccountConnectors } from '../use-account-connectors';

const HEADING = 'm-0 text-[18px] font-semibold -tracking-[0.01em]';

function Title({ children, count }: { children: ReactNode; count: number }): ReactElement {
  return (
    <>
      {children}
      {count > 0 && <span className="ml-2 font-normal tabular-nums text-muted-foreground">{count}</span>}
    </>
  );
}

function Block({ id, title, count, children }: { id: string; title: string; count: number; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`connectors-${id}`} className="mt-9" data-connectors-block={id}>
      <h2 id={`connectors-${id}`} className={cn(HEADING, 'mb-3')}><Title count={count}>{title}</Title></h2>
      {children}
    </section>
  );
}

/** Claude's own: folded, since nothing in it is set up here. */
function ClaudeBlock({ count, forced, children }: {
  count: number;
  /** A search found something in it: it stays open, or the result would be hidden. */
  forced: boolean;
  children: ReactNode;
}): ReactElement {
  const [unfolded, setUnfolded] = useState(false);
  const open = forced || unfolded;
  return (
    <section aria-labelledby="connectors-elsewhere" className="mt-9" data-connectors-block="elsewhere">
      <h2 id="connectors-elsewhere" className={HEADING}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="connectors-elsewhere-list"
          disabled={forced}
          onClick={() => setUnfolded((value) => !value)}
          className="-mx-2 flex max-w-full items-center gap-2 rounded-xl px-2 py-1 text-left font-semibold enabled:hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className={cn('size-[18px] shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} aria-hidden />
          <span><Title count={count}>{t('connectorsSpace.mine.claude')}</Title></span>
        </button>
      </h2>
      <p className="m-0 mt-0.5 max-w-[70ch] text-[13.5px] text-muted-foreground">{t('connectorsSpace.mine.claudeHint')}</p>
      <div id="connectors-elsewhere-list" hidden={!open} className="mt-3 space-y-3">{open && children}</div>
    </section>
  );
}

export function ConnectorsConnectedScreen(): ReactElement {
  const source = useAreaSources().connectors;
  const router = useRouter();
  const q = useSearchParams().get('q') ?? '';
  const terms = useMemo(() => searchTerms(q), [q]);
  const rights = useSpaceRights();
  const everywhere = useSearchEverywhere(q, rights.plugins ? 'plugins' : 'connectors');
  const gate = useAccountConnectors();
  const tab = useMemo(() => ({ query: q, connectedOnly: true }), [q]);

  const searching = terms.length > 0;
  const { toFix, inTimon, fromClaude } = ownConnectors(searching ? searchConnectors(source.items, terms) : source.items);
  // The names of the claude.ai account are in one line of the block: a search looks at them too.
  const accountNames = (gate.account && gate.account.policy !== 'removed' ? gate.account.names : []).filter((name) => (
    !searching || matchFields(terms, { name: [name], description: [], keyword: [], category: [], publisher: [] }) !== null
  ));
  const declared = toFix.length + inTimon.length + fromClaude.length;
  const nothing = declared === 0 && accountNames.length === 0;
  const reading = source.status === 'idle' || source.status === 'loading';

  return (
    <Screen testId="connectors-connected">
      <ConnectorsHead current="mine" />
      {reading && <Loading />}
      {source.status === 'ready' && nothing && (searching
        ? <PluginEmptyState title={t('pluginsArea.search.noConnected')} action={everywhere} />
        : (
          <PluginEmptyState
            title={t('connectorsSpace.connected.empty')}
            action={{ label: t('connectorsSpace.mine.discover'), run: () => router.push(CONNECTORS_HOME), primary: true }}
          />
        ))}
      {toFix.length > 0 && (
        <Block id="to-fix" title={t('connectorsSpace.mine.toFix')} count={toFix.length}>
          <ConnectorRows entries={toFix} highlight={terms} />
        </Block>
      )}
      {inTimon.length > 0 && (
        <Block id="timon" title={t('connectorsSpace.mine.timon', { brand: BRAND.displayName })} count={inTimon.length}>
          <ConnectorRows entries={inTimon} highlight={terms} />
        </Block>
      )}
      {/* What a plugin adds to the connected ones, the Google accounts among them, stands with Timon's. */}
      <div className="mt-3 empty:hidden">
        <McpTabProvider value={tab}>
          <Slot name={MCP_FEATURED_SLOT} />
        </McpTabProvider>
      </div>
      {(fromClaude.length > 0 || accountNames.length > 0) && (
        <ClaudeBlock count={fromClaude.length} forced={searching}>
          <ConnectorRows entries={fromClaude} highlight={terms} />
          {accountNames.length > 0 && <AccountConnectorsRow gate={gate} found={searching ? accountNames : null} />}
        </ClaudeBlock>
      )}
    </Screen>
  );
}
