'use client';

import { useState, type ReactElement, type ReactNode } from 'react';

import { Button, getLocale, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, t, useDictationSettingsPage } from '@timon/ui';
import type { InterimChoice, ModelListing, SpeechState } from './desktop-speech';
import { localEngine } from './local-engine';
import { ModelCatalog } from './model-catalog';
import {
  ModelActions, ModelStatusLine, modelSize, useLastSession, useLocalEngineState, useLocalModels, useLocalPackOffers, useVoiceSettings,
} from './model-controls';
import { ModelImport } from './model-import';
import {
  activeModel, automaticModel, catalogLanguages, chosenModel, effectiveLanguage, formatBytes, languageName, modelChoices,
  modelStateView, modelView, preciseSuggestion,
} from './model-view';
import { updateVoiceSettings, type VoiceSettings } from './voice-settings';

export function LocalDictationSettings(): ReactElement {
  const state = useLocalEngineState();
  const models = useLocalModels();
  const page = useDictationSettingsPage();
  if (models) return <VoicePane state={state} models={models} />;
  if (page?.isOpen) return <SingleModelPane state={state} />;
  const view = modelView(state, true);
  return <ModelsRow status={view.phase === 'consent' ? t('dictation.settings.notDownloaded') : <ModelStatusLine view={view} />} />;
}

function ModelsRow({ status }: { status: ReactNode }): ReactElement {
  const page = useDictationSettingsPage();
  return (
    <div className="order-last flex items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <p className="text-[13px] font-medium">{t('dictation.settings.models')}</p>
        <div className="space-y-1 break-words text-xs text-muted-foreground">{status}</div>
      </div>
      <Button className="h-7 shrink-0 text-xs" type="button" size="sm" variant="outline" disabled={!page} onClick={page?.open}>
        {t('dictation.settings.manage')}
      </Button>
    </div>
  );
}

/** A desktop older than the catalog: one model, its state, download, delete. */
function SingleModelPane({ state }: { state: SpeechState | null }): ReactElement {
  // A click on Download here IS the consent: a partial download shows as paused.
  const view = modelView(state, true);
  const [deleting, setDeleting] = useState(false);
  const engine = localEngine();
  return (
    <div className="space-y-3 rounded-xl bg-panel p-4 [&_button]:h-auto [&_button]:min-h-8 [&_button]:max-w-full [&_button]:whitespace-normal">
      <p className="max-w-[65ch] text-[12px] leading-snug text-muted-foreground">
        {view.totalBytes > 0 ? t('dictation.settings.description', { size: modelSize(view) }) : t('dictation.settings.descriptionNoSize')}
      </p>
      {view.phase === 'consent' ? (
        <p className="text-[12px] text-muted-foreground">{t('dictation.settings.notDownloaded')}</p>
      ) : (
        <ModelStatusLine view={view} />
      )}
      {view.phase === 'ready' && engine ? (
        <Button
          size="sm"
          variant="outline"
          disabled={deleting}
          onClick={() => {
            setDeleting(true);
            void engine.remove().finally(() => setDeleting(false));
          }}
        >
          {t('dictation.settings.delete')}
        </Button>
      ) : (
        <ModelActions view={view} />
      )}
    </div>
  );
}

const INTERIM_CHOICES: ReadonlyArray<{ value: InterimChoice; key: string }> = [
  { value: 'auto', key: 'auto' },
  { value: 'live', key: 'live' },
  { value: 'delayed', key: 'delayed' },
  { value: 'final-only', key: 'finalOnly' },
];

/** `__` cannot start a model id: the value of "automatic" in the per-language lists. */
const AUTOMATIC = '__automatic';

function languageLabel(code: string, locale: string, inSentence = false): string {
  return code === 'auto' ? t('dictation.voice.auto') : languageName(code, locale, inSentence);
}

/** The languages of the per-language list: Auto, the dictation language, and those with a real choice. */
export function perLanguageRows(lang: string, settings: VoiceSettings, models: readonly ModelListing[]): string[] {
  const rows = new Set(['auto']);
  if (lang !== 'auto') rows.add(lang);
  for (const code of catalogLanguages(models)) {
    if (modelChoices(code, models).length > 1 || chosenModel(code, settings, models)) rows.add(code);
  }
  return [...rows];
}

