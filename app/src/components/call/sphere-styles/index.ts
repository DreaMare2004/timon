'use client';

import { createElement, useMemo, useSyncExternalStore, type ComponentType } from 'react';
import { t } from '@/lib/i18n';
import { clientPermissionsVersion, clientPluginHolds, subscribeClientPermissions } from '@/lib/plugin-host/plugin-permissions';
import { useSlotEntries } from '@/lib/plugin-host/render';
import { CALL_SPHERE_SLOT } from '@/lib/voice/contract';
import { Orb, type OrbLoader } from './orb';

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
  /** Set on Timon's orbs: what a still picture of one is taken from. */
  readonly orb: OrbLoader | null;
};

/** A plugin's id has a colon (`acme:tide`), so none can pass for one of these. */
const orb = (name: string, load: OrbLoader) => {
  const Component = () => createElement(Orb, { load });
  return { id: name, name, orb: load, Component };
};

/** The default sphere, then the orbs adapted from OrbKit (`orbkit/NOTICE.md`). */
const OWN = [
  { id: null, name: 'star', orb: null, Component: null },
  orb('quantum', () => import('./orbkit/shdr-11').then((m) => m.shdr11Orb)),
  orb('bricks', () => import('./orbkit/shdr-12').then((m) => m.shdr12Orb)),
  orb('dither', () => import('./orbkit/shdr-14').then((m) => m.shdr14Orb)),
  orb('caustics', () => import('./orbkit/shdr-16').then((m) => m.shdr16Orb)),
  orb('storm', () => import('./orbkit/shdr-17').then((m) => m.shdr17Orb)),
  orb('terminal', () => import('./orbkit/shdr-23').then((m) => m.shdr23Orb)),
  orb('planet', () => import('./orbkit/shdr-24').then((m) => m.shdr24Orb)),
  orb('radar', () => import('./orbkit/shdr-27').then((m) => m.shdr27Orb)),
  orb('tiles', () => import('./orbkit/shdr-29').then((m) => m.shdr29Orb)),
  orb('meadow', () => import('./orbkit/shdr-30').then((m) => m.shdr30Orb)),
  orb('thermal', () => import('./orbkit/shdr-33').then((m) => m.shdr33Orb)),
];

/** Every style a person may choose: Timon's, the default one first, then the plugins'. */
export function useSphereStyles(): readonly SphereStyle[] {
  const permissions = useSyncExternalStore(subscribeClientPermissions, clientPermissionsVersion, clientPermissionsVersion);
  const entries = useSlotEntries(CALL_SPHERE_SLOT);
  return useMemo(() => [
    ...OWN.map(({ name, ...style }): SphereStyle => ({ ...style, label: t(`callSphere.styles.${name}`), pluginId: null, entry: name })),
    ...entries.filter(({ pluginId }) => clientPluginHolds(pluginId, 'call:sphere')).map(({ id, pluginId, key, sphere, Component }): SphereStyle => ({
      id: `${pluginId}:${key}`, label: sphere?.label ?? pluginId, pluginId, entry: id, Component, orb: null,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [entries, permissions]);
}
