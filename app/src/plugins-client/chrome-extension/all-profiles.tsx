'use client';

/**
 * Settings › Chrome extension › All my profiles: approve a profile that asks to be paired, open the pairing page in every
 * profile that has none, and the explicit, off-by-default "install everywhere" (a browser rule for this whole computer,
 * with its warning and the limits the system puts on it).
 */
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  connectProfiles, decidePairRequest, getInstallEverywhere, listPairRequests, setInstallEverywhere,
  type InstallEverywhere, type PairRequest,
} from '@/lib/chrome-extension/pairing';
import { t } from '@/lib/i18n';

const POLL_MS = 5_000;

export function AllProfilesSettings(): ReactElement {
  const [requests, setRequests] = useState<PairRequest[]>([]);
  const [install, setInstall] = useState<InstallEverywhere | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const refresh = useCallback(async () => {
    const [list, status] = await Promise.all([listPairRequests(), getInstallEverywhere()]);
    if (list) setRequests(list);
    if (status) setInstall(status);
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { void listPairRequests().then((list) => { if (list) setRequests(list); }); }, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const decide = async (id: string, decision: 'allow' | 'deny') => {
    if (!(await decidePairRequest(id, decision))) toast.error(t('chromeExtension.all.requestGone'));
    await refresh();
  };

  const connect = async () => {
    setBusy(true);
    const result = await connectProfiles();
    setBusy(false);
    if (result === null) toast.error(t('chromeExtension.all.connectError'));
    else toast.success(t('chromeExtension.all.connected', { count: String(result.opened.length) }));
    await refresh();
  };

  const toggle = async (on: boolean) => {
    setBusy(true);
    const result = await setInstallEverywhere(on);
    setBusy(false);
    setConfirming(false);
    if (result.ok) setInstall(result.status);
    else toast.error(result.message || t('chromeExtension.all.installError'));
  };

  const unpaired = install?.profiles.filter((p) => !p.paired).length ?? 0;

  return (
    <div className="space-y-6">
      {requests.length > 0 && (
        <section className="space-y-2" aria-label={t('chromeExtension.all.requestsTitle')}>
          <h3 className="text-[13px] font-medium">{t('chromeExtension.all.requestsTitle')}</h3>
          <ul className="space-y-2">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px]">{t('chromeExtension.all.requestText', { label: r.label })}</p>
                <span className="flex gap-2">
                  <Button type="button" size="sm" className="h-7 text-[12px]" onClick={() => void decide(r.id, 'allow')}>{t('chromeExtension.all.allow')}</Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => void decide(r.id, 'deny')}>{t('chromeExtension.all.deny')}</Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h3 className="text-[13px] font-medium">{t('chromeExtension.all.title')}</h3>
        <p className="max-w-[65ch] text-[12px] leading-snug text-muted-foreground">{t('chromeExtension.all.hint')}</p>
        {install && install.profiles.length > 0 && (
          <ul className="text-[12px]">
            {install.profiles.map((p) => (
              <li key={`${p.browser}:${p.name}:${p.email}`}>
                {p.name}{p.email ? ` <${p.email}>` : ''}{p.browser ? ` (${p.browser})` : ''}: {t(p.connected ? 'chromeExtension.all.connectedState' : p.paired ? 'chromeExtension.all.pairedState' : 'chromeExtension.all.notPaired')}
              </li>
            ))}
          </ul>
        )}
        <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" disabled={busy || unpaired === 0} onClick={() => void connect()}>
          {t('chromeExtension.all.connect', { count: String(unpaired) })}
        </Button>
      </section>

      <section className="space-y-2 rounded-md bg-muted/30 px-4 py-3">
        <h3 className="text-[13px] font-medium">{t('chromeExtension.all.installTitle')}</h3>
        <p role="note" className="max-w-[65ch] text-[12px] leading-snug text-destructive">{t('chromeExtension.all.installWarning')}</p>
        {install?.source === null && <p className="max-w-[65ch] text-[12px] text-muted-foreground">{t('chromeExtension.all.noSource')}</p>}
        {install?.limits && <p className="max-w-[65ch] text-[12px] text-muted-foreground">{install.limits}</p>}
        {install?.enabled ? (
          <div className="space-y-2">
            <p className="text-[12px]">{t(install.applied ? 'chromeExtension.all.installedOn' : 'chromeExtension.all.installedPending')}</p>
            {install.manual && <p className="break-all text-[12px]">{t('chromeExtension.all.manual', { path: install.manual })}</p>}
            {install.commands.map((c) => <p key={c} className="break-all text-[11px] select-all">{c}</p>)}
            <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" disabled={busy} onClick={() => void toggle(false)}>{t('chromeExtension.all.installOff')}</Button>
          </div>
        ) : confirming ? (
          <div className="flex gap-2">
            <Button type="button" size="sm" className="h-7 text-[12px]" disabled={busy} onClick={() => void toggle(true)}>{t('chromeExtension.all.installConfirm')}</Button>
            <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => setConfirming(false)}>{t('chromeExtension.all.cancel')}</Button>
          </div>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" disabled={busy || install === null} onClick={() => setConfirming(true)}>{t('chromeExtension.all.installOn')}</Button>
        )}
        {install && !install.enabled && install.commands.length > 0 && install.commands.map((c) => <p key={c} className="break-all text-[11px] select-all">{c}</p>)}
        {install?.removeHint && <p className="text-[12px] text-muted-foreground">{install.removeHint}</p>}
      </section>
    </div>
  );
}
