'use client';

/**
 * "Connect a Google account": what agents may do with each service, chosen
 * before Google's consent screen, which then asks for exactly those scopes.
 */

import { useEffect, useState, type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ProviderSettingRow } from '@/components/provider-page/provider-section';
import { t } from '@/lib/i18n';
import { DEFAULT_CONNECT_LEVELS, GOOGLE_SERVICES, browsingLocally, withLevel, type GoogleLevels } from './model';
import { LevelMenu, ServiceIcon, serviceName } from './parts';

export function ConnectDialog({ open, busy, onOpenChange, onContinue }: {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: (levels: GoogleLevels) => void;
}): ReactElement {
  const [levels, setLevels] = useState<GoogleLevels>(DEFAULT_CONNECT_LEVELS);
  useEffect(() => { if (open) setLevels(DEFAULT_CONNECT_LEVELS); }, [open]);
  const none = GOOGLE_SERVICES.every((s) => levels[s] === 'none');
  const remote = typeof window !== 'undefined' && !browsingLocally(window.location.hostname);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-google-connect>
        <DialogHeader>
          <DialogTitle>{t('googleConnector.connect.title')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-0.5 rounded-xl bg-muted p-1">
          {GOOGLE_SERVICES.map((service) => (
            <ProviderSettingRow key={service} data-connect-service={service}
              leading={<ServiceIcon service={service} className="text-muted-foreground" />}
              title={serviceName(service)}
              action={<LevelMenu service={service} value={levels[service]} disabled={busy}
                onChoose={(level) => setLevels((prev) => withLevel(prev, service, level))} />}
            />
          ))}
        </div>
        {remote ? <p className="m-0 text-xs text-muted-foreground" data-google-remote>{t('googleConnector.connect.remote')}</p> : null}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>{t('common.cancel')}</Button>
          <Button type="button" onClick={() => onContinue(levels)} disabled={busy || none} data-google-continue>
            {t('googleConnector.action.continue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
