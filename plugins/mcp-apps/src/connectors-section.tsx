/**
 * The official connectors: the remote MCP servers of their publishers,
 * connected in one click, one group of cards per category in the Connectors
 * space of Plugins (`mcp.featured` slot). They are MCP servers like the others,
 * set apart only because they need no form. The space holds the gestures and
 * paints the cards (`ConnectorCards`), through the `apps.card` slot.
 */
import { createElement, useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ConnectorCards, connectorCategories, Link, onConnectorsChanged, type AppView } from '@timon/system';
import { useMcpTab } from '@timon/ui';
import { HOME_PER_CATEGORY, sectionViews } from './order.js';
import { t } from './strings.js';

export function ConnectorsSection(): ReactElement | null {
  const tab = useMcpTab();
  const category = tab?.category;
  // A view of what is connected, or of a search, already lists these as rows.
  const listedElsewhere = tab?.connectedOnly === true || (tab?.query ?? '') !== '';
  const inSpace = tab !== null;
  const [apps, setApps] = useState<AppView[] | null>(null);
  const [vaultOff, setVaultOff] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/ui/mcp-apps', { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { apps: AppView[]; vault: boolean };
      if (!mounted.current) return;
      setApps(j.apps);
      setVaultOff(j.vault === false);
      setFailed(false);
    } catch {
      if (mounted.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    // The space says when a server changed, and polls while a consent runs elsewhere.
    const leave = onConnectorsChanged(() => { void refresh(); });
    return () => { mounted.current = false; leave(); };
  }, [refresh]);

  const views = sectionViews(apps ?? [], { category, inSpace });
  const groups = connectorCategories()
    .map(({ id, label, href }) => ({ id, label, href, items: views.filter((view) => view.category === id) }))
    .filter(({ items }) => items.length > 0);
  // The home holds every category: each shows a few, and leads to the rest.
  const bounded = inSpace && !category;

  if (listedElsewhere) return null;
  if (failed && !apps) return <p className="mb-2 text-[12.5px] text-muted-foreground">{t('loadFailed')}</p>;
  if (groups.length === 0) return null;

  return (
    <div className="mb-8 flex flex-col gap-8" data-connectors-section>
      {groups.map(({ id, label, href, items }) => (
        <section key={id} aria-label={label}>
          {/* The category's own view is already headed by its name. */}
          {!tab?.category && (
            <div className="mb-3 flex items-baseline gap-3">
              <h2
                id={`mcp-connectors-${id}`}
                data-toc={label}
                data-toc-count={items.length}
                className="m-0 text-[18px] font-semibold -tracking-[0.01em]"
              >
                {label} <span className="ml-1 font-normal tabular-nums text-muted-foreground">{items.length}</span>
              </h2>
              {bounded && items.length > HOME_PER_CATEGORY && (
                <Link
                  href={href}
                  aria-label={t('seeAllNamed', { name: label })}
                  className="ml-auto text-[13px] font-medium text-primary hover:underline focus-visible:underline"
                >
                  {t('seeAll')}
                </Link>
              )}
            </div>
          )}
          <ConnectorCards apps={bounded ? items.slice(0, HOME_PER_CATEGORY) : items} vaultOff={vaultOff} />
        </section>
      ))}
      <p className="m-0 max-w-[760px] text-[12px] leading-relaxed text-muted-foreground">{t('footer')}</p>
    </div>
  );
}
