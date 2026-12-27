'use client';

/**
 * How one connector reads wherever it is listed: where it stands, the gesture
 * that repairs it, and its card. The gestures come from the Connectors space;
 * outside it (a search of another space), a row only leads to the page.
 */
import type { ReactElement } from 'react';
import Link from 'next/link';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { glyphOf } from '@/components/agent-avatar';
import { MarkPicture } from '@/components/app-card/app-card';
import { Button } from '@/components/ui/button';
import { isModuleExplicitlyOn, useCapabilities } from '@/lib/capabilities';
import { t } from '@/lib/i18n';
import type { CoverSource } from '../cover';
import { itemLook } from '../icon-look';
import type { ItemTileValue } from '../items/context';
import { useOptionalConnectorActions } from './actions-context';
import { GOOGLE_CONNECTOR, GOOGLE_CONNECTOR_ROUTE, repairOf, type ConnectorRepair } from './model';
import type { ConnectorEntry } from './source';

/** The hue of a tile without a publisher's mark: one name, one colour, wherever it was added. */
function hueOf(name: string): number {
  let hash = 0;
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

export function connectorTile(entry: ConnectorEntry, size: ItemTileValue['size']): ItemTileValue {
  return { kind: 'connector', id: entry.item.id, name: entry.item.name, logo: entry.logo, hue: hueOf(entry.item.name), size };
}

/** The publisher's mark in one ink, for the watermark; else what the tile would show. */
function connectorMark(entry: ConnectorEntry): ReactElement {
  if (entry.logo?.mark) {
    return (
      <svg viewBox={entry.logo.mark.viewBox} className="size-full" focusable="false">
        {entry.logo.mark.paths.map((path, index) => <path key={index} d={path.d} fill="currentColor" />)}
      </svg>
    );
  }
  if (entry.logo?.image) return <MarkPicture src={entry.logo.image} className="rounded-[22%]" />;
  return (
    <span className="text-[120px] font-bold leading-none max-[760px]:text-[84px]">
      {entry.logo?.monogram ?? glyphOf(entry.item.name)}
    </span>
  );
}

/** The banner of a connector's page: the catalogue's palette, else its tile's colours. */
export function connectorCover(entry: ConnectorEntry): CoverSource {
  return {
    kind: 'connector',
    id: entry.item.id,
    name: entry.item.name,
    imageUrl: null,
    palette: entry.view?.palette,
    look: itemLook(entry.logo, hueOf(entry.item.name)),
    mark: connectorMark(entry),
  };
}

/** Whether the page that holds the Google accounts exists: its package can be off or uninstalled. */
export function useGoogleConnector(): boolean {
  return isModuleExplicitlyOn(useCapabilities(), GOOGLE_CONNECTOR);
}

export function useRepair(entry: ConnectorEntry): ConnectorRepair {
  const google = useGoogleConnector();
  const repair = repairOf(entry.health, entry.origin, entry.view?.auth.type ?? null, entry.server?.transport_type);
  return repair === 'google' && !google ? null : repair;
}

/** A server a person, a mission or a plugin declared by address or command: its form is here. */
export function isEditable(entry: ConnectorEntry): boolean {
  return entry.server !== null && (entry.origin === 'manual' || (entry.origin === 'plugin' && entry.server.transport_type !== 'plugin'));
}

export function ConnectorState({ entry }: { entry: ConnectorEntry }): ReactElement {
  const { health } = entry;
  if (health === 'connected') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] text-muted-foreground" data-connector-state={health}>
        <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        {t('apps.status.connected')}
      </span>
    );
  }
  const quiet = health === 'unchecked' || health === 'available';
  return (
    <span className={`whitespace-nowrap text-[13px] ${quiet ? 'text-muted-foreground' : 'text-warning'}`} data-connector-state={health}>
      {t(`connectorsSpace.state.${health}`)}
    </span>
  );
}

/** The one button that repairs this connector, or nothing. */
export function RepairAction({ entry, size = 'sm' }: { entry: ConnectorEntry; size?: 'sm' | 'default' }): ReactElement | null {
  const actions = useOptionalConnectorActions();
  const repair = useRepair(entry);
  const { id, name } = entry.item;
  if (!repair) return null;
  const link = (href: string, label: string): ReactElement => (
    <Button asChild size={size} variant="secondary"><Link href={href}>{label}</Link></Button>
  );
  if (repair === 'secrets') return link('/secrets', t('connectorsSpace.repair.secrets'));
  if (repair === 'google') return link(GOOGLE_CONNECTOR_ROUTE, t('connectorsSpace.repair.google'));
  const reconnect = entry.health === 'signin' ? t('connectorsSpace.repair.signin') : t('connectorsSpace.repair.reconnect');
  // A plugin's route is repaired in the plugin, which the connector's page names.
  if (repair === 'plugin' || !actions) return link(entry.href, repair === 'plugin' ? t('connectorsSpace.repair.plugin') : reconnect);
  if (!actions.canManage) return null;
  const label = repair === 'key' ? t('connectorsSpace.repair.key') : repair === 'edit' ? t('connectorsSpace.repair.edit') : reconnect;
  return (
    <Button
      size={size}
      aria-label={t('connectorsSpace.repair.named', { action: label, name })}
      onClick={() => {
        if (repair === 'edit') actions.edit(id);
        else if (entry.view) void actions.connect(entry.view);
        else void actions.signIn(id);
      }}
    >
      {label}
    </Button>
  );
}

/** A row's right side: the repair when there is one, else the state; then a hand-added server's two gestures. */
export function ConnectorRowAction({ entry }: { entry: ConnectorEntry }): ReactElement {
  const actions = useOptionalConnectorActions();
  const { id, name } = entry.item;
  const repair = useRepair(entry);
  if (entry.health === 'available') {
    return (
      <Button asChild size="sm" variant="secondary">
        <Link href={entry.href}>{t('apps.action.connect')}</Link>
      </Button>
    );
  }
  const repaired = repair !== null && (!actions || actions.canManage || repair === 'secrets' || repair === 'google' || repair === 'plugin');
  return (
    // On a phone the gestures stand under the state, which leaves the name its room.
    <span className="flex items-center gap-2 max-[520px]:flex-col max-[520px]:items-end max-[520px]:gap-1">
      {repaired ? <RepairAction entry={entry} /> : <ConnectorState entry={entry} />}
      {actions?.canManage && isEditable(entry) && (
        <span className="flex items-center">
          <Button size="icon" variant="ghost" className="h-8 w-8" title={t('connectorsSpace.edit')} aria-label={t('connectorsSpace.editNamed', { name })} onClick={() => actions.edit(id)}>
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" title={t('confirmDialog.delete')} aria-label={t('connectorsSpace.deleteNamed', { name })} onClick={() => void actions.remove(id, name)}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </span>
      )}
    </span>
  );
}
