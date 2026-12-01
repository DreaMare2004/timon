'use client';

/**
 * The quota gauge switch, a section of the Antigravity provider's page only:
 * the client half of the plugin that brings Antigravity (`provider-acp`)
 * registers it (`plugins-client/provider-acp.tsx`). The same plugin brings
 * other agents, whose pages show nothing of it: the section paints on the page
 * of the plugin's backend that reports an account quota (`accountUsage` in the
 * catalogue), never on a name the core would have to spell.
 *
 * One row: the gauge reads Antigravity's quota through an internal interface
 * of `agy` that Google does not document, so it says it is experimental, and
 * its switch writes the plugin's own declared setting (`quotaGauge`, on by
 * default). Off, the daemon starts no `agy` to read the quota.
 */

import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { useProviderPage } from '@/components/provider-page/provider-page-context';
import { hasAccountUsage, useBackendCatalog } from '@/lib/backends';
import { t } from '@/lib/i18n';

const PLUGIN = 'provider-acp';
const SETTING = 'quotaGauge';
const API = `/api/ui/plugins/${PLUGIN}/settings`;

type DeclaredSetting = { key: string; value?: unknown; default?: unknown };

/**
 * Whether the gauge is on, from the plugin's declared settings; `null` when the
 * setting is not there (an older plugin, or not allowed to read it): no row then.
 * Exported for the test.
 */
export function quotaGaugeOn(settings: readonly DeclaredSetting[] | undefined): boolean | null {
  const row = settings?.find((setting) => setting.key === SETTING);
  if (!row) return null;
  return (row.value ?? row.default) !== false;
}

export function AntigravityQuotaPanel(): ReactElement | null {
  const page = useProviderPage();
  const catalog = useBackendCatalog();
  const here = page?.provider.backends.some((backend) => hasAccountUsage(catalog, backend.id)) === true;
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!here) return;
    let live = true;
    void fetch(API, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() as Promise<{ settings?: DeclaredSetting[] }> : null))
      .catch(() => null)
      .then((body) => { if (live) setOn(quotaGaugeOn(body?.settings)); });
    return () => { live = false; };
  }, [here]);

  const toggle = useCallback(async (next: boolean) => {
    setBusy(true);
    try {
      const res = await fetch(API, {
        method: 'PUT',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: SETTING, value: next }),
      }).catch(() => null);
      if (!res?.ok) {
        toast.error(t('settingsPage.saveError'));
        return;
      }
      setOn(next);
      toast.success(t(next ? 'providerPage.antigravityQuota.turnedOn' : 'providerPage.antigravityQuota.turnedOff'));
    } finally {
      setBusy(false);
    }
  }, []);

  if (!here || on === null) return null;
  const title = t('providerPage.antigravityQuota.title');
  return (
    <ProviderSection title={t('providerPage.settings.title')}>
      <ProviderSettingRow
        data-antigravity-quota={on ? 'on' : 'off'}
        title={(
          <>
            <span>{title}</span>
            <Badge variant="secondary" className="px-1.5 py-0 text-[11px] font-normal">{t('providerPage.antigravityQuota.experimental')}</Badge>
          </>
        )}
        status={t(on ? 'providerPage.antigravityQuota.on' : 'providerPage.antigravityQuota.off')}
        action={<Switch checked={on} disabled={busy} aria-label={title} onCheckedChange={(next) => { void toggle(next); }} />}
      />
    </ProviderSection>
  );
}
