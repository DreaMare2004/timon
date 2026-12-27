/**
 * The settings of the engine, shown with the voice calls: on or off with what
 * Codex, which opens the session, can do for this person, and the speaking pace.
 */
import { createElement, useCallback, useEffect, useState, type ReactElement } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from '@timon/ui';
import { readStatus, type Api, type CodexStatus } from './daemon.js';
import { statusLine } from './engine.js';
import { t } from './strings.js';

const ENABLED_KEY = 'TIMON_GPT_LIVE_ENABLED';
const PACE_KEY = 'TIMON_GPT_LIVE_PACE';
/** Heard by the call package: whether there is a button to show may have changed. */
const CHANGED = 'timon:call-settings-changed';

export function settingsOf(api: Api): () => ReactElement {
  return function GptLiveSettings() {
    const [status, setStatus] = useState<CodexStatus | 'loading' | null>('loading');
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const refresh = useCallback(async () => { setStatus(await readStatus(api)); }, []);
    useEffect(() => { void refresh(); }, [refresh]);

    const save = async (key: string, value: string) => {
      setBusy(true);
      setFailed(false);
      try {
        const res = await fetch('/api/ui/settings', {
          method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, value }),
        });
        if (!res.ok) throw new Error(String(res.status));
        await refresh();
        window.dispatchEvent(new Event(CHANGED));
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    };

    const known = status !== 'loading' && status !== null ? status : null;
    const line = known ? statusLine(known) : t(status === 'loading' ? 'codexChecking' : 'codexUnavailable');
    const tone = !known ? 'text-muted-foreground' : known.state === 'ready' ? 'text-emerald-600' : 'text-warning';
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[13px] font-medium leading-snug">{t('enable')}</p>
            <p role="status" className={`mt-0.5 text-[12px] leading-snug ${tone}`}>{line}</p>
          </div>
          <Switch
            checked={known?.enabled ?? false}
            disabled={busy || !known}
            onCheckedChange={(on: boolean) => { void save(ENABLED_KEY, on ? '1' : '0'); }}
            aria-label={t('enable')}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] font-medium leading-snug">{t('pace')}</p>
          <Select value={known?.pace ?? 'normal'} disabled={busy || !known} onValueChange={(value: string) => { void save(PACE_KEY, value); }}>
            <SelectTrigger className="h-7 w-40 text-[12px]" aria-label={t('pace')}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="calm">{t('paceCalm')}</SelectItem>
              <SelectItem value="normal">{t('paceNormal')}</SelectItem>
              <SelectItem value="fast">{t('paceFast')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {failed && <p role="alert" className="text-[12px] text-destructive">{t('toggleFailed')}</p>}
      </div>
    );
  };
}
