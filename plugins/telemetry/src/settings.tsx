/**
 * Settings › System › Privacy, the part of this package: one row,
 * "Share anonymous usage statistics", its state at the left, "Turn off" or
 * "Turn on" at the right, what is sent and the privacy notice in the "…"
 * menu. When the environment (`TIMON_TELEMETRY`) or `timon.config.json`
 * decides, the row says so and offers no switch.
 */
import { Fragment, createElement, useCallback, useEffect, useState, type ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  PRIVACY_DOCS_URL, fetchTelemetryPreference, putTelemetryPreference, telemetryStatusText, type TelemetryPreferenceView,
} from '@timon/system';
import {
  Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DropdownMenuItem, ProviderSection, ProviderSettingRow,
} from '@timon/ui';
import { DialogScope } from './dialog-scope.js';
import { t } from './strings.js';

export function TelemetrySettings(): ReactElement | null {
  const [pref, setPref] = useState<TelemetryPreferenceView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState(false);

  const load = useCallback(async () => {
    const read = await fetchTelemetryPreference();
    if (read) setPref(read);
    else setError(t('loadFailed'));
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggle = async (enabled: boolean) => {
    setBusy(true); setError('');
    const result = await putTelemetryPreference(enabled);
    if (result.ok) setPref(result.pref);
    else setError(result.message);
    setBusy(false);
  };

  return (
    <div className="max-w-2xl space-y-2" data-telemetry-settings="">
      <ProviderSection title={t('title')}>
        <ProviderSettingRow
          data-telemetry-row=""
          title={t('share')}
          status={pref ? <span>{telemetryStatusText(pref)}</span> : undefined}
          action={pref?.editable ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              disabled={busy}
              onClick={() => { void toggle(!pref.enabled); }}
              data-telemetry-toggle={pref.enabled ? 'off' : 'on'}
            >
              {t(pref.enabled ? 'turnOff' : 'turnOn')}
            </Button>
          ) : undefined}
          menu={(
            <>
              <DropdownMenuItem onSelect={() => { setDetails(true); }} data-telemetry-details="">
                {t('details')}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={PRIVACY_DOCS_URL} target="_blank" rel="noopener noreferrer" data-telemetry-notice="">
                  {t('learnMore')}<ExternalLink className="ml-auto size-3" aria-hidden />
                </a>
              </DropdownMenuItem>
            </>
          )}
          menuLabel={t('more')}
        />
      </ProviderSection>
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
      <Dialog open={details} onOpenChange={setDetails}>
        <DialogContent style={{ maxWidth: '28rem' }}>
          <DialogScope>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-[13px]">
            <div className="space-y-1">
              <p className="font-medium">{t('sentTitle')}</p>
              <p className="leading-snug text-muted-foreground">{t('sent')}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium">{t('neverTitle')}</p>
              <p className="leading-snug text-muted-foreground">{t('never')}</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => { setDetails(false); }}>{t('close')}</Button>
          </DialogFooter>
          </DialogScope>
        </DialogContent>
      </Dialog>
    </div>
  );
}
