'use client';

import { useEffect, useReducer, useState, type ReactElement } from 'react';
import { Mic } from 'lucide-react';

import { Breadcrumb } from '@/components/provider-page/provider-page';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  dictationChoice, dictationChoiceResetFrom, dismissDictationChoiceReset, resetDictationChoice, setDictationChoice,
  subscribeDictationChoice, type DictationChoice,
} from '@/lib/dictation/choice';
import { decideEngineConsent, engineConsent, forgetEngineConsent, subscribeEngineConsent, type EngineConsent } from '@/lib/dictation/consent';
import { dictationPluginLabel, engineDestination, isProductEngine, voiceDestinationLine } from '@/lib/dictation/destination';
import { dictationEngines, subscribeDictationEngines, type RegisteredEngine } from '@/lib/dictation/engines';
import { DictationSettingsPageProvider } from '@/lib/dictation/settings-page';
import { choiceGone, choiceLabel, currentDictationRoute, routeEngineId, webSpeechOffered } from '@/lib/dictation/recognition';
import { t } from '@/lib/i18n';
import { pluginsSynced, subscribePluginSync } from '@/lib/plugin-host/loader';
import { PluginBoundary } from '@/lib/plugin-host/plugin-boundary';
import { settingsSlotForGroup } from '@/lib/plugin-host/settings-slots';
import { slotEntries } from '@/lib/plugin-host/slots';

import { presentEngineConsent, useActiveMachineName } from './engine-consent-card';

type VoiceNavigation = {
  requested?: string;
  open: (engineId: string) => void;
  back: () => void;
};

/** Choosing opens the consent card but never grants microphone access by itself. */
export function DictationEnginesSettings({ navigation, overview }: {
  navigation: VoiceNavigation;
  overview: (controls: ReactElement) => ReactElement;
}): ReactElement | null {
  const [, repaint] = useReducer((n: number) => n + 1, 0);
  const [mounted, setMounted] = useState(false);
  const machine = useActiveMachineName();
  useEffect(() => {
    setMounted(true);
    // A chosen engine whose plugin went away is reset here too, and said.
    const reconcile = () => {
      const choice = dictationChoice();
      if (choiceGone(choice, pluginsSynced())) resetDictationChoice(choiceLabel(choice));
      repaint();
    };
    const offEngines = subscribeDictationEngines(reconcile);
    const offConsent = subscribeEngineConsent(reconcile);
    const offChoice = subscribeDictationChoice(repaint);
    const offSync = subscribePluginSync(reconcile);
    reconcile();
    return () => { offEngines(); offConsent(); offChoice(); offSync(); };
  }, []);
  if (!mounted) return null;
  const engines = dictationEngines();
  // A bookmarked page does not select its engine or grant it microphone access.
  const page = engines.find(({ engine }) => engine.id === navigation.requested);
  if (page?.engine.settingsPageTitle) {
    const title = page.engine.settingsPageTitle;
    return (
      <div className="max-w-2xl space-y-6 [overflow-wrap:anywhere]">
        <Breadcrumb root={t('settingsDialog.tab.interface.voice')} name={title} onBack={navigation.back} />
        <header className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Mic className="size-7" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="m-0 break-words text-lg font-semibold">{title}</h3>
            <p className="truncate text-xs text-muted-foreground">{page.engine.label}</p>
          </div>
        </header>
        <EnginePanel key={engineKey(page.pluginId, page.engine.id)} entry={page} navigation={navigation} isOpen />
      </div>
    );
  }
  const choice = dictationChoice();
  const resetFrom = dictationChoiceResetFrom();
  const route = currentDictationRoute();
  const inUse = routeEngineId(route);
  const web = webSpeechOffered();
  // A chosen engine keeps its settings even if it cannot start. In automatic
  // mode only the actual route can tell us whose panel and destination to show.
  const active = engines.find(({ pluginId, engine }) => choice.kind === 'engine'
    ? pluginId === choice.pluginId && engine.id === choice.engineId
    : engine.id === inUse);
  const missing = choice.kind === 'engine' && !active;
  const value = choice.kind === 'engine' ? engineKey(choice.pluginId, choice.engineId) : choice.kind;
  const autoLabel = route === 'web-speech' ? t('dictation.choice.webSpeech') : active?.engine.label;
  const choose = (next: DictationChoice) => {
    setDictationChoice(next);
    if (next.kind !== 'engine') return;
    if (engineConsent(next.pluginId, next.engineId) === 'ask') {
      presentEngineConsent({ pluginId: next.pluginId, engineId: next.engineId, engineLabel: next.label });
    }
  };

  const controls = (
    <>
      {resetFrom ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-warning/10 p-3">
          <span className="text-[12px] leading-snug">{t('dictation.choice.resetNotice', { engine: resetFrom })}</span>
          <Button size="sm" variant="ghost" onClick={dismissDictationChoiceReset}>{t('dictation.choice.dismiss')}</Button>
        </div>
      ) : null}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <label htmlFor="dictation-engine-choice" className="text-[13px] font-medium">{t('dictation.choice.title')}</label>
            {choice.kind === 'auto' && autoLabel ? <p title={autoLabel} className="truncate text-xs text-muted-foreground">{autoLabel}</p> : null}
          </div>
          <Select
            value={value}
            onValueChange={(next) => {
              if (next === 'auto' || next === 'web-speech') return choose({ kind: next });
              const entry = engines.find(({ pluginId, engine }) => engineKey(pluginId, engine.id) === next);
              if (entry) choose({ kind: 'engine', pluginId: entry.pluginId, engineId: entry.engine.id, label: entry.engine.label });
            }}
          >
            <SelectTrigger id="dictation-engine-choice" className="h-7 w-40 max-w-[60%] shrink-0 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">{t('dictation.choice.auto')}</SelectItem>
              {web || choice.kind === 'web-speech' ? (
                <SelectItem value="web-speech" disabled={!web}>
                  {web ? t('dictation.choice.webSpeech') : t('dictation.choice.unavailableOption', { engine: t('dictation.choice.webSpeech') })}
                </SelectItem>
              ) : null}
              {engines.map(({ pluginId, engine }) => {
                const key = engineKey(pluginId, engine.id);
                const undeclared = engineConsent(pluginId, engine.id) === 'undeclared';
                return (
                  <SelectItem key={key} value={key} disabled={undeclared} title={undeclared ? t('dictation.engines.undeclared') : undefined}>
                    {isProductEngine(pluginId) ? engine.label : `${engine.label} · ${dictationPluginLabel(pluginId)}`}
                  </SelectItem>
                );
              })}
              {missing ? <SelectItem value={value} disabled>{t('dictation.choice.unavailableOption', { engine: choice.label })}</SelectItem> : null}
            </SelectContent>
          </Select>
        </div>
        {active ? (
          <EngineDetails entry={active} machine={machine} inUse={inUse === active.engine.id} />
        ) : route === 'web-speech' ? (
          <p className="text-xs text-muted-foreground">{t('dictation.choice.webSpeechHint')}</p>
        ) : null}
        {route.startsWith('unavailable') ? (
          <p role="status" className="text-xs text-muted-foreground">{t('dictation.choice.chosenUnavailable')}</p>
        ) : null}
      </div>
      {active ? <EnginePanel key={engineKey(active.pluginId, active.engine.id)} entry={active} navigation={navigation} /> : null}
    </>
  );
  return overview(controls);
}

