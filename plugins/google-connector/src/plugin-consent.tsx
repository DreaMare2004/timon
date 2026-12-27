/**
 * A plugin asks for a Google account (`ctx.google.requestScopes`): before
 * anything reaches Google, the person sees which plugin, which account and
 * which access, and authorizes or declines it here. Only "Authorize" opens
 * Google's consent; the account is then granted to that plugin for those
 * scopes alone.
 */

import { createElement, useEffect, useState, type ReactElement } from 'react';
import { toast, TonePill } from '@timon/system';
import { Button, ProviderSection, ProviderSettingRow } from '@timon/ui';
import { t } from './strings.js';
import { GoogleCallError, googleApi, openConsent } from './api.js';
import { scopesByService, type GooglePluginConsent } from './model.js';
import { GoogleHeader, GoogleMark, ServiceIcon, serviceName } from './parts.js';

type Loaded = { kind: 'loading' } | { kind: 'gone' } | { kind: 'failed'; message: string } | { kind: 'ready'; request: GooglePluginConsent };

export function PluginConsentView({ requestId, onDone }: { requestId: string; onDone: () => void }): ReactElement {
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    googleApi.consent(requestId)
      .then((request) => { if (live) setLoaded({ kind: 'ready', request }); })
      .catch((err: unknown) => {
        if (!live) return;
        setLoaded(err instanceof GoogleCallError && err.status === 404 ? { kind: 'gone' } : { kind: 'failed', message: (err as Error).message });
      });
    return () => { live = false; };
  }, [requestId]);

  if (loaded.kind === 'loading') return <p className="m-0 text-[13px] text-muted-foreground">{t('loading')}</p>;
  if (loaded.kind === 'failed') return <p role="alert" className="m-0 text-[13px] text-destructive">{loaded.message}</p>;
  if (loaded.kind === 'gone') {
    return (
      <div className="space-y-3" data-plugin-consent="gone">
        <p className="m-0 text-[13px] text-muted-foreground">{t('consent.gone')}</p>
        <Button type="button" variant="outline" size="sm" onClick={onDone}>{t('consent.back')}</Button>
      </div>
    );
  }

  const { request } = loaded;
  const plugin = request.plugin.name || request.plugin.id;

  const authorize = async () => {
    setBusy(true);
    try {
      const started = await googleApi.authorize(requestId);
      if (started.authorize_url) {
        openConsent(started.authorize_url);
        toast.info(started.remote ? t('connect.remote') : t('toast.consentOpened'));
      } else {
        toast.success(t('toast.granted', { plugin }));
      }
      onDone();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };

  const decline = async () => {
    setBusy(true);
    try {
      await googleApi.decline(requestId);
      toast.success(t('toast.declined', { plugin }));
    } catch {
      // Already gone: declining it again changes nothing.
    }
    onDone();
  };

  return (
    <div className="space-y-6" data-plugin-consent={request.plugin.id}>
      <GoogleHeader
        mark={<GoogleMark className="size-7" />}
        title={t('consent.title', { plugin })}
        status={<TonePill tone="action">{t('consent.waiting')}</TonePill>}
      />
      <ProviderSection title={t('consent.request')}>
        <ProviderSettingRow title={t('consent.plugin')} status={plugin} />
        <ProviderSettingRow title={t('consent.account')}
          status={request.email ?? t('consent.anyAccount')} />
      </ProviderSection>
      <ProviderSection title={t('section.access')}>
        {scopesByService(request.scopes).map(({ service, scopes }) => (
          <ProviderSettingRow key={service} data-consent-service={service}
            leading={<ServiceIcon service={service} className="text-muted-foreground" />}
            title={serviceName(service)}
            status={scopes.join(', ')} />
        ))}
      </ProviderSection>
      {request.remote ? <p className="m-0 text-xs text-muted-foreground" data-google-remote>{t('connect.remote')}</p> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => void decline()} disabled={busy} data-consent-decline>
          {t('action.decline')}
        </Button>
        <Button type="button" onClick={() => void authorize()} disabled={busy} data-consent-authorize>
          {t('action.authorize')}
        </Button>
      </div>
    </div>
  );
}
