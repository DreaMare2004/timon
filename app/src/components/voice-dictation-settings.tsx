'use client';

import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { t } from '@/lib/i18n';
import {
  chargerPushToTalk,
  enregistrerPushToTalk,
  libelleTouche,
  toucheAutorisee,
  type PushToTalkPrefs,
} from '@/lib/push-to-talk';

/**
 * Voice dictation preferences of THIS device: hold-to-talk and its key.
 *
 * Device-local, like the push subscription next door: a keyboard shortcut does
 * not travel from a desktop to a phone, so it lives in `localStorage` and not
 * in the daemon's settings table.
 */
export function VoiceDictationSettings(): ReactElement {
  const [prefs, setPrefs] = useState<PushToTalkPrefs | null>(null);
  const [capture, setCapture] = useState(false);
  const [refus, setRefus] = useState('');

  // Read after mount: `localStorage` doesn't exist while the page is rendered
  // on the server, and a first paint from the default would flip the switch
  // under the user's eyes.
  useEffect(() => { setPrefs(chargerPushToTalk()); }, []);

  const appliquer = useCallback((suivant: PushToTalkPrefs) => {
    setPrefs(suivant);
    enregistrerPushToTalk(suivant);
  }, []);

  useEffect(() => {
    if (!capture || !prefs) return;
    const surTouche = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setRefus('');
      if (event.key === 'Escape') { setCapture(false); return; }
      if (!toucheAutorisee(event.code)) {
        setRefus(t('voiceSettings.keyRefused', { key: libelleTouche(event.code) || event.key }));
        return;
      }
      setCapture(false);
      appliquer({ ...prefs, code: event.code });
    };
    window.addEventListener('keydown', surTouche, true);
    return () => window.removeEventListener('keydown', surTouche, true);
  }, [capture, prefs, appliquer]);

  if (!prefs) return <div aria-busy="true" />;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="dictation-hold" className="cursor-pointer text-[13px] font-medium" title={t('voiceSettings.pushToTalkDescription')}>
          {t('voiceSettings.pushToTalk')}
        </label>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-[12px]"
            title={t('voiceSettings.keyDescription')}
            aria-label={capture ? t('voiceSettings.capturing') : `${t('voiceSettings.changeKey')} (${libelleTouche(prefs.code)})`}
            aria-pressed={capture}
            onBlur={() => { setCapture(false); setRefus(''); }}
            onClick={() => { setRefus(''); setCapture((v) => !v); }}
          >
            {capture ? t('voiceSettings.capturing') : libelleTouche(prefs.code)}
          </Button>
          <Switch
            id="dictation-hold"
            checked={prefs.actif}
            onCheckedChange={(actif) => appliquer({ ...prefs, actif })}
          />
        </div>
      </div>
      {refus && <p role="alert" className="mt-2 text-[12px] text-destructive">{refus}</p>}
    </div>
  );
}
