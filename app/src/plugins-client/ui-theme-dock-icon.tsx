'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { toast } from 'sonner';
import { t } from '@/lib/i18n';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { SegmentedChoice } from '@/components/settings/row-controls';
import { chooseDockIcon, DOCK_ICONS, readDockIcon, type DockIcon } from '@/lib/dock-icon';

const DOCK_ICON_OPTIONS: Record<DockIcon, { label: string; picture: string }> = {
  classic: { label: 'appearance.dockIconClassic', picture: '/icon-192.png' },
  dark: { label: 'appearance.dockIconDark', picture: '/icon-192-dark.png' },
};

/**
 * "Dock icon" (macOS desktop app): the picture the Dock shows while Timon
 * runs. Rendered only where the shell answers, so the web, Windows, Linux
 * and a window showing another machine never see it.
 */
export function DockIconSetting(): ReactElement | null {
  const [icon, setIcon] = useState<DockIcon | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let alive = true;
    void readDockIcon().then((current) => { if (alive) setIcon(current); });
    return () => { alive = false; };
  }, []);
  if (icon === null) return null;

  const choose = async (next: DockIcon): Promise<void> => {
    if (next === icon) return;
    const previous = icon;
    setIcon(next);
    setSaving(true);
    const ok = await chooseDockIcon(next);
    setSaving(false);
    if (ok) return;
    setIcon(previous);
    toast.error(t('appearance.dockIconError'));
  };

  return (
    <div data-dock-icon-setting="">
      <ProviderSection title={t('appearance.dockIconTitle')}>
        <ProviderSettingRow
          // eslint-disable-next-line @next/next/no-img-element -- a static file of public/, shown at its own size
          leading={<img src={DOCK_ICON_OPTIONS[icon].picture} alt="" width={32} height={32} className="size-8" />}
          title={t('appearance.dockIconRow')}
          action={(
            <SegmentedChoice
              name="dock-icon"
              label={t('appearance.dockIconTitle')}
              options={DOCK_ICONS.map((id) => ({ id, label: t(DOCK_ICON_OPTIONS[id].label) }))}
              value={icon}
              disabled={saving}
              onChoose={(next) => { void choose(next); }}
            />
          )}
        />
      </ProviderSection>
    </div>
  );
}
