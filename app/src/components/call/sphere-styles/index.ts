'use client';

import { useMemo, useSyncExternalStore, type ComponentType } from 'react';
import { t } from '@/lib/i18n';
import { clientPermissionsVersion, clientPluginHolds, subscribeClientPermissions } from '@/lib/plugin-host/plugin-permissions';
import { useSlotEntries } from '@/lib/plugin-host/render';
import { CALL_SPHERE_SLOT } from '@/lib/voice/contract';
import { Bars } from './bars';
import { Dots } from './dots';
import { Liquid } from './liquid';

export type SphereStyle = {
  /** What an account stores; `null` for the default sphere, which nobody has to choose. */
  readonly id: string | null;
  readonly label: string;
  /** The plugin that brings it, `null` for Timon's own. */
  readonly pluginId: string | null;
  /** Changes when a plugin registers again: what crashed before gets another chance. */
  readonly entry: string;
  /** `null` for the default sphere, drawn by `VoiceSphereInline`. */
  readonly Component: ComponentType | null;
};

/** A plugin's id has a colon (`acme:tide`), so none can pass for one of these. */
const OWN = [
  { id: null, name: 'star', Component: null },
  { id: 'bars', name: 'bars', Component: Bars },
  { id: 'liquid', name: 'liquid', Component: Liquid },
  { id: 'dots', name: 'dots', Component: Dots },
] as const;

/** Every style a person may choose: Timon's, the default one first, then the plugins'. */
export function useSphereStyles(): readonly SphereStyle[] {
  const permissions = useSyncExternalStore(subscribeClientPermissions, clientPermissionsVersion, clientPermissionsVersion);
  const entries = useSlotEntries(CALL_SPHERE_SLOT);
  return useMemo(() => [
    ...OWN.map(({ id, name, Component }): SphereStyle => ({ id, label: t(`callSphere.styles.${name}`), pluginId: null, entry: name, Component })),
    ...entries.filter(({ pluginId }) => clientPluginHolds(pluginId, 'call:sphere')).map(({ id, pluginId, key, sphere, Component }): SphereStyle => ({
      id: `${pluginId}:${key}`, label: sphere?.label ?? pluginId, pluginId, entry: id, Component,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [entries, permissions]);
}
