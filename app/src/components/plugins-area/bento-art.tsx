'use client';

/**
 * What the bento's cards draw under their words. All of it is decoration: hidden
 * from assistive technology, and never a picture or a datum of another site.
 */
import { useState, type ReactElement } from 'react';
import { ScrollText } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { PluginCategory } from '@/lib/plugin-categories';
import type { PluginView } from '@/lib/plugin-view';
import type { ConnectorEntry } from './connectors/source';
import { ItemTile } from './items/pieces';
import { CATEGORY_ICONS } from './pieces';
import { ViewTile } from './view-row';

const LOGOS = 8;

/** A plugin's picture: one file per mode when there are two, one screenshot from the catalog. */
export function FeatureShot({ light, dark }: { light: string; dark?: string }): ReactElement | null {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  return (
    <div className="timon-bento-shot" aria-hidden data-bento-art="shot">
      <img src={light} alt="" loading="lazy" data-mode={dark ? 'light' : undefined} onError={() => setBroken(true)} />
      {dark && <img src={dark} alt="" loading="lazy" data-mode="dark" onError={() => setBroken(true)} />}
    </div>
  );
}

export function LogoMosaic({ connectors }: { connectors: readonly ConnectorEntry[] }): ReactElement | null {
  const marked = connectors.filter((entry) => entry.logo?.mark || entry.logo?.image).slice(0, LOGOS);
  if (marked.length === 0) return null;
  return (
    <div className="timon-bento-mosaic" aria-hidden data-bento-art="logos">
      {marked.map(({ item, logo }) => (
        <ItemTile key={item.id} value={{ kind: 'connector', id: item.id, name: item.name, logo, hue: 0, size: 'sm' }} />
      ))}
    </div>
  );
}

export function ProviderTiles({ views }: { views: readonly PluginView[] }): ReactElement {
  return (
    <div className="timon-bento-providers" aria-hidden data-bento-art="providers">
      {views.map((view) => <ViewTile key={view.id} view={view} />)}
    </div>
  );
}

/** Three examples of what a skill is, one on the other. */
export function SkillSheets(): ReactElement {
  return (
    <div className="timon-bento-sheets" aria-hidden data-bento-art="sheets">
      <span>{t('pluginsDiscover.skillExamples.transcribe')}</span>
      <span>{t('pluginsDiscover.skillExamples.release')}</span>
      <span>
        <ScrollText className="size-4 shrink-0" />
        {t('pluginsDiscover.skillExamples.quote')}
      </span>
    </div>
  );
}

const WAVE = [18, 34, 58, 80, 46, 92, 70, 38, 60, 100, 74, 42, 26, 54, 86, 64, 36, 72, 48, 28, 56, 40, 22, 14];

export function VoiceWave(): ReactElement {
  return (
    <div className="timon-bento-wave" aria-hidden data-bento-art="wave">
      {WAVE.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
    </div>
  );
}

export function CategoryMark({ category }: { category: PluginCategory }): ReactElement {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span className="timon-bento-mark" aria-hidden data-bento-art="category">
      <Icon className="size-4" />
    </span>
  );
}