function VoicePane({ state, models }: { state: SpeechState | null; models: readonly ModelListing[] }): ReactElement {
  const settings = useVoiceSettings();
  const locale = getLocale();
  const lang = effectiveLanguage(settings.language, locale, models);
  const engine = state?.engine ?? 'available';
  const active = activeModel(lang, settings, models);
  const page = useDictationSettingsPage();
  if (page?.isOpen) return <ModelManager lang={lang} settings={settings} models={models} engine={engine} active={active} />;
  const selectClass = 'h-7 w-40 max-w-[60%] shrink-0 text-[12px]';
  const downloads = models.filter(({ state }) => state.status !== 'absent' && state.status !== 'ready');

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="dictation-language" className="text-[13px] font-medium">{t('dictation.voice.language')}</label>
        <Select value={lang} onValueChange={(language) => updateVoiceSettings((current) => ({ ...current, language }))}>
          <SelectTrigger
            id="dictation-language"
            className={selectClass}
            title={t(lang === 'auto' ? 'dictation.voice.languageAutoHint' : 'dictation.voice.languageHint', { language: languageLabel(lang, locale, true) })}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">{t('dictation.voice.auto')}</SelectItem>
            {catalogLanguages(models).map((code) => <SelectItem key={code} value={code}>{languageName(code, locale)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="dictation-interim" className="text-[13px] font-medium">{t('dictation.voice.interim')}</label>
        <Select
          value={settings.interim}
          onValueChange={(next) => {
            const choice = INTERIM_CHOICES.find(({ value }) => value === next);
            if (choice) updateVoiceSettings((current) => ({ ...current, interim: choice.value }));
          }}
        >
          <SelectTrigger id="dictation-interim" className={selectClass} title={t('dictation.voice.interimHint')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {INTERIM_CHOICES.map(({ value, key }) => <SelectItem key={value} value={value}>{t(`dictation.voice.interimChoices.${key}`)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <ModelsRow status={engine !== 'available' ? t('dictation.model.unavailable') : (
        <>
          {active ? <p>{active.label}</p> : downloads.length === 0 ? t('dictation.settings.notDownloaded') : null}
          {downloads.map((entry) => (
            <div key={entry.id}>
              {entry.label}
              <ModelStatusLine view={modelStateView(engine, entry.state, true)} />
            </div>
          ))}
        </>
      )} />
    </>
  );
}

function ModelManager({ lang, settings, models, engine, active }: {
  lang: string;
  settings: VoiceSettings;
  models: readonly ModelListing[];
  engine: SpeechState['engine'];
  active: ModelListing | null;
}): ReactElement {
  const last = useLastSession();
  const offers = useLocalPackOffers();
  const usedFor = new Map<string, string[]>(active ? [[active.id, [languageLabel(lang, getLocale())]]] : []);
  const precise = engine === 'available' ? preciseSuggestion(lang, models) : null;
  const lastModel = last ? models.find((entry) => entry.id === last.modelId)?.label ?? last.modelId : null;

  return (
    <div className="space-y-6 [&_button:not([role=combobox])]:h-auto [&_button]:min-h-8 [&_button]:max-w-full [&_button:not([role=combobox])]:whitespace-normal">
      {last && lastModel ? (
        <p className="break-words text-xs text-muted-foreground">
          {t('dictation.voice.lastSession', {
            model: lastModel,
            language: languageLabel(last.language ?? 'auto', getLocale(), true),
            interim: t(`dictation.voice.interimChoices.${last.interim === 'final-only' ? 'finalOnly' : last.interim}`),
          })}
        </p>
      ) : null}
      {precise ? <PreciseModelCard entry={precise} lang={lang} engine={engine} /> : null}

      {engine === 'available' ? (
        <>
          <ModelImport />
          <ModelCatalog models={models} offers={offers} engine={engine} usedFor={usedFor} />
          <PerLanguageModels lang={lang} settings={settings} models={models} />
        </>
      ) : (
        <p className="text-[12px] text-muted-foreground">{t('dictation.model.unavailable')}</p>
      )}
    </div>
  );
}

/** "A precise model for French": Parakeet alone dictates it, Canary would impose it. */
function PreciseModelCard({ entry, lang, engine }: { entry: ModelListing; lang: string; engine: SpeechState['engine'] }): ReactElement {
  const locale = getLocale();
  // The click on Download is the consent, as in the card of the first dictation.
  const view = modelStateView(engine, entry.state, true);
  const language = languageName(lang, locale, true);
  const size = formatBytes(entry.sizeBytes, locale);
  return (
    <div className="space-y-3 rounded-xl bg-panel p-4">
      <p className="text-[13px] font-medium">{t('dictation.voice.preciseTitle', { language, size })}</p>
      <p className="max-w-[65ch] text-[12px] leading-snug text-muted-foreground">
        {t('dictation.voice.preciseBody', { model: entry.label, language })}
      </p>
      {view.phase !== 'consent' ? <ModelStatusLine view={view} /> : null}
      <ModelActions view={view} modelId={entry.id} downloadLabel={t('dictation.catalog.download', { size })} />
    </div>
  );
}

function PerLanguageModels({ lang, settings, models }: { lang: string; settings: VoiceSettings; models: readonly ModelListing[] }): ReactElement {
  const locale = getLocale();
  return (
    <details className="rounded-xl bg-panel p-4">
      <summary className="cursor-pointer text-[13px] font-medium">{t('dictation.voice.perLanguage')}</summary>
      <p className="mt-2 max-w-[65ch] text-[12px] leading-snug text-muted-foreground">{t('dictation.voice.perLanguageHint')}</p>
      <ul className="mt-3 space-y-2">
        {perLanguageRows(lang, settings, models).map((code) => {
          const choices = modelChoices(code, models);
          const chosen = chosenModel(code, settings, models);
          const automatic = automaticModel(code, models);
          const id = `dictation-model-${code}`;
          return (
            <li key={code} className="flex flex-wrap items-center justify-between gap-2">
              <span id={id} className="text-[13px]">{languageLabel(code, locale)}</span>
              <Select
                value={chosen?.id ?? AUTOMATIC}
                disabled={choices.length === 0}
                onValueChange={(value) => {
                  updateVoiceSettings((current) => {
                    const next = { ...current.models };
                    if (value === AUTOMATIC) delete next[code];
                    else next[code] = value;
                    return { ...current, models: next };
                  });
                }}
              >
                <SelectTrigger aria-labelledby={id} className="w-64 min-w-0 max-w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTOMATIC}>
                    {automatic ? t('dictation.voice.automaticModel', { model: automatic.label }) : t('dictation.voice.automatic')}
                  </SelectItem>
                  {choices.map((entry) => <SelectItem key={entry.id} value={entry.id}>{entry.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
