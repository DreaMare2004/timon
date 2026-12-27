/**
 * Settings › Chrome extension. The first thing is the connect screen: every profile, one action each, one switch for the agents
 * (`connect-chrome.tsx`), with the pending requests and the one-time code together (`connect-browser.tsx`). Under "Advanced",
 * folded: authorize an extension by its id, the paired extensions to revoke. The token is never displayed.
 */
import { createElement, useCallback, useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Button } from '@timon/ui';
import { toast } from '@timon/system';
import { formatDate } from './format-date.js';
import {
  authorizeExtension, canMessageExtension, extensionIdFromSearch, EXTENSION_NAME_MAX, isExtensionId,
  listExtensionTokens, revokeExtensionToken, type ExtensionToken,
} from './pairing.js';
import { t } from './strings.js';
import { ConnectChromePanel } from './connect-chrome.js';

const INPUT = 'h-8 w-full min-w-0 rounded-md border border-border bg-field-page px-2 text-[12.5px] [@media_(pointer:coarse)]:text-[16px]';

function TokenList({ tokens, failed, onRevoke }: { tokens: ExtensionToken[] | null; failed: boolean; onRevoke: (id: string) => void }): ReactElement {
  return (
    <section className="space-y-2">
      <h3 className="text-[13px] font-medium">{t('list.title')}</h3>
      {failed && <p role="alert" className="text-[12px] text-destructive">{t('list.loadError')}</p>}
      {tokens !== null && tokens.length === 0 && <p className="text-[12px] text-muted-foreground">{t('list.empty')}</p>}
      {tokens !== null && tokens.length > 0 && (
        <ul className="space-y-2">
          {tokens.map((row) => (
            <li key={row.id} className="flex flex-col gap-2 rounded-md bg-muted/30 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-[13px] font-medium">{row.name}</p>
                {row.remote_origin && <p className="break-all text-[11px] text-muted-foreground" data-testid="token-remote-origin">{t('list.remote', { origin: row.remote_origin })}</p>}
                <p className="break-all text-[11px] text-muted-foreground">{t('list.extensionId', { id: row.extension_id })}</p>
                <p className="text-[11px] text-muted-foreground">
                  {row.last_seen_at === null ? t('list.neverSeen') : t('list.lastSeen', { date: formatDate(row.last_seen_at) })}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" className="h-7 text-[12px]" onClick={() => onRevoke(row.id)}>
                {t('list.revoke')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ChromeExtensionSettings(): ReactElement {
  const [extensionId, setExtensionId] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokens, setTokens] = useState<ExtensionToken[] | null>(null);
  const [listFailed, setListFailed] = useState(false);

  const refresh = useCallback(async () => {
    const rows = await listExtensionTokens();
    setListFailed(rows === null);
    if (rows !== null) setTokens(rows);
  }, []);

  useEffect(() => {
    // The extension opens this page with `?extension_id=`.
    setExtensionId(extensionIdFromSearch(window.location.search));
    void refresh();
  }, [refresh]);

  const idTrimmed = extensionId.trim();
  const idInvalid = idTrimmed !== '' && !isExtensionId(idTrimmed);

  const authorize = async (event: FormEvent) => {
    event.preventDefault();
    if (!isExtensionId(idTrimmed)) return;
    setBusy(true);
    setError(null);
    const result = await authorizeExtension({ extensionId: idTrimmed, name });
    setBusy(false);
    // A token may exist even when the hand-over failed: the list shows it, revocable.
    await refresh();
    if (result.ok) { toast.success(t('authorize.success')); return; }
    setError(t(`authorize.errors.${result.reason}`));
  };

  const revoke = async (id: string) => {
    if (await revokeExtensionToken(id)) toast.success(t('list.revoked'));
    else toast.error(t('list.revokeError'));
    await refresh();
  };

  return (
    <div className="space-y-6">
      <ConnectChromePanel />

      <details className="group space-y-4 rounded-md bg-muted/20 px-4 py-3">
        <summary className="cursor-pointer text-[13px] font-medium">{t('connect.advanced.title')}</summary>
        <p className="mt-2 max-w-[65ch] text-[12px] leading-snug text-muted-foreground">{t('connect.advanced.hint')}</p>
        <div className="mt-4 space-y-6">
          <p className="max-w-[65ch] text-[13px] leading-snug text-muted-foreground">{t('description')}</p>

      <form onSubmit={(event) => void authorize(event)} aria-label={t('authorize.title')} className="space-y-3 rounded-md bg-muted/30 px-4 py-3">
        <h3 className="text-[13px] font-medium">{t('authorize.title')}</h3>
        {!canMessageExtension() && <p className="text-[12px] text-muted-foreground">{t('authorize.notChrome')}</p>}
        <label className="block space-y-1 text-[12px]">
          <span>{t('authorize.idLabel')}</span>
          <input
            className={INPUT}
            spellCheck={false}
            autoComplete="off"
            maxLength={32}
            aria-invalid={idInvalid}
            value={extensionId}
            onChange={(event) => setExtensionId(event.target.value)}
          />
          {idInvalid && <span role="alert" className="block text-[11px] text-destructive">{t('authorize.errors.invalid_id')}</span>}
        </label>
        <label className="block space-y-1 text-[12px]">
          <span>{t('authorize.nameLabel')}</span>
          <input className={INPUT} maxLength={EXTENSION_NAME_MAX} placeholder={t('authorize.namePlaceholder')} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
        <Button type="submit" size="sm" className="h-7 text-[12px]" disabled={busy || !isExtensionId(idTrimmed)}>
          {busy ? t('authorize.working') : t('authorize.submit')}
        </Button>
      </form>

      <TokenList tokens={tokens} failed={listFailed} onRevoke={(id) => void revoke(id)} />

        </div>
      </details>
    </div>
  );
}