function engineKey(pluginId: string, engineId: string): string {
  return `engine:${pluginId}:${engineId}`;
}

function EngineDetails({ entry: { pluginId, engine }, machine, inUse }: {
  entry: RegisteredEngine;
  machine: string;
  inUse: boolean;
}): ReactElement {
  return (
    <>
      <p className="break-words text-xs text-muted-foreground">{voiceDestinationLine(engineDestination(pluginId, engine.id), machine)}</p>
      {!isProductEngine(pluginId) ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {inUse ? <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary">{t('dictation.engines.inUse')}</span> : null}
            {t('dictation.consent.from', { plugin: dictationPluginLabel(pluginId) })}
          </div>
          <ConsentLine pluginId={pluginId} engineId={engine.id} consent={engineConsent(pluginId, engine.id)} machine={machine} />
        </>
      ) : null}
    </>
  );
}

/**
 * The engine's settings panel, in the envelope of any slot
 * occupant: a panel that throws shows its error in place and the pane lives
 * on. A plugin that also grafted the same component in `settings.voice` (what
 * the SDK advised before the panel was painted here) keeps it there only,
 * rather than twice.
 */
function EnginePanel({ entry: { pluginId, engine, Panel }, navigation, isOpen = false }: {
  entry: RegisteredEngine;
  navigation: VoiceNavigation;
  isOpen?: boolean;
}): ReactElement | null {
  const grafted = slotEntries(settingsSlotForGroup('Voice')).some((entry) => entry.pluginId === pluginId && entry.Component === Panel);
  if (!isOpen && grafted) return null;
  const page = engine.settingsPageTitle
    ? { isOpen, open: () => navigation.open(engine.id), back: navigation.back }
    : null;
  return (
    <PluginBoundary pluginId={pluginId}>
      <DictationSettingsPageProvider value={page}><Panel /></DictationSettingsPageProvider>
    </PluginBoundary>
  );
}

function ConsentLine({ pluginId, engineId, consent, machine }: {
  pluginId: string;
  engineId: string;
  consent: EngineConsent;
  machine: string;
}): ReactElement | null {
  const allow = () => { decideEngineConsent(pluginId, engineId, 'granted'); };
  switch (consent) {
    case 'not-needed':
      return null;
    case 'undeclared':
      return <p className="text-[12px] leading-snug text-muted-foreground">{t('dictation.engines.undeclared')}</p>;
    case 'granted':
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] text-muted-foreground">{t('dictation.engines.granted', { machine })}</span>
          <Button size="sm" variant="outline" className="h-7 shrink-0 text-xs" onClick={() => { forgetEngineConsent(pluginId, engineId); }}>
            {t('dictation.engines.withdraw')}
          </Button>
        </div>
      );
    case 'refused':
    case 'ask':
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] text-muted-foreground">
            {t(consent === 'refused' ? 'dictation.engines.refused' : 'dictation.engines.notAsked')}
          </span>
          <Button size="sm" variant="outline" className="h-7 shrink-0 text-xs" onClick={allow}>{t('dictation.consent.allow')}</Button>
        </div>
      );
  }
}
