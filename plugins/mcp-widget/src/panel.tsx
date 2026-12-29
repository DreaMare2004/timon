/** The MCP servers of the agent open in the chat, each switched with a click, and the switch that keeps the account connectors from it. */
import { createElement } from 'react';
import { Settings2 } from 'lucide-react';
import { cn, Switch } from '@timon/ui';
import { Link, useChatMcp, widgetButtonClass } from '@timon/system';
import { t } from './strings.js';

const CATALOG = '/plugins/connectors';

export function McpCard() {
  const mcp = useChatMcp();
  if (!mcp) return null;
  const { servers, accountPolicy, sealed } = mcp;
  // The global switch: it holds whatever the agent's own setting says.
  const blocked = accountPolicy !== 'allowed';

  return (
    <div className="px-3 pb-3">
      <div className="flex h-9 items-center justify-end gap-2">
        {/* Removed from Timon: nothing is left to say about them here. */}
        {accountPolicy !== 'removed' && (
          <label className="mr-auto flex min-w-0 items-center gap-2 text-[12px] text-foreground">
            <Switch
              checked={sealed}
              disabled={blocked}
              onCheckedChange={mcp.setSealed}
              aria-label={t('panel.noAccountConnectors')}
            />
            <span className="truncate">{t('panel.noAccountConnectors')}</span>
          </label>
        )}
        <Link
          prefetch={false}
          href={CATALOG}
          title={t('panel.manage')}
          aria-label={t('panel.manage')}
          className={widgetButtonClass({ iconOnly: true })}
        >
          <Settings2 className="size-3.5" />
        </Link>
      </div>
      {accountPolicy === 'blocked' && (
        <p className="mb-2 text-[11.5px] text-muted-foreground">{t('panel.accountConnectorsBlocked')}</p>
      )}
      {servers.length === 0 && !mcp.read ? (
        <p role="status" className="text-[11.5px] text-muted-foreground/70">{t('panel.loading')}</p>
      ) : servers.length === 0 ? (
        <p className="text-[11.5px] text-muted-foreground/70">
          {t('panel.empty')}{' '}
          <Link prefetch={false} href={CATALOG} className="text-primary">{CATALOG}</Link>
          .
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {servers.map((m) => {
            const isExternal = m.source === 'claude_ai' || m.transport_type === 'external';
            const sealedOff = sealed && m.source === 'claude_ai';
            const on = !sealedOff && m.given;
            const tools = t('panel.toolCount', { count: m.tools_count });
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => mcp.toggle(m.id)}
                disabled={sealedOff}
                title={isExternal
                  ? `${t(m.source === 'claude_ai' ? 'panel.fromAccount' : 'panel.fromMachine')} · ${tools} · ${t('panel.externalToggle')}`
                  : `${m.transport_type} · ${tools}`}
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                  isExternal && 'border-dashed',
                  on
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
                )}
              >
                {m.name || m.id}
                {m.scope === 'all' && <span className="ml-1.5 text-[9.5px] opacity-70">{t('panel.everyAgent')}</span>}
                <span className="ml-1.5 text-[9.5px] opacity-70">({m.tools_count})</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
