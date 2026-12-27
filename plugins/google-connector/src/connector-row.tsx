/**
 * The Google connector in the Connectors space (`mcp.featured`): one card that
 * says how many accounts are connected and opens the connector's page, where
 * every setting lives. Nothing is configured from the card. The home offers it
 * while no account is connected; the list of what is connected has it after.
 */

import { createElement, type ReactElement } from 'react';
import { ChevronRight } from 'lucide-react';
import { TonePill, usePageAddress } from '@timon/system';
import { useMcpTab } from '@timon/ui';
import { t } from './strings.js';
import { useGoogleAccounts } from './api.js';
import { connectorStatus } from './status.js';
import { GOOGLE_CONNECTOR_ROUTE, connectorAbsent } from './model.js';
import { GoogleMark } from './parts.js';

/** Whether the view's search names the connector: by its name or one of its services, accents and case ignored. */
export function googleRowMatches(query: string): boolean {
  const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  const words = ['google', t('title'), t('service.gmail'), t('service.calendar'), t('service.drive')];
  return words.some((w) => fold(w).includes(q));
}

export function GoogleConnectorRow(): ReactElement | null {
  const { go } = usePageAddress();
  const tab = useMcpTab();
  const { state } = useGoogleAccounts();
  // No `mcp:manage`, or the module answers nothing: the card is not this person's.
  // No Google client in this install either: the connector does not exist here.
  // It belongs to no category of the official connectors.
  if (tab?.category || state.kind !== 'ready' || connectorAbsent(state.answer.connector) || !googleRowMatches(tab?.query ?? '')) return null;
  const connected = state.answer.accounts.length > 0;
  if (tab && (tab.connectedOnly ? !connected : connected && !tab.query)) return null;
  const status = connectorStatus(state.answer);
  return (
    <section aria-labelledby="mcp-google-connector" className={tab?.connectedOnly ? undefined : 'mb-8'} data-google-connector-row>
      {/* Among what is connected, the card follows the servers it holds, under their heading. */}
      <h2 id="mcp-google-connector" data-toc={tab?.connectedOnly ? undefined : t('title')}
        className={tab?.connectedOnly ? 'sr-only' : 'm-0 mb-3 text-[18px] font-semibold -tracking-[0.01em]'}>
        {t('title')}
      </h2>
      <button type="button" onClick={() => go(GOOGLE_CONNECTOR_ROUTE)}
        className="flex w-full items-center gap-3 rounded-[20px] bg-card p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="grid size-11 shrink-0 place-items-center rounded-[26%] bg-muted"><GoogleMark className="size-5" /></span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block truncate text-[14.5px] font-semibold">{t('rowTitle')}</span>
          <TonePill tone={status.tone}>{status.text}</TonePill>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
    </section>
  );
}
