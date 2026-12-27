/**
 * "Connect a browser": the ONE place to bring a Chrome in. The requests waiting for an answer (Allow / Refuse) and the one-time
 * code with the daemon's real address sit together, so nobody fetches a code in one corner to approve a request in another.
 * Once an extension is paired the block says so; the steps stay one click away for the next browser.
 */
import { createElement, useState, type ReactElement } from 'react';
import { Button } from '@timon/ui';
import { toast } from '@timon/system';
import { createPairingCode, type PairingCode, type SetupProfile } from './pairing.js';
import { formatDate } from './format-date.js';
import { t } from './strings.js';
import { PairRequests } from './all-profiles.js';

function CopyValue({ label, value, big }: { label: string; value: string; big?: boolean }): ReactElement {
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); toast.success(t('pair.copied')); } catch { toast.error(t('pair.copyError')); }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 text-[12px]">
        <span className="text-muted-foreground">{label} </span>
        <span className={big ? 'text-[18px] font-medium tracking-[0.15em] tabular-nums select-all' : 'break-all font-medium select-all'}>{value}</span>
      </p>
      <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => void copy()}>{t('pair.copy')}</Button>
    </div>
  );
}

function CodeSteps(): ReactElement {
  const [code, setCode] = useState<PairingCode | null>(null);
  const [failed, setFailed] = useState(false);
  const generate = async () => {
    setFailed(false);
    const created = await createPairingCode();
    if (created === null) { setCode(null); setFailed(true); return; }
    setCode(created);
  };
  return (
    <ol className="space-y-3 text-[12px]" data-testid="pair-steps">
      <li className="space-y-2">
        <p className="font-medium">{t('pair.step1')}</p>
        <Button type="button" size="sm" variant={code ? 'outline' : 'default'} className="h-7 text-[12px]" onClick={() => void generate()}>
          {t(code ? 'pair.regenerate' : 'code.generate')}
        </Button>
        {failed && <p role="alert" className="text-[12px] text-destructive">{t('code.error')}</p>}
      </li>
      <li className="space-y-2">
        <p className="font-medium">{t('pair.step2')}</p>
        {code ? (
          <div className="space-y-2 rounded-md bg-background px-3 py-2" data-testid="pair-code">
            <CopyValue label={t('pair.addressLabel')} value={code.baseUrl} />
            <CopyValue label={t('pair.codeLabel')} value={code.code} big />
            <p className="text-[11px] text-muted-foreground">{t('code.expires', { date: formatDate(code.expires_at) })}</p>
            {window.location.protocol === 'https:' && (
              <div className="space-y-1" data-testid="code-remote-address">
                <CopyValue label={t('code.remoteAddress')} value={window.location.origin} />
                <p className="max-w-[65ch] text-[11px] leading-snug text-muted-foreground">{t('code.remoteHint')}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground">{t('pair.step2Wait')}</p>
        )}
      </li>
    </ol>
  );
}

export function ConnectBrowserBlock({ profiles }: { profiles: SetupProfile[] }): ReactElement {
  const connected = profiles.some((p) => p.state === 'connected' || p.state === 'paired');
  const [more, setMore] = useState(false);
  const showSteps = !connected || more;
  return (
    <section className="space-y-3 rounded-md bg-muted/30 px-4 py-3" aria-label={t('pair.title')} data-testid="connect-browser" data-connected={connected}>
      <h3 className="text-[14px] font-medium">{t('pair.title')}</h3>
      <PairRequests />
      {connected && <p className="text-[12px]" role="status">{t('pair.connected')}</p>}
      {connected && !more && (
        <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => setMore(true)}>{t('pair.another')}</Button>
      )}
      {showSteps && <CodeSteps />}
    </section>
  );
}
